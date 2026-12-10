// La porte d'entrée du module de calendrier, accordée avec Tuesday (consigne 006 de GFS) :
//   const calendrier = creerCalendrier({ onOuvrir, onDeplacer, onAjouter, onCreer, onEtat });
//   conteneur.append(calendrier.element);
//   calendrier.definir({ lignes, options });     // à rappeler à chaque changement de données
// Rend { element, definir, aller, aujourdhui, naviguer, changerVue, basculerPlateau, etat, detruire }. Le module ne parle jamais à Grist : il reçoit des lignes ({ id, titre, debut, fin,
// avecHeure, statut, couleur, responsables, modifiable, categorie, lieu }, dates en AAAA-MM-JJ ou AAAA-MM-JJTHH:mm) et rend des gestes par les rappels, que l'hôte exécute (docs/plan.md,
// section 3). `categorie` et `lieu` (des textes, facultatifs) s'écrivent sur les cartes et dans la Liste.
//   onOuvrir(id, { ancre }) · onDeplacer({ id, debut, fin }) -> promesse (refusée ou `false` : l'événement revient ; elle porte aussi un bloc étiré et un bord de barre du Gantt tiré) · onAjouter({ debut, titre }) -> promesse
//   onCreer({ debut, fin, ancre }) -> promesse (options.saisie : 'hote') · onEtat({ vue, jourCourant, titre, debut, fin, sansDate, plateau, vues })
// options : debutSemaine (1 = lundi), vue ('mois' | 'semaine' | 'jour' | 'annee' | 'liste' | 'gantt' | 'personnalisee'), jourCourant, langue ('fr' | 'en'), maintenant (horloge injectée), lectureSeule, maxPistes,
//   barre (false : l'hôte dessine la barre), saisie ('hote' : l'hôte ouvre sa propre bulle de création, par onCreer), plageHoraire ({ debut: 8, fin: 20 }), weekEnds (false : la
//   Semaine du lundi au vendredi), formatHeure ('lisible' : « 9 h 30 »), numerosSemaine (false), heureDansLeMois (false), modeSemaine ('evenements' : les vues Semaine et Jour en
//   cartes, une colonne par jour), fuseau (un texte court, « UTC+1 », dans le coin de l'en-tête des jours), joursVisibles (la vue « personnalisee » : les jours de la semaine montrés,
//   1 = lundi … 7 = dimanche ; tous sans elle), modeMoisAnnee ('evenements' : le Mois et l'Année en cases de cartes ; la grille sans elle). `etat().vues` dit les vues que ce
//   module dessine, `etat().vuesEnCartes` celles qui ont un mode « Événements ».
import { h } from './lien-kit.js';
import { creerTraduction } from './textes.js';
import { aujourdhui as aujourdhuiDe, estJour, joursVisiblesValides } from './noyau/dates.js';
import { deplacer, redimensionner } from './noyau/deplacement.js';
import { deplacerHoraire, etirerHoraire, plageValide } from './noyau/horaire.js';
import { normaliser } from './noyau/evenements.js';
import { formatHeure, titreDeLaPeriode } from './noyau/format.js';
import { jourInitial, lignesDeLaVue, periodeDe, VUES, vueValide, voisin } from './noyau/navigation.js';
import { PAR_PAGE } from './noyau/liste.js';
import { construireAnnee } from './vue/annee.js';
import { construireBarre } from './vue/barre.js';
import { construireCartes } from './vue/cartes.js';
import { construireAnneeEnCartes, construireMoisEnCartes } from './vue/cartes-periode.js';
import { construireGantt } from './vue/gantt.js';
import { ajusterEtiquettes } from './vue/gantt-etiquette.js';
import { construireListe } from './vue/liste.js';
import { HEURE_AU_DEFILEMENT, placerMaintenant } from './vue/horaire.js';
import { construirePlateau } from './vue/plateau.js';
import { construireVueHoraire } from './vue/heures.js';
import { construireGrille } from './vue/semaines.js';

