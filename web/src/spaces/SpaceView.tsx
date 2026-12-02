/* L'espace client (écran 13 de la V3) : la marque retrouve son projet en cours, ses briefs,
   ses formules et les matières qu'elle a découvertes. Le prototype n'a pas de comptes : « ses » projets
   sont ceux créés depuis son navigateur, et l'API ne lui envoie que ceux-là. */
import { useState } from 'react';
import { ArrowRight } from 'lucide-react';
import type { Brief } from '../api';
import { noteColor } from '../bottle/colors';
import { firstName, type Visitor } from '../journey/WelcomeStep';
import { of } from '../shared/french';
import { cn, errorText, linkButton } from '../shared/ui';
import { day, Said, Sentence, Stage, STAGES, STATUS } from './Briefs';
import { Page } from './Page';
import { useBriefs } from './useBriefs';

const heading = 'text-[22px] font-semibold';
/* Le bronze du laiton des scènes : l'accent du design system est trop sombre sur l'encre */
const brass = 'text-[13px] font-medium text-[#C9A66B]';

/* Ce que la marque fait ensuite, selon où en est son projet */
function next(brief: Brief, guide: string): string {
  if (brief.feedback)
    return 'Votre retour est donné : le devis reste à confirmer par votre conseiller.';
  return {
    notes_proposed: 'Sentir votre kit et donner votre avis sur chaque fiole.',
    notes_validated: 'Découvrir la formule la plus proche de vos notes.',
    formula_proposed: 'Choisir votre formule et demander l’échantillon.',
    formula_accepted: `Le rappel ${of(guide)}, l’échantillon en main.`,
  }[brief.status];
}

type Props = {
  visitor: Visitor;
  guide: string;
  /* Les briefs créés depuis ce navigateur */
  ids: number[];
  /* Le projet du parcours en cours, s'il y en a un, et le nom que la marque a donné à sa création */
  live?: { id: number; name: string };
  /* Ramène la marque dans le parcours, à l'étape où en est ce projet */
  onResume: (brief: Brief) => Promise<void>;
  onBack: () => void;
};

