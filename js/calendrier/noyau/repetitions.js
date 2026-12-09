// Les répétitions d'un événement : la règle (RRULE de la RFC 5545, les plus courantes, et les choix « Chaque semaine » … d'une colonne Grist), les débuts qu'elle donne, et les
// passages d'une série sur une fenêtre de temps. Pur : ni réseau, ni DOM, ni Grist. Repris de Calendrier+ (app/feeds/feed-lines.js et app/repeat/repeat-model.js) le 09/12/2026 :
// décision du porteur de GFS, « Calendrier+ partage sa règle » ; GFS s'en sert pour dire qu'une salle est occupée par une réunion qui se répète, au lieu de « à vérifier ».
//
// Une heure murale est { y, m, d, h, mi, s, allDay } (l'heure que la personne lit, dans le fuseau de l'agenda). Les jours sont des numéros (jours depuis le 01/01/1970, UTC) : un
// changement d'heure ne décale jamais un jour ; l'instant d'une occurrence se refait ensuite dans le fuseau (fuseaux.js), l'heure murale reste celle de la première.
import { instantDeHeureMurale, partiesDansFuseau } from './fuseaux.js';

const JOUR = 86400;
const JOURS_DE_SEMAINE = ['SU', 'MO', 'TU', 'WE', 'TH', 'FR', 'SA'];
export const OCCURRENCES_MAX = 500;
const PERIODES_MAX = 5000;
const deux = (n, taille = 2) => String(n).padStart(taille, '0');

const numero = ({ y, m, d }) => Date.UTC(y, m - 1, d) / 1000 / JOUR;
const jourDepuis = n => { const t = new Date(n * JOUR * 1000); return { y: t.getUTCFullYear(), m: t.getUTCMonth() + 1, d: t.getUTCDate() }; };
const texteDuJour = ({ y, m, d }) => `${deux(y, 4)}-${deux(m)}-${deux(d)}`;
const joursDuMois = (y, m) => new Date(Date.UTC(y, m, 0)).getUTCDate();
const jourDeSemaine = n => new Date(n * JOUR * 1000).getUTCDay();

// La règle « FREQ=WEEKLY;BYDAY=MO,WE;COUNT=10 » en objet ; null si la fréquence n'est pas lue (HOURLY et plus fin : laissées, l'événement garde sa première date).
export function lireRegle(texte) {
  const parts = Object.fromEntries(String(texte ?? '').split(';').map(p => p.split('=')).filter(p => p.length === 2).map(([k, v]) => [k.toUpperCase(), v.toUpperCase()]));
  if (!['DAILY', 'WEEKLY', 'MONTHLY', 'YEARLY'].includes(parts.FREQ)) return null;
  const jours = (parts.BYDAY ?? '').split(',').filter(Boolean).map(v => /^([+-]?\d+)?(SU|MO|TU|WE|TH|FR|SA)$/.exec(v.toUpperCase())).filter(Boolean)
    .map(m => ({ n: m[1] ? Number(m[1]) : 0, day: JOURS_DE_SEMAINE.indexOf(m[2]) }));
  const nombres = cle => (parts[cle] ?? '').split(',').filter(Boolean).map(Number).filter(Number.isInteger);
  return { freq: parts.FREQ, interval: Math.max(1, Number(parts.INTERVAL) || 1), count: parts.COUNT ? Number(parts.COUNT) : null, until: parts.UNTIL ?? null, byDay: jours,
    byMonthDay: nombres('BYMONTHDAY'), byMonth: nombres('BYMONTH') };
}

// Les jours d'un mois que la règle désigne (BYDAY avec ou sans rang, BYMONTHDAY), triés.
function joursDuMoisDeLaRegle(y, m, regle, depart) {
  const dernier = joursDuMois(y, m);
  if (regle.byMonthDay.length) return regle.byMonthDay.map(n => (n < 0 ? dernier + 1 + n : n)).filter(n => n >= 1 && n <= dernier).sort((a, b) => a - b);
  if (!regle.byDay.length) return depart.d <= dernier ? [depart.d] : [];
  const jours = [];
  for (const { n, day } of regle.byDay) {
    const memes = [];
    for (let d = 1; d <= dernier; d += 1) if (new Date(Date.UTC(y, m - 1, d)).getUTCDay() === day) memes.push(d);
    if (!n) jours.push(...memes); else { const pris = n > 0 ? memes[n - 1] : memes[memes.length + n]; if (pris) jours.push(pris); }
  }
  return [...new Set(jours)].sort((a, b) => a - b);
}

