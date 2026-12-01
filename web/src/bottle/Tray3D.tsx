/* Le kit de fioles en 3D : un présentoir à gradins, une fiole par note proposée, son chiffre sur sa
   capsule, comme dans la liste. Celle qu'on lit ou qu'on sent se soulève dans un halo ; une fiole gardée
   allume l'anneau de sa place ; une fiole écartée perd sa couleur. */
import { Display, type Standing } from './Stand3D';

export type Vial = {
  label: string;
  color: string;
  state: 'current' | 'kept' | 'left' | 'waiting';
};

type Props = {
  vials: Vial[];
  /* Choisir une fiole, là où l'écran le permet */
  onPick?: (index: number) => void;
};

export default function Tray3D({ vials, onPick }: Props) {
  const standing: Standing[] = vials.map((vial, index) => ({
    key: String(index),
    color: vial.color,
    lifted: vial.state === 'current',
    dimmed: vial.state === 'left',
    kept: vial.state === 'kept',
    rank: index + 1,
  }));
  /* Jusqu'à trois fioles tiennent sur une marche ; au-delà, deux rangs, le premier au fond */
  const back = standing.length > 3 ? Math.ceil(standing.length / 2) : 0;
  return (
    <Display
      label="Votre kit de fioles"
      rows={back ? [standing.slice(0, back), standing.slice(back)] : [standing]}
      gap={0.66}
      rise={1.22}
      run={0.64}
      room={[0.86, 0.8]}
      shift={0.025}
      onPick={onPick && ((key) => onPick(Number(key)))}
    />
  );
}
