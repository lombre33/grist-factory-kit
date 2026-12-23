// Les essais des composants communs (css/composants.css, js/composants.js) dans un vrai navigateur au format du panneau de Grist (700 × 400), à la vraie souris et au vrai clavier, en
// clair et en sombre, en français et en anglais : les trois tailles de bouton, un seul bleu plein, le rendu du grisé et son contraste tel que le navigateur le peint, ce que fait un
// clic sur un grisé, l'écran vide, les onglets au clavier, le titre de section, les boutons grisés des fenêtres du kit (`reason`, `confirmReason`) et la liste des tables qu'une fenêtre
// propose de créer (`Dialogs.confirm({ tables })`).
import { join } from 'node:path';
import { check, click, press, rect, focused, paint, numbers, openPage, visibleTexts } from './aide.mjs';
import { light, dark, cssRgb, ratio } from '../test/jetons.mjs';

const WORDS = {
  fr: { cancel: 'Annuler', close: 'Fermer', notice: 'Pas disponible pour le moment', reason: 'Choisissez d\'abord un rapport.', tabReason: 'Le partage demande l\'accès complet.', keep: 'Garder', merge: 'Fusionner', mergeReason: 'La fusion demande le droit d\'écrire.', promptReason: 'Le nom est déjà pris.' },
  en: { cancel: 'Cancel', close: 'Close', notice: 'Not available right now', reason: 'Pick a report first.', tabReason: 'Sharing needs full access.', keep: 'Keep', merge: 'Merge', mergeReason: 'Merging needs the right to write.', promptReason: 'That name is taken.' },
};
const MODAL = '#pp-dialog-modal';
const TABLES_WORDS = {
  fr: { tablesTitle: 'Préparer le document ?', tablesMessage: 'Board+ garde ses tableaux dans votre document : il y crée ces tables. Vos tables ne changent pas.', tablesCreate: 'Créer les tables', roleBoards: 'les tableaux blancs', roleImages: 'les images posées sur les tableaux' },
  en: { tablesTitle: 'Prepare the document?', tablesMessage: 'Board+ keeps its boards in your document: it creates these tables there. Your tables do not change.', tablesCreate: 'Create the tables', roleBoards: 'the whiteboards', roleImages: 'the images placed on the boards' },
};
const hiddenModal = page => page.$eval(MODAL, el => getComputedStyle(el).display === 'none');
const styleOf = (page, selector, props) => page.$eval(selector, (el, list) => { const s = getComputedStyle(el); return Object.fromEntries(list.map(name => [name, s[name]])); }, props);
const texts = page => page.evaluate(() => window.kit.log.clicks.slice());
const dialogText = page => page.$eval('#pp-dialog-message', el => el.textContent);
const dialogTitle = page => page.$eval('#pp-dialog-title', el => el.textContent);
const aria = (page, selector, name) => page.$eval(selector, (el, attribute) => el.getAttribute(attribute), name);

async function sizesAndVariants(page, tag, system) {
  const tokens = system === 'dark' ? dark : light;
  const heights = [];
  for (const name of ['small', 'medium', 'large', 'neutral', 'danger', 'quiet']) heights.push([name, (await rect(page, `#b-${name}`)).height]);
  check(`[${tag}] trois tailles de bouton : 24 (petit), 26 (moyen), 30 (grand) ; les trois variantes sont de 30 et le bouton discret de 26`,
    JSON.stringify(heights.map(([, height]) => height)) === JSON.stringify([24, 26, 30, 30, 30, 26]), heights);
  const looks = [];
  for (const name of ['small', 'medium', 'large', 'neutral', 'danger']) looks.push(await styleOf(page, `#b-${name}`, ['fontWeight', 'borderTopLeftRadius', 'fontFamily']));
  check(`[${tag}] une seule graisse (600), un seul rayon, une seule police sur tous les boutons`,
    new Set(looks.map(look => look.fontWeight)).size === 1 && looks[0].fontWeight === '600' && new Set(looks.map(look => look.borderTopLeftRadius)).size === 1 && new Set(looks.map(look => look.fontFamily)).size === 1, looks);
  const small = await styleOf(page, '#b-small', ['fontSize']);
  const medium = await styleOf(page, '#b-medium', ['fontSize']);
  check(`[${tag}] le petit bouton écrit à 12 px, les autres à 13 px`, small.fontSize === '12px' && medium.fontSize === '13px', { small, medium });

  check(`[${tag}] un seul bleu plein sur l'écran`, (await page.$$('.gf-btn-primary')).length === 1);
  const primary = await paint(page, '#b-primary');
  check(`[${tag}] le bleu plein prend --accent-solid et le blanc de --on-accent, à 4,5:1 au moins`,
    primary.background === cssRgb(tokens['--accent-solid']) && primary.color === cssRgb(tokens['--on-accent']) && ratio(numbers(primary.color), numbers(primary.background)) >= 4.5, primary);
  const danger = await paint(page, '#b-danger');
  check(`[${tag}] l'action qui détruit n'est jamais en bleu plein : texte --danger-ink sur fond neutre`, danger.color === cssRgb(tokens['--danger-ink']) && danger.background !== cssRgb(tokens['--accent-solid']), danger);
  const neutral = await paint(page, '#b-neutral');
  check(`[${tag}] « Annuler » est neutre : texte --text sur --surface`, neutral.color === cssRgb(tokens['--text']) && neutral.background === cssRgb(tokens['--surface']), neutral);
}

