/* Le carnet du guide, posé sur la scène sombre : ce qu'il a retenu de la séance, rangé par sorte, avec
   les mots de la marque dessous. Pendant la séance, une ligne se retire d'un geste et ce qui manque
   encore se voit ; au brief, le carnet se relit seulement. */
import { X } from 'lucide-react';
import type { Idea } from '../api';
import { of } from '../shared/french';

/* Le mot affiché pour chaque sorte d'idée, et repris dans le brief : « Produit : bougie. » */
export const KINDS: Record<Idea['kind'], string> = {
  usage: 'Produit',
  ambiance: 'Ambiance',
  emotion: 'Émotion',
  sensation: 'Sensation',
};

type Props = {
  /* « Ce que je retiens » pendant la séance, « Ce qu'Aurore a entendu » ensuite */
  title: string;
  guide: string;
  ideas: Idea[];
  /* Pendant la séance seulement : la marque retire ce qui ne lui ressemble pas */
  onRemove?: (label: string) => void;
  /* Ce que le guide répond à un retrait */
  status?: string;
};

export function Notebook({ title, guide, ideas, onRemove, status }: Props) {
  const heard = (kind: Idea['kind']) =>
    ideas.filter((idea) => idea.kind === kind);
  /* Le guide demande un produit, une ambiance et une émotion. Une sensation répond à la question
     de l'émotion : elle prend alors sa place, au lieu de laisser « Émotion » en attente. */
  const pages = (['usage', 'ambiance', 'emotion', 'sensation'] as const).filter(
    (kind) =>
      kind === 'emotion'
        ? heard('emotion').length > 0 || heard('sensation').length === 0
        : kind !== 'sensation' || heard('sensation').length > 0,
  );
  return (
    <section aria-label={title} className="mx-auto w-full max-w-[460px]">
      {/* Le bronze du laiton des scènes : l'accent du design system est trop sombre sur l'encre */}
      <p className="text-[13px] font-medium text-[#C9A66B]">
        Le carnet {of(guide)}
      </p>
      <h2 className="f-display mt-1 text-[32px] leading-tight">{title}</h2>
      <div className="mt-4 border-l border-[#C9A66B]/45 pl-5">
        {pages.map((kind) => (
          <div
            key={kind}
            className="border-b border-white/10 py-3 last:border-b-0"
          >
            <h3 className="text-[13px] font-medium opacity-65">
              {KINDS[kind]}
            </h3>
            {heard(kind).length === 0 ? (
              <p className="f-display mt-0.5 text-[24px] italic leading-tight opacity-35">
                À venir
              </p>
            ) : (
              <ul>
                {heard(kind).map((idea) => (
                  <li
                    key={idea.label}
                    className="written flex items-start gap-3 py-1"
                  >
                    <span className="flex-1">
                      <span className="f-display block text-[28px] leading-tight first-letter:uppercase">
                        {idea.label}
                      </span>
                      <span className="block text-[13px] leading-snug opacity-60">
                        « {idea.quote} »
                      </span>
                    </span>
                    {onRemove && (
                      <button
                        onClick={() => onRemove(idea.label)}
                        aria-label={`Retirer ${idea.label}`}
                        className="grid size-9 shrink-0 place-items-center rounded-full opacity-60 hover:bg-white/10 hover:opacity-100"
                      >
                        <X className="size-4" />
                      </button>
                    )}
                  </li>
                ))}
              </ul>
            )}
          </div>
        ))}
      </div>
      {onRemove && (
        <p className="mt-4 text-[13px] opacity-60">
          Tout vient de notre conversation. Une info à corriger ? Retirez-la.
        </p>
      )}
      <p role="status" className="mt-2 min-h-6 text-[15px]">
        {status}
      </p>
    </section>
  );
}
