// Les vues du correctif 0003 (maquette v4.1) : les cartes du mode « Événements » (ordre, heure écrite, colonnes minces), l'Année (teintes, nombres, cases vides selon le premier jour de
// la semaine) et la Liste (départ, ordre, groupes, pages, motif des affiches). Le noyau seulement : le dessin se mesure dans le navigateur (navigateur/scenarios-calendrier-vues.mjs).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { normaliser } from '../js/calendrier/noyau/evenements.js';
import { cartesDuJour, casesDeLAnnee, casesDuMois, colonnesDeCartes, heureDeLaCarte, ongletVoisin } from '../js/calendrier/noyau/cartes.js';
import { moisDeLAnnee, niveauDuJour, nombresParJour } from '../js/calendrier/noyau/annee.js';
import { listeAPartirDe, motifDe, PAR_PAGE } from '../js/calendrier/noyau/liste.js';
import { joursDeSemaine } from '../js/calendrier/noyau/dates.js';

const evenements = lignes => normaliser(lignes).evenements;
const ids = liste => liste.map(e => e.id);

const SEMAINE = evenements([
  { id: 1, titre: 'Point hebdo', debut: '2026-11-23T09:00', fin: '2026-11-23T09:30', categorie: 'Réunion' },
  { id: 2, titre: 'Répondre au sondage', debut: '2026-11-23' },
  { id: 3, titre: 'Atelier', debut: '2026-11-23T10:00', fin: '2026-11-23T11:30' },
  { id: 4, titre: 'Séminaire', debut: '2026-11-24T14:00', fin: '2026-11-26T12:00' },
  { id: 5, titre: 'Congé', debut: '2026-11-25', fin: '2026-11-27' },
  { id: 6, titre: 'Brocante', debut: '2026-11-28T10:00', fin: '2026-11-28T12:00' },
  { id: 7, titre: 'À planifier' },
]);

test('cartes d\'un jour : la journée d\'abord, puis par heure ; un événement de plusieurs jours sur chacun', () => {
  assert.deepEqual(ids(cartesDuJour(SEMAINE, '2026-11-23')), [2, 1, 3]);
  assert.deepEqual(ids(cartesDuJour(SEMAINE, '2026-11-25')), [5, 4], 'le séminaire, commencé la veille, compte comme une journée ; puis par titre');
  assert.deepEqual(ids(cartesDuJour(SEMAINE, '2026-11-29')), []);
});

test('l\'heure d\'une carte : début et fin le même jour, « dès » le premier jour, « jusqu\'à » le dernier, « journée » au milieu et sans heure', () => {
  const [point, sondage, , seminaire] = SEMAINE;
  assert.deepEqual(heureDeLaCarte(point, '2026-11-23'), { sorte: 'jour', debut: 540, fin: 570 });
  assert.deepEqual(heureDeLaCarte(sondage, '2026-11-23'), { sorte: 'journee', debut: null, fin: null });
  assert.deepEqual(heureDeLaCarte(seminaire, '2026-11-24'), { sorte: 'debut', debut: 840, fin: null });
  assert.deepEqual(heureDeLaCarte(seminaire, '2026-11-25'), { sorte: 'journee', debut: null, fin: null });
  assert.deepEqual(heureDeLaCarte(seminaire, '2026-11-26'), { sorte: 'fin', debut: null, fin: 720 });
  const [sansFin] = evenements([{ id: 1, debut: '2026-11-23T09:00' }]);
  assert.deepEqual(heureDeLaCarte(sansFin, '2026-11-23'), { sorte: 'jour', debut: 540, fin: null }, 'une fin non dite ne s\'invente pas');
});

test('colonnes minces : un jour vide se réduit quand c\'est un week-end ou qu\'un autre jour a quelque chose ; jamais dans la vue Jour', () => {
  const jours = joursDeSemaine('2026-11-23');
  const minces = colonnesDeCartes(SEMAINE, jours).filter(c => c.mince).map(c => c.jour);
  assert.deepEqual(minces, ['2026-11-29']);
  const vide = colonnesDeCartes([], jours);
  assert.deepEqual(vide.filter(c => c.mince).map(c => c.jour), ['2026-11-28', '2026-11-29'], 'une semaine vide garde ses jours ouvrés pleins');
  assert.equal(colonnesDeCartes([], ['2026-11-29'])[0].mince, false);
});

