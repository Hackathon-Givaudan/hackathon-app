/* L'espace du conseiller Givaudan (écrans business de la V3) : le tableau de bord des briefs reçus,
   puis, pour un brief, ce que la marque a dit, son avis sur le kit, ses précisions, son retour et le potentiel estimé.
   Le potentiel est une hypothèse calculée par des règles écrites : le conseiller décide. */
import { useState } from 'react';
import { api } from '../api';
import type { Brief, Formula, Potential } from '../api';
import { FIELDS, labelOf } from '../journey/BriefStep';
import {
  cn,
  errorText,
  linkButton,
  primaryButton,
  smallLabel,
} from '../shared/ui';
import { day, STATUS } from './SpaceView';
import { useBriefs } from './useBriefs';

const VERDICT: Record<Potential['criteria'][number]['status'], string> = {
  favorable: 'Favorable',
  a_verifier: 'À vérifier',
  a_completer: 'À compléter',
};
const FEEDBACK: Record<string, string> = {
  plus_de_fraicheur: 'plus de fraîcheur',
  plus_de_tenue: 'plus de tenue',
  plus_doux: 'plus doux',
  parfait: 'parfait comme ça',
};
/* « algue et menthe aquatique » */
const listed = (labels: string[]) =>
  new Intl.ListFormat('fr', { type: 'conjunction' }).format(labels);

const NUMBERS: [string, string, string][] = [
  ['budgetPerKg', 'Budget visé au kilo', '€ / kg'],
  ['annualVolumeKg', 'Volume annuel', 'kg / an'],
  ['annualUnits', 'Volume annuel en unités', 'unités / an'],
];

