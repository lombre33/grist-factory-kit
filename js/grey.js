// Le grisé : un élément que l'état de la page ou du document ne permet pas encore d'employer reste VISIBLE, grisé (css/composants.css, `.gf-greyed`), avec sa raison en infobulle ; un clic
// ne fait pas le geste, il explique (charte : « grisé, jamais masqué »).
//   Grey.set(element, raison, { explain })   grise l'élément : `explain(raison, element)` est appelé à chaque clic (ou Entrée, ou Espace sur un bouton) à la place du geste ;
//                                            `raison` vide : l'élément reprend sa place (son infobulle d'origine aussi) ; rend l'élément
//   Grey.is(element)                          vrai tant qu'il est grisé
// Ce n'est PAS `disabled` : un bouton désactivé n'a pas le focus, ne se clique pas et ne dit rien à un lecteur d'écran ; ici il garde le focus, `aria-disabled="true"` et son infobulle.
// Le clic est pris en capture sur l'élément et arrêté (`stopImmediatePropagation`) : ni l'écouteur de l'app, ni un écouteur d'un parent ne le voient. Un élément grisé est un
// <button> ou un lien ; un autre élément, qui réagit au clavier par ses propres écouteurs, n'est pas couvert.
import { once } from './once.js';

once('grey', import.meta.url);

const states = new WeakMap(); // élément -> { reason, explain, title, onClick }

function undo(element, state) {
  element.removeEventListener('click', state.onClick, true);
  element.classList.remove('gf-greyed');
  element.removeAttribute('aria-disabled');
  if (state.title === null) element.removeAttribute('title');
  else element.setAttribute('title', state.title);
  states.delete(element);
}

function set(element, reason, opts = {}) {
  const state = states.get(element);
  if (!reason) {
    if (state) undo(element, state);
    return element;
  }
  const current = state || { title: element.getAttribute('title'), onClick: null };
  current.reason = String(reason);
  current.explain = opts.explain || (() => {});
  if (!state) {
    current.onClick = event => {
      event.preventDefault();
      event.stopImmediatePropagation();
      current.explain(current.reason, element);
    };
    element.addEventListener('click', current.onClick, true);
    states.set(element, current);
  }
  element.classList.add('gf-greyed');
  element.setAttribute('aria-disabled', 'true');
  element.setAttribute('title', current.reason);
  return element;
}

export const Grey = { set, is: element => states.has(element) };
