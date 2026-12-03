// Les essais de ce que l'hôte prend en main, dans un vrai navigateur (Chromium, Playwright) au format du panneau de Grist (700 × 400) : sa propre barre (options.barre : false, l'état
// complet par etat() et onEtat, la porte naviguer / changerVue / basculerPlateau), sa fiche en bulle (l'ancre que reçoit onOuvrir) et sa bulle de création (options.saisie : 'hote',
// onCreer({ debut, fin, ancre }), la case marquée ou le bloc fantôme de la grille horaire tant que la bulle reste ouverte). Demande de Calendar+ (maquette v4.1, lots B et C).
import assert from 'node:assert/strict';
import { check } from './aide.mjs';
import { HEURES, LIGNES, VUES, VUES_EN_CARTES, ouvrirCalendrier } from './scenarios-calendrier-gestes.mjs';

const appels = (page, nom) => page.evaluate(n => kit.appels.filter(a => a.nom === n).map(a => a.valeur), nom);
const porte = (page, nom, ...args) => page.evaluate(([n, a]) => kit.calendrier[n](...a), [nom, args]);
// L'ancre reçue en dernier : est-elle dans la page, et répond-elle au sélecteur ?
const derniereAncre = (page, selecteur) => page.evaluate(s => { const ancre = kit.ancres.at(-1); return Boolean(ancre && ancre.isConnected && ancre.matches(s)); }, selecteur);
const marques = page => page.locator('.cal-en-creation').count();