export function SpaceView({
  visitor,
  guide,
  ids,
  live,
  onResume,
  onBack,
}: Props) {
  const { briefs, failed, loading, retry } = useBriefs(ids);
  const [resuming, setResuming] = useState(false);
  /* Le projet n'a pas pu être rouvert */
  const [lost, setLost] = useState(false);

  /* Le projet du parcours en cours d'abord. Sans lui, après un rechargement par exemple, le plus récent */
  const resumed = briefs?.find((brief) => brief.id === live?.id);
  const current = resumed ?? briefs?.[0];
  const reached = current ? STAGES.indexOf(current.status) : -1;
  const formulas = briefs?.filter((brief) => brief.formulaName) ?? [];
  /* Le carnet de senteurs : chaque matière gardée dans un kit, une seule fois */
  const scents = [
    ...new Set(
      (briefs ?? []).flatMap((brief) =>
        brief.validatedNotes.map((note) => note.label),
      ),
    ),
  ];
  const first = firstName(visitor);

  return (
    <Page
      label={[visitor.name.trim(), visitor.brand.trim()]
        .filter(Boolean)
        .join(' · ')}
      title={`Bonjour${first && ` ${first}`}.`}
      back="Revenir à l’atelier"
      onBack={onBack}
      intro={
        <p className="mt-3 max-w-[62ch] text-sm text-secondary">
          Cet espace montre les projets créés depuis ce navigateur. Prototype :
          pas de comptes.
        </p>
      }
    >
      {loading && (
        <p role="status" className="mt-8 text-[17px] text-secondary">
          Chargement de vos projets…
        </p>
      )}
      {failed && (
        <p className={cn(errorText, 'mt-8')}>
          Vos projets n’ont pas pu être chargés.{' '}
          <button onClick={retry} className={linkButton}>
            Réessayer
          </button>
        </p>
      )}
      {briefs?.length === 0 && (
        <p className="mt-8 text-[17px]">
          Aucun projet pour l’instant. Commencez par une séance avec votre
          guide.
        </p>
      )}

      {current && (
        <section
          aria-label="Votre projet en cours"
          className="stage mt-8 rounded-2xl px-6 py-7 md:px-10 md:py-9"
        >
          <div className="grid gap-x-12 gap-y-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)] lg:items-end">
            <div className="min-w-0">
              <h2 className={brass}>Votre projet en cours</h2>
              <p className="f-display mt-1 text-[34px] leading-[1.1] md:text-[44px]">
                {(resumed && live?.name) ||
                  current.formulaName ||
                  'Projet sans formule pour l’instant'}
              </p>
              <p className="mt-2 text-sm opacity-70">
                Commencé le {day(current.createdAt)}
              </p>
            </div>
            <Said wishes={current.wishes} dark />
          </div>
          <ol
            aria-label="Avancement du projet"
            className="mt-8 grid grid-cols-4 gap-1.5"
          >
            {STAGES.map((stage, index) => (
              <li
                key={stage}
                aria-current={index === reached ? 'step' : undefined}
                className={cn(
                  'border-t-2 pt-2 text-[13px] leading-tight',
                  index <= reached
                    ? 'border-[#C9A66B]'
                    : 'border-white/15 opacity-50',
                  index === reached && 'font-semibold',
                )}
              >
                {STATUS[stage]}
              </li>
            ))}
          </ol>
          <div className="mt-7 flex flex-wrap items-end justify-between gap-x-10 gap-y-5">
            <p className="max-w-[52ch] text-[17px] leading-snug">
              <span className={cn(brass, 'block')}>Prochaine étape</span>
              {next(current, guide)}
            </p>
            <button
              onClick={() => {
                setResuming(true);
                setLost(false);
                /* Réussi, l'espace se ferme : il n'y a plus rien à mettre à jour ici */
                onResume(current).catch(() => {
                  setLost(true);
                  setResuming(false);
                });
              }}
              disabled={resuming}
              className="inline-flex h-12 shrink-0 items-center gap-2 rounded-full bg-on-ink px-6 text-[15px] font-medium text-ink hover:bg-white disabled:opacity-60"
            >
              Reprendre mon projet
              <ArrowRight aria-hidden className="size-4" />
            </button>
          </div>
          {lost && (
            <p role="alert" className="mt-4 text-[15px]">
              Votre projet n’a pas pu être rouvert. Réessayez dans un instant.
            </p>
          )}
        </section>
      )}

      {briefs && briefs.length > 0 && (
        <div className="mt-12 grid gap-x-14 gap-y-12 lg:grid-cols-[minmax(0,1.35fr)_minmax(0,1fr)]">
          <section aria-label="Mes briefs" className="min-w-0">
            <h2 className={heading}>Mes briefs</h2>
            <ul className="mt-3 border-t border-line-strong">
              {briefs.map((brief) => (
                <li
                  key={brief.id}
                  className="grid gap-x-6 gap-y-2 border-b border-line py-4 sm:grid-cols-[minmax(0,1fr)_auto]"
                >
                  <Sentence wishes={brief.wishes} />
                  <span className="flex flex-wrap items-center gap-x-4 gap-y-1 sm:flex-col sm:items-end">
                    <Stage status={brief.status} />
                    <span className="text-[13px] text-muted">
                      {day(brief.createdAt)}
                    </span>
                  </span>
                </li>
              ))}
            </ul>
          </section>

          <div className="min-w-0">
            <section aria-label="Mes formules">
              <h2 className={heading}>Mes formules</h2>
              {formulas.length === 0 ? (
                <p className="mt-1 text-[15px] text-secondary">
                  Aucune formule pour l’instant.
                </p>
              ) : (
                <ul className="mt-3 grid gap-2.5 sm:grid-cols-2">
                  {formulas.map((brief) => (
                    <li
                      key={brief.id}
                      className="rounded-xl border border-line bg-card px-4 py-3.5"
                    >
                      <span className="f-display block text-[24px] leading-tight">
                        {brief.formulaName}
                      </span>
                      <span className="mt-1 block text-[13px] text-secondary">
                        {brief.feedback ? 'Retour donné' : STATUS[brief.status]}
                      </span>
                    </li>
                  ))}
                </ul>
              )}
            </section>

            <section aria-label="Carnet de senteurs" className="mt-10">
              <h2 className={heading}>Carnet de senteurs</h2>
              <p className="text-[15px] text-secondary">
                {scents.length} matières gardées dans vos kits.
              </p>
              <ul className="mt-3 flex flex-wrap gap-2">
                {scents.map((scent) => (
                  <li
                    key={scent}
                    className="inline-flex h-9 items-center gap-2 rounded-full border border-line bg-card pl-3 pr-3.5 text-[15px]"
                  >
                    <span
                      aria-hidden
                      className="size-3 rounded-full"
                      style={{ background: noteColor(scent) }}
                    />
                    <span className="inline-block first-letter:uppercase">
                      {scent}
                    </span>
                  </li>
                ))}
              </ul>
            </section>
          </div>
        </div>
      )}
    </Page>
  );
}
