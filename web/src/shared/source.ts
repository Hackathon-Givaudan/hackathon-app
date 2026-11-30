/* D'où vient la lecture des mots de la marque, dit avec des mots simples.
   L'écran affiche la source que l'API renvoie : il ne la devine jamais. */
import type { ReadingSource } from '../api';

export const SOURCE_LABELS: Record<ReadingSource, string> = {
  cache: 'Lecture pré-calculée par le modèle',
  direct: 'Lecture par le modèle, en direct',
  sans_modele: 'Lecture sans modèle : seuls les mots reconnus sont retenus',
};
