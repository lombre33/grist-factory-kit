// Ce que GFS rend à l'app qui demande d'où viennent ses fichiers (`origines`, contrats de GFS 5.4, point 18), lu avec méfiance : `{ partage, fichiers: [{ id, type, origine, espace?, droit }] }`, ou
// `{ partage: false, fichiers: null, raison }` quand GFS ne peut pas le dire. Ce module n'importe que `once` : une app qui a son propre lien avec GFS s'en sert dans son lien, comme de `normalizePerson`
// (js/person-message.js). Sorti de js/gfs-link.js (correctif 0009 de Calendar+) pour que ce fichier reste sous les 600 lignes.
import { once } from './once.js';

once('origins-message', import.meta.url);

const isObject = value => Boolean(value) && typeof value === 'object' && !Array.isArray(value);
const word = value => (typeof value === 'string' && value.trim() !== '' ? value.trim() : null);

// Un fichier : l'identifiant (un nombre ou un texte), le type, l'origine et le droit sont obligatoires ; l'espace ne l'est pas. Un identifiant ou un type absent écarte le fichier.
const normalizeOriginFile = f => ({ id: typeof f.id === 'number' ? f.id : word(f.id), type: word(f.type), origine: word(f.origine), droit: word(f.droit), ...(word(f.espace) ? { espace: word(f.espace) } : {}) });

export function normalizeOrigins(raw) {
  if (isObject(raw) && Array.isArray(raw.fichiers)) {
    return { partage: raw.partage === true, fichiers: raw.fichiers.filter(isObject).map(normalizeOriginFile).filter(f => f.id !== null && f.type) };
  }
  return { partage: false, fichiers: null, raison: word(isObject(raw) ? raw.raison : null) ?? 'inconnue' };
}
