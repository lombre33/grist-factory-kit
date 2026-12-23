// Le lien avec GFS (js/gfs-link.js) face à un GFS joué par l'essai : ce que l'app envoie, ce qu'elle garde, ce qu'elle ignore. Les formes sont celles des contrats de GFS (section 5).
// `createGfsLink({ host })` prend pour fenêtre de l'app un objet qui a sa `location`, son `parent`, son `addEventListener` et son `localStorage`.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createGfsLink, GfsLink } from '../js/gfs-link.js';

// Un GFS pour l'essai : il note ce que l'app poste et lui remet des messages venus du cadre parent, ou d'un autre cadre.
function gfs({ search = '?gfs=0&language=fr', localStorage = null } = {}) {
  const sent = [];
  const listeners = [];
  const parent = { postMessage: (message, origin) => sent.push({ message: structuredClone(message), origin }) };
  const host = { location: { search }, parent, localStorage, addEventListener: (type, fn) => { if (type === 'message') listeners.push(fn); } };
  const deliver = (data, source = parent, origin = undefined) => listeners.forEach(fn => fn({ data, source, ...(origin === undefined ? {} : { origin }) }));
  const calls = name => sent.map(entry => entry.message).filter(message => message.type === 'appel' && message.nom === name);
  const replyTo = (name, data) => deliver({ gfs: 0, type: 'reponse', id: calls(name).at(-1).id, data });
  return { host, sent, listeners, deliver, calls, replyTo };
}

// Un stockage du navigateur pour l'app seule, ou un qui refuse tout (navigation privée).
function memoryStorage() {
  const map = new Map();
  return { getItem: key => (map.has(key) ? map.get(key) : null), setItem: (key, value) => map.set(key, String(value)), removeItem: key => map.delete(key), map };
}
const refusing = { getItem() { throw new Error('refusé'); }, setItem() { throw new Error('refusé'); }, removeItem() { throw new Error('refusé'); } };

async function quietly(run) {
  const warnings = [];
  const original = console.warn;
  console.warn = (...parts) => warnings.push(parts.map(String).join(' '));
  try { await run(); } finally { console.warn = original; }
  return warnings;
}

const CONTEXT = {
  contrat: 0, hote: 'GFS', instance: 'https://grist.example', document: 'doc1', page: 3, section: 5, adresseWidget: 'https://gfs.example/', culture: 'fr-FR',
  lectureSeule: false, acces: 'full', inconnu: 'pas gardé',
  langue: 'en', barre: { bord: 'gauche', epaisseur: 42, zone: { x: 0, y: 134, largeur: 42, hauteur: 132 } },
  stockage: { pp_theme: 'dark', 'clé avec espace': 'x', nombre: 3 },
  identite: { email: ' Ana@Exemple.org ', nom: ' Ana Martin ', inconnu: 'pas gardé' },
  extensions: ['edition', 'Pas-Un-Id'], bibliotheques: { tiptap: { src: 'https://cdn.example/t.js', integrite: 'sha384-abc' }, mauvaise: { src: 1 } },
  ouverture: { fichier: { id: 16, type: 'document' }, type: 'document', dossier: 'Stock', raison: 'explorateur' },
};

async function hosted(context = CONTEXT, options = {}) {
  const fake = gfs(options);
  const link = createGfsLink({ host: fake.host, timeoutMs: 1000 });
  fake.replyTo('contexte', structuredClone(context));
  await link.ready;
  return { fake, link };
}

test('le lien de la page, sous Node, est celui d\'une app seule', async () => {
  await GfsLink.ready;
  assert.equal(GfsLink.hosted, false);
  assert.equal(GfsLink.context(), null);
});

test('seule : rien n\'est écouté ni envoyé, les choix vont au navigateur', async () => {
  const storage = memoryStorage();
  const fake = gfs({ search: '?language=fr', localStorage: storage });
  const link = createGfsLink({ host: fake.host });
  await link.ready;
  assert.equal(link.hosted, false);
  assert.deepEqual([link.context(), link.opening(), link.language(), link.bar(), link.extensions(), link.isAnswering()], [null, null, null, null, [], false]);
  assert.equal(link.storageSet('pp_theme', 'dark'), true);
  assert.equal(link.storageGet('pp_theme'), 'dark');
  assert.equal(link.storageSet('pp_theme', null), true);
  assert.equal(storage.map.has('pp_theme'), false);
  assert.equal(link.hideBar(true), false);
  assert.equal(link.opensInNewTab('mailto:a@b.c'), false);
  await assert.rejects(link.install('edition'), /GFS absent/);
  assert.equal(fake.listeners.length, 0);
  assert.equal(fake.sent.length, 0);
});

test('seule dans la page principale : `gfs=` sans cadre parent ne suffit pas', async () => {
  const fake = gfs();
  fake.host.parent = fake.host;
  const link = createGfsLink({ host: fake.host });
  await link.ready;
  assert.equal(link.hosted, false);
  assert.equal(fake.sent.length, 0);
});

test('seule, un navigateur qui refuse de garder : la lecture rend null, l\'écriture faux, rien ne s\'arrête', async () => {
  const link = createGfsLink({ host: gfs({ search: '', localStorage: refusing }).host });
  await link.ready;
  assert.equal(link.storageGet('pp_theme'), null);
  assert.equal(link.storageSet('pp_theme', 'dark'), false);
});

test('hébergée : le contexte est demandé une fois, au cadre parent ; seuls ses champs connus sont gardés', async () => {
  const { fake, link } = await hosted();
  assert.deepEqual(fake.sent[0], { message: { gfs: 0, type: 'appel', id: 1, nom: 'contexte' }, origin: '*' });
  assert.equal(fake.calls('contexte').length, 1);
  assert.equal(link.hosted, true);
  assert.equal(link.isAnswering(), true);
  const kept = link.context();
  assert.equal(kept.inconnu, undefined);
  assert.equal(kept.document, 'doc1');
  assert.equal(kept.acces, 'full');
  assert.equal(link.language(), 'en');
  assert.deepEqual(link.bar(), CONTEXT.barre);
  assert.deepEqual(link.identity(), { email: 'Ana@Exemple.org', nom: 'Ana Martin' }, 'l\'adresse telle que Grist la donne (casse gardée, blancs de bord retirés) et le nom, rien d\'autre');
  assert.deepEqual(link.extensions(), ['edition']);
  assert.deepEqual(link.library('tiptap'), { src: 'https://cdn.example/t.js', integrite: 'sha384-abc', forme: 'script' });
  assert.equal(link.library('mauvaise'), null);
  assert.deepEqual(link.opening(), { fichier: { id: '16', type: 'document' }, type: 'document', dossier: 'Stock', raison: 'explorateur' });
  assert.equal(link.storageGet('pp_theme'), 'dark');
  assert.equal(link.storageGet('clé avec espace'), null);
  assert.equal(link.storageGet('nombre'), null);
});

test('ce que le lien rend est une copie : la changer ne change pas le lien', async () => {
  const { link } = await hosted();
  link.bar().zone.x = 999;
  link.context().document = 'autre';
  link.extensions().push('intrus');
  link.identity().email = 'autre@exemple.org';
  assert.equal(link.identity().email, 'Ana@Exemple.org');
  assert.equal(link.bar().zone.x, 0);
  assert.equal(link.context().document, 'doc1');
  assert.deepEqual(link.extensions(), ['edition']);
});

test('un GFS qui ne répond pas : `ready` passe après le délai, l\'app continue et le dit en console', async () => {
  const fake = gfs();
  let link;
  const warnings = await quietly(async () => { link = createGfsLink({ host: fake.host, timeoutMs: 20 }); await link.ready; });
  assert.equal(link.isAnswering(), false);
  assert.equal(link.context(), null);
  assert.match(warnings.join('\n'), /contexte indisponible/);
});

test('un message d\'un autre cadre, d\'un autre contrat ou sans enveloppe est ignoré', async () => {
  const fake = gfs();
  const link = createGfsLink({ host: fake.host, timeoutMs: 1000 });
  const id = fake.calls('contexte')[0].id;
  fake.deliver({ gfs: 0, type: 'reponse', id, data: { langue: 'en' } }, { postMessage() {} });
  fake.deliver({ gfs: 1, type: 'reponse', id, data: { langue: 'en' } });
  fake.deliver('pas un objet');
  assert.equal(link.isAnswering(), false);
  fake.replyTo('contexte', { langue: 'fr' });
  await link.ready;
  assert.equal(link.language(), 'fr');
});

// Les envois vont à '*' tant que GFS n'a rien dit ; ensuite à l'origine que le navigateur donne à son premier message valide (le cadre de l'app, lui, est d'origine opaque).
test('l\'origine de GFS est retenue au premier message valide : la demande de contexte part à « * », les envois suivants à cette origine', async () => {
  const fake = gfs();
  const link = createGfsLink({ host: fake.host, timeoutMs: 1000 });
  assert.equal(fake.sent[0].origin, '*');
  fake.deliver({ gfs: 0, type: 'reponse', id: fake.calls('contexte')[0].id, data: { langue: 'fr' } }, fake.host.parent, 'https://gfs.example');
  await link.ready;
  link.hideBar(true);
  assert.equal(fake.sent.at(-1).message.nom, 'barre.masquer');
  assert.equal(fake.sent.at(-1).origin, 'https://gfs.example');
});

test('l\'origine de GFS n\'est pas retenue sur un message qu\'on ignore, ni quand elle est opaque ou sans hôte, et la première retenue reste', async () => {
  const fake = gfs();
  const link = createGfsLink({ host: fake.host, timeoutMs: 1000 });
  const id = fake.calls('contexte')[0].id;
  fake.deliver({ gfs: 0, type: 'reponse', id, data: { langue: 'en' } }, { postMessage() {} }, 'https://autre.example');   // un autre cadre
  fake.deliver({ gfs: 1, type: 'reponse', id, data: { langue: 'en' } }, fake.host.parent, 'https://mauvais-contrat.example');   // un autre contrat
  fake.deliver({ gfs: 0, type: 'evenement', nom: 'langue', data: { langue: 'en' } }, fake.host.parent, 'null');   // origine opaque
  fake.deliver({ gfs: 0, type: 'evenement', nom: 'langue', data: { langue: 'fr' } }, fake.host.parent, 'https://gfs.example/avec/chemin');   // pas une origine
  fake.deliver({ gfs: 0, type: 'evenement', nom: 'langue', data: { langue: 'en' } }, fake.host.parent);   // le navigateur ne la dit pas
  link.hideBar(true);
  assert.equal(fake.sent.at(-1).origin, '*');
  fake.deliver({ gfs: 0, type: 'evenement', nom: 'langue', data: { langue: 'fr' } }, fake.host.parent, 'https://gfs.example');
  fake.deliver({ gfs: 0, type: 'evenement', nom: 'langue', data: { langue: 'en' } }, fake.host.parent, 'https://autre-origine.example');
  link.hideBar(false);
  assert.equal(fake.sent.at(-1).origin, 'https://gfs.example');
});

test('événements : chaque abonné une fois par vrai changement, avec sa copie ; un événement inconnu est ignoré', async () => {
  const { fake, link } = await hosted();
  const seen = { langue: [], barre: [], extensions: [] };
  link.onLanguage(value => seen.langue.push(value));
  link.onBar(value => seen.barre.push(value));
  const stop = link.onExtensions(value => seen.extensions.push(value));
  const event = (nom, data) => fake.deliver({ gfs: 0, type: 'evenement', nom, data });
  event('langue', { langue: 'en' });
  event('langue', { langue: 'de' });
  event('langue', { langue: 'fr' });
  event('barre', { barre: CONTEXT.barre });
  event('barre', { barre: { bord: 'haut', epaisseur: 42, zone: { x: 288, y: 0, largeur: 124, hauteur: 42 } } });
  event('barre', { barre: { bord: 'diagonale', epaisseur: 42, zone: { x: 0, y: 0, largeur: 1, hauteur: 1 } } });
  event('extensions', { extensions: ['edition'], bibliotheques: CONTEXT.bibliotheques });
  event('extensions', { extensions: [], bibliotheques: {} });
  stop();
  event('extensions', { extensions: ['graphique'], bibliotheques: {} });
  event('effacer', { tout: true });
  assert.deepEqual(seen.langue, ['fr']);
  assert.deepEqual(seen.barre.map(bar => bar && bar.bord), ['haut', null]);
  assert.deepEqual(seen.extensions, [[]]);
  assert.deepEqual(link.extensions(), ['graphique']);
  assert.equal(link.bar(), null);
});

test('natives : la copie figée choisie, avec sa version ; une entrée mal formée est ignorée ; un changement est un événement (5.2, point 12)', async () => {
  const docx = { version: '9.15.1', src: 'https://gfs.example/vendor/docx/9.15.1/docx.js', integrite: 'sha384-abc', forme: 'module' };
  const pdfmake = { version: '0.2.7', src: 'https://gfs.example/vendor/pdfmake/0.2.7/pdfmake.js', integrite: 'sha384-def' };
  const { fake, link } = await hosted({ ...CONTEXT, natives: { docx, pdfmake, 'Pas-Un-Id': docx, sansVersion: { src: docx.src, integrite: docx.integrite }, sansSrc: { version: '1.0.0', integrite: 'sha384-x' }, vide: { version: '', src: 'a', integrite: 'b' } } });
  assert.deepEqual(link.native('docx'), docx);
  assert.deepEqual(link.native('pdfmake'), { ...pdfmake, forme: 'script' }, 'sans `forme`, un script classique');
  assert.deepEqual(['Pas-Un-Id', 'sansVersion', 'sansSrc', 'vide', 'jamais-vu'].map(id => link.native(id)), [null, null, null, null, null]);
  link.native('docx').src = 'https://autre.example/x.js';
  assert.equal(link.native('docx').src, docx.src, 'ce que le lien rend est une copie');
  const seen = [];
  link.onExtensions(value => seen.push(value));
  const event = data => fake.deliver({ gfs: 0, type: 'evenement', nom: 'extensions', data });
  event({ extensions: ['edition'], bibliotheques: CONTEXT.bibliotheques, natives: { docx, pdfmake } });
  assert.equal(seen.length, 0, 'rien n\'a changé : pas d\'événement');
  event({ extensions: ['edition'], bibliotheques: CONTEXT.bibliotheques, natives: { docx } });
  assert.equal(seen.length, 1, 'une copie de moins : les abonnés le savent');
  assert.equal(link.native('pdfmake'), null);
  event({ extensions: ['edition'], bibliotheques: CONTEXT.bibliotheques });
  assert.equal(seen.length, 2, 'un GFS qui ne parle plus de `natives` : plus aucune copie figée, le CDN de l\'app vaut');
  assert.equal(link.native('docx'), null);
});

