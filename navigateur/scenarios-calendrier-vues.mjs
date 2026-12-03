// Les essais du correctif 0003 (maquette v4.1), dans un vrai navigateur (Chromium, Playwright), à la vraie souris : l'en-tête des jours des vues Semaine et Jour (grands numéros, fuseau,
// « Journée », la première heure lisible), le mode « Événements » (options.modeSemaine : cartes, colonnes minces, onglets dans un cadre étroit, ouvrir, créer, glisser), la vue Année
// (teintes, nombres, ouvrir un mois, créer un jour) et la vue Liste (départ, groupes, « Afficher la suite », titre). Demande de Calendar+.
import assert from 'node:assert/strict';
import { check } from './aide.mjs';
import { ouvrirCalendrier } from './scenarios-calendrier-gestes.mjs';

const appels = (page, nom) => page.evaluate(n => kit.appels.filter(a => a.nom === n).map(a => a.valeur), nom);
const porte = (page, nom, ...args) => page.evaluate(([n, a]) => kit.calendrier[n](...a), [nom, args]);
const derniereAncre = (page, selecteur) => page.evaluate(s => { const ancre = kit.ancres.at(-1); return Boolean(ancre && ancre.isConnected && ancre.matches(s)); }, selecteur);
// Les heures « 9 h 30 » s'écrivent avec des espaces insécables : les essais les lisent comme des espaces.
const net = texte => texte.replace(/\u00a0/g, ' ');
const textes = async (page, selecteur) => (await page.locator(selecteur).allInnerTexts()).map(net);
const texte = async locator => net(await locator.innerText());
const LARGE = { largeur: 1200, hauteur: 640 };

// La semaine du 2 au 8 novembre 2026 (aujourd'hui : mardi 3), et une ligne sans date pour le plateau.
export const AGENDA = [
  { id: 1, titre: 'Point hebdo', debut: '2026-11-02T09:00', fin: '2026-11-02T09:30', categorie: 'Réunion', lieu: 'Salle Turing', couleur: { fond: '#dff5e8', texte: '#146c48' } },
  { id: 2, titre: 'Répondre au sondage', debut: '2026-11-02', categorie: 'Tâche' },
  { id: 3, titre: 'Atelier de cadrage', debut: '2026-11-02T10:00', fin: '2026-11-02T11:30', categorie: 'Atelier', lieu: 'Salle Lovelace' },
  { id: 4, titre: 'Comité technique', debut: '2026-11-03T14:00', fin: '2026-11-03T16:00', categorie: 'Réunion', responsables: ['Personne A'] },
  { id: 5, titre: 'Séminaire', debut: '2026-11-04T14:00', fin: '2026-11-05T12:00' },
  { id: 6, titre: 'Brocante', debut: '2026-11-07T10:00', fin: '2026-11-07T12:00', lieu: 'Place du marché' },
  { id: 7, titre: 'Bilan annuel', debut: '2026-12-15', fin: '2026-12-15', statut: 'Prévu' },
  { id: 8, titre: 'À planifier' },
];
const CARTES = { vue: 'semaine', modeSemaine: 'evenements' };

