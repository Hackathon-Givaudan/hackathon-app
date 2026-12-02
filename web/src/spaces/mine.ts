import type { Guide, Visitor } from '../journey/WelcomeStep';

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

/* Ce que la marque a écrit et choisi à la bienvenue. Gardé dans son navigateur, jamais envoyé : sans cela,
   son espace la saluait du nom du compte de démonstration après un rechargement. */
export type Welcome = Visitor & { guide: Guide };
const WHO = 'atelier.bienvenue';

export function welcomed(): Welcome | undefined {
  try {
    const kept: unknown = JSON.parse(localStorage.getItem(WHO) ?? 'null');
    if (typeof kept !== 'object' || kept === null) return;
    const { name, brand, guide } = kept as Record<string, unknown>;
    return typeof name === 'string' &&
      typeof brand === 'string' &&
      (guide === 'Aurore' || guide === 'Victor')
      ? { name: name.slice(0, 60), brand: brand.slice(0, 60), guide }
      : undefined;
  } catch {
    return;
  }
}

export function rememberWelcome(who: Welcome) {
  try {
    localStorage.setItem(WHO, JSON.stringify(who));
  } catch {
    // Navigation privée ou stockage refusé : le nom ne tiendra que le temps de la visite
  }
}