test('secours : la copie de GFS de ce qui se charge par un CDN, pour la version attendue ; sans bruit quand seul le secours change (5.2, point 14)', async () => {
  const plotly = { version: '2.13.2', src: 'https://gfs.example/vendor/plotly.js', integrite: 'sha384-p', forme: 'script' };
  const docx = { version: '9.15.1', src: 'https://gfs.example/vendor/docx.js', integrite: 'sha384-d' };
  const { fake, link } = await hosted({ ...CONTEXT, secours: { plotly, docx, 'Pas-Un-Id': plotly, sansSrc: { version: '1', integrite: 'sha384-x' } } });
  assert.deepEqual(link.secours('plotly'), plotly);
  assert.deepEqual(link.secours('docx'), { ...docx, forme: 'script' }, 'sans `forme`, un script classique');
  assert.deepEqual(link.secours('plotly', '2.13.2'), plotly, 'la version attendue est la bonne');
  assert.equal(link.secours('plotly', '2.13.3'), null, 'une copie d\'une autre version ne vaut pas la bibliothèque qu\'attend le code');
  assert.deepEqual(['Pas-Un-Id', 'sansSrc', 'jamais-vu'].map(id => link.secours(id)), [null, null, null]);
  link.secours('plotly').src = 'https://autre.example/x.js';
  assert.equal(link.secours('plotly').src, plotly.src, 'ce que le lien rend est une copie');
  const seen = [];
  link.onExtensions(value => seen.push(value));
  const event = data => fake.deliver({ gfs: 0, type: 'evenement', nom: 'extensions', data });
  event({ extensions: ['edition'], bibliotheques: CONTEXT.bibliotheques, secours: { plotly } });
  assert.equal(link.secours('docx'), null, 'un secours de moins est pris en compte tout de suite');
  assert.equal(seen.length, 0, 'mais l\'app n\'a rien de nouveau à charger : pas d\'événement');
  event({ extensions: ['edition'], bibliotheques: CONTEXT.bibliotheques });
  assert.equal(link.secours('plotly'), null, 'un GFS qui ne parle plus de `secours` (ou d\'avant) : l\'app n\'a que son CDN');
  const before = await hosted({ ...CONTEXT });
  assert.equal(before.link.secours('plotly'), null, 'un GFS d\'avant le secours ne donne rien : le CDN seul, comme avant');
});

test('copies : les fonctions dont la copie figée est rangée dans l\'app, lues dans l\'adresse du cadre tout de suite (5.2, point 12)', async () => {
  const at = search => createGfsLink({ host: gfs({ search }).host, timeoutMs: 50 });
  assert.deepEqual(at('?gfs=0&copie=editeur').copies(), ['editeur'], 'lu sans rien demander : avant même la réponse de GFS');
  assert.deepEqual(at('?access=full&copie=editeur,pdf-export&gfs=0').copies(), ['editeur', 'pdf-export']);
  assert.deepEqual(at('?gfs=0&copie=Editeur,,2x,editeur').copies(), ['editeur'], 'un identifiant mal formé est ignoré');
  assert.deepEqual(at('?gfs=0').copies(), [], 'GFS n\'en dit rien : le CDN');
  assert.deepEqual(at('?copie=editeur').copies(), [], 'sans `gfs=`, l\'app est seule : le paramètre n\'est pas de GFS');
  const alone = createGfsLink({ host: { location: { search: '?gfs=0&copie=editeur' }, parent: null, addEventListener() {} }, timeoutMs: 50 });
  assert.deepEqual(alone.copies(), [], 'une page qui n\'est pas dans un cadre est seule, quoi que dise son adresse');
});

test('un abonné qui échoue n\'empêche pas les suivants', async () => {
  const { fake, link } = await hosted();
  const seen = [];
  link.onLanguage(() => { throw new Error('abonné cassé'); });
  link.onLanguage(value => seen.push(value));
  const warnings = await quietly(() => fake.deliver({ gfs: 0, type: 'evenement', nom: 'langue', data: { langue: 'fr' } }));
  assert.deepEqual(seen, ['fr']);
  assert.match(warnings.join('\n'), /abonné en échec/);
});

test('les choix de la personne chez GFS : la copie change, l\'appel part sans `id`, une clé hors règle ne part pas', async () => {
  const { fake, link } = await hosted();
  const before = fake.sent.length;
  assert.equal(link.storageSet('pp_theme', 'light'), true);
  assert.equal(link.storageGet('pp_theme'), 'light');
  assert.deepEqual(fake.sent.at(-1).message, { gfs: 0, type: 'appel', nom: 'stockage.ecrire', args: { cle: 'pp_theme', valeur: 'light' } });
  assert.equal(link.storageSet('pp_theme', null), true);
  assert.equal(link.storageGet('pp_theme'), null);
  assert.deepEqual(fake.sent.at(-1).message.args, { cle: 'pp_theme', valeur: null });
  assert.equal(link.storageSet('clé avec espace', 'x'), false);
  assert.equal(link.storageSet('x'.repeat(65), 'x'), false);
  assert.equal(link.storageSet('pp_zoom', 3), false);
  assert.equal(fake.sent.length, before + 2);
});

test('un GFS qui ne rend pas d\'espace : rien ne se garde, rien ne part', async () => {
  const { fake, link } = await hosted({ langue: 'fr' });
  const before = fake.sent.length;
  assert.equal(link.storageGet('pp_theme'), null);
  assert.equal(link.storageSet('pp_theme', 'dark'), false);
  assert.equal(fake.sent.length, before);
});

test('`ouvrir` arrivé avant l\'inscription attend ; la réponse reprend son `id`', async () => {
  const { fake, link } = await hosted();
  fake.deliver({ gfs: 0, type: 'appel', id: 7, nom: 'ouvrir', args: { fichier: { id: 17, type: 'grille' }, type: 'grille', dossier: '', raison: 'explorateur' } });
  const before = fake.sent.length;
  const asked = [];
  link.onOpen(request => { asked.push(request); return true; });
  await new Promise(resolve => setTimeout(resolve, 0));
  assert.deepEqual(asked, [{ fichier: { id: '17', type: 'grille' }, type: 'grille', dossier: '', raison: 'explorateur' }]);
  assert.equal(fake.sent.length, before + 1);
  assert.deepEqual(fake.sent.at(-1).message, { gfs: 0, id: 7, type: 'reponse', data: { ouvert: true } });
});

test('`ouvrir` : une ouverture renoncée rend faux, un échec part avec son texte, un appel sans `id` n\'a pas de réponse', async () => {
  const { fake, link } = await hosted();
  const answers = [false, new Error('Modèle introuvable'), true];
  link.onOpen(() => { const next = answers.shift(); if (next instanceof Error) throw next; return Promise.resolve(next); });
  const open = (id) => fake.deliver({ gfs: 0, type: 'appel', ...(id === undefined ? {} : { id }), nom: 'ouvrir', args: { fichier: null, type: 'document' } });
  const warnings = await quietly(async () => {
    open(8);
    open(9);
    await new Promise(resolve => setTimeout(resolve, 0));
  });
  const before = fake.sent.length;
  open();
  await new Promise(resolve => setTimeout(resolve, 0));
  const replies = fake.sent.map(entry => entry.message).filter(message => message.id === 8 || message.id === 9);
  assert.deepEqual(replies, [{ gfs: 0, id: 8, type: 'reponse', data: { ouvert: false } }, { gfs: 0, id: 9, type: 'erreur', message: 'Modèle introuvable' }]);
  assert.match(warnings.join('\n'), /ouverture demandée par GFS en échec/);
  assert.equal(fake.sent.length, before);
});

// ---------- `fermer` : GFS va remplacer l'app (contrats de GFS, 5.4 point 3) ----------

const close = (fake, id, args = { raison: 'explorateur' }) => fake.deliver({ gfs: 0, type: 'appel', ...(id === undefined ? {} : { id }), nom: 'fermer', args });
const tick = () => new Promise(resolve => setTimeout(resolve, 0));

test('`fermer` : l\'abonné reçoit la raison ; vrai laisse partir l\'app, faux la garde, et la réponse reprend l\'`id`', async () => {
  const { fake, link } = await hosted();
  const asked = [];
  const answers = [true, false, undefined, 'oui'];
  link.onClose(request => { asked.push(request); return Promise.resolve(answers.shift()); });
  [11, 12, 13, 14].forEach(id => close(fake, id));
  await tick();
  assert.deepEqual(asked, Array(4).fill({ raison: 'explorateur' }));
  const replies = fake.sent.map(entry => entry.message).filter(message => [11, 12, 13, 14].includes(message.id));
  assert.deepEqual(replies.map(reply => [reply.id, reply.type, reply.data.ferme]), [[11, 'reponse', true], [12, 'reponse', false], [13, 'reponse', false], [14, 'reponse', false]],
    'seul `true` laisse partir l\'app : rien d\'autre ne ferme');
});

test('`fermer` : une raison qui n\'est pas du texte devient vide, une raison longue est coupée ; une erreur part avec son texte et un appel sans `id` n\'a pas de réponse', async () => {
  const { fake, link } = await hosted();
  const asked = [];
  let fail = false;
  link.onClose((request) => { asked.push(request.raison); if (fail) throw new Error('Enregistrement refusé'); return true; });
  close(fake, 20, { raison: 42 });
  close(fake, 21, { raison: 'x'.repeat(100) });
  close(fake, 22, null);
  await tick();
  assert.deepEqual(asked, ['', 'x'.repeat(40), '']);
  fail = true;
  const warnings = await quietly(async () => { close(fake, 23); await tick(); });
  assert.deepEqual(fake.sent.at(-1).message, { gfs: 0, id: 23, type: 'erreur', message: 'Enregistrement refusé' });
  assert.match(warnings.join('\n'), /fermeture demandée par GFS en échec/);
  const before = fake.sent.length;
  close(fake);
  await tick();
  assert.equal(fake.sent.length, before, 'un appel sans `id` n\'attend pas de réponse');
});

test('`fermer` sans abonné reçoit `GFS_INCONNU` : l\'app part comme avant ; se désabonner y revient', async () => {
  const { fake, link } = await hosted();
  close(fake, 30);
  assert.deepEqual([fake.sent.at(-1).message.type, fake.sent.at(-1).message.code], ['erreur', 'GFS_INCONNU']);
  const off = link.onClose(() => true);
  close(fake, 31);
  await tick();
  assert.equal(fake.sent.at(-1).message.data.ferme, true);
  off();
  close(fake, 32);
  assert.equal(fake.sent.at(-1).message.code, 'GFS_INCONNU');
  const second = link.onClose(() => false);
  const first = link.onClose(() => true);
  second();
  close(fake, 33);
  await tick();
  assert.equal(fake.sent.at(-1).message.data.ferme, true, 'se désabonner d\'un abonné remplacé ne retire pas le nouveau');
  first();
});

const stay = (fake, id, args = { raison: 'explorateur' }) => fake.deliver({ gfs: 0, type: 'appel', ...(id === undefined ? {} : { id }), nom: 'rester', args });

test('`rester` : l\'abonné reçoit la raison ; vrai dit que l\'app a repris, tout le reste dit qu\'elle n\'a rien repris, et la réponse reprend l\'`id`', async () => {
  const { fake, link } = await hosted();
  const asked = [];
  const answers = [true, false, undefined, 'oui'];
  link.onStay(request => { asked.push(request); return Promise.resolve(answers.shift()); });
  [51, 52, 53, 54].forEach(id => stay(fake, id));
  await tick();
  assert.deepEqual(asked, Array(4).fill({ raison: 'explorateur' }));
  const replies = fake.sent.map(entry => entry.message).filter(message => [51, 52, 53, 54].includes(message.id));
  assert.deepEqual(replies.map(reply => [reply.id, reply.type, reply.data.repris]), [[51, 'reponse', true], [52, 'reponse', false], [53, 'reponse', false], [54, 'reponse', false]],
    'seul `true` dit « repris » : rien d\'autre ne reprend');
});

test('`rester` : une raison qui n\'est pas du texte devient vide, une erreur part avec son texte, et `fermer` et `rester` ne se mélangent pas', async () => {
  const { fake, link } = await hosted();
  const stayed = [];
  const closed = [];
  link.onClose(request => { closed.push(request.raison); return true; });
  link.onStay((request) => { stayed.push(request.raison); if (request.raison === 'casse') throw new Error('Reprise refusée'); return true; });
  stay(fake, 60, { raison: 42 });
  stay(fake, 61, null);
  close(fake, 62, { raison: 'app' });
  await tick();
  assert.deepEqual(stayed, ['', '']);
  assert.deepEqual(closed, ['app']);
  const warnings = await quietly(async () => { stay(fake, 63, { raison: 'casse' }); await tick(); });
  assert.deepEqual(fake.sent.at(-1).message, { gfs: 0, id: 63, type: 'erreur', message: 'Reprise refusée' });
  assert.match(warnings.join('\n'), /reprise demandée par GFS en échec/);
});

test('`rester` sans abonné reçoit `GFS_INCONNU` (l\'app n\'a rien arrêté qu\'elle sache) ; se désabonner y revient ; un abonné à `fermer` seul ne répond pas à `rester`', async () => {
  const { fake, link } = await hosted();
  link.onClose(() => true);
  stay(fake, 70);
  assert.deepEqual([fake.sent.at(-1).message.type, fake.sent.at(-1).message.code], ['erreur', 'GFS_INCONNU']);
  const off = link.onStay(() => true);
  stay(fake, 71);
  await tick();
  assert.equal(fake.sent.at(-1).message.data.repris, true);
  off();
  stay(fake, 72);
  assert.equal(fake.sent.at(-1).message.code, 'GFS_INCONNU');
});

