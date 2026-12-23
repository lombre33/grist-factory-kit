# Changements

Une version = une étiquette Git (`v0.1.0`). Une app avance sa référence au kit quand elle le décide ; chaque ligne ci-dessous dit ce qui change pour elle.

## 0.55.0 : la liste des tables d'une fenêtre, le bouton d'une suppression qui n'est plus bleu, et la liste unique des adresses de la suite (demandes du porteur de GFS et de Form+, 23/12/2026)

- **`Dialogs.confirm({ tables: [{ name, role }] })`** : la lecture « pâté » d'une fenêtre qui propose de créer des tables (Board+ : huit noms à la suite dans un message) devient une liste à puces, une ligne par table : le nom en demi-gras, puis « : » et son rôle en gris (six à dix mots) ; sans `role`, le nom seul. Le `message` reste UNE phrase (pourquoi, et « Vos tables ne changent pas. »). La liste défile à partir de six tables (le titre et les boutons restent en place) et prend le clavier. `Components.tablesList(tables)` donne la même liste ailleurs ; `css/composants.css` doit être chargée (sinon une liste à puces ordinaire). Nouveau : `js/tables-liste.js`, `.gf-tables*` dans `css/composants.css`. À la suite d'une demande de GFS ; la forme est celle d'« Appliquer les onze changements d'interface » (changement 9).
- **`Dialogs.confirm({ danger: true })` : le bouton de confirmation n'est plus en bleu plein** (question de Form+ du 23/12, et la charte : une action qui détruit n'est jamais en bleu plein). Il prend la forme de `.gf-btn-danger` (texte `--danger-ink`, liseré `--danger`, fond de la fenêtre), écrite aussi dans `css/windows.css` pour qu'une app qui n'a que cette feuille l'ait ; le focus reste sur « Annuler ». Le bleu revient à la demande suivante. Mesuré en clair et en sombre, en français et en anglais, 700 × 400 (contraste 5,47:1 en clair, 6,45:1 en sombre) ; l'essai échoue sur l'ancien code.
- **`Adresses`** (nouveau, `js/adresses.js`) : la liste unique des adresses que la suite peut avoir à joindre, pour le service informatique d'un client qui filtre les sorties du réseau : Grist (le script d'API des widgets, l'instance de la Suite numérique), le CDN des bibliothèques, le fond de carte, les vidéos, les agendas d'ailleurs ; chaque ligne dit son besoin (`requis`, `option`) et les apps qui la nomment. `Adresses.couvre(hote)` dit si un hôte y est (un joker `*.exemple.fr` prend les sous-domaines, jamais le domaine seul). Le kit n'a aucun texte : GFS écrit les phrases de sa fenêtre « Adresses à autoriser » d'après l'`id`. Une app n'a rien à changer ; à chaque adresse nouvelle dans sa politique de sécurité, une ligne ici, dans la même version du kit.
- **Version et essais** : `KIT_VERSION` dit `0.55.0` ; essais `test/adresses.test.mjs` et `test/tables-liste.test.mjs` ; navigateur : 142 vérifications sur les fenêtres (la suppression, la confirmation d'après) et celles de « composants communs » (la liste de tables : trois et huit tables, défilement, clavier, 700 × 400).

## 0.54.0 : le moteur de partage 5.11.1, repris de Sync+ (la copie du kit était à la 5.8.0 ; règle du porteur de GFS, 23/12/2026 : « garder le kit propre et à jour pour chaque app qui l'utilise »)

Sync+ a livré les moteurs **5.9.0**, **5.10.0**, **5.11.0** et **5.11.1** le 22/12 (syncPlus 0.31.9 à 0.33.1, commit `c6f24ca`) : la copie du kit passe de **5.8.0** à **5.11.1**, par `outils/reprendre-synchro.mjs`. Rien ne change pour une app qui n'importe pas `js/synchro/`. Le port garde ses vingt noms ; `CODE_FORMAT` (2) ne change pas. **Le texte des formules de `Synchro` a changé (5.11.0)** : `test/synchro-golden/formulas.json` est repris avec le dossier, et **tous les documents d'un Échange doivent avoir la même version**.

- **5.9.0** : deux postes qui écrivent la même note (note SOURCE, note d'un journal) ne se l'effacent plus : une marque (clé `ecrit`, huit marques de huit caractères hexadécimaux au plus, ni secret ni donnée) et une relecture 1,5 s puis 10 s après (`note-keeper.js`). Une seule chose écrite de plus dans les documents : cette clé. **5.10.0** : une table d'état des réceptions **sur demande** (`status-table.js`, jamais créée d'office) que Grist calcule lui-même ; une page cachée reprend en secours une ligne reçue qui attend (`dueHidden`).
- **5.11.0** : une colonne renommée ou supprimée dans la SOURCE n'envoie plus une colonne vide ni, pour un filtre « n'est pas l'une de », **toutes les lignes retenues** : la table attend (`absentes`, suivi `gel:<colonnes>`), la page du propriétaire remet l'export d'accord (`repairRenames`, `repairFrozen`), la CIBLE range la colonne renommée au même endroit (`followSourceRenames`). Rattachement par plusieurs colonnes (trois au plus), durée de conservation du journal (`oubli`, éteinte par défaut). **5.11.1** : `target/loop.js` coupé en `due.js`, `unpack.js`, `columns.js` et `pass-state.js` (consigne 009 de GFS, faite par Sync+) ; rien ne change dans ce que le moteur fait.
- **Pour l'hôte (GFS)** : passer le gestionnaire des tables gelées, `startAutoCatchUp(onDone, { frozen: repairFrozen })` (`source/renames.js`), sinon une table gelée attend qu'un écran appelle `repairRenames()` ; relire l'état après `repairRenames`. GFS le fait (`js/sharing/sync-service.js`).

### Dans le kit

- **`outils/reprendre-synchro.mjs`** : l'essai des 200 caractères par ligne de Sync+ (`synchro-lines.test.mjs`) lit maintenant `js/synchro/` et non tout `js/`, sans `textes.js` (écrit par l'outil, des phrases).
- **La dette datée de `test/hygiene.test.mjs` est vide** : `js/synchro/target/loop.js` fait 487 lignes de code (803 à la 5.8.0), la dette n'a plus de raison d'être.
- **Version et essais** : `KIT_VERSION` dit `0.54.0` (`test/violations.test.mjs` le garde) ; 66 fichiers `test/synchro-*.test.mjs` (59 avant) ; suite du kit 1109 essais verts.

## 0.53.0 : `GfsLink.demander` et `GfsLink.onDemande` : demander à une autre app d'écrire chez elle (demande de Board+, décision du porteur de GFS, 23/12/2026)

Board+ veut créer des événements dans Calendar+ : le courtier de GFS refuse à une app la table d'une autre (chaque app n'écrit que chez elle), et le porteur de GFS a dit oui à « Calendar+ crée l'événement ». Le contrat est écrit dans les contrats de GFS, 5.4 point 30, sur le modèle de `fabriquer` ; GFS le code (courtier, déclarations, file, délais).

