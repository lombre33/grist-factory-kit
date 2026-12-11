// Les essais du dessin du module graphique (js/graphique/) qui ne comparent rien au code de Grist BI : refus à codes stables, image hors écran (instance et toiles libérées), vue montée (mettre, refus, clic). ECharts est remplacé par un faux qui note ce qu'on lui demande. Repris de Grist BI (dev-tests/test-graphique-dessin.js), qui garde les comparaisons de palettes, de formats et de séries avec son propre code.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { fauxElement, fauxEcharts } from './graphique-faux.mjs';

const charger = (nom) => import(`../js/graphique/${nom}`);

const LIGNES = [
  { Region: 'Nord', Mois: 'Jan', Annee: 2023, Produit: 'A', Montant: 100, Date: '2023-01-15' },
  { Region: 'Nord', Mois: 'Fev', Annee: 2023, Produit: 'B', Montant: 50, Date: '2023-02-10' },
  { Region: 'Sud', Mois: 'Jan', Annee: 2024, Produit: 'A', Montant: 300, Date: '2024-01-05' },
  { Region: 'Sud', Mois: 'Fev', Annee: 2024, Produit: 'B', Montant: 20, Date: '2024-03-20' },
  { Region: 'Est', Mois: 'Jan', Annee: 2024, Produit: 'A', Montant: null, Date: '2024-04-02' },
];
const COLONNES = [
  { id: 'Region', genre: 'text' }, { id: 'Mois', genre: 'text' }, { id: 'Annee', genre: 'number' }, { id: 'Produit', genre: 'text' },
  { id: 'Montant', genre: 'number' }, { id: 'Date', genre: 'date' },
];
const source = (lignes = LIGNES, extra = {}) => ({ lignes, colonnes: COLONNES, reglages: { locale: 'fr-FR', currency: 'EUR' }, ...extra });
const barres = (extra = {}) => ({ type: 'bar', dimension: 'Region', measure: 'Montant', aggFn: 'sum', ...extra });

