/* Entre l'atelier en ligne et les fioles en main : écrans 07, 07b, 08 et 08b de la maquette finale.
   La marque lit les notes de son kit et pourquoi chacune, le demande, Karim valide, le kit voyage, puis elle se prépare.
   Rien n'est envoyé pour de vrai : chaque passage simulé est un bouton « Démo ». */
import { useEffect, useLayoutEffect, useState } from 'react';
import { ArrowRight } from 'lucide-react';
import { api } from '../api';
import { noteColor } from '../bottle/colors';
import type { Material, Note, ReadingSource, Universe } from '../api';
import { SOURCE_LABELS } from '../shared/source';
import { firstName, type Visitor } from './WelcomeStep';
import { cn, linkButton, primaryButton, smallLabel } from '../shared/ui';

type Phase = 'offer' | 'validation' | 'shipping' | 'back';
type Props = {
  universe: Universe;
  visitor: Visitor;
  /* Les notes du kit, dans l'ordre des fioles */
  notes: Note[];
  /* D'où vient la lecture du brief qui a donné ces notes */
  source: ReadingSource;
  guide: string;
  /* La marque crée un parfum solide : l'écran rappelle son boîtier */
  solid: boolean;
  /* La note que la marque lit : sa fiole se soulève dans le kit en 3D */
  shown?: string;
  onShow: (noteId: string) => void;
  onArrived: () => void;
  onBack: () => void;
};

/* « Six notes à sentir chez vous. » : le nombre s'écrit en lettres dans un titre */
const COUNTS = ['', 'Une', 'Deux', 'Trois', 'Quatre', 'Cinq', 'Six'];

const PREPARE = [
  'Le kit ouvert, les fioles rangées par numéro',
  'Les bandelettes de papier du kit à portée de main',
  'Un café, pour reposer le nez entre deux fioles',
  'Un endroit calme, pour la séance à l’écrit',
];
const SLOTS = ['Jeu. 10 h', 'Jeu. 17 h', 'Ven. 9 h 30', 'Ven. 14 h'];
const DELAYS = [
  ['Formule de la banque', 'Environ un mois jusqu’à la commande'],
  ['Création sur mesure', 'Plusieurs mois, six en moyenne'],
  ['Votre kit de fioles', 'Délai à confirmer par Karim'],
];

/* Une frise d'étapes : celles déjà passées sont soulignées en bronze */
function Timeline({ stages, done }: { stages: string[][]; done: number }) {
  return (
    <ol className="mt-6 grid gap-2 sm:grid-cols-4">
      {stages.map(([stage, text], index) => (
        <li
          key={stage}
          className={cn(
            'border-t-2 pt-2',
            index < done ? 'border-accent' : 'border-line opacity-60',
          )}
        >
          <span className="block text-[16px] font-semibold">{stage}</span>
          <span className="block text-sm text-secondary">{text}</span>
        </li>
      ))}
    </ol>
  );
}