// Combien de barres tiennent dans une ligne de la grille : sa hauteur moins le numéro du jour, par barre de 20 px (2 tant que rien n'est mesuré). `options.maxPistes` l'impose.
const HAUTEUR_NUMERO = 27;
const HAUTEUR_BARRE = 20;
const premierJourValide = valeur => (Number.isInteger(valeur) && valeur >= 0 && valeur <= 6 ? valeur : 1);
// Les jours d'une semaine montrée : sans les week-ends si l'hôte le demande ; dans la vue « Personnalisée », seulement ceux de `joursVisibles`.
const JOURS_DE_LA_SEMAINE = (options, etat) => ({ weekEnds: options.weekEnds !== false, jours: etat.personnalisee ? joursVisiblesValides(options.joursVisibles) : null });
// La vue « Personnalisée » se dessine et se navigue comme la Semaine (`etat.vue` vaut 'semaine') ; `etat.personnalisee` la distingue, et l'état rendu à l'hôte dit 'personnalisee'.
function poserVue(etat, vue) {
  const valide = vueValide(vue);
  etat.personnalisee = valide === 'personnalisee';
  etat.vue = etat.personnalisee ? 'semaine' : valide;
}
const vueVisible = etat => (etat.personnalisee ? 'personnalisee' : etat.vue);
const REGARD_DE_L_HEURE = 30000;   // la ligne de l'heure avance toutes les 30 secondes

// La couleur que Grist donne à un événement (une donnée de la personne) : posée par le CSSOM, lue par la feuille (--cal-fond, --cal-texte).
function appliquerCouleur(cible, evenement) {
  if (!evenement.couleur) return;
  if (evenement.couleur.fond) cible.style.setProperty('--cal-fond', evenement.couleur.fond);
  if (evenement.couleur.texte) cible.style.setProperty('--cal-texte', evenement.couleur.texte);
}

// L'hôte peut demander une vue ou un jour (sa mémoire d'une visite précédente) : pris en compte à la première fois et chaque fois que sa demande change, jamais à chaque rappel.
// Sans jour demandé, le calendrier s'ouvre sur aujourd'hui. Rend la demande à retenir pour la fois suivante.
function appliquerDemande(etat, demande, nouvelles) {
  const premiere = !demande.vu;
  if (nouvelles.vue !== demande.vue && nouvelles.vue !== undefined) poserVue(etat, nouvelles.vue);
  if (nouvelles.jourCourant !== demande.jourCourant && estJour(nouvelles.jourCourant)) etat.jour = nouvelles.jourCourant;
  else if (premiere) etat.jour = jourInitial(nouvelles.jourCourant, nouvelles.maintenant);
  return { vu: true, vue: nouvelles.vue, jourCourant: nouvelles.jourCourant };
}

