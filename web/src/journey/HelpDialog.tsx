/* L'aide : la marque pose une question, son guide répond avec une réponse validée, ou dit qu'elle ne peut pas.
   Une question fréquente se déplie sur place : sa réponse se lit sous elle, pas ailleurs dans la fenêtre. */
import { useId, useState } from 'react';
import { ChevronDown } from 'lucide-react';
import { Dialog } from '../shared/Dialog';
import { answerTo, FAQ } from '../shared/faq';
import { cn, primaryButton, smallLabel } from '../shared/ui';

type Props = { guide: string; onClose: () => void };

export function HelpDialog({ guide, onClose }: Props) {
  const [question, setQuestion] = useState('');
  const [asked, setAsked] = useState('');
  /* La question fréquente dépliée : une seule à la fois */
  const [opened, setOpened] = useState('');
  const answers = useId();

  return (
    <Dialog title="Aide" onClose={onClose}>
      <p className="mt-2 text-[16px] text-secondary">
        Posez votre question à {guide}. La réponse ne porte que sur votre
        projet.
      </p>
      <form
        className="mt-4 flex gap-2"
        onSubmit={(event) => {
          event.preventDefault();
          setAsked(question.trim());
        }}
      >
        <input
          aria-label="Votre question"
          value={question}
          onChange={(event) => setQuestion(event.target.value)}
          placeholder="Votre question"
          className="min-h-12 min-w-0 flex-1 rounded-full border border-line-input bg-card px-5 text-[16px] outline-none placeholder:text-muted focus:border-ink"
        />
        <button className={primaryButton}>Demander</button>
      </form>
      <div aria-live="polite">
        {asked && (
          <div
            key={asked}
            className="written mt-3 rounded-xl bg-soft px-5 py-4"
          >
            <p className={smallLabel}>{guide}</p>
            <p className="mt-0.5 text-[17px] leading-snug">{answerTo(asked)}</p>
          </div>
        )}
      </div>

      <h3 className={cn(smallLabel, 'mt-7')}>Questions fréquentes</h3>
      <ul className="mt-2 border-t border-line-strong">
        {FAQ.map((entry, index) => {
          const open = opened === entry.question;
          return (
            <li key={entry.question} className="border-b border-line">
              <button
                type="button"
                aria-expanded={open}
                aria-controls={open ? `${answers}-${index}` : undefined}
                onClick={() => setOpened(open ? '' : entry.question)}
                className="flex min-h-12 w-full items-center justify-between gap-4 py-2.5 text-left text-[16px] font-medium hover:text-accent-text"
              >
                {/* Sur un téléphone, le point d'interrogation ne part pas seul à la ligne */}
                <span className="text-balance">{entry.question}</span>
                <ChevronDown
                  aria-hidden
                  className={cn(
                    'size-4 shrink-0 text-muted transition-transform duration-200 motion-reduce:transition-none',
                    open && 'rotate-180',
                  )}
                />
              </button>
              {/* Repliée, la réponse n'est pas dans la page : elle n'y figure qu'une fois, là où on la lit */}
              {open && (
                <p
                  id={`${answers}-${index}`}
                  className="written pb-4 pr-8 text-[16px] leading-snug text-secondary"
                >
                  {entry.answer}
                </p>
              )}
            </li>
          );
        })}
      </ul>
    </Dialog>
  );
}
