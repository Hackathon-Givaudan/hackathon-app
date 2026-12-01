/* Le menu de l'en-tête : les deux espaces, l'aide et la page « À propos », rangés derrière un bouton.
   Ils servent peu pendant le parcours : ils n'ont pas à peser autant que les étapes.
   C'est un menu de navigation à déplier : le bouton dit s'il est ouvert, la touche Tab passe d'une entrée
   à l'autre, Échap le referme et rend le focus au bouton. */
import { useEffect, useId, useRef, useState } from 'react';
import { Menu, X } from 'lucide-react';

export type MenuEntry = {
  label: string;
  /* Où l'entrée mène, en quelques mots */
  hint: string;
  onChoose: () => void;
};

export function HeaderMenu({ entries }: { entries: MenuEntry[] }) {
  const [open, setOpen] = useState(false);
  const root = useRef<HTMLDivElement>(null);
  const toggle = useRef<HTMLButtonElement>(null);
  const list = useId();

  useEffect(() => {
    if (!open) return;
    const away = (event: PointerEvent) => {
      if (event.target instanceof Node && !root.current?.contains(event.target))
        setOpen(false);
    };
    const escape = (event: KeyboardEvent) => {
      if (event.key !== 'Escape') return;
      setOpen(false);
      toggle.current?.focus();
    };
    document.addEventListener('pointerdown', away);
    document.addEventListener('keydown', escape);
    return () => {
      document.removeEventListener('pointerdown', away);
      document.removeEventListener('keydown', escape);
    };
  }, [open]);

  const Icon = open ? X : Menu;
  return (
    <div ref={root} className="relative">
      <button
        ref={toggle}
        type="button"
        aria-expanded={open}
        aria-controls={list}
        onClick={() => setOpen(!open)}
        className="inline-flex h-11 items-center gap-2 rounded-full border border-line-input bg-card px-4 text-sm font-medium hover:bg-soft"
      >
        <Icon aria-hidden className="size-4" />
        Menu
      </button>
      {open && (
        <nav
          id={list}
          aria-label="Menu"
          className="menu-opens absolute right-0 top-full z-30 mt-2 w-[min(320px,calc(100vw-40px))] rounded-xl border border-line bg-card p-1.5 shadow-[0_18px_40px_-12px_rgb(29_27_24/0.28)]"
        >
          <ul>
            {entries.map((entry) => (
              <li key={entry.label}>
                <button
                  type="button"
                  onClick={() => {
                    setOpen(false);
                    entry.onChoose();
                  }}
                  className="block w-full rounded-lg px-3 py-2.5 text-left hover:bg-soft"
                >
                  <span className="block text-[15px] font-medium">
                    {entry.label}
                  </span>
                  <span className="block text-[13px] text-secondary">
                    {entry.hint}
                  </span>
                </button>
              </li>
            ))}
          </ul>
        </nav>
      )}
    </div>
  );
}
