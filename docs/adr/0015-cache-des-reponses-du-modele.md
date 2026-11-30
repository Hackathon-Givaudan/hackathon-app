# 0015. En production, servir les réponses du modèle depuis un cache

- Statut : acceptée
- Date : 2026-11-30
- Décideurs : Maxime, Wissem (tech-leads)

## Contexte

Le service `ia/` demande une chose au modèle de langage : lire ce que dit la marque et choisir jusqu'à 5 étiquettes dans une liste fermée ([ADR 0008](0008-mistral-7b-modele-par-defaut.md)). En développement, `mistral:7b` tourne sur la machine de chacun par Ollama.

En semaine 2, l'application doit répondre sur un lien public, à 0 €, du 3 au 31 décembre, sans nous. Le serveur retenu n'a pas de carte graphique : 6 cœurs, 7,7 Go de mémoire dont 5,3 Go libres, partagés avec d'autres services. `mistral:7b` pèse 4,4 Go. Sur un PC sans carte graphique, la Data a mesuré une réponse médiane de 58 s avec un modèle de même taille, pour un seuil de 5 s (spike du ticket #50, branche `feature/spike-envies-notes`).

Le service sait déjà répondre sans modèle : il retient les étiquettes que la marque a écrites telles quelles. Mesuré le 10 novembre : 6 envies sur 10 bien traduites sans modèle, 9 sur 10 avec (ADR 0008).

## Options

1. Faire tourner le modèle sur le serveur, sans carte graphique : un vrai appel à chaque phrase. Mais 4,4 Go sur 5,3 Go libres, sans mémoire d'échange, à côté d'autres services, et une réponse attendue en dizaines de secondes.
2. Une API commerciale : rapide et sans serveur à dimensionner. Mais un coût à l'usage, une clé à protéger, et un visiteur peut vider le quota. Écartée à 0 €.
3. Un tunnel vers la machine d'un membre de l'équipe, où tourne Ollama : 0 €, le vrai modèle. Mais une machine allumée un mois, et un lien qui tombe avec elle.
4. Des réponses écrites à la main (un bouchon) : 0 €, stable. Mais ce n'est plus la réponse du modèle, et rien ne le distingue à l'écran.
5. Un cache : les réponses du vrai modèle, calculées à l'avance pour les phrases de la démo, servies depuis un fichier. 0 €, rapide, reproductible. Mais seules les phrases prévues reçoivent la lecture du modèle.

## Décision

Nous choisissons l'option 5. C'est un mode de déploiement courant, la prédiction par lots : calculer d'avance, servir ensuite. La différence avec un bouchon est que chaque réponse vient du modèle.

- **Un seul endroit.** `ia/app/llm.py` reste le seul fichier qui parle au modèle ([ADR 0010](0010-ia-seul-acces-au-modele.md)), et devient le seul qui lit le cache. Le reste du service ne change pas.
- **Trois chemins, dans cet ordre.** Le cache. Puis le modèle en direct, s'il y a une adresse où le joindre (`AI_BASE_URL`). Sinon, les seuls mots écrits par la marque. En production, `AI_BASE_URL` est vide : seuls le premier et le dernier servent.
- **La clé.** Une empreinte SHA-256 de ce qu'on demanderait au modèle : son nom, puis le prompt entier, liste d'étiquettes comprise, avec le texte de la marque en minuscules et sans espaces en trop. Changer de modèle, de prompt ou de référentiel change la clé : une vieille réponse n'est jamais resservie.
- **Le fichier.** `ia/data/cache_modele.json`, versionné et relu en pull request. Il porte le modèle, la version du prompt, la date de génération, et pour chaque clé le texte et ses étiquettes. Il n'est pas secret et ne contient aucune donnée personnelle.
- **Qui le remplit.** Un script de la Data, avec le vrai modèle, à partir des phrases du scénario de démo écrites par le Product. Jamais à la main. Le Product relit le fichier.
- **La liste fermée tient.** Une étiquette du cache qui n'est pas dans le référentiel est jetée, comme une réponse du modèle.
- **L'écran le dit.** Chaque lecture porte sa source, `cache`, `direct` ou `sans_modele` (`ReadingSource` dans [`openapi.yaml`](../../openapi.yaml)), et le front l'affiche.

## Conséquences

- Positives : 0 € et aucun modèle à héberger ; une réponse immédiate ; une démo reproductible, là où un modèle ne répond pas deux fois pareil ; le même code en développement et en production ; rien n'est caché au jury.
- Négatives, à accepter : hors des phrases prévues, la marque reçoit la lecture sans modèle, mesurée à 6 envies sur 10 ; une faute de frappe dans une phrase prévue suffit à sortir du cache, d'où les phrases proposées à l'écran ; tout changement de prompt, de modèle ou de référentiel oblige à relancer le script, sinon le cache ne sert plus sans qu'aucune erreur le dise.
- À revoir si : un budget ou une carte graphique devient disponible ; ou si un modèle plus petit, mesuré sur le serveur, tient le seuil de 5 s de l'ADR 0008 avec au moins 8 envies sur 10. Le chemin direct existe déjà : il suffirait de donner une adresse à `AI_BASE_URL`.
