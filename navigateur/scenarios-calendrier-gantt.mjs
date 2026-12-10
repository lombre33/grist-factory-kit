// La vue Gantt (correctif 0006, idée du porteur de Calendrier+ du 02/12/2026), dans un vrai navigateur (Chromium, Playwright) : les jours du mois en colonnes, une barre par événement
// à sa place, les groupes par catégorie, aujourd'hui et les week-ends, ouvrir (clic, Entrée), glisser sur un autre jour, Alt + ← / → au clavier, refus de l'hôte, lecture seule,
// le panneau de 700 × 400 qui défile, l'anglais. Demande de Calendar+. Demande du porteur du 10/12/2026 : le titre en entier à côté d'une barre trop courte, et des poignées à chaque bout
// pour changer le début ou la fin (souris, clavier, refus de l'hôte, lecture seule).
import assert from 'node:assert/strict';
import { check } from './aide.mjs';
import { ouvrirCalendrier } from './scenarios-calendrier-gestes.mjs';

const appels = (page, nom) => page.evaluate(n => kit.appels.filter(a => a.nom === n).map(a => a.valeur), nom);
const porte = (page, nom, ...args) => page.evaluate(([n, a]) => kit.calendrier[n](...a), [nom, args]);
const LARGE = { largeur: 1200, hauteur: 640 };

// Novembre 2026 (aujourd'hui : mardi 3).
export const PROJET = [
  { id: 1, titre: 'Cadrage', debut: '2026-11-02', fin: '2026-11-06', categorie: 'Projet', couleur: { fond: '#dff5e8', texte: '#146c48' } },
  { id: 2, titre: 'Rédaction', debut: '2026-11-09', fin: '2026-11-20', categorie: 'Projet' },
  { id: 3, titre: 'Comité', debut: '2026-11-12T14:00', fin: '2026-11-12T16:00', categorie: 'Réunion' },
  { id: 4, titre: 'Long chantier', debut: '2026-10-20', fin: '2026-12-10' },
  { id: 5, titre: 'Décembre', debut: '2026-12-02' },
  { id: 6, titre: 'À planifier', categorie: 'Projet' },
];
const GANTT = { vue: 'gantt', barre: false };

