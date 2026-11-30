/* La liste des briefs, pour l'espace de la marque et celui du conseiller.
   Elle dit quand elle charge et quand elle a échoué, et permet de réessayer.
   Chaque espace écrit sa propre phrase d'erreur : le message brut de l'API ne dit rien au jury. */
import { useEffect, useState } from 'react';
import { api } from '../api';
import type { Brief } from '../api';

export function useBriefs() {
  const [briefs, setBriefs] = useState<Brief[]>();
  const [failed, setFailed] = useState(false);
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    /* Une réponse arrivée après un nouvel essai ne compte plus */
    let current = true;
    api
      .listBriefs()
      .then((found) => {
        if (current) setBriefs(found);
      })
      .catch(() => {
        if (current) setFailed(true);
      });
    return () => {
      current = false;
    };
  }, [attempt]);

  return {
    briefs,
    failed,
    loading: !briefs && !failed,
    retry: () => {
      setFailed(false);
      setAttempt((count) => count + 1);
    },
  };
}