// Les jours candidats d'une période (la n-ième depuis le début), dans l'ordre.
function joursDePeriode(regle, depart, index) {
  const premier = numero(depart);
  if (regle.freq === 'DAILY') return [jourDepuis(premier + index * regle.interval)];
  if (regle.freq === 'WEEKLY') {
    const lundi = premier - ((jourDeSemaine(premier) + 6) % 7) + index * 7 * regle.interval;
    const voulus = regle.byDay.length ? regle.byDay.map(b => b.day) : [jourDeSemaine(premier)];
    return [0, 1, 2, 3, 4, 5, 6].map(i => lundi + i).filter(n => voulus.includes(jourDeSemaine(n))).map(jourDepuis);
  }
  if (regle.freq === 'MONTHLY') {
    const total = depart.y * 12 + depart.m - 1 + index * regle.interval;
    const [y, m] = [Math.floor(total / 12), (total % 12) + 1];
    return joursDuMoisDeLaRegle(y, m, regle, depart).map(d => ({ y, m, d }));
  }
  const y = depart.y + index * regle.interval;
  const mois = regle.byMonth.length ? regle.byMonth : [depart.m];
  return mois.flatMap(m => (regle.byDay.length || regle.byMonthDay.length ? joursDuMoisDeLaRegle(y, m, regle, depart) : depart.d <= joursDuMois(y, m) ? [depart.d] : []).map(d => ({ y, m, d })));
}

const jourDeFin = fin => { const m = /^(\d{4})(\d{2})(\d{2})/.exec(fin ?? ''); return m ? numero({ y: +m[1], m: +m[2], d: +m[3] }) : Infinity; };

// Les débuts que la règle ajoute après le premier : { debuts, coupe }. `coupe` : vrai quand le dépliage s'est arrêté sur une limite (`max` débuts, ou trop de périodes) et non
// sur la fin de la règle ou la fenêtre : il peut manquer des occurrences, et un appelant qui dit « libre » doit le savoir. `depuis` (un numéro de jour) : les débuts d'avant ne sont
// pas gardés, mais comptent pour COUNT.
function debutsDeLaRegle(regle, depart, { to, depuis, max, periodes }) {
  const premier = numero(depart);
  const limite = Math.min(jourDeFin(regle.until), to ?? Infinity);
  const debuts = [];
  let compte = 1;
  for (let index = 0; index < periodes; index += 1) {
    if (debuts.length >= max) return { debuts, coupe: true };
    const jours = joursDePeriode(regle, depart, index);
    const apres = jours.filter(jour => numero(jour) > premier);
    if (!apres.length && numero(jours[0] ?? depart) > limite) return { debuts, coupe: false };
    for (const jour of apres) {
      if (numero(jour) > limite || (regle.count && compte >= regle.count)) return { debuts, coupe: false };
      if (depuis === undefined || numero(jour) >= depuis) debuts.push({ ...depart, ...jour });
      compte += 1;
    }
  }
  return { debuts, coupe: true };
}

// Les débuts (heures murales) d'un événement { start, rrule, exdates, rdates }, de son premier jour jusqu'à `to` (numéro de jour), `max` au plus, `periodes` périodes au plus :
// { debuts, coupe }. Sans règle lue : le seul début, plus les RDATE. `depuis` : seuls les débuts de ce jour (numéro) ou d'après sont rendus.
export function deplierSerie(evenement, { to, depuis, max = OCCURRENCES_MAX, periodes = PERIODES_MAX } = {}) {
  const regle = evenement.rrule ? lireRegle(evenement.rrule) : null;
  const gardee = jour => depuis === undefined || jour >= depuis;
  const suite = regle ? debutsDeLaRegle(regle, evenement.start, { to, depuis, max, periodes }) : { debuts: [], coupe: false };
  const exclus = new Set((evenement.exdates ?? []).map(texteDuJour));
  const enPlus = (evenement.rdates ?? []).filter(r => numero(r) <= (to ?? Infinity) && gardee(numero(r)))
    .map(r => (r.allDay === evenement.start.allDay ? r : { ...evenement.start, ...r }));
  const debuts = [...(gardee(numero(evenement.start)) ? [evenement.start] : []), ...suite.debuts, ...enPlus].filter(debut => !exclus.has(texteDuJour(debut))).slice(0, max);
  return { debuts, coupe: suite.coupe };
}
export const occurrences = (evenement, options) => deplierSerie(evenement, options).debuts;

// Les répétitions proposées : leur clé, leur règle (RFC 5545) et leur texte dans les deux langues, plus les façons courantes de les écrire à la main dans Grist.
export const CHOIX_DE_REPETITION = Object.freeze([
  { key: 'daily', rrule: 'FREQ=DAILY', fr: 'Chaque jour', en: 'Daily', words: ['tous les jours', 'quotidien', 'quotidienne', 'every day'] },
  { key: 'weekdays', rrule: 'FREQ=WEEKLY;BYDAY=MO,TU,WE,TH,FR', fr: 'Jours ouvrés', en: 'Weekdays', words: ['jours ouvrables', 'du lundi au vendredi', 'lundi au vendredi', 'every weekday', 'weekday'] },
  { key: 'weekly', rrule: 'FREQ=WEEKLY', fr: 'Chaque semaine', en: 'Weekly', words: ['toutes les semaines', 'hebdomadaire', 'every week'] },
  { key: 'biweekly', rrule: 'FREQ=WEEKLY;INTERVAL=2', fr: 'Toutes les 2 semaines', en: 'Every 2 weeks', words: ['toutes les deux semaines', 'une semaine sur deux', 'every two weeks', 'biweekly', 'fortnightly'] },
  { key: 'monthly', rrule: 'FREQ=MONTHLY', fr: 'Chaque mois', en: 'Monthly', words: ['tous les mois', 'mensuel', 'mensuelle', 'every month'] },
  { key: 'yearly', rrule: 'FREQ=YEARLY', fr: 'Chaque année', en: 'Yearly', words: ['tous les ans', 'chaque an', 'annuel', 'annuelle', 'every year', 'annually'] },
]);

