/* Les phrases de la démo, écrites par le Product dans le ticket #120.
   Ce sont elles que le cache connaît : en ligne, une autre phrase est lue sans modèle.
   Elles sont recopiées à la lettre, apostrophes droites comprises : la clé du cache en dépend. */
import type { Universe } from '../api';

type Phrases = {
  /* Le parcours de la démo, dans l'ordre où la marque le tape */
  script: string[];
  /* D'autres façons d'ouvrir un projet */
  opening: string[];
  /* D'autres réponses à chaque question du guide */
  product: string[];
  mood: string[];
  emotion: string[];
};

export const DEMO: Record<Universe, Phrases> = {
  parfum: {
    script: [
      'On lance notre premier parfum solide, pour une marque née au bord de mer.',
      'Surtout le soir, après la plage.',
      "L'impression d'être en vacances, une vraie évasion.",
    ],
    opening: [
      "On crée un parfum solide pour l'été, qui donne une sensation de liberté.",
      'Un parfum solide à glisser dans la poche, pour les vacances.',
    ],
    product: [
      'Un parfum solide.',
      'Plutôt une bougie pour nos boutiques.',
      "Un savon pour les chambres d'un hôtel.",
    ],
    mood: [
      'En été, sur une terrasse au soleil.',
      'Dans un jardin en Méditerranée.',
      'Le matin, au bord de mer.',
      "Plutôt l'hiver, au coin du feu.",
    ],
    emotion: [
      'Une sensation de liberté et de fraîcheur.',
      'De la douceur et du calme.',
      "De l'apaisement, avec un peu de nostalgie.",
      "De la joie et de l'énergie.",
    ],
  },
  arome: {
    script: [
      'On lance une boisson protéinée pour les sportifs.',
      "Juste après le sport, l'été.",
      'Quelque chose de rafraîchissant et acidulé, plein de vitalité.',
    ],
    opening: [
      "On crée une boisson gazeuse pour l'été, très rafraîchissante.",
      'Un yaourt fruité pour le goûter des enfants.',
    ],
    product: [
      'Une boisson protéinée.',
      'Plutôt une glace.',
      'Un sirop pour les cafés.',
    ],
    mood: [
      'Le matin, au petit-déjeuner.',
      'À la pause, au bureau.',
      'En hiver, pour les fêtes.',
    ],
    emotion: [
      'Un goût doux et crémeux, réconfortant.',
      'Vif et pétillant, comme une citronnade.',
      'Fruité et juteux, avec de la joie.',
      'Gourmand et fondant.',
    ],
  },
};

/* Les phrases à proposer près du champ. `missing` est la question que le guide pose
   (product, mood ou emotion), `said` ce que la marque a déjà dit.
   Avant la séance : de quoi ouvrir un projet. Ensuite : la suite du parcours de la démo si la marque
   l'a commencé, puis les autres réponses à la question posée. */
export function demoPhrases(
  universe: Universe,
  missing: string | undefined,
  said: string[],
): string[] {
  const phrases = DEMO[universe];
  const answers =
    missing === 'product' || missing === 'mood' || missing === 'emotion'
      ? phrases[missing]
      : [];
  const offered =
    said.length === 0
      ? [phrases.script[0], ...phrases.opening]
      : [
          ...(said.includes(phrases.script[0]) ? phrases.script : []),
          ...answers,
        ];
  return offered.filter((phrase) => !said.includes(phrase));
}