test('le dessin du module graphique : refus, image hors écran, vue montée', async () => {
  const m = await charger('index.js');
  const { couleursDePalette, PALETTES } = await charger('palettes.js');
  const { creerFormateur, formateurDe, formatOffice } = await charger('nombres.js');
  const { preparer, SEUILS_VOLUME } = await charger('plan.js');
  const { construireOption } = await charger('option.js');
  const { calculerCartesien, avecDerivees } = await charger('serie.js');
  const { THEME_CLAIR, themeComplet } = await charger('habillage.js');
  const theme = THEME_CLAIR;

  // --- Refus à codes stables ---------------------------------------------------------------------------------------------------
  {
    const refus = (def, src = source(), langue = 'fr') => preparer(def, src, langue);
    assert.strictEqual(refus(null).raison, 'invalide');
    assert.strictEqual(refus({ v: 1, type: 'bar' }).raison, 'v1');
    assert.strictEqual(refus({ v: 3, type: 'bar' }).raison, 'invalide');
    assert.strictEqual(refus({ v: 3, type: 'bar' }).detail, 'version');
    assert.strictEqual(refus(barres({ aggFn: 'median' })).raison, 'invalide', 'agrégat inconnu : jamais lu comme une somme');
    assert.deepStrictEqual(refus({ type: 'treemap', dimension: 'Region', measure: 'Montant', aggFn: 'sum' }), { ok: false, raison: 'dessin', detail: 'forme', forme: 'treemap' }, 'forme pas encore dessinée');
    assert.strictEqual(refus({ type: 'hologramme' }).raison, 'dessin', 'forme inconnue');
    assert.deepStrictEqual(refus(barres({ measureMode: 'ytd' })), { ok: false, raison: 'dessin', detail: 'reglage', champ: 'measureMode' }, 'ce qui change le sens n\'est pas dessiné de travers');
    assert.strictEqual(refus(barres({ stacked: true, stackPercent: true })).champ, 'stackPercent');
    assert.strictEqual(refus(barres({ seriesColumn: 'Produit', smallMultiples: true })).champ, 'smallMultiples');
    assert.strictEqual(refus({ type: 'bar', measure: 'Montant', aggFn: 'sum' }).champ, 'dimension');
    assert.strictEqual(refus({ type: 'bar', dimension: 'Region', aggFn: 'sum' }).champ, 'measure');
    assert.strictEqual(refus({ type: 'bar', dimension: 'Region', aggFn: 'count' }).ok, true, 'compter les lignes n\'exige aucune mesure');
    assert.strictEqual(refus(barres(), { lignes: [], colonnes: COLONNES }).raison, 'vide', 'aucune ligne : jamais un cadre blanc');
    assert.strictEqual(refus(barres(), null).raison, 'invalide');
    assert.strictEqual(refus(barres(), { lignes: 'x' }).raison, 'invalide');
    assert.deepStrictEqual(refus(barres({ dimension: 'Inconnue' })), { ok: false, raison: 'colonne', colonne: 'Inconnue', detail: 'absente' });
    assert.deepStrictEqual(refus(barres({ measure: 'Region' })), { ok: false, raison: 'colonne', colonne: 'Region', detail: 'genre' }, 'sommer du texte ne donne pas 0 en silence');
    assert.strictEqual(refus(barres({ measure: 'Region', aggFn: 'count' })).ok, true, 'compter n\'exige pas de nombre');
    assert.deepStrictEqual(refus(barres({ dimension: 'Clients.Nom' })), { ok: false, raison: 'colonne', colonne: 'Clients.Nom', detail: 'jointure' });
    assert.strictEqual(refus(barres({ dimension: 'Date.Annee' })).ok, true, 'une dérivée se lit sur sa colonne de dates');
    assert.strictEqual(refus(barres({ dimension: 'Region.Annee' })).raison, 'colonne', 'une dérivée dont la colonne n\'est pas une date');
    assert.deepStrictEqual(refus(barres(), { lignes: LIGNES }).ok, true, 'colonnes facultatif : la première ligne dit ce qui existe');
    assert.strictEqual(refus(barres({ dimension: 'Zzz' }), { lignes: LIGNES }).raison, 'colonne');
    assert.strictEqual(refus(barres({ measure: 'Region' }), { lignes: LIGNES }).ok, true, 'sans colonnes, pas de contrôle de genre (le calcul ignore ce qui n\'est pas un nombre)');
    // Le volume.
    const avant = { ...SEUILS_VOLUME };
    try {
      SEUILS_VOLUME.plafond = 4;
      assert.deepStrictEqual(refus(barres()), { ok: false, raison: 'volume', detail: 'lignes', nombre: 5, plafond: 4 });
      SEUILS_VOLUME.plafond = 1000;
      SEUILS_VOLUME.echantillon = 3;
      const lignes = Array.from({ length: 10 }, (_, i) => ({ Region: `R${i}`, Montant: i, Date: `2024-01-${String(i + 1).padStart(2, '0')}` }));
      const echantillonne = refus({ type: 'line', dimension: 'Date', measure: 'Montant', aggFn: 'none' }, { lignes });
      assert.deepStrictEqual(echantillonne.echantillon, { sur: 10, tires: 3 }, 'l\'échantillon est DIT');
      assert.deepStrictEqual(echantillonne.ordre, [0, 5, 9], 'régulier, premier et dernier compris');
      assert.strictEqual(refus(barres(), { lignes }).echantillon, undefined, 'une agrégation n\'est jamais échantillonnée : le coût suit les catégories');
      assert.strictEqual(refus({ type: 'line', dimension: 'Date', measure: 'Montant', aggFn: 'none' }, { lignes: lignes.slice(0, 3) }).echantillon, undefined, 'sous le seuil : tout est tracé');
      // Trop de catégories ou de parts : refus, jamais un éditeur figé.
      SEUILS_VOLUME.echantillon = 1000;
      SEUILS_VOLUME.categories = 4;
      assert.deepStrictEqual(refus(barres({ dimension: 'Region' }), { lignes }), { ok: false, raison: 'volume', detail: 'categories', nombre: 10, plafond: 4 });
      assert.strictEqual(refus({ type: 'pie', dimension: 'Region', measure: 'Montant', aggFn: 'sum' }, { lignes }).ok, true, 'un camembert a son propre plafond');
      SEUILS_VOLUME.secteurs = 9;
      assert.deepStrictEqual(refus({ type: 'pie', dimension: 'Region', measure: 'Montant', aggFn: 'sum' }, { lignes }), { ok: false, raison: 'volume', detail: 'secteurs', nombre: 10, plafond: 9 });
      SEUILS_VOLUME.categories = 50000;
    } finally { Object.assign(SEUILS_VOLUME, avant); }
    assert.deepStrictEqual(refus(barres({ refLine: 'average', valueLabels: true })).nonDessines, ['refLine', 'valueLabels'], 'les réglages d\'aspect pas encore dessinés sont dits');
    assert.deepStrictEqual(refus(barres()).nonDessines, []);
  }

  // --- Image hors écran ----------------------------------------------------------------------------------------------------------
  {
    const echarts = fauxEcharts();
    const g = m.creerGraphique({ echarts, langue: 'fr', theme: { texte: '#ffffff', texteDiscret: '#aaaaaa', fond: '#000000', grille: '#333333' } });
    assert.deepStrictEqual(g.formes, ['bar', 'line', 'pie', 'scatter', 'combo', 'funnel', 'waterfall', 'histogram', 'radar']);
    const element = fauxElement();
    const toiles = element.canvases.slice();
    const r = g.image(barres(), source(), { largeur: 480, hauteur: 300, ratio: 3, element });
    assert.strictEqual(r.ok, true);
    assert.strictEqual(r.url, 'data:image/png;base64,TOILE');
    assert.deepStrictEqual([r.largeur, r.hauteur, r.ratio], [480, 300, 3]);
    const instance = echarts.journal.instances[0];
    assert.deepStrictEqual(instance.opts, { renderer: 'canvas', width: 480, height: 300, devicePixelRatio: 3 }, 'taille donnée à ECharts : un élément détaché n\'a pas de taille');
    assert.strictEqual(instance.option.animation, false);
    assert.strictEqual(instance.disposes, 1, 'l\'instance est libérée');
    assert.ok(toiles.every((t) => t.width === 0 && t.height === 0), 'les toiles de l\'instance sont ramenées à zéro');
    assert.ok(echarts.journal.rendus.every((t) => t.width === 0 && t.height === 0), 'la toile du PNG aussi');
    assert.deepStrictEqual([echarts.journal.rendus[0].options.pixelRatio, echarts.journal.rendus[0].options.backgroundColor], [3, '#ffffff'], 'l\'image prend le thème CLAIR, jamais celui de l\'écran, et son fond');
    // Le thème de l'image, quand l'hôte le donne ; l'élément se réutilise (jeté ou non).
    const r2 = g.image(barres(), source(), { largeur: 200, hauteur: 100, ratio: 1, element, theme: { texte: '#111111', texteDiscret: '#222222', fond: '#fafafa', grille: '#dddddd' } });
    assert.strictEqual(r2.ok, true);
    assert.strictEqual(echarts.journal.rendus[1].options.backgroundColor, '#fafafa');
    // Défauts de taille et repli sans renderToCanvas.
    const sans = fauxEcharts();
    const initSans = sans.init;
    sans.init = (...a) => { const i = initSans(...a); delete i.renderToCanvas; return i; };
    const r3 = m.creerGraphique({ echarts: sans }).image(barres(), source(), { element: fauxElement() });
    assert.deepStrictEqual([r3.ok, r3.url, r3.largeur, r3.hauteur, r3.ratio], [true, 'data:image/png;base64,ECRAN', 480, 300, 2], 'sans renderToCanvas : getDataURL ; tailles par défaut');
    assert.strictEqual(sans.journal.instances[0].dernierGetDataURL.backgroundColor, '#ffffff');
    // Refus : rien n'est initialisé quand le plan est refusé ; l'élément manque ; la taille est déraisonnable ; le moteur manque ou échoue.
    const compte = echarts.journal.inits.length;
    assert.strictEqual(g.image(barres(), source([]), { element: fauxElement() }).raison, 'vide');
    assert.strictEqual(g.image({ type: 'treemap' }, source(), { element: fauxElement() }).raison, 'dessin');
    assert.strictEqual(echarts.journal.inits.length, compte, 'un plan refusé ne crée aucune instance');
    assert.strictEqual(g.image(barres(), source(), {}).raison, 'element');
    assert.strictEqual(g.image(barres(), source()).raison, 'element');
    for (const taille of [{ largeur: 0 }, { largeur: 10 }, { largeur: 5000 }, { hauteur: 1.5 }, { ratio: 0 }, { ratio: 9 }, { largeur: 4000, hauteur: 4000, ratio: 4 }, { largeur: '480' }, { ratio: NaN }]) {
      assert.deepStrictEqual(g.image(barres(), source(), { element: fauxElement(), ...taille }), { ok: false, raison: 'invalide', detail: 'taille' }, JSON.stringify(taille));
    }
    assert.strictEqual(m.creerGraphique({}).image(barres(), source(), { element: fauxElement() }).raison, 'moteur');
    assert.strictEqual(m.creerGraphique({ echarts: {} }).image(barres(), source(), { element: fauxElement() }).raison, 'moteur');
    const panne = fauxEcharts({ initEchoue: true });
    assert.strictEqual(m.creerGraphique({ echarts: panne }).image(barres(), source(), { element: fauxElement() }).raison, 'moteur');
    // Une panne en cours de dessin libère quand même : 500 appels de suite ne fuient pas.
    const cassee = fauxEcharts({ setOptionEchoue: true });
    const elementCasse = fauxElement();
    const echec = m.creerGraphique({ echarts: cassee }).image(barres(), source(), { element: elementCasse });
    assert.deepStrictEqual([echec.ok, echec.raison, cassee.journal.instances[0].disposes], [false, 'moteur', 1], 'setOption lève : l\'instance est libérée');
    assert.strictEqual(elementCasse.instance, null);
    const serie = fauxEcharts();
    const gs = m.creerGraphique({ echarts: serie });
    for (let i = 0; i < 500; i += 1) assert.strictEqual(gs.image(barres(), source(), { element: fauxElement() }).ok, true);
    assert.strictEqual(serie.journal.instances.length, 500);
    assert.ok(serie.journal.instances.every((i) => i.disposes === 1), '500 images : chaque instance libérée une fois, aucune gardée');
    // Les mentions : échantillon et réglages non dessinés arrivent avec l'image.
    assert.deepStrictEqual(g.image(barres({ refLine: 'average' }), source(), { element: fauxElement() }).nonDessines, ['refLine']);
  }

  // --- La vue montée --------------------------------------------------------------------------------------------------------------
  {
    const echarts = fauxEcharts();
    const g = m.creerGraphique({ echarts, langue: 'fr' });
    const element = fauxElement();
    assert.strictEqual(g.monter(element, { definition: barres(), source: source([]) }).raison, 'vide');
    assert.strictEqual(echarts.journal.inits.length, 0, 'un refus ne crée aucune instance');
    assert.strictEqual(g.monter(null, { definition: barres(), source: source() }).raison, 'element');
    assert.strictEqual(m.creerGraphique({}).monter(element, { definition: barres(), source: source() }).raison, 'moteur');
    const echecInit = m.creerGraphique({ echarts: fauxEcharts({ initEchoue: true }) }).monter(element, { definition: barres(), source: source() });
    assert.strictEqual(echecInit.raison, 'moteur');
    const monte = g.monter(element, { definition: barres(), source: source() });
    assert.strictEqual(monte.ok, true);
    const { vue } = monte;
    const instance = echarts.journal.instances[0];
    assert.strictEqual(instance.options.length, 1);
    assert.strictEqual(instance.options[0][1], true, 'setOption remplace (notMerge)');
    // `mettre` à arguments identiques ne redessine rien ; une nouvelle référence redessine.
    const def = barres();
    const src = source();
    assert.strictEqual(vue.mettre({ definition: def, source: src }).ok, true);
    const apres = instance.options.length;
    assert.strictEqual(vue.mettre({ definition: def, source: src }).ok, true);
    assert.strictEqual(vue.mettre({}).ok, true);
    assert.strictEqual(vue.mettre().ok, true);
    assert.strictEqual(instance.options.length, apres, 'arguments identiques : rien n\'est redessiné');
    vue.mettre({ source: { ...src, lignes: src.lignes.slice() } });
    assert.strictEqual(instance.options.length, apres + 1, 'un nouveau tableau de lignes redessine');
    vue.mettre({ theme: { texte: '#ffffff', texteDiscret: '#aaaaaa', fond: '#000000', grille: '#333333' } });
    assert.strictEqual(instance.option.tooltip.backgroundColor, '#000000', 'le thème change');
    vue.mettre({ langue: 'en' });
    assert.strictEqual(instance.options.length, apres + 3);
    // Un refus efface le dessin.
    const nonDessinee = { type: 'treemap' };
    const refuse = vue.mettre({ definition: nonDessinee });
    assert.strictEqual(refuse.raison, 'dessin');
    assert.strictEqual(instance.clears, 1);
    assert.strictEqual(instance.option, null, 'jamais un ancien dessin sous un refus');
    assert.strictEqual(vue.mettre({ definition: nonDessinee }).raison, 'dessin', 'le même refus se répète sans effacer de nouveau');
    assert.strictEqual(instance.clears, 1);
    assert.strictEqual(vue.mettre({ definition: barres() }).ok, true);
    assert.ok(instance.option, 'redessiné après un refus');
    // Un clic donne les rangs de LA SOURCE.
    const recus = [];
    const arreter = vue.surMarque((marque) => recus.push(marque));
    vue.mettre({ definition: barres({ seriesColumn: 'Produit' }) });
    instance.handlers.click({ componentType: 'series', dataIndex: 1, seriesIndex: 1, seriesName: 'B', value: 20 });
    assert.deepStrictEqual(recus.pop(), { rangs: [3], categorie: 'Sud', valeur: 20, serie: 'B' }, 'catégorie Sud, série B : la ligne 3');
    vue.mettre({ definition: barres() });
    instance.handlers.click({ componentType: 'series', dataIndex: 0, seriesIndex: 0, value: 150 });
    assert.deepStrictEqual(recus.pop(), { rangs: [0, 1], categorie: 'Nord', valeur: 150 }, 'toutes les lignes de la catégorie');
    instance.handlers.click({ componentType: 'title' });
    assert.strictEqual(recus.length, 0, 'un clic hors d\'une marque n\'est pas une marque');
    arreter();
    instance.handlers.click({ componentType: 'series', dataIndex: 0, seriesIndex: 0, value: 150 });
    assert.strictEqual(recus.length, 0, 'se désabonner');
    assert.strictEqual(typeof vue.surMarque(null), 'function');
    // Rangs d'une courbe « un point par ligne » échantillonnée : ceux de la source.
    const avantSeuil = { ...SEUILS_VOLUME };
    try {
      SEUILS_VOLUME.echantillon = 3;
      const lignes = Array.from({ length: 10 }, (_, i) => ({ Region: `R${i}`, Montant: i, Date: `2024-01-${String(i + 1).padStart(2, '0')}` }));
      const el2 = fauxElement();
      const e2 = fauxEcharts();
      const { vue: v2, echantillon } = m.creerGraphique({ echarts: e2 }).monter(el2, { definition: { type: 'line', dimension: 'Date', measure: 'Montant', aggFn: 'none' }, source: { lignes } });
      assert.deepStrictEqual(echantillon, { sur: 10, tires: 3 });
      const suite = [];
      v2.surMarque((marque) => suite.push(marque.rangs));
      e2.journal.instances[0].handlers.click({ componentType: 'series', dataIndex: 1, seriesIndex: 0, value: 5 });
      assert.deepStrictEqual(suite, [[5]], 'la 2e marque de l\'échantillon est la ligne 5 de la source');
      v2.detruire();
    } finally { Object.assign(SEUILS_VOLUME, avantSeuil); }
    // Redimensionner, image de l'écran, modèle, destruction.
    assert.strictEqual(vue.redimensionner().ok, true);
    assert.strictEqual(instance.resizes, 1);
    const avantLargeur = instance.options.length;
    instance.largeur = 800;
    vue.redimensionner();
    assert.strictEqual(instance.options.length, avantLargeur + 1, 'un changement de largeur reconstruit l\'option (largeur des noms de catégorie)');
    const png = vue.image({ ratio: 3 });
    assert.deepStrictEqual([png.ok, png.url, png.largeur, png.hauteur, png.ratio], [true, 'data:image/png;base64,ECRAN', 800, 300, 3]);
    assert.strictEqual(vue.image().ratio, 2);
    assert.strictEqual(vue.modeleOffice().modele.type, 'bar');
    assert.deepStrictEqual(vue.detruire(), { ok: true });
    assert.strictEqual(instance.disposes, 1);
    assert.ok(element.canvases.every((t) => t.width === 0 && t.height === 0), 'toiles à zéro à la destruction');
    assert.deepStrictEqual(vue.detruire(), { ok: true }, 'idempotent');
    assert.strictEqual(instance.disposes, 1);
    for (const appel of [() => vue.mettre({ source: src }), () => vue.redimensionner(), () => vue.image()]) assert.deepStrictEqual(appel(), { ok: false, raison: 'invalide', detail: 'detruite' });
    assert.strictEqual(instance.handlers.click, undefined, 'plus d\'écouteur');
    // Une vue qui refuse dès le montage, puis qui reçoit des lignes.
  }

});
