// Aucun caractère invisible ni de sens d'écriture dans les fichiers du kit : ni un auditeur ni un outil ne peut voir ce qu'ils cachent (« Trojan Source »). Le code qui en a besoin
// (nettoyer un texte venu d'ailleurs) les écrit par leur numéro (\u202e), jamais en clair.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';

const root = new URL('..', import.meta.url).pathname;
const HIDDEN = /[\u00ad\u061c\u180e\u200b-\u200f\u202a-\u202e\u2066-\u206f\ufeff]/;
const TEXT = /\.(js|mjs|css|html|json|md|svg)$/;

const files = dir =>
  readdirSync(join(root, dir)).flatMap(name => {
    if (name === '.git' || name === 'node_modules') return [];
    const rel = dir ? `${dir}/${name}` : name;
    return statSync(join(root, rel)).isDirectory() ? files(rel) : TEXT.test(rel) ? [rel] : [];
  });

test('aucun caractère invisible ni de sens d’écriture en clair dans les fichiers du kit', () => {
  const list = files('');
  assert.ok(list.length > 50, 'les fichiers du kit sont lus');
  const found = [];
  for (const file of list)
    readFileSync(join(root, file), 'utf8')
      .split('\n')
      .forEach((line, i) => {
        if (HIDDEN.test(line)) found.push(`${file}:${i + 1}`);
      });
  assert.deepEqual(found, [], 'écrire ces caractères par leur numéro (\u202e), pas en clair');
});
