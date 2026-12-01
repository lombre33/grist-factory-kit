// La vue Liste (maquette v4.1) : tout ce qui n'est pas fini avant le jour de départ, à la suite, par date de début ; groupé par jour (« Date »), ou par catégorie dans l'ordre où elles
// viennent. Les premiers seulement (`max`) : la liste défile en continu, la suite s'ajoute à la demande. Pur : aucun DOM.
const comparerTexte = (a, b) => (a < b ? -1 : a > b ? 1 : 0);

export const PAR_PAGE = 40;

const comparer = (a, b) => comparerTexte(a.debut, b.debut) || comparerTexte(a.heureDebut || '', b.heureDebut || '') || comparerTexte(a.titre, b.titre) || comparerTexte(String(a.id), String(b.id));

// Rend { groupes: [{ cle, evenements }], total, montres }. `groupe` : 'date' (cle : le jour de début) ou 'categorie' (cle : la catégorie, '' pour celles qui n'en ont pas, à la fin).
export function listeAPartirDe(evenements, debut, { groupe = 'date', max = PAR_PAGE } = {}) {
  const suite = evenements.filter(e => !e.sansDate && e.fin >= debut).sort(comparer);
  const montres = suite.slice(0, Math.max(0, max));
  const groupes = new Map();
  for (const e of montres) {
    const cle = groupe === 'categorie' ? e.categorie : e.debut;
    if (!groupes.has(cle)) groupes.set(cle, []);
    groupes.get(cle).push(e);
  }
  const ranges = [...groupes].map(([cle, liste]) => ({ cle, evenements: liste }));
  if (groupe === 'categorie') ranges.sort((a, b) => Number(a.cle === '') - Number(b.cle === ''));
  return { groupes: ranges, total: suite.length, montres: montres.length };
}

// Le motif de l'affiche d'une carte (six dessins, comme la maquette) : le même pour une même catégorie (ou un même titre quand il n'y en a pas).
export function motifDe(texte) {
  let somme = 0;
  for (const caractere of String(texte || '')) somme = (somme * 31 + caractere.codePointAt(0)) % 9973;
  return somme % 6;
}
