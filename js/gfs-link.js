// Le lien avec Grist Factory Suite (GFS), le widget qui héberge les apps : ce que l'app sait de GFS quand il l'héberge, et ses replis quand elle tourne seule (une section de Grist
// qui charge l'adresse de son dépôt). Extrait de Publipostage+ (`js/gfs-link.js` à 487d66b), avec la barre de GFS et le repli du stockage en plus. Les messages ont l'enveloppe des
// contrats de GFS (section 5) : { gfs: <contrat>, type: 'appel' | 'reponse' | 'erreur' | 'evenement', id, nom, args | data }, postés au cadre parent : à `targetOrigin '*'` tant que GFS n'a rien
// dit (la demande de `contexte` ne porte aucune donnée), puis à l'origine de GFS, retenue au premier message qui la dit (le cadre de l'app, lui, a une origine opaque : GFS ne peut viser que `'*'`),
// sans le `mtype` du protocole des widgets : le script d'API de Grist les ignore.
//   await GfsLink.ready;                         // le contexte est arrivé, ou ses 5 secondes sont passées : jamais rejetée, tout de suite quand l'app est seule
//   GfsLink.hosted                               // GFS héberge l'app : `gfs=<n>` dans l'adresse de son cadre (js/host.js), sans rien demander
//   GfsLink.context()                            // ce que le contexte dit une fois pour toutes (instance, document, page, adresseWidget, acces, lectureSeule…, contrats 5.2), ou null
//   GfsLink.opening()                            // ce que GFS demande d'ouvrir au démarrage, ou null ; GfsLink.onOpen(fn) répond à l'appel `ouvrir` quand l'app est déjà ouverte (le fichier passé par `importation` ou `lecture`, ci-dessous)
//   GfsLink.language(), GfsLink.onLanguage(fn)   // 'fr' ou 'en' : la langue de GFS qui vaut (un seul choix pour GFS et ses apps, 5.2 point 6)
//   GfsLink.bar(), GfsLink.onBar(fn)             // { bord, epaisseur, zone } : ce que la barre de GFS recouvre et que l'app laisse libre, ou null (5.2 point 7)
//   GfsLink.hideBar(true | false)                // l'app demande à ne pas avoir la barre (un diaporama plein cadre), puis la rend
//   GfsLink.identity(), GfsLink.onIdentity(fn)   // { email, nom? } : l'adresse e-mail de la personne (et son nom quand GFS le donne), que GFS ne donne qu'à l'app qui l'a déclarée (`permissions.identite`), ou null (5.2 point 9)
//   GfsLink.ambiance(), GfsLink.onAmbiance(fn)   // l'ambiance et la couleur que la personne a choisies pour GFS et ses apps (js/ambiance-message.js), ou null : rien n'est choisi (5.2 point 10) ; js/ambiance.js la pose
//   GfsLink.correcteurs(), GfsLink.onCorrecteurs(fn)   // { coupes } : la personne a coupé les correcteurs du navigateur (LanguageTool) dans les apps par le bouton de la barre de GFS (5.2 point 13) ; js/correcteurs.js pose la marque
//   GfsLink.storageGet(clé), GfsLink.storageSet(clé, texte | null)   // les choix de la personne : chez GFS (le cadre n'a pas de stockage à lui, 5.3), dans le navigateur seule
//   GfsLink.extensions(), GfsLink.library(id), GfsLink.secours(id, version), GfsLink.onExtensions(fn), GfsLink.install(id)   // les extensions actives, la source de leurs bibliothèques (5.2 point 4, 5.4)
//   GfsLink.copies()                             // les fonctions dont la copie figée est rangée dans l'app (`copie=` dans l'adresse du cadre, lue tout de suite) : l'éditeur ; [] seule ou sans choix (5.2 point 12)
//   GfsLink.native(id)                           // { version, src, integrite, forme } : la copie figée que GFS sert pour une bibliothèque native de l'app (choix de la personne), ou null : le CDN de l'app (5.2 point 12)
//   GfsLink.choose({ types, apps?, titre? })     // la personne désigne un fichier d'une autre app dans l'explorateur de GFS : { app, id, nom, type }, ou null si elle annule (5.4, point 2)
//   GfsLink.choosePerson({ titre? })             // la personne désigne une personne de l'annuaire du document, dans une fenêtre de GFS : { nom, email, titre, telephone, annuaire } (des textes), ou null si elle annule (5.4, point 16) ; l'app doit déclarer `actions.personnes.choisir`
//   GfsLink.directories()                        // les annuaires du document que l'app peut viser par une colonne Référence : [{ nom, table, colonneNom }] (5.4, point 17) ; `choosePerson` rend alors aussi { table, ligne }, ou null et null
//   GfsLink.createDirectory()                    // le document n'a aucun annuaire : GFS ouvre sa fenêtre « Nouvel annuaire » par-dessus l'app, la personne règle et accepte ; { cree: true }, ou { cree: false, raison } (`acces`, `existe`, `ecriture`, `annule`) (5.4, point 19) ; le bouton « Créer un annuaire » d'une app qui n'a pas d'annuaire à montrer
//   GfsLink.places()                             // les tables de lieux du document que l'app peut viser par une colonne Référence : [{ nom, table, colonneNom, colonneUsage, colonneCapacite }] (5.4, point 21) ; `actions.lieux.reference`
//   GfsLink.origins()                            // d'où vient chacun des fichiers de l'app pour la personne et ce que « Partager… » lui y donne : { partage, fichiers: [{ id, type, origine, espace?, droit }] }, ou { partage: false, fichiers: null, raison } (5.4, point 18)
//   GfsLink.openFile({ app, id, type })          // GFS ouvre ce fichier dans son app : { ouvert } ; dans une autre app que celle-ci, elle prend la place de celle-ci (5.4, point 7)
//   GfsLink.deposit({ fichier, nom, type?, lot?, suivants?, dossier? })   // GFS garde ce fichier que l'app vient de fabriquer (un export en PDF) : { statut, id, nom } (5.4, point 9)
//   GfsLink.attach({ table, colonne, mode?, fichiers: [{ ligne, fichier, nom }] })   // GFS joint ces PDF que l'app vient de fabriquer à la cellule « Pièces jointes » de leur ligne : { colonne, probleme, joints, echecs } (5.4, point 12)
//   GfsLink.fabriquer({ app, modele, format, table, lignes, periode?, nom?, valeurs? })   // une autre app (Publipostage+) fabrique un fichier d'après un modèle et des lignes de Grist, cachée, sans rien ouvrir : { fichier, nom, type, modele } (5.4, point 20)
//   GfsLink.onFabriquer(fn)                      // l'app qui fabrique : fn({ de, modele, format, table, lignes, periode, nom }) rend { fichier, nom?, modele? } (un File du format demandé) ou lève une erreur (5.4, point 20)
//   GfsLink.onDelete(fn), GfsLink.onDuplicate(fn)   // GFS met à la corbeille ou copie un fichier de l'app qui tient à plus qu'une ligne (un formulaire : sa section, sa table, son lien) : fn({ fichier, raison | nom }) rend { fait, dit? } | { id, nom?, dit? } (5.4, points 10 et 11)
//   GfsLink.openSettings({ section }), openApps(), openApp(id), showFile({ app, id, type }), reload(), createPlaces()   // les boutons « jamais d'impasse » (js/gfs-redirections.js, 5.4 points 23 à 28)
//   GfsLink.onClose(fn)                          // GFS va remplacer l'app par une autre (fenêtre des apps, fichier d'une autre app, lien) : fn({ raison }) enregistre ce qui attend ou pose sa question (Enregistrer, Abandonner, Annuler), puis rend vrai si l'app peut partir, faux si la personne reste (5.4, point 3)
//   GfsLink.onStay(fn)                           // GFS dit « tu restes » : l'app avait répondu oui à `fermer`, la personne est revenue : fn({ raison }) reprend ce que `fermer` a arrêté (verrou, exécution) et rend vrai (5.4, point 3)
// `choose` et `openFile` sont les liens entre apps : l'app garde la clé { app, id, type } que `choose` rend (le nom n'est qu'une étiquette) et la rend à `openFile` ; un fichier disparu rejette `openFile`
// avec `GFS_INTROUVABLE`, une personne qui ne débloque pas l'app avec `GFS_ANNULE`, jamais le lien lui-même.
// `deposit` est le rangement d'un export : l'app donne les octets (un `File` ou un `Blob`) et un nom, jamais un jeton ; GFS seul écrit ce qu'il garde, pose lui-même la question « Ce nom est déjà pris »
// à la personne (elle a le choix de remplacer, de garder les deux ou de ne rien ranger) et rend ce qu'il a fait : `statut` vaut `ajoute`, `remplace`, `copie` (le nom était pris : `nom` est le nom libre
// que GFS a donné) ou `ignore` (la personne n'en veut pas : `id` et `nom` sont null). Les fichiers d'un même export en lot portent le même `lot` et, pour chacun, le nombre de `suivants` à ranger encore (0
// pour le dernier) : la personne peut alors répondre une fois pour tous. GFS ne dit rien par-dessus l'app : un refus rejette avec son `code` (`GFS_REFUSE`, `GFS_ACCES`, `GFS_LECTURE_SEULE`, `GFS_ANNULE`,
// `GFS_ECHEC`, `GFS_INACTIF`, ou `GFS_INCONNU` d'un GFS qui ne sait pas encore ranger) et sa phrase, que l'app écrit dans son coin d'état. Chaque appel est un fichier de plus : GFS les prend l'un après l'autre.
// `attach` est la jointure d'un PDF à la ligne d'où il vient (l'export d'une ligne de Publipostage+) : l'app donne les octets (des `File` ou des `Blob`), le numéro de la ligne et un nom, jamais un jeton d'écriture ; GFS seul
// envoie les fichiers à Grist, relit la colonne juste avant d'écrire et écrit un seul lot. `mode` vaut `remplacer` (par défaut : un fichier de même nom sort de la cellule) ou `ajouter`. La réponse dit ce qui s'est passé,
// sans rien rejeter : `probleme` est null, ou ce qui a arrêté le lot (`absente`, `inutilisable`, `refus`, `injoignable`, `echec`) ; `joints` : [{ index, remplace }] ; `echecs` : [{ index, raison }] (`index` : la place
// du fichier dans `fichiers` ; `raison` : `ligne`, `trop-gros` pour le seul fichier que Grist refuse (`probleme` reste null), ou le mot de `probleme`). Un refus de la demande elle-même rejette avec son `code` (`GFS_REFUSE`, `GFS_LECTURE_SEULE`, `GFS_INACTIF`, ou `GFS_INCONNU` d'un GFS qui ne sait pas encore joindre) et sa phrase.
// `fabriquer` demande à une autre app un fichier (`png` ou `pdf`) sans l'ouvrir : l'app donne un modèle (un texte que GFS ne lit pas), la table et les NUMÉROS de ligne, jamais les données (l'app qui fabrique les lit elle-même dans
// Grist, avec son manifeste). GFS démarre l'autre app cachée et rend `{ fichier (un File), nom, type, modele }` ; `modele` est `{ app, id, type }` (le fichier de l'autre app que le modèle a servi : « Modifier le modèle » par
// `openFile`) ou null. Un refus rejette avec son `code` (`GFS_REFUSE`, `GFS_INTROUVABLE`, `GFS_ANNULE`, `GFS_INACTIF`, `GFS_ECHEC`, celui de l'app qui fabrique, ou `GFS_INCONNU` d'un GFS d'avant). `onFabriquer` est la réponse à
// l'appel de GFS : l'abonné rend `{ fichier, nom?, modele? }` ; une erreur qu'il lève part avec son texte et son code `GFS_…` s'il en porte un ; un appel arrivé avant l'inscription attend.
// `onClose` est la réponse à l'appel `fermer` : GFS ne détruit le cadre de l'app qu'après `{ ferme: true }`. L'abonné rend (ou résout) exactement `true` pour laisser partir l'app, après avoir enregistré
// ce qui attend (enregistrement automatique allumé : sans question) ou après la question de l'app ; tout autre retour est `{ ferme: false }` (la personne a annulé : tout reste en place) ; une erreur qu'il lève part avec
// son texte et GFS demande à la personne. Sans abonné, l'app répond `GFS_INCONNU` et part comme avant ; sans réponse au bout de 10 secondes, GFS demande à la personne s'il doit fermer quand même.
// `onDelete` répond à `supprimer { fichier: { id, type }, raison }` (`raison` vaut `corbeille`) : l'abonné ferme ce qui est public (le lien d'un formulaire), puis rend (ou résout) `{ fait: true }` ; `{ fait: false, dit }` quand
// il ne peut pas (`dit`, une phrase d'une ligne, 200 signes au plus : GFS l'ajoute à la sienne) ; rendre seulement `true` ou `false` suffit. `onDuplicate` répond à `dupliquer { fichier: { id, type }, nom }` : l'abonné copie
// le fichier en entier sous ce nom, sans le publier, et rend `{ id, nom?, dit? }` (`id` : la copie, `nom` seulement s'il l'a changé) ; `{ dit }` sans `id` veut dire qu'il n'a rien copié. Une erreur qu'un abonné lève part avec son
// texte ; sans abonné, `GFS_INCONNU` comme avant (GFS le dit à la personne).
// Chaque abonné (`on…`) est rappelé quand la valeur change, l'arrivée du contexte comprise, et chaque `on…` rend de quoi se désabonner. Seule, l'app n'écoute ni n'envoie rien : le
// contexte, l'ouverture, la langue, la barre, l'identité et l'ambiance sont null, les correcteurs `{ coupes: false }`, les extensions vides. Un message n'est lu que s'il vient du cadre parent (`event.source`) et porte le contrat de GFS ;
// l'écoute passe par addEventListener, jamais par `window.onmessage =`, qui remplacerait celle du script d'API de Grist.
import { once } from './once.js';
import { hostContract, hostCopies } from './host.js';
import { normalizeAmbiance } from './ambiance-message.js';
import { normalizeCorrecteurs } from './correcteurs-message.js';
import { normalizeChosenPerson, normalizeCreated, normalizeDirectories, normalizePerson, normalizePlaces, normalizeReservation, normalizeRole } from './person-message.js';
import { normalizeAttach, normalizeDeposit } from './deposit-message.js';
import { fabricationArgs, fabricationReply, normalizeFabricated, normalizeFabrication } from './fabrication-message.js';
import { normalizeExtensions, normalizeLibraries, normalizeNatives } from './libraries-message.js';
import { createRedirections } from './gfs-redirections.js';

