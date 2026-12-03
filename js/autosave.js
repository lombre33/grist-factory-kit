// Toujours enregistré (règle 16 du guide des apps ; décision du porteur du 03/12, après un texte perdu dans un « Nouveau » jamais enregistré : « on est cloud : dès que la personne
// fait une action, on enregistre, toujours, quitte à avoir des fichiers temporaires »). Rien de ce que la personne fait ne reste dans la seule mémoire de la page : une page peut être
// reconstruite sans prévenir (Grist recharge la page, ou la personne la quitte et y revient, et le cadre de l'app est détruit avec ce qu'il contenait).
//
// Ce module est le moteur de cette règle, sans interface ni Grist : l'app lui dit CE QU'ELLE ÉCRIT (`write`) et si le fichier existe déjà (`exists`), il décide QUAND.
//   - le premier geste sur un fichier qui n'existe pas encore écrit tout de suite (pas après un délai) : `write` crée le fichier, sous un nom provisoire (`provisionalName`) que la
//     personne changera quand elle voudra ; une personne qui n'a rien fait ne laisse rien ;
//   - ensuite, chaque geste programme une écriture, un instant après le dernier (`delay`), et au plus tard `maxWait` après le premier geste non écrit : une frappe continue s'écrit
//     quand même toutes les 2,5 s ;
//   - jamais deux écritures à la fois : un geste fait pendant une écriture en programme une autre, qui part dès que la première finit ;
//   - une écriture refusée se réessaie (`retry`), l'état dit `error` tant que ce qui a été fait n'est pas écrit, et chaque geste de plus réessaie ;
//   - `flush()` écrit tout de suite ce qui attend et rend vrai si tout est écrit : c'est la réponse de l'app à l'appel `fermer` de GFS (`GfsLink.onClose(() => autosave.flush())`), qui
//     ne la détruit qu'après un « oui » ; `guardPage` fait la même chose quand la page est cachée ou quittée.
// L'app garde ses propres règles de conflit et de droits dans `write` (une écriture refusée la rejette) ; le kit n'appelle jamais Grist de lui-même.

export const UNTITLED = Object.freeze({ fr: 'Sans titre', en: 'Untitled' });

const REAL_CLOCK = Object.freeze({
  now: () => Date.now(),
  setTimeout: (fn, ms) => globalThis.setTimeout(fn, ms),
  clearTimeout: id => globalThis.clearTimeout(id),
});

const fold = text => String(text).normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/\s+/g, ' ').trim();

// Le nom provisoire d'un fichier neuf : `base`, ou `base (2)`, `base (3)`… au premier qui n'est pas pris (`taken` : les noms que le document porte ; accents, casse et espaces ignorés).
export function provisionalName(taken, base = UNTITLED.fr) {
  const used = new Set((taken || []).map(fold));
  if (!used.has(fold(base))) return base;
  for (let n = 2; ; n++) {
    const name = `${base} (${n})`;
    if (!used.has(fold(name))) return name;
  }
}

export class Autosave {
  #exists;
  #write;
  #delay;
  #maxWait;
  #retry;
  #clock;
  #state = 'saved'; // 'saved' (tout est écrit), 'dirty' (une écriture attend), 'saving' (elle est en route), 'error' (la dernière a été refusée)
  #version = 0; // un numéro de plus à chaque geste : une écriture qui finit sait si la personne a continué pendant qu'elle courait
  #firstAt = 0; // l'heure du premier geste pas encore écrit
  #timer = null;
  #running = null;
  #failures = 0;
  #listeners = new Set();

  // options : { exists() -> vrai si le fichier existe déjà dans le document, write() -> Promise (écrit l'état de l'app ; crée le fichier s'il n'existe pas ; rejette si Grist refuse),
  //   delay (ms après le dernier geste, 800), maxWait (ms au plus après le premier geste non écrit, 2500), retry (les attentes avant chaque nouvel essai après un refus : [1000, 3000, 8000]),
  //   clock ({ now, setTimeout, clearTimeout } : pour les essais) }
  constructor({ exists, write, delay = 800, maxWait = 2500, retry = [1000, 3000, 8000], clock = {} }) {
    if (typeof exists !== 'function' || typeof write !== 'function') throw new TypeError('Autosave : `exists` et `write` sont des fonctions');
    this.#exists = exists;
    this.#write = write;
    this.#delay = delay;
    this.#maxWait = maxWait;
    this.#retry = retry;
    this.#clock = { ...REAL_CLOCK, ...clock };
  }

