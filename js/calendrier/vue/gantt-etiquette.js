// Le titre d'une barre du Gantt trop courte pour le porter (une barre d'un jour : « A… », demande du porteur de Calendrier+ du 10/12/2026) se pose à côté d'elle, en entier, là où la
// ligne est libre : à sa droite, ou à sa gauche quand la droite est plus étroite (une barre au bout du mois). Une ligne ne porte qu'un événement : tout le reste de la piste est libre.
// Il faut mesurer le texte, donc le faire une fois la vue dans la page (après chaque dessin, et quand la largeur change) ; le dessin porte déjà l'étiquette, cachée par la feuille.
const PLACE_MINI = 48;   // en dessous, la place à côté ne dirait presque rien du titre : il reste dans la barre, coupé

// La place libre de chaque côté de la barre et la largeur dont le titre a besoin, ou null quand le titre tient (ou quand rien ne se mesure : vue cachée).
function mesurer(piste) {
  const barre = piste.querySelector('.cal-gantt-barre');
  if (!barre || !barre.clientWidth || barre.scrollWidth <= barre.clientWidth) return null;
  const [dans, sur] = [piste.getBoundingClientRect(), barre.getBoundingClientRect()];
  return { besoin: barre.scrollWidth, droite: dans.right - sur.right, gauche: sur.left - dans.left };
}

// 'droite', 'gauche' ou null (le titre reste dans la barre).
function choisir(mesure) {
  if (!mesure) return null;
  const cote = mesure.droite >= mesure.besoin || mesure.droite >= mesure.gauche ? 'droite' : 'gauche';
  return mesure[cote] >= PLACE_MINI ? cote : null;
}

function poser(piste, cote) {
  piste.classList.toggle('cal-gantt-deborde', cote !== null);
  piste.classList.toggle('cal-gantt-etq-gauche', cote === 'gauche');
}

// Une ligne (pendant qu'on tire un bord de sa barre).
export function ajusterPiste(piste) { poser(piste, choisir(mesurer(piste))); }

// Toutes les lignes : toutes les mesures d'abord, les classes ensuite (une mise en page, pas une par ligne).
export function ajusterEtiquettes(racine) {
  const pistes = [...racine.querySelectorAll('.cal-gantt-piste')];
  const choix = pistes.map(piste => choisir(mesurer(piste)));
  pistes.forEach((piste, i) => poser(piste, choix[i]));
}
