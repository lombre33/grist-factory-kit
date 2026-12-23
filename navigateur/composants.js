// La page d'essai des composants : ce qu'une app en fait. Rien ici n'est du kit sauf les importations.
import { I18n } from '../js/i18n.js';
import { Theme } from '../js/theme.js';
import { Dialogs } from '../js/dialogs.js';
import { Components } from '../js/composants.js';
import { h } from '../js/dom.js';

I18n.add({
  'c.section': { fr: 'Réglages du rapport', en: 'Report settings' },
  'c.sm': { fr: 'Petit', en: 'Small' },
  'c.md': { fr: 'Moyen', en: 'Medium' },
  'c.lg': { fr: 'Grand', en: 'Large' },
  'c.primary': { fr: 'Enregistrer', en: 'Save' },
  'c.neutral': { fr: 'Annuler', en: 'Cancel' },
  'c.danger': { fr: 'Supprimer', en: 'Delete' },
  'c.quiet': { fr: 'Plus tard', en: 'Later' },
  'c.greyed': { fr: 'Exporter en PDF', en: 'Export to PDF' },
  'c.reason': { fr: 'Choisissez d\'abord un rapport.', en: 'Pick a report first.' },
  'c.tabA': { fr: 'Données', en: 'Data' },
  'c.tabB': { fr: 'Mise en page', en: 'Layout' },
  'c.tabC': { fr: 'Partage', en: 'Sharing' },
  'c.tabReason': { fr: 'Le partage demande l\'accès complet.', en: 'Sharing needs full access.' },
  'c.tabs': { fr: 'Parties du rapport', en: 'Report parts' },
  'c.emptyTitle': { fr: 'Aucun rapport', en: 'No report' },
  'c.emptyText': { fr: 'Créez un rapport pour le voir ici.', en: 'Create a report to see it here.' },
  'c.emptyButton': { fr: 'Nouveau rapport', en: 'New report' },
  'c.openChoose': { fr: 'Choix', en: 'Choice' },
  'c.openPrompt': { fr: 'Saisie', en: 'Prompt' },
  'c.chooseTitle': { fr: 'Que faire du rapport ?', en: 'What to do with the report?' },
  'c.chooseMessage': { fr: 'Le rapport est ouvert dans deux onglets.', en: 'The report is open in two tabs.' },
  'c.keep': { fr: 'Garder', en: 'Keep' },
  'c.merge': { fr: 'Fusionner', en: 'Merge' },
  'c.mergeReason': { fr: 'La fusion demande le droit d\'écrire.', en: 'Merging needs the right to write.' },
  'c.promptTitle': { fr: 'Nom du rapport', en: 'Report name' },
  'c.promptReason': { fr: 'Le nom est déjà pris.', en: 'That name is taken.' },
  'c.openTables': { fr: 'Tables', en: 'Tables' },
  'c.openTablesMany': { fr: 'Tables nombreuses', en: 'Many tables' },
  'c.tablesTitle': { fr: 'Préparer le document ?', en: 'Prepare the document?' },
  'c.tablesMessage': { fr: 'Board+ garde ses tableaux dans votre document : il y crée ces tables. Vos tables ne changent pas.', en: 'Board+ keeps its boards in your document: it creates these tables there. Your tables do not change.' },
  'c.tablesCreate': { fr: 'Créer les tables', en: 'Create the tables' },
  'c.roleBoards': { fr: 'les tableaux blancs', en: 'the whiteboards' },
  'c.roleImages': { fr: 'les images posées sur les tableaux', en: 'the images placed on the boards' },
});

Theme.init({ storageKey: 'kit_theme' });
I18n.init({ storageKey: 'kit_lang' });

const t = key => I18n.t(key);
const SVG = 'http://www.w3.org/2000/svg';
// Une icône au trait, comme une app la dessine.
function icon() {
  const svg = document.createElementNS(SVG, 'svg');
  svg.setAttribute('viewBox', '0 0 24 24');
  const path = document.createElementNS(SVG, 'path');
  path.setAttribute('d', 'M4 6h16M4 12h16M4 18h10');
  svg.append(path);
  return svg;
}