export function DeliveryStep({
  universe,
  visitor,
  notes,
  source,
  guide,
  solid,
  shown,
  onShow,
  onArrived,
  onBack,
}: Props) {
  const [phase, setPhase] = useState<Phase>('offer');
  const [ready, setReady] = useState([true, false, false, false]);
  const [slot, setSlot] = useState('');
  /* La fiche de chaque note, pour la décrire et, pour un parfum, dire sa famille. Une note sans fiche s'affiche sans.
     Pas d'étage ici : il dépend de la formule, et celle-ci n'est pas encore choisie. */
  const [sheets, setSheets] = useState<Record<string, Material | null>>({});
  const vials = notes.length;
  const count = `${vials} ${vials > 1 ? 'fioles' : 'fiole'}`;
  const kit = `Kit découverte · ${count}`;

  /* Demande, validation, livraison, retour : chaque écran s'ouvre en haut, comme les étapes du parcours */
  useLayoutEffect(() => {
    window.scrollTo(0, 0);
  }, [phase]);

  useEffect(() => {
    let current = true;
    void Promise.all(
      notes.map((note) =>
        api
          .material(note.id, universe)
          .catch(() => null)
          .then((sheet) => [note.id, sheet] as const),
      ),
    ).then((found) => current && setSheets(Object.fromEntries(found)));
    return () => {
      current = false;
    };
  }, [universe, notes]);

  if (phase === 'offer') {
    return (
      <div className="mt-auto pb-6 pt-10">
        <p className={smallLabel}>Votre kit, préparé par {guide}</p>
        <h1 className="f-display mt-1 text-[44px] leading-[1.08] md:text-[52px]">
          {COUNTS[vials] ?? vials} {vials > 1 ? 'notes' : 'note'} à sentir chez
          vous.
        </h1>
        <p className="mt-3 max-w-[56ch] text-[17px] leading-snug">
          {guide} les a choisies dans notre banque, d’après votre brief et votre
          profil. Pas encore de formule : vous sentez d’abord, puis vous
          composez ensemble.
        </p>
        <p className="mt-1 text-[13px] text-muted">{SOURCE_LABELS[source]}</p>

        <ol
          aria-label="Les notes de votre kit"
          className="mt-5 border-t border-line-strong"
        >
          {notes.map((note, index) => {
            const sheet = sheets[note.id];
            const open = shown === note.id;
            return (
              <li key={note.id} className="border-b border-line">
                <button
                  onClick={() => onShow(note.id)}
                  aria-expanded={open}
                  className={cn(
                    'grid w-full grid-cols-[28px_1fr] gap-x-3 px-2 py-3 text-left hover:bg-soft',
                    open && 'bg-selected',
                  )}
                >
                  <span className="flex flex-col items-center gap-1.5 pt-1 text-[13px] font-semibold text-accent-text">
                    {index + 1}
                    {/* La couleur de sa fiole dans le kit, pour relier la liste à la scène */}
                    <span
                      aria-hidden
                      className="block size-2.5 rounded-full"
                      style={{ background: noteColor(note.label) }}
                    />
                  </span>
                  <span>
                    <span className="block text-[20px] font-semibold leading-tight first-letter:uppercase">
                      {note.label}
                    </span>
                    {sheet?.family && (
                      <span className="block text-[13px] text-muted">
                        Famille {sheet.family.toLowerCase()}
                      </span>
                    )}
                    {note.reason && (
                      <span className="mt-0.5 block text-[16px]">
                        {note.reason}.
                      </span>
                    )}
                    {open && sheet?.description && (
                      <span className="mt-1 block text-[15px] text-secondary">
                        {sheet.description}
                      </span>
                    )}
                  </span>
                </button>
              </li>
            );
          })}
        </ol>
        <p className="mt-2 text-sm text-secondary">
          Choisissez une note pour la lire : sa fiole se soulève dans le kit.
        </p>

        <section
          aria-label="Ce que vous recevez"
          className="mt-6 rounded-xl border border-line-input bg-card px-4 py-3"
        >
          <h2 className="text-[18px] font-semibold">{kit}</h2>
          <p className="text-[15px] text-secondary">
            Quelques gouttes par note, juste assez pour sentir. Bandelettes de
            papier incluses. Livré chez vous.
          </p>
          <p className="mt-1 text-[15px] text-secondary">
            Karim, votre conseiller Givaudan, vérifie le kit avant l’envoi.
          </p>
        </section>
        {solid && (
          <p className="mt-3 text-[15px]">
            <span className={smallLabel}>Votre produit · parfum solide</span> Un
            baume en boîtier de poche, retenu dans votre brief.
          </p>
        )}

        <div className="mt-6 flex flex-wrap items-center gap-5">
          <button
            onClick={() => setPhase('validation')}
            className={primaryButton}
          >
            Demander mon kit · {count}
            <ArrowRight className="size-4" />
          </button>
          <button onClick={onBack} className={linkButton}>
            Revenir au profil
          </button>
        </div>
        <div className="mt-2">
          <button onClick={onArrived} className={linkButton}>
            Démo : j’ai déjà mon kit, on commence
          </button>
        </div>
      </div>
    );
  }

  if (phase === 'validation') {
    return (
      <div className="mt-auto pb-6 pt-10">
        <p className={smallLabel}>Statut de votre demande</p>
        <h1 className="f-display mt-1 text-[44px] leading-[1.08] md:text-[52px]">
          Karim vérifie votre demande.
        </h1>
        <Timeline
          done={1}
          stages={[
            ['Vérification', 'Par Karim, votre conseiller'],
            ['Préparation', 'Par nos équipes'],
            ['Expédition', 'Après validation'],
            ['Livraison', 'Chez vous'],
          ]}
        />
        <dl className="mt-6 grid max-w-md grid-cols-[150px_1fr] gap-y-2 border-t border-line pt-4 text-[16px]">
          <dt className="text-muted">Offre</dt>
          <dd>{kit}</dd>
          <dt className="text-muted">Réponse de Karim</dt>
          <dd>Par e-mail, dès qu’il a validé</dd>
          <dt className="text-muted">Adresse</dt>
          <dd>
            {visitor.brand.trim()
              ? `L’atelier de ${visitor.brand.trim()}`
              : 'Votre atelier'}
          </dd>
        </dl>
        <p className="mt-4 max-w-[56ch] text-[16px]">
          Karim vérifie votre brief, le contenu du kit et son coût. Vous recevez
          un e-mail dès qu’il valide.
        </p>

        <h2 className="mt-8 text-[20px] font-semibold">
          À quoi s’attendre ensuite
        </h2>
        <dl className="mt-2 border-t border-line-strong">
          {DELAYS.map(([what, delay]) => (
            <div
              key={what}
              className="grid gap-x-4 border-b border-line py-2 sm:grid-cols-[220px_1fr]"
            >
              <dt className="font-semibold">{what}</dt>
              <dd className="text-secondary">{delay}</dd>
            </div>
          ))}
        </dl>
        <p className="mt-2 text-sm text-secondary">
          Délais indicatifs. Karim vous confirme le vôtre.
        </p>
        <div className="mt-6 flex flex-wrap items-center gap-5">
          <button
            onClick={() => setPhase('shipping')}
            className={primaryButton}
          >
            Démo : Karim a validé le kit
            <ArrowRight className="size-4" />
          </button>
          <button onClick={() => setPhase('offer')} className={linkButton}>
            Revoir mon kit
          </button>
        </div>
      </div>
    );
  }

  if (phase === 'shipping') {
    return (
      <div className="mt-auto pb-6 pt-10">
        <p className={smallLabel}>Suivi de votre livraison</p>
        <h1 className="f-display mt-1 text-[44px] leading-[1.08] md:text-[52px]">
          Votre kit arrive.
        </h1>
        <Timeline
          done={3}
          stages={[
            ['Validé', 'Par Karim, votre conseiller'],
            ['Préparé', 'Par nos équipes'],
            ['En route', 'Expédié'],
            ['Livré', 'Chez vous'],
          ]}
        />
        <dl className="mt-6 grid max-w-md grid-cols-[150px_1fr] gap-y-2 border-t border-line pt-4 text-[16px]">
          <dt className="text-muted">Transporteur</dt>
          <dd>Communiqué à l’expédition</dd>
          <dt className="text-muted">Numéro de suivi</dt>
          <dd>Communiqué à l’expédition</dd>
        </dl>
        <p className="mt-4 max-w-[56ch] text-[16px]">
          Votre atelier est enregistré. Quand le kit arrive, nous vous envoyons
          un e-mail : reconnectez-vous et vous reprendrez là où vous vous êtes
          arrêtée.
        </p>
        <div className="mt-6">
          <button onClick={() => setPhase('back')} className={primaryButton}>
            Démo : le kit est arrivé, je me reconnecte
            <ArrowRight className="size-4" />
          </button>
        </div>
        <p className="mt-4 text-[13px] text-muted">
          Prototype : aucun kit n’est réellement envoyé.
        </p>
      </div>
    );
  }

  return (
    <div className="mt-auto pb-6 pt-10">
      <p className={smallLabel}>
        Bon retour{firstName(visitor) && `, ${firstName(visitor)}`}
      </p>
      <h1 className="f-display mt-1 text-[44px] leading-[1.08] md:text-[52px]">
        Votre kit est arrivé.
      </h1>
      <p className="mt-3 max-w-[56ch] text-[17px] leading-snug">
        Tout est prêt pour la deuxième partie de l’atelier : sentir vos fioles
        avec {guide}, puis composer votre formule.
      </p>
      <ol className="mt-5 grid gap-3 sm:grid-cols-2">
        <li className="border-t-2 border-accent pt-2">
          <span className="block font-semibold">
            1 · En ligne, avec {guide}
          </span>
          <span className="text-sm text-secondary">
            Projet, brief et profil : c’est fait
          </span>
        </li>
        <li className="border-t-2 border-accent pt-2">
          <span className="block font-semibold">2 · Les fioles en main</span>
          <span className="text-sm text-secondary">
            On sent vos {vials} notes, puis votre formule
          </span>
        </li>
      </ol>

      <div className="mt-6 flex items-baseline justify-between gap-4">
        <h2 className="text-[20px] font-semibold">Préparez-vous</h2>
        <p role="status" aria-label="Préparation" className="text-[15px]">
          {ready.filter(Boolean).length} sur {PREPARE.length} prêts
        </p>
      </div>
      <ul className="mt-2 border-t border-line-strong">
        {PREPARE.map((item, index) => (
          <li key={item} className="border-b border-line">
            <label className="flex min-h-12 cursor-pointer items-center gap-3 text-[16px]">
              <input
                type="checkbox"
                checked={ready[index]}
                onChange={() =>
                  setReady(ready.map((is, at) => (at === index ? !is : is)))
                }
                className="size-5 accent-[var(--color-accent)]"
              />
              {item}
            </label>
          </li>
        ))}
      </ul>

      <h2 className="mt-8 text-[20px] font-semibold">
        Quand voulez-vous sentir vos fioles ?
      </h2>
      <div className="mt-3">
        <button onClick={onArrived} className={primaryButton}>
          Commencer maintenant avec {guide}
          <ArrowRight className="size-4" />
        </button>
      </div>
      <p className={cn(smallLabel, 'mt-5')}>Ou réservez un créneau :</p>
      <div className="mt-2 flex flex-wrap gap-2">
        {SLOTS.map((label) => (
          <button
            key={label}
            onClick={() => setSlot(label)}
            aria-pressed={slot === label}
            className={cn(
              'min-h-11 rounded-full border border-line-strong px-4 text-[15px]',
              slot === label
                ? 'bg-selected ring-2 ring-accent'
                : 'hover:bg-soft',
            )}
          >
            {label}
          </button>
        ))}
      </div>
      {slot && (
        <p className="mt-3 text-[15px]">
          C’est noté pour {slot}. Prototype : aucun rappel n’est réellement
          envoyé.
        </p>
      )}
    </div>
  );
}