async function greyedButton(page, tag, system, words) {
  const style = await styleOf(page, '#b-greyed', ['borderTopStyle', 'opacity', 'color', 'cursor']);
  check(`[${tag}] le grisé : bord en pointillé, aucune transparence, texte --text-muted`, style.borderTopStyle === 'dashed' && style.opacity === '1' && style.color === cssRgb((system === 'dark' ? dark : light)['--text-muted']), style);
  check(`[${tag}] le grisé reste visible et atteignable : aria-disabled, jamais disabled, la raison en infobulle`,
    (await aria(page, '#b-greyed', 'aria-disabled')) === 'true' && (await aria(page, '#b-greyed', 'disabled')) === null && (await aria(page, '#b-greyed', 'title')) === words.reason);
  const [read] = await visibleTexts(page, ['#b-greyed']);
  const value = ratio(read.color, read.background);
  check(`[${tag}] le texte du grisé, tel que le navigateur le peint, fait ${system === 'dark' ? '6,3' : '5,4'}:1 au moins`, value >= (system === 'dark' ? 6.3 : 5.4) - 0.05, { value, read });
  check(`[${tag}] le grisé a la hauteur de son bouton (26 px)`, (await rect(page, '#b-greyed')).height === 26);

  await click(page, '#b-greyed');
  await page.waitForSelector(MODAL, { state: 'visible' });
  check(`[${tag}] un clic sur le grisé n'a pas fait le geste : il explique, avec la raison pour message et « ${words.notice} » pour titre`,
    !(await texts(page)).includes('greyed') && (await dialogText(page)) === words.reason && (await dialogTitle(page)) === words.notice, { clicks: await texts(page), title: await dialogTitle(page) });
  check(`[${tag}] le focus arrive sur « ${words.close} »`, (await focused(page)) === words.close);
  await press(page, 'Escape');
  check(`[${tag}] Échap ferme l'explication et le focus revient au bouton grisé`, (await hiddenModal(page)) && (await focused(page)) === 'b-greyed');
  await press(page, 'Enter');
  await page.waitForSelector(MODAL, { state: 'visible' });
  check(`[${tag}] Entrée sur le grisé explique aussi, et ne fait toujours pas le geste`, (await dialogText(page)) === words.reason && !(await texts(page)).includes('greyed'));
  await page.screenshot({ path: join(page.shots, `composants-explication-${system}-${page.lang}.png`) });
  await press(page, 'Escape');
}

