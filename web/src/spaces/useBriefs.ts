/* La liste des briefs, pour l'espace de la marque et celui du conseiller.
   Elle dit quand elle charge et quand elle a échoué, et permet de réessayer.
   Chaque espace écrit sa propre phrase d'erreur : le message brut de l'API ne dit rien au jury. */
import { useEffect, useState } from 'react';
import { api } from '../api';
import type { Brief } from '../api';

export function useBriefs(ids?: number[]) {
  const [briefs, setBriefs] = useState<Brief[]>();
  const [failed, setFailed] = useState(false);
  const [attempt, setAttempt] = useState(0);
  /* L'espace de la marque ne demande que ses briefs. Sans aucun, il n'y a rien à demander. */
  const asked = ids?.join(',');
  const none = asked === '';

  useEffect(() => {
    if (none) return;
    /* Une réponse arrivée après un nouvel essai ne compte plus */
    let current = true;
    api
      .listBriefs(asked?.split(',').map(Number))
      .then((found) => {
        if (current) setBriefs(found);
      })
      .catch(() => {
        if (current) setFailed(true);
      });
    return () => {
      current = false;
    };
  }, [attempt, asked, none]);

  return {
    briefs: none ? [] : briefs,
    failed,
    loading: !none && !briefs && !failed,
    retry: () => {
      setFailed(false);
      setAttempt((count) => count + 1);
    },
  };
}
