// Les essais de la grille des heures v4 et des réglages d'affichage, dans un vrai navigateur (Chromium, Playwright) au format du panneau de Grist (700 × 400), à la vraie souris et au vrai
// clavier : la plage d'heures (options.plageHoraire), les blocs hors de la plage, la ligne de l'heure, les demi-heures, la Semaine sans les week-ends, l'heure « 9 h 30 »
// (options.formatHeure), les numéros de semaine et l'heure dans le mois que l'hôte retire, étirer un bloc (souris, refus, clavier, lecture seule). Demande de Calendar+ (maquette v4.1).
import assert from 'node:assert/strict';
import { check } from './aide.mjs';
import { HEURES, ouvrirCalendrier } from './scenarios-calendrier-gestes.mjs';

const appels = (page, nom) => page.evaluate(n => kit.appels.filter(a => a.nom === n).map(a => a.valeur), nom);
const boite = (page, selecteur) => page.locator(selecteur).first().boundingBox();
const PLAGE = { debut: 8, fin: 20 };
const HORS = [...HEURES, { id: 30, titre: 'Tôt', debut: '2026-11-04T06:00', fin: '2026-11-04T07:00' }, { id: 31, titre: 'Tard', debut: '2026-11-04T21:00', fin: '2026-11-04T22:00' }];
const ecart = (a, b) => Math.round(a.y - b.y);

// Tirer la poignée d'un bloc de `dy` pixels, à la vraie souris ; `avant` : ce qu'on lit pendant le geste, bouton encore enfoncé.
async function etirer(page, selecteur, dy, avant) {
  await page.locator(selecteur).hover();
  const poignee = await boite(page, `${selecteur} .cal-poignee`);
  const [x, y] = [poignee.x + poignee.width / 2, poignee.y + poignee.height / 2];
  await page.mouse.move(x, y);
  await page.mouse.down();
  await page.mouse.move(x, y + dy / 2);
  await page.mouse.move(x, y + dy);
  const pendant = avant ? await avant() : null;
  await page.mouse.up();
  return pendant;
}