once('gfs-link', import.meta.url);
const CONTRACT = 0;                              // le contrat que parle l'app, celui de son manifeste (contrats 5.1, point 1)
const CONTEXT_TIMEOUT_MS = 5000;                 // 5.1, point 4 : l'app attend `contexte` 5 secondes au plus
const STORAGE_KEY = /^[A-Za-z0-9_.:-]{1,64}$/;   // 5.3, point 2 : la forme d'une clé, la même seule et dans GFS
const EDGES = ['gauche', 'haut', 'droite', 'bas'];
// Les champs du contexte qui ne changent pas tant que le cadre vit ; la langue, la barre, l'identité, l'ambiance, les correcteurs, les extensions, l'ouverture et le stockage ont chacun leur lecture.
const FIXED = ['contrat', 'hote', 'instance', 'document', 'page', 'section', 'adresseWidget', 'culture', 'fuseau', 'devise', 'lectureSeule', 'acces'];

const isObject = value => Boolean(value) && typeof value === 'object' && !Array.isArray(value);
const text = value => (typeof value === 'string' ? value : '');
const copy = value => (value == null ? null : structuredClone(value));
const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
const validKey = key => typeof key === 'string' && STORAGE_KEY.test(key);
const isBlob = value => typeof Blob !== 'undefined' && value instanceof Blob;
// `importation: { valeur, fichier }` (raison `importer`) et `lecture: { id, fichier }` (raison `lire`) : le `File` que la personne a choisi ou que GFS a téléchargé, gardé tel qu'il est arrivé (il ne se
// copie pas). Sans un vrai `File` ou `Blob`, la clé n'est pas gardée : mieux vaut qu'elle manque que de faire croire à l'app qu'elle a un fichier.
const normalizeImportation = raw => (isObject(raw) && isBlob(raw.fichier) ? { valeur: text(raw.valeur), fichier: raw.fichier } : null);
// `modele` de l'ouverture (contrats 5.4, point 13) : { id }, l'identifiant d'une entrée du catalogue de l'app (comme texte) ; null sans identifiant.
const normalizeModel = raw => (isObject(raw) && raw.id != null && String(raw.id).trim() !== '' ? { id: String(raw.id).trim() } : null);
const normalizeReading = raw => (isObject(raw) && isBlob(raw.fichier) && raw.id != null && String(raw.id).trim() !== '' ? { id: String(raw.id).trim(), fichier: raw.fichier } : null);

