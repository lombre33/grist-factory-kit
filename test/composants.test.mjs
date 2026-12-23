// Les composants communs (css/composants.css, js/grey.js) : des jetons seulement, le contraste du grisé en clair et en sombre, les trois tailles de bouton et ce que fait le grisé au clic.
// L'apparence réelle (tailles rendues, contrastes tels que le navigateur les peint, clavier des onglets) est aux essais du navigateur (navigateur/scenarios-composants.mjs).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

import { light, dark, hexOnly, ratio } from './jetons.mjs';
import { Grey } from '../js/grey.js';
import { KIT_STRINGS } from '../js/i18n.js';
import { code } from './sources.mjs';

const css = readFileSync(new URL('../css/composants.css', import.meta.url), 'utf8');
const windows = readFileSync(new URL('../css/windows.css', import.meta.url), 'utf8');
const rule = (text, selector) => {
  const start = text.indexOf(`${selector} {`);
  assert.ok(start >= 0, `${selector} absent`);
  return text.slice(text.indexOf('{', start) + 1, text.indexOf('}', start));
};

test('la feuille des composants n\'emploie que des jetons : ni couleur, ni z-index, ni police, ni adresse en dur', () => {
  const body = code(css.replace(/\/\*[\s\S]*?\*\//g, ''));
  assert.doesNotMatch(body, /#[0-9a-fA-F]{3,8}\b|\brgba?\(|\bhsla?\(/, 'couleur en dur');
  assert.doesNotMatch(body, /z-index|@font-face|@import|url\(/);
  assert.doesNotMatch(body, /(?<![\w-])(?:red|blue|white|black|gray|grey)(?![\w-])/i, 'nom de couleur');
});

test('trois tailles de bouton (24, 26, 30), une graisse, un rayon pris à l\'ambiance', () => {
  assert.match(rule(css, '.gf-btn'), /--gf-btn-h:\s*26px/);
  assert.match(rule(css, '.gf-btn-sm'), /--gf-btn-h:\s*24px/);
  assert.match(rule(css, '.gf-btn-lg'), /--gf-btn-h:\s*30px/);
  assert.match(rule(css, '.gf-btn'), /font-weight:\s*600/);
  assert.match(rule(css, '.gf-btn'), /border-radius:\s*var\(--radius-btn,\s*var\(--radius-sm,\s*7px\)\)/);
  assert.deepEqual([...new Set([...css.matchAll(/font-weight:\s*(\d+)/g)].map(match => match[1]))], ['600'], 'une seule graisse, 600');
});

test('le grisé : bord en pointillé, texte discret, aucune transparence, jamais caché', () => {
  const greyed = rule(css, '.gf-greyed, .gf-greyed:hover, .gf-btn.gf-greyed, .gf-btn.gf-greyed:hover');
  assert.match(greyed, /border-style:\s*dashed/);
  assert.match(greyed, /color:\s*var\(--text-muted\)/);
  assert.match(greyed, /opacity:\s*1\b/);
  assert.doesNotMatch(css, /\.gf-greyed[^{]*\{[^}]*(?:display:\s*none|visibility:\s*hidden)/);
});

test('un seul titre de section : 13 px, demi-gras, casse normale', () => {
  const title = rule(css, '.gf-section-title');
  assert.match(title, /font-size:\s*13px/);
  assert.match(title, /font-weight:\s*600/);
  assert.match(title, /text-transform:\s*none/);
});

// Ce que la feuille pose l'un sur l'autre : le texte du grisé sur les fonds où un bouton, une ligne ou un onglet peut se trouver, et le bord en pointillé (3:1, un élément d'interface).
const GREYED_ON = ['--surface', '--surface-sunken', '--bg', '--accent-soft'];
for (const [name, set, onSurface] of [['clair', hexOnly(light), 5.4], ['sombre', { ...hexOnly(light), ...hexOnly(dark) }, 6.3]]) {
  test(`le grisé se lit en ${name} : 4,5:1 sur tous les fonds, ${onSurface}:1 sur celui d'une fenêtre, bord à 3:1`, () => {
    for (const background of GREYED_ON) assert.ok(ratio(set['--text-muted'], set[background]) >= 4.5, `--text-muted sur ${background} : ${ratio(set['--text-muted'], set[background]).toFixed(2)}`);
    assert.ok(ratio(set['--text-muted'], set['--surface']) >= onSurface - 0.05, `${ratio(set['--text-muted'], set['--surface']).toFixed(2)} sur ${onSurface}`);
    assert.ok(ratio(set['--text-muted'], set['--surface']) >= 3, 'bord en pointillé');
  });
  test(`les autres paires des composants tiennent 4,5:1 en ${name}`, () => {
    const pairs = [['--on-accent', '--accent-solid'], ['--on-accent', '--accent-solid-hover'], ['--danger-ink', '--surface'], ['--danger-ink', '--danger-soft'], ['--text', '--surface-sunken'], ['--text', '--surface'], ['--text-muted', '--surface']];
    for (const [text, background] of pairs) assert.ok(ratio(set[text], set[background]) >= 4.5, `${text} sur ${background} : ${ratio(set[text], set[background]).toFixed(2)}`);
  });
}

test('un bouton de fenêtre grisé a le même rendu que .gf-greyed, sans dépendre de composants.css', () => {
  assert.match(windows, /\.pp-modal-actions button\[aria-disabled="true"\]/);
  assert.match(rule(windows, '.pp-modal-actions button[aria-disabled="true"], .pp-modal-actions button[aria-disabled="true"]:hover, .pp-modal-actions button.pp-modal-primary[aria-disabled="true"]:hover'), /border-style:\s*dashed[^}]*opacity:\s*1/);
});

test('le titre de l\'explication d\'un grisé est dit en français et en anglais', () => {
  assert.ok(KIT_STRINGS['kit.greyed'].fr && KIT_STRINGS['kit.greyed'].en);
});

// Un élément minimal : ce que Grey lui demande (classes, attributs, écouteurs en capture) et un clic qui suit l'ordre du navigateur (capture, puis bulle), arrêtable.
function fakeElement(title = null) {
  const attrs = new Map(title === null ? [] : [['title', title]]);
  const classes = new Set();
  const listeners = [];
  const calls = [];
  return {
    calls, classes, attrs,
    classList: { add: name => classes.add(name), remove: name => classes.delete(name), contains: name => classes.has(name) },
    getAttribute: name => (attrs.has(name) ? attrs.get(name) : null),
    setAttribute: (name, value) => attrs.set(name, String(value)),
    removeAttribute: name => attrs.delete(name),
    addEventListener: (type, fn, capture) => listeners.push({ type, fn, capture: !!capture }),
    removeEventListener: (type, fn, capture) => { const at = listeners.findIndex(l => l.type === type && l.fn === fn && l.capture === !!capture); if (at >= 0) listeners.splice(at, 1); },
    listenerCount: () => listeners.length,
    click() {
      const event = { prevented: false, stopped: false, preventDefault() { this.prevented = true; }, stopImmediatePropagation() { this.stopped = true; } };
      for (const l of listeners.filter(item => item.type === 'click' && item.capture)) if (!event.stopped) l.fn(event);
      for (const l of listeners.filter(item => item.type === 'click' && !item.capture)) if (!event.stopped) l.fn(event);
      return event;
    },
  };
}

test('griser : visible, aria-disabled, raison en infobulle ; un clic explique et ne fait pas le geste', () => {
  const el = fakeElement();
  const explained = [];
  el.addEventListener('click', () => el.calls.push('geste'));
  Grey.set(el, 'Choisissez d\'abord un document.', { explain: (reason, target) => explained.push([reason, target]) });
  assert.ok(Grey.is(el) && el.classes.has('gf-greyed'));
  assert.equal(el.getAttribute('aria-disabled'), 'true');
  assert.equal(el.getAttribute('title'), 'Choisissez d\'abord un document.');
  assert.ok(!el.attrs.has('disabled'), 'jamais `disabled` : le focus et l\'infobulle restent');
  const event = el.click();
  assert.deepEqual(el.calls, [], 'le geste de l\'app n\'a pas eu lieu');
  assert.ok(event.prevented && event.stopped);
  assert.deepEqual(explained, [['Choisissez d\'abord un document.', el]]);
});

test('griser deux fois ne pose qu\'un écouteur et met la raison à jour ; dégriser rend tout, l\'infobulle d\'origine aussi', () => {
  const el = fakeElement('Enregistrer');
  const explained = [];
  const explain = reason => explained.push(reason);
  el.addEventListener('click', () => el.calls.push('geste'));
  Grey.set(el, 'Raison 1', { explain });
  Grey.set(el, 'Raison 2', { explain });
  assert.equal(el.listenerCount(), 2, 'un écouteur de l\'app et un seul de Grey');
  el.click();
  assert.deepEqual(explained, ['Raison 2']);
  assert.equal(el.getAttribute('title'), 'Raison 2');
  Grey.set(el, '');
  assert.ok(!Grey.is(el) && !el.classes.has('gf-greyed'));
  assert.ok(!el.attrs.has('aria-disabled'));
  assert.equal(el.getAttribute('title'), 'Enregistrer');
  assert.equal(el.listenerCount(), 1);
  el.click();
  assert.deepEqual(el.calls, ['geste'], 'le geste de l\'app revient');
  assert.deepEqual(explained, ['Raison 2'], 'plus d\'explication');
});

test('dégriser un élément qui n\'a jamais été grisé ne fait rien ; sans infobulle d\'origine, il n\'en garde pas', () => {
  const el = fakeElement();
  assert.equal(Grey.set(el, ''), el);
  Grey.set(el, 'Raison');
  Grey.set(el, null);
  assert.ok(!el.attrs.has('title'));
});