// Un texte sans accents, sans casse, sans ponctuation : pour reconnaître un choix écrit à la main.
const plier = texte => String(texte ?? '').normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/œ/gi, 'oe').replace(/æ/gi, 'ae').toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();
const choixDuTexte = texte => {
  const voulu = plier(texte);
  return CHOIX_DE_REPETITION.find(c => plier(c.fr) === voulu || plier(c.en) === voulu || c.words.includes(voulu)) ?? null;
};

// La répétition d'une cellule : null quand elle est vide ; { key, rrule, text } pour un choix connu ou une règle RRULE lue (key : null pour une règle écrite à la main) ;
// { key: null, rrule: null, text, inconnue: true } pour un texte que le noyau ne lit pas (l'événement se montre une fois ; un appelant qui répond « libre » doit dire « à vérifier »).
export function regleDe(valeur) {
  const texte = typeof valeur === 'string' ? valeur.trim() : valeur === null || valeur === undefined ? '' : String(valeur).trim();
  if (!texte) return null;
  const choix = choixDuTexte(texte);
  if (choix) return { key: choix.key, rrule: choix.rrule, text: texte };
  const brute = texte.replace(/^RRULE:/i, '').trim().toUpperCase();
  if (lireRegle(brute)) return { key: CHOIX_DE_REPETITION.find(c => c.rrule === brute)?.key ?? null, rrule: brute, text: texte };
  return { key: null, rrule: null, text: texte, inconnue: true };
}

// La règle à déplier : la fin de la répétition (« AAAA-MM-JJ ») s'ajoute quand la règle n'a ni UNTIL ni COUNT.
export const regleAvecFin = (rrule, jour) => (jour && !/(^|;)(UNTIL|COUNT)=/.test(rrule) ? `${rrule};UNTIL=${jour.replaceAll('-', '')}` : rrule);

const murale = (secondes, fuseau) => {
  const p = partiesDansFuseau(secondes, fuseau);
  return { y: p.annee, m: p.mois, d: p.jour, h: p.heure, mi: p.minute, s: p.seconde, allDay: false };
};
const instantDu = (mur, jour, fuseau) => instantDeHeureMurale({ annee: jour.y, mois: jour.m, jour: jour.d, heure: mur.h, minute: mur.mi, seconde: mur.s }, fuseau);

// Les passages d'un événement qui se répète sur la fenêtre { de, a } (secondes UTC) : { intervalles: [{ debut, fin }], complet }, ou null quand la règle n'est pas lue (un texte que
// regleDe dit `inconnue`). L'événement est { debut, fin } (secondes : le premier passage), son `fuseau` (celui de l'agenda), sa `regle` (le texte de la cellule) et `jusquau`
// (secondes à minuit UTC du dernier jour de la répétition, ou null). Sans règle (cellule vide), le seul passage. L'heure murale est celle du premier passage, dans le fuseau : une
// réunion de 14 h reste à 14 h après le changement d'heure. `complet` est faux quand une limite (`max` passages) a coupé le dépliage : il peut manquer des passages.
export function intervallesDeSerie({ debut, fin, fuseau = 'UTC', regle = '', jusquau = null }, { de, a, max = 2000 }) {
  const lue = regleDe(regle);
  if (lue?.inconnue) return null;
  if (!lue) return { intervalles: [{ debut, fin }], complet: true };
  const depart = murale(debut, fuseau);
  const arrivee = murale(fin, fuseau);
  const duree = numero(arrivee) - numero(depart);
  const finDeSerie = Number.isFinite(jusquau) && jusquau > 0 ? new Date(jusquau * 1000).toISOString().slice(0, 10) : null;
  const serie = { start: depart, rrule: regleAvecFin(lue.rrule, finDeSerie), exdates: [], rdates: [] };
  const { debuts, coupe } = deplierSerie(serie, { to: numero(murale(a, fuseau)), depuis: numero(murale(de, fuseau)) - duree, max, periodes: 40000 });
  const intervalles = debuts.map(jour => (numero(jour) === numero(depart) ? { debut, fin }
    : { debut: instantDu(depart, jour, fuseau), fin: instantDu(arrivee, jourDepuis(numero(jour) + duree), fuseau) })).filter(i => i.fin > de && i.debut < a);
  return { intervalles, complet: !coupe };
}