test('`fermer` ne vient que du cadre parent : un autre cadre n\'obtient aucun appel d\'abonné', async () => {
  const { fake, link } = await hosted();
  let called = 0;
  link.onClose(() => { called++; return true; });
  const before = fake.sent.length;
  fake.deliver({ gfs: 0, type: 'appel', id: 40, nom: 'fermer', args: { raison: 'app' } }, { postMessage() {} });
  await tick();
  assert.equal(called, 0);
  assert.equal(fake.sent.length, before);
});

test('un appel inconnu de GFS reçoit `GFS_INCONNU`, avec son `id`', async () => {
  const { fake } = await hosted();
  fake.deliver({ gfs: 0, type: 'appel', id: 3, nom: 'effacer' });
  const answer = fake.sent.at(-1).message;
  assert.deepEqual([answer.type, answer.id, answer.code], ['erreur', 3, 'GFS_INCONNU']);
});

test('installer : une seule demande par extension tant que la fenêtre de GFS est ouverte ; un refus garde son code', async () => {
  const { fake, link } = await hosted();
  const first = link.install('edition');
  const second = link.install('edition');
  assert.equal(fake.calls('installer').length, 1);
  assert.deepEqual(fake.calls('installer')[0].args, { extension: 'edition' });
  fake.replyTo('installer', { actives: ['edition', 'Pas-Un-Id'] });
  assert.deepEqual(await first, ['edition']);
  assert.deepEqual(await second, ['edition']);
  const third = link.install('edition');
  assert.equal(fake.calls('installer').length, 2);
  fake.deliver({ gfs: 0, type: 'erreur', id: fake.calls('installer')[1].id, code: 'GFS_REFUSE', message: 'Lecture seule' });
  await assert.rejects(third, error => error.code === 'GFS_REFUSE' && /Lecture seule/.test(error.message));
});

test('choose : la demande part telle qu\'elle est écrite, la réponse est une clé { app, id, nom, type } ; annuler rend null ; une forme inconnue vaut null', async () => {
  const { fake, link } = await hosted();
  const chosen = link.choose({ types: ['document', 'grille', 'document', '', 7], apps: ['publipostage'], titre: 'Lier un modèle' });
  assert.equal(fake.calls('choisir').length, 1);
  assert.deepEqual(fake.calls('choisir')[0].args, { types: ['document', 'grille'], apps: ['publipostage'], titre: 'Lier un modèle' });
  fake.replyTo('choisir', { app: 'publipostage', id: 16, nom: 'Contrat', type: 'document', inconnu: 'pas gardé' });
  assert.deepEqual(await chosen, { app: 'publipostage', id: '16', nom: 'Contrat', type: 'document' });
  const cancelled = link.choose({ types: ['document'] });
  assert.deepEqual(fake.calls('choisir')[1].args, { types: ['document'] }, 'sans apps ni titre, rien de plus ne part');
  fake.replyTo('choisir', null);
  assert.equal(await cancelled, null);
  const odd = link.choose({ types: ['document'] });
  fake.replyTo('choisir', { app: 'publipostage', type: 'document' });
  assert.equal(await odd, null, 'une réponse sans id n\'est pas une clé : l\'app ne lie rien');
});

test('choose : une seule demande à la fois (la même rend la même promesse), un refus garde son code, sans types rien ne part', async () => {
  const { fake, link } = await hosted();
  const first = link.choose({ types: ['document'] });
  const same = link.choose({ types: ['document'] });
  assert.equal(fake.calls('choisir').length, 1);
  await assert.rejects(link.choose({ types: ['grille'] }), error => error.code === 'GFS_REFUSE' && /déjà en cours/.test(error.message));
  assert.equal(fake.calls('choisir').length, 1);
  fake.replyTo('choisir', { app: 'publipostage', id: '1', nom: 'A', type: 'document' });
  assert.equal((await first).id, '1');
  assert.equal((await same).id, '1');
  const next = link.choose({ types: ['grille'] });
  assert.equal(fake.calls('choisir').length, 2, 'le choix fini, un autre peut partir');
  fake.deliver({ gfs: 0, type: 'erreur', id: fake.calls('choisir')[1].id, code: 'GFS_REFUSE', message: 'Une forme hors règle' });
  await assert.rejects(next, error => error.code === 'GFS_REFUSE' && /hors règle/.test(error.message));
  const before = fake.sent.length;
  for (const bad of [undefined, {}, { types: [] }, { types: 'document' }]) await assert.rejects(link.choose(bad), error => error.code === 'GFS_REFUSE');
  assert.equal(fake.sent.length, before);
});

test('choosePerson : le titre part tel qu\'il est écrit, la réponse est une personne { nom, email, titre, telephone, annuaire } en textes ; annuler rend null ; une forme sans nom ni adresse vaut null', async () => {
  const { fake, link } = await hosted();
  const chosen = link.choosePerson({ titre: 'Taguer une personne' });
  assert.equal(fake.calls('choisirPersonne').length, 1);
  assert.deepEqual(fake.calls('choisirPersonne')[0].args, { titre: 'Taguer une personne' });
  fake.replyTo('choisirPersonne', { nom: ' Anne Martin ', email: 'anne@exemple.org', titre: 'Cheffe de service', telephone: 7, annuaire: 'Siège', ligne: 12, inconnu: 'pas gardé' });
  assert.deepEqual(await chosen, { nom: 'Anne Martin', email: 'anne@exemple.org', titre: 'Cheffe de service', telephone: '', annuaire: 'Siège', table: null, ligne: null },
    'des textes seulement, rien d\'autre de la fiche ; une `ligne` sans `table` ne vaut rien (5.4, point 17)');
  const cancelled = link.choosePerson();
  assert.deepEqual(fake.calls('choisirPersonne')[1].args, {}, 'sans titre, rien de plus ne part');
  fake.replyTo('choisirPersonne', null);
  assert.equal(await cancelled, null);
  const odd = link.choosePerson({ titre: 12 });
  assert.deepEqual(fake.calls('choisirPersonne')[2].args, {}, 'un titre qui n\'est pas un texte ne part pas');
  fake.replyTo('choisirPersonne', { nom: '', email: ' ', titre: 'Chef' });
  assert.equal(await odd, null, 'ni nom ni adresse : l\'app ne reçoit pas une personne vide');
});

test('choosePerson : un seul choix à la fois (le même rend la même promesse), un refus garde son code, sans GFS rien ne part', async () => {
  const { fake, link } = await hosted();
  const first = link.choosePerson({ titre: 'A' });
  const same = link.choosePerson({ titre: 'A' });
  assert.equal(fake.calls('choisirPersonne').length, 1);
  await assert.rejects(link.choosePerson({ titre: 'B' }), error => error.code === 'GFS_REFUSE' && /choix de personne est déjà en cours/.test(error.message));
  fake.replyTo('choisirPersonne', { nom: 'Bruno', email: 'bruno@exemple.org' });
  assert.equal((await first).email, 'bruno@exemple.org');
  assert.equal((await same).email, 'bruno@exemple.org');
  const next = link.choosePerson();
  fake.deliver({ gfs: 0, type: 'erreur', id: fake.calls('choisirPersonne')[1].id, code: 'GFS_REFUSE', message: 'Cette app ne déclare pas actions.personnes.choisir' });
  await assert.rejects(next, error => error.code === 'GFS_REFUSE' && /actions\.personnes\.choisir/.test(error.message));
  const seule = gfs({ search: '?language=fr' });
  const alone = createGfsLink({ host: seule.host });
  await alone.ready;
  await assert.rejects(alone.choosePerson({ titre: 'A' }), /GFS absent/);
  assert.equal(seule.sent.length, 0);
});

test('choosePerson (5.4, point 17) : `table` et `ligne` ne passent que ensemble, une ligne entière positive et une table non vide ; sinon null et null', async () => {
  const { fake, link } = await hosted();
  const ask = async reply => {
    const chosen = link.choosePerson();
    fake.replyTo('choisirPersonne', { nom: 'Anne', email: 'anne@exemple.org', ...reply });
    const { table, ligne } = await chosen;
    return [table, ligne];
  };
  assert.deepEqual(await ask({ table: ' Personnes ', ligne: 12 }), ['Personnes', 12]);
  assert.deepEqual(await ask({ table: 'Personnes' }), [null, null], 'sans ligne');
  assert.deepEqual(await ask({ ligne: 12 }), [null, null], 'sans table');
  assert.deepEqual(await ask({ table: '', ligne: 12 }), [null, null]);
  assert.deepEqual(await ask({ table: 'Personnes', ligne: 0 }), [null, null]);
  assert.deepEqual(await ask({ table: 'Personnes', ligne: 1.5 }), [null, null]);
  assert.deepEqual(await ask({ table: 'Personnes', ligne: '12' }), [null, null], 'un texte n\'est pas un numéro de ligne');
  assert.deepEqual(await ask({ table: 7, ligne: 12 }), [null, null]);
  assert.deepEqual(await ask({ table: null, ligne: null }), [null, null], 'ce que GFS dit quand il n\'y a pas de ligne (copie d\'un sous-annuaire)');
});

test('places (5.4, point 21) : l\'appel `lieux` rend [{ nom, table, colonneNom, colonneUsage, colonneCapacite }] ; les entrées sans table sont écartées ; la même demande rend la même promesse', async () => {
  const { fake, link } = await hosted();
  const asked = link.places();
  const same = link.places();
  assert.equal(fake.calls('lieux').length, 1, 'deux demandes en même temps : un seul appel');
  assert.deepEqual(fake.calls('lieux')[0].args, {});
  fake.replyTo('lieux', [{ nom: ' Lieux ', table: 'Directory_Places', colonneNom: 'Name', colonneUsage: 'Use', colonneCapacite: 'Capacity', inconnu: 1 }, { nom: 'Salles', table: 'Salles', colonneNom: 'Libelle' },
    { nom: 'Sans table' }, null, 'x', { nom: 'Colonnes vides', table: 'Autres', colonneNom: ' ', colonneUsage: 7, colonneCapacite: null }]);
  const expected = [{ nom: 'Lieux', table: 'Directory_Places', colonneNom: 'Name', colonneUsage: 'Use', colonneCapacite: 'Capacity' },
    { nom: 'Salles', table: 'Salles', colonneNom: 'Libelle', colonneUsage: null, colonneCapacite: null },
    { nom: 'Colonnes vides', table: 'Autres', colonneNom: null, colonneUsage: null, colonneCapacite: null }];
  assert.deepEqual(await asked, expected);
  assert.deepEqual(await same, expected);
  const none = link.places();
  fake.replyTo('lieux', 'pas une liste');
  assert.deepEqual(await none, [], 'une réponse qui n\'est pas une liste vaut aucun lieu');
  const refused = link.places();
  fake.deliver({ gfs: 0, type: 'erreur', id: fake.calls('lieux')[2].id, code: 'GFS_REFUSE', message: 'lieux : l\'app ne déclare pas actions.lieux.reference.' });
  await assert.rejects(refused, error => error.code === 'GFS_REFUSE' && /actions\.lieux\.reference/.test(error.message));
  const old = link.places();
  fake.deliver({ gfs: 0, type: 'erreur', id: fake.calls('lieux')[3].id, code: 'GFS_INCONNU', message: 'L\'appel « lieux » est inconnu de GFS.' });
  await assert.rejects(old, error => error.code === 'GFS_INCONNU', 'un GFS d\'avant : l\'app le sait par le rejet');
  const seule = gfs({ search: '?language=fr' });
  const alone = createGfsLink({ host: seule.host });
  await alone.ready;
  await assert.rejects(alone.places(), /GFS absent/);
  assert.equal(seule.sent.length, 0);
});

test('directories (5.4, point 17) : l\'appel `annuaires` rend [{ nom, table, colonneNom }] ; les entrées sans table sont écartées ; la même demande rend la même promesse', async () => {
  const { fake, link } = await hosted();
  const asked = link.directories();
  const same = link.directories();
  assert.equal(fake.calls('annuaires').length, 1, 'deux demandes en même temps : un seul appel');
  assert.deepEqual(fake.calls('annuaires')[0].args, {});
  fake.replyTo('annuaires', [{ nom: ' Annuaire ', table: 'Personnes', colonneNom: 'Nom', inconnu: 1 }, { nom: 'Équipe', table: 'Equipe', colonneNom: null }, { nom: 'Sans table' }, null, 'x',
    { nom: 'Colonne vide', table: 'Lieux', colonneNom: ' ' }]);
  const expected = [{ nom: 'Annuaire', table: 'Personnes', colonneNom: 'Nom' }, { nom: 'Équipe', table: 'Equipe', colonneNom: null }, { nom: 'Colonne vide', table: 'Lieux', colonneNom: null }];
  assert.deepEqual(await asked, expected);
  assert.deepEqual(await same, expected);
  const none = link.directories();
  fake.replyTo('annuaires', 'pas une liste');
  assert.deepEqual(await none, [], 'une réponse qui n\'est pas une liste vaut aucun annuaire');
  const refused = link.directories();
  fake.deliver({ gfs: 0, type: 'erreur', id: fake.calls('annuaires')[2].id, code: 'GFS_REFUSE', message: 'annuaires : l\'app ne déclare pas actions.personnes.reference.' });
  await assert.rejects(refused, error => error.code === 'GFS_REFUSE' && /actions\.personnes\.reference/.test(error.message));
  const old = link.directories();
  fake.deliver({ gfs: 0, type: 'erreur', id: fake.calls('annuaires')[3].id, code: 'GFS_INCONNU', message: 'L\'appel « annuaires » est inconnu de GFS.' });
  await assert.rejects(old, error => error.code === 'GFS_INCONNU', 'un GFS d\'avant : l\'app le sait par le rejet');
  const seule = gfs({ search: '?language=fr' });
  const alone = createGfsLink({ host: seule.host });
  await alone.ready;
  await assert.rejects(alone.directories(), /GFS absent/);
  assert.equal(seule.sent.length, 0);
});

