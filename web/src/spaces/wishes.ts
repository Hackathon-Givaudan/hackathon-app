/* Le brief est une phrase que le parcours compose : « Produit : bougie. Ambiance : bord de mer. »
   Les deux espaces la relisent rubrique par rubrique. Un brief écrit autrement reste une phrase. */
export type Part = { label: string; value: string };

const PART = /(\p{Lu}[\p{L} ]*) : ([^.]+)\./gu;

export function parts(wishes: string): Part[] | undefined {
  const found = [...wishes.matchAll(PART)].map(([, label, value]) => ({
    label,
    value: value.trim(),
  }));
  /* Une phrase libre, ou une rubrique suivie d'autre chose : on ne découpe pas à moitié */
  return found.length > 0 && wishes.replace(PART, '').trim() === ''
    ? found
    : undefined;
}
