import { test } from 'node:test';
import assert from 'node:assert/strict';
import { jourInitial, voisin, lignesDeLaVue, periodeDe, vueValide, VUES } from '../js/calendrier/noyau/navigation.js';
import { formatHeure, titreDeLaPeriode } from '../js/calendrier/noyau/format.js';

test('le calendrier s\'ouvre sur aujourd\'hui, pas sur la date du premier enregistrement', () => {
  assert.equal(jourInitial(undefined, new Date(2026, 10, 3, 10)), '2026-11-03');
  assert.equal(jourInitial(null, () => new Date(2027, 0, 1)), '2027-01-01');
  assert.equal(jourInitial('n\'importe quoi', new Date(2026, 10, 3)), '2026-11-03');
});

test('un jour demandé par l\'hôte est respecté', () => {
  assert.equal(jourInitial('2026-02-10', new Date(2026, 10, 3)), '2026-02-10');
});

test('vueValide : mois par défaut ; Année et Liste viennent avec le correctif 0003, le Gantt avec le 0006', () => {
  assert.deepEqual([...VUES], ['mois', 'semaine', 'jour', 'annee', 'liste', 'gantt', 'personnalisee']);
  for (const vue of VUES) assert.equal(vueValide(vue), vue);
  for (const faux of ['year', 'Annee', '', null, undefined, 3]) assert.equal(vueValide(faux), 'mois');
});

test('voisin : une année plus loin pour l\'Année (le 29 février ramené au 28), une semaine pour la Liste', () => {
  assert.equal(voisin('annee', '2026-11-24', 1), '2027-11-24');
  assert.equal(voisin('annee', '2028-02-29', -1), '2027-02-28');
  assert.equal(voisin('liste', '2026-11-24', 1), '2026-12-01');
  assert.equal(voisin('liste', '2026-11-24', -1), '2026-11-17');
});

test('periodeDe : l\'année entière ; la Liste part du premier jour de la semaine (lundi, ou dimanche si l\'hôte le demande)', () => {
  assert.deepEqual(periodeDe('annee', '2026-11-24'), { debut: '2026-01-01', fin: '2026-12-31' });
  assert.deepEqual(periodeDe('liste', '2026-11-24'), { debut: '2026-11-23', fin: '2026-11-23' });
  assert.deepEqual(periodeDe('liste', '2026-11-24', 0), { debut: '2026-11-22', fin: '2026-11-22' });
  assert.deepEqual(periodeDe('liste', '2027-01-01'), { debut: '2026-12-28', fin: '2026-12-28' });
});

test('titreDeLaPeriode : « 2026 » pour l\'Année, « À partir du 23 novembre 2026 » pour la Liste (la phrase vient des textes du module)', () => {
  assert.equal(titreDeLaPeriode('annee', '2026-11-24', 'fr'), '2026');
  assert.equal(titreDeLaPeriode('annee', '2026-11-24', 'en'), '2026');
  assert.equal(titreDeLaPeriode('liste', '2026-11-24', 'fr', 1, { aPartirDu: jour => `À partir du ${jour}` }), 'À partir du 23 novembre 2026');
  assert.equal(titreDeLaPeriode('liste', '2026-11-24', 'en', 1, { aPartirDu: jour => `From ${jour}` }), 'From November 23, 2026');
  assert.equal(titreDeLaPeriode('liste', '2026-11-24', 'fr'), '23 novembre 2026', 'sans phrase, le jour seul');
});

test('voisin : un mois ou une semaine plus loin', () => {
  assert.equal(voisin('mois', '2026-01-31', 1), '2026-02-28');
  assert.equal(voisin('mois', '2026-01-15', -1), '2025-12-15');
  assert.equal(voisin('semaine', '2026-12-30', 1), '2027-01-06');
  assert.equal(voisin('semaine', '2026-11-03', -1), '2026-10-27');
  assert.equal(voisin('jour', '2026-12-31', 1), '2027-01-01');
  assert.equal(voisin('jour', '2026-03-01', -1), '2026-02-28');
});