const ESSAIS = [
  ['le Gantt : trente colonnes pour novembre, une ligne par événement du mois, groupées par catégorie, chaque barre sous ses jours', async ({ ouvrir }) => {
    const page = await ouvrir({ ...LARGE, lignes: PROJET, options: GANTT });
    assert.ok((await porte(page, 'etat')).vues.includes('gantt'));
    assert.equal((await porte(page, 'etat')).titre, 'Novembre 2026');
    assert.equal(await page.locator('.cal-gantt-jour').count(), 30);
    assert.equal(await page.locator('.cal-gantt-entete').getAttribute('aria-hidden'), 'true', 'les barres disent leurs dates : l\'en-tête est caché des lecteurs d\'écran');
    assert.deepEqual(await page.locator('.cal-gantt-groupe').allInnerTexts(), ['Projet\n2', 'Réunion\n1', 'Sans catégorie\n1']);
    assert.deepEqual(await page.locator('.cal-gantt-nom').allInnerTexts(), ['Cadrage', 'Rédaction', 'Comité', 'Long chantier']);
    const barre = await page.locator('.cal-gantt-barre[data-id="2"]').boundingBox();
    const [du, au] = [await page.locator('.cal-gantt-jour[data-jour="2026-11-09"]').boundingBox(), await page.locator('.cal-gantt-jour[data-jour="2026-11-20"]').boundingBox()];
    assert.ok(Math.abs(barre.x - du.x) < 4 && Math.abs(barre.x + barre.width - (au.x + au.width)) < 4, JSON.stringify({ barre, du, au }));
    const long = page.locator('.cal-gantt-barre[data-id="4"]');
    assert.match(await long.getAttribute('class'), /cal-evt-avant/);
    assert.match(await long.getAttribute('class'), /cal-evt-apres/);
    assert.equal(await page.locator('.cal-gantt-barre[data-id="2"]').getAttribute('aria-label'), 'Rédaction · lundi 9 novembre 2026 → vendredi 20 novembre 2026');
    assert.equal(await page.locator('.cal-gantt-jour.cal-gantt-aujourdhui').getAttribute('data-jour'), '2026-11-03');
    assert.equal(await page.locator('.cal-gantt-jour.cal-gantt-we').count(), 9, 'neuf jours de week-end en novembre 2026');
    const fond = await page.locator('.cal-gantt-barre[data-id="1"]').evaluate(e => getComputedStyle(e).backgroundColor);
    assert.equal(fond, 'rgb(223, 245, 232)', 'la couleur de l\'hôte');
    assert.deepEqual(page.erreurs, []);
  }],
  ['ouvrir une barre au clic ou à Entrée donne son ancre ; naviguer change de mois', async ({ ouvrir }) => {
    const page = await ouvrir({ ...LARGE, lignes: PROJET, options: GANTT });
    await page.locator('.cal-gantt-barre[data-id="3"]').click();
    await page.locator('.cal-gantt-barre[data-id="1"]').focus();
    await page.keyboard.press('Enter');
    assert.deepEqual(await appels(page, 'ouvrir'), [3, 1]);
    assert.equal(await page.evaluate(() => kit.ancres.at(-1).matches('.cal-gantt-barre[data-id="1"]')), true);
    await porte(page, 'naviguer', 1);
    assert.equal(await page.locator('.cal-gantt-jour').count(), 31);
    assert.deepEqual(await page.locator('.cal-gantt-nom').allInnerTexts(), ['Long chantier', 'Décembre']);
  }],
  ['glisser une barre la déplace d\'autant de jours, durée gardée ; Alt + → et Alt + ← la décalent d\'un jour, le clavier reste sur elle', async ({ ouvrir }) => {
    const page = await ouvrir({ ...LARGE, lignes: PROJET, options: GANTT });
    const barre = page.locator('.cal-gantt-barre[data-id="1"]');
    const boite = await barre.boundingBox();
    const cible = await page.locator('.cal-gantt-ligne[data-id="1"] .cal-gantt-case[data-jour="2026-11-11"]').boundingBox();
    // On saisit la barre dans sa première colonne, hors de ses poignées (8 px à chaque bout : un geste sur elles change le début ou la fin).
    await page.dragAndDrop('.cal-gantt-barre[data-id="1"]', '.cal-gantt-ligne[data-id="1"] .cal-gantt-piste', {
      sourcePosition: { x: 20, y: boite.height / 2 }, targetPosition: { x: cible.x - (await page.locator('.cal-gantt-ligne[data-id="1"] .cal-gantt-piste').boundingBox()).x + cible.width / 2, y: 10 },
    });
    assert.deepEqual(await appels(page, 'deplacer'), [{ id: 1, debut: '2026-11-11', fin: '2026-11-15' }]);
    const autre = await ouvrir({ ...LARGE, lignes: PROJET, options: GANTT });
    await autre.locator('.cal-gantt-barre[data-id="3"]').focus();
    await autre.keyboard.press('Alt+ArrowRight');
    await autre.keyboard.press('Alt+ArrowLeft');
    assert.deepEqual(await appels(autre, 'deplacer'), [{ id: 3, debut: '2026-11-13T14:00', fin: '2026-11-13T16:00' }, { id: 3, debut: '2026-11-12T14:00', fin: '2026-11-12T16:00' }]);
    assert.equal(await autre.evaluate(() => document.activeElement.dataset.id), '3', 'le clavier reste sur la barre');
  }],
  ['un déplacement refusé par l\'hôte ramène la barre ; en lecture seule, ni glisser ni Alt + flèche', async ({ ouvrir }) => {
    const page = await ouvrir({ ...LARGE, lignes: PROJET, options: GANTT });
    await page.evaluate(() => { kit.reponse = 'refus'; });
    await page.locator('.cal-gantt-barre[data-id="2"]').focus();
    await page.keyboard.press('Alt+ArrowRight');
    await page.waitForFunction(() => kit.appels.some(a => a.nom === 'deplacer'));
    await page.waitForFunction(() => getComputedStyle(document.querySelector('.cal-gantt-barre[data-id="2"]')).getPropertyValue('--cal-col').trim() === '9');
    const lecture = await ouvrir({ ...LARGE, lignes: PROJET, options: { ...GANTT, lectureSeule: true } });
    const barre = lecture.locator('.cal-gantt-barre[data-id="2"]');
    assert.equal(await barre.getAttribute('draggable'), null);
    assert.match(await barre.getAttribute('class'), /cal-grise/);
    await barre.focus();
    await lecture.keyboard.press('Alt+ArrowRight');
    assert.deepEqual(await appels(lecture, 'deplacer'), []);
  }],
  ['700 × 400 : le Gantt défile dans les deux sens, les titres restent collés à gauche et l\'en-tête en haut ; un mois vide le dit', async ({ ouvrir }) => {
    const beaucoup = Array.from({ length: 30 }, (_, i) => ({ id: i + 1, titre: `Tâche ${i + 1}`, debut: `2026-11-${String(i + 1).padStart(2, '0')}` }));
    const page = await ouvrir({ lignes: beaucoup, options: GANTT });
    const defile = page.locator('.cal-gantt');
    const tailles = await defile.evaluate(e => ({ largeur: e.scrollWidth > e.clientWidth, hauteur: e.scrollHeight > e.clientHeight }));
    assert.deepEqual(tailles, { largeur: true, hauteur: true });
    await defile.evaluate(e => { e.scrollLeft = 300; e.scrollTop = 200; });
    const [nom, cadre, entete] = [await page.locator('.cal-gantt-nom').nth(10).boundingBox(), await defile.boundingBox(), await page.locator('.cal-gantt-entete').boundingBox()];
    assert.ok(Math.abs(nom.x - cadre.x) < 2, 'le titre reste au bord gauche');
    assert.ok(Math.abs(entete.y - cadre.y) < 2, 'l\'en-tête reste en haut');
    const dessus = await page.evaluate(([x, y]) => document.elementFromPoint(x, y).closest('.cal-gantt-entete, .cal-gantt-nom')?.className, [cadre.x + 10, entete.y + 5]);
    assert.equal(dessus, 'cal-gantt-entete', 'l\'en-tête passe par-dessus les titres en défilant');
    const vide = await ouvrir({ lignes: [], options: GANTT });
    assert.equal(await vide.locator('.cal-gantt-vide').innerText(), 'Rien ce mois-ci.');
  }],
  ['en anglais : le coin, les initiales des jours et le mois vide suivent la langue de l\'hôte', async ({ ouvrir }) => {
    const page = await ouvrir({ ...LARGE, lignes: PROJET, options: { ...GANTT, langue: 'en' } });
    assert.equal(await page.locator('.cal-gantt-coin').innerText(), 'Event');
    assert.equal(await page.locator('.cal-gantt-jour[data-jour="2026-11-02"] .cal-gantt-initiale').innerText(), 'M');
    assert.equal((await porte(page, 'etat')).titre, 'November 2026');
  }],
];

