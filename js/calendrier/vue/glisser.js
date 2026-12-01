// Le glisser-déposer HTML5 des événements : des éléments qui ne sont pas des boutons (un <button draggable> ne glisse pas sous Firefox avant la 147, consigne 007 de GFS).

// Le jour de la colonne sous le curseur, dans une zone de colonnes égales, une par jour (sept, ou cinq sans les week-ends).
export function jourSousLeCurseur(zone, jours, x) {
  const rect = zone.getBoundingClientRect();
  if (!rect.width) return jours[0];
  const colonne = Math.floor(((x - rect.left) / rect.width) * jours.length);
  return jours[Math.min(jours.length - 1, Math.max(0, colonne))];
}

// Rend un élément glissable : `glisse` garde ce qui est en cours de glissement ({ id, jourSaisi }), partagé par toutes les zones du calendrier.
export function rendreGlissable(element, { id, jours, zone, glisse }) {
  element.setAttribute('draggable', 'true');
  element.addEventListener('dragstart', evenement => {
    glisse.courant = { id, jourSaisi: jours && zone ? jourSousLeCurseur(zone, jours, evenement.clientX) : null };
    if (evenement.dataTransfer) {
      evenement.dataTransfer.effectAllowed = 'move';
      evenement.dataTransfer.setData('text/plain', String(id));
    }
    element.classList.add('cal-glisse');
  });
  element.addEventListener('dragend', () => {
    glisse.courant = null;
    element.classList.remove('cal-glisse');
  });
}

// Dit au navigateur qu'un dépôt est possible ici et que c'est un déplacement. L'effet est dit en toutes lettres : laissé au navigateur, il vient du système, et il reste « none » dans un
// glissement que le système n'a pas ouvert (mesuré sur le banc Firefox de GFS) ; or un dépôt dont l'effet est « none » n'a pas lieu (spécification HTML).
export function accepterLeDepot(evenement) {
  evenement.preventDefault();
  if (evenement.dataTransfer) evenement.dataTransfer.dropEffect = 'move';
}

// Une zone de colonnes (une par jour) qui accepte un dépôt : `survol(jour | null)` pour surligner, `depose(jour)` au dépôt.
export function accepterDepots(zone, jours, glisse, { survol, depose }) {
  zone.addEventListener('dragover', evenement => {
    if (!glisse.courant) return;
    accepterLeDepot(evenement);
    survol(jourSousLeCurseur(zone, jours, evenement.clientX));
  });
  zone.addEventListener('dragleave', evenement => {
    if (!zone.contains(evenement.relatedTarget)) survol(null);
  });
  zone.addEventListener('drop', evenement => {
    if (!glisse.courant) return;
    evenement.preventDefault();
    survol(null);
    depose(jourSousLeCurseur(zone, jours, evenement.clientX));
  });
}
