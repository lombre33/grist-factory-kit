// La vue Gantt (correctif 0006, idée du porteur de Calendrier+ du 02/12/2026) : les jours du mois, les lignes groupées par catégorie, les colonnes coupées aux bords, le titre et la
// navigation du mois. Le noyau seulement : le dessin, le glisser et le clavier se mesurent dans le navigateur (navigateur/scenarios-calendrier-gantt.mjs).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { normaliser } from '../js/calendrier/noyau/evenements.js';
import { joursDuGantt, lignesDuGantt } from '../js/calendrier/noyau/gantt.js';
import { periodeDe, voisin } from '../js/calendrier/noyau/navigation.js';
import { titreDeLaPeriode } from '../js/calendrier/noyau/format.js';

const evenements = lignes => normaliser(lignes).evenements;

test('joursDuGantt : tous les jours du mois, février bissextile compris', () => {
  const nov = joursDuGantt('2026-11-17');
  assert.equal(nov.length, 30);
  assert.deepEqual([nov[0], nov.at(-1)], ['2026-11-01', '2026-11-30']);
  assert.equal(joursDuGantt('2028-02-10').length, 29);
  assert.equal(joursDuGantt('2026-12-31').length, 31);
});

test('lignesDuGantt : groupes par catégorie dans l\'ordre où elles viennent, « sans catégorie » à la fin ; tri par début puis heure, fin, titre', () => {
  const jours = joursDuGantt('2026-11-01');
  const liste = evenements([
    { id: 1, titre: 'Rédaction', debut: '2026-11-10', fin: '2026-11-20', categorie: 'Projet' },
    { id: 2, titre: 'Sans', debut: '2026-11-02' },
    { id: 3, titre: 'Lancement', debut: '2026-11-03', categorie: 'Projet' },
    { id: 4, titre: 'Point', debut: '2026-11-03T09:00', fin: '2026-11-03T10:00', categorie: 'Réunion' },
    { id: 5, titre: 'Atelier', debut: '2026-11-03T08:00', categorie: 'Réunion' },
    { id: 6, titre: 'À planifier', categorie: 'Projet' },
    { id: 7, titre: 'Décembre', debut: '2026-12-02', categorie: 'Projet' },
  ]);
  const { groupes, total } = lignesDuGantt(liste, jours);
  assert.equal(total, 5, 'ni « Sans date » ni un autre mois');
  assert.deepEqual(groupes.map(g => [g.cle, g.lignes.map(l => l.evenement.id)]), [['Projet', [3, 1]], ['Réunion', [5, 4]], ['', [2]]]);
  const redaction = groupes[0].lignes[1];
  assert.deepEqual([redaction.colDebut, redaction.colFin, redaction.avant, redaction.apres], [9, 19, false, false]);
});

test('lignesDuGantt : une barre qui déborde du mois est coupée aux bords, et le dit', () => {
  const jours = joursDuGantt('2026-11-01');
  const [ligne] = lignesDuGantt(evenements([{ id: 1, titre: 'Long', debut: '2026-10-25', fin: '2026-12-03' }]), jours).groupes[0].lignes;
  assert.deepEqual([ligne.colDebut, ligne.colFin, ligne.avant, ligne.apres], [0, 29, true, true]);
  const [fin] = lignesDuGantt(evenements([{ id: 2, debut: '2026-11-28', fin: '2026-12-01' }]), jours).groupes[0].lignes;
  assert.deepEqual([fin.colDebut, fin.colFin, fin.avant, fin.apres], [27, 29, false, true]);
});

test('lignesDuGantt : sans jour ni événement, rien', () => {
  assert.deepEqual(lignesDuGantt(evenements([{ id: 1, debut: '2026-11-02' }]), []), { groupes: [], total: 0 });
  assert.deepEqual(lignesDuGantt([], joursDuGantt('2026-11-01')), { groupes: [], total: 0 });
});

test('le Gantt montre le mois : même période, même titre, même pas que le Mois', () => {
  assert.deepEqual(periodeDe('gantt', '2026-11-17'), { debut: '2026-11-01', fin: '2026-11-30' });
  assert.equal(titreDeLaPeriode('gantt', '2026-11-17', 'fr'), 'Novembre 2026');
  assert.equal(voisin('gantt', '2026-11-17', 1), '2026-12-17');
  assert.equal(voisin('gantt', '2026-01-31', -1), '2025-12-31');
});
