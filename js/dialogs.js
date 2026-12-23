// Saisies et confirmations du widget : des fenêtres à la place de window.prompt, window.confirm et window.alert, sur la base commune (js/modal-base.js : titre et boutons fixes, Tab et
// Échap tenus, thème).
//  Dialogs.prompt({ title, label?, message?, value?, placeholder?, confirmLabel?, cancelLabel? }) -> Promise<string | null> (null : annulé ; '' : champ laissé vide)
//  Dialogs.confirm({ title, message, tables?, confirmLabel?, cancelLabel?, danger? }) -> Promise<boolean>
//    tables : [{ name, role? }] : les tables que la fenêtre propose de créer, en liste à puces sous le message, une ligne par table (son nom, puis « : » et son rôle en gris ; sans rôle,
//    le nom seul) ; la liste défile à partir de six tables (js/tables-liste.js). `message` reste UNE phrase : pourquoi, et ce qui ne change pas (« Vos tables ne changent pas. »).
//    danger : une action qui détruit : le bouton de confirmation n'est jamais en bleu plein (liseré et texte de danger, `.pp-modal-confirm-danger`) et le focus arrive sur « Annuler ».
//  Dialogs.choose({ title, message, choices, cancelLabel? }) -> Promise<string | null> (`value` du choix cliqué ; null : annulé, Échap compris)
//    choices : [{ value, label, primary? }] dans l'ordre d'affichage, à droite de « Annuler » (qui reste le premier bouton) ; le focus arrive sur le choix `primary`, à défaut sur
//    « Annuler » (aussi quand le choix `primary` est grisé).
//  Dialogs.notice({ title, message, closeLabel? }) -> Promise<void> (une information, un seul bouton qui ferme ; Échap aussi ; le focus arrive sur lui)
// Un bouton qui ne peut pas servir tout de suite reste GRISÉ, jamais caché (charte) : `reason` sur un choix de `choose` (`choices: [{ value, label, primary?, reason? }]`), `confirmReason` sur
// `prompt` et `confirm` (le bouton de validation). Il garde son libellé, le focus et son infobulle ; un clic ne ferme rien, il écrit la raison sous le message (js/grey.js, css/windows.css).
// Ne s'appelle qu'avec `await` : la fenêtre n'arrête pas le script comme la boîte du navigateur. Une seule fenêtre, réutilisée : une demande qui arrive pendant qu'une autre est
// ouverte annule la première (résolue comme un clic sur Annuler). Aucun texte ici sauf « Annuler », « Valider » et « Fermer » par défaut (I18n, clés `kit.`) ; titre, libellé et verbe
// du bouton viennent de l'appelant.
// Clavier : Entrée valide depuis le champ (pas pendant une composition de texte), Échap annule, Tab tourne entre le champ et les boutons. Le focus arrive sur le champ (texte
// sélectionné) ou sur « Valider » ; pour une confirmation destructrice (`danger`), sur « Annuler », pour qu'un Entrée distrait ne supprime rien. À la fermeture, le focus revient à
// l'élément qui l'avait à l'ouverture.
import { h } from './dom.js';
import { I18n } from './i18n.js';
import { ModalBase } from './modal-base.js';
import { Grey } from './grey.js';
import { fillTablesList } from './tables-liste.js';
import { once } from './once.js';

once('dialogs', import.meta.url);

let win = null;
let refs = null;
let current = null; // demande en cours : { finish(value), cancelValue }

function ensure() {
  if (win) return;
  win = ModalBase.create({
    id: 'pp-dialog-modal', titleId: 'pp-dialog-title', size: 'sm', boxClass: 'pp-dialog-box',
    onEscape: () => { if (current) current.finish(current.cancelValue); },
  });
  const message = h('p', { class: 'pp-dialog-message', id: 'pp-dialog-message' });
  const tables = h('ul', { class: 'gf-tables', id: 'pp-dialog-tables', role: 'list', hidden: true });
  const label = h('label', { class: 'pp-dialog-label', id: 'pp-dialog-input-label', for: 'pp-dialog-input' });
  const input = h('input', { class: 'pp-dialog-input', id: 'pp-dialog-input', type: 'text', autocomplete: 'off' });
  input.spellcheck = false;
  const reason = h('p', { class: 'pp-dialog-reason', id: 'pp-dialog-reason', role: 'status', hidden: true });
  win.body.append(message, tables, label, input, reason);
  const { cancel, ok } = win.addButtons();
  refs = { message, tables, label, input, reason, cancel, ok, choices: [] };
}