test('onglets des jours au clavier : → et ← au voisin, en boucle ; Début et Fin aux bouts ; une autre touche ne choisit rien', () => {
  const jours = ['2026-11-02', '2026-11-03', '2026-11-04'];
  assert.equal(ongletVoisin(jours, '2026-11-03', 'ArrowRight'), '2026-11-04');
  assert.equal(ongletVoisin(jours, '2026-11-03', 'ArrowLeft'), '2026-11-02');
  assert.equal(ongletVoisin(jours, '2026-11-04', 'ArrowRight'), '2026-11-02', 'du dernier au premier');
  assert.equal(ongletVoisin(jours, '2026-11-02', 'ArrowLeft'), '2026-11-04', 'du premier au dernier');
  assert.equal(ongletVoisin(jours, '2026-11-03', 'Home'), '2026-11-02');
  assert.equal(ongletVoisin(jours, '2026-11-03', 'End'), '2026-11-04');
  assert.equal(ongletVoisin(jours, '2026-11-07', 'ArrowRight'), '2026-11-03', 'un jour courant hors des onglets compte comme le premier');
  for (const touche of ['ArrowDown', 'Enter', ' ', 't']) assert.equal(ongletVoisin(jours, '2026-11-03', touche), null, touche);
  assert.equal(ongletVoisin([], '2026-11-03', 'ArrowRight'), null);
});

test('Année : le niveau de teinte d\'un jour (rien, 1, 2 ou 3, 4 et plus)', () => {
  assert.deepEqual([0, 1, 2, 3, 4, 9].map(niveauDuJour), [0, 1, 2, 2, 3, 3]);
});

test('Année : les nombres par jour, un événement de plusieurs jours sur chacun, coupé aux bornes de l\'année', () => {
  const lignes = evenements([
    { id: 1, debut: '2026-12-30', fin: '2027-01-02' },
    { id: 2, debut: '2026-12-31T09:00', fin: '2026-12-31T10:00' },
    { id: 3, debut: '2025-06-01', fin: '2025-06-03' },
  ]);
  const nombres = nombresParJour(lignes, '2026');
  assert.deepEqual([...nombres], [['2026-12-30', 1], ['2026-12-31', 2]]);
  assert.deepEqual([...nombresParJour(lignes, '2027')], [['2027-01-01', 1], ['2027-01-02', 1]]);
});

test('Année : douze mois, le nombre des événements qui touchent chacun, des cases vides avant le premier selon le premier jour de la semaine', () => {
  const mois = moisDeLAnnee(SEMAINE, 2026);
  assert.equal(mois.length, 12);
  assert.deepEqual(mois.map(m => m.mois).slice(0, 2), ['2026-01-01', '2026-02-01']);
  const novembre = mois[10];
  assert.equal(novembre.nombre, 6, 'six événements datés en novembre ; la ligne sans date n\'y est pas');
  assert.equal(novembre.cases.filter(c => c.jour === null).length, 6, 'le 1er novembre 2026 est un dimanche : six cases vides avant, la semaine commençant le lundi');
  assert.equal(moisDeLAnnee(SEMAINE, 2026, 0)[10].cases.filter(c => c.jour === null).length, 0, 'la semaine qui commence le dimanche : aucune');
  assert.equal(novembre.cases.filter(c => c.jour).length, 30);
  const le23 = novembre.cases.find(c => c.jour === '2026-11-23');
  assert.deepEqual([le23.nombre, le23.niveau], [3, 2]);
  assert.equal(mois[1].cases.filter(c => c.jour).length, 28);
  assert.equal(moisDeLAnnee([], 2028)[1].cases.filter(c => c.jour).length, 29, '2028 est bissextile');
  assert.equal(mois[0].nombre, 0);
});

test('Liste : ce qui n\'est pas fini avant le départ, par début puis heure puis titre, groupé par jour de début', () => {
  const { groupes, total, montres } = listeAPartirDe(SEMAINE, '2026-11-24');
  assert.deepEqual([total, montres], [3, 3], 'les trois du 23 sont finis ; la ligne sans date n\'y est pas');
  assert.deepEqual(groupes.map(g => [g.cle, ids(g.evenements)]), [['2026-11-24', [4]], ['2026-11-25', [5]], ['2026-11-28', [6]]]);
  const avant = listeAPartirDe(SEMAINE, '2026-11-25');
  assert.deepEqual(avant.groupes.map(g => g.cle), ['2026-11-24', '2026-11-25', '2026-11-28'], 'commencé la veille et pas fini : sous son jour de début');
  assert.deepEqual(ids(listeAPartirDe(SEMAINE, '2026-11-23').groupes[0].evenements), [2, 1, 3]);
});

