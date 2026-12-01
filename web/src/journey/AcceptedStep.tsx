/* Le suivi et le rappel (écrans 11 et 12 de la V3) : la création prend forme, la marque voit ses
   matières et son devis, reçoit son échantillon, puis demande ses derniers ajustements.
   Aucun échantillon ne part et aucune commande n'est passée : chaque passage simulé le dit. */
import { useEffect, useState } from 'react';
import { api } from '../api';
import type { Formula, Note, Universe } from '../api';
import { listed, of } from '../shared/french';
import { cn, linkButton, primaryButton, smallLabel } from '../shared/ui';

type Props = {
  universe: Universe;
  formula: Formula;
  /* Le nom donné par la marque, sinon celui de la référence */
  name: string;
  expert: string;
  guide: string;
  /* Le brief qui reçoit le retour après essai */
  briefId?: number;
  /* « Version A, plus fraîche », si la marque en a gardé une */
  version?: string;
  /* Les notes que la marque a gardées, et celles qu'elle a écartées de son kit */
  kept: Note[];
  rejected: string[];
  onRestart: () => void;
};

const STAGES = [
  'Composée',
  'Demande enregistrée',
  'Échantillon reçu',
  'Retour donné',
];
/* Les ajustements de la maquette. Le dernier exclut les autres. */
const ADJUSTMENTS = [
  'Plus de fraîcheur en tête',
  'Plus de tenue le soir',
  'Plus doux',
];
const PERFECT = 'Parfait comme ça';
/* Les mêmes ajustements, avec l'identifiant du contrat (openapi.yaml) */
const SENT: Record<string, string> = {
  'Plus de fraîcheur en tête': 'plus_de_fraicheur',
  'Plus de tenue le soir': 'plus_de_tenue',
  'Plus doux': 'plus_doux',
  [PERFECT]: 'parfait',
};
/* Givaudan n'a donné ni prix ni délai : on n'en invente pas, l'écran dit qui les confirmera */
const TO_CONFIRM = 'À confirmer par Karim';
const QUOTE = [
  ['Prix au kilo', TO_CONFIRM],
  ['Total estimé', TO_CONFIRM],
  ['Livraison', TO_CONFIRM],
];
const pill =
  'min-h-12 rounded-full border border-line-strong px-4 text-[16px] hover:bg-soft';

