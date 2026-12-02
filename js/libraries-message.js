// Les extensions et les bibliothèques de GFS lues avec méfiance (contrats de GFS 5.2, points 4, 12 et 14) : des identifiants, et pour chaque bibliothèque `{ src, integrite, forme }` (ou `{ version, src, integrite,
// forme }` pour la copie figée). Sorti de js/gfs-link.js (0.38.0) pour lui laisser sa place : même code, sans changement de comportement. Ce module n'importe que `once`.
import { once } from './once.js';

once('libraries-message', import.meta.url);

const ID = /^[a-z][a-z0-9_-]{0,63}$/; // un identifiant d'extension ou de bibliothèque
const isObject = value => Boolean(value) && typeof value === 'object' && !Array.isArray(value);

// `extensions` et `bibliotheques` (5.2, point 4) : des identifiants, et pour chaque bibliothèque { src, integrite, forme } (`forme` manque chez un GFS d'avant le 16/10 : un script classique).
export function normalizeExtensions(raw) {
  return (Array.isArray(raw) ? raw : []).filter(id => typeof id === 'string' && ID.test(id));
}
export function normalizeLibraries(raw) {
  const found = new Map();
  for (const [id, lib] of Object.entries(isObject(raw) ? raw : {})) {
    if (ID.test(id) && isObject(lib) && typeof lib.src === 'string' && typeof lib.integrite === 'string') found.set(id, { src: lib.src, integrite: lib.integrite, forme: lib.forme === 'module' ? 'module' : 'script' });
  }
  return found;
}

// `secours` (5.2, point 14) : pour chaque bibliothèque que l'app charge par un CDN (celui de ses extensions, celui de son propre code), la copie de GFS, { version, src, integrite, forme } ; une
// bibliothèque déjà servie par la copie n'y est pas. Même forme que `natives` : la lecture en est partagée.
// `natives` (5.2, point 12) : pour chaque bibliothèque native de l'app que la personne a mise en copie figée, { version, src, integrite, forme } ; les autres n'y sont pas (le CDN de l'app vaut).
// L'app compare `version` à celle de sa liste avant d'en prendre l'adresse : une copie d'une autre version ne vaut pas la sienne.
export function normalizeNatives(raw) {
  const found = new Map();
  for (const [id, lib] of Object.entries(isObject(raw) ? raw : {})) {
    if (ID.test(id) && isObject(lib) && ['version', 'src', 'integrite'].every(key => typeof lib[key] === 'string' && lib[key])) {
      found.set(id, { version: lib.version, src: lib.src, integrite: lib.integrite, forme: lib.forme === 'module' ? 'module' : 'script' });
    }
  }
  return found;
}