async function tabsScenario(page, tag, words) {
  const selected = () => page.$$eval('#tabs [role="tab"]', tabs => tabs.map(tab => tab.getAttribute('aria-selected')).join());
  const tabIndexes = () => page.$$eval('#tabs [role="tab"]', tabs => tabs.map(tab => tab.tabIndex).join());
  check(`[${tag}] trois onglets, le premier choisi, un seul dans l'ordre de tabulation`, (await selected()) === 'true,false,false' && (await tabIndexes()) === '0,-1,-1');
  check(`[${tag}] l'onglet choisi est souligné de l'accent, les autres en --text-muted`, await page.$$eval('#tabs [role="tab"]', tabs => {
    const [a, b] = tabs.map(tab => getComputedStyle(tab));
    return a.borderBottomWidth === '2px' && a.borderBottomStyle === 'solid' && b.borderBottomColor === 'rgba(0, 0, 0, 0)';
  }));
  await click(page, '#tabs [role="tab"]:nth-child(2)');
  check(`[${tag}] un clic choisit l'onglet, onChoose est appelé une fois`, (await selected()) === 'false,true,false' && (await tabIndexes()) === '-1,0,-1' && (await texts(page)).filter(entry => entry === 'tab:b').length === 1);
  await press(page, 'ArrowRight');
  check(`[${tag}] → va sur l'onglet grisé sans le choisir`, (await selected()) === 'false,true,false' && (await page.evaluate(() => document.activeElement.textContent)) === (await page.$eval('#tabs [role="tab"]:nth-child(3)', el => el.textContent)));
  await press(page, 'Enter');
  await page.waitForSelector(MODAL, { state: 'visible' });
  check(`[${tag}] Entrée sur l'onglet grisé explique : « ${words.tabReason} »`, (await dialogText(page)) === words.tabReason);
  await press(page, 'Escape');
  await press(page, 'Home');
  check(`[${tag}] Début choisit le premier onglet`, (await selected()) === 'true,false,false' && (await texts(page)).includes('tab:a'));
  await press(page, 'End');
  check(`[${tag}] Fin va sur le dernier onglet, grisé : il n'est pas choisi`, (await selected()) === 'true,false,false');
  await press(page, 'ArrowRight');
  check(`[${tag}] → depuis le dernier revient au premier`, (await selected()) === 'true,false,false' && (await focused(page)) !== 'b-primary');
  await press(page, 'Tab');
  check(`[${tag}] Tab sort de la rangée d'onglets en une fois`, await page.evaluate(() => !document.getElementById('tabs').contains(document.activeElement)));
}

async function emptyAndTitle(page, tag, system) {
  const host = await rect(page, '#empty-host');
  const box = await rect(page, '#empty');
  check(`[${tag}] l'écran vide est centré dans sa place`, Math.abs((box.x + box.width / 2) - (host.x + host.width / 2)) <= 1 && box.width <= 420, { host, box });
  const title = await styleOf(page, '.gf-empty-title', ['fontSize', 'fontWeight']);
  const icon = await rect(page, '.gf-empty-icon');
  check(`[${tag}] écran vide : une icône de 32 px, un titre de 14 px demi-gras, une phrase, un bouton`, icon.width === 32 && icon.height === 32 && title.fontSize === '14px' && title.fontWeight === '600'
    && (await page.$$('#empty .gf-empty-text')).length === 1 && (await page.$$('#empty .gf-btn')).length === 1, { icon, title });
  const reads = await visibleTexts(page, ['.gf-empty-title', '.gf-empty-text']);
  check(`[${tag}] le titre et la phrase de l'écran vide se lisent à 4,5:1 au moins`, reads.length === 2 && reads.every(read => ratio(read.color, read.background) >= 4.5), reads);
  const section = await styleOf(page, '#title', ['fontSize', 'fontWeight', 'textTransform']);
  check(`[${tag}] un titre de section : 13 px, demi-gras, casse normale`, section.fontSize === '13px' && section.fontWeight === '600' && section.textTransform === 'none', section);
  const size = await page.evaluate(() => ({ height: document.scrollingElement.scrollHeight, width: document.scrollingElement.scrollWidth }));
  check(`[${tag}] tout tient dans le panneau de 700 × 400, sans défilement`, size.height <= 400 && size.width <= 700, size);
  await page.screenshot({ path: join(page.shots, `composants-${system}-${page.lang}.png`) });
}