// Déplacer ce que la personne tient (glisse.courant) sur un jour ou à une heure, ou étirer un bloc par son bas : le calcul est celui du noyau, l'effet est immédiat, et si l'hôte refuse
// l'événement revient à sa place.
// `lire()` rend le modèle d'à présent ; `surcharger(id, dates)` pose un déplacement (dates) ou l'annule (null) et redessine : celui du calendrier.
function creerDeplacements({ rappels, glisse, lectureSeule, lire, surcharger, redessiner }) {
  async function avecRetour(resultat) {
    surcharger(resultat.id, { debut: resultat.debut, fin: resultat.fin });
    try {
      if (await rappels.onDeplacer(resultat) === false) throw new Error('refusé');
    } catch (erreur) {
      surcharger(resultat.id, null);
    }
  }
  const deposerAvec = calculer => {
    const enCours = glisse.courant;
    if (!enCours || lectureSeule()) return;
    const { evenements, sansDate } = lire();
    const evenement = [...evenements, ...sansDate].find(e => String(e.id) === String(enCours.id));
    const resultat = evenement ? calculer(evenement, enCours) : null;
    if (resultat) avecRetour(resultat);
  };
  const etirer = (id, jour, minuteFin) => {
    if (lectureSeule()) return;
    const evenement = lire().evenements.find(e => String(e.id) === String(id));
    const resultat = evenement ? etirerHoraire(evenement, jour, minuteFin) : null;
    if (resultat) avecRetour(resultat); else redessiner();
  };
  // Tirer le début ou la fin d'une barre du Gantt (poignées, Maj + flèche) : le calcul est celui du noyau, l'effet est immédiat, refusé par l'hôte la barre revient.
  const redimensionnerBord = (id, bord, jour) => {
    if (lectureSeule()) return;
    const evenement = lire().evenements.find(e => String(e.id) === String(id));
    const resultat = evenement ? redimensionner(evenement, bord, jour) : null;
    if (resultat) avecRetour(resultat); else redessiner();
  };
  return {
    etirer,
    redimensionner: redimensionnerBord,
    deposer: jour => deposerAvec((evenement, enCours) => deplacer(evenement, enCours.jourSaisi, jour)),
    deposerHoraire: (jour, minute) => deposerAvec((evenement, enCours) => deplacerHoraire(evenement, enCours.saisi || { jour: enCours.jourSaisi || jour, minute: 0 }, { jour, minute })),
  };
}

// Un événement qui a le clavier (une barre, un bloc, une puce) le garde quand le calendrier se redessine : après un geste au clavier (étirer), ou quand l'hôte redonne ses lignes.
function selecteurDuFocus(element) {
  const actif = element.ownerDocument.activeElement;
  if (!actif || !element.contains(actif) || typeof CSS === 'undefined') return null;
  // Un onglet des jours (cadre étroit) : le focus passe à l'onglet du jour que la flèche ou le clic vient de choisir.
  if (actif.getAttribute('role') === 'tab') return '.cal-onglet[aria-selected="true"]';
  if (!actif.dataset.id) return null;
  return `.${actif.classList[0]}[data-id="${CSS.escape(actif.dataset.id)}"]`;
}

// Ce que montre le milieu : la grille du mois, les heures ou les cartes de la Semaine et du Jour, l'Année, la Liste.
function construirePrincipal(ctx) {
  const { vue, jour } = ctx.etat;
  const enCartes = ctx.options.modeMoisAnnee === 'evenements';
  if (vue === 'annee') return enCartes ? construireAnneeEnCartes(ctx) : construireAnnee(ctx);
  if (vue === 'liste') return construireListe(ctx);
  if (vue === 'gantt') return construireGantt(ctx);
  const lignes = lignesDeLaVue(vue, jour, ctx.premierJour(), JOURS_DE_LA_SEMAINE(ctx.options, ctx.etat));
  if (vue === 'mois' && enCartes) return construireMoisEnCartes(ctx, lignes.flat().map(cellule => cellule.jour).filter(j => j.slice(0, 7) === jour.slice(0, 7)));
  if (vue === 'mois') return construireGrille(ctx, lignes);
  if (ctx.options.modeSemaine === 'evenements') return construireCartes(ctx, lignes[0].map(cellule => cellule.jour));
  return construireVueHoraire(ctx, lignes[0]);
}

// Ce qui défile dans les cartes, l'Année et la Liste garde sa place quand le calendrier se redessine sur la même vue, au même jour (l'hôte redonne ses lignes, « Afficher la suite »).
const DEFILANTS = '.cal-cartes, .cal-cartes-grille, .cal-annee, .cal-agenda-corps, .cal-gantt';
function retenirDefilement(element, memeVue) {
  const defilant = memeVue ? element.querySelector(DEFILANTS) : null;
  const place = defilant ? { haut: defilant.scrollTop, gauche: defilant.scrollLeft } : null;
  return () => {
    const nouveau = element.querySelector(DEFILANTS);
    if (nouveau && place) { nouveau.scrollTop = place.haut; nouveau.scrollLeft = place.gauche; }
  };
}

