/* La page « À propos » : ce qui est réel, ce qui est simulé, pourquoi, et où lire le code.
   Elle reprend la section « Ce qui est simulé » du README : rien n'y est dit qui ne soit vrai dans le code. */
import { primaryButton } from '../shared/ui';

const REPOSITORY = 'https://github.com/Hackathon-Givaudan/hackathon-app';

const REAL = [
  'Les écrans, l’API, la base de données et le service qui lit les mots de la marque.',
  'La séance : un modèle de langage ne retient que des étiquettes de notre référentiel, et le code écarte ce que la marque n’a pas dit.',
  'Le brief, ses précisions et le retour après essai, enregistrés en base.',
  'Les fiches matières, tirées des données de l’équipe Data, avec leurs sources.',
  'Le potentiel d’un brief : sept critères calculés par des règles écrites, sans modèle.',
];

const SIMULATED = [
  'La banque : 40 références écrites pour la démonstration, 20 parfums et 20 arômes. Aucune formule de Givaudan.',
  'La formule proposée : la référence existante la plus proche des notes gardées, sans note écartée quand la banque le permet, jamais une composition sur mesure.',
  'Le guide : Aurore et Victor sont le même service, seul le prénom change. Leurs questions sont écrites dans le code.',
  'Le modèle en ligne : le serveur n’a pas de carte graphique. Ses lectures sont calculées à l’avance pour les phrases de la démo. Une autre phrase est lue sans modèle, et l’écran le dit sous chaque réponse.',
  'Le parfum solide : notre référentiel ne connaît que l’usage « parfum ». L’écran reprend vos mots et montre un boîtier, mais le brief que lit le conseiller dit « parfum ».',
  'Les comptes : Léa et Karim n’existent pas. Il n’y a pas de connexion, et les deux espaces montrent tous les briefs enregistrés.',
  'Le kit et l’échantillon : rien n’est envoyé. La livraison et la réception sont des écrans.',
  'Le devis et la commande : ni prix ni délai, l’écran dit « À confirmer par Karim ». Accepter ou commander ne transmet rien.',
];

const WHY = [
  'Givaudan ne nous a transmis ni formule, ni prix, ni délai : nous n’en inventons pas.',
  'Le prototype montre le cœur du parcours : comprendre le projet d’une marque et lui proposer une référence. Les comptes, l’envoi et la commande n’en font pas partie.',
  'Les fiches couvrent 45 des 78 notes de parfum, et les règles du potentiel restent à valider avec Givaudan : le conseiller décide.',
];

const SECTIONS: [string, string[]][] = [
  ['Ce qui est réel', REAL],
  ['Ce qui est simulé', SIMULATED],
  ['Pourquoi', WHY],
];

export function AboutView({ onBack }: { onBack: () => void }) {
  return (
    <div className="mx-auto w-full max-w-4xl px-5 pb-10 pt-10 md:px-10">
      <h1 className="f-display text-[44px] leading-[1.08] md:text-[52px]">
        À propos
      </h1>
      <p className="mt-3 max-w-[60ch] text-[17px]">
        Ce prototype est un travail d’étudiants, réalisé pour le hackathon HETIC
        × Givaudan. Il n’a aucun lien officiel avec Givaudan.
      </p>

      {SECTIONS.map(([title, lines]) => (
        <section key={title} aria-label={title} className="mt-8">
          <h2 className="text-[22px] font-semibold">{title}</h2>
          <ul className="mt-2 max-w-[70ch] border-t border-line-strong">
            {lines.map((line) => (
              <li key={line} className="border-b border-line py-3 text-[16px]">
                {line}
              </li>
            ))}
          </ul>
        </section>
      ))}

      <section aria-label="Le code" className="mt-8">
        <h2 className="text-[22px] font-semibold">Le code</h2>
        <p className="mt-2 text-[16px]">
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

      <button onClick={onBack} className={`${primaryButton} mt-8`}>
        Revenir à l’atelier
      </button>
    </div>
  );
}
