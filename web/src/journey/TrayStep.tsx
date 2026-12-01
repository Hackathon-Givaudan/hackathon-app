/* Geste 2 : le kit. La marque sent chaque fiole et dit ce qu'elle en pense sur un seul écran : son avis,
   puis, si elle veut, l'intensité, des mots et un souvenir. Le guide reformule le tout et elle confirme.
   Puis elle relit sa feuille de composition : les fioles gardées deviennent ses notes validées. */
import { useId, useState } from 'react';
import { ArrowRight } from 'lucide-react';
import type { KitReaction, Note, ReadingSource, Universe } from '../api';
import {
  cn,
  errorText,
  linkButton,
  primaryButton,
  smallLabel,
} from '../shared/ui';
import {
  INTENSITIES,
  reformulate,
  summary,
  WORDS,
  type Reaction,
} from '../shared/reformulation';
import { SOURCE_LABELS } from '../shared/source';
import { MaterialSheet } from './MaterialSheet';

export type Opinion = 'love' | 'some' | 'no';

type Props = {
  universe: Universe;
  notes: Note[];
  opinions: Record<string, Opinion>;
  /* Ce que la marque a dit de chaque fiole en plus de son avis */
  reactions: Record<string, KitReaction>;
  /* Sans `reaction`, seul l'avis change : la marque écarte ou reprend une fiole depuis sa feuille */
  onOpinion: (noteId: string, opinion: Opinion, reaction?: KitReaction) => void;
  /* Les fioles dont la marque a corrigé la reformulation au moins une fois */
  corrected: string[];
  onCorrect: (noteId: string) => void;
  /* D'où vient la lecture du brief qui a donné ces notes */
  source: ReadingSource;
  /* « Une note est une odeur… » : le mot expliqué à la marque */
  noteHelp: string;
  /* Le prénom du guide, qui pose les questions */
  guide: string;
  /* « parfumeur » ou « aromaticien » */
  expert: string;
  busy: boolean;
  error: string;
  onValidate: () => void;
  onBack: () => void;
};

/* L'avis, puis ce qu'il devient dans la composition */
const CHOICES: [Opinion, string, string][] = [
  ['love', 'J’aime', 'Je la garde'],
  /* « Neutre » est gardée : elle compte pour la formule, sans jamais porter une version (Product, 1er décembre) */
  ['some', 'Neutre', 'Je la garde, sans plus'],
  ['no', 'Pas pour moi', 'On l’écarte'],
];
const VERDICT: Record<Opinion, string> = {
  love: 'Aimée',
  some: 'Neutre',
  no: 'Écartée',
};
/* Les longueurs du contrat. La première phrase d'une testeuse avait été coupée à 80 caractères. */
const MEMO_LENGTH = 160;
const COMMENT_LENGTH = 300;

/* Ce que la marque est en train de dire de la fiole en cours, avant de le valider */
type Draft = {
  id: string;
  opinion?: Opinion;
  unsure?: boolean;
  intensity?: KitReaction['intensity'];
  words: string[];
  memo: string;
  comment: string;
};

/* Ce qui s'enregistre d'un brouillon : rien de vide */
function told(draft: Draft): KitReaction {
  const memo = draft.memo.trim();
  const comment = draft.comment.trim();
  return {
    ...(draft.intensity && { intensity: draft.intensity }),
    ...(draft.words.length > 0 && { words: draft.words }),
    ...(memo && { memo }),
    ...(comment && { comment }),
  };
}

const legend = 'text-[17px] font-semibold';
const optional = 'ml-2 text-[14px] font-normal text-muted';
const pill =
  'min-h-11 rounded-full border border-line-strong px-4 text-[15px] hover:bg-soft';
const chosen = 'bg-selected ring-2 ring-accent hover:bg-selected';
const field =
  'mt-2 w-full rounded-md border border-line-input bg-card px-3 text-[16px] outline-none placeholder:text-muted focus:border-ink';