// `ouverture` du contexte (contrats 5.2, point 3) ou `args` de l'appel `ouvrir` (5.4) : { fichier, type, dossier, raison }, où `fichier` est null (« Nouveau ») ou { id, type }, l'`id` pris
// comme texte ; plus `importation` ou `lecture` quand GFS passe un fichier à l'app, ou `modele` ({ id }) quand la personne a choisi un modèle de départ (« Nouveau > Depuis un
// modèle »), `personne` (« Insérer dans… » depuis l'annuaire) ou `reservation` ({ lieu, debut, fin } : « Réserver » sur une salle libre de l'annuaire des lieux). null quand ce n'est pas un objet.
function normalizeOpening(raw) {
  if (!isObject(raw)) return null;
  const file = isObject(raw.fichier) && raw.fichier.id != null && String(raw.fichier.id).trim() !== '' ? raw.fichier : null;
  const opening = { fichier: file ? { id: String(file.id).trim(), type: text(file.type) } : null, type: text(raw.type), dossier: text(raw.dossier), raison: text(raw.raison) };
  const importation = normalizeImportation(raw.importation);
  const reading = normalizeReading(raw.lecture);
  const model = normalizeModel(raw.modele);
  if (model) opening.modele = model;
  const person = normalizePerson(raw.personne);
  if (person) opening.personne = person;
  const reservation = normalizeReservation(raw.reservation);
  if (reservation) opening.reservation = reservation;
  if (importation) opening.importation = importation;
  if (reading) opening.lecture = reading;
  return opening;
}

// La copie de l'ouverture que l'app lit : chaque lecture la sienne, sauf le fichier passé, qui est le même `File` (il ne se copie pas, et la copie d'un `File` perd son nom hors des navigateurs).
function copyOpening(opening) {
  if (opening === null) return null;
  const { importation, lecture, ...rest } = opening; // `modele` ne porte que du texte : `copy` le copie avec le reste
  return { ...copy(rest), ...(importation ? { importation: { ...importation } } : {}), ...(lecture ? { lecture: { ...lecture } } : {}) };
}

// `barre` du contexte ou de l'événement (5.2, point 7) : { bord, epaisseur, zone: { x, y, largeur, hauteur } }, en pixels du cadre de l'app, origine en haut à gauche ; null quand rien ne
// recouvre le cadre. Une forme inconnue vaut null : l'app n'écarte rien plutôt que d'écarter n'importe quoi.
function normalizeBar(raw) {
  if (!isObject(raw) || !EDGES.includes(raw.bord) || !isObject(raw.zone)) return null;
  const size = value => (Number.isFinite(value) && value >= 0 ? value : null);
  const zone = { x: size(raw.zone.x), y: size(raw.zone.y), largeur: size(raw.zone.largeur), hauteur: size(raw.zone.hauteur) };
  const depth = size(raw.epaisseur);
  return depth === null || Object.values(zone).includes(null) ? null : { bord: raw.bord, epaisseur: depth, zone };
}

