// Reprend le moteur de partage de Sync+ (« Synchro Grist ») dans le kit : `js/engine/` devient `js/synchro/`, ses essais Node deviennent `test/synchro-*.test.mjs`, et les textes que le moteur demande
// à son hôte (`port.text`) sont rassemblés dans `js/synchro/textes.js`. Une copie à un commit : ce que GFS y corrige, il le dit dans la page d'état de Sync+ (consignes/sync/), et Sync+ reprend la version du kit.
//   node outils/reprendre-synchro.mjs /chemin/vers/grist-widget-one-way-sync
import { cpSync, readFileSync, readdirSync, rmSync, writeFileSync, mkdirSync, existsSync, statSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const KIT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const source = process.argv[2] ? resolve(process.argv[2]) : '';
if (!source || !existsSync(join(source, 'js/engine/index.js'))) {
  process.stderr.write('Usage : node outils/reprendre-synchro.mjs <dépôt de Sync+> (le dossier doit contenir js/engine/)\n');
  process.exit(2);
}
const commit = execFileSync('git', ['-C', source, 'rev-parse', '--short', 'HEAD']).toString().trim();
const version = /ENGINE_VERSION\s*=\s*'([^']+)'/.exec(readFileSync(join(source, 'js/engine/version.js'), 'utf8'))[1];

// Les caractères invisibles ou de sens d'écriture que le kit refuse en clair (test/caracteres-caches.test.mjs, « Trojan Source ») : écrits par leur numéro, le programme est le même.
const HIDDEN = /[\u00ad\u061c\u180e\u200b-\u200f\u202a-\u202e\u2066-\u206f\ufeff]/g;
const byNumber = text => text.replace(HIDDEN, char => `\\u${char.charCodeAt(0).toString(16).padStart(4, '0')}`);
const writeAll = (dir, change) => {
  for (const name of readdirSync(dir)) {
    const path = join(dir, name);
    if (statSync(path).isDirectory()) writeAll(path, change);
    else if (/\.(js|mjs)$/.test(name)) { const text = readFileSync(path, 'utf8'); if (change(text) !== text) writeFileSync(path, change(text)); }
  }
};

// Le moteur : tel quel (seuls les caractères invisibles sont écrits par leur numéro, le programme est le même).
rmSync(join(KIT, 'js/synchro'), { recursive: true, force: true });
cpSync(join(source, 'js/engine'), join(KIT, 'js/synchro'), { recursive: true });
writeAll(join(KIT, 'js/synchro'), byNumber);

// Son mode d'emploi garde son texte, sous une note qui dit d'où vient la copie.
const readme = join(KIT, 'js/synchro/README.md');
writeFileSync(readme, `> **Copie** du moteur de Sync+ (commit \`${commit}\`, moteur ${version}), reprise par \`outils/reprendre-synchro.mjs\` : ne pas la modifier ici sans le dire à Sync+ (consignes/sync/ dans GFS). Les textes de l'hôte sont dans \`textes.js\`.\n\n${readFileSync(readme, 'utf8')}`);

