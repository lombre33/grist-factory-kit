// Les noms de la suite, à UN SEUL endroit (décision du porteur de GFS, 04/12/2026 : « GFS sera peut-être renommé : une variable présente à un seul endroit »).
// Une phrase n'écrit jamais « GFS » ni « Grist Factory Suite » : elle écrit `{nom.gfs}` ou `{nom.suite}` (le point évite toute rencontre avec une variable de l'app : Publipostage+ a déjà `{site}`), et le moteur de traduction (I18n.t du kit, createI18n de GFS) met le nom.
//   « {nom.gfs} n'a pas pu relire le document »  →  « GFS n'a pas pu relire le document »
//   Renommer la suite, c'est changer `NOMS` ci-dessous, et rien d'autre ; chaque dépôt avance sa référence du kit.
// En marque blanche (`marque=0`, js/marque.js), le nom n'est pas lu : l'hôte s'appelle par ce qu'il fait, « Explorateur+ » (« Explorer+ » en anglais : l'explorateur et la gestion des apps),
// et la marque et le site ne disent rien (`''`). Une phrase qui porte `{nom.marque}` ou `{nom.site}` n'a donc de sens que sur une ligne que `Marque.on` retire.
// Ne change JAMAIS ici ce qui est un identifiant et non un nom : les tables `GFS_*` des documents, `gfs.json`, le paramètre `gfs=`, les clés `gfs.` des réglages, les codes `GFS_*` des
// erreurs : des données et un protocole, pas un texte lu par la personne (un renommage de ceux-là est une migration, pas un changement de nom).
import { once } from './once.js';
import { whiteLabel } from './host.js';

once('noms', import.meta.url);

export const NOMS = Object.freeze({
  marque: 'Grist Factory',
  suite: 'Grist Factory Suite',
  gfs: 'GFS',
  site: 'grist-factory.fr',
});

// En marque blanche : l'hôte par sa fonction, la marque et le site vides.
export const NOMS_MARQUE_BLANCHE = Object.freeze({
  fr: Object.freeze({ marque: '', suite: 'Explorateur+', gfs: 'Explorateur+', site: '' }),
  en: Object.freeze({ marque: '', suite: 'Explorer+', gfs: 'Explorer+', site: '' }),
});

// Les noms qui valent : ceux de la marque blanche (dans la langue) ou ceux de la suite. `lang` autre que `en` : le français.
export function namesFor({ whiteLabel: white = false, lang = 'fr' } = {}) {
  return white ? NOMS_MARQUE_BLANCHE[lang === 'en' ? 'en' : 'fr'] : NOMS;
}

// « de {nom.gfs} » devient « d’Explorateur+ » en français quand le nom commence par une voyelle (« de » et « que » et ses composés) ; avec « GFS » ou « Grist Factory », rien ne change.
const ELISION = /(^|[^\p{L}])([Dd]e|[Qq]ue|[Ll]orsque|[Pp]uisque|[Jj]usque|[Qq]uoique) \{nom\.(marque|suite|gfs|site)\}/gu;
const VOWEL = /^[aeiouyàâäéèêëîïôöùûüœ]/i;
const PLACEHOLDER = /\{nom\.(marque|suite|gfs|site)\}/g;

// Le modèle `text` (pas encore rempli de ses variables) avec les noms mis. Sans accolade, le texte est rendu tel quel.
export function fillNames(text, names, lang = 'fr') {
  if (typeof text !== 'string' || !text.includes('{')) return text;
  const elide = lang !== 'en';
  const spaced = elide ? text.replace(ELISION, (all, before, word, name) => {
    const value = names[name];
    return VOWEL.test(value) ? `${before}${word.slice(0, -1)}’${value}` : all;
  }) : text;
  return spaced.replace(PLACEHOLDER, (all, name) => names[name]);
}

// Pour une app qui n'a pas le moteur de traduction du kit : `Noms.fill(texte, 'fr')` met les noms d'après l'adresse de la page (`marque=0` ou non), `Noms.of(lang)` les rend.
export const Noms = Object.freeze({
  of(lang, search = globalThis.location && globalThis.location.search) { return namesFor({ whiteLabel: whiteLabel(search), lang }); },
  fill(text, lang, search = globalThis.location && globalThis.location.search) { return fillNames(text, namesFor({ whiteLabel: whiteLabel(search), lang }), lang); },
});