const ESSAIS = [
  ['la plage horaire : de 8 h à 20 h, douze heures de haut, ouverte en haut, les blocs posés dans la plage', async ({ ouvrir }) => {
    const page = await ouvrir({ lignes: HEURES, options: { vue: 'semaine', plageHoraire: PLAGE } });
    const colonne = await boite(page, '.cal-colonne[data-jour="2026-11-03"]');
    assert.equal(Math.round(colonne.height), 12 * 40);
    const etiquettes = await page.locator('.cal-etiquette').allInnerTexts();
    assert.deepEqual([etiquettes.length, etiquettes[0], etiquettes[1], etiquettes.at(-1)], [12, '08:00', '09:00', '19:00']);
    assert.equal(await page.locator('.cal-heures').evaluate(e => e.scrollTop), 0, 'la plage commence après 7 h : rien à défiler');
    const point = await boite(page, '.cal-bloc[data-id="20"]');
    assert.deepEqual([ecart(point, colonne), Math.round(point.height)], [60, 40]);
    const dejeuner = await boite(page, '.cal-bloc[data-id="22"]');
    assert.deepEqual([ecart(dejeuner, await boite(page, '.cal-colonne[data-jour="2026-11-05"]')), Math.round(dejeuner.height)], [160, 80]);
    assert.deepEqual(page.erreurs, []);
  }],
  ['hors de la plage, un bloc est posé contre le bord, jamais caché, et dit sa vraie heure', async ({ ouvrir }) => {
    const page = await ouvrir({ lignes: HORS, options: { vue: 'semaine', plageHoraire: PLAGE } });
    const colonne = await boite(page, '.cal-colonne[data-jour="2026-11-04"]');
    const [tot, tard] = [page.locator('.cal-bloc[data-id="30"]'), page.locator('.cal-bloc[data-id="31"]')];
    assert.deepEqual([await tot.getAttribute('data-hors'), await tard.getAttribute('data-hors')], ['avant', 'apres']);
    const [a, b] = [await tot.boundingBox(), await tard.boundingBox()];
    assert.ok(ecart(a, colonne) === 0 && Math.round(a.height) === 10, JSON.stringify(a));
    assert.ok(Math.abs(b.y + b.height - (colonne.y + colonne.height)) < 2 && Math.round(b.height) === 10, JSON.stringify(b));
    assert.match(await tot.getAttribute('title'), /^06:00 – 07:00 · Tôt$/);
    assert.match(await tard.getAttribute('title'), /^21:00 – 22:00 · Tard$/);
  }],
  ['dans la plage, un clic ajoute à la bonne heure et un dépôt pose le bloc à la bonne heure', async ({ ouvrir }) => {
    const page = await ouvrir({ lignes: HEURES, options: { vue: 'semaine', plageHoraire: PLAGE } });
    await page.locator('.cal-colonne[data-jour="2026-11-04"]').click({ position: { x: 20, y: 6 * 40 + 5 } });
    await page.keyboard.type('Rappel');
    await page.keyboard.press('Enter');
    assert.deepEqual(await appels(page, 'ajouter'), [{ debut: '2026-11-04T14:00', titre: 'Rappel' }]);
    await page.dragAndDrop('.cal-bloc[data-id="22"]', '.cal-colonne[data-jour="2026-11-05"]', { sourcePosition: { x: 10, y: 20 }, targetPosition: { x: 20, y: 90 } });
    assert.deepEqual(await appels(page, 'deplacer'), [{ id: 22, debut: '2026-11-05T09:45', fin: '2026-11-05T11:45' }]);
  }],
  ['la ligne de l\'heure : dans la colonne d\'aujourd\'hui seulement, à l\'heure de l\'horloge, cachée hors de la plage', async ({ ouvrir }) => {
    const journee = await ouvrir({ lignes: HEURES, options: { vue: 'semaine' } });
    assert.equal(await journee.locator('.cal-maintenant').count(), 1);
    const ligne = await boite(journee, '.cal-colonne[data-jour="2026-11-03"] .cal-maintenant');
    assert.equal(ecart(ligne, await boite(journee, '.cal-colonne[data-jour="2026-11-03"]')), 400, 'mardi 3 novembre, 10 h');
    const plage = await ouvrir({ lignes: HEURES, options: { vue: 'semaine', plageHoraire: PLAGE } });
    assert.equal(ecart(await boite(plage, '.cal-maintenant'), await boite(plage, '.cal-colonne[data-jour="2026-11-03"]')), 80);
    const apres = await ouvrir({ lignes: HEURES, options: { vue: 'semaine', plageHoraire: { debut: 12, fin: 20 } } });
    assert.equal(await apres.locator('.cal-maintenant').isHidden(), true);
    const autre = await ouvrir({ lignes: HEURES, options: { vue: 'semaine', jourCourant: '2026-11-12' } });
    assert.equal(await autre.locator('.cal-maintenant').count(), 0, 'pas d\'aujourd\'hui dans cette semaine');
  }],
  ['les lignes de la grille : à l\'heure et, plus claires, à la demi-heure', async ({ ouvrir }) => {
    const page = await ouvrir({ lignes: HEURES, options: { vue: 'semaine' } });
    const fond = await page.locator('.cal-colonne').first().evaluate(e => ({ images: getComputedStyle(e).backgroundImage, tailles: getComputedStyle(e).backgroundSize }));
    assert.equal((fond.images.match(/linear-gradient/g) || []).length, 2, fond.images);
    assert.match(fond.tailles, /100% 40px, 100% 20px/, fond.tailles);
  }],
  ['sans les week-ends : la Semaine montre cinq jours, la bande et la grille restent alignées, l\'état le dit', async ({ ouvrir }) => {
    const page = await ouvrir({ options: { vue: 'semaine', weekEnds: false } });
    const colonnes = page.locator('.cal-colonne');
    assert.equal(await colonnes.count(), 5);
    assert.deepEqual([await colonnes.first().getAttribute('data-jour'), await colonnes.last().getAttribute('data-jour')], ['2026-11-02', '2026-11-06']);
    assert.equal(await page.locator('.cal-bande .cal-fond').count(), 5);
    const [fond, colonne] = [await boite(page, '.cal-bande .cal-fond[data-jour="2026-11-04"]'), await boite(page, '.cal-colonne[data-jour="2026-11-04"]')];
    assert.ok(Math.abs(fond.x - colonne.x) < 2 && Math.abs(fond.width - colonne.width) < 2, JSON.stringify({ fond, colonne }));
    const barre = await boite(page, '.cal-bande .cal-evt[data-id="1"]');
    assert.ok(Math.abs(barre.width - 2 * colonne.width) < 10, `la tâche du 30 oct. au 3 nov. couvre lundi et mardi : ${barre.width}`);
    assert.match(await page.locator('.cal-titre').innerText(), /^2\s*–\s*6 nov\. 2026$/);
    const etat = await page.evaluate(() => kit.calendrier.etat());
    assert.deepEqual([etat.debut, etat.fin], ['2026-11-02', '2026-11-06']);
    await page.locator('.cal-bande .cal-fond[data-jour="2026-11-06"]').click({ position: { x: 30, y: 12 } });
    await page.keyboard.type('Vendredi');
    await page.keyboard.press('Enter');
    assert.deepEqual(await appels(page, 'ajouter'), [{ debut: '2026-11-06', titre: 'Vendredi' }], 'le dernier fond est bien le vendredi');
    const mois = await ouvrir({ options: { weekEnds: false } });
    assert.equal(await mois.locator('.cal-nom').count(), 7, 'le mois garde ses sept jours');
  }],
  ['l\'heure lisible : « 9 h 30 » en français et « 9:30 AM » en anglais, dans la grille, les blocs, le mois et la liste d\'un jour', async ({ ouvrir }) => {
    const fr = await ouvrir({ lignes: HEURES, options: { vue: 'semaine', plageHoraire: PLAGE, formatHeure: 'lisible' } });
    assert.equal((await fr.locator('.cal-etiquette').allInnerTexts())[1], '9 h');
    assert.match(await fr.locator('.cal-bloc[data-id="20"]').innerText(), /^9\u00a0h\u00a030 – 10\u00a0h\u00a030\s+Point équipe$/);
    const en = await ouvrir({ lignes: HEURES, options: { vue: 'semaine', plageHoraire: PLAGE, formatHeure: 'lisible', langue: 'en' } });
    assert.equal((await en.locator('.cal-etiquette').allInnerTexts())[1], '9 AM');
    assert.match(await en.locator('.cal-bloc[data-id="21"]').innerText(), /^10\u00a0AM – 12\u00a0PM\s+Atelier$/);
    const mois = await ouvrir({ options: { formatHeure: 'lisible' } });
    assert.equal(await mois.locator('.cal-evt[data-id="4"]').innerText(), '9 h 30 Atelier');
  }],
  ['l\'hôte retire les numéros de semaine : plus de colonne dans le mois ; dans la Semaine, le coin de l\'en-tête se vide, la bande garde « Journée », au-dessus des colonnes', async ({ ouvrir }) => {
    const mois = await ouvrir({ options: { numerosSemaine: false } });
    assert.equal(await mois.locator('.cal-corps .cal-sem:visible').count(), 0);
    const [entete, fond] = [await boite(mois, '.cal-entete'), await boite(mois, '.cal-corps .cal-fond')];
    assert.ok(fond.x - entete.x < 2, 'la grille commence au bord gauche');
    const semaine = await ouvrir({ lignes: HEURES, options: { vue: 'semaine', numerosSemaine: false } });
    assert.deepEqual([await semaine.locator('.cal-coin').innerText(), await semaine.locator('.cal-bande .cal-sem').innerText()], ['', 'Journée']);
    const [bande, colonne] = [await boite(semaine, '.cal-bande .cal-fond[data-jour="2026-11-04"]'), await boite(semaine, '.cal-colonne[data-jour="2026-11-04"]')];
    assert.ok(Math.abs(bande.x - colonne.x) < 2, JSON.stringify({ bande, colonne }));
    const avec = await ouvrir();
    assert.equal(await avec.locator('.cal-corps .cal-sem:visible').count(), 6, 'par défaut, rien ne change');
  }],
  ['l\'hôte retire l\'heure du mois : les barres n\'ont plus que leur titre', async ({ ouvrir }) => {
    const page = await ouvrir({ options: { heureDansLeMois: false } });
    assert.equal(await page.locator('.cal-evt[data-id="4"]').innerText(), 'Atelier');
    assert.equal(await (await ouvrir()).locator('.cal-evt[data-id="4"]').innerText(), '09:30 Atelier', 'par défaut, l\'heure reste');
  }],
  ['étirer un bloc à la souris : il suit au quart d\'heure pendant le geste, l\'hôte reçoit la nouvelle fin, le début ne bouge pas', async ({ ouvrir }) => {
    const page = await ouvrir({ lignes: HEURES, options: { vue: 'semaine', plageHoraire: PLAGE } });
    const hauteur = await etirer(page, '.cal-bloc[data-id="22"]', 41, () => page.locator('.cal-bloc[data-id="22"]').evaluate(e => Math.round(e.getBoundingClientRect().height)));
    assert.equal(hauteur, 120, 'une heure de plus pendant le geste');
    assert.deepEqual(await appels(page, 'deplacer'), [{ id: 22, debut: '2026-11-05T12:00', fin: '2026-11-05T15:00' }]);
    assert.deepEqual(await appels(page, 'ouvrir'), [], 'étirer n\'ouvre pas la fiche');
    assert.equal(Math.round((await boite(page, '.cal-bloc[data-id="22"]')).height), 120);
    assert.deepEqual(page.erreurs, []);
  }],
  ['étirer un bloc vers le haut le raccourcit, jamais sous un quart d\'heure ; refusé par l\'hôte, il revient à sa taille', async ({ ouvrir }) => {
    const page = await ouvrir({ lignes: HEURES, options: { vue: 'semaine', plageHoraire: PLAGE } });
    await page.evaluate(() => { kit.reponse = 'refus'; });
    await etirer(page, '.cal-bloc[data-id="22"]', -200);
    assert.deepEqual(await appels(page, 'deplacer'), [{ id: 22, debut: '2026-11-05T12:00', fin: '2026-11-05T12:15' }]);
    await page.waitForFunction(() => Math.round(document.querySelector('.cal-bloc[data-id="22"]').getBoundingClientRect().height) === 80);
  }],
  ['étirer au clavier : Maj + ↓ allonge d\'un quart d\'heure, Maj + ↑ raccourcit, le bloc garde le clavier', async ({ ouvrir }) => {
    const page = await ouvrir({ lignes: HEURES, options: { vue: 'semaine', plageHoraire: PLAGE } });
    await page.locator('.cal-bloc[data-id="20"]').focus();
    await page.keyboard.press('Shift+ArrowDown');
    await page.keyboard.press('Shift+ArrowDown');
    await page.keyboard.press('Shift+ArrowUp');
    assert.deepEqual(await appels(page, 'deplacer'), [
      { id: 20, debut: '2026-11-03T09:30', fin: '2026-11-03T10:45' },
      { id: 20, debut: '2026-11-03T09:30', fin: '2026-11-03T11:00' },
      { id: 20, debut: '2026-11-03T09:30', fin: '2026-11-03T10:45' },
    ]);
    assert.equal(await page.evaluate(() => document.activeElement.dataset.id), '20');
    assert.deepEqual(await appels(page, 'ouvrir'), []);
  }],
  ['pas de poignée en lecture seule, ni sur une tâche non modifiable, ni sur le premier jour d\'un bloc qui finit le lendemain', async ({ ouvrir }) => {
    const lecture = await ouvrir({ lignes: HEURES, options: { vue: 'semaine', lectureSeule: true } });
    assert.equal(await lecture.locator('.cal-poignee').count(), 0);
    const lignes = [{ id: 40, titre: 'Figé', debut: '2026-11-03T09:00', fin: '2026-11-03T10:00', modifiable: false }, { id: 41, titre: 'Nuit', debut: '2026-11-04T22:00', fin: '2026-11-05T02:00' }];
    const page = await ouvrir({ lignes, options: { vue: 'semaine' } });
    assert.equal(await page.locator('.cal-bloc[data-id="40"] .cal-poignee').count(), 0);
    assert.equal(await page.locator('.cal-colonne[data-jour="2026-11-04"] .cal-bloc[data-id="41"] .cal-poignee').count(), 0);
    assert.equal(await page.locator('.cal-colonne[data-jour="2026-11-05"] .cal-bloc[data-id="41"] .cal-poignee').count(), 1);
    await page.locator('.cal-colonne[data-jour="2026-11-05"] .cal-bloc[data-id="41"]').focus();
    await page.keyboard.press('Shift+ArrowDown');
    assert.deepEqual(await appels(page, 'deplacer'), [{ id: 41, debut: '2026-11-04T22:00', fin: '2026-11-05T02:15' }]);
  }],
  ['par défaut (Tuesday), la grille garde ses 24 heures, ses heures « 09:30 » et sept jours', async ({ ouvrir }) => {
    const page = await ouvrir({ lignes: HEURES, options: { vue: 'semaine' } });
    assert.equal(Math.round((await boite(page, '.cal-colonne')).height), 24 * 40);
    assert.equal(await page.locator('.cal-colonne').count(), 7);
    assert.equal((await page.locator('.cal-etiquette').allInnerTexts())[9], '09:00');
    assert.equal(await page.locator('.cal-bloc[data-id="23"]').count(), 0);
    assert.equal(await page.locator('.cal-hors-plage').count(), 0);
  }],
];

// Chaque essai rend sa propre page (les siennes sont fermées à la fin) ; un essai qui échoue dit où, et les suivants se jouent quand même.
export async function grille(env) {
  for (const [nom, essai] of ESSAIS) {
    const ouvertes = [];
    try {
      await essai({ ouvrir: options => ouvrirCalendrier(env, ouvertes, options) });
      check(`calendrier, grille : ${nom}`, true);
    } catch (erreur) {
      check(`calendrier, grille : ${nom}`, false, String(erreur && erreur.message || erreur).slice(0, 700));
    }
    for (const page of ouvertes) await page.context().close();
  }
}
