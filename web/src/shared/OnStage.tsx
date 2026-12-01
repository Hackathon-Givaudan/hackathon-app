/* Ce qu'un écran pose sur la scène sombre, à côté de lui : le carnet du guide, la roue du profil.
   L'écran garde son état et sa logique ; seul l'affichage passe de l'autre côté. */
import type { ReactNode } from 'react';
import { createPortal } from 'react-dom';

type Props = {
  /* L'emplacement de la scène, donné par l'application une fois qu'il existe */
  slot: HTMLElement | null;
  children: ReactNode;
};

export function OnStage({ slot, children }: Props) {
  return slot ? createPortal(children, slot) : null;
}
