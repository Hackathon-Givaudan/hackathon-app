/* Geste 1 : la séance. La marque échange par écrit avec Aurore, qui note ce qu'elle entend.
   Le brief est fait de ce qu'Aurore a entendu et que la marque a laissé : rien d'autre. */
import { useEffect, useRef, useState } from 'react';
import { ArrowRight, X } from 'lucide-react';
import { api } from '../api';
import type { Idea, Universe, ReadingSource } from '../api';
import { demoPhrases } from '../shared/demo';
import { SOLID, saidSolid } from '../shared/product';
import { SOURCE_LABELS } from '../shared/source';
import {
  cn,
  errorText,
  linkButton,
  primaryButton,
  smallLabel,
} from '../shared/ui';
import { VOCABULARY } from '../shared/vocabulary';
import { Analysing } from './Analysing';

type Props = {
  universe: Universe;
  /* Le prénom du guide choisi à la bienvenue */
  guide: string;
  /* Le produit choisi à la bienvenue (« une bougie »), ou rien */
  product: string;
  saved?: SavedSession;
  onSave: (session: SavedSession) => void;
  busy: boolean;
  error: string;
  onSubmit: (wishes: string) => void;
  onBack: () => void;
};

/* La source accompagne chaque réponse du guide, sauf à l'ouverture : la marque n'a encore rien dit */
type Line = { who: 'aurore' | 'brand'; text: string; source?: ReadingSource };

/* La séance telle que la marque l'a laissée : elle la retrouve en revenant du brief */
export type SavedSession = { lines: Line[]; heard: Idea[]; done: boolean };

/* La question du vocabulaire qui correspond à chaque sorte d'idée, pour proposer des réponses rapides */
const ASKS: [Idea['kind'], string][] = [
  ['usage', 'product'],
  ['ambiance', 'mood'],
  ['emotion', 'emotion'],
];

/* L'ordre dans lequel le guide liste ce qu'il a retenu */
const ORDER: Idea['kind'][] = ['usage', 'ambiance', 'emotion', 'sensation'];

/* La question dont la réponse manque encore. Une sensation répond à la question de l'émotion, comme côté service. */
function missingIn(heard: Idea[]): string | undefined {
  const has = (kind: Idea['kind']) => heard.some((idea) => idea.kind === kind);
  return ASKS.find(
    ([kind]) => !has(kind) && !(kind === 'emotion' && has('sensation')),
  )?.[1];
}

/* Le mot affiché pour chaque sorte d'idée, et repris dans le brief : « Produit : bougie. » */
const KINDS: Record<Idea['kind'], string> = {
  usage: 'Produit',
  ambiance: 'Ambiance',
  emotion: 'Émotion',
  sensation: 'Sensation',
};