// Ses essais : seuls ceux qui n'importent que le moteur (i18n.test.mjs est celui de l'écran de Sync+).
for (const name of readdirSync(KIT + '/test')) if (name.startsWith('synchro-')) rmSync(join(KIT, 'test', name), { recursive: true, force: true });
const tests = join(source, 'tests/unit');
let copied = 0;
for (const name of readdirSync(tests).sort()) {
  // Un dossier de références (`golden/`, le texte exact des formules) suit ses essais, sous un nom du kit ; seuls les fichiers sont des essais.
  if (statSync(join(tests, name)).isDirectory()) { cpSync(join(tests, name), join(KIT, 'test', `synchro-${name}`), { recursive: true }); continue; }
  const text = readFileSync(join(tests, name), 'utf8');
  // Un essai qui lit un écran de Sync+ (import statique ou dynamique) reste chez Sync+. Seuls `format` de js/i18n.js (le texte d'une clé, avec ses pluriels) est remplacé par un petit outil d'essai du kit, sur les textes
  // que le moteur demande ; i18n.test.mjs, qui garde les textes des écrans de Sync+, reste chez elle.
  // Un essai qui lit un fichier de Sync+ par son chemin (`new URL(`../../${path}`, import.meta.url)` : index.html, css/, js/main.js) reste aussi chez elle.
  if (name === 'i18n.test.mjs' || /(?:from |import\()'\.\.\/\.\.\/js\/(?!engine\/|i18n\.js')/.test(text) || text.includes('new URL(`../../${')) continue;
  let target = name === 'fixtures.mjs' ? 'synchro-fixtures.mjs' : name === 'engine-fake.mjs' ? 'synchro-fake.mjs' : name.startsWith('engine') ? name.replace(/^engine/, 'synchro-moteur') : `synchro-${name}`;
  const rewritten = text
    .replaceAll("'../../js/engine/", "'../js/synchro/")
    .replaceAll("'../../js/i18n.js'", "'./synchro-i18n.mjs'")
    .replaceAll("'./fixtures.mjs'", "'./synchro-fixtures.mjs'")
    .replaceAll("'./engine-fake.mjs'", "'./synchro-fake.mjs'")
    .replaceAll("'./engine-wire.mjs'", "'./synchro-moteur-wire.mjs'")
    .replaceAll("join(ROOT, 'js/engine')", "join(ROOT, 'js/synchro')")
    .replaceAll("'./golden/", "'./synchro-golden/")
    .replaceAll("'../..')", "'..')")
    // L'essai du pare-feu de la DINUM (moteur 5.0.4) lit les textes `select …` de tout `js/` de Sync+ : dans le kit, c'est `js/synchro/` (la racine est celle du kit).
    .replace("const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..', '..');", "const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');")
    .replace("sources(join(ROOT, 'js'))", "sources(join(ROOT, 'js', 'synchro'))")
    // Le test du port de Sync+ lit son fichier `js/sync-port.js`, qui n'est pas dans le kit : le port de l'hôte (GFS) a ses propres essais.
    .replace(/test\('le port de (?:Sync\+|syncPlus) a la forme[\s\S]*?\n\}\);\n\n/, '')
    // La règle des 200 caractères par ligne (5.9.0 et suivantes) est celle du moteur : dans le kit, elle lit `js/synchro/`, pas tout `js/` (les lignes des autres modules du kit ont leurs propres règles).
    .replace("scripts(join(ROOT, 'js'))", "scripts(join(ROOT, 'js', 'synchro'))")
    .replace('aucune ligne de js/ ne dépasse', 'aucune ligne de js/synchro/ ne dépasse')
    // `textes.js` est écrit par cet outil à partir des phrases de Sync+ (des chaînes longues, permises : elles vivent chez Sync+ dans des fichiers JSON que cet essai ne lit pas).
    .replace("entry.name.endsWith('.js')", "entry.name.endsWith('.js') && entry.name !== 'textes.js'");
  writeFileSync(join(KIT, 'test', target), byNumber(rewritten));
  copied += 1;
}

// L'outil d'essai qui tient la place de `format` de js/i18n.js de Sync+ : le texte d'une clé du moteur (textes.js), pluriels « {n|singulier|pluriel} » (en français 0 et 1 au singulier), nombres à la façon de la
// langue, espaces insécables du français. Écrit à chaque reprise (le nom commence par synchro-, les anciens sont effacés plus haut).
writeFileSync(join(KIT, 'test/synchro-i18n.mjs'), `// Écrit par outils/reprendre-synchro.mjs : ne pas modifier ici.
import { TEXTES } from '../js/synchro/textes.js';

const frenchSpaces = text => text.replace(/ ([:;?!»])/g, '\\u00a0$1').replace(/« /g, '«\\u00a0');

export function format(lang, key, vars = {}) {
  const text = TEXTES[lang][key] ?? TEXTES.fr[key] ?? key;
  const value = name => (typeof vars[name] === 'number' ? vars[name].toLocaleString(lang) : vars[name]);
  return (lang === 'fr' ? frenchSpaces(text) : text)
    .replace(/\\{(\\w+)\\|([^|}]*)\\|([^}]*)\\}/g, (all, name, one, many) => {
      const n = Number(vars[name]);
      return (lang === 'fr' ? n <= 1 : n === 1) ? one : many;
    })
    .replace(/\\{(\\w+)\\}/g, (all, name) => (value(name) ?? \`{\${name}}\`));
}
`);

// Les textes que le moteur demande à son hôte : `error.*`, `diag.*` et quelques `recv.*` de i18n/fr.json et i18n/en.json de Sync+.
const pick = file => {
  const all = JSON.parse(readFileSync(join(source, 'i18n', file), 'utf8'));
  return Object.fromEntries(Object.entries(all).filter(([key]) => /^(error\.|recv\.(archive\.col|lock\.waiting|result(\.none)?)$|diag\.)/.test(key)));
};
const textes = `// Les textes que le moteur de partage (js/synchro/) demande à son hôte par \`port.text(clé, valeurs)\`, en français et en anglais : \`error.<code>\` pour les erreurs prévues, \`diag.*\` pour le diagnostic à copier, \`recv.*\` pour ce qu'il écrit
// dans le document. Repris de i18n/fr.json et i18n/en.json de Sync+ (commit ${commit}, moteur ${version}) par outils/reprendre-synchro.mjs ; l'hôte rend la clé elle-même quand il ne la connaît pas.
export const TEXTES = Object.freeze({
  fr: Object.freeze(${JSON.stringify(pick('fr.json'), null, 2).replace(/\n/g, '\n  ')}),
  en: Object.freeze(${JSON.stringify(pick('en.json'), null, 2).replace(/\n/g, '\n  ')}),
});
`;
writeFileSync(join(KIT, 'js/synchro/textes.js'), textes);
process.stdout.write(`Moteur ${version} (Sync+ ${commit}) repris : js/synchro/, ${copied} fichiers d'essai, js/synchro/textes.js\n`);