export function TrayStep({
  universe,
  notes,
  opinions,
  reactions,
  onOpinion,
  corrected,
  onCorrect,
  source,
  noteHelp,
  guide,
  expert,
  busy,
  error,
  onValidate,
  onBack,
}: Props) {
  const names = useId();
  const [draft, setDraft] = useState<Draft>();
  /* Où en est la fiole en cours : la marque hésite, relit la reformulation du guide, ou la corrige */
  const [doubting, setDoubting] = useState(false);
  const [heard, setHeard] = useState(false);
  const [correcting, setCorrecting] = useState(false);
  const current = notes.find((note) => !opinions[note.id]);
  const kept = notes.filter(
    (note) => opinions[note.id] && opinions[note.id] !== 'no',
  );
  const [rested, setRested] = useState(false);
  /* À mi-kit, une pause café pour reposer le nez, comme en atelier */
  const smelled = notes.filter((note) => opinions[note.id]).length;
  const pause =
    !rested && notes.length >= 4 && smelled === Math.ceil(notes.length / 2);

  /* Tant qu'il reste une fiole sans avis, on la présente seule */
  if (current) {
    const position = notes.indexOf(current) + 1;
    const mine: Draft =
      draft?.id === current.id
        ? draft
        : { id: current.id, words: [], memo: '', comment: '' };
    const change = (next: Partial<Draft>) => setDraft({ ...mine, ...next });
    const reaction: Reaction | undefined = mine.opinion && {
      opinion: mine.opinion,
      unsure: mine.unsure,
      ...told(mine),
    };
    return (
      <div className="mt-auto pb-6 pt-10">
        {pause ? (
          <>
            <p className={smallLabel}>On sent ensemble, le kit en main</p>
            <h1 className="f-display mt-1 text-[48px] leading-[1.05] md:text-[60px]">
              Pause café.
            </h1>
            <p className="mt-3 max-w-[48ch] text-[17px]">
              Respirez votre tasse 30 secondes pour reposer le nez, comme en
              atelier.
            </p>
            <button
              onClick={() => setRested(true)}
              className={cn(primaryButton, 'mt-5')}
            >
              C’est reparti
            </button>
          </>
        ) : (
          <>
            <p className={smallLabel}>
              On sent ensemble · fiole {position} sur {notes.length}
            </p>
            <h1 className="f-display mt-1 text-[48px] leading-[1.05] first-letter:uppercase md:text-[60px]">
              {current.label}
            </h1>
            <p className="mt-3 text-[17px]">{current.reason}.</p>
            <p className="mt-1 text-[13px] text-muted">
              {SOURCE_LABELS[source]}
            </p>
            <MaterialSheet note={current} universe={universe} />
            {heard && reaction ? (
              <section aria-label="Reformulation" className="mt-5">
                <p className={smallLabel}>
                  {guide} · ce que j’ai compris de la fiole {position}
                </p>
                <p className="mt-1 max-w-[52ch] text-[19px] leading-snug">
                  « {reformulate(current.label, reaction)} »
                </p>
                <p className="mt-3 text-[16px]">C’est bien ça ?</p>
                <div className="mt-2 flex flex-wrap gap-2">
                  <button
                    onClick={() => {
                      setHeard(false);
                      setDoubting(false);
                      setCorrecting(false);
                      onOpinion(current.id, reaction.opinion, told(mine));
                    }}
                    className={primaryButton}
                  >
                    Oui, c’est ça
                  </button>
                  <button
                    onClick={() => {
                      setHeard(false);
                      setCorrecting(true);
                      onCorrect(current.id);
                    }}
                    className="min-h-12 rounded-full border border-line-strong px-5 text-[16px] hover:bg-soft"
                  >
                    Corriger
                  </button>
                </div>
              </section>
            ) : (
              <>
                <p className="mt-4 max-w-[52ch] text-[15px] opacity-85">
                  {noteHelp}
                </p>
                <p className="mt-2 max-w-[52ch] text-[17px]">
                  Prenez une bandelette, trempez le bout dans la fiole{' '}
                  {position}, attendez quelques secondes, puis sentez doucement.
                  Qu’est-ce que ça vous évoque ?
                </p>

                <fieldset className="mt-6">
                  <legend className={legend}>Votre avis</legend>
                  <div className="mt-2 grid gap-2 sm:grid-cols-3">
                    {CHOICES.map(([opinion, label, hint]) => (
                      <button
                        key={opinion}
                        type="button"
                        aria-pressed={mine.opinion === opinion}
                        aria-labelledby={`${names}-${opinion}`}
                        aria-describedby={`${names}-${opinion}-hint`}
                        onClick={() => {
                          /* Choisir soi-même, c'est ne plus hésiter */
                          change({ opinion, unsure: false });
                          setDoubting(false);
                        }}
                        className={cn(
                          'rounded-xl border border-line-strong px-4 py-3 text-left hover:bg-soft',
                          mine.opinion === opinion && chosen,
                        )}
                      >
                        <span
                          id={`${names}-${opinion}`}
                          className="block text-[17px] font-semibold"
                        >
                          {label}
                        </span>
                        <span
                          id={`${names}-${opinion}-hint`}
                          className="block text-[14px] text-secondary"
                        >
                          {hint}
                        </span>
                      </button>
                    ))}
                  </div>
                  <button
                    type="button"
                    aria-expanded={doubting}
                    onClick={() => setDoubting(!doubting)}
                    className={cn(linkButton, 'mt-1')}
                  >
                    Je ne sais pas
                  </button>
                  {doubting && (
                    <div className="mt-1 rounded-xl bg-soft px-4 py-3">
                      <p className="max-w-[48ch] text-[16px]">
                        {guide} : « Pas grave. Imaginez-la dans votre création :
                        elle l’éclaire, ou elle l’alourdit ? »
                      </p>
                      <div className="mt-3 flex flex-wrap gap-2">
                        {(
                          [
                            ['some', 'Elle éclaire'],
                            ['no', 'Elle alourdit'],
                          ] as const
                        ).map(([opinion, label]) => (
                          <button
                            key={opinion}
                            type="button"
                            onClick={() => {
                              change({ opinion, unsure: true });
                              setDoubting(false);
                            }}
                            className={cn(pill, 'bg-card')}
                          >
                            {label}
                          </button>
                        ))}
                      </div>
                    </div>
                  )}
                </fieldset>

                <fieldset className="mt-5">
                  <legend className={legend}>
                    Son intensité
                    <span className={optional}>facultatif</span>
                  </legend>
                  <div className="mt-2 flex flex-wrap gap-2">
                    {INTENSITIES.map(([intensity, label]) => (
                      <button
                        key={intensity}
                        type="button"
                        aria-pressed={mine.intensity === intensity}
                        onClick={() =>
                          change({
                            intensity:
                              mine.intensity === intensity
                                ? undefined
                                : intensity,
                          })
                        }
                        className={cn(
                          pill,
                          mine.intensity === intensity && chosen,
                        )}
                      >
                        {label}
                      </button>
                    ))}
                  </div>
                </fieldset>

                <fieldset className="mt-5">
                  <legend className={legend}>
                    Vos mots
                    <span className={optional}>
                      facultatif, plusieurs possibles
                    </span>
                  </legend>
                  <div className="mt-2 flex flex-wrap gap-2">
                    {WORDS.map(([word, label]) => {
                      const said = mine.words.includes(word);
                      return (
                        <button
                          key={word}
                          type="button"
                          aria-pressed={said}
                          onClick={() =>
                            change({
                              words: said
                                ? mine.words.filter((other) => other !== word)
                                : [...mine.words, word],
                            })
                          }
                          className={cn(pill, said && chosen)}
                        >
                          {label}
                        </button>
                      );
                    })}
                  </div>
                </fieldset>

                <label className="mt-5 block max-w-xl">
                  <span className={legend}>
                    Ça me rappelle…
                    <span className={optional}>facultatif</span>
                  </span>
                  <input
                    value={mine.memo}
                    onChange={(event) => change({ memo: event.target.value })}
                    maxLength={MEMO_LENGTH}
                    placeholder="Le jardin de ma grand-mère, l’été…"
                    className={cn(field, 'min-h-12')}
                  />
                </label>

                {correcting && (
                  <label className="mt-5 block max-w-xl">
                    <span className={legend}>Dites-le avec vos mots</span>
                    <span className="block text-[14px] text-secondary">
                      {guide} le transmet tel quel à votre conseiller.
                    </span>
                    <textarea
                      value={mine.comment}
                      onChange={(event) =>
                        change({ comment: event.target.value })
                      }
                      maxLength={COMMENT_LENGTH}
                      rows={2}
                      className={cn(field, 'py-2.5')}
                    />
                  </label>
                )}

                <p className="mt-6 text-[15px] text-secondary">
                  Il n’y a pas de mauvaise réponse. Seul votre avis est
                  nécessaire.
                </p>
                <button
                  type="button"
                  disabled={!mine.opinion}
                  onClick={() => setHeard(true)}
                  className={cn(
                    primaryButton,
                    'mt-3 disabled:cursor-not-allowed',
                  )}
                >
                  Valider ma réaction
                </button>
              </>
            )}
          </>
        )}
        <div className="mt-5">
          <button onClick={onBack} className={linkButton}>
            Revenir au profil
          </button>
        </div>

        <section
          aria-label="Votre feuille de composition"
          className="mt-8 border-t border-line pt-4"
        >
          <h2 className={smallLabel}>Votre feuille de composition</h2>
          {kept.length === 0 ? (
            <p className="mt-1 text-[15px] text-secondary">
              Aucune fiole gardée pour l’instant.
            </p>
          ) : (
            <p className="mt-1 text-[16px] first-letter:uppercase">
              {kept.map((note) => note.label).join(' · ')}
            </p>
          )}
          <p className="mt-2 text-sm text-secondary">
            Vous choisissez ce que vous aimez. {guide} équilibre, puis un{' '}
            {expert} vérifie.
          </p>
        </section>
      </div>
    );
  }

  return (
    <div className="mt-auto pb-6 pt-10">
      <p className={smallLabel}>Votre kit est senti</p>
      <h1 className="f-display mt-1 text-[44px] leading-[1.08] md:text-[52px]">
        Votre feuille de composition.
      </h1>
      <p className="mt-2 text-[15px]">
        {noteHelp} Vous pouvez encore changer d’avis.
      </p>
      <p className="mt-1 text-[15px] text-secondary">
        {guide} a reformulé chaque avis : {notes.length - corrected.length} sur{' '}
        {notes.length} validés du premier coup.
      </p>

      <ul className="mt-5 border-t border-line-strong">
        {notes.map((note) => {
          const left = opinions[note.id] === 'no';
          return (
            <li
              key={note.id}
              className={cn(
                'flex min-h-14 items-center gap-4 border-b border-line px-2',
                left && 'opacity-60',
              )}
            >
              <span className="flex-1">
                <span className="font-semibold block text-[22px] leading-tight first-letter:uppercase">
                  {note.label}
                </span>
                <span className="block text-sm opacity-80">
                  {[VERDICT[opinions[note.id]], summary(reactions[note.id])]
                    .filter(Boolean)
                    .join(' · ')}
                </span>
              </span>
              <button
                onClick={() => onOpinion(note.id, left ? 'some' : 'no')}
                className={linkButton}
              >
                {left ? `Reprendre ${note.label}` : `Écarter ${note.label}`}
              </button>
            </li>
          );
        })}
      </ul>

      <div className="mt-6 flex flex-wrap items-center gap-5">
        <button
          onClick={onValidate}
          disabled={busy || kept.length === 0}
          className={primaryButton}
        >
          {busy ? 'Recherche de votre formule…' : 'Composer ma formule'}
          <ArrowRight className="size-4" />
        </button>
        <button onClick={onBack} className={linkButton}>
          Revenir au profil
        </button>
      </div>
      {kept.length === 0 && (
        <p className={errorText}>Gardez au moins une fiole.</p>
      )}
      {error && <p className={errorText}>{error}</p>}
    </div>
  );
}