export function AdvisorView({ onBack }: { onBack: () => void }) {
  const { briefs, failed: listFailed, loading, retry } = useBriefs();
  const [opened, setOpened] = useState<Brief>();
  const [potential, setPotential] = useState<Potential>();
  /* Le potentiel du brief ouvert n'a pas pu être calculé */
  const [failed, setFailed] = useState(false);
  /* La formule du brief ouvert, pour dire au conseiller ce qu'elle contient et que la marque a écarté */
  const [formula, setFormula] = useState<Formula>();

  function open(brief: Brief) {
    setOpened(brief);
    setPotential(undefined);
    setFailed(false);
    setFormula(undefined);
    /* La route de la formule renvoie celle qui est déjà enregistrée : elle n'en crée pas une autre */
    if (brief.formulaName)
      api
        .proposeFormula(brief.id)
        .then(setFormula)
        .catch(() => setFormula(undefined));
    api
      .potential(brief.id)
      .then(setPotential)
      .catch(() => setFailed(true));
    window.scrollTo(0, 0);
  }

  if (opened) {
    const details = opened.details ?? {};
    /* Les précisions données, avec les mots de l'écran du brief */
    const given = [
      ...NUMBERS.filter(([id]) => details[id] !== undefined).map(
        ([id, label, unit]) => [label, `${details[id]} ${unit}`],
      ),
      ...FIELDS.filter(({ id }) => details[id]?.toString()).map(
        ({ id, label }) => [
          label,
          [details[id]]
            .flat()
            .map((value) => labelOf(id, String(value)))
            .join(', '),
        ],
      ),
      ...(details.note ? [['Précision libre', String(details.note)]] : []),
    ];
    /* L'avis de la marque sur chaque fiole : il existe dès qu'elle a composé sa feuille */
    const kept = opened.validatedNotes;
    const rejected = opened.proposedNotes.filter(
      (note) => !kept.some((other) => other.id === note.id),
    );
    const opinions =
      opened.status === 'notes_proposed'
        ? []
        : [
            ['Aimées', kept.filter((note) => note.loved)],
            ['Gardées, un peu', kept.filter((note) => !note.loved)],
            ['Écartées', rejected],
          ].flatMap(([label, notes]) =>
            notes.length
              ? [
                  [
                    label as string,
                    (notes as typeof kept).map((note) => note.label).join(', '),
                  ],
                ]
              : [],
          );
    /* L'écran de la formule a dit à la marque que son parfumeur pourra retirer ces notes : le conseiller le lit ici */
    const toRemove = (formula?.notes ?? [])
      .map(({ note }) => note)
      .filter((note) => rejected.some((other) => other.id === note.id))
      .map((note) => note.label);
    return (
      <div className="mx-auto w-full max-w-4xl px-5 pb-10 pt-10 md:px-10">
        <p className={smallLabel}>
          Brief n° {opened.id} · {STATUS[opened.status]} ·{' '}
          {day(opened.createdAt)}
        </p>
        <h1 className="f-display mt-1 text-[40px] leading-[1.08] md:text-[48px]">
          Évaluation du potentiel
        </h1>
        <p className="mt-3 text-[17px]">{opened.wishes}</p>
        {opened.formulaName && (
          <p className="mt-1 text-[15px] text-secondary">
            Formule proposée : {opened.formulaName}
          </p>
        )}
        {opened.feedback && (
          <p className="mt-1 text-[15px]">
            <span className={smallLabel}>Retour après essai</span>{' '}
            {opened.feedback.map((item) => FEEDBACK[item] ?? item).join(', ')}
          </p>
        )}
        {toRemove.length > 0 && (
          <p
            role="note"
            aria-label="Notes à retirer de la formule"
            className="mt-4 max-w-[60ch] border-l-2 border-accent py-0.5 pl-4 text-[16px] leading-snug"
          >
            <span className={cn(smallLabel, 'block')}>
              À retirer de la formule
            </span>
            {opened.formulaName} contient{' '}
            {toRemove.length === 1
              ? 'une note que la marque a écartée'
              : 'des notes que la marque a écartées'}{' '}
            : {listed(toRemove)}. L’écran lui a dit que son{' '}
            {opened.universe === 'arome' ? 'aromaticien' : 'parfumeur'} pourra{' '}
            {toRemove.length === 1 ? 'la' : 'les'} retirer.
          </p>
        )}

        {opinions.length > 0 && (
          <section aria-label="Avis de la marque sur son kit" className="mt-6">
            <h2 className="text-[20px] font-semibold">
              Avis de la marque sur son kit
            </h2>
            <dl className="mt-2 grid max-w-xl grid-cols-[190px_1fr] gap-y-1 border-t border-line-strong pt-3 text-[16px]">
              {opinions.map(([label, notes]) => (
                <div key={label} className="contents">
                  <dt className="text-muted">{label}</dt>
                  <dd>{notes}</dd>
                </div>
              ))}
            </dl>
          </section>
        )}

        <section aria-label="Précisions du brief" className="mt-6">
          <h2 className="text-[20px] font-semibold">Précisions du brief</h2>
          {given.length === 0 ? (
            <p className="mt-1 text-[15px] text-secondary">
              La marque n’a rien précisé pour l’instant.
            </p>
          ) : (
            <dl className="mt-2 grid max-w-xl grid-cols-[190px_1fr] gap-y-1 border-t border-line-strong pt-3 text-[16px]">
              {given.map(([label, value]) => (
                <div key={label} className="contents">
                  <dt className="text-muted">{label}</dt>
                  <dd>{value}</dd>
                </div>
              ))}
            </dl>
          )}
        </section>

        <section aria-label="Critères" className="mt-8">
          <h2 className="text-[20px] font-semibold">Sept critères</h2>
          {failed && (
            <p className={errorText}>
              Le potentiel n’a pas pu être calculé.{' '}
              <button onClick={() => open(opened)} className={linkButton}>
                Réessayer
              </button>
            </p>
          )}
          {!potential && !failed && (
            <p className="mt-1 text-[15px] text-secondary">Calcul en cours…</p>
          )}
          {potential && (
            <>
              <ul className="mt-2 border-t border-line-strong">
                {potential.criteria.map((criterion) => (
                  <li
                    key={criterion.id}
                    className="grid gap-x-4 border-b border-line py-3 sm:grid-cols-[230px_120px_1fr]"
                  >
                    <span className="font-semibold">{criterion.label}</span>
                    <span
                      className={cn(
                        'text-sm',
                        criterion.status === 'favorable'
                          ? 'text-accent-text'
                          : 'text-secondary',
                      )}
                    >
                      {VERDICT[criterion.status]}
                    </span>
                    <span className="text-[15px]">{criterion.reason}</span>
                  </li>
                ))}
              </ul>
              <p className="mt-5 text-[20px] font-semibold">
                Suggestion : {potential.suggestionLabel}
              </p>
              <p className="text-[15px] text-secondary">
                {potential.favorable}{' '}
                {potential.favorable > 1
                  ? 'critères favorables'
                  : 'critère favorable'}{' '}
                sur {potential.criteria.length}. {potential.note}
              </p>
            </>
          )}
        </section>

        <button
          onClick={() => setOpened(undefined)}
          className={`${primaryButton} mt-8`}
        >
          Revenir au tableau de bord
        </button>
      </div>
    );
  }

  return (
    <div className="mx-auto w-full max-w-4xl px-5 pb-10 pt-10 md:px-10">
      <p className={smallLabel}>Karim B. · conseiller Givaudan</p>
      <h1 className="f-display mt-1 text-[44px] leading-[1.08] md:text-[52px]">
        Tableau de bord
      </h1>
      <p className="mt-2 max-w-[60ch] text-sm text-secondary">
        Prototype : pas de connexion, cet espace est ouvert à tous. Les briefs
        arrivent ici dès que la marque a vu son kit.
      </p>
      <p className="mt-1 max-w-[60ch] text-sm text-secondary">
        Cible : cet espace relié au CRM des commerciaux (Salesforce…), pour ne
        rien ressaisir. Ce lien n’est pas codé dans le prototype.
      </p>
      {loading && (
        <p role="status" className="mt-6 text-[17px] text-secondary">
          Chargement des briefs…
        </p>
      )}
      {listFailed && (
        <p className={errorText}>
          Les briefs n’ont pas pu être chargés.{' '}
          <button onClick={retry} className={linkButton}>
            Réessayer
          </button>
        </p>
      )}
      {briefs?.length === 0 && (
        <p className="mt-6 text-[17px]">Aucun brief reçu pour l’instant.</p>
      )}

      <ul
        aria-label="Briefs reçus"
        className="mt-6 border-t border-line-strong"
      >
        {(briefs ?? []).map((brief) => (
          <li
            key={brief.id}
            className="grid items-center gap-x-4 border-b border-line py-3 sm:grid-cols-[1fr_auto_auto]"
          >
            <span>
              <span className="block text-[16px]">{brief.wishes}</span>
              <span className="text-sm text-secondary">
                {brief.universe === 'arome' ? 'Arôme' : 'Parfum'}
                {brief.formulaName && ` · ${brief.formulaName}`}
                {brief.feedback && ' · retour donné'}
              </span>
            </span>
            <span className="text-sm text-secondary">
              {STATUS[brief.status]} · {day(brief.createdAt)}
            </span>
            <button
              onClick={() => open(brief)}
              aria-label={`Ouvrir le brief n° ${brief.id}`}
              className={linkButton}
            >
              Ouvrir
            </button>
          </li>
        ))}
      </ul>

      <button onClick={onBack} className={`${primaryButton} mt-8`}>
        Revenir à l’atelier
      </button>
    </div>
  );
}
