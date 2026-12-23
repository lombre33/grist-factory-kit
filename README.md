# Grist Factory Kit

Le kit commun des apps Grist Factory (Publipostage+, Form+, Automation+, Grist-BI…) : les jetons de la charte, le thème, la traduction français / anglais, les fenêtres, les saisies et confirmations, l'empilement des couches, le sélecteur de couleur, le lien avec GFS, le widget qui héberge les apps (les liens entre apps, les fichiers qu'il leur passe, les exports qu'il range), l'ambiance qu'il leur donne, et le calendrier (mois, semaine, jour, année, liste, Gantt) qu'une app monte dans sa page. Des modules ES pour le navigateur et quatre feuilles de style, **aucune bibliothèque tierce**, aucune adresse externe.

Une app ne copie pas le kit : elle le **référence**, en sous-module Git (`kit/`), à une étiquette. Un changement du kit est une nouvelle étiquette ; l'app avance sa référence quand elle le décide (Dependabot le propose). Version actuelle : **0.27.0** ([CHANGELOG](CHANGELOG.md)).

Le kit est la couche du bas : il n'importe rien (ni app, ni GFS, ni bibliothèque). Une app importe le kit, jamais une autre app ; une extension importe son app et le kit, jamais une autre extension.

## À quoi sert le kit

Il évite à chaque app de réécrire ce qu'elles partagent : l'interface (jetons, thème, fenêtres), le texte (français et anglais), la liaison avec GFS et le moteur de partage entre documents. Il n'appelle jamais Grist de lui-même, n'a aucun jeton et aucune adresse externe : le moteur de partage, quand une app le monte, n'agit que par le port que l'app lui donne (ses lectures, ses écritures, son accès réseau).

**Stockage du navigateur** : le kit n'écrit dans `localStorage` que des choix d'affichage de la personne (thème, langue, préférences que l'app lui confie), sous des clés que l'app nomme ; jamais le contenu d'un document. Dans GFS, ces choix partent chez GFS (le cadre n'a pas de stockage). Le kit gère un refus du navigateur sans rien casser.

## L'utiliser

