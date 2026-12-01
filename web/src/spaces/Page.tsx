/* Le gabarit des pages hors du parcours : les deux espaces et « À propos ».
   Le retour est en haut : on ne défile pas toute une page pour la quitter. */
import type { ReactNode } from 'react';
import { ArrowLeft } from 'lucide-react';
import { smallLabel } from '../shared/ui';

type Props = {
  label?: string;
  title: string;
  /* Où mène le retour : « Revenir à l'atelier » */
  back: string;
  onBack: () => void;
  intro?: ReactNode;
  /* En face du titre sur un grand écran : l'état d'un brief, par exemple */
  aside?: ReactNode;
  children: ReactNode;
};

export function Page({
  label,
  title,
  back,
  onBack,
  intro,
  aside,
  children,
}: Props) {
  return (
    <div className="mx-auto w-full max-w-6xl px-5 pb-16 pt-4 md:px-10">
      <button
        onClick={onBack}
        className="-ml-3 inline-flex h-11 items-center gap-2 rounded-full px-3 text-sm font-medium text-secondary hover:bg-soft hover:text-ink"
      >
        <ArrowLeft aria-hidden className="size-4" />
        {back}
      </button>
      <header className="mt-3 flex flex-wrap items-end justify-between gap-x-8 gap-y-4 border-b border-line-strong pb-7">
        <div className="min-w-0">
          {label && <p className={smallLabel}>{label}</p>}
          {/* Un accent sur une capitale (« À », « É ») monte au-dessus de sa ligne : le libellé lui laisse la place */}
          <h1 className="f-display mt-2.5 text-[44px] leading-[1.05] md:text-[60px]">
            {title}
          </h1>
          {intro}
        </div>
        {aside}
      </header>
      {children}
    </div>
  );
}