// Dessiner le calendrier dans son élément : la barre, la grille du mois ou les heures, le plateau, l'avis, et la couche flottante des saisies et des listes ; mesurer une ligne pour savoir
// combien de barres tiennent (et redessiner si la mesure change le compte), et suivre la taille de l'élément. Tout ce que les vues lisent passe par `ctx`.
function creerRendu(element, ctx) {
  let flottant = h('div', { class: 'cal-flottant' });
  let hauteurLigne = 0;
  let cleAvant = null;

  function capaciteDe(hauteur) {
    const { maxPistes } = ctx.options;
    if (Number.isInteger(maxPistes) && maxPistes > 0) return maxPistes;
    return hauteur ? Math.min(12, Math.max(1, Math.floor((hauteur - HAUTEUR_NUMERO) / HAUTEUR_BARRE))) : 2;
  }

  function mesurer() {
    const ligne = element.querySelector('.cal-ligne');
    return ligne ? Math.round(ligne.getBoundingClientRect().height) : 0;
  }

  function dessiner() {
    const { etat, modele } = ctx;
    const cartes = ((etat.vue === 'semaine' || etat.vue === 'jour') && ctx.options.modeSemaine === 'evenements') || ((etat.vue === 'mois' || etat.vue === 'annee') && ctx.options.modeMoisAnnee === 'evenements');
    element.classList.toggle('cal-sans-semaines', ctx.options.numerosSemaine === false);
    const barre = ctx.options.barre === false ? null : construireBarre(ctx, { titre: ctx.etatComplet().titre });
    const defile = element.querySelector('.cal-heures');
    const hautDefile = defile ? defile.scrollTop : null;
    const cle = `${etat.vue}|${etat.jour}|${cartes}`;
    const remettre = retenirDefilement(element, cle === cleAvant);
    cleAvant = cle;
    const principal = construirePrincipal(ctx);
    const plateau = etat.plateau && modele.sansDate.length ? construirePlateau(ctx) : null;
    const avis = modele.invalides.length ? h('div', { class: 'cal-avis', role: 'status' }, ctx.t('cal.ecartees', { n: modele.invalides.length })) : null;
    flottant = h('div', { class: 'cal-flottant' });
    const retrouver = selecteurDuFocus(element);
    element.replaceChildren(...[barre, avis, h('div', { class: 'cal-milieu' }, h('div', { class: `cal-principal cal-vue-${etat.vue}${cartes ? ' cal-mode-cartes' : ''}` }, principal), plateau), flottant].filter(Boolean));
    if (retrouver) { const cible = element.querySelector(retrouver); if (cible) cible.focus(); }
    remettre();
    if (etat.vue === 'gantt') ajusterEtiquettes(element);   // le titre d'une barre trop courte se pose à côté : il faut que la vue soit dans la page pour le mesurer
    const heures = element.querySelector('.cal-heures');
    if (heures) {
      const etiquette = element.querySelector('.cal-etiquette');
      const avant = Math.max(0, HEURE_AU_DEFILEMENT - ctx.plage().debut);
      // La grille laisse 8 px au-dessus de la première heure : défiler jusqu'à 7 h laisse son étiquette entière en haut.
      heures.scrollTop = hautDefile === null ? avant * (etiquette ? etiquette.offsetHeight : 40) : hautDefile;
    }
  }

  function rendre() {
    dessiner();
    const mesure = mesurer();
    if (mesure && capaciteDe(mesure) !== capaciteDe(hauteurLigne)) {
      hauteurLigne = mesure;
      dessiner();
    } else if (mesure) {
      hauteurLigne = mesure;
    }
  }

  // La taille change : la grille du mois redessine quand le nombre de barres qui tiennent change ; le Gantt repose seulement les titres trop longs à côté de leur barre.
  const observateur = typeof ResizeObserver === 'function'
    ? new ResizeObserver(() => { if (ctx.etat.vue === 'gantt') ajusterEtiquettes(element); else if (mesurer() && mesurer() !== hauteurLigne) rendre(); }) : null;
  if (observateur) observateur.observe(element);
  // L'heure avance : la ligne suit ; le jour change (minuit passé) : le calendrier se redessine, pour que la colonne et la case d'aujourd'hui suivent aussi.
  let jourVu = ctx.aujourdhui();
  const minuterie = setInterval(() => {
    if (ctx.aujourdhui() !== jourVu) { jourVu = ctx.aujourdhui(); rendre(); } else placerMaintenant(ctx, element);
  }, REGARD_DE_L_HEURE);
  return {
    rendre,
    capacite: () => capaciteDe(hauteurLigne),
    get flottant() { return flottant; },
    arreter() { if (observateur) observateur.disconnect(); clearInterval(minuterie); },
  };
}

