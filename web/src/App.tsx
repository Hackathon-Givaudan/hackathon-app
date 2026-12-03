/* Le parcours d'une marque en quatre gestes :
   décrire ses envies, valider les notes, recevoir une formule, l'accepter. */
import {
  lazy,
  Suspense,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
} from 'react';
import gsap from 'gsap';
import { api } from './api';
import { BottleBoundary } from './bottle/BottleBoundary';
import type { Brief, Formula, KitReaction, Universe } from './api';
import { noteColor } from './bottle/colors';
import { AcceptedStep } from './journey/AcceptedStep';
import {
  BriefStep,
  labelOf,
  toApiDetails,
  type BriefDetails,
} from './journey/BriefStep';
import { AboutView } from './spaces/AboutView';
import { AdvisorView } from './spaces/AdvisorView';
import { mine, remember, rememberWelcome, welcomed } from './spaces/mine';
import { SpaceView } from './spaces/SpaceView';
import { parts } from './spaces/wishes';
import { SessionStep, type SavedSession } from './journey/SessionStep';
import { FormulaStep } from './journey/FormulaStep';
import { DeliveryStep } from './journey/DeliveryStep';
import { HelpDialog } from './journey/HelpDialog';
import { Notebook } from './journey/Notebook';
import {
  ACCOUNT,
  firstName,
  WelcomeStep,
  type Guide,
  type Visitor,
} from './journey/WelcomeStep';
import { ProfileStep } from './journey/ProfileStep';
import { TrayStep, type Opinion } from './journey/TrayStep';
import { UniverseStep } from './journey/UniverseStep';
import type { Layer } from './bottle/Bottle3D';
import type { Vial } from './bottle/Tray3D';
import { VOCABULARY } from './shared/vocabulary';
import { DemoBanner } from './shared/DemoBanner';
import { HeaderMenu } from './shared/HeaderMenu';
import { SOLID } from './shared/product';
import { cn } from './shared/ui';

const Bottle3D = lazy(() => import('./bottle/Bottle3D'));
const Compact3D = lazy(() => import('./bottle/Compact3D'));
const Tray3D = lazy(() => import('./bottle/Tray3D'));

type Step =
  | 'universe'
  | 'welcome'
  | 'describe'
  | 'brief'
  | 'profile'
  | 'delivery'
  | 'notes'
  | 'formula'
  | 'accepted';
const STEPS: [Step, string][] = [
  ['universe', 'Univers'],
  ['welcome', 'Bienvenue'],
  ['describe', 'Séance'],
  ['brief', 'Brief'],
  ['profile', 'Profil'],
  ['notes', 'Kit'],
  ['formula', 'Formule'],
  ['accepted', 'Suivi'],
];

