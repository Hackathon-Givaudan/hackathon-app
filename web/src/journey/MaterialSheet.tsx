/* La fiche matière de la fiole que la marque sent : origine, obtention, tenue, accords.
   On n'affiche que ce que la Data a documenté ; sans fiche, on le dit. */
import { useEffect, useState } from 'react';
import { api } from '../api';
import type { Material, Note, Universe } from '../api';
import { linkButton, smallLabel } from '../shared/ui';

/* Ce qu'on sait d'une fiole : sa fiche, l'absence de fiche (null), ou une panne du service */
type State = { noteId: string; sheet?: Material | null; failed?: boolean };

export function MaterialSheet({
  note,
  universe,
}: {
  note: Note;
  /* La fiche est écrite pour un univers : celle d'un arôme ne donne ni famille olfactive ni tenue */
  universe: Universe;
}) {
  const [state, setState] = useState<State>();
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    let current = true;
    api
      .material(note.id, universe)
      .then((sheet) => {
        if (current) setState({ noteId: note.id, sheet });
      })
      // Une note sans fiche répond null. Ici, c'est le service qui n'a pas répondu
      .catch(() => {
        if (current) setState({ noteId: note.id, failed: true });
      });
    return () => {
      current = false;
    };
  }, [note.id, universe, attempt]);

  /* Une réponse arrivée pour une autre fiole ne compte pas : tant que la bonne n'est pas là, on attend */
  const known = state?.noteId === note.id ? state : undefined;
  const sheet = known?.sheet;
  const rows: [string, string | undefined][] = [
    // La famille de la note elle-même. Celle de la référence (note.family) serait fausse : « framboise, famille cuirée »
    ['Famille', sheet?.family],
    ['Origine', sheet?.origin],
    ['Obtention', sheet?.obtained],
    ['Tenue', sheet?.hold],
    ['Va bien avec', sheet?.pairsWith?.join(', ')],
    ['Vigilance', sheet?.vigilance],
  ];

  return (
    <section
      aria-label="Fiche matière"
      className="mt-4 max-w-md border-t border-line-strong pt-3"
    >
      {sheet?.description && (
        <p className="mb-3 text-[16px]">{sheet.description}</p>
      )}
      <dl className="grid grid-cols-[110px_1fr] gap-y-1 text-[15px]">
        {rows
          .filter(([, value]) => value)
          .map(([label, value]) => (
            <div key={label} className="contents">
              <dt className={smallLabel}>{label}</dt>
              <dd className="first-letter:uppercase">{value}</dd>
            </div>
          ))}
      </dl>
      {!known && (
        <p role="status" className="text-sm text-secondary">
          Chargement de la fiche…
        </p>
      )}
      {known?.failed && (
        <p className="text-sm text-secondary">
          La fiche n’a pas pu être chargée.{' '}
          <button
            onClick={() => {
              setState(undefined);
              setAttempt((count) => count + 1);
            }}
            className={linkButton}
          >
            Réessayer
          </button>
        </p>
      )}
      {sheet === null && (
        <p className="mt-2 text-sm text-secondary">
          Fiche à venir : l’équipe Data ne l’a pas encore documentée.
        </p>
      )}
    </section>
  );
}