// `identite` du contexte ou de l'événement (5.2, point 9) : { email, nom? }, l'adresse telle que Grist la donne (la casse est gardée) et le nom de la personne quand GFS le donne (sans
// chevrons, 120 caractères au plus). null quand ce n'est pas une adresse : l'app fait alors comme seule, plutôt que de croire une forme inconnue.
function normalizeIdentity(raw) {
  const email = isObject(raw) && typeof raw.email === 'string' ? raw.email.trim() : '';
  const nom = isObject(raw) && typeof raw.nom === 'string' ? raw.nom.replace(/[<>]/g, '').trim().slice(0, 120) : '';
  return /^[^@\s]+@[^@\s]+$/.test(email) ? { email, ...(nom ? { nom } : {}) } : null;
}

// `stockage` du contexte (5.3, point 1) : l'espace de cette app chez GFS, une Map clé -> texte. Une clé hors de la règle ou une valeur qui n'est pas un texte n'est pas gardée ; null quand ce
// n'est pas un objet (un GFS d'avant le 21/10 n'en donne pas : les choix ne se gardent alors pas).
function normalizeStorage(raw) {
  return isObject(raw) ? new Map(Object.entries(raw).filter(([key, value]) => validKey(key) && typeof value === 'string')) : null;
}

// La clé d'un lien (5.4, points 2 et 7) : { app, id, type } avec l'`id` pris comme texte, ou null quand ce n'est pas une clé. `choisir` y ajoute le `nom` que la personne a vu.
function normalizeKey(raw) {
  if (!isObject(raw) || typeof raw.app !== 'string' || raw.app === '' || raw.id == null || String(raw.id).trim() === '' || typeof raw.type !== 'string' || raw.type === '') return null;
  return { app: raw.app, id: String(raw.id).trim(), type: raw.type };
}
function normalizeChoice(raw) {
  const key = normalizeKey(raw);
  return key ? { app: key.app, id: key.id, nom: text(raw.nom), type: key.type } : null;
}

// Chaque abonné reçoit sa propre copie de la valeur ; un abonné qui échoue n'empêche pas les suivants.
function notify(listeners, value) {
  for (const listener of [...listeners]) {
    try { listener(value()); } catch (error) { console.warn('[GfsLink] abonné en échec', error); }
  }
}
function subscribe(listeners, fn) {
  listeners.add(fn);
  return () => { listeners.delete(fn); };
}

function setLanguage(link, next) {
  if ((next !== 'fr' && next !== 'en') || next === link.language) return;
  link.language = next;
  notify(link.listeners.language, () => next);
}
function setBar(link, raw) {
  const next = normalizeBar(raw);
  if (same(next, link.bar)) return;
  link.bar = next;
  notify(link.listeners.bar, () => copy(next));
}
function setIdentity(link, raw) {
  const next = normalizeIdentity(raw);
  if (same(next, link.identity)) return;
  link.identity = next;
  notify(link.listeners.identity, () => copy(next));
}
function setAmbiance(link, raw) {
  const next = normalizeAmbiance(raw);
  if (same(next, link.ambiance)) return;
  link.ambiance = next;
  notify(link.listeners.ambiance, () => copy(next));
}
function setCorrecteurs(link, raw) {
  const next = normalizeCorrecteurs(raw);
  if (same(next, link.correcteurs)) return;
  link.correcteurs = next;
  notify(link.listeners.correcteurs, () => copy(next));
}
function setExtensions(link, data) {
  const extensions = normalizeExtensions(data.extensions);
  const libraries = normalizeLibraries(data.bibliotheques);
  const natives = normalizeNatives(data.natives);
  link.secours = normalizeNatives(data.secours); // gardé sans bruit : un secours qui change seul n'est pas un changement de ce que l'app charge
  if (same([extensions, [...libraries], [...natives]], [link.extensions, [...link.libraries], [...link.natives]])) return;
  link.extensions = extensions;
  link.libraries = libraries;
  link.natives = natives;
  notify(link.listeners.extensions, () => extensions.slice());
}

// Le contexte (5.2) : ses champs fixes, l'ouverture (GFS ne la rend qu'une fois, au premier contexte de l'app qu'il vient d'activer), l'espace de l'app, puis ce qui change ensuite par les
// événements. Rien d'autre n'est gardé.
function applyContext(link, data) {
  if (!isObject(data)) return;
  link.context = { ...Object.fromEntries(FIXED.filter(name => name in data).map(name => [name, data[name]])), role: normalizeRole(data.role) };
  link.opening = normalizeOpening(data.ouverture);
  link.storage = normalizeStorage(data.stockage);
  link.known = true;
  setLanguage(link, data.langue);
  setBar(link, data.barre);
  setIdentity(link, data.identite);
  setAmbiance(link, data.ambiance);
  setCorrecteurs(link, data.correcteurs);
  setExtensions(link, data);
}

// Les six événements de GFS (5.2, points 2, 9, 10 et 13), chacun avec son corps ; un autre est ignoré (5.1, point 3).
const EVENTS = {
  langue: (link, data) => setLanguage(link, data.langue), barre: (link, data) => setBar(link, data.barre),
  identite: (link, data) => setIdentity(link, data.identite), ambiance: (link, data) => setAmbiance(link, data.ambiance), correcteurs: (link, data) => setCorrecteurs(link, data.correcteurs), extensions: setExtensions,
};
function applyEvent(link, name, data) {
  if (!isObject(data) || !Object.hasOwn(EVENTS, name)) return;
  link.known = true;
  EVENTS[name](link, data);
}

// Poste au cadre parent (GFS) un message de l'enveloppe, au contrat de l'app. Faux quand le cadre parent n'est plus là. Tant que GFS n'a pas parlé, l'origine du cadre parent n'est pas
// connue : le premier message (la demande de `contexte`) part à '*'. Ensuite il part à l'origine de GFS, et le navigateur le jette si le parent n'est plus à cette origine.
function post(link, fields) {
  try {
    link.host.parent.postMessage({ gfs: CONTRACT, ...fields }, link.hostOrigin || '*');
    return true;
  } catch (error) { return false; }
}

// Un message à GFS qui n'attend pas de réponse (5.1, point 2) : un appel sans `id`. Faux quand l'app est seule ou que le cadre parent n'est plus là (le relais des appels bloqués,
// js/violations-pose.js).
function tell(link, name, args) {
  return link.hosted && post(link, { type: 'appel', nom: name, ...(args === undefined ? {} : { args }) });
}

