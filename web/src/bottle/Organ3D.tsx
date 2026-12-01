/* L'orgue du parfumeur de l'accueil : quelques matières sur trois gradins, dans les fioles du kit.
   Celle qu'on regarde se soulève. Purement illustratif. */
import { noteColor } from './colors';
import { Display } from './Stand3D';

type Props = {
  /* Les étagères, de la plus haute à la plus basse */
  shelves: string[][];
  /* La matière regardée */
  matter: string;
  onMatter: (name: string) => void;
};

export default function Organ3D({ shelves, matter, onMatter }: Props) {
  return (
    <Display
      rows={shelves.map((shelf) =>
        shelf.map((name) => ({
          key: name,
          color: noteColor(name),
          lifted: name === matter,
        })),
      )}
      gap={0.7}
      rise={0.88}
      run={0.6}
      room={[0.9, 0.78]}
      shift={0.075}
      onPoint={onMatter}
      onPick={onMatter}
    />
  );
}
