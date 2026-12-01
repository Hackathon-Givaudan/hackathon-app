/* Le parfum solide. Le référentiel ne connaît que l'usage « parfum » : l'écran reconnaît donc
   le parfum solide aux mots de la marque, ceux qu'elle a écrits en séance ou choisis à la bienvenue. */
export const SOLID = 'parfum solide';

export function saidSolid(said: string[]): boolean {
  return said.some((text) => /parfums? solides?/i.test(text));
}