// Les colonnes (depuis 1) que couvre une barre, lues dans ses variables : celles que la feuille et le geste posent.
const colonnes = (page, id) => page.locator(`.cal-gantt-barre[data-id="${id}"]`).evaluate(e => ({ col: Number(e.style.getPropertyValue('--cal-col')), span: Number(e.style.getPropertyValue('--cal-span')) }));
// Le centre horizontal d'un jour dans la ligne d'un événement.
const centreDuJour = async (page, id, jour) => { const c = await page.locator(`.cal-gantt-ligne[data-id="${id}"] .cal-gantt-case[data-jour="${jour}"]`).boundingBox(); return { x: c.x + c.width / 2, y: c.y + c.height / 2 }; };
// Tirer la poignée d'un bord jusqu'au jour donné, à la vraie souris ; `lacher: false` garde le bouton enfoncé (pour voir la barre suivre).
async function tirer(page, id, bord, jour, { lacher = true } = {}) {
  const poignee = await page.locator(`.cal-gantt-barre[data-id="${id}"] .cal-gantt-poignee-${bord}`).boundingBox();
  const cible = await centreDuJour(page, id, jour);
  await page.mouse.move(poignee.x + poignee.width / 2, poignee.y + poignee.height / 2);
  await page.mouse.down();
  await page.mouse.move(cible.x, cible.y, { steps: 6 });
  if (lacher) await page.mouse.up();
}
const ETIQUETTES = [
  { id: 11, titre: 'Atelier de restitution des travaux', debut: '2026-11-10' },
  { id: 12, titre: 'Fin de mois : bilan et perspectives de l\'équipe', debut: '2026-11-30' },
  { id: 13, titre: 'Rédaction', debut: '2026-11-09', fin: '2026-11-20' },
  { id: 14, titre: 'Comité de pilotage', debut: '2026-11-03', fin: '2026-11-06' },
];

