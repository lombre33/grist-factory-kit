// Toujours enregistré (js/autosave.js, règle 16 du guide des apps) : le moteur qui décide quand une app écrit ce que la personne fait. Une horloge de test (rien n'attend pour de vrai) et une
// écriture qu'on tient en main : chaque essai dit ce qui part, quand, et ce que l'état annonce.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { Autosave, guardPage, provisionalName, UNTITLED } from '../js/autosave.js';

// Une horloge à la main : `advance(ms)` fait passer le temps et lance les minuteries échues, dans l'ordre.
function fakeClock() {
  let now = 1000;
  let next = 1;
  const timers = new Map();
  return {
    now: () => now,
    setTimeout: (fn, ms) => { const id = next++; timers.set(id, { at: now + ms, fn }); return id; },
    clearTimeout: id => { timers.delete(id); },
    pending: () => timers.size,
    async advance(ms) {
      const end = now + ms;
      for (;;) {
        const due = [...timers.entries()].filter(([, timer]) => timer.at <= end).sort((a, b) => a[1].at - b[1].at)[0];
        if (!due) break;
        now = due[1].at;
        timers.delete(due[0]);
        due[1].fn();
        await settle();
      }
      now = end;
    },
  };
}
const settle = () => new Promise(resolve => setImmediate(resolve));

// Une app d'essai : `write` est tenue en main (chaque appel est une promesse qu'on résout ou rejette) ; `exists` passe à vrai à la première écriture réussie.
function setup(options = {}) {
  const clock = fakeClock();
  const log = { writes: 0, states: [], exists: options.exists ?? false };
  const holds = [];
  const autosave = new Autosave({
    exists: () => log.exists,
    write: () => { log.writes++; return new Promise((resolve, reject) => holds.push({ resolve: () => { log.exists = true; resolve(); }, reject })); },
    clock,
    ...options.options,
  });
  autosave.onState(state => log.states.push(state));
  const finish = async (at = holds.length - 1) => { holds[at].resolve(); await settle(); };
  const refuse = async (at = holds.length - 1) => { holds[at].reject(new Error('Grist refuse')); await settle(); };
  return { autosave, clock, log, holds, finish, refuse };
}
const quiet = fn => async () => {
  const original = console.warn;
  console.warn = () => {};
  try { await fn(); } finally { console.warn = original; }
};

test('le premier geste sur un fichier qui n\'existe pas encore écrit tout de suite, sans attendre le délai', async () => {
  const { autosave, clock, log, finish } = setup();
  autosave.touch();
  assert.equal(autosave.state, 'dirty');
  assert.equal(log.writes, 0, 'rien ne part dans le même instant : la minuterie est à zéro');
  await clock.advance(0);
  assert.equal(log.writes, 1, 'le fichier est créé au premier geste, pas après 800 ms');
  assert.equal(autosave.state, 'saving');
  await finish();
  assert.equal(autosave.state, 'saved');
  assert.deepEqual(log.states, ['dirty', 'saving', 'saved']);
});

test('personne n\'a rien fait : rien n\'est écrit, rien n\'attend', async () => {
  const { autosave, clock, log } = setup();
  await clock.advance(60000);
  assert.equal(log.writes, 0);
  assert.equal(autosave.state, 'saved');
  assert.equal(autosave.dirty, false);
  assert.equal(clock.pending(), 0);
});

test('un fichier qui existe : les gestes proches ne font qu\'une écriture, un instant après le dernier', async () => {
  const { autosave, clock, log, finish } = setup({ exists: true });
  autosave.touch();
  await clock.advance(500);
  autosave.touch();
  await clock.advance(500);
  autosave.touch();
  await clock.advance(799);
  assert.equal(log.writes, 0, 'moins de 800 ms depuis le dernier geste');
  await clock.advance(1);
  assert.equal(log.writes, 1, 'une seule écriture pour les trois gestes');
  await finish();
  assert.equal(autosave.state, 'saved');
});

test('une frappe continue s\'écrit quand même : au plus tard 2,5 s après le premier geste non écrit', async () => {
  const { autosave, clock, log, finish } = setup({ exists: true });
  for (let i = 0; i < 20; i++) { autosave.touch(); await clock.advance(300); }
  assert.ok(log.writes >= 1, 'une écriture est partie pendant la frappe');
  const first = log.writes;
  await finish();
  for (let i = 0; i < 20; i++) { autosave.touch(); await clock.advance(300); if (log.writes > first) await finish(); }
  assert.ok(log.writes > first, 'et la suivante aussi');
});

test('jamais deux écritures à la fois : un geste pendant une écriture en programme une autre, qui part quand la première finit', async () => {
  const { autosave, clock, log, holds, finish } = setup({ exists: true });
  autosave.touch();
  await clock.advance(800);
  assert.equal(log.writes, 1);
  autosave.touch(); // pendant l'écriture
  await clock.advance(5000);
  assert.equal(log.writes, 1, 'la seconde attend la fin de la première');
  await finish(0);
  assert.equal(autosave.state, 'dirty', 'ce qui a été fait pendant l\'écriture n\'est pas écrit');
  await clock.advance(800);
  assert.equal(log.writes, 2);
  assert.equal(holds.length, 2);
  await finish(1);
  assert.equal(autosave.state, 'saved');
});