// Un appel de l'app à GFS, qui attend sa réponse : `timeoutMs` pour le contexte, aucun délai pour ce qui attend une personne (`installer`). Une erreur de GFS rejette avec son `code`.
function call(link, name, args, timeoutMs) {
  return new Promise((resolve, reject) => {
    const id = link.nextId++;
    let timer = 0;
    const settle = fn => value => { clearTimeout(timer); link.pending.delete(id); fn(value); };
    link.pending.set(id, { resolve: settle(resolve), reject: settle(reject) });
    if (timeoutMs) timer = setTimeout(() => settle(reject)(new Error(`GFS ne répond pas : ${name}`)), timeoutMs);
    if (!post(link, { type: 'appel', id, nom: name, ...(args === undefined ? {} : { args }) })) settle(reject)(new Error('GFS absent'));
  });
}

// Une réponse que personne n'attend (un id inconnu, déjà répondu, ou arrivé après le délai) est ignorée.
function answered(link, message) {
  const entry = link.pending.get(message.id);
  if (!entry) return;
  if (message.type === 'reponse') entry.resolve(message.data);
  else entry.reject(Object.assign(new Error(String(message.message || message.code || 'erreur de GFS')), { code: typeof message.code === 'string' ? message.code : 'GFS_ERREUR' }));
}

// Donne un appel de GFS à l'abonné et rend sa réponse : `data(valeur)` en fait le corps ; une erreur qu'il lève part avec son texte, que GFS dit à la personne. Sans `id`, l'appel n'attend pas de
// réponse (5.1, point 2).
function deliver(link, id, run, data, what) {
  const reply = fields => { if (id !== null) post(link, { id, ...fields }); };
  let result;
  try { result = Promise.resolve(run()); } catch (error) { result = Promise.reject(error); }
  result.then(value => reply({ type: 'reponse', data: data(value) }), (error) => {
    console.warn(`[GfsLink] ${what} demandée par GFS en échec`, error);
    const code = error && typeof error.code === 'string' && /^GFS_[A-Z_]{1,40}$/.test(error.code) ? { code: error.code } : {};
    reply({ type: 'erreur', ...code, message: String((error && error.message) || error || '').slice(0, 200) });
  });
}

// `ouvrir` (5.4, point 1) : `{ ouvert: true }` quand l'abonné rend vrai, `{ ouvert: false }` sinon (la personne a annulé, ou l'app a dit elle-même pourquoi : GFS n'ajoute rien).
function deliverOpen(link, request) {
  deliver(link, request.id, () => link.openHandler(request.args), opened => ({ ouvert: opened === true }), 'ouverture');
}

// `fermer` (5.4, point 3) : `{ ferme: true }` quand l'abonné rend vrai (l'app a enregistré ou la personne a abandonné), `{ ferme: false }` sinon (la personne a annulé : tout reste en place).
function deliverClose(link, request) {
  deliver(link, request.id, () => link.closeHandler({ raison: request.raison }), closed => ({ ferme: closed === true }), 'fermeture');
}

// `rester` (5.4, point 3) : GFS avait fermé l'app sur son `oui`, la personne est revenue avant que le cadre soit détruit. `{ repris: true }` quand l'abonné rend vrai (l'app a repris ce que `fermer` avait arrêté), `{ repris: false }` sinon.
function deliverStay(link, request) {
  deliver(link, request.id, () => link.stayHandler({ raison: request.raison }), resumed => ({ repris: resumed === true }), 'reprise');
}

const sentence = value => (typeof value === 'string' ? value.slice(0, 200) : '');

// `supprimer` (5.4, point 10) : `{ fait: true }` quand l'abonné le dit (`{ fait: true }` ou `true`), `{ fait: false }` sinon ; `dit` suit quand c'est une phrase.
function deleteReply(outcome) {
  const done = isObject(outcome) ? outcome.fait === true : outcome === true;
  const dit = isObject(outcome) ? sentence(outcome.dit) : '';
  return dit ? { fait: done, dit } : { fait: done };
}

// `dupliquer` (5.4, point 11) : `id` seulement quand c'est un texte ou un nombre non vide (une copie), `nom` seulement avec lui, `dit` quand c'est une phrase ; `{}` : rien n'a été copié.
function copyReply(outcome) {
  const given = isObject(outcome) ? outcome : {};
  const reply = {};
  if ((typeof given.id === 'string' || typeof given.id === 'number') && String(given.id) !== '') {
    reply.id = given.id;
    if (typeof given.nom === 'string' && given.nom !== '') reply.nom = given.nom.slice(0, 200);
  }
  const dit = sentence(given.dit);
  if (dit) reply.dit = dit;
  return reply;
}

// Les deux appels sur un fichier de l'app : le fichier est `{ id, type }` (texte ou nombre, texte), le reste est `raison` pour `supprimer`, `nom` pour `dupliquer`.
function deliverFileCall(link, id, message) {
  const args = isObject(message.args) ? message.args : {};
  const file = isObject(args.fichier) ? args.fichier : {};
  const fichier = { id: typeof file.id === 'string' || typeof file.id === 'number' ? file.id : null, type: typeof file.type === 'string' ? file.type.slice(0, 80) : '' };
  if (message.nom === 'supprimer') {
    const request = { fichier, raison: typeof args.raison === 'string' ? args.raison.slice(0, 40) : '' };
    deliver(link, id, () => link.deleteHandler(request), deleteReply, 'mise à la corbeille');
  } else {
    const request = { fichier, nom: typeof args.nom === 'string' ? args.nom.slice(0, 200) : '' };
    deliver(link, id, () => link.copyHandler(request), copyReply, 'copie');
  }
}

const FILE_CALLS = { supprimer: 'deleteHandler', dupliquer: 'copyHandler' };

// Un appel de GFS vers l'app : `ouvrir` va à celui qui s'est inscrit (onOpen), dans l'ordre d'arrivée, même avant son inscription ; `fermer`, `rester`, `supprimer` et `dupliquer` à celui de onClose, onStay, onDelete et
// onDuplicate, quand il y en a un ; tout autre nom (et ces quatre sans abonné : l'app n'a rien à y faire qu'elle sache) reçoit `GFS_INCONNU` (5.1, point 3).
function receiveCall(link, message) {
  const id = Number.isInteger(message.id) ? message.id : null;
  if (Object.hasOwn(FILE_CALLS, message.nom) && link[FILE_CALLS[message.nom]]) {
    deliverFileCall(link, id, message);
    return;
  }
  if ((message.nom === 'fermer' && link.closeHandler) || (message.nom === 'rester' && link.stayHandler)) {
    const raison = isObject(message.args) && typeof message.args.raison === 'string' ? message.args.raison.slice(0, 40) : '';
    (message.nom === 'fermer' ? deliverClose : deliverStay)(link, { id, raison });
    return;
  }
  if (message.nom === 'fabriquer') {
    const request = { id, args: normalizeFabrication(message.args) };
    if (link.fabriqueHandler) deliverFabrication(link, request); else link.earlyFabrications.push(request);
    return;
  }
  if (message.nom !== 'ouvrir') {
    if (id !== null) post(link, { type: 'erreur', id, code: 'GFS_INCONNU', message: `Appel inconnu : ${String(message.nom).slice(0, 60)}` });
    return;
  }
  const request = { id, args: normalizeOpening(message.args) };
  if (link.openHandler) deliverOpen(link, request); else link.earlyOpens.push(request);
}