test('lignesDeLaVue : un mois en lignes, une semaine en une ligne qui commence le lundi', () => {
  assert.equal(lignesDeLaVue('mois', '2026-11-03').length, 6);
  const semaine = lignesDeLaVue('semaine', '2026-11-04');
  assert.equal(semaine.length, 1);
  assert.equal(semaine[0][0].jour, '2026-11-02');
  assert.equal(semaine[0][6].jour, '2026-11-08');
  assert.equal(lignesDeLaVue('semaine', '2026-11-04', 0)[0][0].jour, '2026-11-01');
  assert.deepEqual(lignesDeLaVue('jour', '2026-11-04'), [[{ jour: '2026-11-04', dansLeMois: true }]]);
});

test('periodeDe : le mois entier (sans les jours voisins de la grille), la semaine selon son premier jour, le jour', () => {
  assert.deepEqual(periodeDe('mois', '2026-11-03'), { debut: '2026-11-01', fin: '2026-11-30' });
  assert.deepEqual(periodeDe('mois', '2028-02-15'), { debut: '2028-02-01', fin: '2028-02-29' });
  assert.deepEqual(periodeDe('mois', '2026-12-31'), { debut: '2026-12-01', fin: '2026-12-31' });
  assert.deepEqual(periodeDe('semaine', '2026-11-04'), { debut: '2026-11-02', fin: '2026-11-08' });
  assert.deepEqual(periodeDe('semaine', '2026-11-04', 0), { debut: '2026-11-01', fin: '2026-11-07' });
  assert.deepEqual(periodeDe('semaine', '2026-12-30'), { debut: '2026-12-28', fin: '2027-01-03' });
  assert.deepEqual(periodeDe('jour', '2026-11-04'), { debut: '2026-11-04', fin: '2026-11-04' });
});

test('titreDeLaPeriode : le titre de la barre, en français et en anglais, que l\'hôte reçoit pour dessiner la sienne', () => {
  assert.equal(titreDeLaPeriode('mois', '2026-11-03', 'fr'), 'Novembre 2026');
  assert.equal(titreDeLaPeriode('mois', '2026-11-03', 'en'), 'November 2026');
  assert.equal(titreDeLaPeriode('jour', '2026-11-04', 'fr'), 'Mercredi 4 novembre 2026');
  assert.equal(titreDeLaPeriode('jour', '2026-11-04', 'en'), 'Wednesday, November 4, 2026');
  const semaine = titreDeLaPeriode('semaine', '2026-11-04', 'fr');
  assert.match(semaine, /^2\s*–\s*8 nov\. 2026$/, semaine);
  assert.match(titreDeLaPeriode('semaine', '2026-11-04', 'fr', 0), /^1\s*–\s*7 nov\. 2026$/);
  assert.match(titreDeLaPeriode('semaine', '2026-12-30', 'fr'), /^28 déc\. 2026\s*–\s*3 janv\. 2027$/);
});

test('sans les week-ends : la semaine montrée, sa période et son titre vont du lundi au vendredi ; le mois et le jour ne changent pas', () => {
  const sans = { weekEnds: false };
  assert.deepEqual(lignesDeLaVue('semaine', '2026-11-04', 1, sans)[0].map(c => c.jour), ['2026-11-02', '2026-11-03', '2026-11-04', '2026-11-05', '2026-11-06']);
  assert.deepEqual(periodeDe('semaine', '2026-11-04', 1, sans), { debut: '2026-11-02', fin: '2026-11-06' });
  assert.match(titreDeLaPeriode('semaine', '2026-11-04', 'fr', 1, sans), /^2\s*–\s*6 nov\. 2026$/);
  assert.equal(lignesDeLaVue('mois', '2026-11-03', 1, sans).length, 6);
  assert.equal(lignesDeLaVue('mois', '2026-11-03', 1, sans)[0].length, 7);
  assert.deepEqual(periodeDe('jour', '2026-11-07', 1, sans), { debut: '2026-11-07', fin: '2026-11-07' }, 'un samedi reste visible en vue Jour');
  assert.deepEqual(periodeDe('mois', '2026-11-03', 1, sans), { debut: '2026-11-01', fin: '2026-11-30' });
});

