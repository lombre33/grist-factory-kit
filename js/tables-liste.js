// La liste des tables qu'une fenêtre propose de créer (demande du porteur de GFS, 23/12 : « toutes les modales qui proposent de créer des tables, la lecture des tables comme ça fait
// pâté illisible, peut-être une liste à puces avec le nom de la table et son rôle ? »). Une ligne par table : son nom en demi-gras, puis « : » et son rôle en gris (six à dix mots,
// sans phrase) ; sans rôle, le nom seul : rien n'est inventé. À partir de six tables la liste défile dans la fenêtre (le titre et les boutons restent en place) et prend le clavier
// (Tab y entre, les flèches la font défiler). Les noms et les rôles viennent de l'app : ils entrent comme du texte, jamais comme du HTML. Le style est dans css/composants.css.
//   tablesList(tables, { labelledBy? }) -> <ul class="gf-tables">      tables : [{ name, role? }] ; `labelledBy` nomme la liste quand elle défile (l'id du titre de la fenêtre)
//   fillTablesList(list, tables, { labelledBy? }) -> nombre de lignes    remplit une liste déjà posée (la fenêtre du kit la garde d'une demande à l'autre) et la cache si elle est vide
//   tableEntries(tables) -> [{ name, role }]                              ce qui sera écrit : sans les entrées sans nom, noms et rôles rognés, `role` vide s'il n'est pas un texte
import { h } from './dom.js';
import { once } from './once.js';

once('tables-liste', import.meta.url);

export const TABLES_VISIBLE = 6;

const text = value => (typeof value === 'string' ? value.trim() : '');

export function tableEntries(tables) {
  if (!Array.isArray(tables)) return [];
  return tables.map(table => ({ name: text(table && table.name), role: text(table && table.role) })).filter(entry => entry.name);
}

const line = entry => h('li', { class: 'gf-tables-item' }, h('span', { class: 'gf-tables-name' }, entry.name), entry.role ? h('span', { class: 'gf-tables-role' }, `: ${entry.role}`) : null);

export function fillTablesList(list, tables, opts = {}) {
  const entries = tableEntries(tables);
  list.replaceChildren(...entries.map(line));
  list.hidden = !entries.length;
  const scrolls = entries.length > TABLES_VISIBLE;
  list.classList.toggle('gf-tables-scroll', scrolls);
  if (scrolls) {
    list.setAttribute('tabindex', '0');
    if (opts.labelledBy) list.setAttribute('aria-labelledby', opts.labelledBy);
  } else {
    list.removeAttribute('tabindex');
    list.removeAttribute('aria-labelledby');
  }
  return entries.length;
}

export function tablesList(tables, opts = {}) {
  const list = h('ul', { class: 'gf-tables', role: 'list' });
  fillTablesList(list, tables, opts);
  return list;
}
