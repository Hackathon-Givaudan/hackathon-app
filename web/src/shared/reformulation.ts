/* Ce que le guide a compris d'un avis sur une fiole, redit à la marque avant de l'enregistrer.
   Des phrases écrites ici, composées avec l'avis et les mots de la marque : aucun modèle ne les rédige.
   Elles parlent de « cette note », pour ne pas avoir à deviner « le » ou « la » devant chaque matière.
   Un souvenir ou une précision sont cités tels quels, jamais interprétés : ils ne changent pas l'avis.
   L'écran met déjà la phrase du guide entre guillemets : ce qu'elle cite prend les guillemets du second rang. */
import type { KitReaction } from '../api';
import { listed } from './french';

export type Reaction = KitReaction & {
  opinion: 'love' | 'some' | 'no';
  /* La marque ne savait pas : elle a répondu à « elle éclaire, ou elle alourdit ? » */
  unsure?: boolean;
};

/* L'identifiant du contrat (openapi.yaml), puis le mot affiché */
export const INTENSITIES: [NonNullable<KitReaction['intensity']>, string][] = [
  ['trop_discrete', 'Trop discrète'],
  ['juste', 'Juste'],
  ['trop_forte', 'Trop forte'],
];
export const WORDS: [string, string][] = [
  ['frais', 'frais'],
  ['lumineux', 'lumineux'],
  ['doux', 'doux'],
  ['sale', 'salé'],
  ['vert', 'vert'],
  ['sucre', 'sucré'],
  ['propre', 'propre'],
  ['boise', 'boisé'],
  ['chaud', 'chaud'],
  ['poudre', 'poudré'],
];

const KEPT = 'Je la garde dans votre composition.';
const LEFT = 'Je l’écarte.';
const INTENSITY: Record<NonNullable<KitReaction['intensity']>, string> = {
  trop_discrete: 'Vous la trouvez trop discrète.',
  juste: 'Son intensité vous convient.',
  trop_forte: 'Vous la trouvez trop forte.',
};

/* « sucre » → « sucré » */
const spoken = (words: string[] = []) =>
  words.map((id) => WORDS.find(([known]) => known === id)?.[1] ?? id);

export function reformulate(label: string, reaction: Reaction): string {
  const note = label.charAt(0).toUpperCase() + label.slice(1);
  const words = spoken(reaction.words);
  const side = words.length ? `un côté ${listed(words)}` : '';
  const said: string[] = [];
  if (reaction.unsure) {
    said.push(
      reaction.opinion === 'no'
        ? 'vous hésitiez, et cette note alourdit votre création.'
        : 'vous hésitiez, mais cette note éclaire votre création.',
    );
    if (side) said.push(`Vous lui trouvez ${side}.`);
  } else if (reaction.opinion === 'love') {
    /* « pour son côté frais » ne vaut que pour une note aimée : pour les autres, les mots sont un constat */
    said.push(
      side
        ? `vous aimez cette note pour son côté ${listed(words)}.`
        : 'vous aimez cette note.',
    );
  } else {
    said.push(
      reaction.opinion === 'some'
        ? 'cette note vous laisse neutre.'
        : 'cette note n’est pas pour vous.',
    );
    if (side) said.push(`Vous lui trouvez ${side}.`);
  }
  if (reaction.intensity) said.push(INTENSITY[reaction.intensity]);
  const memo = reaction.memo?.trim();
  if (memo) said.push(`Elle vous rappelle “${memo}”.`);
  const comment = reaction.comment?.trim();
  if (comment)
    said.push(
      `Vous précisez : “${comment}”. Je le transmets tel quel à votre conseiller.`,
    );
  said.push(reaction.opinion === 'no' ? LEFT : KEPT);
  return `${note} : ${said.join(' ')}`;
}

/* Les mêmes réponses en une ligne, pour la feuille de composition et pour le conseiller :
   « trop forte · sucré, chaud · rappelle « un jardin » » */
export function summary(reaction: KitReaction | undefined): string {
  if (!reaction) return '';
  const intensity = INTENSITIES.find(([id]) => id === reaction.intensity)?.[1];
  return [
    intensity &&
      (reaction.intensity === 'juste'
        ? 'intensité juste'
        : intensity.toLowerCase()),
    spoken(reaction.words).join(', '),
    reaction.memo && `rappelle « ${reaction.memo} »`,
    reaction.comment && `précise : « ${reaction.comment} »`,
  ]
    .filter(Boolean)
    .join(' · ');
}
