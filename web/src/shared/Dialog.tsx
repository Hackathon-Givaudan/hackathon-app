/* Une fenêtre par-dessus la page, avec son titre et son bouton Fermer */
import type { ReactNode } from 'react';
import { X } from 'lucide-react';

type Props = { title: string; onClose: () => void; children: ReactNode };

export function Dialog({ title, onClose, children }: Props) {
  return (
    <div
      className="fixed inset-0 z-20 grid place-items-center bg-ink/40 p-4"
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label={title}
        onClick={(event) => event.stopPropagation()}
        className="max-h-[90svh] w-full max-w-xl overflow-auto rounded-2xl border border-line bg-card p-6 shadow-[0_30px_70px_-24px_rgb(29_27_24/0.45)] md:p-8"
      >
        <div className="flex items-start justify-between gap-4">
          <h2 className="f-display text-[36px] leading-tight">{title}</h2>
          <button
            onClick={onClose}
            aria-label="Fermer"
            className="-mr-2 -mt-1 grid size-11 shrink-0 place-items-center rounded-full hover:bg-soft"
          >
            <X className="size-5" />
          </button>
        </div>
        {children}
      </div>
    </div>
  );
}