// `fabriquer` (5.4, point 20), de l'autre côté : l'abonné fabrique, GFS contrôle le fichier.
const deliverFabrication = (link, request) => deliver(link, request.id, () => link.fabriqueHandler(request.args), fabricationReply, 'fabrication');

// L'origine de GFS, telle que le navigateur la dit sur son premier message valide : un `http(s)://hôte` sans chemin. Un cadre d'origine opaque dit `null`, une origine inconnue rien : elle n'est pas retenue.
const ORIGIN = /^https?:\/\/[^/]+$/;
function holdOrigin(link, origin) {
  if (!link.hostOrigin && typeof origin === 'string' && ORIGIN.test(origin)) link.hostOrigin = origin;
}

function receive(link, event) {
  const message = event.data;
  if (event.source !== link.host.parent || !isObject(message) || message.gfs !== link.contract) return;
  holdOrigin(link, event.origin);
  if (message.type === 'reponse' || message.type === 'erreur') answered(link, message);
  else if (message.type === 'evenement') applyEvent(link, message.nom, message.data);
  else if (message.type === 'appel') receiveCall(link, message);
}

// Seule, l'app garde les choix de la personne dans le navigateur, qui peut le refuser (navigation privée) : la lecture rend null, l'écriture false, rien ne s'arrête.
function readBrowser(host, key) {
  try { return host.localStorage.getItem(key); } catch (error) { return null; }
}
function writeBrowser(host, key, value) {
  try {
    if (value === null) host.localStorage.removeItem(key); else host.localStorage.setItem(key, value);
    return true;
  } catch (error) { return false; }
}

// Dans GFS (5.3) : la copie de l'espace de l'app que le contexte a rendue, lue tout de suite ; l'écriture change la copie et part par `stockage.ecrire` sans `id`, donc sans réponse (un refus,
// `GFS_QUOTA` ou `GFS_REFUSE`, se lit dans la console de GFS). `valeur` null retire la clé. Faux sans rien envoyer quand GFS n'a pas rendu d'espace, ou que la clé ou la valeur est hors règle.
function storageGet(link, key) {
  if (!link.hosted) return validKey(key) ? readBrowser(link.host, key) : null;
  return link.storage && link.storage.has(key) ? link.storage.get(key) : null;
}
function storageSet(link, key, value) {
  if (!validKey(key) || (value !== null && typeof value !== 'string')) return false;
  if (!link.hosted) return writeBrowser(link.host, key, value);
  if (link.storage === null) return false;
  if (value === null) link.storage.delete(key); else link.storage.set(key, value);
  return post(link, { type: 'appel', nom: 'stockage.ecrire', args: { cle: key, valeur: value } });
}

// `barre.masquer` (5.2, point 7), sans `id` : l'événement `barre` dit ensuite ce qui vaut. La demande ne tient que tant que l'app est montrée ; l'app qui masque la barre offre elle-même
// la sortie (Échap). Faux seule, ou pour une valeur qui n'est ni vraie ni fausse.
function hideBar(link, hidden) {
  if (!link.hosted || typeof hidden !== 'boolean') return false;
  return post(link, { type: 'appel', nom: 'barre.masquer', args: { masquee: hidden } });
}

// Ouvre, dans GFS, la fenêtre d'installation à la ligne de l'extension (un clic sur une fonction grisée, 5.4 point 4). Rend les extensions actives après le choix de la personne ; l'événement
// `extensions` suit si elle en a activé une. Deux clics pendant que la fenêtre est ouverte ne posent qu'une demande.
function install(link, extension) {
  if (!link.hosted) return Promise.reject(new Error('GFS absent'));
  return shared(link, `installer:${extension}`, () => call(link, 'installer', { extension }).then(data => normalizeExtensions(isObject(data) ? data.actives : null)));
}

const failure = (message, code) => Promise.reject(Object.assign(new Error(message), { code }));

// Une demande de lien en cours n'est posée qu'une fois : la même (deux clics pendant que l'explorateur de GFS est ouvert) rend la même promesse, un autre choix en même temps est refusé.
function shared(link, key, start, alone, busy = 'Un choix de fichier est déjà en cours') {
  if (alone && [...link.linking.keys()].some(other => other.startsWith(alone) && other !== key)) return failure(busy, 'GFS_REFUSE');
  if (!link.linking.has(key)) {
    const request = start();
    const settled = () => link.linking.delete(key);
    link.linking.set(key, request);
    request.then(settled, settled);
  }
  return link.linking.get(key);
}

// Fait désigner à la personne un fichier d'une autre app, dans l'explorateur de GFS en mode choix (5.4, point 2). `types` : les types voulus (GFS n'en montre que ceux que les apps offrent à choisir) ;
// `apps` : seulement celles-ci ; `titre` : le texte que GFS montre, déjà traduit. Rend { app, id, nom, type }, ou null quand la personne annule. Sans types, la demande ne part pas.
function choose(link, request) {
  if (!link.hosted) return Promise.reject(new Error('GFS absent'));
  const list = value => (Array.isArray(value) ? [...new Set(value.filter(item => typeof item === 'string' && item.trim() !== ''))] : []);
  const args = { types: list(request && request.types) };
  if (request && request.apps !== undefined) args.apps = list(request.apps);
  if (request && typeof request.titre === 'string') args.titre = request.titre;
  if (args.types.length === 0) return failure('choose : au moins un type est attendu', 'GFS_REFUSE');
  return shared(link, `choisir:${JSON.stringify(args)}`, () => call(link, 'choisir', args).then(normalizeChoice), 'choisir:');
}

// Fait désigner à la personne une personne de l'annuaire du document, dans une fenêtre de GFS par-dessus l'app (5.4, point 16). `titre` : le texte que GFS y montre, déjà traduit (120 signes au plus, sur une
// ligne : GFS en vérifie les limites). Rend { nom, email, titre, telephone, annuaire, table, ligne }, ou null quand la personne annule (ou n'a aucun annuaire à lire : GFS le lui dit) ; `table` et `ligne` (5.4, point 17) : où la personne s'écrit dans le document, `null` sans la déclaration `actions.personnes.reference`. L'app doit déclarer
// `actions.personnes.choisir` (sinon `GFS_REFUSE`) ; un second choix pendant le premier est refusé, le même (deux clics) rend la même promesse.
function choosePerson(link, request) {
  if (!link.hosted) return Promise.reject(new Error('GFS absent'));
  const args = request && typeof request.titre === 'string' ? { titre: request.titre } : {};
  return shared(link, `choisirPersonne:${JSON.stringify(args)}`, () => call(link, 'choisirPersonne', args).then(normalizeChosenPerson), 'choisirPersonne:',
    'Un choix de personne est déjà en cours');
}

