/* La page « À propos » : ce qui est réel, ce qui est simulé, pourquoi, et où lire le code.
   Elle reprend la section « Ce qui est simulé » du README : rien n'y est dit qui ne soit vrai dans le code. */
import type { ReadingSource } from '../api';
import { SOURCE_LABELS } from '../shared/source';
import { cn } from '../shared/ui';
import { Page } from './Page';

const REPOSITORY = 'https://github.com/Hackathon-Givaudan/hackathon-app';

const REAL = [
  'Les écrans, l’API, la base de données et le service qui lit les mots de la marque.',
  'La séance : un modèle de langage ne retient que des étiquettes de notre référentiel, et le code écarte ce que la marque n’a pas dit.',
  'Le brief, ses précisions, ce que vous dites de chaque fiole et le retour après essai, enregistrés en base.',
  'Les fiches matières, tirées des données de l’équipe Data, avec leurs sources.',
  'Le potentiel d’un brief : sept critères calculés par des règles écrites, sans modèle.',
];

const SIMULATED = [
  'La banque : 40 références écrites pour la démonstration, 20 parfums et 20 arômes. Aucune formule de Givaudan.',
  'La formule proposée : la référence existante la plus proche des notes gardées, jamais une composition sur mesure. Si elle contient une note que vous avez écartée, l’écran le dit avant l’explication.',
  'Le guide : Aurore et Victor sont le même service, seul le prénom change. Leurs questions sont écrites dans le code.',
  'Le modèle en ligne : le serveur n’a pas de carte graphique. Ses lectures sont calculées à l’avance pour les phrases de la démo. Une autre phrase est lue sans modèle, et l’écran le dit sous chaque réponse.',
  'Les comptes : Léa et Karim n’existent pas. Il n’y a pas de connexion : votre espace montre les projets créés depuis ce navigateur, et l’espace conseiller, ouvert à tous, montre tous les briefs.',
  'Le kit et l’échantillon : rien n’est envoyé. La livraison et la réception sont des écrans.',
  'Le devis et la commande : ni prix ni date de livraison, l’écran dit « À confirmer par Karim ». Accepter ou commander ne transmet rien.',
];

const WHY = [
  'Givaudan ne nous a transmis ni formule, ni prix : nous n’en inventons pas. Les deux délais affichés, un mois environ pour une formule de la banque et six en moyenne pour du sur-mesure, viennent de ses réponses.',
  'Le prototype montre le cœur du parcours : comprendre le projet d’une marque et lui proposer une référence. Les comptes, l’envoi et la commande n’en font pas partie.',
  'Les fiches couvrent 51 des 78 notes de parfum, et les règles du potentiel restent à valider avec Givaudan : le conseiller décide.',
];

/* Quand l'écran affiche chacune des trois sources d'une lecture */
const SOURCES: [ReadingSource, string][] = [
  ['cache', 'Une phrase de la démo, lue à l’avance par le modèle.'],
  ['direct', 'Un modèle est joignable, comme en développement.'],
  ['sans_modele', 'Toute autre phrase, en ligne.'],
];

const heading = 'text-[22px] font-semibold';

/* « La banque : 40 références… » : le sujet en tête de ligne, ce qu'on en dit dessous */
function Facts({
  title,
  lines,
  real,
}: {
  title: string;
  lines: string[];
  real?: boolean;
}) {
  return (
    <section aria-label={title} className="min-w-0">
      <h2 className={heading}>{title}</h2>
      <ul className="mt-3 border-t border-line-strong">
        {lines.map((line) => {
          const cut = line.indexOf(' : ');
          return (
            <li
              key={line}
              className="grid grid-cols-[14px_minmax(0,1fr)] gap-x-3 border-b border-line py-3.5 text-[16px]"
            >
              {/* Plein pour ce qui tourne vraiment, en creux pour ce qui est montré sans exister */}
              <span
                aria-hidden
                className={cn(
                  'mt-[9px] size-2 rounded-full',
                  real ? 'bg-accent' : 'border border-accent',
                )}
              />
              {cut < 0 ? (
                <span>{line}</span>
              ) : (
                <span>
                  <span className="block font-semibold">
                    {line.slice(0, cut)}
                  </span>
                  <span className="block text-secondary first-letter:uppercase">
                    {line.slice(cut + 3)}
                  </span>
                </span>
              )}
            </li>
          );
        })}
      </ul>
    </section>
  );
}

export function AboutView({ onBack }: { onBack: () => void }) {
  return (
    <Page
      label="Le prototype"
      title="À propos"
      back="Revenir à l’atelier"
      onBack={onBack}
      intro={
        <p className="mt-3 max-w-[60ch] text-[17px]">
          Ce prototype est un travail d’étudiants, réalisé pour le hackathon
          HETIC × Givaudan. Il n’a aucun lien officiel avec Givaudan.
        </p>
      }
    >
      <div className="mt-10 grid gap-x-14 gap-y-12 lg:grid-cols-2">
        <Facts title="Ce qui est réel" lines={REAL} real />
        <Facts title="Ce qui est simulé" lines={SIMULATED} />
      </div>

      <section
        aria-label="D’où vient chaque lecture"
        className="mt-12 rounded-2xl bg-soft px-6 py-6 md:px-8"
      >
        <h2 className={heading}>D’où vient chaque lecture</h2>
        <p className="mt-1 max-w-[62ch] text-[16px] text-secondary">
          Sous chaque réponse du guide et sur le kit, l’écran dit qui a lu vos
          mots. Il affiche ce que le service lui renvoie : il ne le devine pas.
        </p>
        <dl className="mt-4 grid gap-x-10 gap-y-4 md:grid-cols-3">
          {SOURCES.map(([source, when]) => (
            <div key={source} className="border-t border-line-strong pt-3">
              <dt className="font-semibold">{SOURCE_LABELS[source]}</dt>
              <dd className="mt-1 text-[15px] text-secondary">{when}</dd>
            </div>
          ))}
        </dl>
      </section>

      <section aria-label="Pourquoi" className="mt-12">
        <h2 className={heading}>Pourquoi</h2>
        <ol className="mt-3 grid gap-x-10 gap-y-6 border-t border-line-strong pt-5 md:grid-cols-3">
          {WHY.map((line, index) => (
            <li
              key={line}
              className="grid grid-cols-[auto_minmax(0,1fr)] gap-x-4"
            >
              <span
                aria-hidden
                className="f-display text-[44px] leading-[0.9] text-accent-text"
              >
                {index + 1}
              </span>
              <span className="text-[16px]">{line}</span>
            </li>
          ))}
        </ol>
      </section>

      <section
        aria-label="Le code"
        className="mt-12 border-t border-line-strong pt-5"
      >
        <h2 className={heading}>Le code</h2>
        <p className="mt-1 text-[16px]">
          Le dépôt est public :{' '}
          <a
            href={REPOSITORY}
            target="_blank"
            rel="noreferrer"
            className="break-words underline underline-offset-4"
          >
            github.com/Hackathon-Givaudan/hackathon-app
          </a>
        </p>
      </section>
    </Page>
  );
}