const ESSAIS = [
  ['sans la barre du module (barre : false), le calendrier se dessine seul et etat() dit tout ce qu\'une barre montre', async ({ ouvrir }) => {
    const page = await ouvrir({ lignes: LIGNES.filter(ligne => ligne.debut !== 'demain'), options: { barre: false } });   // sans l'avis de la date cassée, qui se pose en haut
    assert.equal(await page.locator('.cal-barre').count(), 0);
    assert.equal(await page.locator('.cal-corps .cal-ligne').count(), 6);
    const [cal, entete] = [await page.locator('.cal').boundingBox(), await page.locator('.cal-entete').boundingBox()];
    assert.ok(entete.y - cal.y < 4, `la grille commence en haut : ${entete.y - cal.y} px`);
    assert.deepEqual(await porte(page, 'etat'), { vue: 'mois', jourCourant: '2026-11-03', titre: 'Novembre 2026', debut: '2026-11-01', fin: '2026-11-30', sansDate: 2, plateau: false, vues: VUES, vuesEnCartes: VUES_EN_CARTES });
    assert.deepEqual(page.erreurs, []);
  }],
  ['la porte de la barre : naviguer, changerVue, aller et aujourdhui rendent l\'état d\'après et appellent onEtat avec le même', async ({ ouvrir }) => {
    const page = await ouvrir({ options: { barre: false } });
    const suivant = await porte(page, 'naviguer', 1);
    assert.deepEqual(suivant, { vue: 'mois', jourCourant: '2026-12-03', titre: 'Décembre 2026', debut: '2026-12-01', fin: '2026-12-31', sansDate: 2, plateau: false, vues: VUES, vuesEnCartes: VUES_EN_CARTES });
    assert.deepEqual((await appels(page, 'etat')).at(-1), suivant);
    const semaine = await porte(page, 'changerVue', 'semaine');
    assert.equal(semaine.vue, 'semaine');
    assert.deepEqual([semaine.debut, semaine.fin], ['2026-11-30', '2026-12-06']);
    assert.match(semaine.titre, /^30 nov\.\s*–\s*6 déc\. 2026$/, semaine.titre);
    assert.equal(await page.locator('.cal-colonne').count(), 7);
    assert.equal((await porte(page, 'naviguer', -1)).debut, '2026-11-23');
    assert.equal((await porte(page, 'aller', '2027-02-10')).jourCourant, '2027-02-10');
    assert.deepEqual(await porte(page, 'aujourdhui'), { vue: 'semaine', jourCourant: '2026-11-03', titre: (await porte(page, 'etat')).titre, debut: '2026-11-02', fin: '2026-11-08', sansDate: 2, plateau: false, vues: VUES, vuesEnCartes: VUES_EN_CARTES });
    assert.equal((await porte(page, 'changerVue', 'jour')).titre, 'Mardi 3 novembre 2026');
    assert.deepEqual((await appels(page, 'etat')).at(-1), await porte(page, 'etat'));
  }],
  ['la porte ignore ce qu\'elle ne connaît pas : une vue inconnue, un sens nul ou illisible, un jour illisible (ni changement ni onEtat)', async ({ ouvrir }) => {
    const page = await ouvrir({ options: { barre: false, vue: 'semaine' } });
    const avant = await porte(page, 'etat');
    for (const [nom, valeur] of [['changerVue', 'year'], ['changerVue', ''], ['naviguer', 0], ['naviguer', 'loin'], ['aller', 'demain']]) assert.deepEqual(await porte(page, nom, valeur), avant, `${nom}(${valeur})`);
    assert.deepEqual(await appels(page, 'etat'), []);
    assert.equal((await porte(page, 'naviguer', 3)).debut, '2026-11-09', 'un sens positif avance d\'une période, jamais de trois');
  }],
  ['le plateau « Sans date » s\'ouvre et se ferme par la porte ; sans ligne sans date, il reste fermé', async ({ ouvrir }) => {
    const page = await ouvrir({ options: { barre: false } });
    assert.equal((await porte(page, 'basculerPlateau')).plateau, true);
    assert.equal(await page.locator('.cal-plateau .cal-puce').count(), 2);
    assert.equal((await porte(page, 'basculerPlateau', true)).plateau, true);
    assert.equal((await porte(page, 'basculerPlateau', false)).plateau, false);
    assert.equal(await page.locator('.cal-plateau').count(), 0);
    assert.deepEqual(await appels(page, 'etat'), [], 'le plateau n\'est pas un réglage que l\'hôte retient : pas d\'onEtat');
    await page.evaluate(lignes => kit.calendrier.definir({ lignes, options: { barre: false } }), LIGNES.filter(l => l.debut));
    const vide = await porte(page, 'basculerPlateau', true);
    assert.deepEqual([vide.sansDate, vide.plateau], [0, false]);
    assert.equal(await page.locator('.cal-plateau').count(), 0);
  }],
  ['avec la barre du module, onEtat porte aussi l\'état complet, dans la langue de l\'hôte', async ({ ouvrir }) => {
    const page = await ouvrir({ options: { langue: 'en' } });
    await page.getByRole('button', { name: 'Next' }).click();
    assert.deepEqual((await appels(page, 'etat')).at(-1), { vue: 'mois', jourCourant: '2026-12-03', titre: 'December 2026', debut: '2026-12-01', fin: '2026-12-31', sansDate: 2, plateau: false, vues: VUES, vuesEnCartes: VUES_EN_CARTES });
    assert.equal(await page.locator('.cal-titre').innerText(), 'December 2026', 'la barre du module et l\'état ont le même titre');
  }],
  ['onOuvrir reçoit l\'ancre : la barre cliquée, ou choisie au clavier', async ({ ouvrir }) => {
    const page = await ouvrir();
    await page.locator('.cal-evt[data-id="2"]').click();
    assert.deepEqual(await appels(page, 'ouvrir'), [2]);
    assert.ok(await derniereAncre(page, '.cal-evt[data-id="2"]'));
    await page.locator('.cal-evt[data-id="4"]').focus();
    await page.keyboard.press('Enter');
    assert.ok(await derniereAncre(page, '.cal-evt[data-id="4"]'));
  }],
  ['onOuvrir reçoit l\'ancre : le bloc de la grille horaire et la puce du plateau', async ({ ouvrir }) => {
    const page = await ouvrir({ lignes: HEURES, options: { vue: 'semaine' } });
    await page.locator('.cal-bloc[data-id="22"]').click();
    assert.ok(await derniereAncre(page, '.cal-bloc[data-id="22"]'));
    await page.locator('.cal-plateau-bouton').click();
    await page.locator('.cal-puce[data-id="24"]').click();
    assert.deepEqual(await appels(page, 'ouvrir'), [22, 24]);
    assert.ok(await derniereAncre(page, '.cal-puce[data-id="24"]'));
  }],
  ['depuis la liste d\'un jour (« +n »), l\'ancre est la case du jour, qui reste quand la liste se ferme', async ({ ouvrir }) => {
    const page = await ouvrir();
    await page.locator('.cal-plus').click();
    await page.locator('.cal-liste-ligne', { hasText: 'Bilan' }).click();
    assert.deepEqual(await appels(page, 'ouvrir'), [6]);
    assert.equal(await page.locator('.cal-liste').count(), 0);
    assert.ok(await derniereAncre(page, '.cal-fond[data-jour="2026-11-13"]'));
  }],
  ['saisie : \'hote\' — un clic sur un jour demande la création à l\'hôte, sans champ du module ; la case reste marquée tant que la bulle est ouverte', async ({ ouvrir }) => {
    const page = await ouvrir({ options: { saisie: 'hote' } });
    await page.locator('.cal-fond[data-jour="2026-11-11"]').click({ position: { x: 40, y: 30 } });
    assert.deepEqual(await appels(page, 'creer'), [{ debut: '2026-11-11', fin: '2026-11-11' }]);
    assert.equal(await page.locator('.cal-saisie').count(), 0);
    assert.deepEqual(await appels(page, 'ajouter'), []);
    assert.ok(await derniereAncre(page, '.cal-fond[data-jour="2026-11-11"].cal-en-creation'));
    await page.evaluate(() => kit.finirCreation());
    await page.waitForFunction(() => !document.querySelector('.cal-en-creation'));
    assert.deepEqual(page.erreurs, []);
  }],
  ['saisie : \'hote\' — au clavier, Entrée sur le numéro du jour fait de même, l\'ancre est la case', async ({ ouvrir }) => {
    const page = await ouvrir({ options: { saisie: 'hote' } });
    await page.locator('.cal-num[data-jour="2026-11-12"]').focus();
    await page.keyboard.press('Enter');
    assert.deepEqual(await appels(page, 'creer'), [{ debut: '2026-11-12', fin: '2026-11-12' }]);
    assert.ok(await derniereAncre(page, '.cal-fond[data-jour="2026-11-12"].cal-en-creation'));
  }],
  ['saisie : \'hote\' — un second clic remplace la première demande : une seule case marquée à la fois', async ({ ouvrir }) => {
    const page = await ouvrir({ options: { saisie: 'hote' } });
    await page.locator('.cal-fond[data-jour="2026-11-11"]').click({ position: { x: 40, y: 30 } });
    await page.locator('.cal-fond[data-jour="2026-11-19"]').click({ position: { x: 40, y: 30 } });
    assert.deepEqual(await appels(page, 'creer'), [{ debut: '2026-11-11', fin: '2026-11-11' }, { debut: '2026-11-19', fin: '2026-11-19' }]);
    assert.equal(await marques(page), 1);
    assert.equal(await page.locator('.cal-fond[data-jour="2026-11-19"].cal-en-creation').count(), 1);
  }],
  ['saisie : \'hote\' — un clic dans la grille horaire pose un bloc fantôme d\'une heure, ancre de la bulle, retiré à la fermeture', async ({ ouvrir }) => {
    const page = await ouvrir({ lignes: HEURES, options: { vue: 'semaine', saisie: 'hote' } });
    await page.locator('.cal-colonne[data-jour="2026-11-04"]').click({ position: { x: 20, y: 14 * 40 + 5 } });
    assert.deepEqual(await appels(page, 'creer'), [{ debut: '2026-11-04T14:00', fin: '2026-11-04T15:00' }]);
    assert.equal(await page.locator('.cal-saisie').count(), 0);
    const fantome = page.locator('.cal-colonne[data-jour="2026-11-04"] .cal-fantome');
    assert.equal(await fantome.count(), 1);
    assert.match(await fantome.innerText(), /^14:00\s+Sans titre$/);
    assert.equal(await fantome.getAttribute('aria-hidden'), 'true');
    assert.ok(await derniereAncre(page, '.cal-fantome'));
    const [colonne, boite] = [await page.locator('.cal-colonne[data-jour="2026-11-04"]').boundingBox(), await fantome.boundingBox()];
    assert.ok(Math.abs(boite.y - colonne.y - 14 * 40) < 2 && Math.abs(boite.height - 40) < 2, JSON.stringify({ haut: boite.y - colonne.y, hauteur: boite.height }));
    await page.evaluate(() => kit.finirCreation());
    await page.waitForFunction(() => !document.querySelector('.cal-fantome'));
  }],
  ['saisie : \'hote\' — à 23 h 30, le créneau finit le lendemain et le fantôme s\'arrête à minuit', async ({ ouvrir }) => {
    const page = await ouvrir({ lignes: HEURES, options: { vue: 'semaine', saisie: 'hote' } });
    await page.locator('.cal-heures').evaluate(defile => { defile.scrollTop = defile.scrollHeight; });
    await page.locator('.cal-colonne[data-jour="2026-11-04"]').click({ position: { x: 20, y: 23.5 * 40 + 5 } });
    assert.deepEqual(await appels(page, 'creer'), [{ debut: '2026-11-04T23:30', fin: '2026-11-05T00:30' }]);
    const boite = await page.locator('.cal-fantome').boundingBox();
    assert.ok(Math.abs(boite.height - 20) < 2, String(boite.height));
  }],
  ['saisie : \'hote\' — en vue Jour, un clic dans la bande des jours entiers demande un jour entier', async ({ ouvrir }) => {
    const page = await ouvrir({ lignes: HEURES, options: { vue: 'jour', jourCourant: '2026-11-04', saisie: 'hote' } });
    await page.locator('.cal-bande-jour').click({ position: { x: 300, y: 28 } });
    assert.deepEqual(await appels(page, 'creer'), [{ debut: '2026-11-04', fin: '2026-11-04' }]);
    assert.ok(await derniereAncre(page, '.cal-bande-jour.cal-en-creation'));
  }],
  ['saisie : \'hote\' — une création que l\'hôte refuse tout de suite (erreur levée) ne laisse aucune marque', async ({ ouvrir }) => {
    const page = await ouvrir({ lignes: HEURES, options: { vue: 'semaine', saisie: 'hote' } });
    await page.evaluate(() => { kit.reponse = 'erreur'; });
    await page.locator('.cal-colonne[data-jour="2026-11-04"]').click({ position: { x: 20, y: 14 * 40 + 5 } });
    assert.equal((await appels(page, 'creer')).length, 1);
    await page.waitForFunction(() => !document.querySelector('.cal-fantome, .cal-en-creation'));
    assert.deepEqual(page.erreurs, []);
  }],
  ['saisie : \'hote\' — en lecture seule, ou sans onCreer, rien ne se crée et le jour est grisé', async ({ ouvrir }) => {
    const page = await ouvrir({ options: { saisie: 'hote', lectureSeule: true } });
    await page.locator('.cal-fond[data-jour="2026-11-11"]').click({ position: { x: 40, y: 30 } });
    assert.deepEqual(await appels(page, 'creer'), []);
    assert.equal(await page.locator('.cal-num[data-jour="2026-11-11"]').getAttribute('aria-disabled'), 'true');
    const nu = await page.evaluate(() => {
      const second = kit.creerCalendrier({ onAjouter: async () => true });
      document.getElementById('cadre').replaceChildren(second.element);
      second.definir({ lignes: [], options: { saisie: 'hote' } });
      const numero = second.element.querySelector('.cal-num');
      numero.click();
      return { grise: numero.getAttribute('aria-disabled'), saisies: second.element.querySelectorAll('.cal-saisie').length, marques: second.element.querySelectorAll('.cal-en-creation').length };
    });
    assert.deepEqual(nu, { grise: 'true', saisies: 0, marques: 0 }, 'onAjouter ne remplace pas onCreer quand l\'hôte a demandé sa bulle');
  }],
  ['sans saisie : \'hote\', la saisie rapide du module reste et onCreer n\'est jamais appelé', async ({ ouvrir }) => {
    const page = await ouvrir();
    await page.locator('.cal-fond[data-jour="2026-11-11"]').click({ position: { x: 40, y: 30 } });
    await page.keyboard.type('Revue de projet');
    await page.keyboard.press('Enter');
    assert.deepEqual(await appels(page, 'ajouter'), [{ debut: '2026-11-11', titre: 'Revue de projet' }]);
    assert.deepEqual(await appels(page, 'creer'), []);
    assert.equal(await marques(page), 0);
  }],
];

// Chaque essai rend sa propre page (les siennes sont fermées à la fin) ; un essai qui échoue dit où, et les suivants se jouent quand même.
export async function hote(env) {
  for (const [nom, essai] of ESSAIS) {
    const ouvertes = [];
    try {
      await essai({ ouvrir: options => ouvrirCalendrier(env, ouvertes, options) });
      check(`calendrier, hôte : ${nom}`, true);
    } catch (erreur) {
      check(`calendrier, hôte : ${nom}`, false, String(erreur && erreur.message || erreur).slice(0, 700));
    }
    for (const page of ouvertes) await page.context().close();
  }
}
