// La liste des adresses (hôtes) que la suite peut avoir à joindre : UNE seule liste, pour le service informatique d'un client qui filtre les sorties du réseau, et pour les essais qui
// refusent qu'une politique de sécurité nomme un hôte que la liste ne connaît pas (le kit n'a aucun texte : GFS écrit les phrases, d'après l'`id` de chaque ligne).
//   Adresses.liste              [{ id, hotes: [hôte…], besoin: 'requis' | 'option', pour: [id d'app…] }] : un usage par ligne
//   Adresses.hotes(besoin?)     les hôtes de la liste (de ceux qui ont ce `besoin`, tous sans argument), sans doublon, dans l'ordre de la liste
//   Adresses.couvre(hote)       vrai si la liste nomme cet hôte : exactement, ou par un joker `*.exemple.fr` (un sous-domaine, jamais le domaine seul)
// `requis` : sans cette adresse la suite ne démarre pas ou perd une fonction de base ; `option` : seulement pour la fonction qu'elle sert (fond de carte, vidéos, agendas d'ailleurs, un
// Grist en particulier). `pour` : GFS (`gfs`) et les apps qui la nomment dans leur politique de sécurité. Une adresse qui dépend de l'installation n'est PAS ici : l'adresse du site de GFS
// (celle de la page), le serveur Grist du document (celui du jeton de la session) et le site de chaque app installée (le catalogue de GFS) se lisent à l'exécution.
// Ajouter une adresse = une ligne ici, dans la même version du kit que la politique qui la nomme ; `test/adresses.test.mjs` garde la forme, et GFS refuse qu'une de ses pages en nomme une de plus.
import { once } from './once.js';

once('adresses', import.meta.url);

const TOUTES = ['gfs', 'publipostage', 'automation', 'form', 'bi', 'calendrier', 'board', 'tuesday', 'sync'];

const LISTE = Object.freeze([
  { id: 'grist-public', hotes: ['docs.getgrist.com'], besoin: 'requis', pour: TOUTES },
  { id: 'grist-suite', hotes: ['grist.numerique.gouv.fr'], besoin: 'option', pour: ['gfs', 'calendrier', 'board'] },
  { id: 'bibliotheques', hotes: ['cdn.jsdelivr.net'], besoin: 'requis', pour: ['gfs', 'publipostage', 'form', 'bi', 'board'] },
  { id: 'fond-de-carte', hotes: ['tile.openstreetmap.org', 'a.tile.openstreetmap.org', 'b.tile.openstreetmap.org', 'c.tile.openstreetmap.org'], besoin: 'option', pour: ['gfs', 'form'] },
  { id: 'videos', hotes: ['www.youtube-nocookie.com', 'player.vimeo.com'], besoin: 'option', pour: ['gfs', 'publipostage'] },
  { id: 'agendas', hotes: ['calendar.google.com', 'outlook.office365.com', 'outlook.office.com', 'outlook.live.com', 'calendar.proton.me', '*.icloud.com'], besoin: 'option', pour: ['calendrier'] },
].map(ligne => Object.freeze({ ...ligne, hotes: Object.freeze(ligne.hotes.slice()), pour: Object.freeze(ligne.pour.slice()) })));

const joker = hote => hote.startsWith('*.');

function hotes(besoin) {
  const vus = new Set();
  for (const ligne of LISTE) if (!besoin || ligne.besoin === besoin) for (const hote of ligne.hotes) vus.add(hote);
  return [...vus];
}

function couvre(hote) {
  const nom = String(hote || '').trim().toLowerCase();
  if (!nom) return false;
  return hotes().some(connu => (joker(connu) ? nom.endsWith(connu.slice(1)) && nom.length > connu.length - 1 : nom === connu));
}

export const Adresses = { liste: LISTE, hotes, couvre };