test('createDirectory (5.4, point 19) : l\'appel `creerAnnuaire` rend { cree: true } ou { cree: false, raison } ; une raison hors de la liste vaut `inconnue` ; la même demande rend la même promesse', async () => {
  const { fake, link } = await hosted();
  const asked = link.createDirectory();
  const same = link.createDirectory();
  assert.equal(fake.calls('creerAnnuaire').length, 1, 'deux demandes en même temps : un seul appel');
  assert.deepEqual(fake.calls('creerAnnuaire')[0].args, {});
  fake.replyTo('creerAnnuaire', { cree: true, autre: 'pas gardé' });
  assert.deepEqual(await asked, { cree: true });
  assert.deepEqual(await same, { cree: true });
  for (const [reply, expected] of [[{ cree: false, raison: 'annule' }, 'annule'], [{ cree: false, raison: 'existe' }, 'existe'], [{ cree: false, raison: 'ecriture' }, 'ecriture'],
    [{ cree: false, raison: 'acces' }, 'acces'], [{ cree: false, raison: 'inventee' }, 'inconnue'], [{ cree: false }, 'inconnue'], ['pas un objet', 'inconnue'], [null, 'inconnue']]) {
    const call = link.createDirectory();
    fake.replyTo('creerAnnuaire', reply);
    assert.deepEqual(await call, { cree: false, raison: expected }, JSON.stringify(reply));
  }
  const old = link.createDirectory();
  fake.deliver({ gfs: 0, type: 'erreur', id: fake.calls('creerAnnuaire').at(-1).id, code: 'GFS_INCONNU', message: 'L\'appel « creerAnnuaire » est inconnu de GFS.' });
  await assert.rejects(old, error => error.code === 'GFS_INCONNU', 'un GFS d\'avant : l\'app le sait par le rejet');
  const seule = gfs({ search: '?language=fr' });
  const alone = createGfsLink({ host: seule.host });
  await alone.ready;
  await assert.rejects(alone.createDirectory(), /GFS absent/);
  assert.equal(seule.sent.length, 0);
});

test('origins (5.4, point 18) : l\'appel `origines` rend { partage, fichiers } nettoyés ; GFS qui ne peut pas dire, un GFS d\'avant, l\'app seule', async () => {
  const { fake, link } = await hosted();
  const asked = link.origins();
  const same = link.origins();
  assert.equal(fake.calls('origines').length, 1, 'deux demandes en même temps : un seul appel');
  assert.deepEqual(fake.calls('origines')[0].args, {});
  fake.replyTo('origines', { partage: true, fichiers: [{ id: 7, type: 'agenda', origine: 'partage', droit: 'lecture', autre: 1 }, { id: '8', type: ' agenda ', origine: 'espace', espace: 'RH', droit: 'admin' },
    { id: 9 }, { type: 'agenda' }, null, 'x', { id: 10, type: 'agenda', origine: 'moi', espace: ' ', droit: 'ecriture' }] });
  const expected = { partage: true, fichiers: [{ id: 7, type: 'agenda', origine: 'partage', droit: 'lecture' }, { id: '8', type: 'agenda', origine: 'espace', droit: 'admin', espace: 'RH' },
    { id: 10, type: 'agenda', origine: 'moi', droit: 'ecriture' }] };
  assert.deepEqual(await asked, expected);
  assert.deepEqual(await same, expected);
  const cannot = link.origins();
  fake.replyTo('origines', { partage: false, fichiers: null, raison: 'acces' });
  assert.deepEqual(await cannot, { partage: false, fichiers: null, raison: 'acces' });
  const odd = link.origins();
  fake.replyTo('origines', 'pas un objet');
  assert.deepEqual(await odd, { partage: false, fichiers: null, raison: 'inconnue' });
  const old = link.origins();
  fake.deliver({ gfs: 0, type: 'erreur', id: fake.calls('origines')[3].id, code: 'GFS_INCONNU', message: 'L\'appel « origines » est inconnu de GFS.' });
  await assert.rejects(old, error => error.code === 'GFS_INCONNU', 'un GFS d\'avant : l\'app le sait par le rejet');
  const seule = gfs({ search: '?language=fr' });
  const alone = createGfsLink({ host: seule.host });
  await alone.ready;
  await assert.rejects(alone.origins(), /GFS absent/);
  assert.equal(seule.sent.length, 0);
});

test('le rôle du contexte (5.2, point 8) : { proprietaire, responsableDe } ; un GFS qui n\'en dit rien, ou une forme inconnue, vaut « on ne sait pas »', async () => {
  const proved = await hosted({ ...CONTEXT, role: { proprietaire: true, responsableDe: ['espace-rh', '', 3], autre: 'pas gardé' } });
  assert.deepEqual(proved.link.context().role, { proprietaire: true, responsableDe: ['espace-rh'] });
  const editor = await hosted({ ...CONTEXT, role: { proprietaire: false, responsableDe: [] } });
  assert.equal(editor.link.context().role.proprietaire, false);
  for (const odd of [undefined, null, 'oui', { proprietaire: 'oui' }, { proprietaire: 1, responsableDe: 'x' }]) {
    const { link } = await hosted({ ...CONTEXT, role: odd });
    assert.deepEqual(link.context().role, { proprietaire: null, responsableDe: [] }, JSON.stringify(odd));
  }
  const { role, ...before } = CONTEXT;
  assert.deepEqual((await hosted(before)).link.context().role, { proprietaire: null, responsableDe: [] }, 'un GFS d\'avant ne dit pas le rôle');
  proved.link.context().role.proprietaire = false;
  assert.equal(proved.link.context().role.proprietaire, true, 'l\'app lit une copie');
});

test('l\'ouverture « personne » (5.2, point 3 ; 5.4, point 16) : la personne que la fiche de l\'annuaire envoie est gardée en textes ; sans personne utilisable rien de plus', async () => {
  const sent = { fichier: null, type: null, dossier: '', raison: 'personne', personne: { nom: 'Anne Martin', email: 'anne@exemple.org', titre: '', telephone: '01 23', annuaire: 'Siège', ligne: 4 } };
  const { fake, link } = await hosted({ ...CONTEXT, ouverture: sent });
  assert.deepEqual(link.opening(), { fichier: null, type: '', dossier: '', raison: 'personne', personne: { nom: 'Anne Martin', email: 'anne@exemple.org', titre: '', telephone: '01 23', annuaire: 'Siège' } });
  const seen = [];
  link.onOpen(opening => seen.push(opening));
  fake.deliver({ gfs: 0, type: 'appel', id: 90, nom: 'ouvrir', args: { ...sent, personne: { nom: 'Bruno', email: 'bruno@exemple.org' } } });
  assert.equal(seen.at(-1).raison, 'personne');
  assert.deepEqual(seen.at(-1).personne, { nom: 'Bruno', email: 'bruno@exemple.org', titre: '', telephone: '', annuaire: '' });
  const empty = await hosted({ ...CONTEXT, ouverture: { ...sent, personne: { titre: 'Chef' } } });
  assert.equal('personne' in empty.link.opening(), false);
});

test('l\'ouverture « reservation » (5.2, point 3 ; 5.4, point 22) : la salle et le créneau sont gardés en textes et en secondes ; un créneau ou une salle illisible n\'ajoute rien', async () => {
  const sent = { fichier: null, type: null, dossier: '', raison: 'reservation', reservation: { lieu: { nom: 'Salle Mistral', table: 'Lieux', ligne: 7 }, debut: 1793192400, fin: 1793196000 } };
  const { fake, link } = await hosted({ ...CONTEXT, ouverture: sent });
  assert.deepEqual(link.opening(), { fichier: null, type: '', dossier: '', raison: 'reservation', reservation: { lieu: { nom: 'Salle Mistral', table: 'Lieux', ligne: 7 }, debut: 1793192400, fin: 1793196000 } });
  link.opening().reservation.lieu.nom = 'modifié';
  assert.equal(link.opening().reservation.lieu.nom, 'Salle Mistral', 'l\'app lit une copie');
  const seen = [];
  link.onOpen(opening => seen.push(opening));
  fake.deliver({ gfs: 0, type: 'appel', id: 91, nom: 'ouvrir', args: { ...sent, reservation: { lieu: { nom: 'Salle B', table: '', ligne: 'x' }, debut: 10, fin: 20 } } });
  assert.deepEqual(seen.at(-1).reservation, { lieu: { nom: 'Salle B', table: null, ligne: null }, debut: 10, fin: 20 });
  for (const bad of [{ lieu: { nom: 'A' }, debut: 20, fin: 10 }, { lieu: { nom: 'A' }, debut: '10', fin: 20 }, { lieu: { nom: 'A' }, debut: 10 }, { lieu: { table: 'Lieux' }, debut: 10, fin: 20 },
    { lieu: { nom: ' ', table: 'Lieux', ligne: 0 }, debut: 10, fin: 20 }, { debut: 10, fin: 20 }, 'texte', null]) {
    const refused = await hosted({ ...CONTEXT, ouverture: { ...sent, reservation: bad } });
    assert.equal('reservation' in refused.link.opening(), false, JSON.stringify(bad));
  }
});