const ESSAIS = [
  ['modeMoisAnnee : le Mois en cases de cartes (les jours remplis et aujourd\'hui ; l\'en-tête ouvre le Jour), l\'Année en douze cases (l\'en-tête ouvre le Mois) ; vuesEnCartes', async ({ ouvrir }) => {
    const page = await ouvrir({ ...LARGE, lignes: AGENDA, options: { vue: 'mois', barre: false, modeMoisAnnee: 'evenements', formatHeure: 'lisible' } });
    assert.equal(await page.locator('.cal-ligne').count(), 0, 'pas de grille du mois');
    assert.deepEqual(await page.locator('.cal-cartes-case').evaluateAll(es => es.map(e => e.dataset.jour)), ['2026-11-02', '2026-11-03', '2026-11-04', '2026-11-05', '2026-11-07']);
    assert.deepEqual(await page.locator('.cal-cartes-case[data-jour="2026-11-02"] .cal-carte').evaluateAll(es => es.map(e => e.dataset.id)), ['2', '1', '3']);
    assert.ok((await porte(page, 'etat')).vuesEnCartes.includes('mois'));
    await page.locator('.cal-carte[data-id="4"]').click();
    assert.deepEqual(await appels(page, 'ouvrir'), [4]);
    await page.locator('.cal-cartes-case[data-jour="2026-11-07"] .cal-cartes-tete').click();
    assert.deepEqual([(await porte(page, 'etat')).vue, (await porte(page, 'etat')).jourCourant], ['jour', '2026-11-07']);
    await porte(page, 'changerVue', 'annee');
    assert.equal(await page.locator('.cal-cartes-annee .cal-cartes-case').count(), 12);
    assert.deepEqual(await textes(page, '.cal-cartes-case[data-mois="2026-12"] .cal-carte-heure'), ['15 déc. · Journée']);
    assert.equal(await page.locator('.cal-cartes-case[data-mois="2026-01"]').getAttribute('class'), 'cal-cartes-case cal-cartes-case-vide');
    await page.locator('.cal-cartes-case[data-mois="2026-12"] .cal-cartes-tete').click();
    assert.deepEqual([(await porte(page, 'etat')).vue, (await porte(page, 'etat')).jourCourant.slice(0, 7)], ['mois', '2026-12']);
    const grille = await ouvrir({ ...LARGE, lignes: AGENDA, options: { vue: 'mois', barre: false } });
    assert.equal(await grille.locator('.cal-cartes-case').count(), 0, 'sans l\'option : la grille, comme avant');
    assert.deepEqual(page.erreurs, []);
  }],
  ['l\'en-tête des jours : le jour en abrégé et son numéro, aujourd\'hui dans un rond, le fuseau dans le coin, « Journée » devant la bande, la première heure lisible', async ({ ouvrir }) => {
    const page = await ouvrir({ ...LARGE, lignes: AGENDA, options: { vue: 'semaine', barre: false, fuseau: 'UTC+1', plageHoraire: { debut: 8, fin: 20 } } });
    assert.deepEqual(await textes(page, '.cal-tete-nom'), ['LUN', 'MAR', 'MER', 'JEU', 'VEN', 'SAM', 'DIM']);
    assert.deepEqual(await textes(page, '.cal-tete-num'), ['2', '3', '4', '5', '6', '7', '8']);
    const aujourdhui = page.locator('.cal-tete-aujourdhui');
    assert.deepEqual([await aujourdhui.getAttribute('data-jour'), await aujourdhui.getAttribute('aria-current')], ['2026-11-03', 'date']);
    const rond = await aujourdhui.locator('.cal-tete-num').evaluate(e => ({ fond: getComputedStyle(e).backgroundColor, rayon: getComputedStyle(e).borderRadius }));
    assert.ok(rond.fond !== 'rgba(0, 0, 0, 0)' && rond.rayon === '50%', JSON.stringify(rond));
    assert.deepEqual([await page.locator('.cal-coin').innerText(), await page.locator('.cal-bande .cal-sem').innerText()], ['UTC+1', 'Journée']);
    assert.equal(await page.locator('.cal-bande .cal-num').count(), 0, 'les jours sont dans l\'en-tête, plus dans la bande');
    const [etiquette, grille] = [await page.locator('.cal-etiquette').first().boundingBox(), await page.locator('.cal-heures').boundingBox()];
    assert.equal(await page.locator('.cal-etiquette').first().innerText(), '08:00');
    assert.ok(etiquette.y >= grille.y, `la première heure n'est pas coupée en haut : ${etiquette.y} / ${grille.y}`);
    const [tete, colonne] = [await page.locator('.cal-tete-jour[data-jour="2026-11-05"]').boundingBox(), await page.locator('.cal-colonne[data-jour="2026-11-05"]').boundingBox()];
    assert.ok(Math.abs(tete.x - colonne.x) < 2 && Math.abs(tete.width - colonne.width) < 2, 'chaque en-tête au-dessus de sa colonne');
    await page.locator('.cal-tete-jour[data-jour="2026-11-05"]').click();
    assert.deepEqual([(await porte(page, 'etat')).vue, (await porte(page, 'etat')).jourCourant], ['jour', '2026-11-05']);
    assert.equal((await appels(page, 'etat')).at(-1).vue, 'jour', 'onEtat suit');
    assert.equal(await page.locator('button.cal-tete-jour').count(), 0, 'en vue Jour, l\'en-tête n\'est plus un bouton');
    assert.deepEqual(page.erreurs, []);
  }],
  ['le coin : le numéro de semaine quand le module dessine sa barre et qu\'aucun fuseau n\'est donné ; rien quand l\'hôte dessine la sienne', async ({ ouvrir }) => {
    const module = await ouvrir({ lignes: AGENDA, options: { vue: 'semaine' } });
    assert.equal(await module.locator('.cal-coin').innerText(), 'S45');
    const hote = await ouvrir({ lignes: AGENDA, options: { vue: 'semaine', barre: false } });
    assert.equal(await hote.locator('.cal-coin').innerText(), '');
  }],
  ['les cartes : une colonne par jour, la journée puis l\'heure, la catégorie, le lieu, un jour vide en colonne mince ; ouvrir une carte donne son ancre', async ({ ouvrir }) => {
    const page = await ouvrir({ ...LARGE, lignes: AGENDA, options: { ...CARTES, barre: false, formatHeure: 'lisible' } });
    assert.equal(await page.locator('.cal-colonne').count(), 0, 'pas de grille horaire');
    assert.equal(await page.locator('.cal-cartes-col').count(), 7);
    assert.deepEqual(await page.locator('.cal-cartes-col[data-jour="2026-11-02"] .cal-carte').evaluateAll(es => es.map(e => e.dataset.id)), ['2', '1', '3']);
    const point = page.locator('.cal-carte[data-id="1"]');
    assert.deepEqual([await texte(point.locator('.cal-carte-heure')), await point.locator('.cal-carte-type').innerText(), await point.locator('.cal-carte-lieu').innerText()], ['9 h – 9 h 30', 'RÉUNION', 'Salle Turing']);
    assert.equal(await page.locator('.cal-carte[data-id="2"] .cal-carte-heure').innerText(), 'Journée');
    assert.deepEqual(await textes(page, '.cal-carte[data-id="5"] .cal-carte-heure'), ['14 h →', 'jusqu\'à 12 h'], 'un événement sur deux jours : une carte chaque jour');
    assert.equal(await page.locator('.cal-carte[data-id="4"] .cal-carte-qui').innerText(), 'Personne A');
    assert.equal(await page.locator('.cal-carte[data-id="1"]').evaluate(e => e.style.getPropertyValue('--cal-texte')), '#146c48', 'la couleur de Grist, par le CSSOM');
    assert.deepEqual(await page.locator('.cal-mince').evaluateAll(es => es.map(e => e.dataset.jour)), ['2026-11-06', '2026-11-08']);
    assert.ok((await page.locator('.cal-mince').first().boundingBox()).width < 70, 'une colonne mince est étroite');
    assert.equal(await page.locator('.cal-aujourdhui-col .cal-cartes-aujourdhui').innerText(), 'Aujourd\'hui');
    await point.click();
    assert.deepEqual(await appels(page, 'ouvrir'), [1]);
    assert.ok(await derniereAncre(page, '.cal-carte[data-id="1"]'));
    await page.locator('.cal-carte[data-id="3"]').focus();
    await page.keyboard.press('Enter');
    assert.deepEqual(await appels(page, 'ouvrir'), [1, 3], 'au clavier aussi');
    await page.locator('.cal-cartes-col[data-jour="2026-11-03"] .cal-cartes-tete').click();
    assert.deepEqual([(await porte(page, 'etat')).vue, (await porte(page, 'etat')).jourCourant], ['jour', '2026-11-03']);
    assert.equal(await page.locator('.cal-cartes-col').count(), 1, 'la vue Jour en cartes : une colonne');
    assert.equal(await page.locator('.cal-cartes-onglets').count(), 0);
    assert.deepEqual(page.erreurs, []);
  }],
  ['les cartes : « Ajouter » crée ce jour-là (saisie du module ou bulle de l\'hôte), glisser une carte la pose sur un autre jour à la même heure, une puce du plateau se dépose', async ({ ouvrir }) => {
    const page = await ouvrir({ ...LARGE, lignes: AGENDA, options: CARTES });
    await page.locator('.cal-cartes-col[data-jour="2026-11-04"] .cal-cartes-ajouter').click();
    await page.keyboard.type('Rappel');
    await page.keyboard.press('Enter');
    assert.deepEqual(await appels(page, 'ajouter'), [{ debut: '2026-11-04', titre: 'Rappel' }]);
    await page.dragAndDrop('.cal-carte[data-id="1"]', '.cal-cartes-col[data-jour="2026-11-05"]');
    assert.deepEqual(await appels(page, 'deplacer'), [{ id: 1, debut: '2026-11-05T09:00', fin: '2026-11-05T09:30' }]);
    await page.locator('.cal-plateau-bouton').click();
    await page.dragAndDrop('.cal-puce[data-id="8"]', '.cal-cartes-col[data-jour="2026-11-06"]');
    assert.deepEqual((await appels(page, 'deplacer')).at(-1), { id: 8, debut: '2026-11-06', fin: '2026-11-06' });
    const hote = await ouvrir({ ...LARGE, lignes: AGENDA, options: { ...CARTES, saisie: 'hote' } });
    await hote.locator('.cal-cartes-col[data-jour="2026-11-04"] .cal-cartes-ajouter').click();
    assert.deepEqual(await appels(hote, 'creer'), [{ debut: '2026-11-04', fin: '2026-11-04' }]);
    assert.ok(await derniereAncre(hote, '.cal-cartes-ajouter.cal-en-creation'));
  }],
  ['les cartes en lecture seule : ni « Ajouter » ni glisser, chaque carte le dit, et s\'ouvre toujours', async ({ ouvrir }) => {
    const page = await ouvrir({ ...LARGE, lignes: AGENDA, options: { ...CARTES, lectureSeule: true } });
    assert.equal(await page.locator('.cal-cartes-ajouter').count(), 0);
    const carte = page.locator('.cal-carte[data-id="1"]');
    assert.equal(await carte.getAttribute('draggable'), null);
    assert.match(await carte.getAttribute('title'), /Lecture seule/);
    await carte.click();
    assert.deepEqual(await appels(page, 'ouvrir'), [1]);
  }],
  ['les cartes dans un cadre étroit (700 × 400) : les jours en onglets avec leur nombre, la seule colonne du jour courant ; un onglet change de jour', async ({ ouvrir }) => {
    const page = await ouvrir({ lignes: AGENDA, options: { ...CARTES, barre: false } });
    assert.equal(await page.locator('.cal-cartes-onglets').isVisible(), true);
    assert.deepEqual(await page.locator('.cal-onglet').evaluateAll(es => es.map(e => e.querySelector('.cal-onglet-compte')?.textContent ?? '')), ['3', '1', '1', '1', '', '1', '']);
    assert.equal(await page.locator('.cal-onglet[aria-selected="true"]').getAttribute('data-jour'), '2026-11-03');
    assert.deepEqual(await page.locator('.cal-cartes-col:visible').evaluateAll(es => es.map(e => e.dataset.jour)), ['2026-11-03']);
    assert.ok((await page.locator('.cal-cartes-col:visible').boundingBox()).width > 600, 'la colonne prend toute la largeur');
    await page.locator('.cal-onglet[data-jour="2026-11-02"]').click();
    assert.equal((await appels(page, 'etat')).at(-1).jourCourant, '2026-11-02');
    assert.equal((await porte(page, 'etat')).vue, 'semaine', 'on reste en Semaine');
    assert.deepEqual(await page.locator('.cal-cartes-col:visible .cal-carte').evaluateAll(es => es.map(e => e.dataset.id)), ['2', '1', '3']);
    const sansWeekEnds = await ouvrir({ lignes: AGENDA, options: { ...CARTES, weekEnds: false, jourCourant: '2026-11-07' } });
    assert.deepEqual(await sansWeekEnds.locator('.cal-cartes-col:visible').evaluateAll(es => es.map(e => e.dataset.jour)), ['2026-11-02'], 'un samedi hors de la Semaine sans week-ends : le lundi');
    assert.deepEqual(page.erreurs, []);
  }],
  ['les onglets au clavier (motif ARIA) : seul l\'onglet courant est sur le chemin de Tab ; → ← Début Fin changent de jour et le focus suit ; rien ne part à l\'hôte', async ({ ouvrir }) => {
    const page = await ouvrir({ lignes: AGENDA, options: { ...CARTES, barre: false } });
    const chemin = () => page.locator('.cal-onglet').evaluateAll(es => es.filter(e => e.tabIndex === 0).map(e => e.dataset.jour));
    assert.deepEqual(await chemin(), ['2026-11-03']);
    await page.locator('.cal-onglet[aria-selected="true"]').focus();
    await page.evaluate(() => { window.touchesHote = []; document.addEventListener('keydown', e => { if (!e.defaultPrevented) window.touchesHote.push(e.key); }); });
    const focus = () => page.evaluate(() => document.activeElement?.matches('.cal-onglet[aria-selected="true"]') ? document.activeElement.dataset.jour : null);
    for (const [touche, jour] of [['ArrowRight', '2026-11-04'], ['ArrowLeft', '2026-11-03'], ['End', '2026-11-08'], ['ArrowRight', '2026-11-02'], ['Home', '2026-11-02']]) {
      await page.keyboard.press(touche);
      assert.equal(await focus(), jour, `${touche} : le focus sur l'onglet choisi`);
      assert.deepEqual(await chemin(), [jour]);
      assert.deepEqual(await page.locator('.cal-cartes-col:visible').evaluateAll(es => es.map(e => e.dataset.jour)), [jour]);
    }
    assert.deepEqual(await page.evaluate(() => window.touchesHote), [], 'les flèches prises par les onglets ne déplacent pas aussi la période de l\'hôte (defaultPrevented)');
    assert.equal((await porte(page, 'etat')).vue, 'semaine');
    assert.deepEqual(page.erreurs, []);
  }],
  ['aucun rôle de tableau hors d\'un tableau (row, columnheader, rowheader, cell, gridcell) : Mois, Semaine, Jour, cartes, Année, Liste', async ({ ouvrir }) => {
    const fautes = page => page.evaluate(() => [...document.querySelectorAll('[role="row"],[role="columnheader"],[role="rowheader"],[role="cell"],[role="gridcell"]')]
      .filter(e => !e.closest('[role="grid"],[role="table"],[role="treegrid"],table')).map(e => `${e.tagName.toLowerCase()}.${e.className} [${e.getAttribute('role')}]`));
    for (const options of [{ vue: 'mois' }, { vue: 'semaine' }, { vue: 'jour' }, CARTES, { vue: 'annee' }, { vue: 'liste' }]) {
      const page = await ouvrir({ ...LARGE, lignes: AGENDA, options });
      assert.deepEqual(await fautes(page), [], JSON.stringify(options));
    }
  }],
  ['l\'Année : douze mois, le nombre de chacun, les jours teintés, aujourd\'hui cerclé, le mois en cours encadré ; l\'en-tête d\'un mois l\'ouvre en vue Mois', async ({ ouvrir }) => {
    const page = await ouvrir({ ...LARGE, lignes: AGENDA, options: { vue: 'annee', barre: false } });
    assert.equal((await porte(page, 'etat')).titre, '2026');
    assert.deepEqual([(await porte(page, 'etat')).debut, (await porte(page, 'etat')).fin], ['2026-01-01', '2026-12-31']);
    assert.equal(await page.locator('.cal-an-mois').count(), 12);
    assert.deepEqual(await textes(page, '.cal-an-nom'), ['Janvier', 'Février', 'Mars', 'Avril', 'Mai', 'Juin', 'Juillet', 'Août', 'Septembre', 'Octobre', 'Novembre', 'Décembre']);
    assert.deepEqual([await page.locator('.cal-an-mois[data-mois="2026-11"] .cal-an-nombre').innerText(), await page.locator('.cal-an-mois[data-mois="2026-12"] .cal-an-nombre').innerText(), await page.locator('.cal-an-mois[data-mois="2026-01"] .cal-an-nombre').innerText()], ['6', '1', '']);
    const classes = jour => page.locator(`.cal-an-jour[data-jour="${jour}"]`).getAttribute('class');
    assert.match(await classes('2026-11-02'), /cal-an-n2/, 'trois le 2 novembre');
    assert.match(await classes('2026-11-04'), /cal-an-n1/);
    assert.match(await classes('2026-11-06'), /cal-an-n0/);
    assert.match(await classes('2026-11-03'), /cal-an-aujourdhui/);
    assert.equal(await page.locator('.cal-an-courant').getAttribute('data-mois'), '2026-11');
    assert.equal(await page.locator('.cal-an-mois[data-mois="2026-11"] .cal-an-vide').count(), 6, 'le 1er novembre 2026 est un dimanche');
    assert.match(await page.locator('.cal-an-legende').innerText(), /Moins.*Plus.*cliquez un jour pour créer/s);
    await page.locator('.cal-an-mois[data-mois="2026-03"] .cal-an-tete').click();
    assert.deepEqual([(await porte(page, 'etat')).vue, (await porte(page, 'etat')).jourCourant], ['mois', '2026-03-01']);
    assert.deepEqual(page.erreurs, []);
  }],
  ['l\'Année : un clic sur un jour y crée (saisie du module ou bulle de l\'hôte) ; en lecture seule, il l\'ouvre en vue Jour ; une puce du plateau s\'y dépose ; précédent et suivant changent d\'année', async ({ ouvrir }) => {
    const page = await ouvrir({ ...LARGE, lignes: AGENDA, options: { vue: 'annee' } });
    await page.locator('.cal-an-jour[data-jour="2026-06-10"]').click();
    await page.keyboard.type('Pique-nique');
    await page.keyboard.press('Enter');
    assert.deepEqual(await appels(page, 'ajouter'), [{ debut: '2026-06-10', titre: 'Pique-nique' }]);
    await page.locator('.cal-plateau-bouton').click();
    await page.dragAndDrop('.cal-puce[data-id="8"]', '.cal-an-jour[data-jour="2026-09-15"]');
    assert.deepEqual(await appels(page, 'deplacer'), [{ id: 8, debut: '2026-09-15', fin: '2026-09-15' }]);
    assert.equal((await porte(page, 'naviguer', 1)).titre, '2027');
    assert.equal(await page.locator('.cal-an-jour[data-jour="2027-02-28"]').count(), 1);
    const hote = await ouvrir({ ...LARGE, lignes: AGENDA, options: { vue: 'annee', saisie: 'hote' } });
    await hote.locator('.cal-an-jour[data-jour="2026-06-10"]').click();
    assert.deepEqual(await appels(hote, 'creer'), [{ debut: '2026-06-10', fin: '2026-06-10' }]);
    assert.ok(await derniereAncre(hote, '.cal-an-jour.cal-en-creation'));
    const lecture = await ouvrir({ ...LARGE, lignes: AGENDA, options: { vue: 'annee', lectureSeule: true } });
    assert.match(await lecture.locator('.cal-an-legende').innerText(), /cliquez un jour pour l'ouvrir/);
    await lecture.locator('.cal-an-jour[data-jour="2026-06-10"]').click();
    assert.deepEqual([(await porte(lecture, 'etat')).vue, (await porte(lecture, 'etat')).jourCourant], ['jour', '2026-06-10']);
  }],
  ['la Liste : à partir du lundi de la semaine, par jour ; l\'affiche dit la catégorie et l\'heure, la carte le titre, le lieu et le statut ; une carte s\'ouvre, un jour crée', async ({ ouvrir }) => {
    const page = await ouvrir({ ...LARGE, lignes: AGENDA, options: { vue: 'liste', barre: false, formatHeure: 'lisible', jourCourant: '2026-11-04' } });
    const etat = await porte(page, 'etat');
    assert.deepEqual([etat.titre, etat.debut, etat.fin], ['À partir du 2 novembre 2026', '2026-11-02', '2026-11-02']);
    assert.deepEqual(await page.locator('.cal-agenda-jour').evaluateAll(es => es.map(e => e.dataset.jour)), ['2026-11-02', '2026-11-03', '2026-11-04', '2026-11-07', '2026-12-15']);
    assert.deepEqual(await page.locator('.cal-agenda-jour[data-jour="2026-11-02"] .cal-agenda-carte').evaluateAll(es => es.map(e => e.dataset.id)), ['2', '1', '3']);
    const point = page.locator('.cal-agenda-carte[data-id="1"]');
    assert.deepEqual([await point.locator('.cal-affiche-type').innerText(), await texte(point.locator('.cal-affiche-heure'))], ['RÉUNION', '9 h\njusqu\'à 9 h 30']);
    assert.match(await texte(page.locator('.cal-agenda-carte[data-id="5"] .cal-affiche-heure')), /^14 h\njusqu'au 5 nov\.$/);
    assert.equal(await page.locator('.cal-agenda-carte[data-id="2"] .cal-affiche-heure').innerText(), 'Journée');
    assert.deepEqual([await point.locator('.cal-agenda-titre').innerText(), await point.locator('.cal-agenda-lieu').innerText()], ['Point hebdo', 'Salle Turing']);
    assert.equal(await page.locator('.cal-agenda-carte[data-id="7"] .cal-agenda-statut').innerText(), 'Prévu');
    assert.match(await page.locator('.cal-agenda-jour[data-jour="2026-11-02"] .cal-agenda-date').innerText(), /LUN\s+2\s+nov\. 2026/);
    assert.equal(await page.locator('.cal-agenda-note').innerText(), 'La liste défile en continu');
    await point.click();
    assert.deepEqual(await appels(page, 'ouvrir'), [1]);
    assert.ok(await derniereAncre(page, '.cal-agenda-carte[data-id="1"]'));
    await page.locator('.cal-agenda-jour[data-jour="2026-11-07"] .cal-agenda-date').click();
    await page.keyboard.type('Marché');
    await page.keyboard.press('Enter');
    assert.deepEqual(await appels(page, 'ajouter'), [{ debut: '2026-11-07', titre: 'Marché' }]);
    assert.equal((await porte(page, 'naviguer', 1)).titre, 'À partir du 9 novembre 2026');
    assert.deepEqual(page.erreurs, []);
  }],
  ['la Liste par catégorie : une section par catégorie, celles sans catégorie à la fin ; « Catégorie » grisé quand aucune ligne n\'en a', async ({ ouvrir }) => {
    const page = await ouvrir({ ...LARGE, lignes: AGENDA, options: { vue: 'liste', jourCourant: '2026-11-02' } });
    await page.locator('.cal-agenda-choix[data-groupe="categorie"]').click();
    assert.equal(await page.locator('.cal-agenda-choix[data-groupe="categorie"]').getAttribute('aria-pressed'), 'true');
    assert.deepEqual(await textes(page, '.cal-agenda-groupe-titre'), ['TÂCHE · 1', 'RÉUNION · 2', 'ATELIER · 1', 'SANS CATÉGORIE · 3']);
    await page.locator('.cal-agenda-ligne[data-id="4"]').click();
    assert.deepEqual(await appels(page, 'ouvrir'), [4]);
    await page.locator('.cal-agenda-choix[data-groupe="date"]').click();
    assert.equal(await page.locator('.cal-agenda-groupe').count(), 0);
    const sans = await ouvrir({ ...LARGE, lignes: AGENDA.map(({ categorie, ...reste }) => reste), options: { vue: 'liste', jourCourant: '2026-11-02' } });
    const choix = sans.locator('.cal-agenda-choix[data-groupe="categorie"]');
    assert.deepEqual([await choix.getAttribute('aria-disabled'), await choix.getAttribute('title')], ['true', 'Aucune ligne n\'a de catégorie']);
    await choix.click({ force: true });
    assert.equal(await sans.locator('.cal-agenda-groupe').count(), 0, 'grisé : rien ne change');
  }],
  ['la Liste : les 40 premiers, « Afficher la suite » en ajoute sans perdre la place ; vide, elle le dit', async ({ ouvrir }) => {
    const beaucoup = Array.from({ length: 95 }, (_, i) => ({ id: i + 1, titre: `Revue ${i + 1}`, debut: `2026-11-${String(2 + (i % 28)).padStart(2, '0')}T${String(8 + (i % 9)).padStart(2, '0')}:00` }));
    const page = await ouvrir({ ...LARGE, lignes: beaucoup, options: { vue: 'liste' } });
    assert.equal(await page.locator('.cal-agenda-carte').count(), 40);
    assert.equal(await page.locator('.cal-agenda-note').innerText(), '40 premiers sur 95 · la liste défile en continu');
    const corps = page.locator('.cal-agenda-corps');
    await corps.evaluate(e => { e.scrollTop = e.scrollHeight; });
    const avant = await corps.evaluate(e => e.scrollTop);
    await page.locator('.cal-agenda-suite').click();
    assert.equal(await page.locator('.cal-agenda-carte').count(), 80);
    assert.equal(await corps.evaluate(e => e.scrollTop), avant, 'la liste garde sa place');
    assert.equal(await page.locator('.cal-agenda-suite').innerText(), 'Afficher la suite (15)');
    await page.locator('.cal-agenda-suite').click();
    assert.deepEqual([await page.locator('.cal-agenda-carte').count(), await page.locator('.cal-agenda-suite').count()], [95, 0]);
    const vide = await ouvrir({ ...LARGE, lignes: [], options: { vue: 'liste' } });
    assert.match(await vide.locator('.cal-agenda-vide').innerText(), /Rien à afficher\s+Rien à partir de cette date\./);
  }],
  ['en anglais : les en-têtes, les cartes, l\'Année et la Liste suivent la langue de l\'hôte', async ({ ouvrir }) => {
    const semaine = await ouvrir({ ...LARGE, lignes: AGENDA, options: { ...CARTES, langue: 'en', formatHeure: 'lisible' } });
    assert.deepEqual([await semaine.locator('.cal-cartes-col[data-jour="2026-11-02"] .cal-cartes-nom .cal-long').innerText(), await semaine.locator('.cal-cartes-col[data-jour="2026-11-02"] .cal-cartes-date .cal-long').innerText()], ['MONDAY', 'Nov 2']);
    assert.deepEqual([await semaine.locator('.cal-carte[data-id="2"] .cal-carte-heure').innerText(), await semaine.locator('.cal-cartes-col[data-jour="2026-11-06"] .cal-cartes-note').count()], ['All day', 1]);
    const liste = await ouvrir({ ...LARGE, lignes: AGENDA, options: { vue: 'liste', langue: 'en', formatHeure: 'lisible' } });
    assert.equal((await porte(liste, 'etat')).titre, 'From November 2, 2026');
    assert.equal(await texte(liste.locator('.cal-agenda-carte[data-id="1"] .cal-affiche-heure')), '9 AM\nuntil 9:30 AM');
    const annee = await ouvrir({ ...LARGE, lignes: AGENDA, options: { vue: 'annee', langue: 'en' } });
    assert.equal(await annee.locator('.cal-an-nom').first().innerText(), 'January');
    assert.match(await annee.locator('.cal-an-legende').innerText(), /Less.*More.*click a day to create/s);
  }],
];

// Chaque essai rend sa propre page (les siennes sont fermées à la fin) ; un essai qui échoue dit où, et les suivants se jouent quand même.
export async function vues(env) {
  for (const [nom, essai] of ESSAIS) {
    const ouvertes = [];
    try {
      await essai({ ouvrir: options => ouvrirCalendrier(env, ouvertes, options) });
      check(`calendrier, vues : ${nom}`, true);
    } catch (erreur) {
      check(`calendrier, vues : ${nom}`, false, String(erreur && erreur.message || erreur).slice(0, 700));
    }
    for (const page of ouvertes) await page.context().close();
  }
}