const ESSAIS_BORDS = [
  ['le titre d\'une barre trop courte se pose en entier à côté d\'elle (à droite, ou à gauche au bout du mois) ; une barre qui le porte garde le sien', async ({ ouvrir }) => {
    const page = await ouvrir({ ...LARGE, lignes: ETIQUETTES, options: GANTT });
    const etiquette = id => page.locator(`.cal-gantt-ligne[data-id="${id}"] .cal-gantt-etiquette`);
    const barre = id => page.locator(`.cal-gantt-barre[data-id="${id}"]`);
    assert.equal(await etiquette(11).isVisible(), true);
    assert.equal(await etiquette(11).innerText(), 'Atelier de restitution des travaux');
    assert.equal(await etiquette(11).evaluate(e => e.scrollWidth <= e.clientWidth), true, 'le titre n\'est pas coupé : la place est libre');
    const [b, e] = [await barre(11).boundingBox(), await etiquette(11).boundingBox()];
    assert.ok(e.x >= b.x + b.width - 1, `à droite de la barre : ${JSON.stringify({ b, e })}`);
    assert.equal(await barre(11).evaluate(x => getComputedStyle(x).color), 'rgba(0, 0, 0, 0)', 'le titre de la barre, trop court, est ôté de la vue');
    assert.equal(await barre(11).getAttribute('aria-label'), 'Atelier de restitution des travaux · mardi 10 novembre 2026', 'les lecteurs d\'écran lisent la barre, pas l\'étiquette');
    assert.equal(await etiquette(11).getAttribute('aria-hidden'), 'true');
    assert.equal(await etiquette(12).isVisible(), true);
    const [fin, g] = [await barre(12).boundingBox(), await etiquette(12).boundingBox()];
    assert.ok(g.x + g.width <= fin.x + 1, `au bout du mois, à gauche de la barre : ${JSON.stringify({ fin, g })}`);
    assert.equal(await etiquette(12).innerText(), 'Fin de mois : bilan et perspectives de l\'équipe');
    assert.equal(await etiquette(13).isVisible(), false, 'douze jours portent « Rédaction » : rien à côté');
    assert.notEqual(await barre(13).evaluate(x => getComputedStyle(x).color), 'rgba(0, 0, 0, 0)');
    assert.deepEqual(page.erreurs, []);
  }],
  ['le titre se repose quand la largeur change, et un clic sur lui ouvre l\'événement comme la barre', async ({ ouvrir }) => {
    const page = await ouvrir({ ...LARGE, lignes: ETIQUETTES, options: GANTT });
    const ligne = page.locator('.cal-gantt-ligne[data-id="14"] .cal-gantt-etiquette');
    assert.equal(await ligne.isVisible(), false, 'à 1200 px, quatre jours portent « Comité de pilotage »');
    await page.evaluate(() => { document.getElementById('cadre').style.width = '600px'; });
    await page.waitForFunction(() => getComputedStyle(document.querySelector('.cal-gantt-ligne[data-id="14"] .cal-gantt-etiquette')).display !== 'none');
    assert.equal(await ligne.innerText(), 'Comité de pilotage');
    await ligne.click();
    assert.deepEqual(await appels(page, 'ouvrir'), [14]);
    assert.equal(await page.evaluate(() => kit.ancres.at(-1).matches('.cal-gantt-barre[data-id="14"]')), true, 'l\'ancre est la barre');
    await page.evaluate(() => { document.getElementById('cadre').style.width = '1200px'; });
    await page.waitForFunction(() => getComputedStyle(document.querySelector('.cal-gantt-ligne[data-id="14"] .cal-gantt-etiquette')).display === 'none');
  }],
  ['700 × 400 : le titre d\'une barre d\'un jour est lisible en entier à côté d\'elle, en français et en anglais', async ({ ouvrir }) => {
    for (const langue of ['fr', 'en']) {
      const page = await ouvrir({ lignes: ETIQUETTES, options: { ...GANTT, langue } });
      const etiquette = page.locator('.cal-gantt-ligne[data-id="11"] .cal-gantt-etiquette');
      assert.equal(await etiquette.isVisible(), true, langue);
      const [e, cadre] = [await etiquette.boundingBox(), await page.locator('.cal-gantt').boundingBox()];
      assert.ok(e.x + e.width <= cadre.x + cadre.width + 1 || (await page.locator('.cal-gantt').evaluate(d => d.scrollWidth > d.clientWidth)), langue);
      assert.equal(await etiquette.evaluate(x => x.scrollWidth <= x.clientWidth), true, `${langue} : le titre entier tient dans la piste`);
      assert.deepEqual(page.erreurs, [], langue);
    }
  }],
  ['chaque barre modifiable a une poignée à gauche et à droite, visible sans survol ; aucune sur une barre en lecture seule, ni du côté où l\'événement continue hors du mois', async ({ ouvrir }) => {
    const page = await ouvrir({ ...LARGE, lignes: PROJET, options: GANTT });
    assert.equal(await page.locator('.cal-gantt-barre[data-id="2"] .cal-gantt-poignee').count(), 2);
    for (const bord of ['debut', 'fin']) {
      const boite = await page.locator(`.cal-gantt-barre[data-id="2"] .cal-gantt-poignee-${bord}`).boundingBox();
      assert.ok(boite.width >= 6 && boite.height >= 12, `la poignée ${bord} se saisit : ${JSON.stringify(boite)}`);
      const trait = await page.locator(`.cal-gantt-barre[data-id="2"] .cal-gantt-poignee-${bord}`).evaluate(e => ({ opacite: Number(getComputedStyle(e, '::after').opacity), curseur: getComputedStyle(e).cursor }));
      assert.ok(trait.opacite > 0, 'le trait de la poignée se voit sans survol');
      assert.equal(trait.curseur, 'ew-resize');
    }
    assert.equal(await page.locator('.cal-gantt-barre[data-id="4"] .cal-gantt-poignee').count(), 0, 'début et fin de « Long chantier » sont hors de novembre');
    await porte(page, 'naviguer', 1);
    assert.deepEqual(await page.locator('.cal-gantt-barre[data-id="4"] .cal-gantt-poignee').evaluateAll(l => l.map(e => e.className.replace('cal-gantt-poignee ', ''))), ['cal-gantt-poignee-fin'], 'en décembre : la fin est visible, pas le début');
    const lecture = await ouvrir({ ...LARGE, lignes: PROJET, options: { ...GANTT, lectureSeule: true } });
    assert.equal(await lecture.locator('.cal-gantt-poignee').count(), 0);
  }],
  ['tirer la poignée de droite change la fin ; la barre suit pendant le geste, rien ne s\'ouvre, le début ne bouge pas', async ({ ouvrir }) => {
    const page = await ouvrir({ ...LARGE, lignes: PROJET, options: GANTT });
    await tirer(page, 2, 'fin', '2026-11-24', { lacher: false });
    assert.deepEqual(await colonnes(page, 2), { col: 9, span: 16 }, 'la barre suit le curseur jusqu\'au 24');
    assert.deepEqual(await appels(page, 'deplacer'), [], 'rien n\'est écrit avant le lâcher');
    await page.mouse.up();
    assert.deepEqual(await appels(page, 'deplacer'), [{ id: 2, debut: '2026-11-09', fin: '2026-11-24' }]);
    assert.deepEqual(await colonnes(page, 2), { col: 9, span: 16 });
    assert.deepEqual(await appels(page, 'ouvrir'), [], 'tirer un bord n\'ouvre pas la fiche');
    assert.deepEqual(page.erreurs, []);
  }],
  ['tirer la poignée de gauche change le début ; la fin ne bouge pas', async ({ ouvrir }) => {
    const page = await ouvrir({ ...LARGE, lignes: PROJET, options: GANTT });
    await tirer(page, 1, 'debut', '2026-11-04');
    assert.deepEqual(await appels(page, 'deplacer'), [{ id: 1, debut: '2026-11-04', fin: '2026-11-06' }]);
    assert.deepEqual(await colonnes(page, 1), { col: 4, span: 3 });
    await tirer(page, 2, 'debut', '2026-11-05');
    assert.deepEqual((await appels(page, 'deplacer')).at(-1), { id: 2, debut: '2026-11-05', fin: '2026-11-20' }, 'allonger vers la gauche');
    assert.deepEqual(await appels(page, 'ouvrir'), []);
  }],
  ['un bord ne dépasse pas l\'autre : un événement dure un jour au moins ; une heure est gardée', async ({ ouvrir }) => {
    const page = await ouvrir({ ...LARGE, lignes: PROJET, options: GANTT });
    await tirer(page, 1, 'fin', '2026-11-01');
    assert.deepEqual(await appels(page, 'deplacer'), [{ id: 1, debut: '2026-11-02', fin: '2026-11-02' }], 'la fin s\'arrête au jour du début');
    await tirer(page, 3, 'fin', '2026-11-14');
    assert.deepEqual((await appels(page, 'deplacer')).at(-1), { id: 3, debut: '2026-11-12T14:00', fin: '2026-11-14T16:00' }, 'les heures sont gardées');
  }],
  ['un geste sans mouvement n\'écrit rien : un clic sur une poignée ouvre la fiche comme sur la barre', async ({ ouvrir }) => {
    const page = await ouvrir({ ...LARGE, lignes: PROJET, options: GANTT });
    await page.locator('.cal-gantt-barre[data-id="2"] .cal-gantt-poignee-fin').click();
    assert.deepEqual(await appels(page, 'deplacer'), []);
    assert.deepEqual(await appels(page, 'ouvrir'), [2]);
    assert.deepEqual(await colonnes(page, 2), { col: 9, span: 12 });
  }],
  ['un geste que l\'hôte refuse ramène la barre ; la barre ne se glisse pas quand on tire sa poignée', async ({ ouvrir }) => {
    const page = await ouvrir({ ...LARGE, lignes: PROJET, options: GANTT });
    await page.evaluate(() => { kit.reponse = 'refus'; });
    await tirer(page, 2, 'fin', '2026-11-26');
    await page.waitForFunction(() => kit.appels.some(a => a.nom === 'deplacer'));
    await page.waitForFunction(() => document.querySelector('.cal-gantt-barre[data-id="2"]').style.getPropertyValue('--cal-span') === '12');
    assert.deepEqual(await appels(page, 'deplacer'), [{ id: 2, debut: '2026-11-09', fin: '2026-11-26' }], 'un seul appel, et c\'est un changement de fin : la barre n\'a pas été glissée');
    assert.equal(await page.locator('.cal-glisse').count(), 0);
  }],
  ['au clavier : Maj + → allonge la fin d\'un jour, Maj + ← la raccourcit, Maj + Alt + ← recule le début, Maj + Alt + → l\'avance ; Alt + → seul décale encore ; le clavier reste sur la barre', async ({ ouvrir }) => {
    const page = await ouvrir({ ...LARGE, lignes: PROJET, options: GANTT });
    await page.locator('.cal-gantt-barre[data-id="2"]').focus();
    await page.keyboard.press('Shift+ArrowRight');
    await page.keyboard.press('Shift+ArrowLeft');
    await page.keyboard.press('Shift+Alt+ArrowLeft');
    await page.keyboard.press('Shift+Alt+ArrowRight');
    await page.keyboard.press('Alt+ArrowRight');
    assert.deepEqual(await appels(page, 'deplacer'), [
      { id: 2, debut: '2026-11-09', fin: '2026-11-21' },
      { id: 2, debut: '2026-11-09', fin: '2026-11-20' },
      { id: 2, debut: '2026-11-08', fin: '2026-11-20' },
      { id: 2, debut: '2026-11-09', fin: '2026-11-20' },
      { id: 2, debut: '2026-11-10', fin: '2026-11-21' },
    ]);
    assert.equal(await page.evaluate(() => document.activeElement.dataset.id), '2', 'le clavier reste sur la barre');
    const un = await ouvrir({ ...LARGE, lignes: PROJET, options: GANTT });
    await un.locator('.cal-gantt-barre[data-id="3"]').focus();
    await un.keyboard.press('Shift+ArrowLeft');
    assert.deepEqual(await appels(un, 'deplacer'), [], 'un événement d\'un jour ne rétrécit pas');
    assert.deepEqual(un.erreurs, []);
  }],
  ['en lecture seule, Maj + flèche ne change rien', async ({ ouvrir }) => {
    const page = await ouvrir({ ...LARGE, lignes: PROJET, options: { ...GANTT, lectureSeule: true } });
    await page.locator('.cal-gantt-barre[data-id="2"]').focus();
    await page.keyboard.press('Shift+ArrowRight');
    await page.keyboard.press('Shift+Alt+ArrowLeft');
    assert.deepEqual(await appels(page, 'deplacer'), []);
  }],
];

export async function gantt(env) {
  for (const [nom, essai] of [...ESSAIS, ...ESSAIS_BORDS]) {
    const ouvertes = [];
    try {
      await essai({ ouvrir: options => ouvrirCalendrier(env, ouvertes, options) });
      check(`calendrier, Gantt : ${nom}`, true);
    } catch (erreur) {
      check(`calendrier, Gantt : ${nom}`, false, String(erreur && erreur.message || erreur).slice(0, 700));
    }
    for (const page of ouvertes) await page.context().close();
  }
}
