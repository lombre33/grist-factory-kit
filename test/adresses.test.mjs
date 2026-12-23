// La liste des adresses de la suite (js/adresses.js) : sa forme, et ce que `couvre` accepte. GFS en lit la liste pour la fenêtre « Adresses à autoriser » et refuse qu'une de ses pages en nomme une de plus.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { Adresses } from '../js/adresses.js';

const HOTE = /^(\*\.)?([a-z0-9]([a-z0-9-]*[a-z0-9])?\.)+[a-z]{2,}$/;
const APPS = ['gfs', 'publipostage', 'automation', 'form', 'bi', 'calendrier', 'board', 'tuesday', 'sync'];

test('chaque ligne a un id, des hôtes bien formés, un besoin connu et des apps connues', () => {
  const ids = new Set();
  for (const ligne of Adresses.liste) {
    assert.match(ligne.id, /^[a-z]+(-[a-z]+)*$/, ligne.id);
    assert.ok(!ids.has(ligne.id), `id en double : ${ligne.id}`);
    ids.add(ligne.id);
    assert.ok(['requis', 'option'].includes(ligne.besoin), ligne.id);
    assert.ok(ligne.hotes.length > 0, ligne.id);
    for (const hote of ligne.hotes) assert.match(hote, HOTE, `${ligne.id} : ${hote}`);
    assert.ok(ligne.pour.length > 0 && ligne.pour.every(app => APPS.includes(app)), `${ligne.id} : ${ligne.pour}`);
  }
});

test('un hôte n\'est nommé qu\'une fois dans toute la liste', () => {
  const tous = Adresses.liste.flatMap(ligne => ligne.hotes);
  assert.equal(new Set(tous).size, tous.length);
  assert.deepEqual(Adresses.hotes(), tous);
});

test('la liste est figée : une app ne peut ni la changer ni y ajouter une ligne', () => {
  assert.ok(Object.isFrozen(Adresses.liste) && Object.isFrozen(Adresses.liste[0]) && Object.isFrozen(Adresses.liste[0].hotes) && Object.isFrozen(Adresses.liste[0].pour));
  assert.throws(() => { 'use strict'; Adresses.liste.push({}); }, TypeError);
});

test('`hotes(besoin)` : les adresses requises sont le script de Grist et le CDN, rien d\'autre', () => {
  assert.deepEqual(Adresses.hotes('requis'), ['docs.getgrist.com', 'cdn.jsdelivr.net']);
  assert.ok(Adresses.hotes('option').includes('tile.openstreetmap.org'));
  assert.equal(Adresses.hotes('requis').filter(hote => Adresses.hotes('option').includes(hote)).length, 0);
});

test('`couvre` : l\'hôte exact, la casse ignorée ; un joker prend les sous-domaines et jamais le domaine seul', () => {
  assert.equal(Adresses.couvre('docs.getgrist.com'), true);
  assert.equal(Adresses.couvre(' CDN.jsDelivr.net '), true);
  assert.equal(Adresses.couvre('p12-calendars.icloud.com'), true);
  assert.equal(Adresses.couvre('a.b.icloud.com'), true);
  assert.equal(Adresses.couvre('icloud.com'), false);
  assert.equal(Adresses.couvre('.icloud.com'), false);
});

test('`couvre` refuse les hôtes qui ressemblent à un hôte connu sans l\'être, et le vide', () => {
  for (const faux of ['docs.getgrist.com.evil.example', 'evildocs.getgrist.com', 'getgrist.com', 'cdn.jsdelivr.net.evil.example', 'xjsdelivr.net', 'unpkg.com', '', null, undefined, 42]) {
    assert.equal(Adresses.couvre(faux), false, String(faux));
  }
});
