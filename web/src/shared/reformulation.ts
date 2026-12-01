/* Ce que le guide a compris d'un avis sur une fiole, redit à la marque avant de l'enregistrer.
   Des phrases écrites ici, composées avec l'avis et les mots de la marque : aucun modèle ne les rédige.
   Elles parlent de « cette note », pour ne pas avoir à deviner « le » ou « la » devant chaque matière. */

export type Reaction = {
  opinion: 'love' | 'some' | 'no';
  /* Ce que la fiole rappelle à la marque. Vide : elle a dit que la fiole lui rappelait quelque chose, sans l'écrire */
  memo?: string;
  /* La marque ne savait pas : elle a répondu à « elle éclaire, ou elle alourdit ? » */
  unsure?: boolean;
};

const KEPT = 'Je la garde dans votre composition.';
const LEFT = 'Je l’écarte.';

export function reformulate(label: string, reaction: Reaction): string {
  const note = label.charAt(0).toUpperCase() + label.slice(1);
  const memo = reaction.memo?.trim();
  if (reaction.unsure) {
    return reaction.opinion === 'no'
      ? `${note} : vous hésitiez, et cette note alourdit votre création. ${LEFT}`
      : `${note} : vous hésitiez, mais cette note éclaire votre création. ${KEPT}`;
  }
  if (memo) return `${note} : cette note vous rappelle « ${memo} ». ${KEPT}`;
  if (reaction.memo !== undefined)
    return `${note} : cette note vous rappelle quelque chose. ${KEPT}`;
  if (reaction.opinion === 'no')
    return `${note} : cette note n’est pas pour vous. ${LEFT}`;
  return reaction.opinion === 'some'
    ? `${note} : cette note vous plaît un peu. ${KEPT}`
    : `${note} : vous aimez cette note. ${KEPT}`;
}
