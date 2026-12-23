// Les règles du dépôt qui se lisent dans le code : le kit n'importe rien d'extérieur, ne construit pas de HTML par chaîne, ne remplace pas l'écoute des messages de Grist, n'écrit rien
// dans la console, ne dépasse pas les seuils de l'outil d'audit (600 lignes de code par fichier). La mesure des fonctions et de la complexité est celle de l'outil d'audit lui-même
// (voir README, « Contrôles »).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { code, fichiersDe } from './sources.mjs';

// Les fichiers de js/ (js/calendrier/, js/graphique/ et leurs sous-dossiers compris) et de css/.
const sources = fichiersDe('js', /\.js$/);
const sheets = fichiersDe('css', /\.css$/);
const known = new Set(sources.map(({ file }) => file));

test('le kit a des modules et des feuilles à tester', () => {
  assert.ok(sources.length >= 7);
  assert.ok(sheets.length >= 2);
});

test('le kit n\'importe rien d\'extérieur : que des fichiers de js/, par des chemins relatifs', () => {
  for (const { file, text } of sources) {
    for (const [, specifier] of text.matchAll(/^\s*(?:import|export)\s[^;]*?from\s+'([^']+)'/gm)) {
      assert.match(specifier, /^\.{1,2}\/(?:\.\.\/)*(?:[a-z0-9-]+\/)*[a-z0-9-]+\.js$/, `${file} importe ${specifier}`);
      assert.ok(known.has(new URL(specifier, `file:///${file}`).pathname.slice(1)), `${file} importe ${specifier}, qui n'est pas un fichier de js/`);
    }
    assert.doesNotMatch(code(text), /\bimport\s*\(|\brequire\s*\(|https?:\/\//, `${file} : import dynamique ou adresse`);
  }
});

// Le calendrier et le graphique sont des modules facultatifs du kit : une app qui n'en veut pas ne les charge pas, et rien d'autre dans js/ ne dépend d'eux.
for (const [dossier, nom] of [['js/calendrier/', 'le calendrier'], ['js/graphique/', 'le module graphique']]) {
  test(`rien dans js/ hors ${dossier} n'importe ${nom}`, () => {
    for (const { file, text } of sources.filter(({ file }) => !file.startsWith(dossier))) {
      for (const [, specifier] of text.matchAll(/^\s*(?:import|export)\s[^;]*?from\s+'([^']+)'/gm)) assert.ok(!new URL(specifier, `file:///${file}`).pathname.slice(1).startsWith(dossier), `${file} importe ${specifier}`);
    }
  });
}

test('aucun HTML construit par chaîne, aucun eval, aucune boîte du navigateur', () => {
  for (const { file, text } of sources) {
    const body = code(text);
    assert.doesNotMatch(body, /\.innerHTML\b|\.outerHTML\b|insertAdjacentHTML|document\.write/, `${file} construit du HTML par chaîne`);
    assert.doesNotMatch(body, /\beval\s*\(|new Function\s*\(/, `${file} : eval`);
    assert.doesNotMatch(body, /(^|[^.\w])(prompt|confirm|alert)\s*\(/, `${file} : boîte du navigateur`);
    assert.doesNotMatch(body, /\.setAttribute\(\s*'style'|\.style\.cssText|\.style\s*=\s/, `${file} : attribut style (refusé par style-src 'self')`);
  }
});

test('l\'écoute des messages passe par addEventListener, jamais par window.onmessage', () => {
  for (const { file, text } of sources) assert.doesNotMatch(code(text), /\bonmessage\s*=/, file);
});

test('rien dans la console hors avertissements et erreurs', () => {
  for (const { file, text } of sources) assert.doesNotMatch(code(text), /console\.(log|debug|info|trace|dir)\b/, file);
});

test('chaque accès au stockage du navigateur est dans un try/catch', () => {
  for (const { file, text } of sources) {
    const body = code(text);
    for (const match of body.matchAll(/\b(localStorage|sessionStorage|indexedDB)\b/g)) {
      const before = body.slice(Math.max(0, match.index - 400), match.index);
      const lastTry = before.lastIndexOf('try {');
      const lastClose = before.lastIndexOf('} catch');
      assert.ok(lastTry >= 0 && lastTry > lastClose, `${file} : ${match[0]} hors d'un try/catch`);
    }
  }
});

// Dette datée : un fichier du moteur de Sync+ (copié tel quel, js/synchro/) qui dépasse les 600 lignes de code à son arrivée dans le kit. La liste ne peut que baisser : un fichier qui grandit, ou qui passe sous 600
// sans que sa ligne soit retirée, fait échouer l'essai. Le couper est l'affaire de Sync+ (consigne de GFS) ; la copie du kit n'est pas retouchée ici. Vide depuis le 23/12/2026 (moteur 5.11.1 : `target/loop.js`, 803
// lignes de code à la 5.8.0, coupé par Sync+ en `due.js`, `unpack.js`, `columns.js` et `pass-state.js`, consigne 009).
const DEBT = {};

test('aucun fichier ne dépasse 600 lignes (le seuil de l\'outil d\'audit compte les lignes de code : celles-ci les comptent toutes, sauf le moteur de partage repris de Sync+, js/synchro/, dont seules les lignes de code sont comptées, comme l\'outil)', () => {
  for (const { file, text } of [...sources, ...sheets]) {
    const lines = file.startsWith('js/synchro/') ? code(text).split('\n').filter(line => line.trim()) : text.split('\n');
    const allowed = DEBT[file];
    if (allowed === undefined) assert.ok(lines.length <= 600, `${file} : ${lines.length} lignes`);
    else assert.ok(lines.length > 600 && lines.length <= allowed, `${file} : ${lines.length} lignes de code, la dette dit ${allowed} (au-dessus de 600 : elle peut baisser, jamais monter ; sous 600 : retirer sa ligne)`);
  }
  for (const file of Object.keys(DEBT)) assert.ok(sources.some(source => source.file === file), `${file} n'existe plus : retirer sa ligne de la dette`);
});

test('chaque module dit en tête à quoi il sert (un commentaire avant le premier import)', () => {
  for (const { file, text } of sources) assert.match(text, /^\/\/ \S/, `${file} sans commentaire de tête`);
});