// Un appel sans argument, dont la réponse est lue avec méfiance ; la même demande en même temps rend la même promesse (`annuaires`, `lieux`, `creerAnnuaire`).
const askShared = (link, name, normalize) => (link.hosted ? shared(link, `${name}:`, () => call(link, name, {}).then(normalize)) : Promise.reject(new Error('GFS absent')));

// Les annuaires du document que l'app peut viser par une colonne Référence (5.4, point 17) : [{ nom, table, colonneNom }]. L'app doit déclarer `actions.personnes.reference` (sinon `GFS_REFUSE` ; un GFS d'avant
// rejette `GFS_INCONNU` : l'app garde alors son nom en texte). Seuls les annuaires principaux que la personne et l'app lisent ; la même demande en même temps rend la même promesse.
function directories(link) { return askShared(link, 'annuaires', normalizeDirectories); }

// Les tables de lieux du document, pour une colonne Référence (5.4, point 21) : [{ nom, table, colonneNom, colonneUsage, colonneCapacite }] ; `actions.lieux.reference` (sinon `GFS_REFUSE`, `GFS_INCONNU` d'avant).
function places(link) { return askShared(link, 'lieux', normalizePlaces); }

// Ouvre « Nouvel annuaire » de GFS par-dessus l'app, quand le document n'a aucun annuaire (5.4, point 19) : { cree: true }, ou { cree: false, raison } (`acces`, `existe`, `ecriture`, `annule`, `inconnue`) ;
// `GFS_INCONNU` chez un GFS d'avant. C'est le bouton « Créer un annuaire » de l'app : jamais une impasse (règle 17 du guide des apps de GFS).
function createDirectory(link) { return askShared(link, 'creerAnnuaire', normalizeCreated); }

// D'où vient chacun des fichiers de l'app pour la personne, et ce que « Partager… » lui y donne (5.4, point 18) : { partage, fichiers: [{ id, type, origine, espace?, droit }] }, ou { partage: false,
// fichiers: null, raison }. Une indication : Grist seul refuse ; un GFS d'avant rejette `GFS_INCONNU`. La même demande en même temps rend la même promesse ; rien n'est gardé.
function origins(link) {
  if (!link.hosted) return Promise.reject(new Error('GFS absent'));
  const word = value => (typeof value === 'string' && value.trim() !== '' ? value.trim() : null);
  const file = f => ({ id: typeof f.id === 'number' ? f.id : word(f.id), type: word(f.type), origine: word(f.origine), droit: word(f.droit), ...(word(f.espace) ? { espace: word(f.espace) } : {}) });
  const clean = data => (isObject(data) && Array.isArray(data.fichiers) ? { partage: data.partage === true, fichiers: data.fichiers.filter(isObject).map(file).filter(f => f.id !== null && f.type) }
    : { partage: false, fichiers: null, raison: word(isObject(data) ? data.raison : null) ?? 'inconnue' });
  return shared(link, 'origines:', () => call(link, 'origines', {}).then(clean));
}

// Demande à GFS d'ouvrir le fichier que désigne la clé { app, id, type } (5.4, point 7). Rend `true` quand l'app l'a ouvert, `false` quand la personne a annulé dans l'app. Si l'app visée n'est pas
// celle-ci, elle prend sa place (une seule app à la fois) : la promesse ne se règle pas. Un fichier disparu rejette avec `GFS_INTROUVABLE`, une app que la personne ne débloque pas avec `GFS_ANNULE`.
function openFile(link, target) {
  if (!link.hosted) return Promise.reject(new Error('GFS absent'));
  const key = normalizeKey(target);
  if (!key) return failure('openFile : { app, id, type } est attendu', 'GFS_REFUSE');
  const args = { app: key.app, fichier: { id: key.id, type: key.type } };
  return shared(link, `ouvrir:${JSON.stringify(args)}`, () => call(link, 'ouvrir', args).then(data => isObject(data) && data.ouvert === true));
}

// Demande à GFS de garder un fichier que l'app vient de fabriquer (5.4, point 9) : `fichier` (un `File` ou un `Blob`) et `nom` sont attendus, `type` (`pdf`, le seul que GFS garde), `lot`, `suivants` et
// `dossier` suivent tels quels ; GFS en vérifie les limites (`GFS_REFUSE`, avec sa phrase). Pas de partage entre deux demandes, contrairement à `choose` : chaque appel est un fichier de plus, que GFS prend à son tour.
// Pas de délai non plus : la personne répond à la question d'un nom pris quand elle veut. Rend { statut, id, nom } ; un refus de GFS rejette avec son `code`.
function deposit(link, request) {
  if (!link.hosted) return Promise.reject(new Error('GFS absent'));
  const asked = isObject(request) ? request : {};
  if (!isBlob(asked.fichier) || typeof asked.nom !== 'string' || asked.nom.trim() === '') return failure('deposit : { fichier (un File ou un Blob), nom } est attendu', 'GFS_REFUSE');
  const args = { fichier: asked.fichier, nom: asked.nom };
  for (const key of ['type', 'lot', 'suivants', 'dossier']) if (asked[key] !== undefined) args[key] = asked[key];
  return call(link, 'ranger', args).then(normalizeDeposit);
}

function fabricate(link, asked) {
  if (!link.hosted) return Promise.reject(new Error('GFS absent'));
  const args = fabricationArgs(asked);
  if (!args) return failure('fabriquer : { app, modele, format (png ou pdf), table, lignes (des numéros), periode? { du, au, libelle }, nom?, valeurs? (des textes) } est attendu', 'GFS_REFUSE');
  return call(link, 'fabriquer', args).then(normalizeFabricated);
}