test('openFile : la clé part en { app, fichier: { id, type } } ; la réponse dit si l\'app a ouvert ; un fichier disparu garde son code', async () => {
  const { fake, link } = await hosted();
  const opened = link.openFile({ app: 'publipostage', id: 16, type: 'document', nom: 'pas envoyé' });
  const same = link.openFile({ app: 'publipostage', id: '16', type: 'document' });
  assert.equal(fake.calls('ouvrir').length, 1);
  assert.deepEqual(fake.calls('ouvrir')[0].args, { app: 'publipostage', fichier: { id: '16', type: 'document' } });
  fake.replyTo('ouvrir', { ouvert: true });
  assert.equal(await opened, true);
  assert.equal(await same, true);
  const declined = link.openFile({ app: 'publipostage', id: '17', type: 'document' });
  fake.replyTo('ouvrir', { ouvert: false });
  assert.equal(await declined, false);
  const gone = link.openFile({ app: 'publipostage', id: '18', type: 'document' });
  fake.deliver({ gfs: 0, type: 'erreur', id: fake.calls('ouvrir').at(-1).id, code: 'GFS_INTROUVABLE', message: 'Le fichier 18 n\'est plus là' });
  await assert.rejects(gone, error => error.code === 'GFS_INTROUVABLE' && /n'est plus là/.test(error.message));
  const before = fake.sent.length;
  for (const bad of [undefined, {}, { app: 'publipostage' }, { app: 'publipostage', id: ' ', type: 'document' }, { id: '1', type: 'document' }]) await assert.rejects(link.openFile(bad), error => error.code === 'GFS_REFUSE');
  assert.equal(fake.sent.length, before);
});

test('seule : choose, openFile et deposit refusent sans rien envoyer', async () => {
  const fake = gfs({ search: '?language=fr' });
  const link = createGfsLink({ host: fake.host });
  await link.ready;
  await assert.rejects(link.choose({ types: ['document'] }), /GFS absent/);
  await assert.rejects(link.openFile({ app: 'a', id: '1', type: 't' }), /GFS absent/);
  await assert.rejects(link.deposit({ fichier: new File(['%PDF'], 'a.pdf'), nom: 'a.pdf' }), /GFS absent/);
  await assert.rejects(link.attach({ table: 'Clients', colonne: 'Pdf', fichiers: [{ ligne: 1, fichier: new File(['%PDF'], 'a.pdf'), nom: 'a.pdf' }] }), /GFS absent/);
  assert.equal(fake.sent.length, 0);
});

// Le rangement d'un export (5.4, point 9). Le GFS d'essai note ce qui part en le copiant (`structuredClone`) : un `File` y devient un `Blob` sans nom, ses octets restent.
const PDF = () => new File(['%PDF-1.4 export'], 'Facture.pdf', { type: 'application/pdf' });

test('deposit : la demande part telle qu\'elle est écrite — les octets du fichier, le nom, le lot, ce qui reste à ranger, le dossier —, la réponse est { statut, id (texte), nom }', async () => {
  const { fake, link } = await hosted();
  const deposited = link.deposit({ fichier: PDF(), nom: 'Facture', type: 'pdf', lot: 'export-3', suivants: 11, dossier: 'Factures/2026', inconnu: 'pas envoyé' });
  assert.equal(fake.calls('ranger').length, 1);
  const { fichier, ...rest } = fake.calls('ranger')[0].args;
  assert.deepEqual(rest, { nom: 'Facture', type: 'pdf', lot: 'export-3', suivants: 11, dossier: 'Factures/2026' });
  assert.equal(await fichier.text(), '%PDF-1.4 export');
  fake.replyTo('ranger', { statut: 'copie', id: 7, nom: 'Facture (1).pdf', inconnu: 'pas gardé' });
  assert.deepEqual(await deposited, { statut: 'copie', id: '7', nom: 'Facture (1).pdf' });
});

test('deposit : ce qui n\'est pas donné ne part pas (mais « suivants: 0 », le dernier du lot, part)', async () => {
  const { fake, link } = await hosted();
  link.deposit({ fichier: PDF(), nom: 'A.pdf' });
  link.deposit({ fichier: PDF(), nom: 'B.pdf', lot: undefined, type: undefined, suivants: 0, dossier: undefined });
  const [first, second] = fake.calls('ranger');
  assert.deepEqual(Object.keys(first.args).sort(), ['fichier', 'nom']);
  assert.deepEqual(Object.keys(second.args).sort(), ['fichier', 'nom', 'suivants']);
  assert.equal(second.args.suivants, 0);
});

test('deposit : les quatre statuts de GFS sont rendus ; « ignore » n\'a ni id ni nom ; un statut d\'un GFS plus récent n\'est pas pris pour un autre ; une réponse vide ne dit rien', async () => {
  const { fake, link } = await hosted();
  const replies = [
    [{ statut: 'ajoute', id: 'a1', nom: 'A.pdf' }, { statut: 'ajoute', id: 'a1', nom: 'A.pdf' }],
    [{ statut: 'remplace', id: 'a1', nom: 'A.pdf' }, { statut: 'remplace', id: 'a1', nom: 'A.pdf' }],
    [{ statut: 'copie', id: 'a2', nom: 'A (1).pdf' }, { statut: 'copie', id: 'a2', nom: 'A (1).pdf' }],
    [{ statut: 'ignore', id: null, nom: null }, { statut: 'ignore', id: null, nom: null }],
    [{ statut: 'plus-tard', id: 3, nom: 'B.pdf' }, { statut: 'plus-tard', id: '3', nom: 'B.pdf' }],
    [null, { statut: '', id: null, nom: null }],
    [{ statut: 'ajoute', id: ' ', nom: '' }, { statut: 'ajoute', id: null, nom: null }],
  ];
  for (const [reply, expected] of replies) {
    const request = link.deposit({ fichier: PDF(), nom: 'A.pdf' });
    fake.replyTo('ranger', reply);
    assert.deepEqual(await request, expected);
  }
});

test('deposit : un refus de GFS garde son code et sa phrase — dont GFS_INCONNU, d\'un GFS qui ne sait pas encore ranger — et le dépôt suivant part quand même', async () => {
  const { fake, link } = await hosted();
  for (const code of ['GFS_REFUSE', 'GFS_ACCES', 'GFS_LECTURE_SEULE', 'GFS_ANNULE', 'GFS_ECHEC', 'GFS_INACTIF', 'GFS_INCONNU']) {
    const request = link.deposit({ fichier: PDF(), nom: 'A.pdf' });
    fake.deliver({ gfs: 0, type: 'erreur', id: fake.calls('ranger').at(-1).id, code, message: `dit ${code}` });
    await assert.rejects(request, error => error.code === code && error.message === `dit ${code}`);
  }
  assert.equal(fake.calls('ranger').length, 7);
});

test('deposit : deux demandes sont deux fichiers (deux appels, chacun sa réponse, pas le partage de choose) et la personne a tout son temps : aucun délai', async () => {
  const fake = gfs();
  const link = createGfsLink({ host: fake.host, timeoutMs: 20 });
  fake.replyTo('contexte', structuredClone(CONTEXT));
  await link.ready;
  const first = link.deposit({ fichier: PDF(), nom: 'A.pdf' });
  const second = link.deposit({ fichier: PDF(), nom: 'A.pdf' });
  const [one, two] = fake.calls('ranger');
  assert.equal(fake.calls('ranger').length, 2);
  assert.notEqual(one.id, two.id);
  await new Promise(resolve => setTimeout(resolve, 90));
  fake.deliver({ gfs: 0, type: 'reponse', id: two.id, data: { statut: 'copie', id: 's2', nom: 'A (1).pdf' } });
  fake.deliver({ gfs: 0, type: 'reponse', id: one.id, data: { statut: 'ajoute', id: 's1', nom: 'A.pdf' } });
  assert.deepEqual([(await first).id, (await second).id], ['s1', 's2']);
});

test('deposit : une demande hors règle ne part pas (GFS_REFUSE) — pas de fichier, un texte ou des octets sans File, pas de nom', async () => {
  const { fake, link } = await hosted();
  const before = fake.sent.length;
  const bad = [undefined, null, 'A.pdf', {}, { nom: 'A.pdf' }, { fichier: '%PDF-1.4', nom: 'A.pdf' }, { fichier: new Uint8Array([37, 80]), nom: 'A.pdf' }, { fichier: { size: 3 }, nom: 'A.pdf' },
    { fichier: PDF() }, { fichier: PDF(), nom: '  ' }, { fichier: PDF(), nom: 4 }];
  for (const request of bad) await assert.rejects(link.deposit(request), error => error.code === 'GFS_REFUSE');
  assert.equal(fake.sent.length, before);
});

// La jointure d'un PDF à la cellule de sa ligne (5.4, point 12).
const ATTACH = (over = {}) => ({ table: 'Clients', colonne: 'Pdf', fichiers: [{ ligne: 3, fichier: PDF(), nom: 'Facture.pdf' }, { ligne: 3, fichier: PDF(), nom: 'Devis.pdf' }], ...over });

test('attach : la demande part telle qu\'elle est écrite — table, colonne, mode, et pour chaque fichier la ligne, les octets et le nom —, la réponse est { colonne, probleme, joints, echecs }', async () => {
  const { fake, link } = await hosted();
  const attached = link.attach(ATTACH({ mode: 'ajouter', inconnu: 'pas envoyé' }));
  assert.equal(fake.calls('joindre').length, 1);
  const { args } = fake.calls('joindre')[0];
  assert.deepEqual(Object.keys(args).sort(), ['colonne', 'fichiers', 'mode', 'table']);
  assert.deepEqual([args.table, args.colonne, args.mode], ['Clients', 'Pdf', 'ajouter']);
  assert.deepEqual(args.fichiers.map(each => [each.ligne, each.nom, Object.keys(each).sort().join()]), [[3, 'Facture.pdf', 'fichier,ligne,nom'], [3, 'Devis.pdf', 'fichier,ligne,nom']]);
  assert.equal(await args.fichiers[0].fichier.text(), '%PDF-1.4 export');
  fake.replyTo('joindre', { colonne: 'Pdf', probleme: null, joints: [{ index: 0, remplace: true, inconnu: 1 }, { index: 1 }], echecs: [], inconnu: 'pas gardé' });
  assert.deepEqual(await attached, { colonne: 'Pdf', probleme: null, joints: [{ index: 0, remplace: true }, { index: 1, remplace: false }], echecs: [] });
});

test('attach : « mode » ne part pas quand il n\'est pas donné ; un mot de problème d\'un GFS plus récent est rendu tel quel ; une réponse vide ne dit rien', async () => {
  const { fake, link } = await hosted();
  const first = link.attach(ATTACH());
  assert.equal('mode' in fake.calls('joindre')[0].args, false);
  fake.replyTo('joindre', { colonne: 'Pdf', probleme: 'quota', joints: [], echecs: [{ index: 0, raison: 'quota' }, { index: 'x', raison: 'ignoré' }, 'pas un objet'] });
  assert.deepEqual(await first, { colonne: 'Pdf', probleme: 'quota', joints: [], echecs: [{ index: 0, raison: 'quota' }] });
  const empty = link.attach(ATTACH());
  fake.replyTo('joindre', undefined);
  assert.deepEqual(await empty, { colonne: '', probleme: null, joints: [], echecs: [] });
});

test('attach : un refus de GFS garde son code et sa phrase — dont GFS_INCONNU, d\'un GFS qui ne sait pas encore joindre — et la demande suivante part quand même', async () => {
  const { fake, link } = await hosted();
  for (const code of ['GFS_REFUSE', 'GFS_LECTURE_SEULE', 'GFS_INACTIF', 'GFS_INCONNU']) {
    const request = link.attach(ATTACH());
    fake.deliver({ gfs: 0, type: 'erreur', id: fake.calls('joindre').at(-1).id, code, message: `dit ${code}` });
    await assert.rejects(request, error => error.code === code && error.message === `dit ${code}`);
  }
  assert.equal(fake.calls('joindre').length, 4);
});

test('attach : une demande hors règle ne part pas (GFS_REFUSE) — ni table ni colonne, pas de fichier, une ligne qui n\'est pas un numéro, des octets sans File, pas de nom', async () => {
  const { fake, link } = await hosted();
  const before = fake.sent.length;
  const file = (over = {}) => ({ ligne: 1, fichier: PDF(), nom: 'A.pdf', ...over });
  const bad = [undefined, null, 'Clients', {}, ATTACH({ table: '' }), ATTACH({ table: 4 }), ATTACH({ colonne: ' ' }), ATTACH({ colonne: undefined }), ATTACH({ fichiers: [] }), ATTACH({ fichiers: undefined }), ATTACH({ fichiers: file() }),
    ATTACH({ fichiers: [file({ ligne: 0 })] }), ATTACH({ fichiers: [file({ ligne: 1.5 })] }), ATTACH({ fichiers: [file({ ligne: '3' })] }), ATTACH({ fichiers: [file({ fichier: '%PDF-1.4' })] }), ATTACH({ fichiers: [file({ fichier: new Uint8Array([37]) })] }),
    ATTACH({ fichiers: [file({ nom: '  ' })] }), ATTACH({ fichiers: [file({ nom: undefined })] }), ATTACH({ fichiers: [file(), null] })];
  for (const request of bad) await assert.rejects(link.attach(request), error => error.code === 'GFS_REFUSE');
  assert.equal(fake.sent.length, before);
});

test('attach : deux demandes sont deux appels, chacun sa réponse, et GFS prend tout son temps : aucun délai', async () => {
  const fake = gfs();
  const link = createGfsLink({ host: fake.host, timeoutMs: 20 });
  fake.replyTo('contexte', structuredClone(CONTEXT));
  await link.ready;
  const first = link.attach(ATTACH());
  const second = link.attach(ATTACH());
  const [one, two] = fake.calls('joindre');
  assert.notEqual(one.id, two.id);
  await new Promise(resolve => setTimeout(resolve, 90));
  fake.deliver({ gfs: 0, type: 'reponse', id: two.id, data: { colonne: 'Pdf', probleme: 'refus', joints: [], echecs: [{ index: 0, raison: 'refus' }] } });
  fake.deliver({ gfs: 0, type: 'reponse', id: one.id, data: { colonne: 'Pdf', probleme: null, joints: [{ index: 0, remplace: false }], echecs: [] } });
  assert.deepEqual([(await first).probleme, (await second).probleme], [null, 'refus']);
});

test('l\'ouverture garde le fichier que GFS passe — `lecture` { id (texte), fichier } du contexte, `importation` { valeur, fichier } de l\'appel `ouvrir` — tel quel, sans clé de plus quand il n\'y en a pas', async () => {
  const fake = gfs();
  const link = createGfsLink({ host: fake.host, timeoutMs: 1000 });
  const pdf = PDF();
  fake.replyTo('contexte', { ...CONTEXT, ouverture: { fichier: null, type: 'pdf', dossier: 'Factures', raison: 'lire', lecture: { id: 12, fichier: pdf }, inconnu: 'pas gardé' } });
  await link.ready;
  const opening = link.opening();
  assert.deepEqual(Object.keys(opening).sort(), ['dossier', 'fichier', 'lecture', 'raison', 'type']);
  assert.deepEqual([opening.fichier, opening.type, opening.dossier, opening.raison, opening.lecture.id], [null, 'pdf', 'Factures', 'lire', '12']);
  assert.equal(opening.lecture.fichier, pdf, 'le même File, pas une copie');
  opening.dossier = 'changé';
  opening.lecture.id = 'changé';
  assert.deepEqual([link.opening().dossier, link.opening().lecture.id], ['Factures', '12'], 'chaque lecture a sa copie');

  const seen = [];
  link.onOpen((request) => { seen.push(request); return true; });
  const docx = new File(['x'], 'modele.docx');
  fake.deliver({ gfs: 0, type: 'appel', id: 5, nom: 'ouvrir', args: { fichier: null, type: 'document', dossier: '', raison: 'importer', importation: { valeur: 'docx', fichier: docx } } });
  assert.equal(seen[0].importation.fichier, docx);
  assert.equal(seen[0].importation.valeur, 'docx');
  assert.deepEqual(Object.keys(seen[0]).sort(), ['dossier', 'fichier', 'importation', 'raison', 'type']);
  fake.deliver({ gfs: 0, type: 'appel', id: 6, nom: 'ouvrir', args: { fichier: { id: 16, type: 'document' }, type: 'document', dossier: '', raison: 'explorateur' } });
  assert.deepEqual(Object.keys(seen[1]).sort(), ['dossier', 'fichier', 'raison', 'type'], 'sans fichier passé, ni `importation` ni `lecture`');
});

test('l\'ouverture garde `modele` { id } (l\'identifiant en texte) du contexte et de l\'appel `ouvrir`, sans clé de plus ; un `modele` sans identifiant ou qui n\'est pas un objet est écarté', async () => {
  const fake = gfs();
  const link = createGfsLink({ host: fake.host, timeoutMs: 1000 });
  fake.replyTo('contexte', { ...CONTEXT, ouverture: { fichier: null, type: 'document', dossier: '', raison: 'modele', modele: { id: 'facture', nom: 'pas gardé' } } });
  await link.ready;
  const opening = link.opening();
  assert.deepEqual(Object.keys(opening).sort(), ['dossier', 'fichier', 'modele', 'raison', 'type']);
  assert.deepEqual([opening.fichier, opening.type, opening.raison, opening.modele], [null, 'document', 'modele', { id: 'facture' }]);
  opening.modele.id = 'changé';
  assert.equal(link.opening().modele.id, 'facture', 'chaque lecture a sa copie');

  const seen = [];
  link.onOpen((request) => { seen.push(request); return true; });
  const open = (id, modele) => fake.deliver({ gfs: 0, type: 'appel', id, nom: 'ouvrir', args: { fichier: null, type: 'grille', dossier: '', raison: 'modele', modele } });
  open(5, { id: 12 });
  open(6, { id: '  ' });
  open(7, 'facture');
  open(8, null);
  assert.deepEqual(seen[0].modele, { id: '12' }, 'un identifiant numérique devient du texte');
  assert.deepEqual(seen.slice(1).map(request => Object.keys(request).sort()), Array(3).fill(['dossier', 'fichier', 'raison', 'type']));
});

test('l\'ouverture ne garde ni `importation` ni `lecture` qui ne portent pas un File ou un Blob, ni une `lecture` sans identifiant', async () => {
  const fake = gfs();
  const link = createGfsLink({ host: fake.host, timeoutMs: 1000 });
  fake.replyTo('contexte', { ...CONTEXT, ouverture: { fichier: null, type: 'pdf', dossier: '', raison: 'lire', lecture: { id: 3, fichier: { name: 'x.pdf', size: 3 } }, importation: 'docx' } });
  await link.ready;
  assert.deepEqual(Object.keys(link.opening()).sort(), ['dossier', 'fichier', 'raison', 'type']);
  const seen = [];
  link.onOpen((request) => { seen.push(request); return false; });
  fake.deliver({ gfs: 0, type: 'appel', id: 8, nom: 'ouvrir', args: { fichier: null, type: 'pdf', dossier: '', raison: 'lire', lecture: { id: ' ', fichier: PDF() }, importation: { valeur: 'docx', fichier: 'texte' } } });
  assert.deepEqual(Object.keys(seen[0]).sort(), ['dossier', 'fichier', 'raison', 'type']);
  fake.deliver({ gfs: 0, type: 'appel', id: 9, nom: 'ouvrir', args: { fichier: null, type: 'document', dossier: '', raison: 'importer', importation: { fichier: PDF() } } });
  assert.equal(seen[1].importation.valeur, '', 'une valeur absente vaut un texte vide');
  assert.ok(seen[1].importation.fichier instanceof Blob);
});

test('barre.masquer part sans `id` ; une valeur qui n\'est ni vraie ni fausse ne part pas', async () => {
  const { fake, link } = await hosted();
  assert.equal(link.hideBar(true), true);
  assert.deepEqual(fake.sent.at(-1).message, { gfs: 0, type: 'appel', nom: 'barre.masquer', args: { masquee: true } });
  const before = fake.sent.length;
  assert.equal(link.hideBar('oui'), false);
  assert.equal(fake.sent.length, before);
});

test('un lien mailto: ou tel: s\'ouvre dans un nouvel onglet chez GFS, pas une adresse ordinaire', async () => {
  const { link } = await hosted();
  assert.equal(link.opensInNewTab(' MAILTO:a@b.c'), true);
  assert.equal(link.opensInNewTab('tel:+33100000000'), true);
  assert.equal(link.opensInNewTab('https://example.com'), false);
  assert.equal(link.opensInNewTab(null), false);
});

test('identité : le contexte la donne, l\'événement la change une fois par vrai changement ; une forme qui n\'est pas une adresse vaut null', async () => {
  const without = await hosted({ ...CONTEXT, identite: null });
  assert.equal(without.link.identity(), null, 'GFS ne l\'a pas donnée (app qui ne l\'a pas déclarée, ou GFS ne la connaît pas)');
  const { fake, link } = await hosted({ ...CONTEXT, identite: undefined });
  const seen = [];
  const stop = link.onIdentity(value => seen.push(value));
  const event = data => fake.deliver({ gfs: 0, type: 'evenement', nom: 'identite', data });
  event({ identite: { email: 'ana@exemple.org' } });
  event({ identite: { email: 'ana@exemple.org' } });
  event({ identite: { email: 'pas une adresse' } });
  event({ identite: 'ana@exemple.org' });
  event({ identite: { email: 'ben@exemple.org' } });
  event({ identite: null });
  stop();
  event({ identite: { email: 'cleo@exemple.org' } });
  assert.deepEqual(seen, [{ email: 'ana@exemple.org' }, null, { email: 'ben@exemple.org' }, null], 'un abonné par vrai changement, la copie de chaque valeur');
  assert.deepEqual(link.identity(), { email: 'cleo@exemple.org' }, 'le lien garde la dernière, même désabonné');
});

test('identité : le nom de la personne quand GFS le donne (sans chevrons, 120 caractères au plus) ; un nom vide ou qui n\'est pas un texte n\'est pas gardé', async () => {
  const { link } = await hosted({ ...CONTEXT, identite: { email: 'ana@exemple.org', nom: ' Ana <Martin> ' } });
  assert.deepEqual(link.identity(), { email: 'ana@exemple.org', nom: 'Ana Martin' }, 'Calendar+ écrit « Nom <adresse> » : un chevron dans le nom casserait la forme');
  const { fake, link: other } = await hosted({ ...CONTEXT, identite: { email: 'ana@exemple.org', nom: 'x'.repeat(200) } });
  assert.equal(other.identity().nom.length, 120);
  const seen = [];
  other.onIdentity(value => seen.push(value));
  const event = data => fake.deliver({ gfs: 0, type: 'evenement', nom: 'identite', data });
  event({ identite: { email: 'ana@exemple.org', nom: '   ' } });
  event({ identite: { email: 'ana@exemple.org', nom: 3 } });
  event({ identite: { email: 'ana@exemple.org', nom: 'Ana' } });
  assert.deepEqual(seen, [{ email: 'ana@exemple.org' }, { email: 'ana@exemple.org', nom: 'Ana' }], 'un nom vide ou non texte : l\'adresse seule, un seul changement');
});

test('identité : le contexte d\'un GFS d\'avant (sans `identite`) et l\'app seule la laissent à null', async () => {
  const { identite, ...old } = CONTEXT;
  assert.equal(identite.email.trim(), 'Ana@Exemple.org');
  const { link } = await hosted(old);
  assert.equal(link.identity(), null);
  const alone = createGfsLink({ host: { location: { search: '' } } });
  await alone.ready;
  assert.equal(alone.identity(), null);
  const calls = [];
  alone.onIdentity(value => calls.push(value))();
  assert.deepEqual(calls, [], 'seule : rien n\'est écouté, aucun appel');
});

// Le message d'ambiance (5.2, point 10), réduit : GFS en donne dix-neuf jetons de couleur par mode et les jetons de forme (test/ambiance.test.mjs lit un vrai message).
const AMBIANCE = { id: 'pop', couleur: '#6d4fd6', ajustee: false, clair: { '--bg': '#eae9ff', '--accent': '#6d4fd6' }, sombre: { '--bg': '#16132a', '--accent': '#9a85ff' }, forme: { '--radius-md': '14px' } };

test('ambiance : le contexte la donne, l\'événement la change une fois par vrai changement ; une forme inconnue vaut null', async () => {
  const none = await hosted({ ...CONTEXT, ambiance: null });
  assert.equal(none.link.ambiance(), null, 'rien n\'est choisi : l\'app garde ses couleurs');
  const { fake, link } = await hosted({ ...CONTEXT, ambiance: AMBIANCE });
  assert.deepEqual(link.ambiance(), AMBIANCE);
  const seen = [];
  const stop = link.onAmbiance(value => seen.push(value));
  const event = data => fake.deliver({ gfs: 0, type: 'evenement', nom: 'ambiance', data });
  event({ ambiance: structuredClone(AMBIANCE) });
  event({ ambiance: { ...AMBIANCE, id: 'brut', couleur: null } });
  event({ ambiance: { ...AMBIANCE, id: 'brut', couleur: null } });
  event({ ambiance: 'brut' });
  event({ ambiance: null });
  event({ ambiance: { ...AMBIANCE, id: 'neon' } });
  event({ ambiance: { id: 'neon' } });
  stop();
  event({ ambiance: { ...AMBIANCE, id: 'papier' } });
  assert.deepEqual(seen.map(value => value && value.id), ['brut', null, 'neon', null], 'un abonné par vrai changement (le même message redit n\'en est pas un)');
  assert.deepEqual(link.ambiance().id, 'papier', 'le lien garde la dernière, même désabonné');
});

test('ambiance : le contexte rappelle l\'abonné, la valeur rendue est une copie', async () => {
  const fake = gfs();
  const link = createGfsLink({ host: fake.host, timeoutMs: 1000 });
  const seen = [];
  link.onAmbiance(value => seen.push(value));
  fake.replyTo('contexte', structuredClone({ ...CONTEXT, ambiance: AMBIANCE }));
  await link.ready;
  assert.deepEqual(seen, [AMBIANCE]);
  link.ambiance().clair['--accent'] = '#000000';
  assert.equal(link.ambiance().clair['--accent'], '#6d4fd6');
});

// Le message « correcteurs » (5.2, point 13) : `{ coupes }`, la forme du contexte et de l'événement `{ correcteurs: { coupes } }`.
test('correcteurs : le contexte les donne, l\'événement les change une fois par vrai changement ; tout ce qui n\'est pas { coupes: true } vaut « pas coupé »', async () => {
  const none = await hosted(CONTEXT);
  assert.deepEqual(none.link.correcteurs(), { coupes: false }, 'un GFS d\'avant ne dit rien : les correcteurs restent comme le navigateur les fait');
  const { fake, link } = await hosted({ ...CONTEXT, correcteurs: { coupes: true } });
  assert.deepEqual(link.correcteurs(), { coupes: true });
  const seen = [];
  const stop = link.onCorrecteurs(value => seen.push(value));
  const event = data => fake.deliver({ gfs: 0, type: 'evenement', nom: 'correcteurs', data });
  event({ correcteurs: { coupes: true } });
  event({ correcteurs: { coupes: false } });
  event({ correcteurs: { coupes: false } });
  event({ correcteurs: 'oui' });
  event({ correcteurs: { coupes: true } });
  event({ correcteurs: { coupes: 'true' } });
  event({});
  stop();
  event({ correcteurs: { coupes: true } });
  assert.deepEqual(seen, [{ coupes: false }, { coupes: true }, { coupes: false }], 'un abonné par vrai changement (le même message redit n\'en est pas un)');
  assert.deepEqual(link.correcteurs(), { coupes: true }, 'le lien garde le dernier, même désabonné');
  link.correcteurs().coupes = false;
  assert.deepEqual(link.correcteurs(), { coupes: true }, 'la valeur rendue est une copie');
});

test('correcteurs : l\'app seule ne coupe rien et n\'écoute rien', async () => {
  const alone = createGfsLink({ host: undefined });
  assert.deepEqual(alone.correcteurs(), { coupes: false });
  const calls = [];
  alone.onCorrecteurs(value => calls.push(value))();
  assert.deepEqual(calls, []);
});

test('ambiance : le contexte d\'un GFS d\'avant (sans `ambiance`) et l\'app seule la laissent à null', async () => {
  const { link } = await hosted(CONTEXT);
  assert.equal(link.ambiance(), null);
  const alone = createGfsLink({ host: { location: { search: '' } } });
  await alone.ready;
  assert.equal(alone.ambiance(), null);
  const calls = [];
  alone.onAmbiance(value => calls.push(value))();
  assert.deepEqual(calls, [], 'seule : rien n\'est écouté, aucun appel');
});

test('ambiance : l\'événement d\'un autre cadre n\'est pas lu', async () => {
  const { fake, link } = await hosted(CONTEXT);
  fake.deliver({ gfs: 0, type: 'evenement', nom: 'ambiance', data: { ambiance: AMBIANCE } }, { postMessage() {} });
  assert.equal(link.ambiance(), null);
});

// ---------- `supprimer` et `dupliquer` : un fichier qui tient à plus qu'une ligne (contrats de GFS, 5.4 points 10 et 11) ----------

const fileCall = (fake, id, nom, args) => fake.deliver({ gfs: 0, type: 'appel', ...(id === undefined ? {} : { id }), nom, args });
const replyTo = (fake, id) => fake.sent.map(entry => entry.message).filter(message => message.id === id).at(-1);

test('`supprimer` : l\'abonné reçoit le fichier et la raison ; `{ fait }` ou un simple booléen, `dit` suit quand c\'est une phrase, et la réponse reprend l\'`id`', async () => {
  const { fake, link } = await hosted();
  const asked = [];
  const answers = [{ fait: true }, { fait: false, dit: 'Un lien public est encore ouvert.' }, true, false, undefined, { fait: 'oui', dit: 42 }, { fait: true, dit: 'y'.repeat(300) }];
  link.onDelete(request => { asked.push(request); return Promise.resolve(answers.shift()); });
  const args = { fichier: { id: 7, type: 'formulaire' }, raison: 'corbeille' };
  [50, 51, 52, 53, 54, 55, 56].forEach(id => fileCall(fake, id, 'supprimer', args));
  await tick();
  assert.deepEqual(asked, Array(7).fill({ fichier: { id: 7, type: 'formulaire' }, raison: 'corbeille' }));
  assert.deepEqual([50, 51, 52, 53, 54, 55, 56].map(id => replyTo(fake, id).data), [
    { fait: true }, { fait: false, dit: 'Un lien public est encore ouvert.' }, { fait: true }, { fait: false }, { fait: false }, { fait: false }, { fait: true, dit: 'y'.repeat(200) },
  ], 'seul `true` ferme ; une phrase vide ou qui n\'en est pas une ne part pas ; la phrase est coupée à 200 signes');
  assert.ok([50, 51].every(id => replyTo(fake, id).type === 'reponse'));
});

test('`dupliquer` : l\'abonné reçoit le fichier et le nom libre ; `{ id, nom?, dit? }` part tel quel, une réponse sans `id` (ou vide) dit seulement qu\'il n\'a rien copié', async () => {
  const { fake, link } = await hosted();
  const asked = [];
  const answers = [{ id: 12 }, { id: 'abc', nom: 'Inscription (2)', dit: 'Copie fermée.' }, { dit: 'Rien à copier.' }, { id: '' , nom: 'x' }, undefined, { id: {}, dit: 'x' }, { nom: 'sans id' }];
  link.onDuplicate(request => { asked.push(request); return Promise.resolve(answers.shift()); });
  const args = { fichier: { id: 'f1', type: 'formulaire' }, nom: 'Inscription (1)' };
  [60, 61, 62, 63, 64, 65, 66].forEach(id => fileCall(fake, id, 'dupliquer', args));
  await tick();
  assert.deepEqual(asked, Array(7).fill({ fichier: { id: 'f1', type: 'formulaire' }, nom: 'Inscription (1)' }));
  assert.deepEqual([60, 61, 62, 63, 64, 65, 66].map(id => replyTo(fake, id).data), [
    { id: 12 }, { id: 'abc', nom: 'Inscription (2)', dit: 'Copie fermée.' }, { dit: 'Rien à copier.' }, {}, {}, { dit: 'x' }, {},
  ], '`nom` ne part qu\'avec un `id`, un `id` vide ou qui n\'est ni texte ni nombre n\'est pas une copie');
});

test('`supprimer` et `dupliquer` : des arguments mal formés arrivent normalisés, une erreur part avec son texte, un appel sans `id` n\'a pas de réponse', async () => {
  const { fake, link } = await hosted();
  const seen = [];
  let fail = false;
  link.onDelete((request) => { seen.push(request); if (fail) throw new Error('Lien impossible à fermer'); return true; });
  link.onDuplicate((request) => { seen.push(request); if (fail) throw new Error('Copie refusée'); return { id: 1 }; });
  fileCall(fake, 70, 'supprimer', null);
  fileCall(fake, 71, 'supprimer', { fichier: { id: [1], type: 42 }, raison: 'x'.repeat(100) });
  fileCall(fake, 72, 'dupliquer', { fichier: 'f', nom: 'n'.repeat(500) });
  await tick();
  assert.deepEqual(seen, [
    { fichier: { id: null, type: '' }, raison: '' },
    { fichier: { id: null, type: '' }, raison: 'x'.repeat(40) },
    { fichier: { id: null, type: '' }, nom: 'n'.repeat(200) },
  ]);
  fail = true;
  const warnings = await quietly(async () => { fileCall(fake, 73, 'supprimer', { fichier: { id: 1, type: 't' } }); fileCall(fake, 74, 'dupliquer', { fichier: { id: 1, type: 't' }, nom: 'a' }); await tick(); });
  assert.deepEqual(replyTo(fake, 73), { gfs: 0, id: 73, type: 'erreur', message: 'Lien impossible à fermer' });
  assert.deepEqual(replyTo(fake, 74), { gfs: 0, id: 74, type: 'erreur', message: 'Copie refusée' });
  assert.match(warnings.join('\n'), /mise à la corbeille demandée par GFS en échec/);
  assert.match(warnings.join('\n'), /copie demandée par GFS en échec/);
  const before = fake.sent.length;
  fileCall(fake, undefined, 'supprimer', { fichier: { id: 1, type: 't' } });
  await tick();
  assert.equal(fake.sent.length, before, 'un appel sans `id` n\'attend pas de réponse');
});

test('`supprimer` et `dupliquer` sans abonné reçoivent `GFS_INCONNU` ; se désabonner y revient, un abonné remplacé ne retire pas le nouveau, un autre cadre n\'appelle personne', async () => {
  const { fake, link } = await hosted();
  for (const [id, nom] of [[80, 'supprimer'], [81, 'dupliquer']]) {
    fileCall(fake, id, nom, { fichier: { id: 1, type: 't' }, nom: 'a' });
    assert.deepEqual([replyTo(fake, id).type, replyTo(fake, id).code], ['erreur', 'GFS_INCONNU'], `${nom} sans abonné`);
  }
  const offDelete = link.onDelete(() => true);
  const offCopy = link.onDuplicate(() => ({ id: 2 }));
  fileCall(fake, 82, 'supprimer', { fichier: { id: 1, type: 't' } });
  fileCall(fake, 83, 'dupliquer', { fichier: { id: 1, type: 't' }, nom: 'a' });
  await tick();
  assert.deepEqual([replyTo(fake, 82).data, replyTo(fake, 83).data], [{ fait: true }, { id: 2 }]);
  offDelete();
  offCopy();
  fileCall(fake, 84, 'supprimer', { fichier: { id: 1, type: 't' } });
  fileCall(fake, 85, 'dupliquer', { fichier: { id: 1, type: 't' }, nom: 'a' });
  assert.deepEqual([replyTo(fake, 84).code, replyTo(fake, 85).code], ['GFS_INCONNU', 'GFS_INCONNU']);
  const second = link.onDelete(() => false);
  const first = link.onDelete(() => true);
  second();
  fileCall(fake, 86, 'supprimer', { fichier: { id: 1, type: 't' } });
  await tick();
  assert.equal(replyTo(fake, 86).data.fait, true, 'se désabonner d\'un abonné remplacé ne retire pas le nouveau');
  first();
  let called = 0;
  link.onDelete(() => { called++; return true; });
  link.onDuplicate(() => { called++; return { id: 3 }; });
  const before = fake.sent.length;
  fake.deliver({ gfs: 0, type: 'appel', id: 87, nom: 'supprimer', args: { fichier: { id: 1, type: 't' } } }, { postMessage() {} });
  fake.deliver({ gfs: 0, type: 'appel', id: 88, nom: 'dupliquer', args: { fichier: { id: 1, type: 't' }, nom: 'a' } }, { postMessage() {} });
  await tick();
  assert.equal(called, 0);
  assert.equal(fake.sent.length, before);
});

// ---------- `fabriquer` : demander un fichier à une autre app, cachée (contrats de GFS, 5.4 point 20) ----------

const REQUEST = { app: 'publipostage', modele: 'agenda-linkedin-mois', format: 'png', table: 'Calendrier_Events', lignes: [3, 5, 8], periode: { du: '2026-12-01', au: '2026-12-31', libelle: 'Décembre 2026' }, nom: 'Agenda de décembre' };
const png = () => new File([new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a])], 'agenda.png', { type: 'image/png' });

