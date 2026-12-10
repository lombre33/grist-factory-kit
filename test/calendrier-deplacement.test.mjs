import { test } from 'node:test';
import assert from 'node:assert/strict';
import { deplacer, redimensionner } from '../js/calendrier/noyau/deplacement.js';
import { normaliser } from '../js/calendrier/noyau/evenements.js';

const un = ligne => normaliser([ligne]);
const evenement = ligne => un(ligne).evenements[0];

test('un jour : il suffit de le poser sur un autre jour', () => {
  assert.deepEqual(deplacer(evenement({ id: 1, debut: '2026-11-03' }), '2026-11-03', '2026-11-10'), { id: 1, debut: '2026-11-10', fin: '2026-11-10' });
  assert.deepEqual(deplacer(evenement({ id: 1, debut: '2026-11-03' }), '2026-11-03', '2026-11-01'), { id: 1, debut: '2026-11-01', fin: '2026-11-01' });
});

test('plusieurs jours : l\'écart entre début et fin est conservé, quel que soit le jour saisi', () => {
  const e = evenement({ id: 1, debut: '2026-11-03', fin: '2026-11-06' });
  assert.deepEqual(deplacer(e, '2026-11-03', '2026-11-10'), { id: 1, debut: '2026-11-10', fin: '2026-11-13' });
  assert.deepEqual(deplacer(e, '2026-11-05', '2026-11-10'), { id: 1, debut: '2026-11-08', fin: '2026-11-11' });
  assert.deepEqual(deplacer(e, '2026-11-06', '2026-11-06'), null);
});

test('le saisi hors de l\'événement : le premier jour est pris', () => {
  const e = evenement({ id: 1, debut: '2026-11-03', fin: '2026-11-06' });
  assert.deepEqual(deplacer(e, '2026-11-20', '2026-11-10'), { id: 1, debut: '2026-11-10', fin: '2026-11-13' });
  assert.deepEqual(deplacer(e, '2026-11-01', '2026-11-03'), null);
});

test('rien ne change quand le jour de dépôt est celui de la saisie', () => {
  assert.equal(deplacer(evenement({ id: 1, debut: '2026-11-03', fin: '2026-11-05' }), '2026-11-04', '2026-11-04'), null);
});

test('l\'écart survit aux fins de mois, d\'année et de février bissextile', () => {
  assert.deepEqual(deplacer(evenement({ id: 1, debut: '2026-12-30', fin: '2027-01-02' }), '2026-12-30', '2027-02-26'), { id: 1, debut: '2027-02-26', fin: '2027-03-01' });
  assert.deepEqual(deplacer(evenement({ id: 1, debut: '2024-02-27', fin: '2024-03-01' }), '2024-02-27', '2024-02-28'), { id: 1, debut: '2024-02-28', fin: '2024-03-02' });
  assert.deepEqual(deplacer(evenement({ id: 1, debut: '2026-03-28', fin: '2026-03-30' }), '2026-03-28', '2026-03-29'), { id: 1, debut: '2026-03-29', fin: '2026-03-31' });
});

test('les heures sont gardées', () => {
  const e = evenement({ id: 1, debut: '2026-11-03T09:00', fin: '2026-11-04T17:30' });
  assert.deepEqual(deplacer(e, '2026-11-03', '2026-11-10'), { id: 1, debut: '2026-11-10T09:00', fin: '2026-11-11T17:30' });
});

test('une ligne sans date reçoit le jour de dépôt pour début et fin', () => {
  assert.deepEqual(deplacer(un({ id: 9 }).sansDate[0], null, '2026-11-12'), { id: 9, debut: '2026-11-12', fin: '2026-11-12' });
  assert.deepEqual(deplacer(un({ id: 9 }).sansDate[0], '2026-11-01', '2026-11-12'), { id: 9, debut: '2026-11-12', fin: '2026-11-12' });
});

test('une ligne non modifiable ne bouge pas, sans date comprise', () => {
  assert.equal(deplacer(evenement({ id: 1, debut: '2026-11-03', modifiable: false }), '2026-11-03', '2026-11-10'), null);
  assert.equal(deplacer(un({ id: 1, modifiable: false }).sansDate[0], null, '2026-11-10'), null);
});

// Allonger ou raccourcir par un bord (poignées de la vue Gantt, demande du porteur de Calendrier+ du 10/12/2026).
test('redimensionner : la fin s\'allonge ou se raccourcit, le début ne bouge pas', () => {
  const e = evenement({ id: 1, debut: '2026-11-03', fin: '2026-11-06' });
  assert.deepEqual(redimensionner(e, 'fin', '2026-11-10'), { id: 1, debut: '2026-11-03', fin: '2026-11-10' });
  assert.deepEqual(redimensionner(e, 'fin', '2026-11-04'), { id: 1, debut: '2026-11-03', fin: '2026-11-04' });
});