- **`GfsLink.demander({ app, action, valeurs })`** : l'app qui demande. Aujourd'hui une seule action, `evenement.creer`, avec `valeurs: { evenements: [{ titre, debut, fin?, agenda?, lieu?, note? }] }` (1 à 200 événements ; dates `AAAA-MM-JJ` ou `AAAA-MM-JJTHH:MM`, de la même forme pour `debut` et `fin` ; `fin` d'une journée entière = dernier jour compris). Le kit vérifie la forme avant de partir. Rend `{ crees: [{ index, id, agenda? }], refuses: [{ index, code, raison }] }`.
- **`GfsLink.onDemande(fn)`** : l'app qui reçoit. `fn({ de: { app }, action, valeurs })` écrit chez elle avec son propre manifeste et rend `{ crees, refuses }` ; une demande arrivée avant l'abonnement attend ; une forme hors contrat est rejetée par `GFS_REFUSE`.
- **Rien ne se déclare sans l'app** : une app déclare `actions.demander: [{ app, actions }]` (celle qui demande) ou `actions.accepte: [{ action }]` (celle qui reçoit) dans son `gfs.json` ; GFS n'en écrit aucune à sa place.
- **`js/demande-message.js`** (la vérification des quatre sens de l'appel, sans autre import que `once`) et **`js/demande-link.js`** (`createDemande`, sorti de `gfs-link.js` pour rester sous les 600 lignes de code).

### Version et essais

- **`KIT_VERSION`** dit `0.53.0`. `test/gfs-link.test.mjs` : six essais de plus (la forme refusée avant de partir, la réponse lue, l'abonné appelé, la demande arrivée avant l'abonné, la forme mal formée rejetée, hors GFS).

## 0.52.0 : les composants communs (bouton, grisé, écran vide, onglets, titre de section) et les boutons grisés des fenêtres (demande de Grist-BI, décision du porteur de GFS, 23/12/2026)

Grist-BI a mesuré son interface (audit du 22/12) : 26 sortes de boutons, 134 écrans sur 159 avec au moins deux bleus pleins, cinq rendus du grisé (contraste de 1,51:1 pour des flèches), sept tailles de titre. Elle a demandé un composant commun plutôt que d'en recoder un. Le porteur de GFS : « oui, tu peux mettre le kit à jour pour que les apps prennent les bonnes pratiques dès le départ et se mettent ensuite à jour ». GFS et toutes les apps prennent donc les mêmes.

### Les composants (`css/composants.css`, `js/composants.js`, `js/grey.js`)

- **Bouton** : `.gf-btn`, trois tailles (24 px dans une ligne ou une tuile, 26 px dans une barre, 30 px dans une fenêtre), une graisse (600), un rayon (`--radius-btn` de l'ambiance de GFS, 7 px quand l'app tourne seule). `.gf-btn-primary` est le bleu plein : **un seul par écran, à l'action** ; « Annuler » et « Fermer » restent neutres, à droite ; `.gf-btn-danger` (jamais en bleu plein) et `.gf-btn-quiet`. `Components.button({ label, icon, size, variant, reason, onClick })`.
- **Grisé** : `.gf-greyed`, un seul rendu : bord en pointillé, texte discret, aucune transparence (5,4:1 en clair, 6,3:1 en sombre ; la version d'avant faisait 1,5:1 à 2:1). Jamais caché : la raison en infobulle et au clic. `Components.grey(élément, raison, { explain, title })` ; `aria-disabled`, jamais `disabled` (le focus et l'infobulle restent). Le clic est arrêté avant le code de l'app et explique (par défaut une fenêtre d'information).
- **Écran vide** : `.gf-empty` et `Components.emptyState({ icon, title, text, action })` : une icône, un titre, une phrase, un bouton.
- **Onglets** : `.gf-tabs` et `Components.tabs({ label, tabs, active, onChoose })` : une seule forme (le soulignement d'accent), les flèches, Début et Fin, un onglet grisé explique au lieu de s'ouvrir.
- **Titre de section** : `.gf-section-title` et `Components.sectionTitle(texte, { level })` : 13 px, demi-gras, casse normale.

### Les fenêtres du kit

- **`Dialogs.choose`** : un choix peut porter `reason` ; **`Dialogs.prompt` et `Dialogs.confirm`** : `confirmReason`. Le bouton garde son libellé, il est grisé (pointillé, `aria-disabled`, raison en infobulle) ; un clic ne ferme rien, il écrit la raison sous le message. Quand le choix principal est grisé, le focus arrive sur « Annuler ». `css/windows.css` porte le même rendu : une app qui n'a que cette feuille l'a aussi. Rien ne change pour une app qui n'emploie pas ces options.

### Version et essais

- **`KIT_VERSION`** dit `0.52.0`. Sous Node : `test/composants.test.mjs` (que des jetons, trois tailles, une graisse, le grisé sans transparence, les contrastes en clair et en sombre, ce que fait `Grey` au clic). Dans le navigateur (700 × 400, vraie souris et vrai clavier, clair et sombre, français et anglais) : `navigateur/scenarios-composants.mjs`, 154 vérifications.

## 0.51.0 : trois correctifs de Calendar+ (`origins`, le nom dans `identity`, le Gantt) et le moteur de partage 5.8.0, repris de Sync+ (décision du porteur de GFS, 22/12/2026)

Le porteur de GFS, sur sa carte « Par quoi commencer côté GFS pour rattraper les apps ? » : « Tout, d'affilée ». Ce que Calendar+ avait écrit pour le kit (`docs/demandes-gfs/0009` à `0011` de son dépôt, posés avec `git am --3way` sur la 0.50.0) et ce que Sync+ a livré depuis la 5.1.0 entrent ensemble. Tout est additif pour une app qui ne s'en sert pas.

### Les correctifs de Calendar+

- **`GfsLink.origins()`** (0009) : l'appel `origines` (contrats de GFS 5.4, point 18), que le courtier de GFS sert déjà (`js/broker/file-origins.js`). Rend `{ partage, fichiers: [{ id, type, origine, espace?, droit }] }` nettoyés, ou `{ partage: false, fichiers: null, raison }` quand GFS ne peut pas le dire ; un GFS d'avant rejette `GFS_INCONNU`, l'app seule `Error('GFS absent')`. La lecture de la réponse est dans `js/origins-message.js` (neuf), comme celle des autres appels.
- **`GfsLink.identity()` garde le nom** (0010) : `{ email, nom? }`, le nom que GFS donne dans `identite` (sans chevrons, 120 signes au plus) ; sans lui, rien ne change. **GFS ne donne pas encore le nom** (le courtier envoie `{ email }`) : c'est une décision à part pour le porteur de GFS, Calendar+ écrit « Nom <adresse> » seulement quand il l'a. La lecture est dans `js/context-message.js` (neuf, avec `normalizeBar`).
- **Le Gantt** (0011) : les poignées aux deux bouts d'une barre modifiable (souris, doigt, Maj + flèches, Maj + Alt + flèches) et le titre en entier à côté d'une barre trop courte. Aucun rappel ni option de plus (`onDeplacer({ id, debut, fin })` porte aussi ces gestes).

Détail du onzième correctif de Calendar+ (`docs/demandes-gfs/0011-*.patch` de son dépôt). Le porteur, devant une barre d'un jour qui disait « A… » : « il faut trouver un moyen de pouvoir afficher en entier ou un peu plus les titres » et « toujours avoir des poignées pour agrandir l'événement à gauche et à droite ». Tout est additif pour l'API : aucun rappel ni option de plus (`onDeplacer({ id, debut, fin })` porte aussi ces gestes).

- **Poignées** (`vue/gantt-bords.js`, neuf) : une barre modifiable porte une poignée à chaque bout (un trait, visible sans survol ; curseur `ew-resize`) ; on la tire à la souris ou au doigt, la barre suit le jour sous le curseur pendant le geste, le début ou la fin passe à l'hôte au lâcher par `onDeplacer` (refusé, la barre revient). Pas de poignée du côté où l'événement continue hors du mois, ni en lecture seule. Un bord ne dépasse pas l'autre (un événement dure un jour au moins), les heures sont gardées. Un simple clic sur une poignée ouvre la fiche, comme sur la barre ; le glisser de la barre (la déplacer) ne démarre pas quand on tire une poignée.
- **Clavier** : Maj + → / ← allonge ou raccourcit la fin d'un jour, Maj + Alt + → / ← avance ou recule le début ; Alt + → / ← seul décale toujours la barre entière. Le clavier reste sur la barre.
- **Titre en entier** (`vue/gantt-etiquette.js`, neuf) : un titre trop long pour sa barre se pose à côté d'elle, en entier, à droite (à gauche quand la droite est plus étroite : une barre au bout du mois), tant qu'il reste 48 px de place ; sinon il reste dans la barre, coupé. Mesuré après chaque dessin et quand la taille de la vue change ; un clic sur lui ouvre l'événement ; les lecteurs d'écran lisent la barre (son `aria-label` dit déjà le titre et les dates).
- **Noyau** : `redimensionner(evenement, bord, jour)` (`noyau/deplacement.js`) : pur, rend `{ id, debut, fin }` ou `null`. Vue : `ctx.redimensionner`.
- **Feuille** : `.cal-gantt-poignee*`, `.cal-gantt-etiquette`, `.cal-gantt-deborde`, `.cal-gantt-etq-gauche`, `.cal-gantt-etire` ; des jetons seulement, aucun z-index. L'infobulle d'une barre dit les nouveaux gestes (`cal.ganttDecaler`, français et anglais).
- **Essais** : sous Node, 9 de plus dans `test/calendrier-deplacement.test.mjs` (`redimensionner` : bords, plancher d'un jour, heures, fins de mois, non modifiable) ; dans le navigateur, 11 de plus dans `navigateur/scenarios-calendrier-gantt.mjs` (titre à droite et à gauche, largeur qui change, 700 × 400 en français et en anglais, poignées visibles, tirer à droite et à gauche à la vraie souris, plancher et heures, clic sans mouvement, refus de l'hôte, Maj + flèches, lecture seule). L'essai du glisser saisit la barre hors de ses poignées.

### Le moteur de partage 5.8.0

Sync+ a livré le moteur **5.8.0** (syncPlus 0.31.8, commit `fbfa9de`, 22/12) : la copie du kit passe de **5.1.0** à **5.8.0**, par `outils/reprendre-synchro.mjs`. Le port garde ses vingt noms ; `CODE_FORMAT` (2) ne change pas. **Le texte des formules de `Synchro` a changé** (5.4.0 le lot, 5.6.0 la ligne `echange`) : `test/synchro-golden/formulas.json` est repris avec le dossier, **tous les documents d'un Échange doivent avoir la même version**.

- **5.2.0** : une table de résumé de Grist s'envoie comme une table ordinaire (`schemaFrom` rend `sourceTableIds`) ; pas d'Échange avec un résumé. **5.3.0** : une erreur dans le dessin de l'hôte ne tue plus la boucle de recopie (`state.failure`, `retryDelay` : 10 s, 20 s, 40 s… au plus 2 minutes, au lieu de toutes les 10 s) ; un journal à la note effacée est dit (`unreadableJournals`). **5.4.0** : un webhook coupé puis rallumé est vu (`tally.<table>.late`). **5.5.0** : le rattachement ne double plus ce qui se lit pareil (`matchKey`, `candidatePool`) ; `tableResult.matching`, `mergeDuplicates`.
- **5.6.0** : trois pertes de saisie en Échange rejouées dans un vrai Grist (`keepTimes`, relais entre exports, `unchangedGuard`). **5.7.0** : un poste dont l'horloge retarde ne détruit plus les envois reçus (`state.results.get(journal).clock` vaut `{ late, held, at }` : **à montrer par l'hôte**) ; les verrous portent le début de l'identifiant du document (`nom:<12 signes>`) : **recharger les onglets ouverts après la reprise** ; plus de `/sql` pendant dix minutes après un 403. **5.8.0** : plusieurs postes sur la même CIBLE (`pickRows` facultatif au port, un seul poste déplie et recopie, l'écran d'une page qui ne travaille pas suit à l'accalmie).
- **Pour GFS (l'hôte, `js/sharing/`)** : à vérifier dans son labo avec un vrai Grist ; rien n'est retiré du port.
- **L'outil `reprendre-synchro.mjs`** écrit désormais en clair par leur numéro (`\u202e`) les caractères invisibles que le moteur de Sync+ porte (le kit les refuse en clair, `test/caracteres-caches.test.mjs` ; le programme est le même) et laisse chez Sync+ un essai qui lit un de ses fichiers par son chemin (`test/synchro-boot.test.mjs` aurait lu `index.html` de Sync+).
- **Dette datée** (`test/hygiene.test.mjs`) : `js/synchro/target/loop.js` fait 803 lignes de code à son arrivée, au-dessus des 600 du seuil ; la liste ne peut que baisser, le couper est l'affaire de Sync+ (consigne 009 de GFS).
- **Essais** : 59 fichiers `test/synchro-*.test.mjs` repris ; les 1 018 essais du kit sont verts.

### Version

- **`KIT_VERSION`** (`js/violations-message.js`) dit `0.51.0` (`test/violations.test.mjs` le garde) ; `js/gfs-link.js` repasse sous les 600 lignes (588) par `js/origins-message.js` et `js/context-message.js`.

## 0.50.0 : le module graphique de Grist-BI est rangé au kit (demande de Grist-BI, consigne 040 ; décision du porteur de GFS, 09/12/2026 : Plotly s'en va)

Grist-BI a écrit le module dans son dépôt (`js/graphique/`, `css/graphique.css`) et demandé qu'on le range ici, comme le calendrier : Publipostage+ le prend à la place de Plotly. Rien ne change pour une app qui ne l'importe pas.

- **`js/graphique/`** (48 fichiers) : `creerGraphique({ echarts, langue, theme })` (`monter`, `image`, `modeleOffice`), la définition v2 (`lireDefinition`, `ecrireDefinition`), `lireRapport`, les palettes, neuf formes dessinées (barres, courbe ou aire, secteurs, nuage de points, barres + courbe, entonnoir, cascade, histogramme, radar) et le panneau `creerPanneau` (« Ajouter une visualisation »). ECharts est donné par l'hôte.
- **`css/graphique.css`** : la feuille du panneau, des jetons seulement.
- **Deux chemins changés** dans `js/graphique/lien-kit.js` (`'../dom.js'`, `'../i18n.js'`), rien d'autre : les fichiers sont ceux de Grist-BI à `40d4e15`.
- **Version dite à GFS** : `KIT_VERSION` (`js/violations-message.js`, le rapport de sécurité que l'app envoie) dit `0.50.0` ; la 0.49.0 disait encore `0.48.0` (`test/violations.test.mjs` le garde).
- **Essais** : `test/graphique-hygiene.test.mjs` (mêmes règles que le calendrier, plus : aucune bibliothèque chargée par le module) ; `test/graphique-panneau.test.mjs` et `test/graphique-dessin.test.mjs`, repris de Grist-BI (ses comparaisons avec son propre code y restent) ; `hygiene.test.mjs` refuse qu'un autre fichier de `js/` importe le module.

## 0.49.0 : les boutons « jamais d'impasse » qui manquaient, et les `valeurs` de `fabriquer` (décision du porteur de GFS, 10/12/2026)

Le porteur de GFS, sur sa carte « Ajouter au kit les boutons que trois apps demandent, au nom de « jamais d'impasse » ? » : « Tous, d'affilée ». Chaque phrase d'une app qui renvoie vers GFS (« la langue se choisit dans GFS », « ouvrez Calendar+ dans ce document », « déplacez le document depuis la liste », « rechargez la page », « créez la table des lieux ») a maintenant son bouton. Contrats de GFS 5.4, points 23 à 28 et 20.

- **`GfsLink.openSettings({ section })`** (`js/gfs-redirections.js`) : `section` vaut `langue` ou `theme` ; la fenêtre « Langue » ou « Thème » de GFS s'ouvre par-dessus l'app, qui reste en place et reçoit le choix par ses événements ; la promesse se règle (`true`) à la fermeture de la fenêtre.
- **`GfsLink.openApps()`** : la fenêtre « Apps et extensions », pour quand `install` est refusé ; se règle à sa fermeture.
- **`GfsLink.openApp(id)`** : l'app du catalogue s'ouvre dans ce document, l'app d'avant s'enregistre d'abord (`onClose`) ; la promesse ne se règle pas quand l'app est remplacée ; `false` si la personne a annulé ; `GFS_ANNULE` si elle n'a pas débloqué l'app (non installée) ; `GFS_INTROUVABLE`.
- **`GfsLink.showFile({ app, id, type })`** : l'explorateur s'ouvre sur le dossier du fichier, sa ligne choisie ; l'app reste en place derrière lui ; `GFS_INTROUVABLE` quand le fichier n'est plus dans la liste.
- **`GfsLink.reload()`** : GFS demande à l'app de se fermer (`onClose`, raison `rechargement`), puis refait son cadre ; `false` quand l'app répond non. L'app qui déclare `ouverture.rechargement` (manifeste) retrouve son document : l'ouverture `{ raison: 'rechargement' }`.
- **`GfsLink.createPlaces()`** : la fenêtre « Créer la table des lieux » de GFS par-dessus l'app ; `{ cree: true }` ou `{ cree: false, raison }` (`acces`, `existe`, `ecriture`, `annule`, `inconnue`) ; l'app doit déclarer `actions.lieux.reference`.
- **`fabriquer({ …, valeurs? })` et `onFabriquer`** (`js/fabrication-message.js`) : `valeurs`, un objet de textes (nom → valeur : 200 noms de 1 à 100 signes, 2 000 signes par valeur au plus), passé sans être lu à l'app qui fabrique ; une forme qui n'est pas du texte est refusée avant l'envoi (`GFS_REFUSE`).
- **Un GFS d'avant** rejette chaque appel par `GFS_INCONNU` : l'app garde son bouton grisé avec sa raison. Seule, hors de GFS, chaque fonction rejette `Error('GFS absent')`.
- **Essais** : dix dans `test/gfs-link.test.mjs` (87 verts) ; ce que GFS fait de chaque appel se mesure dans son labo (`run-redirections.mjs`, 66 vérifications par passe, quatre passes).

## 0.48.0 : « Réserver » une salle, et les répétitions reprises de Calendrier+ (décisions du porteur de GFS, 09/12/2026)

Le porteur de GFS, sur sa carte « Ajouter « Réserver » sur une salle libre, qui ouvre Calendar+ ? » : « Oui, avec la salle et le créneau » ; sur sa carte « Que faire des réservations qui se répètent ? » : « Calendar+ partage sa règle ». Deux gestes de ce kit.

- **L'ouverture `reservation`** (`js/person-message.js` `normalizeReservation`, `js/gfs-link.js`) : `opening()` et `onOpen` portent `reservation: { lieu: { nom, table, ligne }, debut, fin }` quand GFS ouvre l'app depuis « Réserver » ; `debut` et `fin` en secondes UTC, `lieu.table` et `lieu.ligne` pour poser une Référence (`null` sans eux). Une forme illisible n'ajoute pas la clé. L'app qui la lit déclare `ouverture.reservation` et `actions.lieux.reserver` : consigne de GFS à Calendrier+.
- **Les répétitions** (`js/calendrier/noyau/repetitions.js`, `fuseaux.js`) : `lireRegle`, `occurrences`, `regleDe`, `CHOIX_DE_REPETITION` sont repris de Calendrier+ (`app/feeds/feed-lines.js`, `app/repeat/repeat-model.js`) ; **nouveaux** : `deplierSerie` (dit `coupe` quand une limite arrête le dépliage, `depuis` pour sauter ce qui est avant la fenêtre), `intervallesDeSerie` (les passages d'une série sur une fenêtre, l'heure murale gardée dans le fuseau : 14 h reste 14 h après le changement d'heure ; `complet: false` quand il peut en manquer), `regleAvecFin`, `partiesDansFuseau` et `instantDeHeureMurale`. `lireRegle` lit aussi les valeurs en minuscules (`freq=daily`). Calendrier+ peut supprimer sa copie et importer ces modules (consigne de GFS) ; GFS s'en sert pour dire qu'une salle est occupée par une série, au lieu de « à vérifier ».
- **Essais** : `test/calendrier-repetitions.test.mjs` (12, aussi sous les trois fuseaux de `npm run test:fuseaux`), un dans `test/gfs-link.test.mjs`.

## 0.47.0 : créer l'annuaire depuis l'app, et la règle « jamais d'impasse » (décision du porteur de GFS, 04/12/2026)

Le porteur, devant une fenêtre de GFS qui disait « Aucun annuaire à lire dans ce document » sans aucun bouton : « Jamais d'impasse pour l'utilisateur. Toujours un bouton pour le rediriger entre les apps quand il y a besoin. »

- **`GfsLink.createDirectory()`** : enveloppe l'appel `creerAnnuaire` (contrats de GFS 5.4, point 19) ; ouvre « Nouvel annuaire » de GFS par-dessus l'app et rend `{ cree: true }` ou `{ cree: false, raison }` (`acces`, `existe`, `ecriture`, `annule`, `inconnue`) ; `GFS_INCONNU` chez un GFS d'avant, `GFS absent` hors de GFS. C'est le geste que la 009 de Calendrier+ lui demandait d'écrire comme correctif 0009 : **GFS l'a posé lui-même**, l'app n'écrit pas ce correctif.
- **`normalizeCreated`** (`js/person-message.js`) : la forme de la réponse, lue avec méfiance, comme `normalizeDirectories` ; la raison est fermée.
- **README** : la section « Jamais d'impasse » (le tableau des boutons : quel appel pour quel manque) ; la règle 17 du guide des apps de GFS et ses contrats 1.6 la disent en entier.
- **Essais** : un dans `test/gfs-link.test.mjs` ; ce que GFS fait de l'appel se mesure dans son labo (`run-creer-annuaire.mjs`, `run-choisir-sans-impasse.mjs`).

## 0.46.0 : les lieux du document, pour une colonne Référence (décision du porteur de GFS, 04/12/2026)

Le porteur de GFS veut un annuaire des lieux relié à Calendrier+ (carte « Tout, avec « libre / occupée » », 04/12) : une réunion se tient dans une salle de la table des lieux, pas dans un texte retapé. Contrats de GFS 5.4, point 21 ; même mécanique que `directories()` (0.38.0). Tout est additif.

- **`GfsLink.places()`** : rend les tables de lieux du document que l'app peut viser par une colonne Référence, `[{ nom, table, colonneNom, colonneUsage, colonneCapacite }]` (`table` : le nom de la table ; les trois colonnes sont celles que la table a, `Name`, `Use` et `Capacity` pour la table des lieux de GFS, `null` pour une colonne absente). L'app déclare `actions.lieux.reference` dans son manifeste (sinon `GFS_REFUSE` ; un GFS d'avant rejette `GFS_INCONNU` : l'app garde son lieu en texte) ; GFS laisse alors passer la colonne d'aide `$colonne.colonne` de la Référence sans la capacité `formules`. La même demande en même temps rend la même promesse.
- **`normalizePlaces`** (`js/person-message.js`) : la forme lue avec méfiance, comme `normalizeDirectories`.
- **Essais** : un dans `test/gfs-link.test.mjs` ; ce que GFS rend se mesure dans le labo de GFS (`run-lieux.mjs`).

## 0.45.0 : demander un fichier à une autre app, ou en fabriquer un pour elle (décision du porteur de GFS, 04/12/2026)

Calendrier+ veut ses exports en image (LinkedIn) et en PDF faits par Publipostage+, sans que la personne quitte l'agenda. Le porteur : « il faut que l'interopérabilité entre les apps, c'est le cœur de GFS » (carte « Tout, clic compris », 04/12). Contrats de GFS 5.4, point 20.

- **`GfsLink.fabriquer({ app, modele, format, table, lignes, periode?, nom? })`** : l'app demande à une autre un `png` ou un `pdf` d'après un modèle de son catalogue ; elle donne des NUMÉROS de ligne, jamais les données (l'autre app les lit elle-même, avec son manifeste). Rend `{ fichier (un File), nom, type, modele }` ; un refus rejette avec son `code` (`GFS_REFUSE`, `GFS_INTROUVABLE`, `GFS_ANNULE`, `GFS_INACTIF`, `GFS_ECHEC`, celui de l'app qui fabrique, `GFS_INCONNU` d'un GFS d'avant).
- **`GfsLink.onFabriquer(fn)`** : l'app qui fabrique répond à l'appel de GFS : `fn({ de, modele, format, table, lignes, periode, nom })` rend `{ fichier, nom?, modele? }` ou lève une erreur ; un appel arrivé avant l'inscription attend. Une erreur levée part désormais avec son `code` `GFS_…` quand elle en porte un (l'appel `fermer`, `ouvrir` et les autres en profitent).
- **`js/fabrication-message.js`** (neuf) : la forme de l'appel dans ses quatre sens, lue avec méfiance, comme `person-message.js`. **`js/deposit-message.js`** (neuf) : `normalizeDeposit` et `normalizeAttach`, sortis de `gfs-link.js` (rien ne change pour l'app) pour que le fichier reste sous 600 lignes.
- **Essais** : sept dans `test/gfs-link.test.mjs` ; ce que GFS fait du second cadre caché se mesure dans le labo de GFS (`run-fabriquer.mjs`).
- **Correction** : `KIT_VERSION` (`js/violations-message.js`), la version que le kit dit à GFS, était restée à 0.42.0 ; elle suit le `package.json` (l'essai « la version du kit dite à GFS est celle du package » échouait depuis 0.43.0).

## 0.44.0 : le nom de la suite à un seul endroit (décision du porteur de GFS, 04/12/2026)

Le porteur : « GFS sera peut-être renommé dans tous les cas : une variable présente à un seul endroit ; en marque blanche, rien quand on peut, sinon les apps par leur nom, par exemple « Explorateur+ » pour la vue de l'explorateur avec la gestion de l'app store ». Aucune phrase n'écrit plus « GFS » ni « Grist Factory Suite » : elle écrit `{nom.gfs}` ou `{nom.suite}`.

- **`js/noms.js`** (neuf) : `NOMS` (le seul endroit : `marque` « Grist Factory », `suite` « Grist Factory Suite », `gfs` « GFS », `site` « grist-factory.fr »), `NOMS_MARQUE_BLANCHE` (« Explorateur+ » / « Explorer+ » ; marque et site vides), `namesFor`, `fillNames` (élision : « d’Explorateur+ », « qu’Explorateur+ »), `Noms.fill(texte, lang)` et `Noms.of(lang)` pour une app qui a son propre moteur de traduction.
- **`I18n.t`** : met les noms **sur le modèle d'abord**, puis les variables (le nom d'un document qui s'écrirait `{nom.gfs}` n'est pas relu). `createI18n({ white })` donne la marque blanche à un essai ; sinon elle est lue une fois dans l'adresse (`marque=0`).
- **Pour une app** : remplacer dans ses phrases « GFS » par `{nom.gfs}` et « Grist Factory Suite » par `{nom.suite}` ; `{nom.marque}` et `{nom.site}` seulement sur une ligne que `Marque.on` retire. Ne change pas un identifiant (`GFS_*`, `gfs.json`, `gfs=`).
- **Essais** : `test/noms.test.mjs` (7).

## 0.43.0 : la marque blanche (décision du porteur de GFS, 04/12/2026)

Le porteur : « tout disparaît, sauf la licence, rien n'est mis à la place ». Le réglage est un paramètre de l'adresse du widget, `marque=0` ; GFS le recopie dans l'adresse du cadre de chaque app, une app seule le lit dans la sienne. Tout est additif : une app qui n'appelle rien ne change pas.

- **`whiteLabel(search)`** (`js/host.js`) : vrai quand l'adresse dit `marque=0` (aucune autre forme : ni `marque`, ni `marque=1`, ni `marque=blanche`).
- **`Marque`** (`js/marque.js`, neuf) : `Marque.start()` une fois au démarrage de l'app, avant d'afficher ; `Marque.on` ensuite. Quand la marque est retirée : `data-marque="blanche"` sur `<html>`, chaque élément qui porte `data-sans-marque` est retiré (logo, icône d'onglet, ligne de Crédits écrite dans la page), « · Grist Factory » part du titre de la page. Les textes écrits par script, le nom du thème « Grist Factory » et la signature des fichiers exportés sont à l'app, qui regarde `Marque.on` et ne met rien à la place ; la licence reste.
- **Essais** : `test/marque.test.mjs` (6) ; ce que Grist fait de l'adresse et ce que GFS donne au cadre d'une app se mesure dans le labo de GFS (`run-marque-adresse.mjs`, `run-marque-apps.mjs`).

## 0.42.0 : « toujours enregistré », le moteur de la règle 16 (décision du porteur, 03/12/2026)

Un texte tapé dans un « Nouveau » jamais enregistré a été perdu (Publipostage+ n'écrit son fichier qu'au premier « Enregistrer » nommé ; la page a été reconstruite). Le porteur : « on est cloud : dès que la personne fait une action, on enregistre, toujours, quitte à avoir des fichiers temporaires ; ça doit être dans le kit pour toutes les apps ». Tout est additif : une app qui ne charge pas `js/autosave.js` ne voit rien changer.

- **`Autosave`** (`js/autosave.js`, neuf) : `touch()` à chaque geste, `flush()` (vrai quand tout est écrit : la réponse de l'app à `GfsLink.onClose`), `onState(fn)`, `state` (`saved`, `dirty`, `saving`, `error`), `dirty`, `stop()`. Le premier geste sur un fichier qui n'existe pas encore écrit tout de suite ; ensuite un instant après le dernier geste (800 ms) et au plus tard 2,5 s après le premier non écrit ; jamais deux écritures à la fois ; une écriture refusée se réessaie (1 s, 3 s, 8 s) et l'état dit `error`.
- **`guardPage(autosave)`** : la page cachée ou quittée écrit tout de suite ce qui attend. **`provisionalName(noms, base)`** et **`UNTITLED`** : « Sans titre », « Sans titre (2) »… (accents, casse et espaces ignorés).
- **Essais** : `test/autosave.test.mjs` (15, horloge de test) ; la règle elle-même se mesure dans un vrai Grist par GFS (`labo/run-nouveau-reprise.mjs`).

## 0.41.0 : le mode « Événements » du Mois et de l'Année (demande de Calendar+, 03/12/2026)

Huitième correctif de Calendar+ (`docs/demandes-gfs/0008-*.patch` de son dépôt, à appliquer après le 0007), idée de son porteur le 03/12 (« la vue Événements aurait du sens aussi en mode mois et année, même principe qu'à la semaine »). Tout est additif : sans `modeMoisAnnee`, le Mois et l'Année restent des grilles.

- **Option** `modeMoisAnnee: 'evenements'` : le Mois en cases de cartes, une par jour qui a quelque chose (et aujourd'hui), l'en-tête ouvre le Jour, on y dépose une carte, « Ajouter » y crée ; l'Année en douze cases, une par mois, l'en-tête ouvre le Mois, chaque carte dit son jour. Les cartes et les en-têtes sont ceux de la Semaine. **`etat().vuesEnCartes`** dit les vues qui ont un mode « Événements », pour que l'hôte n'offre le choix que là.
- **Noyau** : `casesDuMois`, `casesDeLAnnee` (`noyau/cartes.js`). **Vue** : `vue/cartes-periode.js` ; `construireCarte`, `construireTete` et `accepterSurLaColonne` exportés de `vue/cartes.js`.
- **Essais** : deux sous Node dans `test/calendrier-vues.test.mjs` (sous les trois fuseaux) ; un dans le navigateur (`navigateur/scenarios-calendrier-vues.mjs`). Les essais qui comparaient `etat()` en entier lisent `vuesEnCartes` exprès.

## 0.40.0 : la vue « Personnalisée » du calendrier (demande de Calendar+, 03/12/2026)

Septième correctif de Calendar+ (`docs/demandes-gfs/0007-*.patch` de son dépôt, à appliquer sur la 0.39.0), demandé par son porteur le 03/12 (« une vue de plus, genre personnalisée », pour qui travaille le week-end) et accordé par GFS (consigne 006). Tout est additif : un hôte qui ne demande pas `vue: 'personnalisee'` ne voit rien changer ; le numéro de version est à choisir par GFS.

- **Options** : `vue: 'personnalisee'` et `joursVisibles` (les jours de la semaine montrés, 1 = lundi … 7 = dimanche ; tous sans elle ou avec une liste vide). La vue se dessine comme la Semaine (heures ou cartes), seulement sur ces jours, dans l'ordre de la semaine ; elle avance et recule d'une semaine ; son titre et sa période vont du premier au dernier jour montré. `weekEnds: false` ne la touche pas (il reste celui de la Semaine). **`etat().vues`** porte `personnalisee`, et `etat().vue` la dit. La barre du module garde ses trois vues.
- **Noyau** : `joursVisiblesValides` et l'option `jours` de `joursDeSemaine` (`noyau/dates.js`), passée par `lignesDeLaVue`, `periodeDe` et `titreDeLaPeriode` ; `VUES` à sept (`noyau/navigation.js`).
- **Essais** : sous Node, un essai de plus dans `test/calendrier-navigation.test.mjs` (sous les trois fuseaux) ; dans le navigateur, un de plus dans `navigateur/scenarios-calendrier-gestes.mjs`. Les essais qui lisaient `VUES` à six ont changé exprès.

## 0.39.0 : la vue Gantt du calendrier (demande de Calendar+, 02/12/2026)

Sixième correctif de Calendar+ (`docs/demandes-gfs/0006-*.patch` de son dépôt, à appliquer sur la 0.37.0), d'après une idée de son porteur du 02/12. Tout est additif : un hôte qui ne demande pas `vue: 'gantt'` ne voit rien changer ; le numéro de version est à choisir par GFS.

- **Options** : `vue: 'gantt'`. Les jours du mois en colonnes, une ligne par événement qui touche le mois (sa barre du début à la fin, coupée aux bords du mois), groupées par catégorie (« Sans catégorie » à la fin). Même période, même titre et même pas que le Mois. **`etat().vues`** porte `gantt` : un hôte qui lit `vues` le propose. La barre du module garde ses trois vues.
- **Gestes** : une barre s'ouvre au clic ou à Entrée (`onOuvrir` avec son ancre), se glisse sur un autre jour (écart et durée gardés, par `onDeplacer` ; refusée, elle revient), se décale d'un jour avec Alt + ← / → (le même chemin) ; en lecture seule, ni glisser ni flèches. Le clavier reste sur la barre après un redessin.
- **Accessibilité** : aucun rôle de tableau ; chaque barre est un bouton qui dit son titre et ses dates entières ; l'en-tête des jours est caché des lecteurs d'écran (les barres disent tout).
- **Noyau** : `joursDuGantt`, `lignesDuGantt` (`noyau/gantt.js`, neuf) ; `VUES` à six (`noyau/navigation.js`). Vue : `vue/gantt.js` (neuve).
- **Feuille** : `.cal-gantt*` ; les titres collés à gauche et l'en-tête collé en haut sans aucun z-index (l'en-tête vient après le corps dans la page) ; des jetons seulement ; 22 px par jour au moins, la vue défile dans les deux sens dans le panneau de 700 × 400.
- **Essais** : sous Node, `test/calendrier-gantt.test.mjs` (neuf, 5 essais, sous les trois fuseaux) ; dans le navigateur, `navigateur/scenarios-calendrier-gantt.mjs` (6 essais : dessin et groupes, ouvrir, glisser, Alt + flèches, refus, lecture seule, 700 × 400, anglais). Les essais qui lisaient `VUES` à cinq ont changé exprès.

## 0.35.0 : les vues Année et Liste, le mode « Événements » et l'en-tête des jours v4 du calendrier (demande de Calendar+, 01/12/2026)

Troisième correctif de Calendar+ pour la maquette v4.1 (`docs/demandes-gfs/0003-*.patch` de son dépôt, à appliquer sur la 0.34.0). Tout est additif pour l'API : un hôte qui ne demande ni `annee`, ni `liste`, ni `modeSemaine` garde ses trois vues ; le numéro de version est à choisir par GFS.

- **Lignes** : `categorie` et `lieu` (du texte, `''` sinon), écrits par les cartes et la Liste.
- **Options** : `vue: 'annee'` et `vue: 'liste'` ; `modeSemaine: 'evenements'` (Semaine et Jour en colonnes de cartes ; `'heures'` par défaut) ; `fuseau` (le texte court du coin de l'en-tête des jours). **`etat()` et `onEtat`** portent `vues`, les vues que le module sait dessiner : un hôte ne propose que celles-là. `naviguer` avance d'une année en Année, d'une semaine en Liste. La barre du module garde ses trois vues.
- **Pour tous les hôtes, Tuesday compris** (ce qui se voit sans rien demander) : l'en-tête des vues Semaine et Jour, le nom court du jour au-dessus de son numéro en grand (aujourd'hui en bleu, le week-end en gris ; en Semaine, un clic ouvre le jour) ; le coin ne dit plus le numéro de semaine que si le module dessine sa barre (sinon `fuseau`, ou rien) ; la bande des jours entiers s'appelle « Journée » ; la première heure de la grille est écrite, en haut, comme les autres (la grille gagne 8 px en haut pour elle).
- **Noyau** : `cartesDuJour`, `heureDeLaCarte`, `colonnesDeCartes` (`noyau/cartes.js`, neuf) ; `niveauDuJour`, `nombresParJour`, `moisDeLAnnee` (`noyau/annee.js`, neuf) ; `listeAPartirDe`, `motifDe`, `PAR_PAGE` (`noyau/liste.js`, neuf) ; `VUES`, `voisin` et `periodeDe` pour `annee` et `liste` (`noyau/navigation.js`) ; `nomLong`, `jourMoisCourt`, `moisAnneeCourt`, `nomDuMois`, `jourEtMois`, et `titreDeLaPeriode` pour l'année et la liste (`noyau/format.js`). Vues : `vue/entete.js`, `vue/cartes.js`, `vue/annee.js`, `vue/liste.js` (neuves).
- **Feuille** : `.cal` devient un conteneur (`container: cal / inline-size`) : les cartes passent en onglets sous 900 px de large. `.cal-tete*`, `.cal-carte*`, `.cal-cartes*`, `.cal-onglet*`, `.cal-an-*`, `.cal-agenda-*`, `.cal-affiche` (et ses six motifs), les pictogrammes du lieu et de « Ajouter » en masques ; des jetons seulement.
- **Essais** : sous Node, `test/calendrier-vues.test.mjs` (neuf, 10 essais : cartes, année, liste, sous les trois fuseaux), la navigation et le titre de l'année et de la liste, `categorie` et `lieu` ; dans le navigateur, `navigateur/scenarios-calendrier-vues.mjs` (12 essais : l'en-tête et son coin, les cartes et leur glisser, les onglets du cadre étroit, l'Année et ses dépôts, la Liste groupée et sa suite, la lecture seule), et les contrastes des trois nouvelles vues en clair et en sombre (`scenarios-calendrier-rendu.mjs`). Les essais qui lisaient l'ancien contrat ont changé exprès : `VUES` à cinq, l'objet événement avec `categorie` et `lieu`, la première heure écrite, la bande « Journée », `etat()` avec `vues`.

## 0.36.0 : la grille du calendrier sans faux tableau, les onglets des jours au clavier (demande de Calendar+, 01/12/2026)

Quatrième correctif de Calendar+ (`docs/demandes-gfs/0004-*.patch` de son dépôt, à appliquer après le 0003). Rien ne change dans l'API ; relevé par l'audit gwaudit de Calendar+ (axe-core).

- **Pour tous les hôtes, Tuesday compris** : le Mois, la Semaine et le Jour ne posent plus `role="row"` ni `role="columnheader"` hors d'un tableau (axe-core : `aria-required-parent`,
  `aria-required-children`, et `aria-allowed-role` sur les boutons des jours). La grille n'est pas un tableau de cellules (une barre couvre plusieurs jours) ; chaque jour et chaque
  événement reste un bouton qui dit sa date entière.
- **Les onglets des jours** (cadre étroit, mode « Événements ») suivent le motif des onglets de l'ARIA : seul l'onglet courant est sur le chemin de Tab ; ←, →, Début et Fin changent
  de jour, et le focus suit. La touche est prise (`preventDefault`) : un hôte qui écoute les flèches pour changer de période ignore un `keydown` déjà pris (`event.defaultPrevented`).
- **Noyau** : `ongletVoisin(jours, courant, touche)` (`noyau/cartes.js`).
- **Essais** : 1 sous Node ; 2 dans Chromium (aucun rôle de tableau hors d'un tableau dans les six vues ; les onglets au clavier). Ils échouent sur le 0003 seul.

## 0.37.0 : le titre des fenêtres au niveau 2 (demande de Calendar+, 01/12/2026)

Cinquième correctif de Calendar+ (`docs/demandes-gfs/0005-*.patch` de son dépôt, après le 0004). **Touche toutes les apps** : à GFS de juger.

- **`ModalBase`** : le titre d'une fenêtre est un `<h2>` (il était `<h3>`) ; même apparence (`.pp-modal-header h2`, 14,5 px en gras). Une app dont la page a son titre de niveau 1
  ne saute plus de niveau à l'ouverture d'une fenêtre (RGAA 9.1, axe-core `heading-order`, relevé par l'audit gwaudit de Calendar+). **Une app qui stylait ou cherchait
  `.pp-modal-header h3` (ou `h3` dans une fenêtre) passe à `h2`.**
- **Essais** : 1 vérification de plus dans Chromium (la fenêtre libre : un `h2` à 14,5 px en gras) ; les scénarios des saisies, de la couleur et des noms cherchent `h2`.

## 0.38.0 : une personne de l'annuaire en Référence, les annuaires du document (demande de Calendar+, avenant « Personne », réponse de GFS du 02/12/2026)

Aucun changement pour une app qui n'appelle ni `directories()` ni ne lit `table` et `ligne`. Contrats de GFS 5.4, point 17.

- **`GfsLink.directories()`** : les annuaires du document que l'app peut viser par une colonne Référence, `[{ nom, table, colonneNom }]` : le nom de la table, et la colonne qui porte le nom de la
  personne quand c'est une colonne simple (celle de la colonne d'aide `$colonne.colonne`), `null` sinon. L'app doit déclarer `actions.personnes.reference` (`GFS_REFUSE` sinon ; `GFS_INCONNU` chez un GFS d'avant :
  l'app garde alors son nom en texte). Ni les sous-annuaires (des copies : aucune table du document ne les porte), ni une table que la personne ou l'app ne lit pas.
- **`GfsLink.choosePerson()`** rend aussi `table` et `ligne` : où la personne s'écrit dans le document (le nom de la table et le numéro de sa ligne, un entier positif), ou `null` et `null` (app sans la
  déclaration, GFS d'avant, copie d'un sous-annuaire). Ils ne passent que ensemble. `normalizePerson` (l'ouverture « Insérer dans… ») ne change pas.
- **Sans effet pour les apps** : les normalisateurs des extensions et des bibliothèques de GFS (`normalizeExtensions`, `normalizeLibraries`, `normalizeNatives`) sortent de `js/gfs-link.js` dans
  `js/libraries-message.js` (même code, mêmes essais) pour laisser sa place au fichier, qui touchait les 600 lignes.
- **Essais** : 2 de plus dans `gfs-link` (la ligne et la table qui ne passent qu'ensemble ; l'appel `annuaires`, ses refus et sa forme).

## 0.34.0 : la grille des heures v4 et les réglages d'affichage du calendrier (demande de Calendar+, 01/12/2026)

Deuxième correctif de Calendar+ pour la maquette v4.1 (`docs/demandes-gfs/0002-*.patch` de son dépôt, à appliquer après le 0001). Les réglages sont des options : sans elles, la grille garde ses 24 heures, ses heures « 09:30 », ses sept jours et ses numéros de semaine.

- **Options** : `plageHoraire: { debut, fin }` (heures entières, la journée entière sinon ; un bloc tout entier hors de la plage est posé contre le bord, jamais caché), `weekEnds: false` (la Semaine du lundi au vendredi ; `etat()` et le titre suivent), `formatHeure: 'lisible'` (« 9 h 30 », « 9:30 AM »), `numerosSemaine: false`, `heureDansLeMois: false`.
- **Pour tous les hôtes, Tuesday compris** (ce qui se voit sans rien demander) : les lignes de demi-heure, plus claires ; la ligne de l'heure dans la colonne d'aujourd'hui ; l'heure de fin dans un bloc d'au moins trois quarts d'heure (sur sa propre ligne, coupée par « … » si le bloc est étroit) ; **étirer un bloc** par sa poignée ou par Maj + ↓ / Maj + ↑, qui passe par `onDeplacer` comme un déplacement (refusé, le bloc revient) ; l'événement qui a le clavier le garde quand le calendrier se redessine.
- **Noyau** : `estWeekEnd`, `minuteActuelle`, `joursDeSemaine(jour, premier, { weekEnds })` (`noyau/dates.js`) ; `plageValide`, `dansLaPlage`, `etirerHoraire` (`noyau/horaire.js`) ; `formatHeure` (`noyau/format.js`) ; `placerSemaine` et `jourSousLeCurseur` acceptent une ligne de cinq jours. Vue : `vue/etirer.js` (neuf).
- **Feuille** : `--cal-n` (le nombre de jours d'une ligne) et `--cal-heures-n` (les heures de la plage) remplacent les 7 et 24 écrits en dur ; `.cal-maintenant` (jeton `--danger`), `.cal-hors-plage`, `.cal-poignee`, `.cal-etire`, `.cal-heure-ligne`, `.cal-sans-semaines`.
- **Essais** : sous Node, les week-ends, l'horloge, la ligne de cinq jours, la période et le titre sans week-end, `formatHeure`, la plage, le bloc hors plage, étirer (trois fuseaux) ; dans le navigateur, `navigateur/scenarios-calendrier-grille.mjs` (14 essais, dont la souris qui étire, le refus, le clavier, la lecture seule, et le défaut de Tuesday). L'essai des blocs horaires lit maintenant « 09:30 – 10:30 » avant le titre.

## 0.33.0 : le calendrier laisse à l'hôte sa barre, sa fiche en bulle et sa bulle de création (demande de Calendar+, 01/12/2026)

Demande de Calendar+ (maquette v4.1 validée par son porteur le 01/12, lots B et C de son `docs/plan.md`, section 8) : l'hôte dessine **une barre unique** (la sienne, avec sa recherche, Annuler / Rétablir et ses menus), ouvre la fiche d'un événement **dans une bulle près de lui**, et crée dans **sa propre bulle**. Tout est additif : un hôte qui ne change rien (Tuesday) garde la barre, la saisie rapide et les rappels d'avant ; le numéro de version est à choisir par GFS.

- **`options.barre: false`** : le module ne dessine plus sa barre. **`etat()`** rend `{ vue, jourCourant, titre, debut, fin, sansDate, plateau }` ; **`naviguer(sens)`**, **`changerVue(vue)`**, **`basculerPlateau(ouvert?)`** (et `aller`, `aujourdhui`) rendent l'état d'après. Une vue inconnue, un sens nul ou un jour illisible ne changent rien.
- **`onEtat`** porte l'état complet (avant : `{ vue, jourCourant }` seulement ; les deux champs restent). Il est toujours appelé au seul changement de vue ou de jour.
- **`onOuvrir(id, { ancre })`** : l'élément cliqué (barre, bloc, puce), ou la case du jour depuis la liste « +n ». Un hôte qui ne lit que `id` ne voit rien changer.
- **`options.saisie: 'hote'`** et **`onCreer({ debut, fin, ancre })`** : à la place de la saisie rapide. Un jour : ce jour, sa case pour ancre ; une heure : le quart d'heure et une heure de durée, un bloc fantôme (`.cal-fantome`) pour ancre, gardé tant que la promesse rendue n'est pas tenue.
- **Noyau** : `periodeDe(vue, jour, premier)` (`noyau/navigation.js`), `titreDeLaPeriode(vue, jour, langue, premier)` (`noyau/format.js`, désormais la source du titre de la barre du module), `creneau(jour, minute, duree)` (`noyau/horaire.js`).
- **Feuille** : `.cal-en-creation` et `.cal-fantome`, des jetons seulement.
- **Essais** : `test/calendrier-navigation.test.mjs` et `test/calendrier-horaire.test.mjs` (la période, son titre en français et en anglais, le créneau à cheval sur minuit, sous les trois fuseaux) ; dans le navigateur, `navigateur/scenarios-calendrier-hote.mjs` (17 essais : la grille sans barre, la porte et ce qu'elle ignore, le plateau, l'état complet depuis la barre du module, l'ancre de chaque ouverture, la création par l'hôte au clic, au clavier, dans la grille horaire et la bande des jours entiers, la marque qui suit la promesse, la lecture seule, la saisie rapide gardée sans l'option). Trois essais des gestes lisaient `onEtat` à l'égalité stricte : ils lisent maintenant l'état complet.

## 0.32.0 : choisir une personne de l'annuaire, recevoir une personne, et savoir si l'on est propriétaire (01/12/2026)

Trois manques que les apps de GFS attendaient du kit (consignes de GFS : Publipostage+ 109 et 113, Grist-BI 030 et 031). Tout est additif : une app qui n'adopte rien ne change pas.

- **`GfsLink.choosePerson({ titre? })`** (contrats de GFS 5.4, point 16) : GFS ouvre « Choisir une personne dans l'annuaire », une fenêtre à lui par-dessus l'app, et rend `{ nom, email, titre, telephone, annuaire }` (des textes, vides quand l'annuaire ne les dit pas, **jamais un autre champ de la fiche**), ou `null` quand la personne annule ou n'a aucun annuaire à lire. `titre` : le texte de la fenêtre, déjà traduit (120 signes au plus, sur une ligne : GFS en vérifie les limites). L'app doit déclarer `actions.personnes.choisir` dans son manifeste, sinon `GFS_REFUSE` ; un second choix pendant le premier est refusé (« Un choix de personne est déjà en cours »), le même (deux clics) rend la même promesse. Sans GFS (app seule), la promesse est rejetée comme `choose` : l'app n'appelle la fonction que `hosted`, et un « @ » reste du texte ailleurs. Une réponse sans nom ni adresse vaut `null`.
- **L'ouverture `personne`** (5.2, point 3) : quand la personne clique « Insérer dans… » sur la fiche d'une personne de l'annuaire, `opening()` et l'argument de `onOpen` portent `{ fichier: null, type: '', dossier: '', raison: 'personne', personne: { nom, email, titre, telephone, annuaire } }` ; l'app pose la personne là où elle l'attend et le dit. Sans personne utilisable (ni nom ni adresse), la clé `personne` manque.
- **`GfsLink.context().role`** (5.2, point 8) : `{ proprietaire, responsableDe }`. `proprietaire` vaut `true` ou `false` quand GFS l'a prouvé, `null` sinon (GFS d'avant, preuve en cours, pas de réponse : l'app fait comme pour « non ») ; `responsableDe` : les clés d'espace dont la personne est responsable. Le kit gardait seulement les champs fixes du contexte, `role` n'y passait pas : la fenêtre de mise à jour des noms de Grist-BI ne s'ouvrait jamais dans GFS. Lu une fois, à l'arrivée du contexte (GFS attend la preuve 1,5 s au plus).
- **Essais** : `test/gfs-link.test.mjs` (la demande et la réponse de `choosePerson`, l'annulation, un seul choix à la fois, sans GFS ; le rôle et ses formes inconnues ; l'ouverture `personne`). **`KIT_VERSION`** suit.

## 0.31.0 : le secours d'un CDN, c'est la copie de GFS (25/11/2026)

Choix du porteur de GFS (25/11, « oui très bien, la copie figée en back-up ») : quand le CDN d'une bibliothèque échoue ou tarde, l'app charge **la copie de GFS**, jamais un deuxième CDN. Mesuré sous Firefox 160 (faits vérifiés 163 et 170 de GFS) : l'événement `error` d'une balise est le même pour un hôte mort, des octets refusés par l'empreinte et une adresse que la politique ne nomme pas ; un hôte muet ne lève rien.

- **`GfsLink.secours(id, version?)`** : lit le champ `secours` du contexte et de l'événement `extensions` (`{ id: { version, src, integrite, forme } }`, contrats de GFS 5.2, point 14), pour les extensions et pour les bibliothèques natives restées au CDN. `null` quand GFS n'en dit rien (un GFS d'avant, une bibliothèque déjà servie par la copie, une version que le catalogue n'a pas) ; `version` écarte une copie d'une autre version. Un secours qui change seul n'appelle pas `onExtensions` : l'app n'a rien de nouveau à charger.
- **`loadScript(lib, { secours, delai, doc })`** (`js/script-loader.js`, une trentaine de lignes) : charge par le CDN, puis par la copie sur erreur ou après `delai` (3 s). Sans `secours`, ni minuterie ni changement. Un `forme: 'module'` se charge en module ; `integrity` vaut `integrite`.
- **Rien à changer** pour une app qui ne l'adopte pas : le champ est additif, `bibliotheques` et `natives` sont identiques.
- **Essais** : `test/script-loader.test.mjs` (le CDN charge, échoue, ne répond pas ; sans secours ; le secours échoue aussi ; module ; sans empreinte), `test/gfs-link.test.mjs` (`secours`). **`KIT_VERSION`** suit.

## 0.30.0 : une copie figée peut être le seul mode d'une fonction : plus de carte de CDN, plus de script de choix (25/11/2026)

Choix du porteur de GFS (25/11) : l'éditeur de Publipostage+ ne se charge plus depuis esm.sh. Mesuré (faits vérifiés 167 et 168 de GFS) : esm.sh et le `+esm` de jsDelivr ne rendent pas les octets de npm, et le `+esm` charge jusqu'à sept copies de ProseMirror. La fonction n'a plus de CDN en attendant que GFS serve la copie figée par jsDelivr (une 0.31.0).

- **`gfs.copie.cdn: null`** (`outils/bibliotheques/copies.mjs`) : la copie est le seul mode. La page porte alors **une carte d'importation ordinaire**, celle de la copie, à la place du bloc des deux cartes en données et de son script de choix ; la politique cite l'empreinte de cette seule carte. `gfs.carte.origine` n'est plus exigée (il n'y a plus de carte de CDN : `plages`, `uniques` et `sousChemins` ne servent plus qu'à la construction de la copie, ou à rien).
- Sans `cdn` : rien ne change (les deux cartes, le script de choix, `copie=<fonction>`). Une valeur autre que `null` est refusée.
- `--verifier` dit l'ancien bloc des deux cartes resté dans la page (« relancer l'outil ») ; relancer l'outil réécrit le bloc en carte ordinaire et retire de `script-src` les empreintes du script et des deux cartes.
- **Essai** : `test/bibliotheques-copies.test.mjs` (la déclaration, la page réécrite depuis le bloc des deux cartes, la vérification, la politique). **`KIT_VERSION`** suit.

## 0.29.1 : la fenêtre de mise à jour des noms se tient seule (25/11/2026)

Mesuré dans le labo de GFS avec la **vraie Publipostage+** (qui habille ses fenêtres à sa façon : son cadre est un `.modal-content`, ses boutons ceux de `.var-modal-actions`, et elle ne charge pas `css/windows.css`) : la fenêtre de la 0.29.0 s'ouvrait, mais **sans fond ni bouton** (le texte flottait sur la page de l'app) et **sous la barre repliable** de l'app (`z-index: var(--z-dialog)` : ce jeton n'existe pas dans la page de l'app, la déclaration est annulée, le niveau vaut `auto`). Les essais du kit n'avaient rien vu : leur page charge `windows.css`.

- **`css/names-update.css`** : le cadre (`.nu-box` : fond, coins, ombre, police) et les boutons (`.nu-box .pp-modal-actions button` : mêmes valeurs que `windows.css`) sont posés par la feuille elle-même ; `#nu-modal { z-index: var(--z-dialog, 2100) }` a un repli. La mise en page (voile, titre, contenu, boutons) reste celle de la base commune `.pp-modal…`, que toutes les apps ont sous ces noms.
- **Essai** : `test/names-update-css.test.mjs` (jetons de la charte seulement, repli numérique de 2000 au moins, fond du cadre et du bouton principal). La mesure du rendu est celle du labo de GFS (`prototype/labo/run-noms-fenetre.mjs` : fond plein, jetons présents dans la page de l'app, niveau numérique au-dessus de tout ce que la page empile) : les deux vérifications échouent sur la 0.29.0 et passent sur la 0.29.1.
- Rien d'autre ne change : pas de fonction ajoutée ni retirée. **`KIT_VERSION`** suit.

## 0.29.0 : la fenêtre commune de mise à jour des noms (25/11/2026)

Demande du porteur de GFS (25/11) : toutes les apps passent à des noms de tables et de colonnes **anglais**, sans perdre un document, et la personne en est prévenue par **une fenêtre commune**, bloquante, qui ne s'ouvre que pour qui a les droits et dit que c'est l'affaire de quelques secondes. Module facultatif : une app qui n'en veut pas ne le charge pas ; rien ne change pour les autres (aucun fichier existant n'est modifié, hors `KIT_VERSION`). Mesures et cas : `audits/noms-anglais-2026-11-25/` du projet de GFS.

- **`js/names-update/`** : `NamesUpdate.run({ port, plan, appName })`. L'app donne son lot de renommage (`plan(schema)`) et un port (`readSchema`, `isOwner`, `readOnly`, `apply`, `rowCount`) ; le kit décide s'il y a quelque chose à faire, si cette personne peut le faire, montre la fenêtre, envoie **un seul lot** (atomique), relit les noms et compte les lignes avant et après. États rendus : `none`, `wait`, `blocked`, `done`, `already`, `skipped`.
- **Une table que Sync+ utilise n'est jamais renommée**, ni ses colonnes (une table qui porte la colonne `id_sync`) : le lien casserait en silence (table renommée : le lot ne voit plus rien ; colonne renommée : le lot envoie des cellules vides à la cible). La fenêtre le dit, `outcome.held` aussi, et le renommage reprendra quand le partage sera retiré.
- **Un nom d'arrivée déjà pris bloque la mise à jour** : Grist ne le refuse pas, il renomme en `Nom2` et répond 200 (mesuré). Le kit relit les noms juste avant d'envoyer, rejoue le lot sur le schéma, et ne prend jamais un nom suffixé pour une réussite.
- **Chaque panne a son texte** : lot refusé (rien n'a changé : Réessayer ou Continuer sans mettre à jour), réponse perdue (les noms relus disent si le lot est passé), pas de réponse en 60 s (« pas encore connu » : Vérifier), autre onglet passé avant (« C'est déjà fait »).
- **Qui la voit** : la preuve de propriété vient de l'app (dans GFS, `contexte.role.proprietaire` ; seule, `isOwner` du moteur de partage). Non prouvé, lecture seule ou schéma illisible : pas de fenêtre, l'app continue sur les noms d'avant (elle lit les deux jeux) et la mise à jour se fera à l'ouverture d'un propriétaire.
- **Interface** : la base des fenêtres du kit, 700 × 400 sans défiler pour l'essentiel, la liste des noms sous un titre qu'on ouvre au clavier, jetons seulement, 4,5:1 mesuré en clair et en sombre, français (vouvoiement) et anglais. Pas de « Annuler » ni d'Échap avant la fin ; après un refus, Échap vaut « Continuer sans mettre à jour ».
- **Essais** : `test/names-update-plan.test.mjs`, `names-update-run.test.mjs` (contre `test/names-update-fake.mjs`, qui se comporte comme le vrai Grist : lot atomique, nom pris = suffixe), `names-update-strings.test.mjs` ; dans le navigateur `navigateur/noms.html` et `scenarios-noms.mjs` (266 vérifications). **`KIT_VERSION`** suit le numéro de la version ; `navigateur/aide.mjs` sert aussi les fichiers `.mjs`.
- **Pour une app** : charger `css/names-update.css` ; appeler `NamesUpdate.run` au démarrage, avant de lire ses tables par leurs noms anglais ; déclarer la capacité `renommage` dans sa fiche (le courtier de GFS ne laisse renommer que les tables de l'app, par un lot de cette fenêtre) ; ne jamais renommer en silence.

## 0.28.0 : le moteur de partage 5.1.0, repris de Sync+ (24/11/2026)

Sync+ a livré le 19/11 le moteur **5.1.0** (syncPlus 0.30.8, commit `e1f06ad`) : la copie du kit passe de 5.0.5 à **5.1.0**. Le port (`PORT_SHAPE`), les noms de tables, `CODE_FORMAT` (2) et le texte des formules de `Synchro` ne changent pas ; un hôte n'a rien à changer pour continuer à marcher.

- **Un journal renommé n'est plus pris pour un journal supprimé.** Renommer la table `Journal_<export>` chez la CIBLE casse l'envoi (le webhook de la SOURCE vise l'ancien nom, « Table not found ») et les deux écrans disaient « supprimé ». `lostReceptions(schema, shares, onTable)` rend de plus `renamedTo` (le journal existe encore sous un autre nom, retrouvé par la table du formulaire de la réception) et `recognized` (son nom commence encore par le préfixe des journaux) ; `markReceptions` ne réécrit plus la marque d'un journal renommé ; `hookJournal(h)` lit dans l'adresse du webhook le journal visé ; `autoPauseKind` rend `'journal'` (et non plus `'link'`) pour « Table not found », donc la note SOURCE d'une pause d'office porte `why: 'journal'`.
- **Pour un hôte** : un hôte qui ne connaît que `'link'` et `'slow'` montre son texte général pour `why: 'journal'` ; un hôte qui montrait la carte « Réception supprimée » en montre une « Journal renommé » quand `renamedTo` n'est pas vide (sans bouton : retirer l'avis effacerait le lien). Le code d'hôte de GFS (`js/sharing/`) n'appelle aucune de ces fonctions.
- **Essais** : `test/synchro-moteur-lost.test.mjs` reprend les cas du renommage (repris de Sync+ par `outils/reprendre-synchro.mjs`). **`KIT_VERSION`** (`js/violations-message.js`) suit le numéro de la version.

## 0.27.0 : le lien se fie à GFS plus finement, et se lit mieux à l'audit (19/11/2026)

Demande du porteur de GFS (19/11) : l'outil d'audit `gw-audit` faisait perdre jusqu'à 9 points de note aux apps qui embarquent le kit (Automation+ 81 contre 90 sans lui) par deux constats « majeur » dans `js/gfs-link.js`. Étude et mesures : `audits/gw-audit-kit-2026-11-19/` du projet de GFS. Rien ne change pour une app : aucune fonction ajoutée ni retirée, le contrat 5 est le même.

- **L'origine de GFS est retenue.** Le premier message de l'app (la demande de `contexte`, qui ne porte aucune donnée) part à `'*'` : l'app ne sait pas encore d'où elle est cadrée, et le cadre d'une app dans GFS a une origine opaque. Dès que GFS a envoyé un message valide (son cadre, son contrat), l'app retient l'origine que le navigateur lui donne (`event.origin`, un `http(s)://hôte` sans chemin ; `null` ou rien : pas retenue) et tous les envois suivants la visent : si le cadre parent n'est plus à cette origine, le navigateur jette le message. Le sens GFS → app garde `'*'` (une origine opaque ne peut pas être visée). Mesuré dans Chromium, dans le cadre isolé du banc (`navigateur/scenarios-gfs.mjs` : tous les envois suivants arrivent).
- **Le garde de l'écoute se lit là où elle est posée** : `if (event.source === link.host.parent)` dans l'écoute elle-même, avant `receive`, qui vérifie encore l'enveloppe. Même comportement ; l'outil d'audit, qui ne lit que le texte de la fonction passée à `addEventListener`, voyait une écoute sans vérification.
- **`normalizeViolation`** (0.25.0) : coupée en trois (`targetOf`, `sourceOf`), complexité 16 → sous le seuil de 15 ; mêmes résultats.
- **`KIT_VERSION`** (`js/violations-message.js`) rejoint le numéro de la version : la 0.26.0 l'avait laissé à `0.25.0`, et l'essai qui le compare à `package.json` échouait.
- **README** : une rubrique « À quoi sert le kit » et ce que le kit garde dans `localStorage` (des choix d'affichage, sous des clés que l'app nomme) ; **`SECURITY.md`**.
- **Essais** : deux dans `test/gfs-link.test.mjs` (l'origine retenue, puis les cas où elle ne l'est pas : un autre cadre, un autre contrat, `null`, une adresse avec chemin, rien ; la première retenue reste) ; ils échouent sur 0.26.0. Le scénario Chromium du lien a un commentaire de plus sur ce qu'il prouve.
- **Note d'audit mesurée** (`gw-audit` à `015db5f`) : Automation+ 81 → 87, Grist-BI 57 → 60, GFS 70 → 73, le kit seul 93 → 96 ; une app n'en profite qu'en avançant sa référence du kit. Le README de l'app, lui, doit dire qu'elle garde des choix dans `localStorage` (un constat « majeur » devient « mineur ») : une phrase.
## 0.26.0 : le moteur de partage 5.0.5, repris de Sync+ (19/11/2026)

Sync+ a livré trois correctifs le 18/11 (commit `1473d4c`, moteur **5.0.5**, syncPlus 0.30.5 à 0.30.7) : la copie du kit passe de 5.0.2 à **5.0.5**. Le port (`PORT_SHAPE`), les noms de tables, `CODE_FORMAT` (2) et le texte des formules de `Synchro` (`formulas-golden`) ne changent pas : une app qui ne se sert pas du moteur n'a rien à faire, et le code d'hôte de GFS non plus.

- **5.0.3** : la boucle de recopie de la CIBLE (`logic/rhythm.js`, `target/loop.js`) lisait « Grist n'a pas répondu à la comparaison » comme « rien n'a changé » ; quand la comparaison (`GET /compare`) est bloquée en route (mandataire, pare-feu, 403 sans CORS), la recopie n'avait lieu que toutes les cinq minutes au lieu de dix secondes. Elle garde maintenant le rythme d'avant la comparaison. Le texte `error.gristUnreachable` dit ce que la personne peut faire (en français et en anglais, dans `textes.js`).
- **5.0.4** : les deux lectures SQL du moteur (`keyCountSql`, `journalStats`) n'ont plus de `case when`. Le pare-feu devant le Grist de la DINUM (Incapsula) refuse en 403, sans en-tête CORS, toute demande dont l'adresse ou le corps contient `case when`, `or 1=1` ou `drop table` ; ces lectures rendaient `null` et le moteur retombait sur la lecture des tables entières. Les mêmes nombres sortent (comparé sur un vrai Grist). **Un hôte qui écrit lui-même du SQL (`querySql`) s'en garde aussi** : GFS l'a fait pour sa lecture du poids (faits vérifiés 136).
- **5.0.5** : `planConsolidation` écrit les versions pas encore recopiées de la plus ancienne à la plus récente (`inArrivalOrder`, `compareVersion`), donc les lignes nouvelles arrivent dans la CIBLE dans l'ordre de la SOURCE, plus à l'envers. L'ordre des actions `BulkAddOrUpdateRecord` et des marques du journal change, rien d'autre.
- **Outil `reprendre-synchro.mjs`** : il adapte aussi l'essai du pare-feu (`test/synchro-sql-firewall.test.mjs` : la racine est celle du kit et il lit `js/synchro/`).
- **Essais** : 473 essais `test/synchro-*` verts (`synchro-rhythm`, `synchro-sql-firewall` et un essai de `synchro-consolidation` de plus).

## 0.25.0 : relayer à GFS les appels que la politique de sécurité de l'app bloque (18/11/2026)

Demande du porteur de GFS (18/11) : « une alerte si une librairie se met à faire un appel externe autre que les liens prévus et validés dans la CSP (compromission d'un serveur de commande, par exemple) », choisie sous la forme « alertes relayées par les apps » (cahier de GFS 3.2.2, règle S8 ; contrats de GFS 5.4, point 14). GFS ne voit un cadre d'app que de l'extérieur : une violation de politique ne se lève que dans le cadre qui la subit (mesuré, Firefox 160). Le relais est dans l'app, donc dans le kit.

- **`Violations.start()`** (`js/violations.js`) : une fois, au démarrage de l'app. Écoute `securitypolicyviolation` sur la page et dit à GFS, sans réponse attendue, `{ quoi: 'relais', kit }` au départ puis `{ quoi: 'bloque', directive, cible, source, disposition, fois }` pour chaque violation nouvelle. **`import './kit/js/violations-start.js'` en tête du module d'entrée** démarre le relais avant que les autres modules s'évaluent (une violation d'avant `start()` n'est pas vue).
- **`createViolations({ link })`** (`js/violations-pose.js`) : la même pose pour une app qui a son propre lien avec GFS (Publipostage+), qui doit savoir `hosted` et `tell(nom, args)`.
- **`normalizeViolation`** (`js/violations-message.js`) : **seul le nom d'hôte part**, jamais le chemin, les paramètres ni le fragment (c'est là que se trouve ce qu'un code piraté cherchait à envoyer) ; la directive est un nom connu ou « autre » ; « qui l'a demandé » est « app », un hôte de bibliothèque, « inconnue » ou « autre ».
- **Plafonds** : la même violation ne repart qu'à la 1re, 10e, 100e et 1000e fois (`fois` dit le compte) ; au plus 50 violations différentes et 200 messages par page.
- **`GfsLink.tell(nom, args)`** : un appel sans `id` (5.1, point 2) ; faux quand l'app est seule.
- **Ce que le relais n'est pas** : une protection. La protection est la politique de l'app, que le navigateur applique ; un code piraté peut aussi taire le relais, et un appel vers une adresse que la politique permet ne lève aucun événement. GFS le dit dans sa fenêtre « Dépendances ».
- **Essais** : `test/violations.test.mjs` (treize : l'hôte seul, les mots du navigateur, les directives, qui a demandé, les plafonds, l'app seule, `stop`, `GfsLink.tell`).

## 0.24.0 : l'ouverture garde `modele` (18/11/2026)

Demande du porteur de GFS (18/11) : « Nouveau > Depuis un modèle », une fenêtre qui réunit les modèles de départ de toutes les apps (choix « Une galerie commune », contrats 5.4, point 13). Quand la personne en choisit un, GFS ouvre l'app avec `{ fichier: null, type, dossier, raison: 'modele', modele: { id } }`.

- **`GfsLink.opening()` et l'argument de `GfsLink.onOpen`** gardent `modele: { id }` (l'identifiant comme texte, une copie par lecture) ; sans identifiant, ou si `modele` n'est pas un objet, la clé n'existe pas, comme `importation` et `lecture`. Rien d'autre ne change : une app qui ne lit pas `modele` n'est pas touchée.
- **Essais** : un essai de plus dans `test/gfs-link.test.mjs` (il échoue sur 0.23.0).

## 0.23.0 : le moteur de partage 5.0.2, repris de Sync+ (17/11/2026)

Sync+ a livré, depuis la 2.7.0, vingt versions dont trois majeures, 3.0.0, 4.0.0 et 5.0.0 (commit `df416b0`, moteur **5.0.2**) : la copie du kit passe de 2.7.0 à **5.0.2**. Le port (`PORT_SHAPE`), les noms de tables et le texte des formules de `Synchro` ne changent pas : un hôte qui prend le moteur en entier n'a rien à écrire pour que son partage continue. Trois choses sont à savoir.

- **3.0.0 et 4.0.0 (audit du 12/11)** : les notes du moteur quittent la description des colonnes (lisible par un lecteur du document, lien public compris) pour les options de la colonne ; le mémo d'un webhook devient un jeton opaque, la fiche du destinataire est dans la note de la SOURCE. **Tous les onglets d'un même document doivent avoir le moteur 3 puis 4** : un moteur 2.x ne lit pas les notes d'un document 3.x. `protectSync()` (`acl.js`) crée la table `Synchro` vide et pose ses règles avant la première ligne d'export ; `ruleRefusal()` dit le refus de Grist ; `readHooks()` remplace `listWebhooks` pour montrer qui reçoit. Un hôte qui crée un export sans `protectSync` garde la fenêtre d'avant (rien ne casse).
- **5.0.0** : `CODE_FORMAT` passe à 2 (exporté). Un moteur d'avant refuse une invitation ou une réponse d'un moteur 5 avec `codeNewer` (texte en français et en anglais dans `textes.js`) : **GFS et Sync+ doivent prendre la 5.0.0 ensemble**. Les codes de forme 1 déjà faits restent lus ; une liaison déjà branchée n'est pas touchée.
- **5.0.2** : la lecture d'une formule de colonne reçue refuse plus (noms commençant par un tiret bas, caractères hors ASCII, `REQUEST`, `grist`, `engine`…), et les noms, courriels et libellés que portent les codes sont nettoyés. Elle reste un garde-fou : la vraie isolation est celle de l'instance (`GRIST_SANDBOX_FLAVOR`).
- **Outil `reprendre-synchro.mjs`** : il reprend aussi `engine-wire.mjs` (aide d'essai de la 4.x, devenue `synchro-moteur-wire.mjs`) et le test du port de « syncPlus » (le nom du produit a changé dans ce titre). Sans cela, quatorze fichiers d'essai du kit ne chargeaient plus.
- **Essais** : 51 fichiers `test/synchro-*` repris (dont `adopt`, `clean`, `formulas`, `layout`, `memo`, `new-columns`, `note-store`, `protect`, `reinforce`, `structure`, `types`, `widget-page`) ; les 719 du kit sont verts (un essai sauté, comme avant). GFS les a rejoués dans un vrai Grist (Grist 1.7.19) : `run-sync-port` 40, `run-sync-partage` 21, `run-securite-synchro` 4, `run-partager-autre` 27, `run-partager-recevoir` 21.

## 0.22.0 : couper les correcteurs du navigateur quand GFS le dit (12/11/2026)

Demande du porteur de GFS (12/11) : un bouton de la barre de GFS pour couper LanguageTool dans l'app. LanguageTool juge chaque cadre d'après son adresse : son interrupteur « pour ce site » ne coupe rien dans une app hébergée par GFS. Le porteur a mesuré (Firefox 153) qu'il obéit à `data-lt-active="false"` posée sur la zone de texte elle-même, à chaud et sans recharger ; GFS dit « coupé » à l'app (`contexte.correcteurs`, événement `correcteurs`, contrats de GFS 5.2, point 13 ; faits vérifiés de GFS 104) et le kit pose la marque. Ajout facultatif : rien ne change pour une app qui ne l'appelle pas.

- **`Correcteurs.start()`** (`js/correcteurs.js`) : une fois, au démarrage de l'app. Marque chaque `textarea`, `input` de texte et `contenteditable` de la page (jamais un conteneur : la marque ne vaut que sur l'élément éditable lui-même), et chaque zone qui naît après (`MutationObserver`, qui n'existe que tant que « coupé » est vrai). Retire ses marques, et seulement elles, quand GFS dit « pas coupé ».
- **`createCorrecteurs({ link })`** (`js/correcteurs-pose.js`) et **`normalizeCorrecteurs`** (`js/correcteurs-message.js`) : la même pose pour une app qui a son propre lien avec GFS (Publipostage+), comme `createAmbiance` et `normalizeAmbiance`.
- **`GfsLink.correcteurs()` et `GfsLink.onCorrecteurs(fn)`** : le message lu, `{ coupes }` (`{ coupes: false }` seule ou avec un GFS qui ne dit rien) ; un abonné par vrai changement.
- **Essais** : `test/correcteurs.test.mjs` (douze : le message, ce qui est une zone de texte, la marque au départ, les zones qui naissent après, le retrait sans toucher à une marque de l'app, le contexte tardif, `refresh` et `stop`) et deux de plus dans `test/gfs-link.test.mjs` ; les 562 du kit sont verts. **Dans un vrai Chromium** (`navigateur/scenarios-gfs.mjs`, le cadre isolé comme chez GFS, sous la politique d'une app hébergée, le vrai lien et un vrai `MutationObserver`) : sept vérifications de plus (rien dit : rien posé ; un cadre voisin n'est pas lu ; coupé : l'éditeur, la zone de texte et le champ marqués, ni le conteneur ni le mot de passe ; une fenêtre qui s'ouvre après ; « pas coupé » retire tout ; recoupé), 35 vérifications au total pour le lien.

## 0.21.0 : le moteur de partage 2.7.0, repris de Sync+ (11/11/2026)

Sync+ a livré le moteur **2.7.0** (`fe318cc`, sommet de sa page `359e502`) : la copie du kit passe de 2.6.1 à **2.7.0**. Ajout facultatif, rien ne change sans lui : le port garde ses vingt noms dans le même ordre, le texte des formules de `Synchro` est le même (`test/synchro-formulas-golden.test.mjs`), aucune table ni colonne de plus pour une app qui ne l'utilise pas.

- **2.7.0** : `saveChosenExport({ …, style: true })` envoie, avec la description signée des colonnes, la mise en forme (en-têtes, couleurs, alignement, monnaie résolue, `fmt: true` par colonne, `doc` = langue et devise du document sur la première colonne) et les règles de mise en forme conditionnelle ; la CIBLE les applique aux colonnes que le moteur crée (`target/style.js`, `restyle(journal)` de `target/loop.js`). Cause : la langue du document (`_grist_DocInfo.documentSettings.locale`) décide des séparateurs des nombres et de la devise par défaut. Une règle est une formule Python et n'est **jamais copiée** : `logic/rules.js` la lit par une grammaire fermée (300 caractères, 60 nœuds, profondeur 12, dix règles par colonne) et la CIBLE écrit une formule neuve avec ses propres noms de colonnes. La langue du document n'est changée que par `alignDocFormat`, sur un geste d'un propriétaire. Pas en Échange. Nouveaux fichiers : `logic/docformat.js`, `logic/rules.js`, `target/style.js`. GFS ne passe pas `style` : rien ne change pour « Partager ».
- **Essais** : deux fichiers de plus (`test/synchro-moteur-format.test.mjs`, `test/synchro-rules.test.mjs`) et `synchro-fake.mjs` repris à jour ; les 306 des fichiers `test/synchro-*` et les 550 du kit sont verts.

## 0.20.2 : un paquet dont seuls les sous-chemins sont importés n'a plus à être dans `paquets` (11/11/2026)

Demande de Publipostage+ (sa page, « Suite, la liste unique des bibliothèques rejouée sur `fd06824` », point 4) : depuis `bd9f53e` sa politique de sécurité nomme 92 dossiers d'esm.sh au lieu de l'hôte entier, et `@tiptap/pm` n'est plus un paquet de sa carte (la racine du paquet répond 404, rien ne l'importe par son nom nu) mais treize sous-chemins que le bundle d'esm.sh de `@tiptap/core` demande par adresse absolue. L'outil refusait ces sous-chemins (« `@tiptap/pm` n'est pas dans paquets ») ou, si le paquet restait dans `paquets`, refaisait l'entrée nue.

- **`gfs.carte.sousChemins`** : le paquet nommé doit avoir sa **version exacte dans `dependencies`**, et n'a plus à être dans `paquets`. Sans lui dans `paquets`, la carte n'a pas son entrée nue, et ses sous-chemins sont écrits comme avant, ramenés à l'instance unique. Une version absente ou à plage est refusée : « la version de X doit être exacte dans dependencies ». Rien ne change pour une liste qui garde le paquet dans `paquets`.
- **Essais** : `test/bibliotheques-carte.test.mjs` (la liste sans `@tiptap/pm` dans `paquets` : pas d'entrée nue, sous-chemins ramenés ; le message de version) ; les 537 du kit sont verts.

## 0.20.1 : le moteur de partage 2.6.1, repris de Sync+ (11/11/2026)

Sync+ a livré le correctif **2.6.1** de l'audit qui précède sa Bêta (`7f0ce56`, sommet de sa page `5e4e38b`) : la copie du kit passe de 2.6.0 à **2.6.1**. Rien ne change pour une app : le port garde ses vingt noms dans le même ordre, le texte des formules de `Synchro` est le même (`test/synchro-formulas-golden.test.mjs`), aucune table ni colonne de plus.

- **2.6.1** : `addEvent` (`js/synchro/logic/notes.js`) ne lève plus d'erreur quand l'historique d'une note SOURCE retouchée à la main n'est pas une liste : il repart d'une liste vide, et une note bien formée se lit et s'écrit comme avant. Cinq variables locales renommées (`logic/journal.js`, `logic/lost.js`, `logic/notes.js`, `source/estimate.js`, `source/resend.js`).
- **Essais** : quatre fichiers d'essai repris à jour (`synchro-fake.mjs`, `synchro-moteur-links`, `synchro-moteur-lost`, `synchro-moteur-port`) ; les 293 des fichiers `test/synchro-*` et les 537 du kit sont verts.

## 0.20.0 : `--copies`, la copie figée d'une fonction rangée dans le dépôt de l'app (11/11/2026)

Suite du choix du porteur (11/11, « Dans le dépôt de Publipostage+ ») : l'outil des bibliothèques construit la copie de l'éditeur (TipTap, ProseMirror) dans le dépôt de l'app et tient la page qui choisit entre elle et le CDN. Rien ne change pour une app qui ne déclare pas `gfs.copie`.

- **`node kit/outils/bibliotheques.mjs --copies`** : construit les modules ES de la carte d'un seul tenant (une seule instance de ProseMirror) et minifiés dans `gfs.copie.dossier`, avec `LICENCES.txt` (la licence de chaque paquet lu) et `COPIE.json` (version de chaque paquet, empreinte sha384 de chaque fichier). Refaite à l'identique tant que les versions de la liste ne changent pas (mesuré : deux constructions, aucun octet de différence). Mesuré sur Publipostage+ `ac9b86d` : 55 fichiers, 51 paquets, 760 Ko.
- **Une adresse neuve pour un module refait** : la carte de la copie met `?v=` (huit chiffres de l'empreinte du fichier) à chaque module d'entrée (GitHub Pages garde tout dix minutes, et un module refait garde son nom ; les morceaux partagés portent déjà leur empreinte dans leur nom). `--copies` construit le dossier **puis réécrit la page** comme l'outil sans option : une seule commande.
- **La page à deux cartes** : l'outil remplace la carte d'importation écrite à la main par un bloc (la carte du CDN et celle de la copie, en données, et un script qui pose l'une des deux). La copie quand l'adresse de la page dit `copie=<fonction>` (c'est ce que `GfsLink.copies()` lit), sinon le CDN ; une clé facultative du stockage de l'app choisit la copie quand elle tourne seule. Une page n'a qu'une carte d'importation sous Firefox (faits 88) : d'où ce script, et `script-src` cite son empreinte et celle du texte exact de chaque carte (`'sha256-…'`), comme il citait celle de la carte d'avant.
- **`--verifier`** relit en plus le bloc (carte du CDN, carte de la copie, script, aucune carte restée en dur à côté) et le dossier de la copie : un fichier absent, modifié ou en trop, une version de la liste que la copie n'a pas.
- **Mesuré** (cadre isolé sans `allow-same-origin`, Firefox 160 et Chromium, politique de sécurité de Publipostage+ en place) : avec `copie=editeur`, 44 fichiers lus dans le dossier de la copie, aucun vers esm.sh, aucune violation de la politique, les 21 groupes de noms que l'éditeur de Publipostage+ importe tous présents, une seule instance de ProseMirror, un tableau inséré ; sans, la page demande esm.sh ; un texte de carte modifié d'un espace est refusé par la politique.
- **Essais** : `test/bibliotheques-copies.test.mjs` (10), dont le script de choix exécuté dans une page factice (adresse, stockage refusé, adresse illisible).

## 0.19.0 : `GfsLink.copies()`, les fonctions dont la copie figée est rangée dans l'app (11/11/2026)

Choix du porteur (11/11) : la copie de l'éditeur (TipTap, ProseMirror) est **dans le dépôt de Publipostage+**, pas chez GFS : sa « copie » est une carte d'importation que la page pose au démarrage, et une page n'en a qu'une (Firefox ignore la seconde). La page doit donc connaître le choix **avant** la réponse de GFS.

- **`GfsLink.copies()`** rend la liste des fonctions (`['editeur']`) dont la personne a choisi la copie figée rangée dans l'app : GFS la met dans l'adresse du cadre (`copie=editeur`, à côté de `gfs=`), `copies()` la lit tout de suite, sans rien demander. `[]` pour une app seule, ou quand GFS n'en dit rien (le CDN de l'app).
- **`hostCopies(search)`** (`js/host.js`) : la même lecture, sans état, pour une page qui choisit sa carte avant de charger le lien.
- **Prend effet au prochain démarrage de l'app** : l'adresse du cadre ne change pas en cours de route ; GFS le dit à la personne.
- **Essais** : 1 de plus (`test/gfs-link.test.mjs`), échoue sur le code d'avant. Rien ne change pour une app qui n'appelle pas `copies`.

## 0.18.0 : `GfsLink.native(id)`, la copie figée d'une bibliothèque native (11/11/2026)

Demande d'Antoine (10/11) : pour chaque bibliothèque d'une app, le CDN ou une copie figée au choix dans la fenêtre « Apps et extensions » de GFS, Publipostage+ compris. Les copies des bibliothèques natives sont chez GFS (`vendor/`, choix du 11/11) ; GFS dit à l'app lesquelles la personne a choisies (contrats 5.2, point 12).

- **`GfsLink.native(id)`** rend `{ version, src, integrite, forme }` pour une bibliothèque native que la personne a mise en copie figée, `null` sinon (le CDN de l'app vaut : seule, ou sans choix). Une entrée sans version, sans adresse ou sans empreinte est ignorée.
- **L'app compare `version`** à celle de sa liste avant de prendre l'adresse : GFS peut garder une copie plus ancienne que la liste de l'app, qui retombe alors sur son CDN.
- **`onExtensions(fn)`** est aussi appelé quand seule une copie figée change (même liste d'extensions).
- **Essais** : 1 de plus (`test/gfs-link.test.mjs`), échoue sur le code d'avant. Rien ne change pour une app qui n'appelle pas `native`.

## 0.17.0 : le moteur de partage 2.6.0, repris de Sync+ (11/11/2026)

Sync+ a livré depuis la 0.14.0 les moteurs **2.2.0 à 2.6.0** (`1cd6f0d` à `e3c7953`, sommet de sa page `c631cfa`) : la copie du kit passe de 2.1.0 à **2.6.0**. Aucun nom du port ne change (`createRestPort` rend toujours ses vingt noms, dans le même ordre) : un hôte qui prenait son port de `createRestPort` n'a rien à écrire.

- **2.2.0** : l'invitation porte `from.team` et `from.docName` (facultatifs), la note du journal les garde, `docUrl` refait l'adresse du document pour que l'hôte en fasse un lien. **2.5.0** : `docUrl(origin, team, docId, name)` l'écrit comme Grist, `<instance>[/o/<équipe>]/<identifiant>/<nom>` (l'instance DINUM n'ouvrait pas l'ancienne forme `/doc/<identifiant>`).
- **2.3.0** : en Échange, les pièces jointes vont aussi du participant vers l'export qui invite ; un fichier reçu n'est pas renvoyé ; une version attend ses fichiers avant d'être recopiée.
- **2.4.0** : `createReception(…, { arrange: true })` range la page du journal sous celle de la destination ; `markReceptions`, `readLost` et `dismissLost` (`target/lost.js`) disent une réception dont le journal n'existe plus. Facultatif : rien ne change sans `arrange`.
- **2.6.0** : cinq fonctions découpées sous les seuils de l'outil d'audit, sans changer ce qu'elles rendent (le texte des formules est gardé octet pour octet par `test/synchro-formulas-golden.test.mjs` et `test/synchro-golden/`).
- **`outils/reprendre-synchro.mjs`** copie maintenant aussi un dossier de références des essais de Sync+ (`golden/` devient `test/synchro-golden/`, le chemin est réécrit) et efface les anciens dossiers `test/synchro-*` : il s'arrêtait à la première rencontre d'un dossier dans `tests/unit`.
- **Essais** : 525 verts (`node --test "test/*.test.mjs"`), dont 3 fichiers de plus (`synchro-moteur-lost`, `synchro-page-order`, `synchro-formulas-golden`).

## 0.16.0 : les empreintes écrites dans le code d'une app suivent le catalogue (10/11/2026)

Suite de l'outil des bibliothèques d'une app (0.15.0). Un chargeur de scripts écrit souvent, à côté de l'adresse d'une bibliothèque qu'il charge à la demande, son empreinte (`{ src: 'https://…', integrity: 'sha384-…' }`) : c'était un deuxième endroit à tenir à la main.

- **`gfs.code.dossiers`** de la liste (par exemple `["js", "extensions"]`) : l'outil lit les fichiers `.js` et `.mjs` de ces dossiers, reporte dans chaque paire `src` / `integrity` l'empreinte du catalogue, et `--verifier` dit tout écart. Une adresse écrite avec une empreinte qui n'est pas dans la liste arrête l'outil (une bibliothèque cachée), il ne la devine pas. Sans `gfs.code`, rien n'est lu.
- **Essais** : 5 de plus (`test/bibliotheques-empreintes.test.mjs`).
- **Mesuré sur la copie de Publipostage+ (`ac9b86d`)** : les neuf paires `src` / `integrity` de son code (sept fichiers) sont celles du catalogue (« empreintes inchangées ») ; une empreinte abîmée est dite par `--verifier`, puis remise par l'outil.

## 0.15.0 : l'outil de la liste unique des bibliothèques d'une app (10/11/2026)

Étape 4 du plan de GFS (cahier, 4.7 et 10) : une app ne tient plus ses bibliothèques à cinq endroits. Rien ne change pour une app qui ne l'emploie pas ; aucune page ne charge cet outil (Node, développement).

- **`outils/bibliotheques.mjs`** (depuis la racine de l'app : `node kit/outils/bibliotheques.mjs`) : d'après le `package.json` de l'app (versions exactes, section `gfs`), il écrit le **catalogue** (`bibliotheques/catalogue.json` : l'adresse de CDN et l'empreinte sha384 de chaque script), la **carte d'importation** d'`index.html`, et le **`script-src`** de sa politique de sécurité (les adresses du catalogue et l'empreinte de chaque script en ligne, la carte comprise : elle change, son empreinte est réécrite dans la même passe). `--verifier` relit tout sans réseau, `--verifier-cdn` compare au CDN réel, `--miroir` refait le miroir des essais, `--paquets <dossier>` travaille hors ligne.
- **Un fichier de paquet npm** (jsDelivr le sert octet pour octet) : l'empreinte se prend sur l'archive npm. **Un fichier d'un autre CDN** (cdnjs) : sur le CDN, une fois ; le catalogue garde ensuite l'empreinte tant que l'adresse ne change pas. L'adresse doit nommer la version exacte de la liste.
- **`outils/bibliotheques/primitives.mjs`** : l'empreinte, un fichier de paquet, la comparaison au CDN (octets, CORS, type JavaScript). L'outil de GFS pour sa liste d'extensions les reprend.
- **Essais** : 24 de plus (`test/bibliotheques-app.test.mjs`, `-carte.test.mjs`, `-miroir.test.mjs`) : la liste, le catalogue, l'écriture et la vérification de la politique et de la carte, le miroir, avec un faux `npm install`.
- **Mesuré sur une copie de Publipostage+ (`ac9b86d`)** : sa politique (mêmes sources, mêmes trois empreintes de scripts en ligne), sa carte (52 entrées, mêmes valeurs), et son miroir (55 modules ES, 13 fichiers, `esm-map.json`) se refont depuis la seule liste ; le miroir est identique, octet pour octet, à celui que son `build.mjs` construit. L'empreinte de `docx` calculée sur l'archive npm est celle qu'elle écrit à la main.
- **Pas encore là** : la copie vendorisée d'une app (le CDN reste le défaut) et les fichiers assemblés des extensions (ils restent dans l'outil de GFS).

## 0.14.0 : le moteur de partage 2.1.0, avec ses enchaînements sans fenêtre et son REST écrit une fois (09/11/2026)

Sync+ a livré les consignes 003, 004 et 005 de GFS (`09143dd`, moteur **2.0.0**, puis `3447b9f`, moteur **2.1.0**) : la copie du kit passe de 1.0.0 à **2.1.0** (Sync+ `e7054cc`).

- **Moteur 2.0.0, majeure** : `PORT_SHAPE` exige trois fonctions de plus, `shareInfo` (le document que désigne la clé d'un formulaire), `renameWebhook` et `journalStats` (un port de 1.0.0 est refusé au démarrage) ; `publicAccess` rejoint les fonctions du document public. **`createRestPort({ docApi, http })`** (`js/synchro/rest-port.js`) rend toutes les fonctions du port qui sont du REST ; l'hôte ne donne que `http`. Nouveaux enchaînements sans fenêtre : `source/export.js`, `source/invite.js` (`startInvitation`, `invitationCode`, `checkReply`, `approveReply`…), `target/receive.js` (`readInvitation`, `createReception`, `receptionReply`…), `source/hook-check.js`, `diagnostic.js` ; `startEngine({ port, prefix, version })`.
- **Moteur 2.1.0, mineure** : la CIBLE est passive (elle applique toutes les suppressions de la SOURCE, quel qu'en soit le nombre) ; la SOURCE note dans son journal quand plus de 10 lignes et 20 % d'une table de l'export disparaissent (`recentDrops`). `WAVE`, `WAVE_STRICT`, `decideWave`, `held` et les options `hold` et `wave` de `planConsolidation` sont retirés.
- **`docChanges`** : un état de départ que Grist ne connaît plus (500 « Cannot read hash », vu sur Grist 1.7.19) rend `tables: null` (« inconnu »), jamais un ensemble vide.
- **`js/synchro/textes.js`** : 133 textes (`error.*`, `diag.*`, quelques `recv.*`), en français et en anglais ; le diagnostic suit maintenant la langue.
- **`outils/reprendre-synchro.mjs`** garde chez Sync+ les essais qui lisent un de ses écrans, par import statique **ou dynamique** : `doc-changes` (il charge `js/grist.js`), `exports` (il lit `hookShown`, de l'écran) et `i18n` (les textes des écrans). Les essais `diagnostic` et `moteur-flow` (une SOURCE et une CIBLE de bout en bout sur un Grist en mémoire) restent au kit : ils lisaient `format` de `js/i18n.js`, que remplace `test/synchro-i18n.mjs` (écrit par l'outil, sur `textes.js` : pluriels, nombres, espaces insécables du français).
- **Essais** : 28 fichiers `test/synchro-*.test.mjs` ; 273 essais avec celui du seuil de lignes (`test/hygiene.test.mjs`), tous verts (aucun sauté).

## 0.13.0 : « tu restes » après un « oui » à `fermer` (09/11/2026)

Quand une app a répondu `oui` à `fermer` (enregistrée, verrou levé, exécution coupée) et que la personne revient avant que GFS détruise le cadre, GFS le lui dit (contrats de GFS, 5.4 point 3). Choix du porteur du 09/11.

- **`GfsLink.onStay(fn)`** : répond à l'appel `rester` de GFS. `fn({ raison })` reçoit la même `raison` que le `fermer` ; rendre `true` dit « j'ai repris » (`{ repris: true }`), tout le reste `{ repris: false }` ; une erreur part avec son texte. Sans abonné, `GFS_INCONNU` : rien ne change pour une app qui n'a rien arrêté.
- **Essais** : 3 de plus sous Node.

## 0.12.0 : le moteur de partage entre documents, repris de Sync+ (07/11/2026)

Partager un dossier ou un fichier de l'explorateur de GFS avec un autre document qui a GFS (décision du porteur du 06/11) : GFS fait tourner le moteur de Sync+ dans sa page, avec son propre port vers Grist. Le moteur est séparé des écrans de Sync+ depuis sa version 1.0.0 (consigne 002 de GFS).

- **`js/synchro/`** : copie de `js/engine/` de Sync+ au commit `2ea1c9f` (moteur **1.0.0**) : `startEngine({ port, prefix })`, `ENGINE_VERSION`, `PORT_SHAPE`. Rien d'autre n'est appelé pour le démarrer ; les écrans importent les modules dont ils ont besoin (`source/`, `target/`, `logic/`). Aucun accès à l'écran, aucune bibliothèque, aucune adresse.
- **`js/synchro/textes.js`** : les 47 textes (`error.*`, `recv.*`) que le moteur demande à son hôte, en français et en anglais.
- **`outils/reprendre-synchro.mjs`** : refait la copie depuis un dépôt de Sync+ (moteur, essais, textes).
- **Pas encore là** : l'enchaînement des assistants (SOURCE : réponse, approbation ; CIBLE : invitation, réception), qui reste côté écran chez Sync+ ; GFS l'a demandé à Sync+ (consigne 003), il viendra dans une version 1.x du moteur.
- **Essais** : 440 sous Node (240 de plus, ceux de Sync+ pour son moteur, `test/synchro-*.test.mjs`) ; le seuil de 600 lignes ne compte que les lignes de code pour `js/synchro/`, comme l'outil d'audit.

## 0.11.0 : joindre un PDF à la ligne d'où il vient (06/11/2026)

L'export d'une ligne de Publipostage+ (un PDF par ligne) doit pouvoir entrer dans la cellule « Pièces jointes » de cette ligne (contrats de GFS, 5.4 point 12). Dans GFS l'app n'a pas de jeton d'écriture : elle donne les octets, GFS joint.

- **`GfsLink.attach({ table, colonne, mode?, fichiers: [{ ligne, fichier, nom }] })`** : rend `{ colonne, probleme, joints, echecs }`. `fichier` est un `File` ou un `Blob` (les octets partent dans le message, aucun jeton) ; `ligne` un entier d'au moins 1 ; `nom` le nom que Grist garde. `mode` vaut `remplacer` (par défaut, un fichier de même nom sort de la cellule) ou `ajouter`. `probleme` vaut `null` ou `absente`, `inutilisable`, `refus`, `trop-gros`, `injoignable`, `echec` (un mot d'un GFS plus récent est rendu tel quel) ; `joints` : `[{ index, remplace }]` ; `echecs` : `[{ index, raison }]`.
- **Ce que le kit refuse lui-même** (`GFS_REFUSE`, rien ne part) : pas de table ni de colonne, pas de fichier, une ligne qui n'est pas un entier d'au moins 1, des octets qui ne sont pas un `File` ou un `Blob`, un nom vide. Les autres refus viennent de GFS avec leur `code` (`GFS_REFUSE`, `GFS_LECTURE_SEULE`, `GFS_INACTIF`, `GFS_INCONNU` d'un GFS qui ne sait pas encore joindre). Seule, `attach` rejette (`GFS absent`).
- **Pas de délai, pas de partage** : chaque appel est une demande de plus, GFS les prend l'une après l'autre.
- **Essais** : 200 sous Node (5 de plus, qui échouent sur l'ancien code : la demande telle qu'elle est écrite et la réponse, `mode` absent et un mot inconnu, les refus de GFS avec leur code, les demandes hors règle, deux appels sans délai ; plus `attach` seule) ; 692 dans un vrai Chromium (un `File` fabriqué dans le cadre isolé part avec ses octets, dans la liste `fichiers`). Rejoué dans un vrai Grist 1.7.19 avec GFS le 06/11 : voir `docs/faits-verifies.md` de GFS, section 48 (sonde sans le kit) et la section suivante (sonde avec le kit).

## 0.10.0 : répondre à « Mettre à la corbeille » et « Dupliquer » (06/11/2026)

GFS appelle `supprimer` et `dupliquer` sur l'app active pour un fichier qui tient à plus qu'une ligne (un formulaire de Form+ : sa ligne, sa section, sa table de réponses, son lien public ; contrats de GFS, 5.4 points 10 et 11). Le client du kit répondait `GFS_INCONNU` à ces deux appels, comme à `fermer` avant la 0.9.0 : une app qui passe par le kit ne pouvait ni fermer son lien avant la corbeille ni copier son fichier en entier. Choix du porteur (06/11, carte « Un crochet par geste »).

- **`GfsLink.onDelete(fn)`** : `fn({ fichier: { id, type }, raison })` s'exécute quand la personne met un fichier de l'app à la corbeille (`raison` vaut `corbeille`, 40 signes au plus). `fn` ferme ce qui est public, puis rend `{ fait: true }` ; `{ fait: false, dit }` quand elle ne peut pas (`dit` : une phrase, 200 signes au plus, que GFS ajoute à la sienne) ; rendre seulement `true` ou `false` suffit. Seul `true` (ou `fait: true`) met le fichier à la corbeille.
- **`GfsLink.onDuplicate(fn)`** : `fn({ fichier: { id, type }, nom })` s'exécute quand la personne copie un fichier de l'app (`nom` : le premier nom libre, calculé par GFS). `fn` copie le fichier en entier sous ce nom, sans le publier, et rend `{ id, nom?, dit? }` (`id` : la copie, texte ou nombre non vide ; `nom` seulement avec lui) ; `{ dit }` sans `id` dit que rien n'a été copié.
- **Ce que GFS en fait** : une erreur que l'abonné lève part avec son texte et GFS la dit ; sans abonné, `GFS_INCONNU` (GFS dit « ne sait pas encore faire ce geste ») ; sans réponse au bout de 20 secondes, GFS n'écrit rien. Un seul abonné par appel : le dernier remplace l'autre, et se désabonner d'un abonné remplacé ne retire pas le nouveau. `id` d'un fichier qui n'est ni un texte ni un nombre arrive `null`.
- **Pour le code** : `receiveCall` passe par une table des appels sur un fichier (`FILE_CALLS`) ; `onClose`, `onDelete` et `onDuplicate` partagent `setHandler`. Rien ne change pour `ouvrir` ni `fermer`.
- **Essais** : 195 sous Node (4 de plus, qui échouent sur l'ancien code : les réponses de `supprimer` et de `dupliquer`, les arguments mal formés et l'erreur, `GFS_INCONNU` sans abonné et le désabonnement, un autre cadre que le parent).

## 0.9.0 : répondre à « fermer » (04/11/2026)

GFS appelle `fermer` sur l'app active avant de la remplacer par une autre (contrats de GFS, 5.4 points 3 et 7). Le client du kit répondait `GFS_INCONNU` à tout appel sauf `ouvrir` : une app qui passe par le kit ne pouvait donc ni enregistrer ni garder la personne avant de partir. Rien ne change pour une app qui n'appelle pas la nouvelle fonction : elle répond `GFS_INCONNU` comme avant et part sans question.

- **`GfsLink.onClose(fn)`** : `fn({ raison })` s'exécute quand GFS va remplacer l'app (`raison` : `app`, `explorateur`, `nouveau`, `importer`, `lire` ou `lien`, 40 signes au plus, vide si GFS n'en donne pas). `fn` enregistre ce qui attend ou pose sa question, puis rend vrai si l'app peut partir ou faux si la personne reste (promesse permise). Seul `true` ferme. Une erreur de `fn` part chez GFS (`erreur`, son texte en 200 signes au plus, un avertissement en console) : la personne décide. Un seul abonné, remplacé par le suivant ; la fonction rendue le retire. Un appel sans `id` n'attend aucune réponse.
- **Ce que GFS en fait** : vrai ou `GFS_INCONNU` → le cadre est détruit ; faux → l'app reste et la personne revient où elle était ; 10 secondes de silence ou une erreur → fenêtre de GFS « Fermer quand même » ou « Attendre ». L'enregistrement automatique allumé enregistre et rend vrai sans question ; coupé avec des modifications, l'app pose sa question.
- **Pour le code** : `deliverOpen` et `deliverClose` partagent une seule fonction de réponse (`deliver`) ; le message d'avertissement de l'ouverture est inchangé.
- **Essais** : 191 sous Node (4 de plus : la raison et les trois réponses, la raison mal formée ou trop longue avec l'erreur et l'appel sans `id`, le désabonnement et le retour à `GFS_INCONNU`, un autre cadre que le parent) ; ils échouent sur l'ancien code. Dans Chromium, 2 vérifications de plus (689 en tout) sur le cadre isolé comme chez GFS : `fermer` sans abonné reçoit `GFS_INCONNU` avec son `id`, puis avec `onClose` la raison arrive et chaque réponse reprend son `id`. **Pas mesuré ici** : une vraie app qui répond (GFS le mesure dans son labo avec `run-fermer.mjs`).

## 0.8.0 : le calendrier (04/11/2026)

Le module de calendrier de Calendar+ (`grist-widget-calendar-plus`, version 2 avec les heures, commit `531e0cd`) est rangé dans le kit, que Tuesday et Calendar+ montent chacun chez eux (consigne 006 de GFS : le calendrier est un module du kit, voie A, choix du porteur le 03/11). Rien ne change pour une app qui ne l'importe pas : rien d'autre dans `js/` n'en dépend.

- **Le calendrier** : `creerCalendrier({ onOuvrir, onDeplacer, onAjouter, onEtat })` de `js/calendrier/index.js` rend `{ element, definir({ lignes, options }), aller, aujourdhui, detruire }`. Le mois, la semaine (au lundi par défaut, numéros de semaine ISO) et le jour ; des barres sur plusieurs jours avec « +n » et la liste du jour ; des blocs horaires au quart d'heure, côte à côte quand ils se chevauchent ; le glisser-déposer (un jour, ou un jour et une heure, la durée gardée, l'événement qui revient si l'hôte refuse) ; le plateau « Sans date » ; la saisie rapide d'un titre ; la lecture seule et le « non modifiable » grisés avec leur raison ; français et anglais ; clair et sombre. Il ne parle jamais à Grist : l'hôte lui donne des lignes et exécute ses gestes. Le contrat est dans le README (« Le calendrier »).
- **La feuille** : `css/calendrier.css`, à charger après `tokens.css`. Des jetons seulement (couleurs, formes avec leur valeur d'origine en repli, `--z-menu`) : l'ambiance de GFS la suit. Les couleurs que Grist donne à un événement sont une donnée de la personne, posées par le CSSOM.
- **Ce qu'il prend au kit** : `h` (`js/dom.js`) et `createI18n` (`js/i18n.js`), par un seul fichier, `js/calendrier/lien-kit.js`. Une instance de traduction à lui ; la langue vient de l'hôte.
- **Ce que GFS a changé en le rangeant** : les deux chemins de `lien-kit.js`, et quatre choses que les essais ont montrées. (1) Échap dans la saisie rapide ou dans la liste d'un jour levait « The node to be removed is no longer a child of this node » dans Chrome (il envoie `blur` et `focusout` pendant le retrait d'un élément qui a le focus, et `fermer` s'y rappelait) : `fermer` ne s'exécute qu'une fois, la perte du focus le déclenche par microtâche. (2) Le titre de la liste d'un jour s'écrivait « Vendredi 13 Novembre 2026 » en français (la feuille mettait chaque mot en capitale) : la première lettre seule, comme le titre de la vue Jour. (3) `creerCalendrier` faisait 153 lignes, au-dessus du seuil de 80 de l'outil d'audit : coupée en quatre (`creerRendu`, `creerDeplacements`, `appliquerCouleur`, `appliquerDemande`), 66 lignes, sans rien changer pour l'hôte. (4) La grille horaire ne disait pas l'effet du dépôt (`dropEffect = 'move'`) que le mois disait : sur le banc Firefox de GFS, un glissement que le système n'a pas ouvert la lisait « none » au-dessus des heures, et un dépôt dont l'effet est « none » n'a pas lieu. Les deux grilles passent par `accepterLeDepot` (`js/calendrier/vue/glisser.js`).
- **Essais** : 187 sous Node (78 de plus : les 72 de Calendar+ sur les dates civiles, les événements, le placement, les heures, le déplacement et la navigation, plus l'hygiène du calendrier et celle de tout `js/` sous-dossiers compris) ; `npm run test:fuseaux` les joue sous trois fuseaux. Dans Chromium, 77 vérifications de plus (687 en tout) sur `navigateur/calendrier.html`, sous la politique d'une app hébergée, à 700 × 400, à la vraie souris et au vrai clavier : les 31 essais de Calendar+ et deux de plus, puis, en clair et en sombre, en français et en anglais, la langue des textes, les fonds, le contraste de chaque texte tel que le navigateur le rend (4,5:1 au moins : 71 textes dans le mois, 26 dans la semaine, 16 dans le jour) et la console sans erreur. Chaque correction ci-dessus a son essai, qui échoue sur l'ancien code. **Pas mesuré ici** : le glisser-déposer sous Firefox (GFS en mesure le départ et l'accueil sur son banc, mais aucun banc sans écran n'achève un dépôt : à essayer dans le vrai Firefox), et le calendrier dans un vrai Grist (GFS le mesure dans son labo, avec l'app qui le monte).

## 0.7.0 : ranger un export, et les fichiers que GFS passe (03/11/2026)

Une app peut demander à GFS de garder un fichier qu'elle vient de fabriquer, un export en PDF (contrats de GFS, 5.4 point 9), et l'ouverture garde enfin les fichiers que GFS lui passe (5.2 point 3 ; 5.4 points 1 et 8). Rien ne change pour une app qui n'appelle pas la nouvelle fonction ni ne lit les nouvelles clés.

- **Ranger un export** : `GfsLink.deposit({ fichier, nom, type?, lot?, suivants?, dossier? })`. `fichier` est un `File` ou un `Blob` (les octets partent dans le message ; l'app ne donne ni ne reçoit de jeton) ; `nom` le nom pour GFS (un `.pdf` manquant est ajouté) ; `type` vaut `pdf`, le seul que GFS garde ; `dossier` est le dossier de la personne où va un fichier nouveau. GFS seul écrit ce qu'il garde, et pose lui-même la question « Ce nom est déjà pris » (remplacer, garder les deux, ne rien ranger). Un export en lot donne à chaque fichier le même `lot` (64 signes au plus) et le nombre de `suivants` à ranger encore (0 pour le dernier) : la personne peut alors répondre une fois pour tous.
- **Ce que l'app lit** : `{ statut, id, nom }`, où `statut` vaut `ajoute`, `remplace`, `copie` (le nom était pris : `nom` est celui que GFS a donné) ou `ignore` (la personne n'en veut pas : `id` et `nom` sont `null`) ; un statut d'un GFS plus récent est rendu tel quel. GFS ne dit rien par-dessus l'app : un refus rejette avec son `code` (`GFS_REFUSE`, `GFS_ACCES`, `GFS_LECTURE_SEULE`, `GFS_ANNULE`, `GFS_ECHEC`, `GFS_INACTIF`, ou `GFS_INCONNU` d'un GFS qui ne sait pas encore ranger) et sa phrase, que l'app écrit dans son coin d'état. Chaque appel est un fichier de plus (pas de partage entre deux demandes, contrairement à `choose`), GFS les prend l'un après l'autre, et la personne a tout son temps : aucun délai. Seule, `deposit` rejette (`GFS absent`) : l'app grise « Ranger dans GFS ».
- **L'ouverture garde le fichier passé** : `importation: { valeur, fichier }` (raison `importer`, le choix d'un fichier dans « Nouveau > Importer » de GFS) et `lecture: { id, fichier }` (raison `lire`, un PDF que GFS garde, ouvert en lecture ; `id` en texte, la clé où l'app accroche ce qu'elle garde, des commentaires par exemple) dans `opening()` et dans l'argument de `onOpen`. `fichier` est le `File` tel que le cadre l'a reçu, le même objet à chaque lecture (la copie d'un `File` perd son nom hors des navigateurs), et l'app ne le renvoie jamais à GFS. Les versions 0.3.0 à 0.6.0 ne gardaient que `fichier`, `type`, `dossier` et `raison` : une app qui prenait l'ouverture du kit laissait tomber le fichier de la personne. Une clé qui ne porte pas un vrai `File` ou `Blob` n'est pas gardée.
- **Essais** : 109 sous Node (8 de plus : 6 pour le rangement, 2 pour l'ouverture, chacun vérifié contre l'ancien code) ; dans Chromium, 4 vérifications de plus (610 en tout) sur le cadre isolé comme chez GFS (`sandbox="allow-scripts"`) : le `File` que GFS passe arrive vrai `File` (nom, taille, type, octets), celui que l'app fabrique part avec ses octets, la réponse est lue et un refus garde son code. Ce que GFS fait du fichier (la table, la fenêtre « Ce nom est déjà pris », le rangement) se mesure dans son labo (`prototype/labo/run-ranger-pdf.mjs` de GFS), dans un vrai Grist.

## 0.6.0 : l'ambiance de GFS (03/11/2026)

La personne choisit dans GFS une ambiance (Grist Factory, Pop, Papier, Brut, Néon) et, si elle veut, sa propre couleur ; GFS la donne à toutes ses apps (contrats de GFS, 5.2 point 10). Ce qui la pose sur la page d'une app est écrit ici une fois, pour que Publipostage+, Form+, Automation+, Grist-BI et Thusday n'aient pas chacun leur version. Rien ne change pour une app qui n'importe pas `js/ambiance.js` : elle garde ses couleurs.

- **Lire l'ambiance** : `GfsLink.ambiance()` rend `{ id, couleur, ajustee, clair, sombre, forme }` ou `null` (rien n'est choisi, l'app est seule, ou GFS est d'avant l'ambiance) ; `GfsLink.onAmbiance(fn)` rappelle l'abonné à l'arrivée du contexte et à chaque changement, avec sa propre copie.
- **Le message lu avec méfiance** (`js/ambiance-message.js`, `normalizeAmbiance`) : les dix-neuf jetons de couleur de chaque mode (`COLOR_TOKENS`) et les trente-sept jetons de forme (`SHAPE_TOKENS`) sont les seuls qu'une app pose ; une couleur doit être un `#rrggbb`, une valeur de forme ne porte ni `;`, ni `{`, ni `}`, ni `url(`, ni `@import`, et fait 600 caractères au plus ; ce qui n'a pas d'`id` de la forme attendue ou aucun jeton de couleur valable vaut `null`.
- **La poser** (`Ambiance.start()`, `js/ambiance.js`) : au démarrage de l'app, une fois. Elle pose sur `<html>`, par le CSSOM, les jetons du mode que l'app affiche et ceux de forme ; les feuilles du kit et celles de l'app qui les lisent suivent. Elle suit GFS (un événement par geste) et le mode de l'app (son thème, celui de Grist, la préférence du système) sans que GFS dise rien ; sur `null`, elle retire ce qu'elle avait posé, et seulement cela. `ambiance.ready` se règle quand le contexte est arrivé et que l'ambiance est posée. `ambiance.repaint()` refait la pose quand le mode a changé autrement (une classe). `ambiance.stop()` retire tout.
- **Pour une app qui a son propre lien avec GFS** (Publipostage+) : `createAmbiance({ link, isDark })` de `js/ambiance-pose.js`, la même pose avec le lien et le mode qu'on lui donne ; il n'importe ni le lien ni le thème du kit, donc ne démarre pas un deuxième lien dans le cadre (deux liens numérotent chacun leurs appels depuis 1 et se prendraient les réponses). L'app lit `contexte.ambiance` et l'événement `ambiance` par `normalizeAmbiance` dans son lien.
- **Ce qu'elle ne fait pas** : poser l'ambiance dans ce que l'app produit (un e-mail, un PDF, un document, un formulaire public) : elle ne vaut que pour ce que l'app montre à la personne.
- **Essais** : 101 sous Node (22 de plus : 18 pour le message et la pose, 4 pour le lien) ; dans Chromium, 6 vérifications de plus (606 en tout) sur le cadre isolé comme chez GFS (`sandbox="allow-scripts"`, politique d'une app hébergée) : le message se pose par le CSSOM sans erreur de politique, le mode de l'app change et les jetons suivent, `null` retire tout, une couleur qui n'en est pas une et une valeur qui sort de sa déclaration ne sont pas posées. La liste des jetons est accordée avec le moteur de GFS par un essai de GFS ; ce que GFS envoie vraiment se mesure dans son labo, avec une app qui pose l'ambiance par ce module.

## 0.5.0 : le sélecteur de couleur (03/11/2026)

Le menu de couleur et la fenêtre « Couleur personnalisée » de Publipostage+ (`js/color-palette.js`, `js/color-dialog.js`, `css/color-palette.css` et le calcul de ses essais, repris à `134d043` ; la rangée « Couleurs du thème » à `35fc21a`), pour que Form+, Automation+, Grist-BI, Thusday et GFS (la couleur libre de son thème) aient les mêmes, sans les recopier. Rien ne change pour une app qui ne l'importe pas.

- **Le menu** (`createColorPalette`, `js/color-palette.js`) : la palette de 50 pastilles, les rangées de couleurs que l'app a gardées (nom, infobulle, croix, Suppr), le pied « Personnalisé… » et, au choix, le bouton qui retire la couleur. Du contenu que l'app pose dans son menu : le fond et l'ombre sont à elle. Une rangée `readonly` (le thème de l'app) n'a ni croix ni Suppr, et `names` nomme chaque couleur. Une seule étape de Tab par rangée, les flèches, Début et Fin.
- **La fenêtre** (`ColorDialog.open`, `js/color-dialog.js`) : le carré, la teinte, l'aperçu face à la couleur de départ, le code et les trois canaux, les cases « garder » (dont la fenêtre se souvient) quand l'app donne des rangées. `ColorEditor` est le même contenu sans fenêtre autour, pour une app qui l'ouvre dans la sienne (GFS).
- **Le calcul** (`ColorMath`, `js/color-math.js`) : les conversions, la luminance, le contraste et l'encre lisible, ceux de Publipostage+ (qui les retire de chez elle en prenant le kit).
- **Les textes** : `kit.color.*`, en français et en anglais, ajoutés à ceux du kit ; `t` prend un traducteur à soi.
- **La feuille** (`css/color-picker.css`) : des jetons seulement, hors le carré, la teinte et leurs curseurs (les couleurs qu'on choisit) ; aucun style en ligne, la couleur d'une pastille passe par le CSSOM. Dans un panneau de 700 × 400, le menu mesure 171 px (les rangées à droite de la palette) et la fenêtre tient sans défiler.
- **Essais** : 79 sous Node, dont 17 pour le sélecteur (la palette, chaque coche lisible sur sa pastille, les textes en français et en anglais, la feuille) ; dans Chromium, 390 vérifications sur `navigateur/couleur.html` (le menu et la fenêtre, à la vraie souris et au vrai clavier, en clair et en sombre, en français et en anglais, sous la politique de sécurité d'une app hébergée), 600 en tout. `KIT_ONLY=couleur` ne joue que ceux-là.

## 0.4.0 : l'identité de la personne (03/11/2026)

Une app qui l'a déclarée peut connaître l'adresse e-mail de la personne connectée, par GFS (contrats de GFS, 3.4 point 6 et 5.2 point 9) : un manifeste de plus, plus de table d'essai à elle quand GFS l'héberge. Rien ne change pour une app qui n'appelle pas ces deux fonctions.

- **Lire l'adresse** : `GfsLink.identity()` rend `{ email }` (l'adresse telle que Grist la donne, casse gardée) ou `null`. `null` : l'app ne l'a pas déclarée, GFS ne la connaît pas (document en lecture seule, personne non connectée, table du rangement pas encore créée) ou l'app est seule ; l'app ne peut pas les distinguer, et fait alors comme seule.
- **Être prévenue** : `GfsLink.onIdentity(fn)` rappelle l'abonné quand GFS apprend l'adresse après avoir donné le contexte (la table du rangement naît pendant la session), avec sa propre copie, une fois par vrai changement.
- **Hors de GFS** : rien n'est écouté ni envoyé ; `identity()` rend `null`. La table d'essai de l'app seule reste à l'app.
- **Essais** : 62 sous Node, dont 2 pour l'identité ; la forme exacte du contexte et de l'événement `identite` se mesure dans un vrai Grist (`prototype/labo/run-personne.mjs` de GFS).

## 0.3.0 : les liens entre apps (03/11/2026)

Une app peut lier un fichier d'une autre app et le rouvrir plus tard, par GFS (contrats de GFS, 5.4, points 2 et 7). Rien ne change pour une app qui n'appelle pas ces deux fonctions.

- **Lier un fichier** : `GfsLink.choose({ types, apps?, titre? })` ouvre l'explorateur de GFS en mode choix et rend `{ app, id, nom, type }`, ou `null` si la personne annule. `types` : les types voulus (GFS ne montre que ceux que les apps offrent à choisir) ; `apps` : seulement celles-ci ; `titre` : le texte que GFS montre, déjà traduit. Une seule demande à la fois : la même, posée deux fois, rend la même promesse ; une autre en même temps est refusée (`GFS_REFUSE`).
- **Rouvrir le lien** : `GfsLink.openFile({ app, id, type })` demande à GFS d'ouvrir ce fichier dans son app. L'app garde la clé `{ app, id, type }` (le nom n'est qu'une étiquette). Rend `true` quand l'app visée l'a ouvert ; dans une autre app que la sienne, celle-ci prend sa place (une seule app à la fois) et la promesse ne se règle pas. Un fichier disparu rejette avec `GFS_INTROUVABLE` (GFS le dit à la personne, l'app garde son lien), une app que la personne ne débloque pas avec `GFS_ANNULE`.
- **Hors de GFS** : seule, l'app n'appelle personne ; les deux fonctions rejettent (`GFS absent`) et l'app grise « Lier un fichier ».
- **Essais** : 60 sous Node, dont 22 pour le lien ; dans Chromium, la demande part dans la forme du contrat, la clé rendue est lue, l'annulation rend `null` et un refus garde son code (212 vérifications en tout). Le choix dans l'explorateur de GFS se mesure dans le labo de GFS, dans un vrai Grist.

## 0.2.0 : le lien avec GFS (21/10/2026)

Le dialogue d'une app avec GFS, le widget qui l'héberge, écrit une fois pour toutes les apps. Extrait de Publipostage+ (`js/gfs-link.js` à `487d66b`), avec la barre de GFS (contrats de GFS, 5.2 point 7) et les choix de la personne (5.3) en plus. Rien ne change pour une app qui ne l'importe pas.

- **Lien avec GFS** (`js/gfs-link.js`) : `GfsLink.ready`, `hosted`, `context`, `opening` et `onOpen` (répondre à « ouvrir »), `language` et `onLanguage`, `bar`, `onBar` et `hideBar`, `storageGet` et `storageSet`, `extensions`, `library`, `onExtensions` et `install`, `opensInNewTab`. Seule, l'app ne parle à personne et ses choix vont au navigateur, qui peut refuser sans rien casser ; hébergée, elle ne lit que les messages du cadre parent au contrat de GFS.
- **Le contrat de GFS dans l'adresse** (`js/host.js`) : `hostContract(search)`, que lisent la traduction et le lien.
- **Pour une app qui a déjà son propre lien** (Publipostage+) : un abonné du kit est rappelé à l'arrivée du contexte aussi, pas seulement aux événements qui suivent.
- **Essais** : 56 sous Node, dont 18 pour le lien ; dans Chromium, le cadre d'une app isolé comme chez GFS (`sandbox="allow-scripts"`, sans `allow-same-origin`) face à une page qui joue GFS : le contexte demandé une fois, un choix gardé envoyé à GFS, un cadre voisin qui n'est pas lu, l'événement de langue suivi, l'appel « ouvrir » et sa réponse (209 vérifications en tout). Le serveur des essais pose l'en-tête CORS ouvert, comme GitHub Pages : sans lui, un module ne se charge pas dans un cadre d'origine opaque.

## 0.1.0 : première version (21/10/2026)

Extraite de Publipostage+ (`7e454d2` : `css/style.css`, `css/modal-base.css`, `js/layers.js`, `js/modal-base.js`, `js/dialogs.js`) et du prototype de GFS (`8110d87` : `js/dom.js`, `js/i18n.js`), au périmètre de ce que demande le premier client, Form+.

- **Jetons de la charte** (`css/tokens.css`) : gris, un seul bleu d'accent, rouge et vert pour l'état, contrastes de 4,5:1 mesurés en clair et en sombre, couches `--z-*`, voile `--pp-scrim`. Le thème sombre suit, dans cet ordre : le choix de la personne (`data-theme`), le thème de Grist (`data-grist-appearance`), la préférence du système.
- **Thème** (`js/theme.js`) : `Theme.init`, `set`, `isDark`, `onChange` ; système, clair ou sombre, gardé par navigateur sous la clé de l'app, sans stockage si le navigateur le refuse.
- **Traduction** (`js/i18n.js`) : `I18n.add`, `init`, `t`, `setLanguage`, `store`, `translateDom`, `onChange` ; français et anglais côte à côte par clé, pluriels `{n|singulier|pluriel}`, langue de GFS (`gfs=<n>` et `language`) avant le choix gardé avant le navigateur.
- **Fenêtres** (`css/windows.css`, `js/modal-base.js`) : `ModalBase.create` ; titre et boutons fixes, seul le contenu défile, trois largeurs (400, 480, 960 plafonnés au panneau), clavier tenu pour la fenêtre du dessus, focus rendu à la fermeture.
- **Saisies et confirmations** (`js/dialogs.js`) : `Dialogs.prompt`, `confirm`, `choose`, `notice`, à la place de `prompt()`, `confirm()` et `alert()`.
- **Couches** (`js/layers.js`) : `Layers.raise` ; le dernier menu ouvert est au-dessus, un popup passe devant la fenêtre qui l'ouvre.
- **Outils** : `js/dom.js` (`h`, du DOM sans HTML par chaîne), `js/once.js` (un module du kit chargé par deux adresses est signalé).
- **Essais** : 38 sous Node (`npm test`) et plus de 200 vérifications dans Chromium au format du panneau de 700 × 400, à la vraie souris et au vrai clavier, en clair et en sombre, en français et en anglais, sous la politique de sécurité d'une app hébergée (`npm run test:navigateur`).

Pas encore dans le kit : voir « Pas encore dans le kit » du README.