test('une écriture refusée se réessaie, l\'état dit « error » tant que rien n\'est écrit, puis revient à « saved »', quiet(async () => {
  const { autosave, clock, log, refuse, finish } = setup({ exists: true });
  autosave.touch();
  await clock.advance(800);
  await refuse();
  assert.equal(autosave.state, 'error');
  assert.equal(autosave.dirty, true, 'rien n\'est écrit : l\'app ne doit pas se croire à jour');
  await clock.advance(999);
  assert.equal(log.writes, 1);
  await clock.advance(1);
  assert.equal(log.writes, 2, 'un nouvel essai après 1 s');
  await refuse();
  await clock.advance(3000);
  assert.equal(log.writes, 3, 'puis après 3 s');
  await finish();
  assert.equal(autosave.state, 'saved');
}));

test('après les essais, un geste de plus réessaie, sans faire un appel par touche', quiet(async () => {
  const { autosave, clock, log, refuse } = setup({ exists: true, options: { retry: [] } });
  autosave.touch();
  await clock.advance(800);
  await refuse();
  assert.equal(autosave.state, 'error');
  assert.equal(clock.pending(), 0, 'plus d\'essai prévu');
  for (let i = 0; i < 5; i++) { autosave.touch(); await clock.advance(100); }
  assert.equal(log.writes, 1, 'les touches rapprochées n\'appellent pas Grist chacune');
  await clock.advance(800);
  assert.equal(log.writes, 2, 'un essai part un instant après les gestes');
  await refuse();
}));

test('flush : écrit tout de suite ce qui attend et rend vrai ; rien à écrire, rend vrai sans appel', async () => {
  const { autosave, clock, log, finish } = setup({ exists: true });
  assert.equal(await autosave.flush(), true);
  assert.equal(log.writes, 0);
  autosave.touch();
  const done = autosave.flush();
  await settle();
  assert.equal(log.writes, 1, 'sans attendre le délai');
  await finish();
  assert.equal(await done, true);
  assert.equal(autosave.state, 'saved');
  assert.equal(clock.pending(), 0, 'la minuterie du délai est retirée');
});

test('flush : attend l\'écriture en route puis celle des gestes faits pendant ce temps', async () => {
  const { autosave, clock, log, holds, finish } = setup({ exists: true });
  autosave.touch();
  await clock.advance(800);
  autosave.touch();
  const done = autosave.flush();
  await settle();
  assert.equal(log.writes, 1, 'la première écriture court encore');
  await finish(0);
  assert.equal(log.writes, 2, 'puis la seconde part sans attendre le délai');
  await finish(1);
  assert.equal(await done, true);
  assert.equal(holds.length, 2);
});

test('flush rend faux quand Grist refuse : l\'app sait qu\'elle ne peut pas partir sans demander', quiet(async () => {
  const { autosave, refuse } = setup({ exists: true });
  autosave.touch();
  const done = autosave.flush();
  await settle();
  await refuse();
  assert.equal(await done, false);
  assert.equal(autosave.state, 'error');
}));

test('onState : les changements d\'état, et de quoi se désabonner', async () => {
  const { autosave, clock, finish } = setup({ exists: true });
  const seen = [];
  const off = autosave.onState(state => seen.push(state));
  autosave.touch();
  await clock.advance(800);
  await finish();
  off();
  autosave.touch();
  assert.deepEqual(seen, ['dirty', 'saving', 'saved']);
});

test('stop : plus de minuterie, plus d\'abonné', async () => {
  const { autosave, clock, log } = setup({ exists: true });
  autosave.touch();
  autosave.stop();
  await clock.advance(10000);
  assert.equal(log.writes, 0);
  assert.equal(clock.pending(), 0);
});

test('`exists` et `write` sont obligatoires', () => {
  assert.throws(() => new Autosave({ write: () => {} }), TypeError);
  assert.throws(() => new Autosave({ exists: () => true }), TypeError);
});

test('guardPage : la page cachée ou quittée écrit tout de suite ce qui attend, et pas quand tout est écrit', async () => {
  const { autosave, log, finish } = setup({ exists: true });
  const listeners = {};
  const target = { document: { visibilityState: 'visible' }, addEventListener: (type, fn) => { listeners[type] = fn; }, removeEventListener: type => { delete listeners[type]; } };
  const off = guardPage(autosave, target);
  listeners.pagehide();
  assert.equal(log.writes, 0, 'rien à écrire : rien ne part');
  autosave.touch();
  listeners.visibilitychange();
  await settle();
  assert.equal(log.writes, 0, 'la page est visible : rien ne presse');
  target.document.visibilityState = 'hidden';
  listeners.visibilitychange();
  await settle();
  assert.equal(log.writes, 1, 'cachée : ça part');
  await finish();
  listeners.pagehide();
  assert.equal(log.writes, 1);
  off();
  assert.deepEqual(Object.keys(listeners), []);
});

test('provisionalName : « Sans titre », puis « Sans titre (2) » au premier nom libre ; accents, casse et espaces ignorés', () => {
  assert.equal(provisionalName([]), 'Sans titre');
  assert.equal(provisionalName(undefined), 'Sans titre');
  assert.equal(provisionalName(['Contrat']), 'Sans titre');
  assert.equal(provisionalName(['Sans titre']), 'Sans titre (2)');
  assert.equal(provisionalName(['sans  TITRE', 'Sans titre (2)']), 'Sans titre (3)');
  assert.equal(provisionalName(['Sans titre', 'Sans titre (3)']), 'Sans titre (2)', 'le premier trou');
  assert.equal(provisionalName(['Untitled'], UNTITLED.en), 'Untitled (2)');
  assert.equal(provisionalName(['Éléphant'], 'elephant'), 'elephant (2)');
});
