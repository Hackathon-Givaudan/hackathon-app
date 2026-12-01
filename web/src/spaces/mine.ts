/* Les briefs créés depuis ce navigateur. Le prototype n'a pas de comptes : c'est ce qui tient lieu de
   « mes projets ». Ce n'est pas une protection : l'espace conseiller, ouvert à tous, montre tous les briefs. */
const KEY = 'atelier.briefs';
/* Autant que la liste du conseiller en montre */
const MOST = 50;

export function mine(): number[] {
  try {
    const kept: unknown = JSON.parse(localStorage.getItem(KEY) ?? '[]');
    return Array.isArray(kept)
      ? kept
          .filter((id): id is number => Number.isInteger(id) && id > 0)
          .slice(-MOST)
      : [];
  } catch {
    return [];
  }
}

export function remember(ids: number[]) {
  try {
    localStorage.setItem(KEY, JSON.stringify(ids.slice(-MOST)));
  } catch {
    // Navigation privée ou stockage refusé : l'espace ne montrera que les projets de cette visite
  }
}