export function AcceptedStep({
  universe,
  formula,
  name,
  expert,
  guide,
  briefId,
  version,
  kept,
  rejected,
  onRestart,
}: Props) {
  const [received, setReceived] = useState(false);
  const [adjustments, setAdjustments] = useState<string[]>([]);
  const [accepted, setAccepted] = useState(false);
  const [asked, setAsked] = useState(false);
  const [ordered, setOrdered] = useState(false);
  /* Le retour n'a pas pu être transmis */
  const [lost, setLost] = useState(false);
  /* L'origine de chaque matière, quand sa fiche la donne */
  const [origins, setOrigins] = useState<Record<string, string>>({});
  const reached = adjustments.length ? 3 : received ? 2 : 1;
  /* La formule est une référence existante : elle peut ne pas contenir tout ce que la marque a gardé */
  const absent = kept
    .filter((note) => !formula.notes.some((part) => part.note.id === note.id))
    .map((note) => note.label);

  useEffect(() => {
    let current = true;
    void Promise.all(
      formula.notes.map(({ note }) =>
        api
          .material(note.id, universe)
          .catch(() => null)
          .then((sheet) => [note.id, sheet?.origin ?? ''] as const),
      ),
    ).then((found) => current && setOrigins(Object.fromEntries(found)));
    return () => {
      current = false;
    };
  }, [universe, formula]);

  function adjust(choice: string) {
    setOrdered(false);
    const others = adjustments.filter((kept) => kept !== PERFECT);
    const next =
      choice === PERFECT
        ? adjustments.includes(PERFECT)
          ? []
          : [PERFECT]
        : others.includes(choice)
          ? others.filter((kept) => kept !== choice)
          : [...others, choice];
    setAdjustments(next);
    /* Le retour part chez le conseiller à chaque changement : la route remplace le précédent */
    if (briefId && next.length) {
      setLost(false);
      api
        .giveFeedback(
          briefId,
          next.map((kept) => SENT[kept]),
        )
        .catch(() => setLost(true));
    }
  }
  const changes = adjustments.filter((kept) => kept !== PERFECT);

  return (
    <div className="mt-auto pb-6 pt-10">
      <p className={smallLabel}>
        <span>{name}</span>
        {version && <span> · {version}</span>}
      </p>
      <h1 className="f-display mt-1 text-[48px] leading-[1.05] md:text-[60px]">
        {received
          ? 'Vous l’avez reçu. Comment vit-elle chez vous ?'
          : `${name} prend forme.`}
      </h1>

      <ol
        aria-label="Suivi"
        className="mt-6 grid grid-cols-2 gap-2 sm:grid-cols-4"
      >
        {STAGES.map((stage, index) => (
          <li
            key={stage}
            aria-current={index === reached ? 'step' : undefined}
            className={cn(
              'border-t-2 pt-2 text-sm',
              index <= reached ? 'border-ink' : 'border-line opacity-55',
            )}
          >
            <span className="mr-2 text-[12px] text-muted">{index + 1}</span>
            {stage}
          </li>
        ))}
      </ol>

      {!received ? (
        <>
          <ul className="mt-6 border-t border-line-strong text-[16px]">
            <li className="border-b border-line py-3">
              Votre projet et vos notes sont transmis : vous n’aurez rien à
              répéter.
            </li>
            <li className="border-b border-line py-3">
              Un échantillon {of(name)} vous est préparé. Karim vous confirme le
              délai.
            </li>
            <li className="border-b border-line py-3">
              Votre {expert} ajuste la formule avec vous après l’essai.
            </li>
          </ul>

          <h2 className="mt-8 text-[20px] font-semibold">
            Vos matières premières
          </h2>
          <ul className="mt-2 border-t border-line-strong">
            {formula.notes.map(({ note }) => (
              <li
                key={note.id}
                className="grid gap-x-4 border-b border-line py-2 sm:grid-cols-[200px_1fr]"
              >
                <span className="font-semibold first-letter:uppercase">
                  {note.label}
                </span>
                <span className="text-secondary">
                  {rejected.includes(note.id)
                    ? `Écartée de votre kit : votre ${expert} la retirera.`
                    : origins[note.id] || 'Origine non documentée'}
                </span>
              </li>
            ))}
          </ul>
          {absent.length > 0 && (
            <p className="mt-3 max-w-[60ch] text-[15px] text-secondary">
              {absent.length === 1
                ? 'Une note que vous avez gardée n’est pas'
                : 'Des notes que vous avez gardées ne sont pas'}{' '}
              dans cette formule : {listed(absent)}. {formula.name} est la
              référence la plus proche de vos choix, pas une composition sur
              mesure.
            </p>
          )}

          <button
            onClick={() => setReceived(true)}
            className={`${primaryButton} mt-6`}
          >
            Simuler la réception de l’échantillon
          </button>
        </>
      ) : (
        <>
          <h2 className="mt-6 text-[20px] font-semibold">
            Derniers ajustements
          </h2>
          <p className="text-[15px] text-secondary">
            Dites à {guide} ce qu’il faut retoucher. Plusieurs réponses
            possibles.
          </p>
          <div className="mt-3 flex flex-wrap gap-2">
            {[...ADJUSTMENTS, PERFECT].map((choice) => (
              <button
                key={choice}
                onClick={() => adjust(choice)}
                aria-pressed={adjustments.includes(choice)}
                className={cn(
                  pill,
                  adjustments.includes(choice) &&
                    'bg-selected ring-2 ring-accent',
                )}
              >
                {choice}
              </button>
            ))}
          </div>
          {adjustments.length > 0 && (
            <>
              <p className="mt-5 text-[17px]">
                Votre retour est noté.{' '}
                {changes.length
                  ? `Nouvelle version : ${changes.join(', ').toLowerCase()}.`
                  : 'On garde cette version, sans retouche.'}
              </p>
              {lost && (
                <p className="mt-2 text-sm text-danger">
                  Votre retour n’a pas pu être transmis, réessayez.
                </p>
              )}
              <p className={cn(smallLabel, 'mt-4')}>Ce que reçoit Karim</p>
              <p className="text-[15px]">
                {name} ·{' '}
                {changes.length
                  ? changes.join(', ').toLowerCase()
                  : 'validée telle quelle'}
              </p>
              {/* Le devis vient après l'essai : on ne chiffre pas une formule que la marque n'a pas sentie */}
              <h2 className="mt-8 text-[20px] font-semibold">Votre devis</h2>
              <p className="text-sm text-secondary">
                Préparé par Karim · montants à confirmer
              </p>
              <dl className="mt-2 grid max-w-md grid-cols-[150px_1fr] gap-y-2 border-t border-line-strong pt-3 text-[16px]">
                {QUOTE.map(([label, value]) => (
                  <div key={label} className="contents">
                    <dt className="text-muted">{label}</dt>
                    <dd>{value}</dd>
                  </div>
                ))}
              </dl>
              <div className="mt-4 flex flex-wrap gap-2">
                <button
                  onClick={() => setAccepted(!accepted)}
                  aria-pressed={accepted}
                  className={cn(pill, accepted && 'bg-selected')}
                >
                  {accepted
                    ? 'Démo : devis accepté'
                    : 'Démo : accepter le devis'}
                </button>
                <button
                  onClick={() => setAsked(!asked)}
                  aria-pressed={asked}
                  className={cn(pill, asked && 'bg-selected')}
                >
                  {asked
                    ? 'Démo : question notée'
                    : 'Démo : poser une question à Karim'}
                </button>
              </div>
              <p className="mt-3 max-w-[56ch] text-sm text-secondary">
                Prix ferme après le contrôle réglementaire. Votre formule reste
                gardée pour les recommandes.
              </p>
              <button
                onClick={() => setOrdered(!ordered)}
                aria-pressed={ordered}
                className={cn(primaryButton, 'mt-6')}
              >
                {ordered
                  ? 'Démo : commande notée'
                  : 'Démo : commander cette version'}
              </button>
            </>
          )}
        </>
      )}

      <p className="mt-5 max-w-[60ch] text-[13px] text-muted">
        Prototype : aucun échantillon n’est envoyé, et aucun devis ni commande
        n’est réellement transmis. Votre retour, lui, arrive bien au conseiller.
      </p>
      <button onClick={onRestart} className={`${linkButton} mt-3`}>
        Démarrer un autre projet
      </button>
    </div>
  );
}