async function dialogButtons(page, tag, system, words) {
  await click(page, '#b-choose');
  await page.waitForSelector(MODAL, { state: 'visible' });
  const merge = `${MODAL} .pp-modal-actions button:has-text("${words.merge}")`;
  const style = await styleOf(page, merge, ['borderTopStyle', 'opacity']);
  check(`[${tag}] dans une fenêtre du kit, le choix grisé garde son libellé, un bord en pointillé et aucune transparence`, style.borderTopStyle === 'dashed' && style.opacity === '1', style);
  check(`[${tag}] il est aria-disabled avec sa raison en infobulle, jamais disabled`, (await aria(page, merge, 'aria-disabled')) === 'true' && (await aria(page, merge, 'title')) === words.mergeReason && (await aria(page, merge, 'disabled')) === null);
  check(`[${tag}] le choix principal étant grisé, le focus arrive sur « ${words.cancel} »`, (await focused(page)) === words.cancel);
  const [read] = await visibleTexts(page, [`${MODAL} .pp-modal-actions button[aria-disabled="true"]`]);
  check(`[${tag}] son texte se lit à 4,5:1 au moins sur le fond de la fenêtre`, ratio(read.color, read.background) >= 4.5, read);
  await click(page, merge);
  const reasonShown = await page.$eval('#pp-dialog-reason', el => ({ text: el.textContent, hidden: el.hidden }));
  check(`[${tag}] un clic sur le choix grisé écrit la raison sous le message, sans fermer la fenêtre ni rendre de valeur`, reasonShown.text === words.mergeReason && !reasonShown.hidden && !(await hiddenModal(page))
    && (await page.evaluate(() => window.kit.log.chosen.length)) === 0, reasonShown);
  await page.screenshot({ path: join(page.shots, `composants-fenetre-${system}-${page.lang}.png`) });
  await page.locator(`${MODAL} .pp-modal-actions button:has-text("${words.keep}")`).click();
  check(`[${tag}] l'autre choix rend sa valeur`, JSON.stringify(await page.evaluate(() => window.kit.log.chosen.slice())) === JSON.stringify([['choose', 'keep']]));

  await click(page, '#b-prompt');
  await page.waitForSelector(MODAL, { state: 'visible' });
  await press(page, 'Enter');
  const prompted = await page.$eval('#pp-dialog-reason', el => ({ text: el.textContent, hidden: el.hidden }));
  check(`[${tag}] une saisie dont la validation est grisée : Entrée dans le champ écrit la raison et ne ferme rien`, prompted.text === words.promptReason && !prompted.hidden && !(await hiddenModal(page)), prompted);
  await press(page, 'Escape');
  check(`[${tag}] Échap annule la saisie (null), et la fenêtre suivante repart sans raison affichée`, JSON.stringify((await page.evaluate(() => window.kit.log.chosen.slice())).pop()) === JSON.stringify(['prompt', null]));
  await click(page, '#b-choose');
  await page.waitForSelector(MODAL, { state: 'visible' });
  check(`[${tag}] la raison de la fenêtre d'avant n'est plus là`, await page.$eval('#pp-dialog-reason', el => el.hidden && el.textContent === ''));
  await press(page, 'Escape');
}

