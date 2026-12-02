// La vue Gantt (correctif 0006, idée du porteur de Calendrier+ du 02/12/2026), dans un vrai navigateur (Chromium, Playwright) : les jours du mois en colonnes, une barre par événement
// à sa place, les groupes par catégorie, aujourd'hui et les week-ends, ouvrir (clic, Entrée), glisser sur un autre jour, Alt + ← / → au clavier, refus de l'hôte, lecture seule,
// le panneau de 700 × 400 qui défile, l'anglais. Demande de Calendar+.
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
    await page.dragAndDrop('.cal-gantt-barre[data-id="1"]', '.cal-gantt-ligne[data-id="1"] .cal-gantt-piste', {
      sourcePosition: { x: 6, y: boite.height / 2 }, targetPosition: { x: cible.x - (await page.locator('.cal-gantt-ligne[data-id="1"] .cal-gantt-piste').boundingBox()).x + cible.width / 2, y: 10 },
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

export async function gantt(env) {
  for (const [nom, essai] of ESSAIS) {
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