// Les vues qui ont un mode « Événements » (modeSemaine pour la Semaine et le Jour, modeMoisAnnee pour le Mois et l'Année) : l'hôte n'offre le choix que là.
const VUES_EN_CARTES = Object.freeze(['semaine', 'jour', 'personnalisee', 'mois', 'annee']);

// L'état que l'hôte lit pour dessiner sa barre : la vue, le jour, le titre et les bornes de la période, le nombre de lignes sans date et si leur plateau est ouvert.
function etatDe({ etat, options, modele, traduction }) {
  const premier = premierJourValide(options.debutSemaine);
  const sansDate = modele.sansDate.length;
  const semaine = JOURS_DE_LA_SEMAINE(options, etat);
  const aPartirDu = jour => traduction.t('cal.aPartirDu', { jour });
  return {
    vue: vueVisible(etat), jourCourant: etat.jour, titre: titreDeLaPeriode(etat.vue, etat.jour, traduction.language, premier, { ...semaine, aPartirDu }), ...periodeDe(etat.vue, etat.jour, premier, semaine),
    sansDate, plateau: Boolean(etat.plateau && sansDate), vues: [...VUES], vuesEnCartes: [...VUES_EN_CARTES],
  };
}

// Ce que l'hôte peut faire depuis sa propre barre (options.barre : false). Chaque geste rend l'état d'après ; un changement de vue ou de jour appelle aussi onEtat, comme depuis la barre du module.
function porteDeLaBarre(ctx, lire) {
  return {
    aller: jour => { ctx.aller(jour); return lire(); },
    aujourdhui: () => { ctx.aller(ctx.aujourdhui()); return lire(); },
    naviguer: sens => { const pas = Math.sign(Number(sens)); if (pas) ctx.naviguer(pas); return lire(); },
    changerVue: vue => { if (VUES.includes(vue)) ctx.changerVue(vue); return lire(); },
    basculerPlateau: ouvert => { ctx.basculerPlateau(ouvert); return lire(); },
    etat: lire,
  };
}

