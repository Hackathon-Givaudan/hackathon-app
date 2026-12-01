/* Ce que la marque dit d'une fiole en plus de son avis : son intensité, des mots, un souvenir,
   une précision. Les valeurs permises sont celles de openapi.yaml (KitReaction), recopiées ici. */
import { isRecord } from './ia.js';

const INTENSITIES = ['trop_discrete', 'juste', 'trop_forte'];
const WORDS = [
  'frais',
  'lumineux',
  'doux',
  'sale',
  'vert',
  'sucre',
  'propre',
  'boise',
  'chaud',
  'poudre',
];
/* Du texte pour le conseiller, jamais lu par un calcul */
const LENGTHS: Record<string, number> = { memo: 160, comment: 300 };

export type KitReaction = {
  intensity?: string;
  words?: string[];
  memo?: string;
  comment?: string;
};
export type KitReactions = Record<string, KitReaction>;

/* Les réactions si elles suivent le contrat, sinon la phrase qui dit ce qui ne va pas.
   `noteIds` : les notes du kit, gardées ou non. Une réaction vide ne s'enregistre pas. */
export function readReactions(
  body: unknown,
  noteIds: string[],
): KitReactions | string {
  if (body === undefined) return {};
  if (!isRecord(body)) return 'Réactions invalides';
  const reactions: KitReactions = {};
  for (const [noteId, value] of Object.entries(body)) {
    if (!noteIds.includes(noteId)) return `Note inconnue : ${noteId}`;
    if (!isRecord(value)) return `Réaction invalide : ${noteId}`;
    const reaction: KitReaction = {};
    for (const [field, given] of Object.entries(value)) {
      if (field === 'intensity') {
        if (typeof given !== 'string' || !INTENSITIES.includes(given)) {
          return `Intensité inconnue : ${noteId}`;
        }
        reaction.intensity = given;
      } else if (field === 'words') {
        const words = Array.isArray(given)
          ? given.filter(
              (word): word is string =>
                typeof word === 'string' && WORDS.includes(word),
            )
          : [];
        if (
          !Array.isArray(given) ||
          words.length !== given.length ||
          new Set(words).size !== words.length
        ) {
          return `Mots inconnus : ${noteId}`;
        }
        if (words.length) reaction.words = words;
      } else if (Object.hasOwn(LENGTHS, field)) {
        const text = typeof given === 'string' ? given.trim() : '';
        if (!text || text.length > LENGTHS[field]) {
          return `Texte invalide pour ${noteId} : 1 à ${LENGTHS[field]} caractères`;
        }
        if (field === 'memo') reaction.memo = text;
        else reaction.comment = text;
      } else return `Champ inconnu : ${field}`;
    }
    if (Object.keys(reaction).length) reactions[noteId] = reaction;
  }
  return reactions;
}