test('Liste : par catégorie, dans l\'ordre où elles viennent, celles sans catégorie à la fin', () => {
  const lignes = evenements([
    { id: 1, titre: 'B', debut: '2026-11-24', categorie: 'Réunion' },
    { id: 2, titre: 'A', debut: '2026-11-23' },
    { id: 3, titre: 'C', debut: '2026-11-25', categorie: 'Atelier' },
    { id: 4, titre: 'D', debut: '2026-11-26', categorie: 'Réunion' },
  ]);
  const { groupes } = listeAPartirDe(lignes, '2026-11-23', { groupe: 'categorie' });
  assert.deepEqual(groupes.map(g => [g.cle, ids(g.evenements)]), [['Réunion', [1, 4]], ['Atelier', [3]], ['', [2]]]);
});

test('Liste : les premiers seulement, la suite à la demande', () => {
  const beaucoup = evenements(Array.from({ length: 95 }, (_, i) => ({ id: i + 1, titre: `E${i + 1}`, debut: `2026-12-${String(1 + (i % 28)).padStart(2, '0')}` })));
  assert.equal(PAR_PAGE, 40);
  const premiere = listeAPartirDe(beaucoup, '2026-11-30');
  assert.deepEqual([premiere.total, premiere.montres], [95, 40]);
  assert.equal(premiere.groupes.reduce((n, g) => n + g.evenements.length, 0), 40);
  assert.deepEqual([listeAPartirDe(beaucoup, '2026-11-30', { max: 80 }).montres, listeAPartirDe(beaucoup, '2026-11-30', { max: 200 }).montres], [80, 95]);
  assert.equal(listeAPartirDe(beaucoup, '2026-11-30', { max: -3 }).montres, 0);
});

test('le motif d\'une affiche : six dessins, le même pour un même texte', () => {
  const motifs = ['Réunion', 'Atelier', 'Formation', 'Convivialité', 'Personnel', 'Travail', 'Rendez-vous', ''].map(motifDe);
  assert.ok(motifs.every(m => Number.isInteger(m) && m >= 0 && m < 6), motifs);
  assert.equal(motifDe('Réunion'), motifDe('Réunion'));
  assert.ok(new Set(motifs).size >= 3, 'des catégories différentes ne tombent pas toutes sur le même dessin');
  assert.equal(motifDe(null), motifDe(''));
});

test('modeMoisAnnee : le Mois en cases, une par jour qui a quelque chose (aujourd\'hui aussi), dans l\'ordre des jours', () => {
  const liste = evenements([
    { id: 1, titre: 'Comité', debut: '2026-12-04T14:00' }, { id: 2, titre: 'Atelier', debut: '2026-12-04T09:00' },
    { id: 3, titre: 'Séminaire', debut: '2026-12-09', fin: '2026-12-10' }, { id: 4, titre: 'Ailleurs', debut: '2026-11-30' },
  ]);
  const jours = Array.from({ length: 31 }, (_, i) => `2026-12-${String(i + 1).padStart(2, '0')}`);
  const cases = casesDuMois(liste, jours, '2026-12-03');
  assert.deepEqual(cases.map(c => [c.jour, ids(c.cartes)]), [['2026-12-03', []], ['2026-12-04', [2, 1]], ['2026-12-09', [3]], ['2026-12-10', [3]]]);
  assert.deepEqual(casesDuMois(liste, jours).map(c => c.jour), ['2026-12-04', '2026-12-09', '2026-12-10'], 'sans aujourd\'hui : seulement les jours remplis');
});

test('modeMoisAnnee : l\'Année en douze cases, les événements de chaque mois par date, le jour écrit sur la carte (le 1er pour ce qui a commencé avant)', () => {
  const liste = evenements([
    { id: 1, titre: 'Vœux', debut: '2026-01-08T10:00' }, { id: 2, titre: 'Congé', debut: '2026-01-28', fin: '2026-02-03' },
    { id: 3, titre: 'Salon', debut: '2026-03-14' }, { id: 4, titre: 'Autre année', debut: '2025-12-30' }, { id: 5, titre: 'Bilan', debut: '2026-03-02' },
  ]);
  const cases = casesDeLAnnee(liste, 2026);
  assert.equal(cases.length, 12);
  assert.deepEqual(cases.map(c => c.mois).slice(0, 3), ['2026-01-01', '2026-02-01', '2026-03-01']);
  assert.deepEqual(cases[0].cartes.map(c => [c.evenement.id, c.jour]), [[1, '2026-01-08'], [2, '2026-01-28']]);
  assert.deepEqual(cases[1].cartes.map(c => [c.evenement.id, c.jour]), [[2, '2026-02-01']]);
  assert.deepEqual(cases[2].cartes.map(c => c.evenement.id), [5, 3]);
  assert.deepEqual(cases[11].cartes, []);
});
