// Les répétitions du noyau du calendrier (repris de Calendrier+, 09/12/2026) : la règle, les débuts, les choix d'une colonne, les passages d'une série dans un fuseau. Lancé sous trois
// fuseaux de la machine par `npm run test:fuseaux` : rien ne doit dépendre de l'heure de la machine.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { lireRegle, occurrences, deplierSerie, regleDe, regleAvecFin, intervallesDeSerie, CHOIX_DE_REPETITION } from '../js/calendrier/noyau/repetitions.js';
import { partiesDansFuseau, instantDeHeureMurale } from '../js/calendrier/noyau/fuseaux.js';

const jour = (y, m, d) => ({ y, m, d, h: 14, mi: 0, s: 0, allDay: false });
const texte = ({ y, m, d }) => `${y}-${String(m).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
const numero = ({ y, m, d }) => Date.UTC(y, m - 1, d) / 86400000;
const utc = (y, m, d, h = 0, mi = 0) => Date.UTC(y, m - 1, d, h, mi) / 1000;
const iso = secondes => new Date(secondes * 1000).toISOString().slice(0, 16);

test('lireRegle lit les fréquences usuelles et laisse le reste', () => {
  assert.deepEqual(lireRegle('FREQ=WEEKLY;BYDAY=MO,WE;COUNT=10'), { freq: 'WEEKLY', interval: 1, count: 10, until: null,
    byDay: [{ n: 0, day: 1 }, { n: 0, day: 3 }], byMonthDay: [], byMonth: [] });
  assert.equal(lireRegle('freq=daily;interval=3').interval, 3);
  assert.deepEqual(lireRegle('FREQ=MONTHLY;BYDAY=2TU').byDay, [{ n: 2, day: 2 }]);
  for (const faux of ['FREQ=HOURLY', 'FREQ=SECONDLY', 'BYDAY=MO', '', null, undefined, 'n importe quoi']) assert.equal(lireRegle(faux), null, String(faux));
});

test('occurrences : chaque semaine, avec COUNT, avec UNTIL, avec une exclusion', () => {
  const debut = jour(2026, 12, 2);
  assert.deepEqual(occurrences({ start: debut, rrule: 'FREQ=WEEKLY;COUNT=3', exdates: [], rdates: [] }, { to: numero(jour(2027, 12, 1)) }).map(texte), ['2026-12-02', '2026-12-09', '2026-12-16']);
  assert.deepEqual(occurrences({ start: debut, rrule: 'FREQ=WEEKLY;UNTIL=20261217', exdates: [], rdates: [] }, { to: numero(jour(2027, 12, 1)) }).map(texte), ['2026-12-02', '2026-12-09', '2026-12-16']);
  assert.deepEqual(occurrences({ start: debut, rrule: 'FREQ=WEEKLY', exdates: [jour(2026, 12, 9)], rdates: [] }, { to: numero(jour(2026, 12, 20)) }).map(texte), ['2026-12-02', '2026-12-16']);
});

test('occurrences : jours ouvrés, 2e mardi du mois, tous les deux mois, fin de mois, année', () => {
  const to = numero(jour(2027, 6, 30));
  assert.deepEqual(occurrences({ start: jour(2026, 12, 4), rrule: 'FREQ=WEEKLY;BYDAY=MO,TU,WE,TH,FR;COUNT=4' }, { to }).map(texte), ['2026-12-04', '2026-12-07', '2026-12-08', '2026-12-09']);
  assert.deepEqual(occurrences({ start: jour(2026, 12, 8), rrule: 'FREQ=MONTHLY;BYDAY=2TU;COUNT=3' }, { to }).map(texte), ['2026-12-08', '2027-01-12', '2027-02-09']);
  assert.deepEqual(occurrences({ start: jour(2026, 12, 8), rrule: 'FREQ=MONTHLY;INTERVAL=2;COUNT=3' }, { to }).map(texte), ['2026-12-08', '2027-02-08', '2027-04-08']);
  assert.deepEqual(occurrences({ start: jour(2026, 1, 31), rrule: 'FREQ=MONTHLY;COUNT=3' }, { to }).map(texte), ['2026-01-31', '2026-03-31', '2026-05-31']);
  assert.deepEqual(occurrences({ start: jour(2026, 12, 8), rrule: 'FREQ=YEARLY;COUNT=2' }, { to: numero(jour(2030, 1, 1)) }).map(texte), ['2026-12-08', '2027-12-08']);
});

test('deplierSerie : `depuis` saute les débuts d\'avant mais les compte pour COUNT ; `coupe` dit qu\'une limite a coupé', () => {
  const evenement = { start: jour(2026, 1, 1), rrule: 'FREQ=DAILY;COUNT=10', exdates: [], rdates: [] };
  assert.deepEqual(deplierSerie(evenement, { to: numero(jour(2026, 12, 31)), depuis: numero(jour(2026, 1, 8)) }).debuts.map(texte), ['2026-01-08', '2026-01-09', '2026-01-10']);
  const sansFin = { start: jour(2026, 1, 1), rrule: 'FREQ=DAILY', exdates: [], rdates: [] };
  const net = deplierSerie(sansFin, { to: numero(jour(2026, 1, 20)) });
  assert.equal(net.coupe, false);
  assert.equal(net.debuts.length, 20);
  assert.equal(deplierSerie(sansFin, { to: numero(jour(2026, 12, 31)), max: 30 }).coupe, true);
  assert.equal(deplierSerie(sansFin, { to: numero(jour(2040, 12, 31)), periodes: 100 }).coupe, true);
  assert.equal(deplierSerie({ start: jour(2026, 1, 1), rrule: '', exdates: [], rdates: [] }, {}).debuts.length, 1);
});

test('regleDe lit un choix de la colonne, une règle écrite, ou dit qu\'elle ne la lit pas', () => {
  assert.equal(regleDe(''), null);
  assert.equal(regleDe(null), null);
  assert.equal(regleDe('   '), null);
  assert.deepEqual(regleDe('Chaque semaine'), { key: 'weekly', rrule: 'FREQ=WEEKLY', text: 'Chaque semaine' });
  assert.equal(regleDe('Toutes les 2 semaines').rrule, 'FREQ=WEEKLY;INTERVAL=2');
  assert.equal(regleDe('every week').key, 'weekly');
  assert.equal(regleDe('Jours ouvrés').key, 'weekdays');
  assert.equal(regleDe('Chaque année').key, 'yearly');
  assert.deepEqual(regleDe('RRULE:FREQ=MONTHLY;BYDAY=1MO'), { key: null, rrule: 'FREQ=MONTHLY;BYDAY=1MO', text: 'RRULE:FREQ=MONTHLY;BYDAY=1MO' });
  assert.equal(regleDe('FREQ=WEEKLY').key, 'weekly');
  assert.deepEqual(regleDe('quand ça me chante'), { key: null, rrule: null, text: 'quand ça me chante', inconnue: true });
  assert.equal(regleDe('FREQ=HOURLY').inconnue, true);
  assert.equal(CHOIX_DE_REPETITION.length, 6);
});

test('regleAvecFin ajoute la fin quand la règle n\'a ni UNTIL ni COUNT', () => {
  assert.equal(regleAvecFin('FREQ=WEEKLY', '2026-12-31'), 'FREQ=WEEKLY;UNTIL=20261231');
  assert.equal(regleAvecFin('FREQ=WEEKLY;COUNT=3', '2026-12-31'), 'FREQ=WEEKLY;COUNT=3');
  assert.equal(regleAvecFin('FREQ=WEEKLY;UNTIL=20270101', '2026-12-31'), 'FREQ=WEEKLY;UNTIL=20270101');
  assert.equal(regleAvecFin('FREQ=WEEKLY', null), 'FREQ=WEEKLY');
});

test('partiesDansFuseau et instantDeHeureMurale : l\'heure d\'un fuseau, avant et après le changement d\'heure', () => {
  assert.deepEqual(partiesDansFuseau(utc(2026, 7, 1, 12), 'Europe/Paris'), { annee: 2026, mois: 7, jour: 1, heure: 14, minute: 0, seconde: 0 });
  assert.deepEqual(partiesDansFuseau(utc(2026, 12, 1, 12), 'Europe/Paris'), { annee: 2026, mois: 12, jour: 1, heure: 13, minute: 0, seconde: 0 });
  assert.equal(partiesDansFuseau(utc(2026, 7, 1, 23, 30), 'Europe/Paris').jour, 2);
  assert.equal(instantDeHeureMurale({ annee: 2026, mois: 7, jour: 1, heure: 14, minute: 0 }, 'Europe/Paris'), utc(2026, 7, 1, 12));
  assert.equal(instantDeHeureMurale({ annee: 2026, mois: 12, jour: 1, heure: 14, minute: 0 }, 'Europe/Paris'), utc(2026, 12, 1, 13));
  assert.equal(instantDeHeureMurale({ annee: 2026, mois: 12, jour: 1, heure: 14, minute: 0 }, 'America/New_York'), utc(2026, 12, 1, 19));
  assert.deepEqual(partiesDansFuseau(utc(2026, 7, 1, 12), 'Zone/Inconnue'), { annee: 2026, mois: 7, jour: 1, heure: 12, minute: 0, seconde: 0 });
});

test('intervallesDeSerie : une réunion du mercredi à 14 h de Paris reste à 14 h après le changement d\'heure (25/10/2026)', () => {
  const serie = { debut: utc(2026, 10, 14, 12), fin: utc(2026, 10, 14, 13), fuseau: 'Europe/Paris', regle: 'Chaque semaine' };
  const rendu = intervallesDeSerie(serie, { de: utc(2026, 10, 26), a: utc(2026, 11, 5) });
  assert.equal(rendu.complet, true);
  assert.deepEqual(rendu.intervalles.map(i => [iso(i.debut), iso(i.fin)]), [['2026-10-28T13:00', '2026-10-28T14:00'], ['2026-11-04T13:00', '2026-11-04T14:00']]);
});

test('intervallesDeSerie : sans règle, le seul passage ; une règle illisible : null ; la fin de la répétition compte en entier', () => {
  const premier = { debut: utc(2026, 12, 2, 13), fin: utc(2026, 12, 2, 14), fuseau: 'Europe/Paris' };
  assert.deepEqual(intervallesDeSerie({ ...premier, regle: '' }, { de: 0, a: utc(2030, 1, 1) }), { intervalles: [{ debut: premier.debut, fin: premier.fin }], complet: true });
  assert.equal(intervallesDeSerie({ ...premier, regle: 'quand ça me chante' }, { de: 0, a: utc(2030, 1, 1) }), null);
  const jusquau = intervallesDeSerie({ ...premier, regle: 'Chaque jour', jusquau: utc(2026, 12, 4) }, { de: utc(2026, 12, 1), a: utc(2026, 12, 31) });
  assert.deepEqual(jusquau.intervalles.map(i => iso(i.debut).slice(0, 10)), ['2026-12-02', '2026-12-03', '2026-12-04']);
});

test('intervallesDeSerie : un passage qui commence la veille et finit dans la fenêtre compte ; la fenêtre ne ramène pas les autres', () => {
  const nuit = { debut: utc(2026, 12, 2, 22), fin: utc(2026, 12, 3, 2), fuseau: 'UTC', regle: 'Chaque jour' };
  const rendu = intervallesDeSerie(nuit, { de: utc(2026, 12, 10, 1), a: utc(2026, 12, 10, 1, 30) });
  assert.deepEqual(rendu.intervalles.map(i => [iso(i.debut), iso(i.fin)]), [['2026-12-09T22:00', '2026-12-10T02:00']]);
  const loin = intervallesDeSerie(nuit, { de: utc(2026, 12, 10, 5), a: utc(2026, 12, 10, 6) });
  assert.deepEqual(loin.intervalles, []);
  assert.equal(loin.complet, true);
});

test('intervallesDeSerie : une série lancée il y a des années se déplie jusqu\'à la fenêtre ; coupée par `max`, elle ne se dit pas complète', () => {
  const ancienne = { debut: utc(2018, 3, 5, 9), fin: utc(2018, 3, 5, 10), fuseau: 'Europe/Paris', regle: 'FREQ=DAILY' };
  const rendu = intervallesDeSerie(ancienne, { de: utc(2026, 12, 9, 8), a: utc(2026, 12, 9, 12) });
  assert.equal(rendu.complet, true);
  assert.deepEqual(rendu.intervalles.map(i => iso(i.debut)), ['2026-12-09T09:00']);
  const coupee = intervallesDeSerie(ancienne, { de: utc(2026, 12, 1), a: utc(2026, 12, 31), max: 10 });
  assert.equal(coupee.complet, false);
  assert.equal(coupee.intervalles.length, 10);
});

test('intervallesDeSerie : un événement qui n\'a pas commencé n\'est pas dans la fenêtre d\'avant', () => {
  const futur = { debut: utc(2027, 1, 6, 9), fin: utc(2027, 1, 6, 10), fuseau: 'Europe/Paris', regle: 'Chaque semaine' };
  assert.deepEqual(intervallesDeSerie(futur, { de: utc(2026, 12, 1), a: utc(2026, 12, 31) }).intervalles, []);
  assert.equal(intervallesDeSerie(futur, { de: utc(2027, 1, 13), a: utc(2027, 1, 14) }).intervalles.length, 1);
});