  // 'saved' | 'dirty' | 'saving' | 'error'.
  get state() { return this.#state; }

  // Quelque chose de fait n'est pas encore écrit (écriture en attente, en route, ou refusée).
  get dirty() { return this.#state !== 'saved'; }

  // `fn(état)` à chaque changement d'état ; rend de quoi s'en désabonner.
  onState(fn) {
    this.#listeners.add(fn);
    return () => { this.#listeners.delete(fn); };
  }

  // La personne vient de faire quelque chose (taper, déplacer, cocher, changer un réglage de ce qu'elle édite…) : à enregistrer. À appeler à CHAQUE geste, avant tout autre travail.
  touch() {
    this.#version++;
    if (this.#state === 'saved') {
      this.#firstAt = this.#clock.now();
      this.#set('dirty');
    }
    if (this.#running) return;
    if (this.#state === 'error' && this.#timer !== null) return; // un nouvel essai est déjà prévu
    // après un refus, jamais plus vite que `delay` : une frappe continue ne fait pas un appel refusé par touche
    this.#schedule(this.#state === 'error' ? Math.max(this.#delay, this.#wait()) : this.#wait());
  }

  // Écrit tout de suite ce qui attend. Rend vrai quand tout est écrit, faux quand Grist refuse encore (rien n'est alors perdu : l'état reste `error`, le geste suivant réessaie).
  async flush() {
    this.#clearTimer();
    for (let round = 0; round < 4 && this.#state !== 'saved'; round++) {
      await this.#run();
      if (this.#state === 'error') return false;
    }
    return this.#state === 'saved';
  }

  // L'app n'écrit plus (elle est fermée) : plus de minuterie, plus d'abonné.
  stop() {
    this.#clearTimer();
    this.#listeners.clear();
  }

  // Le délai avant la prochaine écriture : aucun pour un fichier qui n'existe pas encore, sinon un instant après le dernier geste sans dépasser `maxWait` depuis le premier.
  #wait() {
    if (!this.#exists()) return 0;
    return Math.max(0, Math.min(this.#delay, this.#firstAt + this.#maxWait - this.#clock.now()));
  }

  #schedule(ms) {
    this.#clearTimer();
    this.#timer = this.#clock.setTimeout(() => { this.#timer = null; void this.#run(); }, ms);
  }

  #clearTimer() {
    if (this.#timer === null) return;
    this.#clock.clearTimeout(this.#timer);
    this.#timer = null;
  }

  // Une écriture, jamais deux : appelée pendant l'une d'elles, elle attend la sienne.
  #run() {
    this.#clearTimer();
    if (!this.#running) this.#running = this.#attempt().finally(() => { this.#running = null; });
    return this.#running;
  }

  async #attempt() {
    const version = this.#version;
    this.#set('saving');
    try {
      await this.#write();
    } catch (error) {
      this.#refused(error);
      return;
    }
    this.#failures = 0;
    if (version === this.#version) {
      this.#set('saved');
      return;
    }
    // la personne a continué pendant l'écriture : ce qu'elle a fait depuis part à son tour
    this.#firstAt = this.#clock.now();
    this.#set('dirty');
    this.#schedule(this.#wait());
  }

  #refused(error) {
    this.#failures++;
    console.warn('Kit : l\'enregistrement a été refusé, ce qui a été fait n\'est pas écrit', error);
    this.#set('error');
    const wait = this.#retry[this.#failures - 1];
    if (wait !== undefined) this.#schedule(wait);
  }

  #set(state) {
    if (state === this.#state) return;
    this.#state = state;
    for (const fn of [...this.#listeners]) fn(state);
  }
}

// La page est cachée (autre onglet, autre page de Grist) ou quittée : ce qui attend part tout de suite, sans attendre la réponse (la page peut disparaître). Rend de quoi retirer l'écoute.
export function guardPage(autosave, target = globalThis) {
  const leave = () => { if (autosave.dirty) void autosave.flush(); };
  const hidden = () => { if (target.document && target.document.visibilityState === 'hidden') leave(); };
  target.addEventListener('pagehide', leave);
  target.addEventListener('visibilitychange', hidden);
  return () => {
    target.removeEventListener('pagehide', leave);
    target.removeEventListener('visibilitychange', hidden);
  };
}
