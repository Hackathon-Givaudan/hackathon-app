/* L'espace du conseiller Givaudan (écrans business de la V3) : le tableau de bord des briefs reçus,
   puis, pour un brief, ce que la marque a dit, son avis sur le kit, ses précisions, son retour et le potentiel estimé.
   Le potentiel est une hypothèse calculée par des règles écrites : le conseiller décide. */
import { useState } from 'react';
import { ArrowRight } from 'lucide-react';
import { api } from '../api';
import type { Brief, Formula, Potential } from '../api';
import { FIELDS, labelOf } from '../journey/BriefStep';
import { summary } from '../shared/reformulation';
import { cn, errorText, linkButton, smallLabel } from '../shared/ui';
import { day, Said, Stage, Summary } from './Briefs';
import { Page } from './Page';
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

const heading = 'text-[20px] font-semibold';
/* Les mêmes colonnes pour toutes les listes d'un brief : les rubriques s'alignent d'une section à l'autre */
const columns = 'grid-cols-[minmax(0,2fr)_minmax(0,3fr)]';
const facts = `mt-2 grid ${columns} gap-x-5 gap-y-1.5 border-t border-line-strong pt-3 text-[16px]`;
/* Le bronze du laiton des scènes : l'accent du design system est trop sombre sur l'encre */
const brass = 'text-[13px] font-medium text-[#C9A66B]';
/* Favorable se lit d'abord ; ce qui reste à vérifier ou à compléter s'efface d'un cran */
const VERDICT_TONE: Record<Potential['criteria'][number]['status'], string> = {
  favorable: 'bg-selected text-accent-text',
  a_verifier: 'border border-line-strong text-secondary',
  a_completer: 'border border-dashed border-line-input text-muted',
};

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
            ['Neutres, gardées', kept.filter((note) => !note.loved)],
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
    /* Ce qu'elle a dit de chaque fiole en plus de son avis, gardée ou écartée */
    const said = opened.proposedNotes.flatMap((note) => {
      const reaction = summary(opened.reactions?.[note.id]);
      return reaction ? [[note.label, reaction]] : [];
    });
    /* L'écran de la formule a dit à la marque que son parfumeur pourra retirer ces notes : le conseiller le lit ici */
    const toRemove = (formula?.notes ?? [])
      .map(({ note }) => note)
      .filter((note) => rejected.some((other) => other.id === note.id))
      .map((note) => note.label);
    return (
      <Page
        label={`Brief n° ${opened.id} · ${day(opened.createdAt)}`}
        title="Évaluation du potentiel"
        back="Revenir au tableau de bord"
        onBack={() => setOpened(undefined)}
        aside={<Stage status={opened.status} />}
      >
        {/* Sur un grand écran, le potentiel se lit en face du brief, sans défiler */}
        <div className="mt-8 grid gap-x-14 gap-y-10 lg:grid-cols-[minmax(0,1fr)_minmax(0,440px)]">
          <div className="min-w-0">
            <section aria-label="Ce que la marque a dit">
              <h2 className={heading}>Ce que la marque a dit</h2>
              <div className="mt-2 border-t border-line-strong pt-3">
                <Said wishes={opened.wishes} columns={columns} />
              </div>
              {(opened.formulaName || opened.feedback) && (
                <dl className={cn('mt-1.5 grid gap-x-5 gap-y-1.5', columns)}>
                  {opened.formulaName && (
                    <div className="contents">
                      <dt className="text-muted">Formule proposée</dt>
                      <dd className="font-semibold">{opened.formulaName}</dd>
                    </div>
                  )}
                  {opened.feedback && (
                    <div className="contents">
                      <dt className="text-muted">Retour après essai</dt>
                      <dd>
                        {opened.feedback
                          .map((item) => FEEDBACK[item] ?? item)
                          .join(', ')}
                      </dd>
                    </div>
                  )}
                </dl>
              )}
            </section>
            {toRemove.length > 0 && (
              <p
                role="note"
                aria-label="Notes à retirer de la formule"
                className="mt-6 rounded-r-xl border-l-2 border-accent bg-selected/50 px-4 py-3 text-[16px] leading-snug"
              >
                <span className={cn(smallLabel, 'block')}>
                  À retirer de la formule
                </span>
                {opened.formulaName} contient{' '}
                {toRemove.length === 1
                  ? 'une note que la marque a écartée'
                  : 'des notes que la marque a écartées'}{' '}
                : {listed(toRemove)}. L’écran lui a dit que son{' '}
                {opened.universe === 'arome' ? 'aromaticien' : 'parfumeur'}{' '}
                pourra {toRemove.length === 1 ? 'la' : 'les'} retirer.
              </p>
            )}

            {opinions.length > 0 && (
              <section
                aria-label="Avis de la marque sur son kit"
                className="mt-8"
              >
                <h2 className={heading}>Avis de la marque sur son kit</h2>
                <dl className={facts}>
                  {opinions.map(([label, notes]) => (
                    <div key={label} className="contents">
                      <dt className="text-muted">{label}</dt>
                      <dd>{notes}</dd>
                    </div>
                  ))}
                </dl>
                {said.length > 0 && (
                  <>
                    <h3 className="mt-5 text-[16px] font-semibold">
                      Ce qu’elle a dit de chaque fiole
                    </h3>
                    <dl className={facts}>
                      {said.map(([label, reaction]) => (
                        <div key={label} className="contents">
                          <dt className="text-muted first-letter:uppercase">
                            {label}
                          </dt>
                          <dd>{reaction}</dd>
                        </div>
                      ))}
                    </dl>
                  </>
                )}
              </section>
            )}

            <section aria-label="Précisions du brief" className="mt-8">
              <h2 className={heading}>Précisions du brief</h2>
              {given.length === 0 ? (
                <p className="mt-1 text-[15px] text-secondary">
                  La marque n’a rien précisé pour l’instant.
                </p>
              ) : (
                <dl className={facts}>
                  {given.map(([label, value]) => (
                    <div key={label} className="contents">
                      <dt className="text-muted">{label}</dt>
                      <dd>{value}</dd>
                    </div>
                  ))}
                </dl>
              )}
            </section>
          </div>

          <section
            aria-label="Critères"
            className="min-w-0 lg:sticky lg:top-6 lg:self-start"
          >
            {potential && (
              <div className="stage mb-7 rounded-2xl px-6 py-6">
                <p>
                  <span className={cn(brass, 'block')}>Suggestion :</span>{' '}
                  <span className="f-display mt-1 block text-[32px] leading-[1.1]">
                    {potential.suggestionLabel}
                  </span>
                </p>
                <div aria-hidden className="mt-5 flex gap-1">
                  {potential.criteria.map((criterion) => (
                    <span
                      key={criterion.id}
                      className={cn(
                        'h-1.5 flex-1 rounded-full',
                        criterion.status === 'favorable'
                          ? 'bg-[#C9A66B]'
                          : 'bg-white/15',
                      )}
                    />
                  ))}
                </div>
                <p className="mt-3 text-[15px] leading-snug opacity-85">
                  {potential.favorable}{' '}
                  {potential.favorable > 1
                    ? 'critères favorables'
                    : 'critère favorable'}{' '}
                  sur {potential.criteria.length}. {potential.note}
                </p>
              </div>
            )}
            <h2 className={heading}>Sept critères</h2>
            {failed && (
              <p className={errorText}>
                Le potentiel n’a pas pu être calculé.{' '}
                <button onClick={() => open(opened)} className={linkButton}>
                  Réessayer
                </button>
              </p>
            )}
            {!potential && !failed && (
              <p className="mt-1 text-[15px] text-secondary">
                Calcul en cours…
              </p>
            )}
            {potential && (
              <ul className="mt-2 border-t border-line-strong">
                {potential.criteria.map((criterion) => (
                  <li key={criterion.id} className="border-b border-line py-3">
                    <span className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1">
                      <span className="font-semibold">{criterion.label}</span>
                      <span
                        className={cn(
                          'inline-flex h-6 items-center rounded-full px-2.5 text-[13px] font-medium',
                          VERDICT_TONE[criterion.status],
                        )}
                      >
                        {VERDICT[criterion.status]}
                      </span>
                    </span>
                    <span className="mt-1 block text-[15px] text-secondary">
                      {criterion.reason}
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </section>
        </div>
      </Page>
    );
  }

  const tally: [string, number][] = [
    ['Briefs reçus', briefs?.length ?? 0],
    [
      'Échantillons demandés',
      (briefs ?? []).filter((brief) => brief.status === 'formula_accepted')
        .length,
    ],
    [
      'Retours après essai',
      (briefs ?? []).filter((brief) => brief.feedback).length,
    ],
  ];
  return (
    <Page
      label="Karim B. · conseiller Givaudan"
      title="Tableau de bord"
      back="Revenir à l’atelier"
      onBack={onBack}
      intro={
        <>
          <p className="mt-3 max-w-[62ch] text-sm text-secondary">
            Prototype : pas de connexion, cet espace est ouvert à tous. Les
            briefs arrivent ici dès que la marque a vu son kit.
          </p>
          <p className="mt-1 max-w-[62ch] text-sm text-secondary">
            Cible : cet espace relié au CRM des commerciaux (Salesforce…), pour
            ne rien ressaisir. Ce lien n’est pas codé dans le prototype.
          </p>
        </>
      }
    >
      {loading && (
        <p role="status" className="mt-8 text-[17px] text-secondary">
          Chargement des briefs…
        </p>
      )}
      {listFailed && (
        <p className={cn(errorText, 'mt-8')}>
          Les briefs n’ont pas pu être chargés.{' '}
          <button onClick={retry} className={linkButton}>
            Réessayer
          </button>
        </p>
      )}
      {briefs?.length === 0 && (
        <p className="mt-8 text-[17px]">Aucun brief reçu pour l’instant.</p>
      )}

      {briefs && briefs.length > 0 && (
        <dl className="mt-8 grid grid-cols-3 gap-2.5 sm:gap-4">
          {tally.map(([label, count]) => (
            <div
              key={label}
              className="flex flex-col-reverse justify-end rounded-xl border border-line bg-card px-4 py-4 sm:px-5"
            >
              <dt className="mt-1.5 text-[13px] leading-tight text-secondary">
                {label}
              </dt>
              <dd className="f-display tnum text-[40px] leading-none">
                {count}
              </dd>
            </div>
          ))}
        </dl>
      )}

      <ul
        aria-label="Briefs reçus"
        className={cn(
          'mt-8',
          briefs && briefs.length > 0 && 'border-t border-line-strong',
        )}
      >
        {(briefs ?? []).map((brief) => (
          <li
            key={brief.id}
            className="grid items-center gap-x-8 gap-y-2 border-b border-line py-4 sm:grid-cols-[minmax(0,1fr)_auto_auto]"
          >
            <span className="min-w-0">
              <Summary wishes={brief.wishes} />
              <span className="mt-0.5 block text-[13px] text-muted">
                {brief.universe === 'arome' ? 'Arôme' : 'Parfum'}
                {brief.formulaName && ` · ${brief.formulaName}`}
                {brief.feedback && ' · retour donné'}
              </span>
            </span>
            <span className="flex flex-wrap items-center gap-x-4 gap-y-1 sm:flex-col sm:items-end">
              <Stage status={brief.status} />
              <span className="text-[13px] text-muted">
                {day(brief.createdAt)}
              </span>
            </span>
            <button
              onClick={() => open(brief)}
              aria-label={`Ouvrir le brief n° ${brief.id}`}
              className="inline-flex h-10 items-center gap-1.5 justify-self-start rounded-full border border-line-input bg-card px-4 text-sm font-medium hover:bg-soft"
            >
              Ouvrir
              <ArrowRight aria-hidden className="size-4" />
            </button>
          </li>
        ))}
      </ul>
    </Page>
  );
}