// Demande à GFS de joindre des fichiers à la cellule « Pièces jointes » de leur ligne (5.4, point 12) : `table` et `colonne` (identifiants de Grist) et `fichiers` (une liste de { ligne (un entier d'au moins 1),
// fichier (un `File` ou un `Blob`), nom }) sont attendus, `mode` suit tel quel ; GFS en vérifie les limites (`GFS_REFUSE`, avec sa phrase). Pas de délai : GFS envoie les fichiers un à un. Rend { colonne, probleme, joints, echecs }.
function attach(link, request) {
  if (!link.hosted) return Promise.reject(new Error('GFS absent'));
  const asked = isObject(request) ? request : {};
  const entries = Array.isArray(asked.fichiers) ? asked.fichiers : [];
  const valid = entry => isObject(entry) && Number.isInteger(entry.ligne) && entry.ligne >= 1 && isBlob(entry.fichier) && typeof entry.nom === 'string' && entry.nom.trim() !== '';
  const named = key => typeof asked[key] === 'string' && asked[key].trim() !== '';
  if (!named('table') || !named('colonne') || entries.length === 0 || !entries.every(valid)) return failure('attach : { table, colonne, fichiers: [{ ligne, fichier (un File ou un Blob), nom }] } est attendu', 'GFS_REFUSE');
  const args = { table: asked.table, colonne: asked.colonne, fichiers: entries.map(({ ligne, fichier, nom }) => ({ ligne, fichier, nom })) };
  if (asked.mode !== undefined) args.mode = asked.mode;
  return call(link, 'joindre', args).then(normalizeAttach);
}

function onOpen(link, fn) {
  link.openHandler = fn;
  for (const request of link.earlyOpens.splice(0)) deliverOpen(link, request);
  return () => { if (link.openHandler === fn) link.openHandler = null; };
}

function onFabriquer(link, fn) {
  link.fabriqueHandler = fn;
  for (const request of link.earlyFabrications.splice(0)) deliverFabrication(link, request);
  return () => { if (link.fabriqueHandler === fn) link.fabriqueHandler = null; };
}

// Un seul abonné par appel de GFS : le dernier remplace l'autre, et se désabonner d'un abonné remplacé ne retire pas le nouveau.
function setHandler(link, key, fn) {
  link[key] = fn;
  return () => { if (link[key] === fn) link[key] = null; };
}

function newLink(host) {
  const framed = Boolean(host && host.parent) && host.parent !== host;
  const contract = framed ? hostContract(host.location && host.location.search) : null;
  return {
    host, contract, hosted: contract !== null, hostOrigin: null, known: false, nextId: 1,
    context: null, opening: null, language: null, bar: null, identity: null, ambiance: null, correcteurs: normalizeCorrecteurs(null), storage: null, extensions: [], libraries: new Map(), natives: new Map(), secours: new Map(),
    listeners: { language: new Set(), bar: new Set(), identity: new Set(), ambiance: new Set(), correcteurs: new Set(), extensions: new Set() },
    pending: new Map(), linking: new Map(), openHandler: null, earlyOpens: [], closeHandler: null, stayHandler: null, deleteHandler: null, copyHandler: null, fabriqueHandler: null, earlyFabrications: [],
  };
}

function start(link, timeoutMs) {
  if (!link.hosted) return Promise.resolve();
  // Le garde se lit là où l'écoute est posée : seul le cadre parent (GFS) est écouté ; `receive` vérifie ensuite l'enveloppe.
  link.host.addEventListener('message', event => { if (event.source === link.host.parent) receive(link, event); });
  return call(link, 'contexte', undefined, timeoutMs).then(data => applyContext(link, data), error => console.warn('[GfsLink] contexte indisponible', error)).then(() => undefined);
}

// Un lien par page (GfsLink, plus bas) ; `createGfsLink` en fait un autre pour un essai : `host` tient lieu de fenêtre de l'app (sa `location`, son `parent`, son `addEventListener`, son
// `localStorage`), `timeoutMs` du délai du contexte.
export function createGfsLink({ host = globalThis.window, timeoutMs = CONTEXT_TIMEOUT_MS } = {}) {
  const link = newLink(host);
  const ready = start(link, timeoutMs);
  return Object.freeze({
    hosted: link.hosted,
    ready,
    // GFS a répondu (le contexte ou un événement est arrivé) : faux seule, et tant qu'un GFS qui ne répond pas laisse passer ses 5 secondes.
    isAnswering: () => link.known,
    context: () => copy(link.context),
    opening: () => copyOpening(link.opening),
    language: () => link.language,
    bar: () => copy(link.bar),
    identity: () => copy(link.identity),
    ambiance: () => copy(link.ambiance),
    correcteurs: () => copy(link.correcteurs),
    extensions: () => link.extensions.slice(),
    library: id => copy(link.libraries.get(id)),
    native: id => copy(link.natives.get(id)),
    // la copie de GFS à essayer quand le CDN échoue ou tarde ; `version` (celle que l'app attend) écarte une copie d'une autre version (5.2, point 14)
    secours: (id, version) => { const spare = link.secours.get(id); return spare && (version === undefined || spare.version === version) ? copy(spare) : null; },
    copies: () => (link.hosted ? hostCopies(host.location && host.location.search) : []),
    tell: (name, args) => tell(link, String(name), args),
    storageGet: key => storageGet(link, key),
    storageSet: (key, value) => storageSet(link, key, value),
    hideBar: hidden => hideBar(link, hidden),
    install: extension => install(link, extension),
    choose: request => choose(link, request),
    choosePerson: request => choosePerson(link, request),
    directories: () => directories(link),
    places: () => places(link),
    createDirectory: () => createDirectory(link),
    ...createRedirections(link, { call, shared, failure, normalizeKey }),
    origins: () => origins(link),
    openFile: target => openFile(link, target),
    deposit: request => deposit(link, request),
    fabriquer: request => fabricate(link, request),
    attach: request => attach(link, request),
    // Un lien `mailto:` ou `tel:` suivi dans le cadre isolé de GFS le fait mourir (contrats 1.3, point 1) : hébergée, l'app l'ouvre dans un nouvel onglet. Seule, faux.
    opensInNewTab: href => link.hosted && /^(?:mailto|tel):/i.test(String(href == null ? '' : href).trim()),
    onOpen: fn => onOpen(link, fn),
    onFabriquer: fn => onFabriquer(link, fn),
    onClose: fn => setHandler(link, 'closeHandler', fn),
    onStay: fn => setHandler(link, 'stayHandler', fn),
    onDelete: fn => setHandler(link, 'deleteHandler', fn),
    onDuplicate: fn => setHandler(link, 'copyHandler', fn),
    onLanguage: fn => subscribe(link.listeners.language, fn),
    onBar: fn => subscribe(link.listeners.bar, fn),
    onIdentity: fn => subscribe(link.listeners.identity, fn),
    onAmbiance: fn => subscribe(link.listeners.ambiance, fn),
    onCorrecteurs: fn => subscribe(link.listeners.correcteurs, fn),
    onExtensions: fn => subscribe(link.listeners.extensions, fn),
  });
}

// Le lien de la page : celui que lisent l'app et ses extensions.
export const GfsLink = createGfsLink();
