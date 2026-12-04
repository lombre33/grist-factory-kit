// Les noms de la suite à un seul endroit (js/noms.js) : `{nom.gfs}`, `{nom.suite}`, `{nom.marque}` et `{nom.site}` dans une phrase, mis par le moteur de traduction du kit ;
// renommer la suite = changer NOMS ; en marque blanche (marque=0), l'hôte s'appelle « Explorateur+ » (« Explorer+ » en anglais) et la marque et le site ne disent rien ;
// « de » et « que » s'élident devant un nom qui commence par une voyelle. Aucune variable d'une app ne rencontre ces noms (le point).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { NOMS, NOMS_MARQUE_BLANCHE, namesFor, fillNames, Noms } from '../js/noms.js';
import { createI18n } from '../js/i18n.js';

const fr = white => namesFor({ whiteLabel: white, lang: 'fr' });
const en = white => namesFor({ whiteLabel: white, lang: 'en' });

test('sans marque blanche : les noms de la suite, dans les deux langues', () => {
  assert.deepEqual(fr(false), NOMS);
  assert.equal(fillNames('{nom.gfs} refuse. {nom.suite}, par {nom.marque} ({nom.site})', fr(false), 'fr'), 'GFS refuse. Grist Factory Suite, par Grist Factory (grist-factory.fr)');
  assert.equal(fillNames('{nom.gfs} refuses', en(false), 'en'), 'GFS refuses');
});

test('en marque blanche : l\'hôte par sa fonction, la marque et le site vides', () => {
  assert.equal(fillNames('{nom.gfs} ne la change pas', fr(true), 'fr'), 'Explorateur+ ne la change pas');
  assert.equal(fillNames('{nom.suite} le sert', fr(true), 'fr'), 'Explorateur+ le sert');
  assert.equal(fillNames('{nom.gfs} will not change it', en(true), 'en'), 'Explorer+ will not change it');
  assert.equal(fillNames('[{nom.marque}][{nom.site}]', fr(true), 'fr'), '[][]');
  assert.deepEqual(namesFor({ whiteLabel: true, lang: 'de' }), NOMS_MARQUE_BLANCHE.fr);
});

test('français : « de » et « que » s\'élident devant « Explorateur+ », pas devant « GFS » ni en anglais', () => {
  assert.equal(fillNames('les règles de {nom.gfs} et de {nom.suite}', fr(true), 'fr'), 'les règles d’Explorateur+ et d’Explorateur+');
  assert.equal(fillNames('De {nom.gfs} : tant que {nom.gfs} sait, lorsque {nom.gfs} lit', fr(true), 'fr'), 'D’Explorateur+ : tant qu’Explorateur+ sait, lorsqu’Explorateur+ lit');
  assert.equal(fillNames('les règles de {nom.gfs}, pour que {nom.gfs} lise', fr(false), 'fr'), 'les règles de GFS, pour que GFS lise');
  assert.equal(fillNames('the rules of {nom.gfs}', en(true), 'en'), 'the rules of Explorer+');
  assert.equal(fillNames('Code de {nom.gfs} ; Mode de {nom.gfs}', fr(true), 'fr'), 'Code d’Explorateur+ ; Mode d’Explorateur+');
  assert.equal(fillNames('à {nom.gfs}, chez {nom.gfs}, par {nom.gfs}', fr(true), 'fr'), 'à Explorateur+, chez Explorateur+, par Explorateur+');
});

test('renommer la suite : un seul endroit, et les phrases suivent', () => {
  const renamed = { ...NOMS, gfs: 'Zorg', suite: 'Zorg Suite' };
  assert.equal(fillNames('{nom.gfs} lit ; les règles de {nom.gfs} ; {nom.suite}', renamed, 'fr'), 'Zorg lit ; les règles de Zorg ; Zorg Suite');
});

test('une phrase sans nom, ou un nom écrit en dur, passe telle quelle ; une variable de l\'app (`{site}`, `{suite}`) n\'est jamais prise pour un nom', () => {
  assert.equal(fillNames('Rien à dire', fr(true), 'fr'), 'Rien à dire');
  assert.equal(fillNames('GFS_Fichiers et gfs.json', fr(true), 'fr'), 'GFS_Fichiers et gfs.json');
  assert.equal(fillNames('Voir {site} et la {suite}', fr(true), 'fr'), 'Voir {site} et la {suite}');
  assert.equal(fillNames(undefined, fr(true), 'fr'), undefined);
});

test('I18n.t du kit : les noms d\'abord, puis les variables ; le nom d\'un document qui s\'écrit `{nom.gfs}` n\'est pas relu ; la langue suit', () => {
  const strings = { 'a.phrase': { fr: '{nom.gfs} a lu « {name} » (règles de {nom.gfs})', en: '{nom.gfs} read “{name}”' } };
  const plain = createI18n({ strings, language: 'fr', white: false });
  assert.equal(plain.t('a.phrase', { name: 'Budget' }), 'GFS a lu « Budget » (règles de GFS)');
  assert.equal(plain.t('a.phrase', { name: '{nom.gfs}' }), 'GFS a lu « {nom.gfs} » (règles de GFS)');
  const white = createI18n({ strings, language: 'fr', white: true });
  assert.equal(white.t('a.phrase', { name: 'Budget' }), 'Explorateur+ a lu « Budget » (règles d’Explorateur+)');
  white.setLanguage('en');
  assert.equal(white.t('a.phrase', { name: 'Budget' }), 'Explorer+ read “Budget”');
});

test('Noms.fill : une app sans le moteur du kit, d\'après l\'adresse de la page', () => {
  assert.equal(Noms.fill('{nom.gfs} lit', 'fr', '?marque=0'), 'Explorateur+ lit');
  assert.equal(Noms.fill('{nom.gfs} lit', 'fr', '?gfs=0'), 'GFS lit');
  assert.equal(Noms.of('en', '?x=1&marque=0').gfs, 'Explorer+');
  assert.equal(Noms.of('en', '').suite, 'Grist Factory Suite');
});