test('redimensionner : le début s\'avance ou se recule, la fin ne bouge pas', () => {
  const e = evenement({ id: 1, debut: '2026-11-03', fin: '2026-11-06' });
  assert.deepEqual(redimensionner(e, 'debut', '2026-10-30'), { id: 1, debut: '2026-10-30', fin: '2026-11-06' });
  assert.deepEqual(redimensionner(e, 'debut', '2026-11-05'), { id: 1, debut: '2026-11-05', fin: '2026-11-06' });
});

test('redimensionner : un événement dure un jour au moins, le bord tiré s\'arrête au jour de l\'autre', () => {
  const e = evenement({ id: 1, debut: '2026-11-03', fin: '2026-11-06' });
  assert.deepEqual(redimensionner(e, 'fin', '2026-10-01'), { id: 1, debut: '2026-11-03', fin: '2026-11-03' });
  assert.deepEqual(redimensionner(e, 'debut', '2026-12-01'), { id: 1, debut: '2026-11-06', fin: '2026-11-06' });
});

test('redimensionner : rien ne change (null) quand le bord est reposé là où il est, ou ne peut pas aller plus loin', () => {
  const e = evenement({ id: 1, debut: '2026-11-03', fin: '2026-11-06' });
  assert.equal(redimensionner(e, 'fin', '2026-11-06'), null);
  assert.equal(redimensionner(e, 'debut', '2026-11-03'), null);
  const un = evenement({ id: 2, debut: '2026-11-03' });
  assert.equal(redimensionner(un, 'fin', '2026-11-01'), null, 'un événement d\'un jour ne rétrécit pas');
  assert.equal(redimensionner(un, 'debut', '2026-11-09'), null);
});

test('redimensionner : un événement d\'un jour s\'allonge des deux côtés, la fin absente devient écrite', () => {
  const e = evenement({ id: 1, debut: '2026-11-03' });
  assert.deepEqual(redimensionner(e, 'fin', '2026-11-05'), { id: 1, debut: '2026-11-03', fin: '2026-11-05' });
  assert.deepEqual(redimensionner(e, 'debut', '2026-11-01'), { id: 1, debut: '2026-11-01', fin: '2026-11-03' });
});

test('redimensionner : les heures sont gardées', () => {
  const e = evenement({ id: 1, debut: '2026-11-03T09:00', fin: '2026-11-03T17:30' });
  assert.deepEqual(redimensionner(e, 'fin', '2026-11-05'), { id: 1, debut: '2026-11-03T09:00', fin: '2026-11-05T17:30' });
  assert.deepEqual(redimensionner(e, 'debut', '2026-11-01'), { id: 1, debut: '2026-11-01T09:00', fin: '2026-11-03T17:30' });
});

test('redimensionner : quand l\'heure l\'exige, le bord s\'arrête un jour avant ou après l\'autre (jamais une fin avant le début)', () => {
  const soiree = evenement({ id: 1, debut: '2026-11-03T14:00', fin: '2026-11-05T10:00' });
  assert.deepEqual(redimensionner(soiree, 'debut', '2026-11-05'), { id: 1, debut: '2026-11-04T14:00', fin: '2026-11-05T10:00' }, '14 h le 5 serait après 10 h le 5');
  assert.deepEqual(redimensionner(soiree, 'fin', '2026-11-03'), { id: 1, debut: '2026-11-03T14:00', fin: '2026-11-04T10:00' }, '10 h le 3 serait avant 14 h le 3');
  const meme = evenement({ id: 2, debut: '2026-11-03T09:00', fin: '2026-11-05T17:00' });
  assert.deepEqual(redimensionner(meme, 'fin', '2026-11-03'), { id: 2, debut: '2026-11-03T09:00', fin: '2026-11-03T17:00' }, '17 h le 3 est après 9 h le 3 : permis');
});

test('redimensionner : le calcul traverse les fins de mois, d\'année et de février bissextile', () => {
  const e = evenement({ id: 1, debut: '2026-12-30', fin: '2026-12-31' });
  assert.deepEqual(redimensionner(e, 'fin', '2027-01-02'), { id: 1, debut: '2026-12-30', fin: '2027-01-02' });
  const f = evenement({ id: 2, debut: '2024-02-28', fin: '2024-02-28' });
  assert.deepEqual(redimensionner(f, 'fin', '2024-03-01'), { id: 2, debut: '2024-02-28', fin: '2024-03-01' });
});

test('redimensionner : non modifiable, sans date ou bord inconnu : rien', () => {
  assert.equal(redimensionner(evenement({ id: 1, debut: '2026-11-03', fin: '2026-11-06', modifiable: false }), 'fin', '2026-11-09'), null);
  assert.equal(redimensionner(un({ id: 9 }).sansDate[0], 'fin', '2026-11-09'), null);
  assert.equal(redimensionner(evenement({ id: 1, debut: '2026-11-03', fin: '2026-11-06' }), 'milieu', '2026-11-09'), null);
});
