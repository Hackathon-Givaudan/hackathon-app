/* Un brief en une phrase, pour « Mes briefs » : « Un parfum solide pour le soir en hiver, en boutique,
   qui évoque le réconfort. » La phrase se compose des étiquettes du brief, sans appel au modèle :
   chaque étiquette du référentiel (ia/data/parfums.csv et ia/data/aromes.csv) a ici ses mots. */
import { listed, of } from '../shared/french';
import { parts } from './wishes';

/* Le genre d'un produit se lit sur son premier mot : « une crème mains », « un spray textile » */
const FEMININE = [
  'barre',
  'boisson',
  'bougie',
  'compote',
  'confiserie',
  'confiture',
  'crème',
  'eau',
  'glace',
  'huile',
  'infusion',
  'lessive',
  'pâte',
  'pâtisserie',
  'sauce',
];
const MASCULINE = [
  'biscuit',
  'body',
  'chewing-gum',
  'dessert',
  'diffuseur',
  'déodorant',
  'gel',
  'latte',
  'parfum',
  'sachet',
  'savon',
  'shampoing',
  'shot',
  'sirop',
  'smoothie',
  'sorbet',
  'spray',
  'thé',
  'yaourt',
];

/* Où et quand : le moment d'abord, la saison ensuite, puis le lieu ou l'occasion */
const MOMENTS: Record<string, string> = {
  matin: 'pour le matin',
  soirée: 'pour le soir',
  "soir d'été": 'pour un soir d’été',
  nuit: 'pour la nuit',
  apéritif: 'pour l’apéritif',
  'petit-déjeuner': 'pour le petit-déjeuner',
  pause: 'pour la pause',
  goûter: 'pour le goûter',
  dessert: 'pour le dessert',
  'après repas': 'pour l’après-repas',
  fêtes: 'pour les fêtes',
};
const SEASONS: Record<string, string> = {
  printemps: 'au printemps',
  été: 'en été',
  automne: 'en automne',
  hiver: 'en hiver',
};
const PLACES: Record<string, string> = {
  'bien-être': 'pour le bien-être',
  'bord de mer': 'au bord de la mer',
  boudoir: 'dans un boudoir',
  boutique: 'en boutique',
  bretagne: 'en Bretagne',
  bureau: 'au bureau',
  campagne: 'à la campagne',
  chalet: 'au chalet',
  chambre: 'dans la chambre',
  cocon: 'dans un cocon',
  cocooning: 'pour un moment cocooning',
  'coin du feu': 'au coin du feu',
  enfance: 'comme dans l’enfance',
  forêt: 'en forêt',
  gastronomie: 'pour la gastronomie',
  hammam: 'au hammam',
  hôtel: 'à l’hôtel',
  japon: 'au Japon',
  jardin: 'au jardin',
  linge: 'sur le linge',
  'luxe discret': 'dans un esprit de luxe discret',
  maison: 'à la maison',
  montagne: 'à la montagne',
  méditerranée: 'en Méditerranée',
  peau: 'sur la peau',
  plage: 'à la plage',
  'plage tropicale': 'sur une plage tropicale',
  port: 'sur le port',
  provence: 'en Provence',
  pâtisserie: 'dans une pâtisserie',
  randonnée: 'en randonnée',
  'salle de bain': 'dans la salle de bain',
  'salle de gym': 'en salle de gym',
  salon: 'au salon',
  soin: 'pour le soin',
  spa: 'au spa',
  sport: 'pour le sport',
  terrasse: 'en terrasse',
  tropiques: 'sous les tropiques',
  vacances: 'en vacances',
  ville: 'en ville',
  voile: 'pour la voile',
  voiture: 'en voiture',
  yoga: 'pour le yoga',
  zen: 'pour un moment zen',
};

/* Les émotions au masculin. Devant une voyelle l'article s'élide ; les autres sont au féminin. */
const MASCULINE_EMOTIONS = [
  'calme',
  'caractère',
  'confort',
  'prestige',
  'raffinement',
  'ressourcement',
  'romantisme',
  'réconfort',
];

/* Les rubriques qu'un brief composé par le parcours peut contenir */
const KNOWN = ['Produit', 'Ambiance', 'Émotion', 'Sensation', 'Profil'];

/* L'apostrophe du référentiel est droite : à l'écran, elle est typographique */
const typed = (label: string) => label.replace(/'/g, '’');

function product(label: string): string {
  const first = label.split(' ')[0];
  if (label === 'céréales') return 'des céréales';
  if (FEMININE.includes(first)) return `une ${typed(label)}`;
  if (MASCULINE.includes(first)) return `un ${typed(label)}`;
  /* Un produit que cette liste ne connaît pas : la phrase reste juste sans deviner son genre */
  return `un projet ${of(typed(label))}`;
}

const evoked = (emotion: string) =>
  /^[aeiouyàâéèêëîïôöùûü]/i.test(emotion)
    ? `l’${emotion}`
    : `${MASCULINE_EMOTIONS.includes(emotion) ? 'le' : 'la'} ${emotion}`;

/* Le produit ouvre la phrase : l'écran le met en gras pour qu'une liste de briefs se parcoure d'un regard */
export type Sentence = { product: string; rest: string };

/* Rien si le brief n'a pas été composé par le parcours : une phrase libre se lit déjà telle quelle */
export function sentence(wishes: string): Sentence | undefined {
  const read = parts(wishes);
  if (!read || read.some(({ label }) => !KNOWN.includes(label))) return;
  const said = (label: string) =>
    read
      .filter((part) => part.label === label)
      .flatMap((part) => part.value.toLowerCase().split(','))
      .map((word) => word.trim())
      .filter(Boolean);
  const placed = (word: string) =>
    [MOMENTS, SEASONS, PLACES].some((table) => Object.hasOwn(table, word));

  /* Le profil ajoute des mots des deux sortes : « été » dit quand, « calme » dit ce que l'on ressent */
  const profile = said('Profil');
  const around = [...new Set([...said('Ambiance'), ...profile.filter(placed)])];
  const emotions = [
    ...new Set([
      ...said('Émotion'),
      ...profile.filter((word) => !placed(word)),
    ]),
  ];
  const from = (table: Record<string, string>) =>
    around
      .filter((word) => Object.hasOwn(table, word))
      .map((word) => table[word]);

  const when = [listed(from(MOMENTS)), listed(from(SEASONS))]
    .filter(Boolean)
    .join(' ');
  const where = listed([
    ...from(PLACES),
    ...around
      .filter((word) => !placed(word))
      .map((word) => `dans une ambiance ${typed(word)}`),
  ]);
  const context = [when, where].filter(Boolean).join(', ');
  const taste = said('Sensation');
  const clauses = [
    taste.length ? `au goût ${listed(taste)}` : '',
    emotions.length ? `qui évoque ${listed(emotions.map(evoked))}` : '',
  ].filter(Boolean);

  const products = said('Produit');
  const subject = products.length
    ? listed(products.map(product))
    : 'une création';
  return {
    product: subject[0].toUpperCase() + subject.slice(1),
    rest: `${context && ` ${context}`}${clauses.map((clause) => `, ${clause}`).join('')}.`,
  };
}
