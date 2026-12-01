// La page d'essai du calendrier : monte le module comme le ferait un hôte (une app) et garde les appels reçus dans `kit.appels`, pour que les essais les relisent. Les essais choisissent les
// lignes, les options et la réponse de l'hôte (`kit.reponse` : 'ok', 'refus' ou 'erreur'). L'ancre d'une ouverture ou d'une création est gardée dans `kit.ancres` ; une création reste
// ouverte jusqu'à `kit.finirCreation()`, comme la bulle d'un hôte. `kit.creerCalendrier` monte un second calendrier, sans rappels. Rien ici n'est du kit.
import { I18n } from '../js/i18n.js';
import { creerCalendrier } from '../js/calendrier/index.js';

I18n.init({ storageKey: 'kit_lang' });   // la langue de la page : celle du navigateur, que l'hôte passe au module (options.langue)
const kit = { I18n, appels: [], ancres: [], reponse: 'ok', calendrier: null, creerCalendrier, finirCreation: () => {} };
const noter = (nom, valeur) => { kit.appels.push({ nom, valeur }); };
kit.calendrier = creerCalendrier({
  onOuvrir: (id, { ancre } = {}) => { noter('ouvrir', id); kit.ancres.push(ancre); },
  onDeplacer: async resultat => { noter('deplacer', resultat); if (kit.reponse === 'refus') return false; if (kit.reponse === 'erreur') throw new Error('non'); return true; },
  onAjouter: async demande => { noter('ajouter', demande); if (kit.reponse === 'refus') throw new Error('non'); return true; },
  onCreer: ({ debut, fin, ancre }) => {
    noter('creer', { debut, fin });
    kit.ancres.push(ancre);
    if (kit.reponse === 'erreur') throw new Error('non');
    return new Promise(tenir => { kit.finirCreation = tenir; });
  },
  onEtat: etat => noter('etat', etat),
});
document.getElementById('cadre').append(kit.calendrier.element);
window.kit = kit;
