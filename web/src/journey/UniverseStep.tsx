/* Premier écran : la marque comprend ce qu'elle va obtenir, puis dit ce qu'elle crée.
   À gauche la promesse et le choix, à droite l'orgue du parfumeur sur la scène sombre du reste du parcours. */
import type { CSSProperties } from 'react';
import { lazy, Suspense, useState } from 'react';
import { ArrowRight } from 'lucide-react';
import type { Universe } from '../api';
import { BottleBoundary } from '../bottle/BottleBoundary';
import { noteColor } from '../bottle/colors';
import { Dialog } from '../shared/Dialog';
import { linkButton, smallLabel } from '../shared/ui';
import { VOCABULARY } from '../shared/vocabulary';

const Organ3D = lazy(() => import('../bottle/Organ3D'));

const PROMISE = [
  ['Vous décrivez', 'Un échange écrit avec votre guide, Aurore ou Victor.'],
  [
    'Nous traduisons',
    'Vos mots deviennent des notes, que vous sentez une à une.',
  ],
  ['Vous recevez', 'Une première proposition, puis un échantillon à essayer.'],
];

/* Le parcours en cinq temps, pour qui veut le voir avant d'entrer */
const STAGES = [
  [
    'La séance',
    'Vous racontez votre projet à votre guide, qui note ce qu’il entend.',
  ],
  [
    'Le brief',
    'Vous relisez ce qu’il a compris, et précisez vos goûts en quelques questions.',
  ],
  ['Le kit', 'Vous donnez votre avis sur chaque fiole proposée.'],
  [
    'La formule',
    'Vous recevez une proposition expliquée, et vous lui donnez un nom.',
  ],
  ['L’échantillon', 'Vous demandez votre échantillon et suivez son avancée.'],
];

/* Quelques matières de l'orgue du parfumeur, rangées par famille comme sur un vrai : les notes chaudes
   en haut, les fleurs au milieu, le vert et le marin en bas. Purement illustratif. */
const ORGAN = [
  ['bergamote', 'vanille', 'ambre', 'santal'],
  ['jasmin', 'rose', 'iris', 'cèdre'],
  ['feuille de figuier', 'menthe', 'sel marin', 'coco'],
];

/* La hauteur que l'orgue en 3D occupe dans sa carte */
const ROOM = 'h-[410px] sm:h-[500px]';

/* L'orgue dessiné en CSS, quand le navigateur ne sait pas dessiner en 3D : trois étagères de fioles plates */
function Shelves({
  matter,
  onMatter,
}: {
  matter: string;
  onMatter: (name: string) => void;
}) {
  return (
    <div className="px-6 pt-9 sm:px-8">
      {ORGAN.map((shelf, row) => (
        <div key={row} className="mb-7">
          <ul className="flex items-end justify-around px-1">
            {shelf.map((name, place) => (
              <li key={name}>
                <button
                  type="button"
                  aria-label={name}
                  aria-pressed={matter === name}
                  onMouseEnter={() => onMatter(name)}
                  onFocus={() => onMatter(name)}
                  onClick={() => onMatter(name)}
                  style={{ '--i': row * 4 + place } as CSSProperties}
                  className="vial group block outline-none"
                >
                  {/* Le bouchon et le verre se soulèvent ensemble quand on regarde la fiole */}
                  <span
                    className={`flex flex-col items-center transition-transform duration-300 group-hover:-translate-y-2 group-focus-visible:-translate-y-2 ${
                      matter === name ? '-translate-y-2' : ''
                    }`}
                  >
                    <span className="h-3 w-5 rounded-t-[3px] bg-[#0f0e0c] ring-1 ring-accent/70" />
                    <span
                      className={`relative block h-[76px] w-9 overflow-hidden rounded-b-[11px] rounded-t-[2px] border bg-white/10 ${
                        matter === name ? 'border-white/60' : 'border-white/25'
                      }`}
                    >
                      <span
                        className="absolute inset-x-0 bottom-0 h-[68%]"
                        style={{
                          background: `linear-gradient(to top, ${noteColor(name)}, ${noteColor(name)}cc)`,
                        }}
                      />
                      <span className="absolute left-[5px] top-1.5 h-[82%] w-[3px] rounded-full bg-white/35" />
                    </span>
                  </span>
                </button>
              </li>
            ))}
          </ul>
          <div className="h-2.5 rounded-sm bg-gradient-to-b from-wood to-wood-deep shadow-[0_10px_18px_-6px_rgb(0_0_0/0.7)]" />
        </div>
      ))}
    </div>
  );
}

