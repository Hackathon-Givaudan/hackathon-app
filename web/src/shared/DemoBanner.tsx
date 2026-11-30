/* Le bandeau de démonstration, affiché sur toutes les pages.
   C'est une information, pas une alerte : couleur neutre et icône d'information. */
import { Info } from 'lucide-react';

export function DemoBanner() {
  return (
    <p
      role="note"
      aria-label="Version de démonstration"
      className="flex items-start gap-2 border-b border-line bg-soft px-5 py-2 text-[13px] text-secondary md:px-10"
    >
      <Info aria-hidden className="mt-0.5 size-4 shrink-0" />
      <span>
        Version de démonstration : certaines réponses de l’IA sont
        pré-calculées. En production, elles seraient générées en direct.
      </span>
    </p>
  );
}
