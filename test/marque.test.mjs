// La marque blanche (js/marque.js, `whiteLabel` de js/host.js) : l'adresse dit `marque=0`, la pose retire ce que l'app a marqué et le suffixe du titre, sans rien mettre à la place ; sans le
// paramètre, la page ne bouge pas. Une page de poche : des éléments, un titre, <html>. Ce que Grist fait de l'adresse d'un widget et ce que GFS en donne au cadre d'une app se mesurent dans le
// labo de GFS (`labo/run-marque-adresse.mjs`, `run-marque-apps.mjs`).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { whiteLabel } from '../js/host.js';
import { applyWhiteLabel, Marque, REMOVABLE, ROOT_MARK } from '../js/marque.js';

function page(title, marked) {
  const nodes = marked.map(name => ({ name, gone: false, remove() { this.gone = true; } }));
  const root = { attrs: new Map(), setAttribute(name, value) { this.attrs.set(name, value); } };
  const doc = { title, documentElement: root, querySelectorAll(selector) { return selector === REMOVABLE ? nodes.filter(node => !node.gone) : []; } };
  return { doc, nodes, root };
}

test('whiteLabel : seulement marque=0, où qu\'il soit dans l\'adresse, avec ou sans les paramètres de Grist', () => {
  assert.equal(whiteLabel('?marque=0'), true);
  assert.equal(whiteLabel('?language=fr&marque=0&access=full&readonly=false&culture=en-US&language=en-US'), true);
  assert.equal(whiteLabel('?gfs=0&marque=0'), true);
});

test('whiteLabel : toute autre forme laisse la marque', () => {
  for (const search of ['', '?', undefined, null, '?marque', '?marque=', '?marque=1', '?marque=blanche', '?marque-blanche', '?marque=00', '?Marque=0', '?autremarque=0', '?access=full']) {
    assert.equal(whiteLabel(search), false, String(search));
  }
});

test('la pose avec marque=0 : <html> le dit, chaque élément marqué part, le titre perd « · Grist Factory »', () => {
  const { doc, nodes, root } = page('Publipostage+ · Grist Factory', ['logo', 'icone', 'auteur']);
  assert.equal(applyWhiteLabel({ search: '?marque=0', doc }), true);
  assert.equal(root.attrs.get(ROOT_MARK), 'blanche');
  assert.deepEqual(nodes.map(node => node.gone), [true, true, true]);
  assert.equal(doc.title, 'Publipostage+');
});

test('le suffixe du titre : la puce, la barre ou le tiret ; un titre sans marque ne bouge pas ; « Grist Factory » au milieu du titre reste (ce n\'est pas un suffixe)', () => {
  for (const [before, after] of [['Calendrier+ · Grist Factory', 'Calendrier+'], ['Calendrier+ | Grist Factory', 'Calendrier+'], ['Calendrier+ - Grist Factory ', 'Calendrier+'],
    ['Grist Automation Builder', 'Grist Automation Builder'], ['FormPlus', 'FormPlus'], ['Grist Factory · Plan', 'Grist Factory · Plan'], ['', '']]) {
    const { doc } = page(before, []);
    applyWhiteLabel({ search: '?marque=0', doc });
    assert.equal(doc.title, after, before);
  }
});

test('sans le paramètre : rien n\'est retiré, ni attribut, ni titre', () => {
  for (const search of ['', '?gfs=0&access=full', '?marque=1']) {
    const { doc, nodes, root } = page('Publipostage+ · Grist Factory', ['logo', 'auteur']);
    assert.equal(applyWhiteLabel({ search, doc }), false);
    assert.equal(root.attrs.size, 0);
    assert.deepEqual(nodes.map(node => node.gone), [false, false]);
    assert.equal(doc.title, 'Publipostage+ · Grist Factory');
  }
});

test('Marque.start : la première réponse vaut pour la page, un deuxième appel rend la même (et ne repose rien)', () => {
  assert.equal(Marque.on, false);
  const { doc, nodes } = page('Form+ · Grist Factory', ['logo']);
  assert.equal(Marque.start({ search: '?marque=0', doc }), true);
  assert.equal(Marque.on, true);
  assert.equal(doc.title, 'Form+');
  assert.deepEqual(nodes.map(node => node.gone), [true]);
  const again = page('Autre · Grist Factory', ['logo']);
  assert.equal(Marque.start({ search: '', doc: again.doc }), true);
  assert.equal(again.doc.title, 'Autre · Grist Factory');
});
