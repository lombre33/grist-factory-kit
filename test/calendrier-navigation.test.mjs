import { test } from 'node:test';
import assert from 'node:assert/strict';
import { jourInitial, voisin, lignesDeLaVue, periodeDe, vueValide, VUES } from '../js/calendrier/noyau/navigation.js';
import { titreDeLaPeriode } from '../js/calendrier/noyau/format.js';

test('le calendrier s\'ouvre sur aujourd\'hui, pas sur la date du premier enregistrement', () => {
  assert.equal(jourInitial(undefined, new Date(2026, 10, 3, 10)), '2026-11-03');
  assert.equal(jourInitial(null, () => new Date(2027, 0, 1)), '2027-01-01');
  assert.equal(jourInitial('n\'importe quoi', new Date(2026, 10, 3)), '2026-11-03');
});

test('un jour demandé par l\'hôte est respecté', () => {
  assert.equal(jourInitial('2026-02-10', new Date(2026, 10, 3)), '2026-02-10');
});

test('vueValide : mois par défaut', () => {
  assert.deepEqual([...VUES], ['mois', 'semaine', 'jour']);
  assert.equal(vueValide('jour'), 'jour');
  assert.equal(vueValide('semaine'), 'semaine');
  for (const faux of ['annee', '', null, undefined, 3]) assert.equal(vueValide(faux), 'mois');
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
