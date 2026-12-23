// La liste des tables qu'une fenêtre propose de créer (js/tables-liste.js) : ce qui entre dans la liste. Le rendu, le défilement et le clavier sont mesurés dans un navigateur
// (navigateur/scenarios-composants.mjs) ; ici, la partie qui ne dépend d'aucun DOM.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { tableEntries, TABLES_VISIBLE } from '../js/tables-liste.js';

test('un nom et un rôle rognés ; une entrée sans nom disparaît', () => {
  assert.deepEqual(tableEntries([{ name: ' Board_Boards ', role: ' les tableaux ' }, { name: '', role: 'sans nom' }, { role: 'sans nom non plus' }, null]), [{ name: 'Board_Boards', role: 'les tableaux' }]);
});

test('sans rôle, le nom seul : rien n\'est inventé', () => {
  assert.deepEqual(tableEntries([{ name: 'Board_Versions' }, { name: 'Board_Live', role: 42 }]), [{ name: 'Board_Versions', role: '' }, { name: 'Board_Live', role: '' }]);
});

test('ce qui n\'est pas une liste donne une liste vide', () => {
  for (const faux of [undefined, null, 'Board_Boards', 3, {}]) assert.deepEqual(tableEntries(faux), [], String(faux));
});

test('la liste défile à partir de six tables', () => {
  assert.equal(TABLES_VISIBLE, 6);
});