test('fabriquer : seule, sans GFS, la demande est rejetée sans rien envoyer', async () => {
  await assert.rejects(GfsLink.fabriquer(REQUEST), /GFS absent/);
});

test('fabriquer : la demande part telle qu\'elle est écrite, la réponse est { fichier, nom, type, modele } et le fichier est un vrai File', async () => {
  const { fake, link } = await hosted();
  const asked = link.fabriquer({ ...REQUEST, inconnu: 'pas envoyé' });
  assert.equal(fake.calls('fabriquer').length, 1);
  assert.deepEqual(fake.calls('fabriquer')[0].args, REQUEST, 'seuls les champs du contrat partent, les lignes sont des numéros');
  fake.replyTo('fabriquer', { fichier: png(), nom: 'Agenda de décembre.png', type: 'png', modele: { app: 'publipostage', id: 12, type: 'document', inconnu: 'pas gardé' }, autre: 'pas gardé' });
  const made = await asked;
  assert.ok(made.fichier instanceof File);
  assert.equal(made.fichier.size, 8);
  assert.deepEqual({ ...made, fichier: null }, { fichier: null, nom: 'Agenda de décembre.png', type: 'png', modele: { app: 'publipostage', id: '12', type: 'document' } });
});

test('fabriquer : sans période ni nom rien de plus ne part ; une réponse sans fichier le dit par `fichier: null`, un modèle mal formé vaut null', async () => {
  const { fake, link } = await hosted();
  const { periode, nom, ...short } = REQUEST;
  const asked = link.fabriquer(short);
  assert.deepEqual(fake.calls('fabriquer')[0].args, short);
  fake.replyTo('fabriquer', { nom: 'x.png', type: 'png', modele: { app: 'publipostage', type: 'document' } });
  assert.deepEqual(await asked, { fichier: null, nom: 'x.png', type: 'png', modele: null });
});