export function SessionStep({
  universe,
  guide,
  product,
  saved,
  onSave,
  busy,
  error,
  onSubmit,
  onBack,
}: Props) {
  const { questions } = VOCABULARY[universe];
  const [lines, setLines] = useState<Line[]>(saved?.lines ?? []);
  const [heard, setHeard] = useState<Idea[]>(saved?.heard ?? []);
  const [text, setText] = useState('');
  const [waiting, setWaiting] = useState(false);
  const [failure, setFailure] = useState('');
  /* Le guide a de quoi rédiger le brief : la suite est facultative */
  const [done, setDone] = useState(saved?.done ?? false);
  /* Ce que le guide répond à un retrait. Il s'affiche sous la liste : une ligne de plus dans la conversation
     décalerait la liste sous le doigt, et un second clic retirerait une autre idée. */
  const [removed, setRemoved] = useState('');
  const lastRemoved = useRef(0);
  /* Une séance retrouvée ne se rouvre pas */
  const opened = useRef(Boolean(saved?.lines.length));

  useEffect(() => {
    onSave({ lines, heard, done });
  }, [lines, heard, done, onSave]);

  /* Envoie ce que dit la marque (rien, pour ouvrir la séance) et ajoute la réponse d'Aurore */
  async function say(said: string) {
    setWaiting(true);
    setFailure('');
    setRemoved('');
    if (said) setLines((all) => [...all, { who: 'brand', text: said }]);
    try {
      const turn = await api.sessionTurn(universe, said, heard);
      setHeard(turn.heard);
      setDone(turn.done);
      setLines((all) => [
        ...all,
        { who: 'aurore', text: turn.reply, source: turn.source },
      ]);
    } catch (problem) {
      setFailure(problem instanceof Error ? problem.message : String(problem));
      // Le message n'est pas parti : il revient dans le champ, pour ne pas apparaître deux fois au nouvel essai
      if (said) {
        setLines((all) => all.slice(0, -1));
        setText(said);
      }
    } finally {
      setWaiting(false);
    }
  }

  useEffect(() => {
    if (opened.current) return;
    opened.current = true;
    void say(product ? `Je crée ${product}.` : '');
  }, []); // la séance s'ouvre une seule fois, à l'arrivée sur l'écran

  function send() {
    const said = text.trim();
    if (!said || waiting) return;
    setText('');
    void say(said);
  }

  /* Le brief : les idées entendues, rangées par sorte. « Produit : bougie. Ambiance : bord de mer. » */
  const wishes = (Object.keys(KINDS) as Idea['kind'][])
    .map((kind) => [kind, heard.filter((idea) => idea.kind === kind)] as const)
    .filter(([, ideas]) => ideas.length > 0)
    .map(
      ([kind, ideas]) =>
        `${KINDS[kind]} : ${ideas.map((idea) => idea.label).join(', ')}.`,
    )
    .join(' ');

  if (busy) {
    return (
      <div className="mt-auto pb-6 pt-10">
        <Analysing />
      </div>
    );
  }

  const started = lines.some((line) => line.who === 'brand');
  /* Le référentiel n'entend que « parfum » : si la marque a écrit « parfum solide », l'écran reprend ses mots */
  const solid = saidSolid(
    lines.filter((line) => line.who === 'brand').map((line) => line.text),
  );
  /* Les phrases du scénario du Product, celles que le cache connaît */
  const demo = demoPhrases(
    universe,
    missingIn(heard),
    lines.filter((line) => line.who === 'brand').map((line) => line.text),
  );
  /* Réponses rapides : des mots du référentiel pour la première sorte d'idée qui manque encore */
  const quick =
    questions.find((question) => question.id === missingIn(heard))?.options ??
    [];
  /* Ce que le guide a retenu, toujours dans le même ordre : le produit, l'ambiance, puis l'émotion */
  const shown = [...heard].sort(
    (a, b) => ORDER.indexOf(a.kind) - ORDER.indexOf(b.kind),
  );

  /* La marque retire une idée : le guide le dit sous la liste, et la conversation reprend s'il lui manque quelque chose */
  function remove(label: string) {
    if (Date.now() - lastRemoved.current < 400) return;
    lastRemoved.current = Date.now();
    const kept = heard.filter((idea) => idea.label !== label);
    const reopened = missingIn(kept) !== undefined;
    setHeard(kept);
    setDone(!reopened);
    setRemoved(
      reopened
        ? 'C’est retiré. Dites-m’en plus, ou choisissez une réponse rapide.'
        : 'C’est retiré.',
    );
  }

  return (
    <div className="mt-auto pb-6 pt-10">
      <p className={smallLabel}>La séance · avec {guide}</p>
      <h1 className="f-display mt-1 text-[40px] leading-[1.08] md:text-[48px]">
        Racontez votre projet à {guide}.
      </h1>

      {/* Deux colonnes sur un grand écran, comme la maquette : l'échange à gauche, ce que le guide retient à droite.
          Les réponses proposées vont et viennent sous le champ sans jamais déplacer la liste. */}
      <div className="mt-5 grid gap-x-10 gap-y-6 lg:grid-cols-[minmax(0,1fr)_320px] lg:items-start">
        <div>
          <ol className="space-y-3" aria-live="polite">
            {lines.map((line, index) => (
              <li
                key={index}
                data-who={line.who}
                className={cn(
                  'max-w-[46ch] text-[17px] leading-snug',
                  line.who === 'brand' &&
                    'ml-auto border border-line-input px-3 py-2',
                )}
              >
                {line.who === 'aurore' ? `« ${line.text} »` : line.text}
                {line.source && (
                  <span className="mt-1 block text-[13px] text-muted">
                    {SOURCE_LABELS[line.source]}
                  </span>
                )}
              </li>
            ))}
            {waiting && (
              <li className="text-[15px] opacity-70">{guide} écoute…</li>
            )}
          </ol>

          <div className="mt-4 flex gap-2">
            <input
              aria-label="Votre réponse"
              maxLength={2000}
              value={text}
              onChange={(event) => setText(event.target.value)}
              onKeyDown={(event) => event.key === 'Enter' && send()}
              placeholder={
                done
                  ? 'Ajouter une précision, si vous voulez…'
                  : 'Écrivez votre réponse…'
              }
              className="min-h-12 flex-1 border border-line-input bg-card rounded-md px-3 text-[16px] outline-none placeholder:text-muted focus:border-ink"
            />
            <button
              onClick={send}
              disabled={waiting || !text.trim()}
              className={primaryButton}
            >
              Envoyer
            </button>
          </div>

          {started && !waiting && !done && quick.length > 0 && (
            <div role="group" aria-label="Réponses rapides" className="mt-4">
              <p className={smallLabel}>Réponses rapides</p>
              <div className="mt-2 flex flex-wrap gap-2">
                {quick.slice(0, 4).map((option) => (
                  <button
                    key={option}
                    onClick={() => void say(option)}
                    className="min-h-11 rounded-full border border-line-strong px-4 text-[15px] first-letter:uppercase hover:bg-soft"
                  >
                    {option}
                  </button>
                ))}
              </div>
            </div>
          )}

          {!done && demo.length > 0 && (
            <div role="group" aria-label="Phrases de la démo" className="mt-4">
              <p className={smallLabel}>Phrases de la démo</p>
              <div className="mt-2 flex flex-wrap gap-2">
                {demo.map((phrase) => (
                  <button
                    key={phrase}
                    onClick={() => void say(phrase)}
                    disabled={waiting}
                    className="min-h-11 rounded-full border border-line-strong px-3 text-left text-[15px] hover:bg-soft"
                  >
                    {phrase}
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>
        <div>
          <section aria-label="Ce que je retiens">
            <h2 className={smallLabel}>Ce que je retiens</h2>
            {heard.length === 0 ? (
              <p className="mt-1 text-[15px] opacity-80">
                Tout vient de notre conversation. Une info à corriger ?
                Retirez-la.
              </p>
            ) : (
              <ul className="mt-2 border-t border-line-strong">
                {shown
                  .map((idea) => ({
                    ...idea,
                    /* Le mot affiché : celui de la marque quand elle a écrit « parfum solide » */
                    shownAs:
                      solid && idea.kind === 'usage' && idea.label === 'parfum'
                        ? SOLID
                        : idea.label,
                  }))
                  .map((idea) => (
                    <li
                      key={idea.label}
                      className="flex items-start gap-3 border-b border-line py-2"
                    >
                      <span className="flex-1">
                        <span className={smallLabel}>{KINDS[idea.kind]}</span>{' '}
                        <span className="text-[17px] first-letter:uppercase">
                          {idea.shownAs}
                        </span>
                        <span className="block text-sm opacity-75">
                          « {idea.quote} »
                        </span>
                      </span>
                      <button
                        onClick={() => remove(idea.label)}
                        aria-label={`Retirer ${idea.shownAs}`}
                        className="grid size-9 place-items-center hover:bg-soft"
                      >
                        <X className="size-4" />
                      </button>
                    </li>
                  ))}
              </ul>
            )}
            <p role="status" className="mt-2 min-h-6 text-[15px]">
              {removed && `${guide} : « ${removed} »`}
            </p>
          </section>

          <div className="mt-6 flex flex-wrap items-center gap-5">
            <button
              onClick={() => onSubmit(wishes)}
              disabled={heard.length === 0 || waiting}
              className={primaryButton}
            >
              Voir mon brief
              <ArrowRight className="size-4" />
            </button>
            <button onClick={onBack} className={linkButton}>
              Changer d’univers
            </button>
          </div>
          {(failure || error) && (
            <p className={errorText}>{failure || error}</p>
          )}
        </div>
      </div>
    </div>
  );
}