Référencer le kit à une étiquette (un commit à part dans l'app, relu) :

```sh
git submodule add https://github.com/lombre33/grist-factory-kit.git kit
git -C kit checkout v0.11.0
git add kit && git commit -m "Kit v0.11.0"
```

Dans la page, les deux feuilles avant celle de l'app :

```html
<link rel="stylesheet" href="kit/css/tokens.css">
<link rel="stylesheet" href="kit/css/windows.css">
```

Les boutons, le grisé, l'écran vide, les onglets et les titres de section sont communs à toutes les apps (0.52.0) : une app prend `css/composants.css` (après `tokens.css`) et `js/composants.js`
au lieu d'écrire les siens. Un seul bleu plein par écran, à l'action ; « Annuler » et « Fermer » restent neutres, à droite ; ce qui ne peut pas servir tout de suite est grisé (`Components.grey`),
jamais caché, avec sa raison en infobulle et au clic.

Dans le module d'entrée, le thème et la langue d'abord (sinon la page s'affiche en clair, en français, puis bascule) :

```js
import { I18n } from './kit/js/i18n.js';
import { Theme } from './kit/js/theme.js';
import { Dialogs } from './kit/js/dialogs.js';

Theme.init({ storageKey: 'monapp_theme' });
I18n.add({
  'monapp.delete': { fr: 'Supprimer « {name} » ?', en: 'Delete "{name}"?' },
  'monapp.deleteVerb': { fr: 'Supprimer', en: 'Delete' },
});
I18n.init({ storageKey: 'monapp_lang' });
I18n.translateDom();

if (await Dialogs.confirm({ title: I18n.t('monapp.delete', { name }), confirmLabel: I18n.t('monapp.deleteVerb'), danger: true })) { /* … */ }
```

**Une fenêtre qui propose de créer des tables** (0.55.0) dit UNE phrase (pourquoi, et ce qui ne change pas : « Vos tables ne changent pas. »), puis la liste, une ligne par table, avec `tables: [{ name, role }]` : le nom en demi-gras, puis « : » et son rôle en gris (six à dix mots, sans phrase) ; sans `role`, le nom seul, rien n'est inventé. À partir de six tables la liste défile, le titre et les boutons restent en place. Les noms et les rôles entrent comme du texte. `css/composants.css` doit être chargée (sans elle, la liste reste une liste à puces ordinaire) ; `Components.tablesList(tables)` donne la même liste hors d'une fenêtre. `danger: true` (une action qui détruit) n'a jamais son bouton en bleu plein (0.55.0) : liseré et texte de danger, le focus sur « Annuler ».

```js
await Dialogs.confirm({
  title: I18n.t('monapp.prepareTitle'), message: I18n.t('monapp.prepareWhy'), confirmLabel: I18n.t('monapp.create'),
  tables: [{ name: 'Board_Boards', role: I18n.t('monapp.roleBoards') }, { name: 'Board_Images', role: I18n.t('monapp.roleImages') }],
});
```

## Le lien avec GFS

Quand Grist Factory Suite (GFS) héberge l'app, il lui donne `gfs=<n>` dans l'adresse de son cadre ; seule, l'app ne parle à personne. `GfsLink` porte tout le dialogue (les contrats de GFS, section 5) :

```js
import { GfsLink } from './kit/js/gfs-link.js';

await GfsLink.ready;                                   // le contexte est arrivé, ou ses 5 secondes sont passées ; tout de suite seule
const wanted = GfsLink.opening();                      // ce que GFS demande d'ouvrir au démarrage, ou null ; avec `importation` ou `lecture` quand GFS passe un fichier, `modele` quand la personne a choisi un modèle de départ
GfsLink.onOpen(async ({ fichier, type }) => openFile(fichier, type));   // le double-clic sur un autre fichier, l'app déjà ouverte : rendre vrai une fois ouvert
GfsLink.onClose(async ({ raison }) => saveOrAsk(raison));   // GFS va remplacer l'app par une autre : enregistrer (ou poser sa question), puis rendre vrai si l'app peut partir, faux si la personne reste
GfsLink.onStay(async ({ raison }) => resume(raison));   // GFS dit « tu restes » : l'app avait répondu oui à `fermer`, la personne est revenue ; reprendre ce que `fermer` a arrêté (verrou, exécution) et rendre vrai
GfsLink.onDelete(async ({ fichier, raison }) => closeAndTrash(fichier));   // GFS met à la corbeille un fichier de l'app qui tient à plus qu'une ligne : fermer ce qui est public, rendre { fait: true } ou { fait: false, dit }
GfsLink.onDuplicate(async ({ fichier, nom }) => copyWhole(fichier, nom)); // GFS copie un tel fichier sous ce nom : rendre { id, nom?, dit? } (la copie n'est pas publiée), ou { dit } sans `id` si rien n'a été copié
GfsLink.onLanguage(language => I18n.setLanguage(language));
GfsLink.onBar(bar => keepClear(bar));                  // ce que la barre de GFS recouvre : { bord, epaisseur, zone } ou null
GfsLink.onIdentity(person => showMine(person));        // l'adresse e-mail de la personne : { email } ou null (GFS ne la donne qu'à l'app qui l'a déclarée)
GfsLink.storageSet('monapp_zoom', '1.2');              // les choix de la personne : chez GFS, ou dans le navigateur seule
const lien = await GfsLink.choose({ types: ['document', 'grille'], titre: I18n.t('monapp.pick') });   // un fichier d'une autre app : { app, id, nom, type }, ou null si la personne annule
await GfsLink.openFile({ app: lien.app, id: lien.id, type: lien.type });                             // GFS l'ouvre dans son app, plus tard, par la clé gardée
const stored = await GfsLink.deposit({ fichier: pdf, nom: 'Facture.pdf', lot: 'export-3', suivants: 11, dossier: 'Factures' });   // GFS garde l'export : { statut, id, nom }
const joint = await GfsLink.attach({ table: 'Clients', colonne: 'Pdf', fichiers: [{ ligne: 3, fichier: pdf, nom: 'Facture.pdf' }] });   // GFS joint le PDF à la cellule de sa ligne : { colonne, probleme, joints, echecs }
const fait = await GfsLink.fabriquer({ app: 'publipostage', modele: 'agenda-linkedin-mois', format: 'png', table: 'Calendrier_Evenements', lignes: [3, 5, 8], periode: { du: '2026-12-01', au: '2026-12-31', libelle: 'Décembre 2026' } });   // une autre app fabrique l'image, cachée : { fichier, nom, type, modele }
GfsLink.onFabriquer(async ({ de, modele, format, table, lignes, periode, nom }) => ({ fichier: await render(modele, format, table, lignes), nom: 'Agenda.png', modele: { app: 'publipostage', id: '12', type: 'document' } }));   // l'app qui fabrique, appelée par GFS
const faits = await GfsLink.demander({ app: 'calendrier', action: 'evenement.creer', valeurs: { evenements: [{ titre: 'Réunion', debut: '2026-12-02T09:00', fin: '2026-12-02T10:30', agenda: 'Équipe' }] } });   // une autre app écrit chez elle : { crees: [{ index, id, agenda? }], refuses: [{ index, code, raison }] }
GfsLink.onDemande(async ({ de, action, valeurs }) => ({ crees: [{ index: 0, id: '41' }], refuses: [] }));   // l'app qui écrit chez elle, appelée par GFS
```

- **Le contexte** (`GfsLink.context()`) garde ses champs connus (document, page, accès, lecture seule…) et rien d'autre ; chaque `on…` rappelle son abonné quand la valeur change vraiment, avec sa propre copie, et rend de quoi se désabonner.
- **Le départ de l'app** : quand la personne ouvre un fichier d'une autre app, GFS appelle `fermer` avant de détruire le cadre. `onClose(fn)` rappelle `fn({ raison })` (`raison` : `app`, `explorateur`, `nouveau`, `importer`, `lire` ou `lien`, au plus 40 signes, vide si GFS n'en donne pas) ; `fn` enregistre ce qui attend ou pose sa question (Enregistrer, Abandonner, Annuler), puis rend vrai si l'app peut partir ou faux si la personne reste. Seul `true` ferme ; une erreur part chez GFS avec son texte (≤ 200 signes) et c'est la personne qui décide. Un seul abonné à la fois, `onClose` rend de quoi se désabonner. Sans abonné, l'app répond `GFS_INCONNU` et part sans question, comme avant la 0.9.0 ; une app qui ne répond à rien fait attendre GFS 10 secondes. L'enregistrement automatique allumé enregistre et rend vrai sans poser de question (contrats de GFS, 5.4 point 3). Si la personne revient avant que GFS ait détruit le cadre (elle avait dit oui, puis a rouvert l'explorateur ou annulé), GFS appelle `rester` : `onStay(fn)` rappelle `fn({ raison })` avec la même `raison` que le `fermer` qu'elle a reçu ; `fn` reprend ce que `fermer` avait arrêté (verrou levé, exécution coupée) et rend vrai. Sans abonné, GFS reçoit `GFS_INCONNU` et n'ajoute rien : l'app qui n'a rien arrêté n'a rien à reprendre.
- **Mettre à la corbeille et copier un fichier qui tient à plus qu'une ligne** (un formulaire : sa ligne, sa section, sa table de réponses, son lien public) : GFS ne sait pas le faire seul, il appelle l'app du fichier. `onDelete(fn)` rappelle `fn({ fichier: { id, type }, raison })` (`raison` vaut `corbeille`) : `fn` ferme ce qui est public puis rend `{ fait: true }`, ou `{ fait: false, dit }` quand elle ne peut pas (`dit`, une phrase de 200 signes au plus, que GFS ajoute à la sienne) ; rendre seulement `true` ou `false` suffit. `onDuplicate(fn)` rappelle `fn({ fichier: { id, type }, nom })` (`nom` : le premier nom libre, que GFS a calculé) : `fn` copie le fichier en entier sous ce nom, sans le publier, et rend `{ id, nom?, dit? }` ; `{ dit }` sans `id` dit que rien n'a été copié. Une erreur part chez GFS avec son texte ; sans abonné, `GFS_INCONNU` (GFS le dit à la personne). Les contrats de GFS, 5.4 points 10 et 11.
- **Les choix de la personne** : dans GFS, le cadre de l'app n'a pas de stockage à lui ; `storageGet` lit la copie que le contexte a rendue, `storageSet` la change et l'envoie à GFS (`valeur` null retire la clé). Une clé fait 1 à 64 caractères parmi lettres, chiffres, `_ . : -`, une valeur est un texte. Seule, les deux passent par le navigateur, qui peut refuser sans rien casser.
- **La barre de GFS** se pose par-dessus le cadre de l'app : l'app écarte de `zone` ce qu'elle met à ce bord, sans réserver de bande. `GfsLink.hideBar(true)` la retire pour un diaporama plein cadre, qui offre alors sa propre sortie (Échap), puis `hideBar(false)`.
- **L'ambiance** : `ambiance()` rend le message d'ambiance que la personne a choisi pour GFS et ses apps (`{ id, couleur, ajustee, clair, sombre, forme }`, jetons connus et valeurs vérifiées seulement), ou `null` : rien n'est choisi, l'app garde ses couleurs. `Ambiance.start()` (ci-dessous) la pose.
- **L'identité** : `identity()` rend `{ email, nom? }`, l'adresse e-mail de la personne connectée (et son nom quand GFS le donne : sans chevrons, 120 signes au plus ; GFS ne le donne pas encore, 0.51.0), ou `null`. GFS ne la donne qu'à l'app qui l'a déclarée dans son manifeste (`permissions.identite`, avec sa raison en français et en anglais) et seulement quand il la connaît ; `null` veut donc dire « pas déclarée », « GFS ne la connaît pas » ou « app seule », sans que l'app puisse le distinguer : elle fait alors comme seule (sa propre table d'essai, avec l'accord de la personne, ou un choix de la personne gardé par `storageSet`). `onIdentity(fn)` rappelle l'abonné quand GFS l'apprend après le contexte. L'adresse montre et retrouve ses données, elle ne décide d'aucun droit : c'est Grist qui accepte ou refuse.
- **Les extensions** : `extensions()`, `library(id)` (la source de chaque bibliothèque, avec son empreinte), `native(id)` (la copie figée que GFS sert pour une bibliothèque native de l'app, avec sa version ; `null` : le CDN de l'app), `secours(id, version?)` (la copie de GFS à essayer quand le CDN d'une bibliothèque échoue ou tarde, ou `null` ; avec `version`, seulement si c'est celle que l'app attend), `copies()` (les fonctions dont la copie figée est rangée dans l'app, lues dans l'adresse du cadre : l'éditeur), `onExtensions(fn)` (aussi quand une copie figée change), et `install(id)`, qui ouvre la fenêtre d'installation de GFS à la ligne de l'extension (le clic sur une fonction grisée).
- **Le secours d'un CDN** (0.31.0 ; contrats de GFS 5.2, point 14) : `loadScript(lib, { secours, delai })` (`js/script-loader.js`) charge un script par son CDN, avec son empreinte, et **par la copie de GFS** quand le CDN échoue (hôte mort, octets que l'empreinte refuse, adresse que la politique de l'app ne nomme pas : un même `error`) ou ne répond pas en 3 s. Le secours est la copie figée de GFS, **jamais un deuxième CDN** (choix du porteur de GFS, 25/11). `lib` : `{ src, integrite, forme }` (celui de `GfsLink.library(id)`, ou l'adresse de l'app pour une bibliothèque native) ; `secours` : `GfsLink.secours(id, versionAttendue)`. Rend `{ src, secours }` (l'adresse qui a chargé, et si c'est la copie) ; rejette avec l'erreur du dernier essai. **Sans `secours`, rien ne change** : pas de minuterie, la balise attend le navigateur. Le CDN qui répondrait après la minuterie exécuterait à son tour ses octets, les mêmes que ceux de la copie : sans effet pour une bibliothèque qui pose un nom global. La copie de GFS passe sous `script-src 'self'` : l'app ne nomme rien de plus dans sa politique.
- **Les liens entre apps** : `choose({ types, apps?, titre? })` fait désigner un fichier d'une autre app dans l'explorateur de GFS (`types` : ceux que les apps offrent à choisir ; `titre` : le texte que GFS montre, déjà traduit) et rend `{ app, id, nom, type }`, ou `null` si la personne annule. L'app garde la clé `{ app, id, type }` (le nom n'est qu'une étiquette) et la rend à `openFile(clé)`, qui rend `true` quand l'app visée a ouvert le fichier ; dans une autre app que la sienne, celle-ci prend sa place (une seule à la fois) et la promesse ne se règle pas. Un fichier disparu rejette avec `GFS_INTROUVABLE`, une app que la personne ne débloque pas avec `GFS_ANNULE`, une demande mal formée ou un second choix en même temps avec `GFS_REFUSE` : l'app ne supprime jamais un lien d'elle-même. Seule, les deux rejettent (`GFS absent`) : l'app grise « Lier un fichier ».
- **Les personnes de l'annuaire** (0.32.0 ; contrats de GFS 5.4, point 16) : `choosePerson({ titre? })` fait désigner une personne de l'annuaire du document, dans une fenêtre de GFS par-dessus l'app, et rend `{ nom, email, titre, telephone, annuaire }` (des textes) ou `null` si la personne annule ; l'app déclare `actions.personnes.choisir` dans son manifeste (sinon `GFS_REFUSE`) et ne lit jamais l'annuaire. Dans l'autre sens, « Insérer dans… » sur une fiche ouvre l'app avec `opening().personne` (raison `personne`) : l'app la pose et le dit. `context().role` rend `{ proprietaire: true | false | null, responsableDe: [...] }` : `null` veut dire « non prouvé », l'app fait comme pour « non » et grise, jamais ne décide.
- **Une personne en Référence** (0.38.0 ; contrats de GFS 5.4, point 17) : `directories()` rend les annuaires du document que l'app peut viser, `[{ nom, table, colonneNom }]`, et `choosePerson` rend alors aussi `table` et `ligne` (où la personne s'écrit dans le document, `null` et `null` sinon) ; l'app déclare `actions.personnes.reference` dans son manifeste (sinon `GFS_REFUSE`), ce qui laisse passer la colonne d'aide `$colonne.colonne` d'une colonne Référence sans la capacité `formules`.
- **Les lieux en Référence** (0.46.0 ; contrats de GFS 5.4, point 21) : `places()` rend les tables de lieux du document que l'app peut viser, `[{ nom, table, colonneNom, colonneUsage, colonneCapacite }]` (la table des lieux de GFS : `Name`, `Use` dont la valeur `Meeting` désigne une salle de réunion, `Capacity` ; `null` pour une colonne que la table n'a pas) ; l'app déclare `actions.lieux.reference` dans son manifeste (sinon `GFS_REFUSE` ; `GFS_INCONNU` avec un GFS d'avant : elle garde alors son lieu en texte), ce qui laisse passer la colonne d'aide `$colonne.colonne` d'une colonne Référence sans la capacité `formules`.
- **Créer l'annuaire** (0.47.0 ; contrats de GFS 5.4, point 19) : `createDirectory()` demande à GFS d'ouvrir sa fenêtre « Nouvel annuaire » par-dessus l'app, quand `directories()` rend une liste vide ; la personne règle l'annuaire et accepte la table, et la réponse est `{ cree: true }`, ou `{ cree: false, raison }` avec `raison` parmi `acces` (GFS n'a pas l'accès complet), `existe` (le document a déjà un annuaire que la personne ne lit pas), `ecriture` (le document ne s'écrit pas), `annule` (la personne a renoncé : ne rien dire de plus) et `inconnue`. C'est le bouton « Créer un annuaire » de la carte « Personne » d'une app qui n'a pas d'annuaire à montrer ; sur `cree: true` ou `existe`, l'app redemande `directories()`. `GFS_INCONNU` chez un GFS d'avant, `GFS_REFUSE` si l'app ne déclare pas `actions.personnes.reference` ; seule, `GFS absent` : elle garde son état sans bouton. `choosePerson()` n'en a pas besoin : GFS y propose lui-même « Créer un annuaire… » et « Ajouter des personnes… ».
- **D'où viennent les fichiers** (0.51.0 ; contrats de GFS 5.4, point 18) : `origins()` rend `{ partage, fichiers: [{ id, type, origine, espace?, droit }] }`, ce que GFS sait de chacun des fichiers de l'app pour la personne (à elle, reçu, d'un espace) et ce que « Partager… » lui y donne ; `{ partage: false, fichiers: null, raison }` quand GFS ne peut pas le dire, `GFS_INCONNU` chez un GFS d'avant. Une indication : seul Grist refuse (Calendar+ s'en sert pour griser les droits par agenda).
- **Réserver une salle** (0.48.0 ; contrats de GFS 5.2 point 3, 5.4 point 22) : quand la personne appuie sur « Réserver » devant une salle libre de l'annuaire des lieux de GFS, l'ouverture (`opening()`, ou l'argument de `onOpen`) vaut `{ fichier: null, type, dossier, raison: 'reservation', reservation: { lieu: { nom, table, ligne }, debut, fin } }`. `debut` et `fin` sont des instants en secondes depuis le 01/01/1970 UTC, comme les cellules Date et heure de Grist (`fin` après `debut`) ; `lieu.nom` est le nom de la salle, `lieu.table` et `lieu.ligne` la table des lieux et le numéro de la ligne de la salle, pour poser une colonne Référence (`null` quand GFS ne les connaît pas). L'app prépare un nouvel événement à ces heures, avec cette salle, que la personne confirme : elle n'écrit rien sans son geste. Une forme illisible (créneau à l'envers, salle sans nom ni ligne) n'ajoute pas la clé `reservation`. L'app qui la lit déclare `ouverture.reservation` et `actions.lieux.reserver` dans son manifeste : sans cela, GFS grise « Réserver » avec « pas encore ».
- **Un modèle de départ** : quand la personne choisit un modèle dans « Nouveau > Depuis un modèle » de GFS, l'ouverture (`opening()`, ou l'argument de `onOpen`) vaut `{ fichier: null, type, dossier, raison: 'modele', modele: { id } }` ; `id` est l'identifiant (texte) d'une entrée du catalogue que l'app a rangé dans `modeles/modeles.json` (contrats 5.4, point 13). L'app ouvre un modèle non enregistré, fait d'après `id`, et rend `false` (`{ ouvert: false }`) pour un identifiant qu'elle ne connaît pas : jamais un modèle vierge à la place. Sans identifiant, ou sans objet, `modele` n'existe pas.
- **Les fichiers que GFS passe** : à l'ouverture (`opening()`, ou l'argument de `onOpen`), `importation: { valeur, fichier }` quand la personne a choisi un fichier à importer dans le menu « Nouveau » de GFS (`valeur` : celle du format de `actions.importer`), `lecture: { id, fichier }` quand elle ouvre en lecture un fichier que GFS garde (`id` : l'identifiant du fichier chez GFS, texte, la clé où l'app accroche ce qu'elle garde, des commentaires par exemple). `fichier` est le `File` tel que le cadre l'a reçu (ses octets, son nom, son type) : l'app le lit comme tout fichier choisi et ne le renvoie jamais à GFS. Ces deux clés n'existent que si GFS les a passées avec un vrai `File` ; sans elles, l'ouverture garde ses quatre champs (`fichier`, `type`, `dossier`, `raison`).
- **Ranger un export** : `deposit({ fichier, nom, type?, lot?, suivants?, dossier? })` demande à GFS de garder un fichier que l'app vient de fabriquer, un export en PDF (`fichier` : un `File` ou un `Blob`, `type` : `pdf`, le seul que GFS garde, `nom` : le nom pour GFS, un `.pdf` manquant est ajouté ; `dossier` : le dossier de la personne où va un fichier nouveau). L'app donne les octets, jamais un jeton : GFS seul écrit ce qu'il garde, et pose lui-même à la personne la question « Ce nom est déjà pris » (remplacer, garder les deux, ne rien ranger). Pour un export en lot, tous les fichiers portent le même `lot` (un texte de 64 signes au plus) et chacun le nombre de `suivants` à ranger encore (0 pour le dernier) : la personne peut alors répondre une fois pour tous. Rend `{ statut, id, nom }` : `statut` vaut `ajoute`, `remplace`, `copie` (le nom était pris, `nom` est celui que GFS a donné) ou `ignore` (la personne n'en veut pas : `id` et `nom` sont `null`). GFS ne dit rien par-dessus l'app : un refus rejette avec son `code` (`GFS_REFUSE` : demande hors règle ou type que le manifeste de l'app ne déclare pas dans `actions.ranger` ; `GFS_ACCES`, `GFS_LECTURE_SEULE`, `GFS_ANNULE` : la personne refuse de créer la table des fichiers ; `GFS_ECHEC` : Grist ou le transfert ; `GFS_INACTIF` : l'app n'est plus l'app active ; `GFS_INCONNU` : un GFS qui ne sait pas encore ranger) et sa phrase, que l'app écrit dans son coin d'état. Chaque appel est un fichier de plus (pas de partage entre deux demandes), GFS les prend l'un après l'autre et la personne a tout son temps : aucun délai. Seule, `deposit` rejette (`GFS absent`) : l'app grise « Ranger dans GFS ».
- **Joindre un PDF à sa ligne** : `attach({ table, colonne, mode?, fichiers: [{ ligne, fichier, nom }] })` demande à GFS de joindre des PDF que l'app vient de fabriquer (l'export d'une ligne) à la cellule « Pièces jointes » de leur ligne (`table`, `colonne` : les identifiants de Grist ; `ligne` : le numéro de la ligne, un entier d'au moins 1 ; `fichier` : un `File` ou un `Blob` ; `nom` : le nom que Grist garde, un `.pdf` manquant est ajouté ; 200 fichiers au plus par appel). L'app donne les octets, jamais un jeton d'écriture : GFS seul envoie les fichiers à Grist, relit la colonne juste avant d'écrire (une pièce jointe que la personne vient d'ajouter n'est pas perdue) et écrit un seul lot. `mode` vaut `remplacer` (par défaut : un fichier de même nom sort de la cellule, il reste dans la liste des pièces jointes du document) ou `ajouter`. Rend `{ colonne, probleme, joints, echecs }` sans rien rejeter quand c'est Grist ou le réseau qui bloque : `probleme` est `null` ou ce qui a arrêté le lot (`absente` : la colonne n'existe pas ; `inutilisable` : elle n'est pas de type Pièces jointes ou elle est à formule ; `refus` : droits ou règles d'accès de Grist ; `injoignable` ; `echec`) ; un fichier que Grist trouve trop gros n'arrête pas le lot : il est un échec à lui seul (`trop-gros` dans `echecs`, `probleme` reste `null`) ; `joints` : `[{ index, remplace }]` ; `echecs` : `[{ index, raison }]` (`raison` : `ligne` quand la ligne n'existe plus, `trop-gros` quand Grist refuse ce fichier-là, ou le mot de `probleme`), `index` étant la place du fichier dans `fichiers`. Une demande hors règle ou que GFS refuse d'avance rejette avec son `code` (`GFS_REFUSE` : forme, table que le manifeste ne laisse pas lire et écrire, type non déclaré dans `actions.joindre`, contenu qui n'est pas un PDF ; `GFS_LECTURE_SEULE` ; `GFS_INACTIF` ; `GFS_INCONNU` : un GFS qui ne sait pas encore joindre) et sa phrase. Seule, `attach` rejette (`GFS absent`) : l'app joint par ses propres moyens ou grise la case.
- **Demander un fichier à une autre app** : `fabriquer({ app, modele, format, table, lignes, periode?, nom?, valeurs? })` demande à une autre app (`app` : son identifiant, `publipostage`) de fabriquer un fichier `png` ou `pdf` d'après un modèle de SON catalogue (`modele` : un texte que GFS ne lit pas, 200 signes au plus ; `table` : la table de Grist ; `lignes` : les NUMÉROS de ligne, 5 000 au plus, jamais leurs valeurs ; `periode` : `{ du, au, libelle }`, deux jours `AAAA-MM-JJ` et le libellé que le modèle écrit ; `nom` : un nom proposé ; `valeurs` (0.49.0) : un objet de textes, nom → valeur, 200 noms de 100 signes et 2 000 signes par valeur au plus, que le modèle pose et que Grist ne dit pas : un titre, une salle, une note). GFS démarre l'autre app cachée, sans rien ouvrir ni changer d'app, et rend `{ fichier (un File), nom, type, modele }` ; `modele` est `{ app, id, type }` (le fichier de l'autre app que le modèle a servi : « Modifier le modèle » par `openFile`) ou `null`. GFS vérifie le fichier avant de le rendre (taille, PNG ou `%PDF-`) ; un refus rejette avec son `code` (`GFS_REFUSE`, `GFS_INTROUVABLE`, `GFS_ANNULE`, `GFS_INACTIF`, `GFS_ECHEC`, celui de l'app qui fabrique, ou `GFS_INCONNU` d'un GFS d'avant) : l'app grise alors son export avec sa raison. **L'app qui fabrique** s'abonne par `onFabriquer(fn)` : `fn({ de: { app }, modele, format, table, lignes, periode?, nom?, valeurs? })` rend (ou résout) `{ fichier, nom?, modele? }` (un `File` du format demandé) ou lève une erreur, qui part avec son texte et son code `GFS_…` s'il en porte un ; elle lit elle-même ses données dans Grist (sa lecture de tables est déclarée dans son manifeste) et n'ouvre ni fenêtre ni question. Un appel arrivé avant l'inscription attend. Contrats 5.4, point 20.
- **Demander à une autre app d'écrire chez elle** (0.53.0) : `demander({ app, action, valeurs })` demande à une autre app (`app` : son identifiant, `calendrier`) de créer des choses dans SES tables, par le geste que cette app a déclaré qu'elle accepte (`action` : une liste fermée, aujourd'hui `evenement.creer`). Pour `evenement.creer`, `valeurs` est `{ evenements: [{ titre, debut, fin?, agenda?, lieu?, note? }] }` : de 1 à 200 événements, `titre` de 1 à 200 signes, `debut` et `fin` des jours `AAAA-MM-JJ` (un événement sur la journée ; `fin` est alors le DERNIER jour compris) ou des jours et heures `AAAA-MM-JJTHH:MM` (heure de la personne, sans fuseau), de la même forme pour les deux, `fin` jamais avant `debut`, `agenda` (le nom d'un agenda, 120 signes), `lieu` (200), `note` (2 000) ; une clé inconnue est refusée. Le kit vérifie la forme avant de partir (un refus rejette par `GFS_REFUSE` sans rien envoyer) ; GFS refuse une app qui n'a pas déclaré `actions.demander` pour cette app, une app qui n'a pas déclaré `actions.accepte`, une app absente (`GFS_INTROUVABLE`), une app qui n'est pas celle que la personne voit (`GFS_INACTIF`). GFS démarre l'autre app cachée et ne demande pas à la personne si elle est d'accord (seule la création d'une table chez l'autre app lui est posée, comme pour `fabriquer`) : l'app qui demande montre d'abord ce qui va partir. Rend `{ crees: [{ index, id, agenda? }], refuses: [{ index, code, raison }] }` : chaque événement demandé est dans l'une des deux listes (`index` : sa place dans `evenements`). **L'app qui reçoit** s'abonne par `onDemande(fn)` : `fn({ de: { app }, action, valeurs })` écrit chez elle, avec son propre manifeste, et rend (ou résout) `{ crees, refuses }` ; elle n'ouvre ni fenêtre ni question, et refuse par `GFS_ACCES` ce que son accès ne permet pas ou `GFS_INTROUVABLE` un agenda absent. Une demande arrivée avant l'inscription attend. Contrats 5.4, point 30.
- `opensInNewTab(href)` : un lien `mailto:` ou `tel:` suivi dans le cadre isolé de GFS le ferait mourir ; hébergée, l'app l'ouvre dans un nouvel onglet.
- L'écoute passe par `addEventListener('message')` et ne lit que le cadre parent, jamais `window.onmessage =` (qui remplacerait celle du script d'API de Grist). `createGfsLink({ host, timeoutMs })` fait un lien de plus pour un essai.

## Jamais d'impasse : un bouton qui emmène ailleurs

Règle du porteur (04/12, après une fenêtre « Aucun annuaire à lire… » sans bouton) : **« Jamais d'impasse pour l'utilisateur. Toujours un bouton pour le rediriger entre les apps quand il y a besoin. »** Un état vide, grisé, refusé ou en erreur qui dit à la personne d'aller faire quelque
chose ailleurs montre **la phrase (pourquoi) et un bouton (quoi faire)** ; le bouton qu'elle ne peut pas prendre reste grisé avec sa raison ; le geste fait, ou abandonné, elle revient là où elle était. Les règles complètes : `docs/guide-des-apps.md` de GFS, règle 17, et ses contrats, 1.6. Ce que le kit offre pour le bouton :

| Ce qui manque à la personne | Le bouton appelle | Hors de GFS |
|---|---|---|
| un fichier d'une autre app | `GfsLink.openFile({ app, id, type })` (app absente : GFS ouvre sa fenêtre des apps sur sa ligne) | grisé, un clic explique le passage à GFS |
| un fichier à lier | `GfsLink.choose({ types, titre? })` | idem |
| une fonction d'extension | `GfsLink.install(extension)` | idem |
| une personne | `GfsLink.choosePerson()` (GFS propose « Créer un annuaire… » ou « Ajouter des personnes… » dans sa fenêtre) | idem |
| un annuaire à poser dans l'app | `GfsLink.createDirectory()` | idem |
| un annuaire des lieux à poser dans l'app | `GfsLink.createPlaces()` (0.49.0) | idem |
| un fichier fait par une autre app | `GfsLink.fabriquer({ app, modele, format, …, valeurs? })` (`valeurs` : des textes que le modèle pose, 0.49.0) | idem |
| des événements créés chez une autre app | `GfsLink.demander({ app: 'calendrier', action: 'evenement.creer', valeurs })` (0.53.0) | idem |
| « la langue (l'apparence) se choisit dans GFS » | `GfsLink.openSettings({ section: 'langue' \| 'theme' })` (0.49.0) : la fenêtre s'ouvre par-dessus l'app, la promesse se règle à sa fermeture | idem |
| « installez l'app dans GFS » (`install` refusé) | `GfsLink.openApps()` (0.49.0) : la fenêtre « Apps et extensions » | idem |
| « ouvrez une autre app dans ce document » | `GfsLink.openApp(id)` (0.49.0) : l'app s'ouvre, celle d'avant s'enregistre (`onClose`) | idem |
| « déplacez le document depuis la liste » | `GfsLink.showFile({ app, id, type })` (0.49.0) : l'explorateur s'ouvre sur le dossier du fichier, sa ligne choisie | idem |
| « rechargez la page » | `GfsLink.reload()` (0.49.0) : l'app s'enregistre (`onClose`, raison `rechargement`), son cadre est refait ; elle déclare `ouverture.rechargement` pour retrouver son document | idem |
| un fichier que GFS garde | `GfsLink.deposit({ fichier, … })` | idem |

Un geste qu'aucune de ces lignes ne couvre **ne se contourne pas** (jamais le code ni l'adresse d'une autre app) : l'app le dit dans « Demandes à GFS » de son `GFS-ETAT.md`, GFS l'ajoute au contrat et au kit. La seule exception est ce que seul Grist peut faire (le niveau d'accès du widget) : la phrase dit où cliquer dans Grist.

## Toujours enregistré

La règle 16 du guide des apps (décision du porteur du 03/12, après un texte perdu dans un « Nouveau » jamais enregistré) : **dès que la personne fait quelque chose, c'est enregistré, sans qu'elle ait rien à faire, quitte à avoir des fichiers provisoires**. Rien de ce qu'elle fait ne reste dans la seule mémoire de la page : Grist recharge la page, ou la personne la quitte et y revient, et le cadre de l'app est détruit avec ce qu'il contenait. `js/autosave.js` est le moteur de cette règle : l'app dit ce qu'elle écrit, le moteur décide quand.

```js
import { Autosave, guardPage, provisionalName, UNTITLED } from './kit/js/autosave.js';

const autosave = new Autosave({
  exists: () => currentId !== null,                       // le fichier existe-t-il déjà dans le document ?
  write: async () => {                                    // écrit l'état de l'app ; crée le fichier s'il n'existe pas ; rejette si Grist refuse
    if (currentId === null) currentId = await createFile(provisionalName(namesInDocument(), I18n.t('monapp.untitled')));
    await saveFile(currentId, currentContent());
  },
});
autosave.onState(state => showStatus(state));             // 'saved' | 'dirty' | 'saving' | 'error' : « Enregistré à… » ne se dit que dans `saved`
editor.addEventListener('input', () => autosave.touch()); // à CHAQUE geste de la personne
guardPage(autosave);                                      // page cachée ou quittée : ça part tout de suite
GfsLink.onClose(() => autosave.flush());                  // GFS remplace l'app : tout est écrit avant, ou « faux » et la personne reste
```

- **Le premier geste sur un fichier qui n'existe pas encore écrit tout de suite** (pas après un délai) : `write` crée le fichier sous un nom provisoire (`provisionalName` : « Sans titre », « Sans titre (2) »… ; `UNTITLED` donne le mot en français et en anglais) que la personne changera quand elle voudra. Une personne qui n'a rien fait ne laisse rien.
- Ensuite, un instant après le dernier geste (`delay`, 800 ms) et au plus tard `maxWait` (2,5 s) après le premier geste non écrit : une frappe continue s'écrit quand même. Jamais deux écritures à la fois.
- Une écriture refusée se réessaie (`retry`, 1 s, 3 s, 8 s) ; l'état dit `error` tant que rien n'est écrit, `flush()` rend alors faux et l'app ne laisse pas partir la personne sans le lui dire.
- Le moteur n'appelle jamais Grist : les droits, les conflits et les tables sont ceux de `write`. Une app qui a déjà son propre moteur (Publipostage+, Automation+, Grist-BI) le garde : la règle porte sur ce qu'il fait, pas sur ce module.

## Le sélecteur de couleur

Le menu de couleur et la fenêtre « Couleur personnalisée » de Publipostage+ (repris à `134d043`, avec la rangée « Couleurs du thème » de `35fc21a`), pour que toutes les apps aient les mêmes, et que GFS s'en serve pour la couleur libre de son thème. Le menu est du **contenu**, pas un panneau : l'app le pose dans son menu flottant (le fond, le liseré et l'ombre sont à elle) ; la fenêtre est celle du kit.

```html
<link rel="stylesheet" href="kit/css/tokens.css">
<link rel="stylesheet" href="kit/css/windows.css">          <!-- pour la fenêtre -->
<link rel="stylesheet" href="kit/css/color-picker.css">
```

```js
import { createColorPalette } from './kit/js/color-palette.js';
import { ColorDialog } from './kit/js/color-dialog.js';

const palette = createColorPalette({
  current: '#1e8449',                          // la couleur du moment (#rrggbb ou rgb(…)) : sa pastille est marquée ; absente, c'est « sans couleur »
  noneLabel: I18n.t('monapp.noColor'),         // le texte du bouton qui retire la couleur ; sans lui, pas de bouton
  saved: [                                     // les rangées que l'app a gardées, dans l'ordre
    { id: 'theme', label: I18n.t('monapp.themeColors'), colors: ['#ffffff', '#1b2430'], names: ['Fond', 'Texte'], readonly: true },
    { id: 'model', label: I18n.t('monapp.modelColors'), hint: I18n.t('monapp.modelHint'), colors: ['#1e8449'] },
  ],
  onPick: color => apply(color),               // une pastille, de la palette ou d'une rangée
  onNone: () => apply(null),
  onCustom: () => ColorDialog.open({ initial: current, scopes: [{ id: 'model', label: I18n.t('monapp.modelColors'), checked: true }], onApply: ({ color, scopes }) => apply(color, scopes) }),
  onForget: (rowId, color) => { forget(rowId, color); palette.setSaved(rows()); },   // la croix ou Suppr : l'app retire la couleur et redonne ses rangées
});
menu.append(palette.element);
palette.focus();                               // le clavier sur la pastille marquée
```

- **Le menu** : 50 pastilles de 20 px (dix colonnes, cinq rangées : les gris, puis quatre tons). Une rangée gardée a un nom (`hint` : son infobulle) et dix couleurs au plus ; vide, elle dit « Aucune ». Dans un panneau court et large (`max-height: 480px` et `min-width: 480px`, le 700 × 400 de Grist), les rangées passent à droite de la palette et le menu mesure ~170 px ; ailleurs elles sont dessous. `palette.mark(couleur)` marque la pastille d'une couleur que l'app lit ailleurs (écrite `#rrggbb` ou `rgb(…)`), « Personnalisé… » quand elle n'est dans aucune.
- **Au clavier** : une étape de Tab par rangée (la pastille marquée), les flèches et Début / Fin d'une pastille à l'autre sans boucler, Suppr (ou Retour arrière) retire une couleur gardée, la croix au survol ou au focus aussi. Une rangée `readonly` (celle du thème de l'app) n'a ni croix ni Suppr ; `names` donne le nom de chaque réglage (« Accent 1 »), devant son code dans l'infobulle.
- **La fenêtre** : `ColorDialog.open({ initial, scopes, onApply({ color, scopes }), onClose })` : le carré saturation-luminosité, la teinte, l'aperçu face à la couleur de départ, le code et les trois canaux ; un code illisible marque son champ, dit ce qu'on attend et grise « Appliquer ». Sans `scopes`, pas de cases « garder » ; avec, la fenêtre se souvient des dernières cases cochées. Une app qui veut l'éditeur dans sa propre fenêtre (GFS) prend `new ColorEditor({ initial, scopes, onValidity, onSubmit })` : `element`, `color()`, `valid()`, `scopes()`, `focus()`.
- **Le calcul** (`ColorMath`) : `parseHex`, `parseCss`, `toHex`, `toRgb`, `rgbToHsv`, `hsvToRgb`, `luminance`, `contrast`, `inkOn`, ceux de Publipostage+ : une app n'a plus à garder les siens.
- **Les textes** : les clés `kit.color.*` du kit, en français et en anglais ; `t` (option du menu, de la fenêtre et de l'éditeur) prend un traducteur à soi (`createI18n`). Les noms des rangées et celui de « sans couleur » sont ceux de l'app.
- **Aucun style en ligne** : la couleur d'une pastille passe par le CSSOM, et la feuille n'a de couleur à elle que pour le carré, la teinte et leurs curseurs (celles qu'on choisit).

## L'ambiance de GFS

La personne choisit dans GFS une ambiance (Grist Factory, Pop, Papier, Brut, Néon) et, si elle veut, sa propre couleur : un seul choix, pour GFS et pour toutes ses apps (contrats de GFS, 5.2 point 10). `Ambiance.start()` le pose sur la page de l'app :

```js
import { Ambiance } from './kit/js/ambiance.js';

const ambiance = Ambiance.start();   // une fois, au démarrage de l'app (le module d'entrée) ; deux appels rendent le même
await ambiance.ready;                // facultatif : le contexte est arrivé et l'ambiance est posée, l'app s'affiche sans repeindre
```

- **Ce qu'elle pose** : sur `<html>`, par le CSSOM, les dix-neuf jetons de couleur du mode que l'app affiche (`--bg`, `--surface`, `--accent`… et quatre de décor : `--accent-2`, `--accent-3`, `--accent-end`, `--hard`) et les jetons de forme (arrondis `--radius-*`, traits, ombres, polices, fonds). Les feuilles du kit et celles de l'app qui lisent ces jetons suivent sans rien changer ; une app qui n'en lit pas un garde sa forme et prend les couleurs.
- **Ce qu'elle suit** : GFS (un événement par geste de la personne) et le mode de l'app (son thème, puis celui de Grist, puis le système : `js/theme.js`) sans que GFS dise rien. Un mode qui change autrement (une classe) se redit par `ambiance.repaint()`.
- **Ce qu'elle retire** : quand GFS dit `null` (rien n'est choisi), tout ce qu'elle avait posé, et rien d'autre ; `ambiance.stop()` fait de même.
- **Ce qu'elle refuse** : un jeton qu'elle ne connaît pas (les listes `COLOR_TOKENS` et `SHAPE_TOKENS` de `js/ambiance-message.js`), une couleur qui n'est pas un `#rrggbb`, une valeur de forme qui porte `;`, `{`, `}`, `url(` ou `@import`.
- **Seule**, l'app n'a pas d'ambiance : rien n'est posé. Et l'ambiance ne vaut que pour ce que l'app affiche à la personne, **jamais pour ce qu'elle produit** (un e-mail, un PDF, un document, un formulaire public).
- `GfsLink.ambiance()` et `GfsLink.onAmbiance(fn)` donnent le message lu, pour une app qui veut en faire autre chose (la couleur libre de la personne, `couleur`, pour un graphique).
- **Une app qui a son propre lien avec GFS** (Publipostage+) n'importe pas `js/ambiance.js` : il démarrerait le lien du kit à côté du sien, et deux liens dans un même cadre numérotent chacun leurs appels depuis 1 et se prendraient les réponses (retrouvées par leur seul `id`). Elle donne le sien à `js/ambiance-pose.js` (qui n'importe ni le lien ni le thème du kit) :

```js
import { normalizeAmbiance } from './kit/js/ambiance-message.js';   // dans son lien : lire `contexte.ambiance` et l'événement `ambiance` par cette fonction
import { createAmbiance } from './kit/js/ambiance-pose.js';

// link : { ambiance() → message lu par normalizeAmbiance, ou null ; onAmbiance(fn) → de quoi se désabonner ; ready : le contexte de GFS est arrivé }, isDark() → l'app affiche son mode sombre
const ambiance = createAmbiance({ link: monLien, isDark: () => monThemeEstSombre() }).start();
```

`createAmbiance({ link, isDark, doc, win })` demande `link` et `isDark` (une erreur sinon) ; `doc` et `win` sont la page, pour un essai.

## Les appels bloqués par la politique de sécurité, relayés à GFS

GFS ne voit un cadre d'app que de l'extérieur : quand la politique de sécurité de la page (sa `Content-Security-Policy`) bloque un appel, l'événement `securitypolicyviolation` ne se lève que **dans le cadre de l'app** (mesuré, Firefox 160 : le cadre parent n'en voit aucun). Si une bibliothèque piratée tente d'envoyer des données vers une adresse que la politique ne prévoit pas, seule l'app peut le dire. Le kit le relaie (cahier de GFS 3.2.2, règle S8 ; contrats de GFS 5.4, point 14) :

```js
import './kit/js/violations-start.js';   // en tête du module d'entrée : le relais écoute avant que les autres modules s'évaluent
// ou, plus tard : import { Violations } from './kit/js/violations.js'; Violations.start();
```

- **Ce qui part** : `{ quoi: 'relais', kit }` au départ, puis `{ quoi: 'bloque', directive, cible, source, disposition, fois }`. **Seul le nom d'hôte part** : jamais le chemin, les paramètres ni le fragment (c'est là que se trouve ce qu'un code piraté cherchait à envoyer).
- **Plafonds** : la même violation ne repart qu'à la 1re, 10e, 100e et 1000e fois ; au plus 50 violations différentes et 200 messages par page.
- **Ce que c'est** : une information, pas une protection. La protection est la politique de l'app (le navigateur l'applique) ; un code piraté peut aussi taire le relais ; un appel vers une adresse que la politique permet ne lève aucun événement.
- **Seule**, l'app n'écoute rien. Une app qui a son propre lien avec GFS (Publipostage+) prend `createViolations({ link })` de `js/violations-pose.js` (`link` sait `hosted` et `tell(nom, args)`).

## Les correcteurs du navigateur, coupés par un bouton de GFS

Un correcteur du navigateur (LanguageTool) juge chaque cadre d'après **sa propre adresse** : son interrupteur « pour ce site » ne coupe donc rien dans une app que GFS héberge (son adresse n'est pas celle de Grist), et un gros document le fait ramer. GFS ne peut pas toucher au texte d'une app (cadre isolé) : la personne coupe par le bouton de sa barre (réglage « Bouton LanguageTool »), GFS le dit à l'app (`contexte.correcteurs`, événement `correcteurs`, contrats de GFS, 5.2 point 13) et le kit pose sur chaque zone de texte la marque que LanguageTool respecte, **à chaud, sans recharger** (mesuré par le porteur de GFS le 12/11, faits vérifiés de GFS 104).

```js
import { Correcteurs } from './kit/js/correcteurs.js';

const correcteurs = Correcteurs.start();   // une fois, au démarrage de l'app (le module d'entrée) ; deux appels rendent le même
await correcteurs.ready;                   // facultatif : le contexte est arrivé et la marque est posée
correcteurs.refresh();                     // tout repasser (la page a été refaite d'une façon que la pose ne voit pas)
correcteurs.stop();                        // retire les marques posées
```

- **Ce qu'elle pose** : `data-lt-active="false"` sur **l'élément éditable lui-même** : `textarea`, `input` de texte (texte, recherche, e-mail, adresse, téléphone : jamais un mot de passe, une case, un nombre) et tout élément `contenteditable` qui ne vaut pas « false ». **Pas sur un conteneur plus haut** : posée sur un élément qui entoure la zone, la marque ne coupe rien (mesuré).
- **Ce qui naît après** : une fenêtre, un champ de cellule, un éditeur de champ, un `contenteditable` qui devient vrai ou un `type` qui devient du texte : un `MutationObserver` les marque à l'arrivée. Il n'existe que tant que « coupé » est vrai : **zéro coût** quand la personne n'a rien coupé.
- **Ce qu'elle retire** : quand GFS dit « pas coupé », les marques qu'elle avait posées, et seulement elles : une marque que l'app a posée elle-même n'est jamais touchée ; `correcteurs.stop()` fait de même.
- **Seule**, ou avec un GFS qui ne dit rien, l'app ne pose aucune marque : les correcteurs restent comme le navigateur les fait.
- `GfsLink.correcteurs()` et `GfsLink.onCorrecteurs(fn)` donnent le message lu (`{ coupes }`).
- **Une app qui a son propre lien avec GFS** (Publipostage+) n'importe pas `js/correcteurs.js` (il démarrerait le lien du kit à côté du sien) : elle lit `contexte.correcteurs` et l'événement `correcteurs` dans son lien par `normalizeCorrecteurs` et donne ce lien à la pose.

```js
import { normalizeCorrecteurs } from './kit/js/correcteurs-message.js';   // dans son lien : lire `contexte.correcteurs` et l'événement `correcteurs` par cette fonction
import { createCorrecteurs } from './kit/js/correcteurs-pose.js';

// link : { correcteurs() → { coupes } lu par normalizeCorrecteurs ; onCorrecteurs(fn) → de quoi se désabonner ; ready : le contexte de GFS est arrivé }
const correcteurs = createCorrecteurs({ link: monLien }).start();
```

## La marque blanche

Le porteur de GFS veut pouvoir retirer le logo et le nom de Grist Factory (décision du 04/12 : « tout disparaît, sauf la licence, rien n'est mis à la place »). Le réglage est **dans l'adresse du widget** : `?marque=0` à la fin de l'adresse que la personne met dans le champ « Widget URL » de Grist. Grist ajoute ses paramètres après ceux de la personne, sans rien retirer (mesuré dans un vrai Grist, faits vérifiés de GFS 247). GFS le lit dans sa propre adresse et le **recopie dans l'adresse du cadre de chaque app** (comme `copie=`, contrats de GFS 1.3 point 3) ; une app seule le lit dans la sienne. Aucun message de GFS : le réglage est fixé au chargement.

```js
import { Marque } from './kit/js/marque.js';
import { whiteLabel } from './kit/js/host.js';

const blanche = Marque.start();   // une fois, au démarrage de l'app (le module d'entrée), avant d'afficher ; deux appels rendent la même réponse
Marque.on;                        // la même réponse, pour ce que l'app dessine plus tard
whiteLabel(location.search);      // la lecture seule, sans toucher à la page (une app qui a son propre démarrage)
```

- **Ce que la pose fait** : `data-marque="blanche"` sur `<html>` (une feuille d'app peut s'en servir pour reprendre la place d'un logo), retire chaque élément qui porte **`data-sans-marque`** (le logo, l'icône d'onglet `<link rel="icon">`, une ligne de Crédits écrite dans la page), retire de `document.title` le suffixe « · Grist Factory ».
- **Ce qu'elle ne fait pas** : les textes que l'app écrit par script (ses Crédits dessinés en JavaScript), le nom de son thème « Grist Factory », ce qu'elle signe dans ses fichiers exportés. L'app regarde `Marque.on` et ne met **rien à la place**. **La licence reste** : la ligne « Licence : GNU GPL v3.0 » et son lien ne sont jamais marqués.
- **Ce n'est pas un verrou** : la personne qui peut changer l'adresse peut retirer le paramètre.
- **Sans le paramètre, rien ne change** : l'adresse d'aujourd'hui, la page d'aujourd'hui.

## Le nom de la suite, à un seul endroit

Décision du porteur de GFS (04/12/2026) : « GFS sera peut-être renommé : une variable présente à un seul endroit ». **Aucune phrase d'une app ou de GFS n'écrit « GFS » ni « Grist Factory Suite »** : elle écrit un nom à mettre, et `js/noms.js` (le seul endroit : `NOMS`) donne le mot.

```js
// dans les textes de l'app (ils passent par I18n.t du kit) :
I18n.add({ 'pdf.needsGfs': { fr: 'Ranger les PDF dans {nom.gfs} demande {nom.suite}.', en: 'Filing PDFs in {nom.gfs} needs {nom.suite}.' } });
// une app qui a son propre moteur de traduction :
import { Noms } from './kit/js/noms.js';
const text = Noms.fill(ownText, 'fr');   // met les noms d'après l'adresse de la page (marque=0 ou non)
```

- **Les quatre noms** : `{nom.gfs}` (« GFS »), `{nom.suite}` (« Grist Factory Suite »), `{nom.marque}` (« Grist Factory »), `{nom.site}` (« grist-factory.fr »). Le point évite toute rencontre avec une variable de l'app (Publipostage+ a déjà `{site}`). Les noms sont mis **sur le modèle d'abord**, puis les variables : un nom de document qui s'écrirait `{nom.gfs}` n'est jamais relu.
- **Renommer la suite** : changer `NOMS` (`js/noms.js`) ; chaque dépôt avance sa référence du kit. **Pas un identifiant** : les tables `GFS_*` des documents, `gfs.json`, le paramètre `gfs=`, les clés `gfs.` des réglages, les codes `GFS_*` des erreurs sont des données et un protocole, pas des noms lus par la personne ; les renommer est une migration, à décider à part.
- **En marque blanche** (`marque=0`, section précédente) : `{nom.gfs}` et `{nom.suite}` disent « Explorateur+ » (« Explorer+ » en anglais), l'explorateur et la gestion des apps ; `{nom.marque}` et `{nom.site}` ne disent rien : **ne les mets que sur une ligne que `Marque.on` retire**. Rien d'autre n'est lu à la place.
- **Élision** : en français, « de {nom.gfs} » devient « d’Explorateur+ » (et « que », « lorsque », « puisque », « jusque », « quoique » : « qu’Explorateur+ ») ; avec « GFS » ou « Grist Factory », rien ne change.
- **Fait par `I18n.t`** : sans rien d'autre à appeler, tout texte passé par le moteur du kit reçoit les noms ; `createI18n({ ..., white })` donne la marque blanche à un essai (sinon, lue une fois dans l'adresse de la page).

## Le calendrier

Un calendrier que Tuesday et Calendar+ montent chacun chez eux : un mois, une semaine, un jour, une année, une liste ou un Gantt, des événements qui s'étendent sur plusieurs jours ou ont une heure, le glisser-déposer pour changer le jour ou l'heure, un plateau « Sans date », une saisie rapide du titre. Écrit dans le dépôt de Calendar+ (`grist-widget-calendar-plus`), rangé ici par GFS : une app qui n'en veut pas ne le charge pas, et rien d'autre dans `js/` ne l'importe.

```html
<link rel="stylesheet" href="kit/css/tokens.css">
<link rel="stylesheet" href="kit/css/calendrier.css">   <!-- après tokens.css -->
```

```js
import { creerCalendrier } from './kit/js/calendrier/index.js';

const calendrier = creerCalendrier({ onOuvrir, onDeplacer, onAjouter, onCreer, onEtat });
conteneur.append(calendrier.element);        // le module rend son élément, l'hôte le pose (le cadre donne la hauteur : l'élément remplit son parent)
calendrier.definir({ lignes, options });     // à rappeler à chaque changement de données
```

`creerCalendrier(rappels)` rend `{ element, definir({ lignes, options }), aller(jour), aujourdhui(), naviguer(sens), changerVue(vue), basculerPlateau(ouvert?), etat(), detruire() }`.

- **Les lignes** : `{ id, titre, debut, fin, avecHeure, statut, couleur, responsables, modifiable, categorie, lieu }`. `debut` et `fin` sont des **jours civils en texte**, `AAAA-MM-JJ` ou `AAAA-MM-JJTHH:mm`, **sans fuseau** (l'hôte convertit les secondes de Grist) ; `fin` est inclusive pour un jour sans heure ; un début seul ou une fin seule est un événement d'un jour ; ni l'un ni l'autre : le plateau « Sans date ». Une date illisible ou une fin avant le début n'est jamais réparée en silence : la ligne est écartée et un avis le dit. `couleur` est `{ fond, texte }` tels que Grist les donne (une donnée de la personne, posée par le CSSOM : `--cal-fond` et `--cal-texte`) ; absente, un jeton du kit. `modifiable: false` grise le glisser, avec sa raison. `categorie` (le texte de la colonne des couleurs, par exemple) et `lieu` sont du texte, facultatifs : les cartes et la Liste les écrivent, la Liste groupe par catégorie.
- **Les options** : `debutSemaine` (1 = lundi, par défaut), `vue` (`mois`, `semaine`, `jour`, `annee` ou `liste`), `jourCourant`, `langue` (`fr` ou `en`, celle que l'hôte affiche : le module n'a pas de réglage de langue à lui), `maintenant` (une horloge injectée), `lectureSeule`, `maxPistes`, `barre` (`false` : l'hôte dessine sa propre barre, voir plus bas), `saisie` (`'hote'` : l'hôte ouvre sa propre bulle de création, par `onCreer`), `plageHoraire` (`{ debut: 8, fin: 20 }` : les heures entières que montre la grille des vues Semaine et Jour ; la journée entière par défaut), `weekEnds` (`false` : la Semaine va du lundi au vendredi), `formatHeure` (`'lisible'` : « 9 h 30 » en français, « 9:30 AM » en anglais ; « 09:30 » par défaut), `numerosSemaine` (`false` : sans la colonne des numéros de semaine) `heureDansLeMois` (`false` : les barres du mois sans l'heure devant le titre), `modeSemaine` (`'evenements'` : les vues Semaine et Jour en colonnes de cartes, sans la grille des heures ; `'heures'` par défaut) et `fuseau` (un texte court, « UTC+1 » : le coin de l'en-tête des jours le montre). Une vue ou un jour demandés ne comptent qu'à la première fois et quand la demande change : le calendrier s'ouvre sur aujourd'hui, jamais sur la date de la première ligne.
- **Les rappels** : `onOuvrir(id, { ancre })` (`ancre` : l'élément cliqué ou choisi au clavier, la barre, le bloc ou la puce ; depuis la liste « +n », qui se ferme, la case du jour) ; `onDeplacer({ id, debut, fin })` rend une promesse (refusée, ou `false` : l'événement **revient à sa place**) ; `onAjouter({ debut, titre })` rend une promesse (refusée, le champ garde son titre) ; `onCreer({ debut, fin, ancre })`, avec `saisie: 'hote'` seulement (voir plus bas) ; `onEtat({ vue, jourCourant, titre, debut, fin, sansDate, plateau, vues })` à chaque changement de vue ou de jour, d'où qu'il vienne, pour que l'hôte retienne la vue et suive la période. Un rappel absent grise le geste (pas de `onDeplacer` : lecture seule ; avec `saisie: 'hote'`, pas de `onCreer` : pas de création). L'ancre est remplacée au prochain dessin du calendrier : l'hôte lit sa position tout de suite.
- **La barre de l'hôte** (`barre: false`) : le module ne dessine plus la sienne ; l'hôte lit `etat()`, qui rend `{ vue, jourCourant, titre, debut, fin, sansDate, plateau, vues }` (`titre` : celui de la barre du module, dans la langue de l'hôte ; `debut` et `fin` : le mois entier, la semaine, le jour, l'année, ou la semaine d'où part la Liste, sans les jours des mois voisins que la grille complète ; `vues` : les vues que ce module sait dessiner, pour qu'un hôte ne propose que celles-là ; `sansDate` : le nombre de lignes sans date ; `plateau` : le plateau « Sans date » est-il ouvert), et agit par `naviguer(-1 | 1)`, `changerVue('mois' | 'semaine' | 'jour' | 'annee' | 'liste')`, `aller(jour)`, `aujourdhui()` et `basculerPlateau(ouvert?)`, qui rendent l'état d'après. Une vue inconnue, un sens nul ou un jour illisible ne changent rien. Le plateau n'appelle pas `onEtat` (ce n'est pas un réglage que l'hôte retient). Sa barre dit elle-même le titre aux lecteurs d'écran (`aria-live`), et grise « Sans date » quand `sansDate` vaut 0.
- **La bulle de création de l'hôte** (`saisie: 'hote'`) : un clic sur un jour (ou Entrée sur son numéro), dans la bande des jours entiers ou dans la grille horaire n'ouvre plus la saisie rapide ; le module appelle `onCreer({ debut, fin, ancre })`. Un jour : `debut` et `fin` valent ce jour, `ancre` est sa case ; une heure : le quart d'heure cliqué et une heure de durée (quitte à finir le lendemain), `ancre` est un **bloc fantôme** posé dans la grille à cette place. Tant que la promesse rendue par `onCreer` n'est pas tenue (la bulle reste ouverte), la case reste marquée (`.cal-en-creation`) et le fantôme reste là ; tenue ou refusée, la marque part. Une nouvelle demande efface la marque de la précédente.
- **La grille des heures** (vues Semaine et Jour) : des lignes à l'heure et, plus claires, à la demi-heure ; la ligne de l'heure dans la colonne d'aujourd'hui (elle avance toutes les 30 secondes, et le calendrier se redessine quand le jour change) ; un bloc d'au moins trois quarts d'heure dit son heure de début et de fin ; un bloc tout entier hors de `plageHoraire` est posé contre le bord, en pointillés, avec sa vraie heure en infobulle (jamais caché). **Étirer un bloc** : la poignée au pied d'un bloc modifiable, au dernier jour de l'événement, se tire au quart d'heure ; au clavier, Maj + ↓ ou Maj + ↑ sur le bloc. La nouvelle fin passe par `onDeplacer({ id, debut, fin })` (le début ne change pas) : refusée, le bloc revient. Un événement qui a le clavier le garde quand le calendrier se redessine.
- **L'en-tête des jours** (vues Semaine et Jour) : le nom court du jour au-dessus de son numéro en grand, aujourd'hui en bleu, le week-end en gris ; en Semaine, un clic ouvre le jour en vue Jour. Le coin dit `fuseau` s'il est donné, sinon le numéro de la semaine (« S45 ») quand le module dessine sa barre et que `numerosSemaine` n'est pas `false` ; la bande des jours entiers s'appelle « Journée ». La première heure de la grille est écrite, en haut, comme les autres.
- **Le mode « Événements »** (`modeSemaine: 'evenements'`) : une colonne de cartes par jour, triées les journées d'abord puis à l'heure. Une carte dit l'heure (« 9 h – 9 h 30 », « 9 h → » si elle finit un autre jour, « jusqu'à 11 h » si elle a commencé avant, « Journée »), la catégorie, le titre, le lieu et les responsables ; elle s'ouvre par `onOuvrir` et se glisse sur un autre jour (`onDeplacer`, l'heure garde sa place). Un jour vide de la semaine se réduit à une colonne mince (« Rien de prévu », « Week-end ») ; « Ajouter » crée ce jour-là. Dans un cadre de moins de 900 px de large, les jours deviennent des onglets (avec leur nombre d'événements) au-dessus de la seule colonne du jour courant.
- **La vue Année** : douze petits mois. L'en-tête d'un mois dit son nombre d'événements et l'ouvre en vue Mois ; un jour est teinté selon le nombre d'événements qu'il porte (trois teintes, la légende les dit), aujourd'hui cerclé, le mois en cours encadré ; un clic sur un jour y crée (saisie rapide ou `onCreer`), ou l'ouvre en vue Jour quand on ne peut pas créer. Une puce du plateau « Sans date » se dépose sur un jour.
- **La vue Liste** : tout ce qui n'est pas fini avant le premier jour de la semaine courante, à la suite ; `naviguer` avance d'une semaine et le titre dit « À partir du 23 novembre 2026 ». « Grouper par » : la Date (le jour à gauche, ses cartes à droite, chacune avec une affiche teintée de la couleur de l'événement, l'heure en grand et l'heure de fin ou le dernier jour en petit) ou la Catégorie (une section par catégorie, une ligne par événement, « Sans catégorie » en dernier ; grisé, jamais caché, quand aucune ligne n'a de catégorie). Les 40 premiers seulement : « Afficher la suite » en ajoute 40. Un clic sur un jour y crée.
- **Le module ne parle jamais à Grist**, ni à la fenêtre : l'hôte écrit, et garde Annuler / Rétablir. Il ne prend au kit que `h` et `createI18n` (`js/calendrier/lien-kit.js`).
- **Aucun rôle de tableau** (`row`, `columnheader`) : la grille n'est pas un tableau de cellules ; chaque jour et chaque événement est un bouton qui dit sa date entière. Dans un cadre étroit, les onglets des jours du mode « Événements » suivent le motif des onglets de l'ARIA (←, →, Début, Fin ; la touche est prise, `event.defaultPrevented`).
- **Les événements qui glissent sont des `<div role="button" draggable="true">`**, jamais des `<button>` : un `<button draggable>` ne glisse pas sous Firefox avant la 147.
- **La feuille** ne porte que des jetons (couleurs, formes avec leur valeur d'origine en repli, `--z-menu`) : l'ambiance de GFS la suit, en clair et en sombre.

- **Les répétitions** (0.48.0 ; `js/calendrier/noyau/repetitions.js` et `fuseaux.js`) : la règle des événements qui se répètent, reprise de Calendrier+ pour que l'app et GFS comptent avec le même code. `regleDe(valeur)` lit une cellule « Répétition » (un choix : « Chaque semaine », « Toutes les 2 semaines », « Jours ouvrés »… en français ou en anglais, ou une règle RRULE écrite à la main : `FREQ` jour, semaine, mois ou année, `INTERVAL`, `COUNT`, `UNTIL`, `BYDAY`, `BYMONTHDAY`, `BYMONTH`) : `null` quand elle est vide, `{ key, rrule, text }` quand elle est lue, `{ …, inconnue: true }` pour un texte qu'elle ne lit pas. `occurrences(evenement, { to, max })` et `deplierSerie` déplient les débuts d'un événement `{ start, rrule, exdates, rdates }` (heures murales) jusqu'au jour `to` ; `deplierSerie` dit aussi `coupe` quand une limite a arrêté le dépliage. `intervallesDeSerie({ debut, fin, fuseau, regle, jusquau }, { de, a })` rend les passages d'une série sur une fenêtre, en instants (secondes UTC) : l'heure murale du premier passage est gardée dans le fuseau, donc une réunion de 14 h reste à 14 h après le changement d'heure ; `complet: false` quand une limite a coupé (il peut manquer des passages : ne jamais en conclure qu'une salle est libre) ; `null` pour une règle que le noyau ne lit pas. Aucune écriture, aucun Grist.

## Le module graphique

Les graphiques que Grist-BI dessine et que Publipostage+ prendra à la place de Plotly : un seul module, écrit dans le dépôt de Grist-BI (`js/graphique/`) puis rangé ici à sa demande (0.50.0). L'hôte lui donne ECharts (le kit n'importe aucune bibliothèque), la langue, le thème et les lignes ; le module rend un graphique, une image PNG ou un modèle de graphique Office, et un panneau « Ajouter une visualisation » pour en créer.

```html
<link rel="stylesheet" href="kit/css/tokens.css">
<link rel="stylesheet" href="kit/css/graphique.css">   <!-- après tokens.css : la feuille du panneau -->
```
```js
import { creerGraphique, FORMES_DESSINEES } from './kit/js/graphique/index.js';
import { creerPanneau } from './kit/js/graphique/panneau.js';

const graphique = creerGraphique({ echarts, langue: 'fr', theme });   // echarts : celui que GFS donne (`GfsLink.library('echarts')`) ; theme : { texte, texteDiscret, fond, grille } en #rrggbb, lus sur vos jetons
const { ok, vue, raison } = graphique.monter(element, { definition, source: { lignes, colonnes, reglages } });
vue.mettre({ definition, source });   // redessine seulement si l'un des deux a changé de référence ; vue.detruire() libère l'instance
```

- **La définition** (version 2, `js/graphique/definition.js`) est un objet JSON : `{ v: 2, type, table, dimension, aggFn, measure, … }`. Neuf formes sont dessinées (`FORMES_DESSINEES` : `bar`, `line`, `pie`, `scatter`, `combo`, `funnel`, `waterfall`, `histogram`, `radar`) ; `lireDefinition(brut)` la lit avec méfiance (un champ inconnu est dit dans `ignores`, jamais perdu en silence) et `ecrireDefinition` la rend telle qu'on l'enregistre.
- **Un refus** a toujours la forme `{ ok: false, raison }` avec un code stable (`dessin`, `invalide`, `v1`, `colonne`, `vide`, `volume`, `moteur`, `element`) : l'hôte grise avec son texte (`panneau-refus.js` en donne un pour chaque code), le module n'écrit pas de message.
- **L'image et le modèle Office** : `graphique.image(definition, source, { largeur, hauteur, ratio, element })` rend un PNG dessiné dans un élément détaché que l'hôte donne (instance et toiles libérées) ; `graphique.modeleOffice(definition, source)` rend le modèle neutre d'un graphique Word, PowerPoint ou Excel (`image-seule` pour les formes qui n'en ont pas).
- **Le panneau** : `creerPanneau({ graphique, onAjouter(definition, { table }), onAnnuler })` rend `{ element, definir({ source: { tables, charger(id) }, langue, theme, definition? }), focaliser, redimensionner, detruire }` ; `definition` ouvre le panneau pour modifier. L'hôte donne les tables et de quoi lire leurs lignes, le panneau rend une définition que l'hôte enregistre.
- **Les rapports de Grist-BI** : `lireRapport(ligne)` lit une ligne de `BI_Dashboard_Config` (les trois formes historiques) ; Publipostage+ lit cette table elle-même (son manifeste le déclare), Grist-BI la lui laisse.
- **Le module ne parle jamais à Grist**, ni à la fenêtre : il ne prend au kit que `h` et `createI18n` (`js/graphique/lien-kit.js`), n'importe aucune bibliothèque, et sa feuille ne porte que des jetons. `test/graphique-hygiene.test.mjs` le garde ; les essais du module (`test/graphique-*.test.mjs`) sont ceux de Grist-BI qui ne comparent rien à son code, ses comparaisons restent chez lui.
- **Mesuré** (GFS, 10/12) : les neuf formes et le panneau dans un vrai Grist à 700 × 400, à la souris et au clavier, en clair et en sombre, en français et en anglais, sous une politique `style-src 'self'` (aucun refus), le contraste de chaque texte du panneau à 4,5:1.

## Le moteur de partage entre documents

Le moteur de Sync+ (« Synchro Grist »), qui envoie des tables d'un document Grist à un autre (une fois, ou tenu à jour par webhook) et les reçoit : la table technique `Synchro`, les journaux de réception, les règles d'accès, les pièces jointes, les codes d'invitation. **Une copie à un commit** (`js/synchro/`, repris de `js/engine/` de Sync+ par `outils/reprendre-synchro.mjs`) : le choix du porteur est de l'intégrer, pas de le refaire. Il ne dessine rien, ne lit ni `document`, ni `window`, ni le global `grist`, n'importe rien hors de lui, et ne parle à Grist que par un `port` que l'hôte lui donne.

```js
import { startEngine, ENGINE_VERSION } from './kit/js/synchro/index.js';
import { TEXTES } from './kit/js/synchro/textes.js';

startEngine({ port, prefix: 'GFS_' });   // une fois, avant tout appel ; le même préfixe pour un même document
```

- **Le `port`** (`PORT_SHAPE`, `js/synchro/port.js`) : lire et écrire des lignes (`fetchRows`, `apply`, `readSchema`, `selectRows`, `querySql`, `journalStats`), l'identité du document et les droits (`docIdentity`, `isOwner`, `docChanges`), les pièces jointes, les webhooks et l'envoi direct à leur adresse, la lecture d'un document public (`publicRecords`, `publicAccess`) et le document que désigne la clé d'un formulaire (`shareInfo`), `withLock`, `text`, `page.{visible, busy, onShow, onLeave}` et `prefs.{read, write}`. Un port incomplet est refusé au démarrage. **`createRestPort({ docApi, http })`** (`js/synchro/rest-port.js`) écrit une fois tout le REST (webhooks, comparaison d'états, SQL, envois directs, lecture publique, fiche d'un partage, pièces jointes) : l'hôte ne donne que `http` (`request`, `anonymous`, `download`, `upload`, `docBaseUrl`).
- **Les enchaînements sans fenêtre** : SOURCE (`source/export.js`, `source/invite.js`, `source/hook-check.js`), CIBLE (`target/receive.js`, `target/loop.js`), `diagnostic.js` ; ils prennent des données simples et rendent des données, le texte passant par `port.text` ou une erreur prévue. Le jugement d'un lien collé (document désigné par la clé, code de contrôle, signature, invitation périmée, autre instance) est dans le moteur, jamais dans un écran.
- **Le préfixe** des tables que le moteur crée (`<préfixe>Synchro`, `<préfixe>Journal_<export>`, destinations proposées) : une majuscule puis des lettres, chiffres ou soulignés, 32 signes au plus ; vide par défaut. Deux documents qui s'envoient des données par un lien public ont le même préfixe. Les noms de colonnes (`Synchro_Export`, `id_sync`, `MajLe`…) sont le protocole entre deux documents.
- **Les textes** que le moteur demande à l'hôte (`port.text(clé, valeurs)`) : `js/synchro/textes.js`, en français et en anglais ; l'hôte rend la clé elle-même quand il ne la connaît pas.
- **Le mode d'emploi du moteur** : `js/synchro/README.md`. Sa version (`ENGINE_VERSION`) ne suit pas celle du kit ; elle est dite dans le journal ci-dessous.
- **Les essais** (`test/synchro-*.test.mjs`, 66 fichiers) sont ceux de Sync+ pour son moteur (sauf ceux qui lisent un de ses écrans), dont un passage complet sur un Grist en mémoire (`test/synchro-fake.mjs`) ; `test/synchro-i18n.mjs` tient la place de son `format` de textes.
- **Mettre à jour la copie** : `node outils/reprendre-synchro.mjs <dépôt de Sync+>`, puis les essais, puis une ligne au journal. Seul GFS le fait ; les corrections qu'il y apporte, il les dit à Sync+ (sa page d'état), qui reprend la version du kit.

## La mise à jour des noms (module facultatif)

**Une app nouvelle n'en a pas besoin : elle est en anglais dès le départ** (décision du porteur de GFS, 25/11) : son code (variables, fonctions, fichiers), ses tables et leurs colonnes (`Tuesday_Projects`, `Name`, `ModifiedAt`) ; seule l'interface reste en français et en anglais. Ce qui suit est pour une app **déjà sortie** dont les noms sont encore en français.

Une app qui change les noms de ses tables ou de ses colonnes (le passage à l'anglais, par exemple) ne les renomme **jamais en silence** : elle passe par la fenêtre commune, qui dit à la personne ce qui change (les données non, seulement les noms), vérifie avant et après, et ne s'ouvre que pour qui peut la faire. Décidé par le porteur de GFS le 25/11 : fenêtre **commune**, **bloquante**, **seulement pour qui a les droits**, qui dit que c'est l'affaire de quelques secondes.

```js
import { NamesUpdate } from './kit/js/names-update/index.js';   // et css/names-update.css, après tokens.css et windows.css

const outcome = await NamesUpdate.run({ port, plan, appName: 'Publipostage+' });
// outcome.state : none · wait · blocked · done · already · skipped ; outcome.held : les tables gardées (Sync+)
```

- **`plan(schema)`** : le lot de renommage de l'app (`RenameTable`, `RenameColumn`, et `ModifyColumn` du libellé seul), calculé d'après les noms que le document a **maintenant** (`schema = { tables: { '<table>': ['<colonne>', …] }, shared?: […] }`), `null` ou vide quand il n'y a rien à faire. Le kit le recalcule juste avant d'envoyer : un autre onglet a pu passer avant.
- **`port`** : `readSchema()`, `isOwner()` (`true`, `false` ou `null` : seul `true` ouvre la fenêtre ; dans GFS, `contexte.role.proprietaire` ; seule, l'app le prouve par `isOwner` du moteur de partage), `readOnly()` (facultatif), `apply(actions)` (UN lot, atomique : une promesse rejetée veut dire que rien n'est passé), `rowCount(table)` (facultatif : les lignes comptées avant et après, « N lignes vérifiées » ; **ne le donne pas pour une table qui peut être lourde** : compter, c'est lire la table entière, quelques secondes pour une table de 100 Mo (faits vérifiés 161 de GFS), et vers 500 Mo la lecture échoue ; sans lui, la fenêtre dit « Terminé » sans le nombre, et le renommage reste vérifié par les noms relus).
- **Les états** : `none` (rien à renommer), `wait` (il y a à faire mais cette personne ne peut pas : pas de fenêtre, l'app continue sur les noms d'avant), `blocked` (un nom d'arrivée est déjà pris, ou une source manque : pas de fenêtre ; Grist **ne refuse pas** un nom pris, il ajoute « 2 », d'où cette garde), `done`, `already` (un autre onglet est passé avant), `skipped` (refus, puis « Continuer sans mettre à jour »).
- **Sync+ n'est jamais cassé** : une table qui porte la colonne `id_sync` (celle que Sync+ pose sur toute table qu'il envoie ou reçoit) ne change ni de nom ni de colonnes, que le lot la nomme par l'ancien nom ou le nouveau ; la fenêtre le dit (« Une table garde son ancien nom (un partage Sync+ s'en sert) »), `outcome.held` aussi. Renommée, une table rend le lien muet et une colonne le fait envoyer des cellules vides (mesuré dans un vrai Grist, faits vérifiés de GFS, 160).
- **Chaque fin a son texte** : terminé, refusé (« Rien n'a changé dans vos données » ; Réessayer ou Continuer sans mettre à jour), déjà fait, nom pris, pas de réponse dans les 60 s (le résultat n'est « pas encore connu » : Vérifier relit les noms, jamais « terminé » sans les avoir relus). Un nom que Grist a suffixé en « 2 » entre-temps est reconnu et jamais pris pour une réussite.
- **Le noyau sans fenêtre** : `js/names-update/plan.js` (ce que Sync+ garde, la rejouer sur le schéma, la preuve que le lot est passé) et `run.js` (`prepare`, `execute`) ne touchent ni au document ni à la page ; ils se testent seuls (`test/names-update-*.test.mjs`, contre `test/names-update-fake.mjs`, un document qui se comporte comme le vrai Grist) ; la fenêtre est dans `window.js`, ses textes dans `strings.js` (clés `kit.names.*`, français et anglais).
- **Les essais du navigateur** : `navigateur/noms.html` et `scenarios-noms.mjs` (700 × 400, souris et clavier, clair et sombre, français et anglais) : la fenêtre bloquante, la liste qui s'ouvre au clavier, le bandeau Sync+, le refus, la lenteur, un autre onglet, un nom pris, aucune réponse, et ceux qui ne voient rien.

## Les bibliothèques d'une app : la liste unique et son outil

Une app ne garde plus ses bibliothèques à cinq endroits (la carte d'importation, la politique de sécurité, les empreintes écrites dans ses fichiers, le miroir des essais, la liste du miroir) : une seule liste, le **`package.json` à la racine de l'app** (versions exactes, et une section `gfs`), et un outil qui en tire le reste. Seule règle : une version ne s'écrit qu'une fois, dans `dependencies`.

```sh
node kit/outils/bibliotheques.mjs                 # catalogue des adresses et des empreintes (reportées dans le code), carte d'importation, script-src d'index.html (réseau seulement pour une adresse hors npm : sa première empreinte)
node kit/outils/bibliotheques.mjs --paquets <d>   # idem, les paquets npm lus dans des archives <paquet>-<version>.tgz (hors ligne)
node kit/outils/bibliotheques.mjs --verifier      # relit les fichiers commités, sans réseau : la liste, le catalogue, la carte, la politique ; code de sortie 1 au moindre écart
node kit/outils/bibliotheques.mjs --verifier-cdn  # idem, puis compare le catalogue à ce que les CDN servent (octets, en-tête CORS, type JavaScript)
node kit/outils/bibliotheques.mjs --miroir        # refait le miroir des essais (jamais commité) : les paquets aux versions de la liste, les modules ES de la carte, les fichiers que les essais lisent
node kit/outils/bibliotheques.mjs --copies        # refait la copie figée d'une fonction (gfs.copie), commitée dans le dépôt de l'app : les modules ES de la carte, leurs licences et le manifeste des empreintes (réseau : npm), puis la page
```

Ce que la liste dit (`outils/bibliotheques/app.mjs`, `carte.mjs` et `miroir.mjs` décrivent chaque clé en tête de fichier) :

- **`gfs.bibliotheques`** : un fichier chargé par page, soit `{ paquet, fichier }` (un fichier de paquet npm, servi par jsDelivr : l'empreinte se prend sur l'archive npm), soit `{ paquet, src }` (l'adresse d'un autre CDN, qui doit nommer la version exacte ; son empreinte se prend sur le CDN une fois, puis le catalogue la garde tant que l'adresse ne change pas). Le catalogue (`bibliotheques/catalogue.json`) en est tiré : l'app y lit l'adresse et l'empreinte de chaque script au lieu de les écrire dans ses fichiers.
- **`gfs.politique.scriptSrc`** : ce que l'app écrit à la main dans `script-src` (`'self'`, `'unsafe-eval'` que l'API de Grist exige, les adresses que GFS donne aux extensions). L'outil y ajoute les adresses du catalogue et **l'empreinte de chaque script en ligne**, la carte d'importation comprise ; les autres directives de la balise restent telles que l'app les a écrites. La balise et ses directives, l'app les écrit une fois.
- **`gfs.code`** : `{ "dossiers": ["js"] }` : les dossiers dont le code écrit `{ src: '…', integrity: '…' }` à côté d'une adresse de CDN ; l'outil y reporte l'empreinte du catalogue, `--verifier` la compare, et une adresse écrite avec une empreinte sans être dans la liste est refusée.
- **`gfs.carte`** : la carte d'importation (`<script type="importmap">`), écrite d'après la liste : chaque version est celle de `dependencies`, les instances uniques (ProseMirror) et leurs sous-chemins sont dits une fois. Elle change, son empreinte change, et la politique la cite dans la même passe.
- **`gfs.copie`** : `{ fonction, dossier, sansEsm?, cle?, cdn? }`. `cdn: null` fait de la copie le seul mode de la fonction (0.30.0) : la page porte la carte de la copie en carte ordinaire (plus de carte de CDN ni de script de choix) et `gfs.carte.origine` n'est plus exigée.
- **`gfs.miroir`** : où poser le miroir des essais et quels fichiers y copier.
- **`gfs.copie`** : `{ fonction, dossier, sansEsm, cle }` (`outils/bibliotheques/copies.mjs`) : la copie figée, dans le dépôt de l'app, des modules ES de la carte (l'éditeur). `--copies` les construit d'un seul tenant et minifiés dans `dossier` avec `LICENCES.txt` et `COPIE.json` (version de chaque paquet lu, empreinte de chaque fichier) ; la page garde alors, à la place de sa carte, **les deux cartes (CDN et copie) en données et un petit script** qui pose l'une d'elles au démarrage : la copie quand l'adresse de la page dit `copie=<fonction>` (GFS l'y met, d'après le choix de la personne ; `GfsLink.copies()` le lit), le CDN sinon, ou la clé `cle` du stockage de l'app seule. La politique cite l'empreinte du script et celle du texte exact de chaque carte ; `--verifier` relit le bloc, les empreintes des fichiers de la copie et les versions de la liste.

Ce que l'outil ne fait pas encore : les fichiers assemblés des extensions (ils restent à GFS) ; la copie figée des bibliothèques *natives* d'une app n'est pas à lui non plus (elle est chez GFS : `GfsLink.native`). Les essais : `test/bibliotheques-*.test.mjs`.

## Ce que contient le kit

| Fichier | Ce qu'il donne |
| --- | --- |
| `css/tokens.css` | Les jetons de la charte (section 1) : `--bg`, `--surface`, `--text`, `--accent`… en clair et en sombre, `--font-ui` (police du système), `--pp-scrim`, les couches `--z-*`. Le sombre suit le choix de la personne (`data-theme`), puis le thème de Grist (`data-grist-appearance`), puis le système. |
| `css/windows.css` | Le voile, le cadre et ses trois zones, les trois largeurs (400, 480, 960 plafonnés au panneau), les boutons des fenêtres, la saisie. À charger après `tokens.css`. |
| `css/composants.css` | Les composants communs (0.52.0) : `.gf-btn` (trois tailles : 24 dans une ligne, 26 dans une barre, 30 dans une fenêtre ; une graisse ; un rayon pris à l'ambiance de GFS), `.gf-btn-primary` (le bleu plein, un seul par écran, à l'action), `.gf-btn-quiet`, `.gf-btn-danger`, `.gf-greyed` (bord en pointillé, texte discret à 5,4:1 en clair et 6,3:1 en sombre, aucune transparence), `.gf-empty` (écran vide : icône, titre, phrase, bouton), `.gf-tabs` et `.gf-tab` (le soulignement d'accent), `.gf-section-title` (13 px, demi-gras, casse normale). Des jetons seulement. À charger après `tokens.css`. |
| `js/composants.js` | `Components.button({ label, icon, size, variant, reason, onClick })`, `Components.grey(élément, raison, { explain, title })`, `Components.emptyState({ icon, title, text, action })`, `Components.tabs({ label, tabs, active, onChoose })` (flèches, Début, Fin ; un onglet grisé explique au lieu de s'ouvrir), `Components.sectionTitle(texte, { level })`. |
| `js/tables-liste.js` | `tablesList(tables)`, `fillTablesList(liste, tables)` et `tableEntries(tables)` (0.55.0) : la liste à puces des tables qu'une fenêtre propose de créer (nom en demi-gras, rôle en gris, défilement dès six tables), celle de `Dialogs.confirm({ tables })` et de `Components.tablesList`. |
| `js/adresses.js` | `Adresses.liste`, `Adresses.hotes(besoin?)`, `Adresses.couvre(hote)` (0.55.0) : la liste unique des adresses (hôtes) que la suite peut avoir à joindre, avec leur besoin (`requis` ou `option`) et les apps qui les nomment : Grist, le CDN des bibliothèques, le fond de carte, les vidéos, les agendas d'ailleurs. Aucun texte (GFS écrit les phrases d'après l'`id`). Pour le service informatique d'un client qui filtre les sorties du réseau ; GFS refuse qu'une de ses pages en nomme une de plus. |
| `js/grey.js` | `Grey.set(élément, raison, { explain })` et `Grey.is(élément)` : le mécanisme du grisé, sans fenêtre (celle de `Components.grey` est `Dialogs.notice`). `aria-disabled`, jamais `disabled` : le focus et l'infobulle restent ; le clic est arrêté et explique. |
| `js/theme.js` | `Theme.init({ storageKey })`, `Theme.set('system' \| 'light' \| 'dark')`, `Theme.isDark()`, `Theme.choice`, `Theme.onChange(fn)`. Gardé par navigateur, jamais dans le document. |
| `js/i18n.js` | `I18n.add(textes)`, `I18n.init({ storageKey })`, `I18n.t(clé, variables)`, `I18n.setLanguage`, `I18n.store`, `I18n.translateDom()`, `I18n.onChange`. Pluriels `{n\|singulier\|pluriel}` (0 et 1 au singulier en français). `createI18n` pour une instance à soi. |
| `js/modal-base.js` | `ModalBase.create({ id, titleId, size, onEscape, restoreFocus, boxClass, actionsClass })` : titre, contenu, boutons ; Tab et Échap tenus pour la fenêtre du dessus ; focus rendu à la fermeture. |
| `js/dialogs.js` | `Dialogs.prompt`, `confirm`, `choose`, `notice` : des fenêtres à la place de `prompt()`, `confirm()` et `alert()`. À appeler avec `await`. Un bouton qui ne peut pas servir reste grisé, jamais caché (0.52.0) : `reason` sur un choix de `choose`, `confirmReason` sur `prompt` et `confirm` ; un clic écrit la raison sous le message. |
| `js/layers.js` | `Layers.raise(élément, fenêtre?)` : le dernier menu ouvert est au-dessus ; avec `fenêtre`, un popup passe devant celle qui l'ouvre. |
| `js/dom.js` | `h(balise, propriétés, …enfants)` : du DOM sans jamais interpréter du texte comme du HTML (les noms viennent du document). |
| `css/color-picker.css` | Le menu et la fenêtre de couleur : pastilles, rangées gardées, carré, teinte, aperçu, champs. À charger après `tokens.css` ; le panneau qui porte le menu est à l'app. |
| `js/color-palette.js` | `createColorPalette({ current, noneLabel, saved, onPick, onCustom, onNone, onForget })` : le menu de couleur (ci-dessus), et `COLOR_ROWS`. |
| `js/color-dialog.js` | `ColorDialog.open({ initial, scopes, onApply, onClose })` : « Couleur personnalisée » ; `ColorEditor` : le même contenu, sans fenêtre autour. |
| `js/color-math.js` | `ColorMath` : conversions (`#rrggbb`, rgb, teinte-saturation-luminosité), luminance, contraste WCAG, encre lisible sur une couleur. |
| `js/color-strings.js` | Les textes `kit.color.*` du sélecteur, que `js/i18n.js` ajoute à ceux du kit. |
| `js/gfs-link.js` | `GfsLink` : le lien avec GFS (ci-dessus). `createGfsLink` pour un lien à soi. |
| `js/ambiance.js` | `Ambiance.start()` : pose l'ambiance de GFS sur la page de l'app et la suit, avec le lien et le thème du kit (ci-dessus). |
| `js/ambiance-pose.js` | `createAmbiance({ link, isDark })` : la même pose avec le lien et le mode qu'on lui donne (une app qui a son propre lien avec GFS) ; `paintAmbiance` pour un essai. N'importe ni le lien ni le thème du kit. |
| `js/ambiance-message.js` | `normalizeAmbiance(message)` : le message d'ambiance lu avec méfiance ; `COLOR_TOKENS` et `SHAPE_TOKENS` : les jetons que l'app connaît. |
| `js/correcteurs.js` | `Correcteurs.start()` : coupe les correcteurs du navigateur sur la page de l'app (la marque `data-lt-active="false"` sur chaque zone de texte) quand GFS le dit, avec le lien du kit (ci-dessus). |
| `js/correcteurs-pose.js` | `createCorrecteurs({ link })` : la même pose avec le lien qu'on lui donne (une app qui a son propre lien avec GFS) ; `isEditable` pour un essai. N'importe pas le lien du kit. |
| `js/correcteurs-message.js` | `normalizeCorrecteurs(message)` : le message `{ coupes }` lu avec méfiance (tout ce qui n'est pas `{ coupes: true }` vaut « pas coupé »). |
| `js/person-message.js` | `normalizePerson(raw)` : une personne de l'annuaire `{ nom, email, titre, telephone, annuaire }` lue avec méfiance (des textes, `null` sans nom ni adresse) ; `normalizeRole(raw)` : `{ proprietaire: true \| false \| null, responsableDe }` du contexte. |
| `js/fabrication-message.js` | `fabricationArgs(asked)` : la demande de `fabriquer` vérifiée avant de partir (ou `null`) ; `normalizeFabrication(raw)`, `fabricationReply(outcome)`, `normalizeFabricated(raw)` : les trois autres sens de l'appel, lus avec méfiance ; `normalizePeriod`, `normalizeMadeFrom`, `FABRICATION_FORMATS`. N'importe que `once`. |
| `js/demande-message.js` | `demandArgs(asked)` : la demande de `demander` vérifiée avant de partir (ou `null`) ; `normalizeDemand(raw)`, `demandReply(outcome)`, `normalizeDemanded(raw)` : les trois autres sens de l'appel, lus avec méfiance ; `DEMAND_ACTIONS`, `EVENTS_MAX`. N'importe que `once`. |
| `js/demande-link.js` | `createDemande(link, outils)` : `ask`, `on` (une demande arrivée avant l'abonné attend), `receive` ; sorti de `gfs-link.js` pour rester sous les seuils. |
| `js/deposit-message.js` | `normalizeDeposit(raw)` : ce que GFS rend à `deposit` `{ statut, id, nom }` ; `normalizeAttach(raw)` : ce qu'il rend à `attach` `{ colonne, probleme, joints, echecs }`. N'importe que `once`. |
| `css/calendrier.css` | La feuille du calendrier : des jetons seulement, aucune couleur ni `z-index` en dur. À charger après `tokens.css`. |
| `js/calendrier/index.js` | `creerCalendrier(rappels)` : le calendrier (ci-dessus). Son noyau (`noyau/` : dates civiles, événements, placement des barres, blocs horaires, déplacement) ne connaît ni le DOM ni Grist ; ses vues sont dans `vue/`, ses textes dans `textes.js`. |
| `js/calendrier/lien-kit.js` | Le seul fichier du calendrier qui importe le reste du kit : `h` et `createI18n`. |
| `css/graphique.css` | La feuille du panneau « Ajouter une visualisation » : des jetons seulement, aucune couleur ni `z-index` en dur. À charger après `tokens.css`. |
| `js/graphique/index.js` | L'API du module graphique (ci-dessus) : `creerGraphique`, `lireDefinition`, `ecrireDefinition`, `lireRapport`, `FORMES_DESSINEES`, les palettes. Une cinquantaine de fichiers par sujet (`forme-*.js`, `option-*.js`, `serie-*.js`, `panneau-*.js`), tous sous 600 lignes. |
| `js/graphique/panneau.js` | `creerPanneau(rappels)` : le panneau « Ajouter une visualisation ». |
| `js/graphique/lien-kit.js` | Le seul fichier du module graphique qui importe le reste du kit : `h` et `createI18n`. |
| `js/synchro/index.js` | `startEngine({ port, prefix })`, `ENGINE_VERSION`, `PORT_SHAPE`, `TABLE_PREFIX_RULE` : le moteur de partage entre documents (ci-dessus). Ses dossiers : `logic/` (la décision, sans effet), `source/` et `target/` (l'envoi et la réception), `acl.js`, `pages.js`, `exchange.js`, `form-link.js`, `errors.js`. |
| `js/synchro/textes.js` | `TEXTES` : les textes `error.*`, `diag.*` et `recv.*` que le moteur demande à son hôte, en français et en anglais. |
| `css/names-update.css` | La fenêtre de mise à jour des noms : des jetons seulement. À charger après `tokens.css` et `windows.css`. |
| `js/names-update/index.js` | `NamesUpdate.run({ port, plan, appName })` : la mise à jour des noms (ci-dessus) ; `prepare`, `execute`, et le noyau (`syncTables`, `keepOut`, `summarize`, `check`, `applied`) pour qui n'en veut pas la fenêtre. |
| `js/names-update/plan.js`, `run.js` | Le noyau sans fenêtre : ce que Sync+ garde, le lot rejoué sur le schéma, la preuve qu'il est passé ; `prepare` (qui peut, quoi) et `execute` (relire, envoyer un lot, vérifier). |
| `js/names-update/window.js`, `strings.js` | La fenêtre bloquante (base du kit) et ses textes `kit.names.*` ; ajoutés aux textes du kit au chargement de la fenêtre. |
| `outils/bibliotheques.mjs` | L'outil des bibliothèques d'une app (ci-dessus) ; `outils/bibliotheques/` : `app.mjs` (la liste, le catalogue, la politique), `carte.mjs` (la carte d'importation), `empreintes.mjs` (les empreintes du code), `miroir.mjs` (le miroir des essais), `copies.mjs` (la copie figée d'une fonction, rangée dans l'app), `primitives.mjs` (l'empreinte, un fichier de paquet, la comparaison au CDN, que l'outil de GFS reprend). Un outil de développement : aucune page ne le charge. |
| `js/autosave.js` | `Autosave` (`touch`, `flush`, `onState`, `state`, `dirty`, `stop`), `guardPage`, `provisionalName`, `UNTITLED` : le moteur de la règle « toujours enregistré » (ci-dessus). N'appelle jamais Grist. |
| `js/host.js` | `hostContract(search)` : le contrat de GFS dans l'adresse du cadre (`gfs=<n>`), ou null seule ; `hostCopies(search)` ; `whiteLabel(search)` : vrai quand l'adresse dit `marque=0`. |
| `js/marque.js` | `Marque` (`start`, `on`), `applyWhiteLabel` : la marque blanche posée sur la page (ci-dessus). |
| `js/noms.js` | `NOMS`, `NOMS_MARQUE_BLANCHE`, `namesFor`, `fillNames`, `Noms` : le nom de la suite à un seul endroit, `{nom.gfs}` dans les phrases, « Explorateur+ » en marque blanche (ci-dessus). |
| `js/once.js` | Garde interne : un module du kit chargé par deux adresses est signalé dans la console. |

Les textes du kit lui-même (« Annuler », « Valider », « Fermer », et ceux du sélecteur de couleur) sont les clés `kit.*` ; une app prend le préfixe de l'app pour les siennes.

## Règles à connaître

- **Une seule adresse par module du kit.** `I18n`, `Theme`, `Layers` et la pile des fenêtres n'existent qu'une fois par page. Les charger par deux adresses (un `?v=` sur l'un des imports et pas sur l'autre) en ferait deux, chacun avec son état : le kit le dit dans la console (« chargé deux fois »). GitHub Pages met tout en cache 10 minutes et un `?v=` ne se propage pas aux imports qui suivent : l'app (ou GFS) versionne les adresses par une carte d'importation, la même pour toutes.
- **Politique de sécurité du contenu stricte, rien à ajouter.** Le kit ne pose aucun style en ligne (le CSSOM suffit, que `style-src 'self'` laisse passer), n'évalue rien, ne charge ni police ni script ni image d'un autre site. Les essais tournent sous `default-src 'none'; script-src 'self'; style-src 'self'`.
- **Aucune couleur ni aucun `z-index` en dur** dans une feuille d'app : un jeton. Un texte rouge prend `--danger-ink`, un bouton plein à texte blanc `--accent-solid` et `--on-accent`, un texte d'accent sur fond teinté `--accent-ink` (l'en-tête de `tokens.css` dit pourquoi, chiffres à l'appui).
- **Recolorer une zone** (la couleur qu'une personne choisit pour son formulaire) : poser `--accent`, `--accent-solid`, `--accent-ink`, `--accent-soft` et `--on-accent` sur l'élément de la zone, avec le CSSOM (`el.style.setProperty`), **jamais sur `<html>`**. Sur `<html>`, les écrans de l'app et les fenêtres du kit prendraient aussi cette couleur (mesuré sur Form+ : le bouton principal du concepteur et celui d'une fenêtre du kit passent au rouge d'un formulaire rouge). Un fond plein prend `--accent-solid` sous `--on-accent`.
- **Le thème est un confort par navigateur** : refusé, le stockage ne casse rien, `Theme.set` et `I18n.store` rendent `false` et le choix vaut pour la page seulement.
- **Les noms `pp-modal…` et `--pp-scrim`** viennent de Publipostage+, d'où le kit est extrait, et sont ceux de la charte : une app les garde tels quels.
- **Un niveau de fenêtre en plus** (une fenêtre qui s'ouvre par-dessus une autre) se règle dans la feuille de l'app, avec un `z-index` pris entre `--z-window` et `--z-dialog` ; une couche flottante appelle `Layers.raise` à l'ouverture.
- Les clés de stockage sont celles de l'app (`monapp_theme`, `monapp_lang`) : le kit n'en impose aucune.

## Pas encore dans le kit

Prévu au plan de GFS (cahier, 4.5), pas encore dans le kit, parce que le premier client n'en a pas besoin : `ModalBase.adopt` (fenêtres écrites dans le HTML de la page, que Publipostage+ emploie), la liste avec recherche, les icônes, l'accès à Grist, les actions « choisir » et « insérer » du courtier, le consentement à la création des tables, le rappel « Enregistrer » des réglages de la vue, le registre des extensions et le dessin du grisé, la garde « préserver l'inconnu », le gabarit de CSP et l'outil de la carte d'importation.

## Contrôles

```sh
npm test                    # les essais sous Node : traduction, jetons et contrastes, lien avec GFS, sélecteur de couleur, ambiance, calendrier, moteur de partage, outil des bibliothèques, hygiène du code, marque blanche
npm run test:fuseaux        # les essais du calendrier sous trois fuseaux (Paris, Los Angeles, Auckland) : un changement d'heure ne décale jamais un jour
npm run test:navigateur     # Chromium (Playwright), 700 × 400, souris et clavier, clair et sombre, français et anglais
KIT_ONLY=couleur npm run test:navigateur   # seulement les essais dont le nom contient « couleur » (ou « calendrier »)
```

Les essais du navigateur ouvrent `navigateur/page.html`, pour le sélecteur de couleur `navigateur/couleur.html`, pour le calendrier `navigateur/calendrier.html`, pour la mise à jour des noms `navigateur/noms.html` et pour le lien avec GFS `navigateur/gfs-hote.html` (le cadre de l'app isolé comme chez GFS), sous la politique de sécurité d'une app hébergée et rangent leurs captures dans `navigateur/captures/` (ou `KIT_CAPTURES`). Playwright est celui du dossier du dépôt (`npm i -D playwright`) ou, à défaut, celui du conteneur du cloud.

Le kit tient les seuils de code de l'outil d'audit des widgets (`gwaudit`) : 600 lignes de code par fichier au plus, moins de 81 lignes par fonction, complexité 15 au plus. L'outil juge la surface qu'exécute `navigateur/page.html` ; pour le reste de `js/` (le calendrier et le module graphique, par exemple), la mesure par fonction de l'outil (`src/moteur/fonctions.js`) est passée sur tout `js/` : 496 fonctions, aucune au-dessus des seuils.

## Licence

GPL 3.0 : GNU General Public License version 3, le texte officiel est dans [LICENSE](LICENSE), le même que dans GFS et dans chaque app. Le code d'un tiers garde sa licence.