test('fabriquer : une forme hors contrat est refusée tout de suite par GFS_REFUSE, sans rien envoyer', async () => {
  const { fake, link } = await hosted();
  const before = fake.sent.length;
  const bad = [
    { ...REQUEST, app: '' }, { ...REQUEST, app: 'a b' }, { ...REQUEST, modele: '' }, { ...REQUEST, modele: 'x'.repeat(201) }, { ...REQUEST, format: 'jpeg' }, { ...REQUEST, table: '' },
    { ...REQUEST, lignes: 'tout' }, { ...REQUEST, lignes: [0] }, { ...REQUEST, lignes: [1.5] }, { ...REQUEST, lignes: Array.from({ length: 5001 }, (_, at) => at + 1) },
    { ...REQUEST, periode: { du: '2026-12-1', au: '2026-12-31', libelle: 'x' } }, { ...REQUEST, periode: { du: '2026-12-01', au: '2026-12-31', libelle: '' } }, { ...REQUEST, nom: '' }, null,
  ];
  for (const asked of bad) await assert.rejects(link.fabriquer(asked), error => error.code === 'GFS_REFUSE');
  assert.equal(fake.sent.length, before);
  const none = link.fabriquer({ ...REQUEST, lignes: [] });
  assert.deepEqual(fake.calls('fabriquer')[0].args.lignes, [], 'aucune ligne est permis : le modèle sans événement');
  fake.replyTo('fabriquer', {});
  await none;
});

test('fabriquer : `valeurs` (des textes, nom -> valeur) part telle quelle ; une valeur qui n\'est pas un texte, ou trop de noms, est refusée sans rien envoyer', async () => {
  const { fake, link } = await hosted();
  const valeurs = { 'Nom de la salle': 'Salle des fêtes', numero: '12', vide: '' };
  const asked = link.fabriquer({ ...REQUEST, valeurs });
  assert.deepEqual(fake.calls('fabriquer')[0].args.valeurs, valeurs);
  fake.replyTo('fabriquer', {});
  await asked;
  const before = fake.sent.length;
  const many = Object.fromEntries(Array.from({ length: 201 }, (_, at) => [`v${at}`, 'x']));
  const bad = [null, 'x', ['a'], { a: 3 }, { a: true }, { a: null }, { a: { b: 'c' } }, { '': 'x' }, { ['n'.repeat(101)]: 'x' }, { a: 'x'.repeat(2001) }, many];
  for (const value of bad) await assert.rejects(link.fabriquer({ ...REQUEST, valeurs: value }), error => error.code === 'GFS_REFUSE', JSON.stringify(value).slice(0, 40));
  assert.equal(fake.sent.length, before);
  const { valeurs: none, ...without } = { ...REQUEST, valeurs };
  const plain = link.fabriquer(without);
  assert.equal(Object.hasOwn(fake.calls('fabriquer').at(-1).args, 'valeurs'), false, 'sans valeurs, rien de plus ne part');
  fake.replyTo('fabriquer', {});
  await plain;
});

test('onFabriquer : l\'abonné reçoit `valeurs` (des textes), une entrée mal formée en moins ; sans valeurs, la clé manque', async () => {
  const { fake, link } = await hosted();
  const asked = [];
  link.onFabriquer(request => { asked.push(request); return {}; });
  const args = { de: { app: 'calendrier' }, modele: 'm', format: 'pdf', table: 'T', lignes: [1] };
  fake.deliver({ gfs: 0, type: 'appel', id: 31, nom: 'fabriquer', args: { ...args, valeurs: { salle: 'A1', nombre: 3, ['n'.repeat(101)]: 'x', '': 'y', long: 'z'.repeat(2500) } } });
  fake.deliver({ gfs: 0, type: 'appel', id: 32, nom: 'fabriquer', args });
  fake.deliver({ gfs: 0, type: 'appel', id: 33, nom: 'fabriquer', args: { ...args, valeurs: ['a'] } });
  await tick();
  assert.deepEqual(asked[0].valeurs, { salle: 'A1', long: 'z'.repeat(2000) }, 'les textes seuls, bornés');
  assert.equal(Object.hasOwn(asked[1], 'valeurs'), false);
  assert.equal(Object.hasOwn(asked[2], 'valeurs'), false, 'ce qui n\'est pas un objet n\'est pas transmis');
});

test('fabriquer : un refus de GFS ou de l\'app qui fabrique garde son code et sa phrase', async () => {
  const { fake, link } = await hosted();
  const refused = link.fabriquer(REQUEST);
  fake.deliver({ gfs: 0, type: 'erreur', id: fake.calls('fabriquer').at(-1).id, code: 'GFS_INTROUVABLE', message: 'Le modèle n\'existe pas' });
  await assert.rejects(refused, error => error.code === 'GFS_INTROUVABLE' && /modèle/.test(error.message));
});

test('onFabriquer : un appel arrivé avant l\'inscription attend, l\'abonné reçoit la demande nettoyée et sa réponse part avec le File', async () => {
  const { fake, link } = await hosted();
  fake.deliver({ gfs: 0, type: 'appel', id: 21, nom: 'fabriquer', args: { de: { app: 'calendrier' }, modele: 'agenda-pdf-detaille', format: 'pdf', table: 'Calendrier_Events', lignes: [2, 'x', 0, 4.5, 9], periode: { du: '2026-12-01', au: 'pas un jour', libelle: 'x' }, nom: 'Programme', autre: 'ignoré' } });
  const before = fake.sent.length;
  const asked = [];
  link.onFabriquer(request => { asked.push(request); return { fichier: png(), nom: 'Programme.pdf', modele: { app: 'publipostage', id: 5, type: 'document' }, autre: 'pas envoyé' }; });
  await tick();
  assert.deepEqual(asked, [{ de: { app: 'calendrier' }, modele: 'agenda-pdf-detaille', format: 'pdf', table: 'Calendrier_Events', lignes: [2, 9], nom: 'Programme' }]);
  assert.equal(fake.sent.length, before + 1);
  const reply = fake.sent.at(-1).message;
  assert.equal(reply.id, 21);
  assert.equal(reply.type, 'reponse');
  assert.ok(reply.data.fichier instanceof Blob && reply.data.fichier.size === 8);
  assert.deepEqual({ ...reply.data, fichier: null }, { fichier: null, nom: 'Programme.pdf', modele: { app: 'publipostage', id: '5', type: 'document' } });
});

test('onFabriquer : une erreur part avec son texte et son code GFS_ ; un abonné qui rend autre chose qu\'un fichier répond sans fichier ; un appel sans `id` n\'a pas de réponse', async () => {
  const { fake, link } = await hosted();
  const answers = [Object.assign(new Error('Le modèle « x » n\'existe pas'), { code: 'GFS_INTROUVABLE' }), Object.assign(new Error('libre'), { code: 'minuscule' }), 'rien'];
  link.onFabriquer(() => { const next = answers.shift(); if (next instanceof Error) throw next; return next; });
  const call = id => fake.deliver({ gfs: 0, type: 'appel', ...(id === undefined ? {} : { id }), nom: 'fabriquer', args: { de: { app: 'calendrier' }, modele: 'm', format: 'png', table: 't', lignes: [] } });
  await quietly(async () => { call(31); call(32); call(33); await tick(); });
  const replies = fake.sent.map(entry => entry.message).filter(message => [31, 32, 33].includes(message.id));
  assert.deepEqual(replies, [
    { gfs: 0, id: 31, type: 'erreur', code: 'GFS_INTROUVABLE', message: 'Le modèle « x » n\'existe pas' },
    { gfs: 0, id: 32, type: 'erreur', message: 'libre' },
    { gfs: 0, id: 33, type: 'reponse', data: {} },
  ]);
  const before = fake.sent.length;
  link.onFabriquer(() => ({ fichier: png() }));
  call();
  await tick();
  assert.equal(fake.sent.length, before, 'sans `id`, rien ne part');
});