export function creerCalendrier(rappels = {}) {
  let options = {};
  const etat = { vue: 'mois', personnalisee: false, jour: jourInitial(undefined, undefined), plateau: false, groupe: 'date', listeMax: PAR_PAGE };
  const glisse = { courant: null };
  let lignes = [];
  let modele = { evenements: [], sansDate: [], invalides: [] };
  let traduction = creerTraduction('fr');
  let demande = {};
  const surcharges = new Map();
  const element = h('div', { class: 'cal', role: 'region' });
  let rendu = null;

  const remodeler = () => {
    modele = normaliser(lignes.map(ligne => (surcharges.has(String(ligne.id)) ? { ...ligne, ...surcharges.get(String(ligne.id)) } : ligne)));
  };
  // Un déplacement posé (dates) ou annulé (null) : le modèle et l'écran suivent tout de suite.
  const surcharger = (id, dates) => {
    if (dates) surcharges.set(String(id), dates); else surcharges.delete(String(id));
    remodeler();
    rendu.rendre();
  };
  const lire = () => etatDe({ etat, options, modele, traduction });
  const notifier = () => { if (typeof rappels.onEtat === 'function') rappels.onEtat(lire()); };
  const lectureSeule = () => Boolean(options.lectureSeule) || typeof rappels.onDeplacer !== 'function';
  const parHote = () => options.saisie === 'hote';
  const deplacements = creerDeplacements({ rappels, glisse, lectureSeule, lire: () => modele, surcharger, redessiner: () => rendu.rendre() });

  const ctx = {
    etat,
    glisse,
    creation: { finir: null },
    get options() { return options; },
    get modele() { return modele; },
    get langue() { return traduction.language; },
    get flottant() { return rendu.flottant; },
    capacite: () => rendu.capacite(),
    get lectureSeule() { return lectureSeule(); },
    get parHote() { return parHote(); },
    t: (cle, variables) => traduction.t(cle, variables),
    aujourdhui: () => aujourdhuiDe(options.maintenant),
    premierJour: () => premierJourValide(options.debutSemaine),
    etatComplet: lire,
    plage: () => plageValide(options.plageHoraire),
    ecrireHeure: minutes => formatHeure(minutes, traduction.language, options.formatHeure),
    etirer: deplacements.etirer,
    redimensionner: deplacements.redimensionner,
    peutAjouter: () => typeof (parHote() ? rappels.onCreer : rappels.onAjouter) === 'function' && !options.lectureSeule,
    ouvrir: (id, ancre) => { if (typeof rappels.onOuvrir === 'function') rappels.onOuvrir(id, { ancre }); },
    ajouter: async demandeAjout => { if (await rappels.onAjouter(demandeAjout) === false) throw new Error('refusé'); },
    creer: demandeCreation => rappels.onCreer(demandeCreation),
    deposer: deplacements.deposer,
    deposerHoraire: deplacements.deposerHoraire,
    appliquerCouleur,
    naviguer(sens) { ctx.aller(voisin(etat.vue, etat.jour, sens)); },
    aller(jour) { if (estJour(jour)) { etat.jour = jour; etat.listeMax = PAR_PAGE; notifier(); rendu.rendre(); } },
    changerVue(vue) { poserVue(etat, vue); etat.listeMax = PAR_PAGE; notifier(); rendu.rendre(); },
    // Ouvrir un jour en vue Jour, un mois en vue Mois (en-têtes des cartes et de l'Année) : un seul rappel onEtat.
    allerVers(vue, jour) { if (!estJour(jour)) return; poserVue(etat, vue); etat.jour = jour; etat.listeMax = PAR_PAGE; notifier(); rendu.rendre(); },
    grouper(groupe) { etat.groupe = groupe === 'categorie' ? 'categorie' : 'date'; etat.listeMax = PAR_PAGE; rendu.rendre(); },
    voirPlus() { etat.listeMax += PAR_PAGE; rendu.rendre(); },
    basculerPlateau(ouvert) { etat.plateau = typeof ouvert === 'boolean' ? ouvert : !etat.plateau; rendu.rendre(); },
  };

  rendu = creerRendu(element, ctx);
  rendu.rendre();
  return {
    element,
    definir({ lignes: nouvelles = [], options: reglages = {} } = {}) {
      options = reglages && typeof reglages === 'object' ? reglages : {};
      if (options.langue && options.langue !== traduction.language) traduction = creerTraduction(options.langue);
      demande = appliquerDemande(etat, demande, options);
      lignes = Array.isArray(nouvelles) ? nouvelles : [];
      surcharges.clear();
      remodeler();
      rendu.rendre();
    },
    ...porteDeLaBarre(ctx, lire),
    detruire() { rendu.arreter(); element.remove(); element.replaceChildren(); surcharges.clear(); },
  };
}
