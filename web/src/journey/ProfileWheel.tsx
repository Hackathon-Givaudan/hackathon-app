/* La roue du profil (écran 06 de la V3) : six axes, qui penchent selon les mots de la marque.
   Elle montre où penchent le brief et les réponses du profil : ce sont ces mots qui orientent le kit.
   Pas de réglage à la main : un bouton qui ne changerait rien au kit n'a pas sa place. */
import type { Universe } from '../api';
import { OnStage } from '../shared/OnStage';
import { VOCABULARY } from '../shared/vocabulary';

/* Les six axes de la maquette pour chaque univers, avec ce qu'ils veulent dire */
const AXES: Record<Universe, [string, string][]> = {
  parfum: [
    ['Hespéridé', 'Les agrumes : frais, pétillants, lumineux.'],
    ['Marin', 'L’air iodé, l’eau et le sel.'],
    ['Aromatique', 'Les herbes : vertes et vivifiantes.'],
    ['Floral', 'Les fleurs : douces et lumineuses.'],
    ['Boisé', 'Les bois : ils donnent la structure.'],
    ['Ambré', 'Chaud et enveloppant, ce qui reste le plus longtemps.'],
  ],
  arome: [
    ['Acide', 'Ce qui pique et réveille le palais.'],
    ['Frais', 'La sensation de fraîcheur en bouche.'],
    ['Fruité', 'Le goût du fruit mûr.'],
    ['Sucré', 'La rondeur et la douceur.'],
    ['Umami', 'Le savoureux, le profond.'],
    ['Épicé', 'La chaleur et le piquant.'],
  ],
};

/* Chaque mot du brief ou du profil pousse un ou deux axes. C'est une lecture de l'équipe, à valider. */
const PUSHES: Record<Universe, Record<string, number[]>> = {
  parfum: {
    matin: [0],
    soirée: [5],
    été: [1, 0],
    hiver: [4, 5],
    calme: [2],
    énergie: [0],
    réconfort: [5],
    évasion: [1],
    élégance: [3],
    joie: [3],
    'bord de mer': [1],
    jardin: [2, 3],
  },
  arome: {
    goûter: [3],
    dessert: [3],
    été: [1, 2],
    hiver: [5],
    gourmandise: [3],
    fraîcheur: [1],
    réconfort: [3, 5],
    énergie: [0],
    joie: [2],
    nostalgie: [3],
  },
};

const BASE = 30;
const STEP = 20;
const clamp = (value: number) => Math.max(10, Math.min(95, value));

type Props = {
  universe: Universe;
  /* Le brief et les réponses du profil, en un seul texte */
  words: string;
  /* La scène, où la roue se dessine en grand */
  stage: HTMLElement | null;
};

/* Le centre et le rayon de la roue, dans les unités du dessin */
const CENTER = 120;
const RADIUS = 100;
/* Le bronze du laiton des scènes : l'accent du design system est trop sombre sur l'encre */
const BRASS = '#C9A66B';

function at(index: number, radius: number): [number, number] {
  const angle = -Math.PI / 2 + (index * Math.PI) / 3;
  return [CENTER + radius * Math.cos(angle), CENTER + radius * Math.sin(angle)];
}

const outline = (radii: number[]) =>
  `${radii
    .map(
      (radius, index) =>
        `${index ? 'L' : 'M'}${at(index, radius)
          .map((value) => value.toFixed(1))
          .join(',')}`,
    )
    .join(' ')} Z`;

export function ProfileWheel({ universe, words, stage }: Props) {
  const axes = AXES[universe];
  const said = (word: string) =>
    new RegExp(`(^|[^\\p{L}])${word}([^\\p{L}]|$)`, 'iu').test(words);
  const values = axes.map((_, index) =>
    clamp(
      BASE +
        STEP *
          Object.entries(PUSHES[universe]).filter(
            ([word, pushed]) => pushed.includes(index) && said(word),
          ).length,
    ),
  );
  /* Les deux axes qui dominent, pour dire le profil en une phrase */
  const top = axes
    .map(([name], index) => [name, values[index]] as const)
    // Seuls les axes que les mots de la marque ont poussés : un axe resté au repos ne dit rien d'elle
    .filter(([, value]) => value > BASE)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 2)
    .map(([name]) => name);
  const leaning = top.length
    ? `Votre profil penche vers : ${top.map((name) => name.toLowerCase()).join(' et ')}.`
    : 'Votre profil est encore neutre : répondez aux questions pour le préciser.';

  return (
    <section aria-label={VOCABULARY[universe].wheel} className="mt-8">
      <h2 className="text-[20px] font-semibold">
        {VOCABULARY[universe].wheel}
      </h2>
      <p role="status" className="mt-1 text-[16px]">
        {leaning}
      </p>
      {/* La roue est sur la scène, en grand, et bouge à chaque réponse. Un lecteur d'écran a la phrase
          ci-dessus et la liste ci-dessous : le dessin ne lui apprendrait rien de plus. */}
      <OnStage slot={stage}>
        <figure aria-hidden className="mx-auto w-full max-w-[600px]">
          <svg viewBox="-72 -14 384 268" className="w-full">
            {[1, 0.66, 0.33].map((share) => (
              <path
                key={share}
                d={outline(axes.map(() => RADIUS * share))}
                fill="none"
                stroke="currentColor"
                strokeOpacity="0.16"
              />
            ))}
            {axes.map(([name], index) => {
              const [x, y] = at(index, RADIUS);
              const [labelX, labelY] = at(index, RADIUS + 14);
              const side = Math.round(x - CENTER);
              return (
                <g key={name}>
                  <line
                    x1={CENTER}
                    y1={CENTER}
                    x2={x}
                    y2={y}
                    stroke="currentColor"
                    strokeOpacity="0.1"
                  />
                  <text
                    x={labelX}
                    y={labelY}
                    dy={side ? '0.35em' : index ? '0.9em' : '-0.2em'}
                    textAnchor={
                      side > 0 ? 'start' : side < 0 ? 'end' : 'middle'
                    }
                    fontSize="13"
                    fontWeight={top.includes(name) ? 600 : 400}
                    fill={top.includes(name) ? BRASS : 'currentColor'}
                    fillOpacity={top.includes(name) ? 1 : 0.7}
                  >
                    {name}
                  </text>
                </g>
              );
            })}
            <path
              className="wheel-leans"
              d={outline(values)}
              fill={BRASS}
              fillOpacity="0.26"
              stroke={BRASS}
              strokeWidth="1.6"
              strokeLinejoin="round"
            />
          </svg>
          <figcaption className="f-display mt-3 text-center text-[26px] leading-tight">
            {leaning}
          </figcaption>
        </figure>
      </OnStage>
      <ul className="mt-3 border-t border-line-strong">
        {axes.map(([name, meaning]) => (
          <li key={name} className="border-b border-line py-2">
            <span className="block font-semibold">{name}</span>
            <span className="block text-sm text-secondary">{meaning}</span>
          </li>
        ))}
      </ul>
      <p className="mt-3 max-w-[60ch] text-sm text-secondary">
        La roue montre où penchent les mots de votre brief et vos réponses. Ce
        sont eux qui orientent votre kit.
      </p>
    </section>
  );
}
