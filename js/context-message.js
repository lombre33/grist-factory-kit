// Deux morceaux du contexte que GFS donne à l'app (contrats de GFS 5.2, points 7 et 9), lus avec méfiance : `barre` (ce que la barre de GFS recouvre) et `identite` (la personne). Ce module n'importe que `once` :
// une app qui a son propre lien avec GFS s'en sert dans son lien, comme de `normalizePerson` (js/person-message.js). Sorti de js/gfs-link.js pour que ce fichier reste sous les 600 lignes.
import { once } from './once.js';

once('context-message', import.meta.url);

const isObject = value => Boolean(value) && typeof value === 'object' && !Array.isArray(value);
const EDGES = ['gauche', 'haut', 'droite', 'bas'];

// `barre` du contexte ou de l'événement (5.2, point 7) : { bord, epaisseur, zone: { x, y, largeur, hauteur } }, en pixels du cadre de l'app, origine en haut à gauche ; null quand rien ne
// recouvre le cadre. Une forme inconnue vaut null : l'app n'écarte rien plutôt que d'écarter n'importe quoi.
export function normalizeBar(raw) {
  if (!isObject(raw) || !EDGES.includes(raw.bord) || !isObject(raw.zone)) return null;
  const size = value => (Number.isFinite(value) && value >= 0 ? value : null);
  const zone = { x: size(raw.zone.x), y: size(raw.zone.y), largeur: size(raw.zone.largeur), hauteur: size(raw.zone.hauteur) };
  const depth = size(raw.epaisseur);
  return depth === null || Object.values(zone).includes(null) ? null : { bord: raw.bord, epaisseur: depth, zone };
}

// `identite` du contexte ou de l'événement (5.2, point 9) : { email, nom? }, l'adresse telle que Grist la donne (la casse est gardée) et le nom de la personne quand GFS le donne (sans
// chevrons, 120 caractères au plus). null quand ce n'est pas une adresse : l'app fait alors comme seule, plutôt que de croire une forme inconnue.
export function normalizeIdentity(raw) {
  const email = isObject(raw) && typeof raw.email === 'string' ? raw.email.trim() : '';
  const nom = isObject(raw) && typeof raw.nom === 'string' ? raw.nom.replace(/[<>]/g, '').trim().slice(0, 120) : '';
  return /^[^@\s]+@[^@\s]+$/.test(email) ? { email, ...(nom ? { nom } : {}) } : null;
}
