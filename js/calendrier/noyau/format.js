// Les noms des jours et des mois, par Intl, sur des jours civils (lus en UTC pour qu'aucun fuseau ne décale un jour).
import { debutDeSemaine, joursDeSemaine, numeroDeJour } from './dates.js';

const MS_PAR_JOUR = 86400000;
const date = jour => new Date(numeroDeJour(jour) * MS_PAR_JOUR);
const formateur = (langue, options) => new Intl.DateTimeFormat(langue, { ...options, timeZone: 'UTC' });
export const majuscule = texte => (texte ? texte[0].toUpperCase() + texte.slice(1) : texte);

export const titreDuMois = (jour, langue) => majuscule(formateur(langue, { month: 'long', year: 'numeric' }).format(date(jour)));

export function titreDeSemaine(jours, langue) {
  return formateur(langue, { day: 'numeric', month: 'short', year: 'numeric' }).formatRange(date(jours[0]), date(jours[jours.length - 1]));
}

const deux = n => String(n).padStart(2, '0');

// L'heure telle qu'on l'écrit (des minutes depuis minuit) : « 09:30 » par défaut ; `lisible` (maquette v4.1) : « 9 h 30 » et « 9 h » en français, « 9:30 AM » et « 9 AM » en
// anglais, avec des espaces insécables pour qu'une heure ne se coupe jamais en fin de ligne. 24 h (la fin d'une journée) s'écrit comme minuit.
export function formatHeure(minutes, langue, style) {
  const heure = Math.floor(minutes / 60) % 24;
  const minute = minutes % 60;
  if (style !== 'lisible') return `${deux(heure)}:${deux(minute)}`;
  if (langue === 'en') return `${heure % 12 || 12}${minute ? `:${deux(minute)}` : ''}\u00a0${heure < 12 ? 'AM' : 'PM'}`;
  return `${heure}\u00a0h${minute ? `\u00a0${deux(minute)}` : ''}`;
}

// « Lun » pour lundi : l'abréviation de la langue, sans point final, la première lettre en capitale.
export const nomCourt = (jour, langue) => majuscule(formateur(langue, { weekday: 'short' }).format(date(jour)).replace(/\.$/, ''));
export const libelleJour = (jour, langue) => formateur(langue, { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' }).format(date(jour));
export const numeroDuJour = jour => String(Number(jour.slice(8, 10)));
export const premierDuMoisAffiche = (jour, langue) => formateur(langue, { month: 'short' }).format(date(jour)).replace(/\.$/, '');

// « Lundi », « 23 nov. », « novembre » : l'en-tête des cartes, la Liste, les mois de l'Année.
export const nomLong = (jour, langue) => majuscule(formateur(langue, { weekday: 'long' }).format(date(jour)));
export const jourMoisCourt = (jour, langue) => formateur(langue, { day: 'numeric', month: 'short' }).format(date(jour));
export const moisAnneeCourt = (jour, langue) => formateur(langue, { month: 'short', year: 'numeric' }).format(date(jour));
export const nomDuMois = (jour, langue) => formateur(langue, { month: 'long' }).format(date(jour));
export const jourEtMois = (jour, langue) => formateur(langue, { day: 'numeric', month: 'long', year: 'numeric' }).format(date(jour));

// Le titre de la période, celui de la barre : « Novembre 2026 », « 2 – 8 nov. 2026 », « Mercredi 4 novembre 2026 », « 2026 » ; pour la Liste, `aPartirDu` reçoit le jour d'où elle part
// (« 23 novembre 2026 ») et rend la phrase de la langue. L'hôte qui dessine sa barre le reçoit tel quel (onEtat, etat()).
export function titreDeLaPeriode(vue, jour, langue, premier = 1, { weekEnds = true, jours = null, aPartirDu = texte => texte } = {}) {
  if (vue === 'jour') return majuscule(libelleJour(jour, langue));
  if (vue === 'annee') return jour.slice(0, 4);
  if (vue === 'liste') return aPartirDu(jourEtMois(debutDeSemaine(jour, premier), langue));
  if (vue === 'semaine') return titreDeSemaine(joursDeSemaine(jour, premier, { weekEnds, jours }), langue);
  return titreDuMois(jour, langue);
}