export function UniverseStep({
  onChoose,
}: {
  onChoose: (universe: Universe) => void;
}) {
  const [guide, setGuide] = useState(false);
  /* La matière que la marque regarde sur l'orgue : son nom s'écrit en grand sous les étagères */
  const [matter, setMatter] = useState(ORGAN[0][0]);
  return (
    <div className="my-auto py-10">
      <div className="grid items-center gap-x-14 gap-y-10 lg:grid-cols-[minmax(0,1fr)_minmax(0,440px)]">
        <div>
          <h1 className="f-display text-[52px] leading-[1.02] md:text-[76px]">
            De votre idée à un échantillon.
          </h1>
          <p className="mt-5 max-w-[46ch] text-[18px] leading-snug">
            Racontez votre projet avec vos mots. Aurore, parfumeuse et
            aromaticienne IA, les traduit en notes et vous guide jusqu’à votre
            première formule.
          </p>

          <h2 className={`${smallLabel} mt-9`}>Que créez-vous&nbsp;?</h2>
          <div className="mt-2 border-b border-line-strong">
            {(Object.keys(VOCABULARY) as Universe[]).map((universe) => (
              <button
                key={universe}
                onClick={() => onChoose(universe)}
                className="group flex w-full items-center justify-between gap-4 border-t border-line-strong px-1 py-4 text-left transition-colors hover:bg-soft"
              >
                <span>
                  <span className="f-display block text-[34px] leading-tight md:text-[40px]">
                    {VOCABULARY[universe].label}
                  </span>
                  <span className="block text-sm text-secondary">
                    {VOCABULARY[universe].hint}
                  </span>
                </span>
                <ArrowRight className="size-6 shrink-0 text-accent-text transition-transform group-hover:translate-x-1.5" />
              </button>
            ))}
          </div>

          <button
            onClick={() => setGuide(true)}
            className={`${linkButton} mt-4`}
          >
            Comment ça marche
          </button>
        </div>

        {/* L'orgue du parfumeur sur la scène sombre : les fioles du kit, le nom de celle qu'on regarde en grand */}
        <div
          role="group"
          aria-label="Quelques matières de l’orgue du parfumeur"
          className="stage relative overflow-hidden rounded-2xl"
        >
          <BottleBoundary
            fallback={<Shelves matter={matter} onMatter={setMatter} />}
          >
            <Suspense fallback={<div className={ROOM} />}>
              <div className="absolute inset-0">
                <Organ3D shelves={ORGAN} matter={matter} onMatter={setMatter} />
              </div>
              {/* La place de l'orgue dans la carte. Ses matières restent des boutons, pour le clavier et les lecteurs d'écran */}
              <ul className={ROOM}>
                {ORGAN.flat().map((name) => (
                  <li key={name} className="sr-only">
                    <button
                      type="button"
                      aria-pressed={matter === name}
                      onFocus={() => setMatter(name)}
                      onClick={() => setMatter(name)}
                    >
                      {name}
                    </button>
                  </li>
                ))}
              </ul>
            </Suspense>
          </BottleBoundary>
          <div className="pointer-events-none relative px-6 pb-6 sm:px-8">
            <p className="text-[13px] opacity-70">L’orgue du parfumeur</p>
            <p
              aria-live="polite"
              className="f-display mt-0.5 min-h-[44px] text-[34px] leading-tight first-letter:uppercase"
            >
              {matter}
            </p>
          </div>
        </div>
      </div>

      {guide && (
        <Dialog title="Comment ça marche" onClose={() => setGuide(false)}>
          <ol className="mt-4 border-t border-line-strong">
            {STAGES.map(([stage, text], index) => (
              <li
                key={stage}
                className="grid grid-cols-[28px_1fr] gap-x-3 border-b border-line py-3"
              >
                <span className="text-[13px] font-semibold text-accent-text">
                  {index + 1}
                </span>
                <span>
                  <span className="font-semibold block text-[22px] leading-tight">
                    {stage}
                  </span>
                  <span className="block text-[15px] opacity-85">{text}</span>
                </span>
              </li>
            ))}
          </ol>
        </Dialog>
      )}

      <ol className="mt-12 grid gap-x-10 gap-y-6 border-t border-line-strong pt-6 sm:grid-cols-3">
        {PROMISE.map(([title, text], index) => (
          <li key={title} className="grid grid-cols-[auto_1fr] gap-x-4">
            <span
              aria-hidden
              className="f-display text-[52px] leading-[0.9] text-accent"
            >
              {index + 1}
            </span>
            <span>
              <span className="block text-[22px] font-semibold leading-tight">
                {title}
              </span>
              <span className="mt-1 block text-[15px] text-secondary">
                {text}
              </span>
            </span>
          </li>
        ))}
      </ol>
    </div>
  );
}