export default function App() {
  const [step, setStep] = useState<Step>('universe');
  /* L'atelier, ou l'un des deux espaces : celui de la marque, celui du conseiller */
  const [view, setView] = useState<'journey' | 'space' | 'advisor' | 'about'>(
    'journey',
  );
  const [universe, setUniverse] = useState<Universe>('parfum');
  const [brief, setBrief] = useState<Brief | null>(null);
  /* Ce qu'Aurore a entendu pendant la séance, avant le profil */
  const [heardWishes, setHeardWishes] = useState('');
  /* L'avis de la marque sur chaque fiole de son kit */
  const [opinions, setOpinions] = useState<Record<string, Opinion>>({});
  /* Ce qu'elle a dit de chaque fiole en plus de son avis : l'intensité, des mots, un souvenir */
  const [reactions, setReactions] = useState<Record<string, KitReaction>>({});
  const keptIds = Object.keys(opinions).filter((id) => opinions[id] !== 'no');
  /* Les fioles dont la marque a corrigé la reformulation du guide */
  const [corrected, setCorrected] = useState<string[]>([]);
  /* La note que la marque lit avant de demander son kit : sa fiole se soulève */
  const [shownNote, setShownNote] = useState<string>();
  const [formula, setFormula] = useState<Formula | null>(null);
  /* Le nom que la marque donne à sa création */
  const [creationName, setCreationName] = useState('');
  /* La version de la formule que la marque garde */
  const [version, setVersion] = useState('A');
  const [help, setHelp] = useState(false);
  /* Le guide, le nom et la marque de la bienvenue : ceux que ce navigateur a gardés, sinon Aurore et le
     compte de démonstration */
  const [guide, setGuide] = useState<Guide>(
    () => welcomed()?.guide ?? 'Aurore',
  );
  const [visitor, setVisitor] = useState<Visitor>(() => {
    const { name, brand } = welcomed() ?? ACCOUNT;
    return { name, brand };
  });
  /* Le produit choisi à la bienvenue, et ce que la marque complète dans son brief */
  const [product, setProduct] = useState('');
  const [details, setDetails] = useState<BriefDetails>({});
  /* La séance, gardée pour que « Reprendre la séance » la retrouve telle quelle */
  const [session, setSession] = useState<SavedSession>();
  /* Les réponses du profil, gardées si la marque revient en arrière */
  const [profileAnswers, setProfileAnswers] = useState<string[]>([]);
  /* Les briefs créés depuis ce navigateur : faute de comptes, ce sont ceux que « Mon espace » montre */
  const [mineIds, setMineIds] = useState(mine);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const panel = useRef<HTMLElement>(null);
  const stage = useRef<HTMLElement>(null);
  const [slot, setSlot] = useState<HTMLElement | null>(null);
  /* Un parfum solide : le produit que le guide retient. Si la marque le retire, le boîtier disparaît.
     Un projet repris depuis l'espace n'a plus sa séance : son brief dit le produit. */
  const solid =
    universe === 'parfum' &&
    (session
      ? session.heard.some(
          (idea) => idea.kind === 'usage' && idea.label === SOLID,
        )
      : Boolean(
          parts(brief?.wishes ?? '')
            ?.find(({ label }) => label === 'Produit')
            ?.value.split(', ')
            .includes(SOLID),
        ));
  const { expert, lid, noteHelp, tiers, profile } = VOCABULARY[universe];
  /* Tant que la marque n'a pas dit ce qu'elle crée, on ne montre ni flacon ni pot */
  /* La scène sombre accompagne la marque dès la séance, avec un objet par étape : le carnet du guide,
     la roue du profil, le kit, puis le flacon. Les trois premiers sont dessinés par leur écran, qui les
     pose dans l'emplacement de la scène ; le kit et le flacon sont en 3D. */
  const paged = step === 'describe' || step === 'brief' || step === 'profile';
  const staged =
    paged ||
    step === 'delivery' ||
    step === 'notes' ||
    step === 'formula' ||
    step === 'accepted';
  const onTray = (step === 'notes' || step === 'delivery') && brief;

  /* Lance un geste : état d'attente, puis résultat ou message d'erreur */
  async function run(gesture: () => Promise<void>) {
    setBusy(true);
    setError('');
    try {
      await gesture();
      window.scrollTo(0, 0);
    } catch (problem) {
      setError(
        problem instanceof Error
          ? problem.message
          : 'Une erreur est survenue, réessayez.',
      );
    } finally {
      setBusy(false);
    }
  }

  const sendWishes = (wishes: string) =>
    run(async () => {
      /* Revenir en arrière puis repartir sans rien changer ne crée pas un deuxième brief */
      const same = brief?.wishes === wishes.trim() ? brief : null;
      const created = same ?? (await api.createBrief(universe, wishes));
      if (!mineIds.includes(created.id)) {
        const known = [...mineIds, created.id];
        setMineIds(known);
        remember(known);
      }
      /* Les précisions données à l'écran du brief partent avec lui : le conseiller les lit */
      const sent = toApiDetails(details);
      setBrief(
        Object.keys(sent).length
          ? await api.completeBrief(created.id, sent)
          : created,
      );
      if (!same) {
        setOpinions({});
        setReactions({});
        setCorrected([]);
        setShownNote(undefined);
      }
      setStep('delivery');
    });

  const validateNotes = () =>
    run(async () => {
      const updated = await api.validateNotes(
        brief!.id,
        keptIds,
        keptIds.filter((id) => opinions[id] === 'love'),
        reactions,
      );
      setBrief(updated);
      setFormula(await api.proposeFormula(updated.id));
      setStep('formula');
    });

  const acceptFormula = () =>
    run(async () => {
      setBrief(await api.acceptFormula(brief!.id));
      setStep('accepted');
    });

  /* Reprendre un projet depuis l'espace. Celui du parcours en cours est encore à l'écran. Un autre, ou le
     même après un rechargement, se rouvre d'après ce que le serveur en sait : son étape, ses notes, sa
     formule. Ce que seul l'écran savait (la séance, le nom donné à la création, la version gardée) ne
     revient pas. */
  async function resume(saved: Brief) {
    if (saved.id !== brief?.id) {
      const judged = saved.status !== 'notes_proposed';
      /* Rappeler la route de la formule renvoie celle qui est enregistrée */
      const found = judged ? await api.proposeFormula(saved.id) : null;
      setUniverse(saved.universe);
      setBrief(saved);
      setFormula(found);
      /* L'avis donné sur chaque fiole se relit dans les notes validées */
      setOpinions(
        judged
          ? Object.fromEntries(
              saved.proposedNotes.map(({ id }): [string, Opinion] => {
                const kept = saved.validatedNotes.find(
                  (note) => note.id === id,
                );
                return [id, kept ? (kept.loved ? 'love' : 'some') : 'no'];
              }),
            )
          : {},
      );
      setReactions(saved.reactions ?? {});
      setCorrected([]);
      setShownNote(undefined);
      setCreationName('');
      /* La version gardée n'est pas enregistrée : le suivi n'en affiche aucune plutôt qu'une au hasard */
      setVersion(saved.status === 'formula_accepted' ? '' : 'A');
      /* Le profil s'ajoute à la fin du brief : sans lui, il reste ce que le guide a entendu */
      setHeardWishes(saved.wishes.replace(/ ?Profil : [^.]+\.$/, ''));
      setProduct('');
      setDetails(
        Object.fromEntries(
          Object.entries(saved.details ?? {}).map(
            ([field, value]): [string, string | string[]] => [
              field,
              typeof value === 'number' ? String(value) : value,
            ],
          ),
        ),
      );
      setSession(undefined);
      setProfileAnswers([]);
      setError('');
      setStep(
        saved.status === 'notes_proposed'
          ? 'delivery'
          : saved.status === 'formula_accepted'
            ? 'accepted'
            : 'formula',
      );
    }
    setView('journey');
  }

  function restart() {
    setBrief(null);
    setFormula(null);
    setOpinions({});
    setReactions({});
    setCorrected([]);
    setShownNote(undefined);
    setHeardWishes('');
    setCreationName('');
    setVersion('A');
    setProduct('');
    setDetails({});
    setSession(undefined);
    setProfileAnswers([]);
    setError('');
    setStep('universe');
  }

  /* Le flacon montre ce que la marque a construit jusqu'ici */
  const kept =
    brief?.proposedNotes.filter((note) => keptIds.includes(note.id)) ?? [];
  const layers: Layer[] =
    step === 'universe' ||
    step === 'welcome' ||
    step === 'describe' ||
    step === 'brief' ||
    step === 'profile'
      ? []
      : step === 'notes'
        ? kept.slice(0, 5).map((note) => ({
            n: note.label,
            p: Math.round(100 / Math.min(kept.length, 5)),
            c: noteColor(note.label),
          }))
        : [...(formula?.notes ?? [])]
            .sort((a, b) => b.share - a.share)
            .slice(0, 5)
            .map(({ note, share }) => ({
              n: note.label,
              p: share,
              c: noteColor(note.label),
            }));
  /* Le kit en 3D : la fiole lue avant la demande, puis celle en cours à l'atelier, se soulève. Les écartées s'estompent */
  const shownId = shownNote ?? brief?.proposedNotes[0]?.id;
  const lifted = brief?.proposedNotes.find((note) =>
    step === 'delivery' ? note.id === shownId : !opinions[note.id],
  );
  const vials: Vial[] = (brief?.proposedNotes ?? []).map((note) => ({
    label: note.label,
    color: noteColor(note.label),
    state:
      note === lifted
        ? 'current'
        : !opinions[note.id]
          ? 'waiting'
          : opinions[note.id] === 'no'
            ? 'left'
            : 'kept',
  }));
  /* Avant la demande du kit, toucher une fiole ouvre sa note dans la liste */
  const pickVial =
    step === 'delivery' && brief
      ? (index: number) => setShownNote(brief.proposedNotes[index].id)
      : undefined;
  const waiting =
    step === 'universe' ||
    step === 'welcome' ||
    step === 'describe' ||
    step === 'brief' ||
    step === 'profile';
  const bottleTitle = waiting
    ? 'Brief'
    : step === 'notes'
      ? 'Notes'
      : 'Formule';
  const bottleCaption = waiting
    ? 'à écrire'
    : step === 'notes'
      ? `${kept.length} retenues`
      : creationName.trim() || (formula?.name ?? '');

  useEffect(() => {
    document.title = 'Givaudan · L’atelier, concept étudiant';
  }, []);

  /* Chaque écran s'ouvre en haut : sans cela, un écran long garde le défilement du précédent */
  useLayoutEffect(() => {
    window.scrollTo(0, 0);
  }, [step, view]);

  /* Entrée douce du titre à chaque écran */
  useLayoutEffect(() => {
    const title = panel.current?.querySelector('h1');
    if (!title || matchMedia('(prefers-reduced-motion: reduce)').matches)
      return;
    const tween = gsap.fromTo(
      title,
      { y: 24, clipPath: 'inset(0 0 100% 0)' },
      {
        y: 0,
        clipPath: 'inset(0 0 -20% 0)',
        duration: 0.9,
        ease: 'expo.out',
        /* Le masque ne sert qu'à l'entrée : laissé en place, il coupe la deuxième ligne d'un titre long */
        clearProps: 'clipPath,transform',
      },
    );
    return () => {
      tween.progress(1).kill();
    };
  }, [step]);

  /* La scène est aussi haute que la fenêtre, mais l'en-tête la pousse vers le bas tant que la page n'a
     pas défilé. Ce qui dépasse sous la fenêtre est mesuré, et le contenu de la scène remonte d'autant :
     il reste centré dans ce qu'on en voit. */
  useEffect(() => {
    const aside = stage.current;
    if (!aside) return;
    const wide = matchMedia('(min-width: 1024px)');
    let asked = 0;
    const measure = () => {
      asked = 0;
      const cut = wide.matches
        ? Math.max(0, aside.getBoundingClientRect().bottom - innerHeight)
        : 0;
      aside.style.setProperty('--cut', `${cut}px`);
    };
    const ask = () => {
      asked ||= requestAnimationFrame(measure);
    };
    measure();
    addEventListener('scroll', ask, { passive: true });
    addEventListener('resize', ask);
    return () => {
      cancelAnimationFrame(asked);
      removeEventListener('scroll', ask);
      removeEventListener('resize', ask);
    };
  }, [staged, step, view]);

  /* L'attente du kit fait partie de l'étape « Kit » */
  const stepIndex = STEPS.findIndex(
    ([id]) => id === (step === 'delivery' ? 'notes' : step),
  );

  return (
    <div className="f-root ink relative isolate flex min-h-svh flex-col overflow-x-clip">
      <DemoBanner />
      {/* Une ligne sur un grand écran : la marque, le carnet d'atelier, le menu. Plus étroit, le carnet passe dessous */}
      <header className="flex flex-wrap items-center justify-between gap-x-8 border-b border-line bg-card px-5 pt-4 md:px-10 xl:items-end xl:pt-0">
        <div className="min-w-0 flex-1 pb-4 xl:flex-none xl:pt-5">
          <p className="text-[22px] font-semibold leading-none tracking-tight">
            Givaudan{' '}
            <span className="font-normal text-accent-text">L’atelier</span>
          </p>
          <p className="mt-1.5 text-[12px] text-muted">
            Concept étudiant, sans lien officiel avec Givaudan
          </p>
        </div>
        <div className="shrink-0 pb-4 xl:order-last xl:pb-1.5">
          <HeaderMenu
            entries={[
              {
                label: `${firstName(visitor) || 'Vous'} · Mon espace`,
                hint: 'Votre projet en cours et vos briefs',
                onChoose: () => setView('space'),
              },
              {
                label: 'Espace conseiller',
                hint: 'Ce que Karim reçoit de chaque brief',
                onChoose: () => setView('advisor'),
              },
              {
                label: 'Aide',
                hint: 'Les questions fréquentes',
                onChoose: () => setHelp(true),
              },
              {
                label: 'À propos',
                hint: 'Ce qui est réel, ce qui est simulé',
                onChoose: () => setView('about'),
              },
            ]}
          />
        </div>
        {help && <HelpDialog guide={guide} onClose={() => setHelp(false)} />}
        {/* Le carnet d'atelier ne dit où l'on est que dans le parcours : dans un espace, il mentirait */}
        {view === 'journey' && (
          <>
            {/* Sur un petit écran, les huit étapes ne tiennent pas en ligne : le carnet dit seulement où l'on est */}
            <p
              role="status"
              aria-label="Carnet d’atelier"
              className="w-full pb-3 text-sm text-secondary lg:sr-only"
            >
              Carnet d’atelier · étape {stepIndex + 1} sur {STEPS.length} ·{' '}
              <span className="font-medium text-ink">
                {STEPS[stepIndex][1]}
              </span>
            </p>
            <ol
              aria-label="Carnet d’atelier"
              title={`Carnet d’atelier · étape ${stepIndex + 1} sur ${STEPS.length}`}
              className="hidden w-full lg:flex xl:w-auto"
            >
              {STEPS.map(([id, label], index) => (
                <li
                  key={id}
                  aria-current={index === stepIndex ? 'step' : undefined}
                  className={cn(
                    'flex h-14 items-center border-b-2 px-3 text-sm min-[1400px]:px-5',
                    index === stepIndex
                      ? 'border-accent'
                      : 'border-transparent',
                    index > stepIndex && 'text-muted',
                  )}
                >
                  <span className="mr-2 text-[12px] text-muted">
                    {index + 1}
                  </span>
                  {label}
                </li>
              ))}
            </ol>
          </>
        )}
      </header>

      {view === 'space' && (
        <SpaceView
          visitor={visitor}
          guide={guide}
          ids={mineIds}
          live={brief ? { id: brief.id, name: creationName.trim() } : undefined}
          onResume={resume}
          onBack={() => setView('journey')}
        />
      )}
      {view === 'advisor' && <AdvisorView onBack={() => setView('journey')} />}
      {view === 'about' && <AboutView onBack={() => setView('journey')} />}
      <div
        className={cn(
          'grid flex-1',
          staged && 'lg:grid-cols-2',
          view !== 'journey' && 'hidden',
        )}
      >
        {staged && (
          <aside
            ref={stage}
            className={cn(
              'stage relative flex flex-col px-5 pb-6 md:px-10 lg:sticky lg:top-0 lg:h-svh lg:overflow-hidden',
              /* Sur un téléphone, la conversation passe avant le carnet */
              step === 'describe' && 'max-lg:order-last',
            )}
          >
            {/* Le kit occupe toute la scène : son fond est celui de la scène, aucun bord ne se voit */}
            {onTray && (
              <div className="absolute inset-0">
                <BottleBoundary>
                  <Suspense fallback={null}>
                    <Tray3D vials={vials} onPick={pickVial} />
                  </Suspense>
                </BottleBoundary>
              </div>
            )}
            {paged && (
              <div
                ref={setSlot}
                className="flex flex-1 flex-col justify-center py-10 lg:-translate-y-[calc(var(--cut,0px)/2)]"
              >
                {step === 'brief' && (
                  <Notebook
                    title={`${/^[AEIOUH]/.test(guide) ? 'Ce qu’' : 'Ce que '}${guide} a entendu`}
                    guide={guide}
                    ideas={session?.heard ?? []}
                  />
                )}
              </div>
            )}
            <div
              className={cn(
                'relative min-h-[340px] flex-1',
                paged && 'hidden',
                onTray
                  ? 'pointer-events-none'
                  : 'bg-[radial-gradient(ellipse_46%_52%_at_50%_46%,rgb(255_236_220/.13),transparent_72%)] lg:-translate-y-[calc(var(--cut,0px)/2)]',
              )}
            >
              <BottleBoundary>
                <Suspense fallback={null}>
                  {onTray ? null : solid ? (
                    <Compact3D
                      layers={layers}
                      title={bottleTitle}
                      sub={bottleCaption}
                    />
                  ) : (
                    <Bottle3D
                      layers={layers}
                      title={bottleTitle}
                      sub={bottleCaption}
                      spinKey={step}
                      focus={null}
                      lid={lid}
                    />
                  )}
                </Suspense>
              </BottleBoundary>
            </div>
            <p
              className={cn(
                'pointer-events-none relative text-[13px] opacity-80 lg:-translate-y-[var(--cut,0px)]',
                paged && 'hidden',
              )}
            >
              {step === 'notes'
                ? 'Votre kit, une fiole à la fois.'
                : step === 'delivery'
                  ? 'Votre kit, choisi d’après votre brief.'
                  : layers.map((layer) => layer.n).join(' · ')}
            </p>
          </aside>
        )}

        <main
          ref={panel}
          className="flex min-w-0 flex-col bg-card px-5 md:px-10"
        >
          <div
            className={cn(
              'flex flex-1 flex-col',
              staged
                ? 'max-w-2xl'
                : step === 'universe'
                  ? 'mx-auto w-full max-w-6xl'
                  : 'mx-auto w-full max-w-3xl',
            )}
          >
            {step === 'universe' && (
              <UniverseStep
                onChoose={(chosen) => {
                  setUniverse(chosen);
                  setSession(undefined);
                  setStep('welcome');
                }}
              />
            )}
            {step === 'welcome' && (
              <WelcomeStep
                universe={universe}
                visitor={visitor}
                onVisitor={(written) => {
                  setVisitor(written);
                  rememberWelcome({ ...written, guide });
                }}
                product={product}
                onProduct={setProduct}
                guide={guide}
                onGuide={(chosen) => {
                  setGuide(chosen);
                  rememberWelcome({ ...visitor, guide: chosen });
                }}
                onStart={() => setStep('describe')}
                onBack={() => setStep('universe')}
              />
            )}
            {step === 'describe' && (
              <SessionStep
                key={universe}
                universe={universe}
                guide={guide}
                product={product}
                saved={session}
                onSave={setSession}
                busy={busy}
                error={error}
                onSubmit={(wishes) => {
                  setHeardWishes(wishes);
                  setStep('brief');
                }}
                onBack={() => setStep('universe')}
                stage={slot}
              />
            )}
            {step === 'brief' && (
              <BriefStep
                guide={guide}
                profile={profile}
                details={details}
                onDetails={setDetails}
                onNext={() => setStep('profile')}
                onBack={() => setStep('describe')}
              />
            )}
            {step === 'profile' && (
              <ProfileStep
                universe={universe}
                wishes={heardWishes}
                answers={profileAnswers}
                onAnswers={setProfileAnswers}
                busy={busy}
                error={error}
                onSubmit={sendWishes}
                onBack={() => setStep('brief')}
                stage={slot}
              />
            )}
            {step === 'delivery' && brief && (
              <DeliveryStep
                universe={universe}
                visitor={visitor}
                notes={brief.proposedNotes}
                source={brief.notesSource}
                guide={guide}
                solid={solid}
                shown={shownId}
                onShow={setShownNote}
                onArrived={() => setStep('notes')}
                onBack={() => setStep('profile')}
              />
            )}
            {step === 'notes' && brief && (
              <TrayStep
                universe={universe}
                notes={brief.proposedNotes}
                source={brief.notesSource}
                opinions={opinions}
                reactions={reactions}
                onOpinion={(id, opinion, reaction) => {
                  setOpinions((all) => ({ ...all, [id]: opinion }));
                  if (reaction)
                    setReactions((all) => ({ ...all, [id]: reaction }));
                }}
                corrected={corrected}
                onCorrect={(id) =>
                  setCorrected((all) => (all.includes(id) ? all : [...all, id]))
                }
                noteHelp={noteHelp}
                guide={guide}
                expert={expert}
                busy={busy}
                error={error}
                onValidate={validateNotes}
                onBack={() => setStep('profile')}
              />
            )}
            {step === 'formula' && formula && (
              <FormulaStep
                formula={formula}
                expert={expert}
                tiers={tiers}
                name={creationName}
                onName={setCreationName}
                countries={
                  Array.isArray(details.salesCountries)
                    ? details.salesCountries.map((country) =>
                        labelOf('salesCountries', country),
                      )
                    : []
                }
                version={version}
                onVersion={setVersion}
                busy={busy}
                error={error}
                onAccept={acceptFormula}
                onBack={() => setStep('notes')}
              />
            )}
            {step === 'accepted' && formula && (
              <AcceptedStep
                universe={universe}
                formula={formula}
                name={creationName.trim() || formula.name}
                expert={expert}
                guide={guide}
                briefId={brief?.id}
                kept={brief?.validatedNotes ?? []}
                rejected={Object.keys(opinions).filter(
                  (id) => opinions[id] === 'no',
                )}
                version={
                  // Une version unique n'a pas de nom à afficher : il n'y a pas d'autre version en face
                  (formula.versions?.length ?? 0) > 1
                    ? formula.versions?.find((choice) => choice.id === version)
                        ?.title
                    : undefined
                }
                onRestart={restart}
              />
            )}
          </div>
        </main>
      </div>
    </div>
  );
}