test('formatHeure : « 09:30 » par défaut, « 9 h 30 » ou « 9:30 AM » en lisible, avec des espaces insécables', () => {
  assert.equal(formatHeure(570, 'fr'), '09:30');
  assert.equal(formatHeure(570, 'en'), '09:30');
  assert.equal(formatHeure(0, 'fr'), '00:00');
  assert.equal(formatHeure(570, 'fr', 'lisible'), '9\u00a0h\u00a030');
  assert.equal(formatHeure(540, 'fr', 'lisible'), '9\u00a0h');
  assert.equal(formatHeure(0, 'fr', 'lisible'), '0\u00a0h');
  assert.equal(formatHeure(1440, 'fr', 'lisible'), '0\u00a0h', 'la fin de la journée s\'écrit minuit');
  assert.equal(formatHeure(1325, 'fr', 'lisible'), '22\u00a0h\u00a005');
  assert.equal(formatHeure(570, 'en', 'lisible'), '9:30\u00a0AM');
  assert.equal(formatHeure(0, 'en', 'lisible'), '12\u00a0AM');
  assert.equal(formatHeure(720, 'en', 'lisible'), '12\u00a0PM');
  assert.equal(formatHeure(13 * 60 + 5, 'en', 'lisible'), '1:05\u00a0PM');
});

test('vue « Personnalisée » (demande de Calendar+ du 03/12) : seulement les jours choisis de la semaine, dans son ordre ; titre et période les suivent ; elle avance d\'une semaine', async () => {
  const { joursDeSemaine, joursVisiblesValides } = await import('../js/calendrier/noyau/dates.js');
  // Semaine du lundi 2 au dimanche 8 novembre 2026.
  assert.deepEqual(joursDeSemaine('2026-11-04', 1, { jours: [1, 3, 6] }), ['2026-11-02', '2026-11-04', '2026-11-07']);
  assert.deepEqual(joursDeSemaine('2026-11-04', 1, { weekEnds: false, jours: [6, 7] }), ['2026-11-07', '2026-11-08'], 'les jours choisis passent avant « sans les week-ends »');
  assert.deepEqual(joursDeSemaine('2026-11-04', 0, { jours: [7, 1] }), ['2026-11-01', '2026-11-02'], 'semaine du dimanche : dans l\'ordre de la semaine');
  assert.deepEqual(joursVisiblesValides([3, 3, 0, 8, 2.5, 'x', 1]), [3, 1]);
  assert.deepEqual(joursVisiblesValides([]), [1, 2, 3, 4, 5, 6, 7], 'aucun jour : tous');
  assert.deepEqual(joursVisiblesValides(null), [1, 2, 3, 4, 5, 6, 7]);
  assert.equal(joursDeSemaine('2026-11-04', 1, { jours: [] }).length, 7);
  assert.deepEqual(lignesDeLaVue('semaine', '2026-11-04', 1, { jours: [2, 4] })[0].map(c => c.jour), ['2026-11-03', '2026-11-05']);
  assert.deepEqual(periodeDe('semaine', '2026-11-04', 1, { jours: [2, 4] }), { debut: '2026-11-03', fin: '2026-11-05' });
  assert.equal(titreDeLaPeriode('semaine', '2026-11-04', 'fr', 1, { jours: [2, 4] }), '3–5 nov. 2026', 'le titre va du premier au dernier jour montré');
  assert.equal(voisin('semaine', '2026-11-04', 1), '2026-11-11');
  assert.equal(vueValide('personnalisee'), 'personnalisee');
});
