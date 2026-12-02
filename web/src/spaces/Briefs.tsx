/* Ce que les deux espaces montrent d'un brief : où il en est, et ce que la marque a dit, rubrique par rubrique */
import type { Brief } from '../api';
import { cn } from '../shared/ui';
import { sentence } from './sentence';
import { parts } from './wishes';

/* Où en est un brief, dit avec les mots de la marque */
export const STATUS: Record<Brief['status'], string> = {
  notes_proposed: 'Kit proposé',
  notes_validated: 'Notes validées',
  formula_proposed: 'Formule proposée',
  formula_accepted: 'Échantillon demandé',
};
export const STAGES = Object.keys(STATUS) as Brief['status'][];

export const day = (iso: string) =>
  new Date(iso).toLocaleDateString('fr-FR', { day: 'numeric', month: 'long' });

/* L'état d'un brief : quatre traits, un par étape franchie, puis son nom */
export function Stage({ status }: { status: Brief['status'] }) {
  const reached = STAGES.indexOf(status);
  return (
    <span className="inline-flex items-center gap-2.5 whitespace-nowrap text-[13px] font-medium text-secondary">
      <span aria-hidden className="flex gap-0.5">
        {STAGES.map((stage, index) => (
          <span
            key={stage}
            className={cn(
              'h-1.5 w-3 rounded-full',
              index <= reached ? 'bg-accent' : 'bg-line-strong',
            )}
          />
        ))}
      </span>
      {STATUS[status]}
    </span>
  );
}

/* Dans la liste du conseiller : le produit en titre, le reste de ce que la marque a dit dessous */
export function Summary({ wishes }: { wishes: string }) {
  const read = parts(wishes);
  if (!read) return <span className="min-w-0 text-[16px]">{wishes}</span>;
  const product = read.find(({ label }) => label === 'Produit');
  return (
    <span className="min-w-0">
      {product && (
        <span className="block text-[17px] font-semibold first-letter:uppercase">
          {product.value}
        </span>
      )}
      <span className="block text-[15px] text-secondary">
        {read
          .filter((part) => part !== product)
          .map(({ value }) => value)
          .join(' · ')}
      </span>
    </span>
  );
}

/* Pour la marque qui relit ses briefs : chacun en une phrase, son produit en gras pour le retrouver d'un regard */
export function Sentence({ wishes }: { wishes: string }) {
  const told = sentence(wishes);
  if (!told) return <Summary wishes={wishes} />;
  return (
    <span className="min-w-0 text-[17px] leading-snug">
      <span className="font-semibold">{told.product}</span>
      {told.rest}
    </span>
  );
}

/* En entier : une ligne par rubrique. `columns` aligne les rubriques sur celles d'une liste voisine. */
export function Said({
  wishes,
  columns = 'grid-cols-[auto_minmax(0,1fr)]',
  dark,
}: {
  wishes: string;
  columns?: string;
  dark?: boolean;
}) {
  const read = parts(wishes);
  if (!read) return <p className="text-[17px] leading-snug">{wishes}</p>;
  return (
    <dl className={cn('grid gap-x-5 gap-y-1.5 text-[16px]', columns)}>
      {read.map(({ label, value }) => (
        <div key={label} className="contents">
          <dt className={dark ? 'opacity-60' : 'text-muted'}>{label}</dt>
          <dd>{value}</dd>
        </div>
      ))}
    </dl>
  );
}