const log = { clicks: [], chosen: [] };
const kit = { I18n, Theme, Dialogs, Components, log };
window.kit = kit;

const band = (...children) => h('div', { class: 'band' }, ...children);
const sizes = band(
  Components.button({ label: t('c.sm'), size: 'sm' }),
  Components.button({ label: t('c.md') }),
  Components.button({ label: t('c.lg'), size: 'lg' }),
  Components.button({ label: t('c.neutral'), size: 'lg' }),
  Components.button({ label: t('c.danger'), size: 'lg', variant: 'danger' }),
  Components.button({ label: t('c.quiet'), variant: 'quiet' }),
);
sizes.id = 'sizes';
const [small, medium, large, neutral, danger, quiet] = sizes.children;
Object.entries({ small, medium, large, neutral, danger, quiet }).forEach(([name, el]) => { el.id = `b-${name}`; });

const greyed = Components.button({ label: t('c.greyed'), icon: icon(), reason: t('c.reason'), onClick: () => log.clicks.push('greyed') });
greyed.id = 'b-greyed';
const live = Components.button({ label: t('c.openChoose'), onClick: () => {
  Dialogs.choose({ title: t('c.chooseTitle'), message: t('c.chooseMessage'), choices: [
    { value: 'keep', label: t('c.keep') }, { value: 'merge', label: t('c.merge'), primary: true, reason: t('c.mergeReason') },
  ] }).then(value => log.chosen.push(['choose', value]));
} });
live.id = 'b-choose';
const prompt = Components.button({ label: t('c.openPrompt'), onClick: () => {
  Dialogs.prompt({ title: t('c.promptTitle'), label: t('c.promptTitle'), value: 'Q4', confirmReason: t('c.promptReason') }).then(value => log.chosen.push(['prompt', value]));
} });
prompt.id = 'b-prompt';

// Les tables qu'une app propose de créer : deux avec leur rôle, une sans (le nom seul) ; puis huit, pour voir la liste défiler.
const FEW = [{ name: 'Board_Boards', role: t('c.roleBoards') }, { name: 'Board_Images', role: t('c.roleImages') }, { name: 'Board_Versions' }];
const MANY = ['Boards', 'Elements', 'Images', 'Comments', 'Votes', 'Live', 'Answers', 'Versions'].map(name => ({ name: `Board_${name}`, role: name === 'Live' ? '' : t('c.roleBoards') }));
const openTables = (tables, id, label) => {
  const el = Components.button({ label, onClick: () => {
    Dialogs.confirm({ title: t('c.tablesTitle'), message: t('c.tablesMessage'), tables, confirmLabel: t('c.tablesCreate') }).then(value => log.chosen.push(['tables', value]));
  } });
  el.id = id;
  return el;
};
const tablesFew = openTables(FEW, 'b-tables', t('c.openTables'));
const tablesMany = openTables(MANY, 'b-tables-many', t('c.openTablesMany'));

const tabs = Components.tabs({ label: t('c.tabs'), active: 'a', tabs: [
  { id: 'a', label: t('c.tabA') }, { id: 'b', label: t('c.tabB') }, { id: 'c', label: t('c.tabC'), reason: t('c.tabReason') },
], onChoose: id => log.clicks.push(`tab:${id}`) });
tabs.element.id = 'tabs';
window.kit.tabs = tabs;

// Le seul bleu plein de l'écran : l'action de l'écran vide.
const emptyAction = Components.button({ label: t('c.emptyButton'), variant: 'primary', size: 'lg' });
emptyAction.id = 'b-primary';
const empty = Components.emptyState({ icon: icon(), title: t('c.emptyTitle'), text: t('c.emptyText'), action: emptyAction });
empty.id = 'empty';
const emptyHost = h('div', { id: 'empty-host' }, empty);

const title = Components.sectionTitle(t('c.section'), { id: 'title' });
document.getElementById('panel').append(title, sizes, band(greyed, live, prompt, tablesFew, tablesMany), tabs.element, emptyHost);