// Les boutons d'une demande `choose` n'existent que le temps de la fenêtre : retirés à la fermeture, « Valider » reprend sa place pour la demande suivante.
function clearChoices() {
  refs.choices.forEach(button => button.remove());
  refs.choices = [];
}

// La raison d'un bouton grisé, écrite sous le message au clic (et lue par un lecteur d'écran : `role="status"`).
function showReason(text) {
  refs.reason.textContent = text;
  refs.reason.hidden = false;
}

// Ce que la fenêtre montre pour cette demande : titre, message, champ (saisie seulement) et libellés des deux boutons de base.
function fill(opts, isPrompt, hasChoices) {
  const { message, label, input, cancel, ok } = refs;
  win.title.textContent = opts.title || '';
  message.textContent = opts.message || '';
  message.hidden = !opts.message;
  fillTablesList(refs.tables, opts.tables, { labelledBy: 'pp-dialog-title' });
  label.textContent = opts.label || '';
  label.hidden = !isPrompt || !opts.label;
  input.hidden = !isPrompt;
  input.value = isPrompt && opts.value != null ? String(opts.value) : '';
  input.placeholder = opts.placeholder || '';
  // Le champ est nommé par son libellé, sinon par le titre ; la fenêtre est décrite par le message quand il y en a un.
  input.setAttribute('aria-labelledby', opts.label ? 'pp-dialog-input-label' : 'pp-dialog-title');
  if (opts.message) win.box.setAttribute('aria-describedby', 'pp-dialog-message');
  else win.box.removeAttribute('aria-describedby');
  cancel.textContent = opts.cancelLabel || I18n.t('kit.cancel');
  ok.textContent = opts.confirmLabel || I18n.t('kit.confirm');
  // Une confirmation destructrice (`danger`) n'a jamais son bouton en bleu plein (charte, règle 18) : liseré et texte de danger, comme `.gf-btn-danger`. Le bleu revient à la demande suivante.
  ok.classList.toggle('pp-modal-primary', !opts.danger);
  ok.classList.toggle('pp-modal-confirm-danger', !!opts.danger);
  ok.hidden = hasChoices;
  refs.reason.hidden = true;
  refs.reason.textContent = '';
  Grey.set(ok, opts.confirmReason, { explain: showReason });
}

// Les boutons d'une demande `choose`, à droite d'« Annuler ». Rend celui qui prend le focus : le dernier `primary`, à défaut « Annuler ».
function addChoices(choices, finish) {
  let first = refs.cancel;
  choices.forEach(choice => {
    const button = h('button', { type: 'button', class: choice.primary ? 'pp-modal-primary' : null, on: { click: () => finish(choice.value) } }, choice.label);
    if (choice.reason) Grey.set(button, choice.reason, { explain: showReason });
    win.actions.append(button);
    refs.choices.push(button);
    if (choice.primary && !choice.reason) first = button;
  });
  return first;
}

function ask(opts, kind) {
  ensure();
  if (current) current.finish(current.cancelValue);
  return new Promise(resolve => {
    const { input, cancel, ok } = refs;
    const isPrompt = kind === 'prompt';
    const isNotice = kind === 'notice';
    const choices = kind === 'choose' ? (opts.choices || []) : null;
    const cancelValue = isPrompt || choices ? null : (isNotice ? undefined : false);
    let done = false;
    const finish = value => {
      if (done) return;
      done = true;
      current = null;
      win.hide();
      clearChoices();
      resolve(value);
    };
    current = { finish, cancelValue };
    // Une information n'a qu'un bouton, « Fermer » : celui d'« Annuler », sous son nom ; « Valider » est caché comme pour un choix.
    fill(isNotice ? Object.assign({}, opts, { cancelLabel: opts.closeLabel || I18n.t('kit.close') }) : opts, isPrompt, !!choices || isNotice);
    cancel.onclick = () => finish(cancelValue);
    ok.onclick = () => finish(isPrompt ? input.value : true);
    const firstFocus = choices ? addChoices(choices, finish) : (isPrompt ? input : (isNotice || opts.danger ? cancel : ok));
    input.onkeydown = event => {
      if (event.key !== 'Enter' || event.isComposing) return;
      event.preventDefault();
      ok.click();
    };
    win.show(firstFocus);
    if (isPrompt) input.select();
  });
}

export const Dialogs = {
  prompt: opts => ask(opts || {}, 'prompt'),
  confirm: opts => ask(opts || {}, 'confirm'),
  choose: opts => ask(opts || {}, 'choose'),
  notice: opts => ask(opts || {}, 'notice'),
};