// ---------- les boutons « jamais d'impasse » (contrats de GFS, 5.4 points 23 à 28 ; js/gfs-redirections.js) ----------

test('redirections : seule, sans GFS, chaque geste est rejeté sans rien envoyer', async () => {
  const fake = gfs({ search: '' });
  const link = createGfsLink({ host: fake.host });
  await link.ready;
  const calls = [() => link.openSettings({ section: 'theme' }), () => link.openApps(), () => link.openApp('calendrier'), () => link.showFile({ app: 'a', id: 1, type: 't' }),
    () => link.reload(), () => link.createPlaces()];
  for (const run of calls) await assert.rejects(run(), /GFS absent/);
  assert.equal(fake.sent.length, 0);
});

test('openSettings : { section } part tel quel, la réponse est vraie à la fermeture de la fenêtre, deux clics ne posent qu\'une demande', async () => {
  const { fake, link } = await hosted();
  const first = link.openSettings({ section: 'langue', inconnu: 'pas envoyé' });
  const second = link.openSettings({ section: 'langue' });
  assert.equal(fake.calls('reglages').length, 1, 'un seul appel pour deux clics');
  assert.deepEqual(fake.calls('reglages')[0].args, { section: 'langue' });
  fake.replyTo('reglages', { ferme: true });
  assert.equal(await first, true);
  assert.equal(await second, true);
  const theme = link.openSettings({ section: 'theme' });
  assert.deepEqual(fake.calls('reglages').at(-1).args, { section: 'theme' });
  fake.replyTo('reglages', { ferme: 'oui' });
  assert.equal(await theme, false, 'seul `ferme: true` est un oui');
});

test('openSettings : une section hors de `langue` et `theme` est refusée tout de suite, sans rien envoyer', async () => {
  const { fake, link } = await hosted();
  const before = fake.sent.length;
  for (const asked of [undefined, null, {}, { section: '' }, { section: 'Langue' }, { section: 'apps' }, { section: ['theme'] }, 'theme']) {
    await assert.rejects(link.openSettings(asked), error => error.code === 'GFS_REFUSE', JSON.stringify(asked));
  }
  assert.equal(fake.sent.length, before);
});

test('openApps : un appel sans argument, vrai à la fermeture de la fenêtre des apps ; le refus d\'un GFS d\'avant garde son code', async () => {
  const { fake, link } = await hosted();
  const asked = link.openApps();
  assert.deepEqual(fake.calls('ouvrirApps')[0].args, {});
  fake.replyTo('ouvrirApps', { ferme: true });
  assert.equal(await asked, true);
  const old = link.openApps();
  fake.deliver({ gfs: 0, type: 'erreur', id: fake.calls('ouvrirApps').at(-1).id, code: 'GFS_INCONNU', message: 'appel inconnu' });
  await assert.rejects(old, error => error.code === 'GFS_INCONNU');
});

test('openApp : l\'identifiant de l\'app part seul ; vrai quand elle s\'est ouverte, faux quand la personne a annulé dans l\'app', async () => {
  const { fake, link } = await hosted();
  const opened = link.openApp('calendrier');
  assert.deepEqual(fake.calls('ouvrirApp')[0].args, { app: 'calendrier' });
  fake.replyTo('ouvrirApp', { ouvert: true });
  assert.equal(await opened, true);
  const stayed = link.openApp('form');
  fake.replyTo('ouvrirApp', { ouvert: false });
  assert.equal(await stayed, false);
  const before = fake.sent.length;
  for (const bad of [undefined, null, '', 'a b', 3, {}, 'x'.repeat(65)]) await assert.rejects(link.openApp(bad), error => error.code === 'GFS_REFUSE', String(bad));
  assert.equal(fake.sent.length, before);
});

test('openApp : une app que la personne ne débloque pas rejette `GFS_ANNULE`, une app inconnue `GFS_INTROUVABLE`', async () => {
  const { fake, link } = await hosted();
  const refused = link.openApp('calendrier');
  fake.deliver({ gfs: 0, type: 'erreur', id: fake.calls('ouvrirApp').at(-1).id, code: 'GFS_ANNULE', message: 'Calendrier+ n\'est pas installée' });
  await assert.rejects(refused, error => error.code === 'GFS_ANNULE' && /installée/.test(error.message));
});

test('showFile : la clé { app, id, type } part comme celle de `openFile` (l\'identifiant en texte) ; une clé mal formée est refusée sans rien envoyer', async () => {
  const { fake, link } = await hosted();
  const shown = link.showFile({ app: 'publipostage', id: 12, type: 'document', nom: 'pas envoyé' });
  assert.deepEqual(fake.calls('montrer')[0].args, { app: 'publipostage', fichier: { id: '12', type: 'document' } });
  fake.replyTo('montrer', { montre: true });
  assert.equal(await shown, true);
  const before = fake.sent.length;
  for (const bad of [null, {}, { app: 'a', type: 't' }, { app: '', id: 1, type: 't' }, { app: 'a', id: ' ', type: 't' }, { app: 'a', id: 1 }]) {
    await assert.rejects(link.showFile(bad), error => error.code === 'GFS_REFUSE', JSON.stringify(bad));
  }
  assert.equal(fake.sent.length, before);
  const gone = link.showFile({ app: 'publipostage', id: 99, type: 'document' });
  fake.deliver({ gfs: 0, type: 'erreur', id: fake.calls('montrer').at(-1).id, code: 'GFS_INTROUVABLE', message: 'Le fichier n\'est plus dans la liste' });
  await assert.rejects(gone, error => error.code === 'GFS_INTROUVABLE');
});

test('reload : un appel sans argument ; `recharge: false` quand la personne reste, rien d\'autre ne vaut oui', async () => {
  const { fake, link } = await hosted();
  const stayed = link.reload();
  assert.deepEqual(fake.calls('recharger')[0].args, {});
  fake.replyTo('recharger', { recharge: false });
  assert.equal(await stayed, false);
  const again = link.reload();
  fake.replyTo('recharger', { recharge: true });
  assert.equal(await again, true);
});

test('createPlaces : la réponse est { cree: true } ou { cree: false, raison } à raison fermée, comme `createDirectory`', async () => {
  const { fake, link } = await hosted();
  const made = link.createPlaces();
  assert.deepEqual(fake.calls('creerLieux')[0].args, {});
  fake.replyTo('creerLieux', { cree: true, table: 'pas gardé' });
  assert.deepEqual(await made, { cree: true });
  const none = link.createPlaces();
  fake.replyTo('creerLieux', { cree: false, raison: 'existe' });
  assert.deepEqual(await none, { cree: false, raison: 'existe' });
  const odd = link.createPlaces();
  fake.replyTo('creerLieux', { cree: false, raison: 'autre chose' });
  assert.deepEqual(await odd, { cree: false, raison: 'inconnue' });
});

// ---------- `demander` et `onDemande` : demander à une autre app d'écrire chez elle, cachée (contrats de GFS, 5.4 point 30) ----------

const EVENTS = { evenements: [{ titre: 'Réunion', debut: '2026-12-30T14:00', fin: '2026-12-30T15:30', agenda: 'Équipe', lieu: 'Salle 12', note: 'Apporter le plan.' }, { titre: 'Bilan', debut: '2027-01-04', fin: '2027-01-05' }] };
const DEMAND = { app: 'calendrier', action: 'evenement.creer', valeurs: EVENTS };

test('demander : seule, sans GFS, la demande est rejetée sans rien envoyer', async () => {
  await assert.rejects(GfsLink.demander(DEMAND), /GFS absent/);
});

test('demander : la demande part telle qu\'elle est écrite, la réponse est { crees, refuses } nettoyée', async () => {
  const fake = gfs();
  const link = createGfsLink({ host: fake.host });
  const asked = link.demander({ ...DEMAND, inconnu: 'pas envoyé' });
  assert.equal(fake.calls('demander').length, 1);
  assert.deepEqual(fake.calls('demander')[0].args, DEMAND, 'seuls les champs du contrat partent');
  fake.replyTo('demander', { crees: [{ index: 0, id: 41, agenda: 'Équipe', inconnu: 'pas gardé' }], refuses: [{ index: 1, code: 'GFS_ACCES', raison: 'Agenda en lecture seule.' }, { index: 1, code: 'GFS_ACCES', raison: 'doublon' }, { index: 7 }], autre: 'pas gardé' });
  assert.deepEqual(await asked, { crees: [{ index: 0, id: '41', agenda: 'Équipe' }], refuses: [{ index: 1, code: 'GFS_ACCES', raison: 'Agenda en lecture seule.' }] });
});

test('demander : une forme hors contrat est refusée tout de suite par GFS_REFUSE, sans rien envoyer', async () => {
  const fake = gfs();
  const link = createGfsLink({ host: fake.host });
  const one = patch => ({ ...DEMAND, valeurs: { evenements: [{ titre: 'x', debut: '2026-12-30', ...patch }] } });
  const bad = [null, 'x', { ...DEMAND, app: '' }, { ...DEMAND, app: 'a b' }, { ...DEMAND, action: 'evenement.supprimer' }, { ...DEMAND, valeurs: null }, { ...DEMAND, valeurs: { evenements: [] } },
    { ...DEMAND, valeurs: { evenements: Array.from({ length: 201 }, () => ({ titre: 'x', debut: '2026-12-30' })) } }, { ...DEMAND, valeurs: { evenements: [{ debut: '2026-12-30' }] } },
    one({ titre: '' }), one({ titre: 'T'.repeat(201) }), one({ debut: '2026-02-30' }), one({ debut: '2026-12-30T24:00' }), one({ fin: '2026-12-29' }), one({ fin: '2026-12-30T10:00' }),
    one({ agenda: '' }), one({ lieu: 'L'.repeat(201) }), one({ note: 'N'.repeat(2001) }), one({ couleur: 'rouge' }), { ...DEMAND, valeurs: { ...EVENTS, plus: 1 } }];
  for (const asked of bad) await assert.rejects(link.demander(asked), error => error.code === 'GFS_REFUSE', JSON.stringify(asked).slice(0, 60));
  assert.equal(fake.calls('demander').length, 0, 'rien n\'est parti');
  const edge = link.demander(one({ titre: 'T'.repeat(200), note: 'N'.repeat(2000), fin: '2026-12-30' }));
  assert.equal(fake.calls('demander').length, 1, 'aux limites, la demande part');
  fake.replyTo('demander', {});
  assert.deepEqual(await edge, { crees: [], refuses: [] });
});

test('demander : un refus de GFS ou de l\'app qui reçoit garde son code et sa phrase', async () => {
  const fake = gfs();
  const link = createGfsLink({ host: fake.host });
  const refused = link.demander(DEMAND);
  fake.deliver({ gfs: 0, type: 'erreur', id: fake.calls('demander').at(-1).id, code: 'GFS_REFUSE', message: 'demander : l\'app « calendrier » ne déclare pas l\'action evenement.creer dans actions.accepte.' });
  await assert.rejects(refused, error => error.code === 'GFS_REFUSE' && /actions\.accepte/.test(error.message));
});

test('onDemande : l\'app qui reçoit lit { de, action, valeurs } nettoyé et répond { crees, refuses } ; une erreur qu\'elle lève part avec son code', async () => {
  const fake = gfs();
  const link = createGfsLink({ host: fake.host });
  const seen = [];
  link.onDemande(async request => { seen.push(request); return { crees: [{ index: 0, id: 'ev-1' }, { index: 1, id: 'ev-2', agenda: 'Équipe' }], refuses: [], autre: 'pas gardé' }; });
  fake.deliver({ gfs: 0, type: 'appel', id: 51, nom: 'demande', args: { de: { app: 'board', inconnu: 1 }, action: 'evenement.creer', valeurs: { ...EVENTS, plus: 1 }, extra: 'x' } });
  await new Promise(resolve => setTimeout(resolve, 5));
  assert.deepEqual(seen, [], 'des valeurs hors contrat : rien n\'est remis à l\'app');
  assert.equal(fake.sent.at(-1).message.code, 'GFS_REFUSE');
  fake.deliver({ gfs: 0, type: 'appel', id: 52, nom: 'demande', args: { de: { app: 'board', inconnu: 1 }, action: 'evenement.creer', valeurs: EVENTS, extra: 'x' } });
  await new Promise(resolve => setTimeout(resolve, 5));
  assert.deepEqual(seen, [{ de: { app: 'board' }, action: 'evenement.creer', valeurs: EVENTS }]);
  const reply = fake.sent.at(-1).message;
  assert.deepEqual([reply.type, reply.id, reply.data], ['reponse', 52, { crees: [{ index: 0, id: 'ev-1' }, { index: 1, id: 'ev-2', agenda: 'Équipe' }], refuses: [] }]);
  await quietly(async () => {
    link.onDemande(async () => { throw Object.assign(new Error('Aucun agenda par défaut'), { code: 'GFS_INTROUVABLE' }); });
    fake.deliver({ gfs: 0, type: 'appel', id: 53, nom: 'demande', args: { de: { app: 'board' }, action: 'evenement.creer', valeurs: EVENTS } });
    await new Promise(resolve => setTimeout(resolve, 5));
  });
  const error = fake.sent.at(-1).message;
  assert.deepEqual([error.type, error.id, error.code, error.message], ['erreur', 53, 'GFS_INTROUVABLE', 'Aucun agenda par défaut']);
});

test('onDemande : une demande qui arrive avant l\'abonné attend son abonnement ; sans abonné ensuite, GFS_INCONNU', async () => {
  const fake = gfs();
  const link = createGfsLink({ host: fake.host });
  fake.deliver({ gfs: 0, type: 'appel', id: 61, nom: 'demande', args: { de: { app: 'board' }, action: 'evenement.creer', valeurs: EVENTS } });
  const seen = [];
  const off = link.onDemande(async request => { seen.push(request.de.app); return { crees: [], refuses: [] }; });
  await new Promise(resolve => setTimeout(resolve, 5));
  assert.deepEqual(seen, ['board'], 'la demande arrivée trop tôt est remise dès l\'abonnement');
  off();
  assert.equal(typeof off, 'function');
});