// La liste des tables à créer : trois lignes (deux avec leur rôle, une sans), puis huit qui défilent ; elle tient dans le panneau, se lit à 4,5:1, prend le clavier quand elle défile.
async function tablesScenario(page, tag, system, words) {
  const LIST = '#pp-dialog-tables';
  const box = () => rect(page, `${MODAL} .pp-modal-box`);
  const fits = r => r.x >= 11.5 && r.y >= 11.5 && r.right <= 688.5 && r.bottom <= 388.5;
  await click(page, '#b-tables');
  await page.waitForSelector(MODAL, { state: 'visible' });
  const lines = await page.$$eval(`${LIST} li`, items => items.map(item => item.textContent));
  check(`[${tag}] trois tables : une ligne chacune, le nom puis « : » et le rôle, le nom seul quand l'app n'en dit pas`, JSON.stringify(lines)
    === JSON.stringify([`Board_Boards: ${words.roleBoards}`, `Board_Images: ${words.roleImages}`, 'Board_Versions']), lines);
  check(`[${tag}] la fenêtre dit sa phrase puis la liste : le titre, UNE phrase, trois puces`, (await dialogTitle(page)) === words.tablesTitle && (await dialogText(page)) === words.tablesMessage
    && (await styleOf(page, `${LIST} li`, ['display', 'listStyleType'])).listStyleType === 'disc');
  const name = await styleOf(page, `${LIST} .gf-tables-name`, ['fontWeight']);
  check(`[${tag}] le nom est en demi-gras (600)`, name.fontWeight === '600', name);
  const [role] = await visibleTexts(page, [`${LIST} .gf-tables-role`]);
  check(`[${tag}] le rôle, en gris, se lit à 4,5:1 au moins sur le fond de la fenêtre`, ratio(role.color, role.background) >= 4.5, role);
  check(`[${tag}] trois tables ne défilent pas et ne prennent pas le clavier (ni tabindex, ni classe de défilement)`, await page.$eval(LIST, el => !el.hasAttribute('tabindex') && !el.classList.contains('gf-tables-scroll') && el.scrollHeight <= el.clientHeight + 1));
  check(`[${tag}] la fenêtre tient dans le panneau de 700 × 400, avec 12 px de marge`, fits(await box()), await box());
  await page.screenshot({ path: join(page.shots, `composants-tables-${system}-${page.lang}.png`) });
  await page.locator(`${MODAL} .pp-modal-actions button:has-text("${words.tablesCreate}")`).click();
  check(`[${tag}] « ${words.tablesCreate} » rend vrai`, JSON.stringify((await page.evaluate(() => window.kit.log.chosen.slice())).pop()) === JSON.stringify(['tables', true]));

  await click(page, '#b-tables-many');
  await page.waitForSelector(MODAL, { state: 'visible' });
  const many = await page.$eval(LIST, el => ({ items: el.children.length, scroll: el.classList.contains('gf-tables-scroll'), tabindex: el.getAttribute('tabindex'), name: el.getAttribute('aria-labelledby'),
    scrolls: el.scrollHeight > el.clientHeight + 1, top: el.scrollTop }));
  check(`[${tag}] huit tables : la liste défile, prend le clavier et est nommée par le titre de la fenêtre`, many.items === 8 && many.scroll && many.tabindex === '0' && many.name === 'pp-dialog-title' && many.scrolls, many);
  const many8 = await box();
  const listBox = await rect(page, LIST);
  const yes = await rect(page, `${MODAL} .pp-modal-actions button:has-text("${words.tablesCreate}")`);
  check(`[${tag}] la fenêtre garde ses boutons visibles dans le panneau et la liste ne dépasse pas la fenêtre`, fits(many8) && yes.bottom <= many8.bottom && listBox.bottom <= yes.y && listBox.right <= many8.right, { many8, listBox, yes });
  check(`[${tag}] six lignes se voient d'un coup avant de défiler (la liste fait 120 à 150 px)`, listBox.height >= 120 && listBox.height <= 150, listBox.height);
  await press(page, 'Tab');
  check(`[${tag}] Tab depuis « ${words.tablesCreate} » arrive sur la liste (le premier arrêt de la fenêtre)`, (await focused(page)) === 'pp-dialog-tables');
  await press(page, 'End');
  // Le navigateur fait défiler au clavier avec une animation : on attend qu'elle arrive au bout (ou une seconde).
  await page.waitForFunction(selector => { const el = document.querySelector(selector); return el.scrollTop >= el.scrollHeight - el.clientHeight - 1; }, LIST, { timeout: 1500 }).catch(() => {});
  const after = await page.$eval(LIST, el => ({ top: el.scrollTop, max: el.scrollHeight - el.clientHeight }));
  check(`[${tag}] Fin fait défiler la liste jusqu'à sa dernière ligne`, after.top > 0 && Math.abs(after.top - after.max) <= 1, after);
  await page.screenshot({ path: join(page.shots, `composants-tables-nombreuses-${system}-${page.lang}.png`) });
  await press(page, 'Escape');
  check(`[${tag}] Échap annule (faux)`, JSON.stringify((await page.evaluate(() => window.kit.log.chosen.slice())).pop()) === JSON.stringify(['tables', false]));
  await click(page, '#b-choose');
  await page.waitForSelector(MODAL, { state: 'visible' });
  check(`[${tag}] la fenêtre suivante, sans tables, n'en garde aucune`, await page.$eval(LIST, el => el.hidden && el.children.length === 0 && !el.hasAttribute('tabindex')));
  await press(page, 'Escape');
}

export async function composants(env, system, locale) {
  const lang = locale.startsWith('fr') ? 'fr' : 'en';
  const words = { ...WORDS[lang], ...TABLES_WORDS[lang] };
  const tag = `${system === 'dark' ? 'sombre' : 'clair'} ${lang}`;
  const { page } = await openPage(env, { colorScheme: system, locale, path: 'composants.html' });
  page.shots = env.shots;
  page.lang = lang;
  await sizesAndVariants(page, tag, system);
  await greyedButton(page, tag, system, words);
  await tabsScenario(page, tag, words);
  await emptyAndTitle(page, tag, system);
  await dialogButtons(page, tag, system, words);
  await tablesScenario(page, tag, system, words);
  await page.context().close();
}
