// Les composants communs des apps Grist Factory : le bouton, le grisé, l'écran vide, les onglets, le titre de section et la liste des tables à créer (css/composants.css). Une app les prend au lieu d'écrire les
// siens : un seul jeu de boutons, un seul rendu du grisé, d'un écran vide, d'un onglet, d'un titre, dans GFS et dans toutes les apps. Aucun texte ici sauf le titre par défaut de
// l'explication d'un grisé (I18n, clé `kit.greyed`) ; les libellés viennent de l'appelant. Rien n'est écrit en ligne : des classes et des attributs, la politique de sécurité du contenu
// d'une app hébergée reste respectée.
//   Components.button({ label?, icon?, size?, variant?, title?, type?, onClick?, reason?, explain?, ariaLabel? }) -> <button>
//       size : 'sm' (24 px, dans une ligne), 'md' (26 px, dans une barre, par défaut), 'lg' (30 px, dans une fenêtre) ; variant : 'primary' (le bleu plein : UN seul par écran,
//       à l'action), 'quiet', 'danger', ou rien ; `icon` : un nœud SVG au trait (charte : une icône = une fonction) ; un bouton sans `label` porte un `ariaLabel`.
//       `reason` : le bouton est grisé (voir `grey`).
//   Components.grey(element, reason, { explain?, title? }) -> element
//       Grise un élément qui ne peut pas servir tout de suite : visible, bord en pointillé, texte discret, raison en infobulle ; le clic ne fait pas le geste, il explique :
//       `explain(reason, element)`, par défaut une fenêtre d'information (`Dialogs.notice`) titrée `title` (« Pas disponible pour le moment »). `reason` vide : l'élément redevient normal.
//   Components.emptyState({ icon?, title, text?, action? }) -> <div>      une icône (nœud SVG), un titre, une phrase, un bouton (nœud, par exemple de Components.button)
//   Components.tabs({ label, tabs, active?, onChoose? }) -> { element, choose(id), active() }
//       tabs : [{ id, label, reason? }] (`reason` : l'onglet est grisé) ; les flèches, Début et Fin changent d'onglet, Tab y entre une seule fois (tabindex itinérant) ; `label` nomme la
//       rangée pour un lecteur d'écran ; `onChoose(id)` n'est appelé que pour un onglet qui change. Les panneaux restent à l'app (aria-controls : `panel` de l'onglet).
//   Components.sectionTitle(text, { level?, id? }) -> <h3>              13 px, demi-gras, casse normale ; `level` : 2 à 6, 3 par défaut
//   Components.tablesList(tables, { labelledBy? }) -> <ul>              les tables qu'une fenêtre propose de créer : une ligne par table, son nom puis « : » et son rôle en gris ;
//       `tables` : [{ name, role? }] ; elle défile à partir de six lignes (js/tables-liste.js ; `Dialogs.confirm({ tables })` la pose déjà)
import { h } from './dom.js';
import { I18n } from './i18n.js';
import { Dialogs } from './dialogs.js';
import { Grey } from './grey.js';
import { tablesList } from './tables-liste.js';
import { once } from './once.js';

once('composants', import.meta.url);

const SIZES = { sm: 'gf-btn-sm', md: '', lg: 'gf-btn-lg' };
const VARIANTS = { primary: 'gf-btn-primary', quiet: 'gf-btn-quiet', danger: 'gf-btn-danger' };

// Ce que fait le clic sur un grisé quand l'app n'a pas dit autre chose : une fenêtre d'information.
function explainByDialog(title) {
  return reason => { Dialogs.notice({ title: title || I18n.t('kit.greyed'), message: reason }); };
}

function grey(element, reason, opts = {}) {
  return Grey.set(element, reason, { explain: opts.explain || explainByDialog(opts.title) });
}

function button(opts = {}) {
  const classes = ['gf-btn', SIZES[opts.size] || '', VARIANTS[opts.variant] || ''].filter(Boolean).join(' ');
  const el = h('button', { type: opts.type || 'button', class: classes, title: opts.title, 'aria-label': opts.label ? null : opts.ariaLabel }, opts.icon || null, opts.label || null);
  if (opts.onClick) el.addEventListener('click', opts.onClick);
  if (opts.reason) grey(el, opts.reason, opts);
  return el;
}

function emptyState(opts = {}) {
  const icon = opts.icon ? h('div', { class: 'gf-empty-icon', 'aria-hidden': 'true' }, opts.icon) : null;
  return h('div', { class: 'gf-empty' }, icon, h('p', { class: 'gf-empty-title' }, opts.title || ''), opts.text ? h('p', { class: 'gf-empty-text' }, opts.text) : null, opts.action || null);
}

function sectionTitle(text, opts = {}) {
  const level = Math.min(6, Math.max(2, Number(opts.level) || 3));
  return h(`h${level}`, { class: 'gf-section-title', id: opts.id }, text);
}

// Les onglets : le choix change `aria-selected` et le tabindex itinérant ; un onglet grisé reste dans la rangée, au clavier comme à la souris, et explique au lieu de s'ouvrir.
function tabs(opts = {}) {
  const items = (opts.tabs || []).map(tab => ({ ...tab }));
  let selected = items.some(tab => tab.id === opts.active && !tab.reason) ? opts.active : (items.find(tab => !tab.reason) || {}).id;
  const buttons = new Map();
  const element = h('div', { class: 'gf-tabs', role: 'tablist', 'aria-label': opts.label || null });
  const paint = () => buttons.forEach((el, id) => {
    el.setAttribute('aria-selected', String(id === selected));
    el.tabIndex = id === selected ? 0 : -1;
  });
  function choose(id) {
    const tab = items.find(candidate => candidate.id === id);
    if (!tab || tab.reason || id === selected) return;
    selected = id;
    paint();
    if (opts.onChoose) opts.onChoose(id);
  }
  items.forEach(tab => {
    const el = h('button', { type: 'button', class: 'gf-tab', role: 'tab', id: tab.domId || null, 'aria-controls': tab.panel || null }, tab.label);
    el.addEventListener('click', () => choose(tab.id));
    if (tab.reason) grey(el, tab.reason, opts);
    buttons.set(tab.id, el);
    element.append(el);
  });
  element.addEventListener('keydown', event => {
    const step = { ArrowRight: 1, ArrowLeft: -1, Home: 'first', End: 'last' }[event.key];
    if (step === undefined) return;
    const ids = items.map(tab => tab.id);
    const at = Math.max(0, ids.findIndex(id => buttons.get(id) === document.activeElement));
    const next = step === 'first' ? 0 : (step === 'last' ? ids.length - 1 : (at + step + ids.length) % ids.length);
    event.preventDefault();
    buttons.get(ids[next]).focus();
    if (!items[next].reason) choose(ids[next]);
  });
  paint();
  return { element, choose, active: () => selected };
}

export const Components = { button, grey, emptyState, tabs, sectionTitle, tablesList };
