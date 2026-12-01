# 0014. Déployer sur un serveur que nous administrons, par `docker compose`, derrière nginx

- Statut : acceptée, précisée par [0016](0016-nom-de-domaine.md) : le lien porte un nom de domaine enregistré, `hackathon-yama.dev`
- Date : 2026-11-30
- Décideurs : Maxime, Wissem (tech-leads)

## Contexte

La semaine 2 demande un lien public, en `https://`, qui réponde sans nous du 3 au 31 décembre. Les contraintes, toutes des faits :

- **0 €.** Le projet n'a aucun budget d'hébergement.
- **Trois conteneurs.** L'application (l'API, qui sert le front compilé depuis l'[ADR 0011](0011-tranche-par-docker-compose.md) et la pull request #126), le service `ia/` en Python ([ADR 0007](0007-python-fastapi-pour-ia.md)) et PostgreSQL 17 ([ADR 0002](0002-postgresql.md)).
- **Aucun secret dans l'image ni dans le dépôt**, qui est public ([ADR 0004](0004-depot-public.md)).
- **Pas de carte graphique** à ce prix : le modèle ne tourne pas en production, ses réponses viennent d'un cache ([ADR 0015](0015-cache-des-reponses-du-modele.md)).
- **Un jury qui clique.** La première page, puis le premier échange avec le guide, doivent répondre tout de suite, même après des heures sans visite.

Un membre de l'équipe loue déjà un serveur Linux pour d'autres usages : 6 cœurs, 7,7 Go de mémoire dont 5,3 Go libres, à Karlsruhe, en Allemagne. Y ajouter le projet ne coûte rien de plus. Ce n'est gratuit que parce qu'il est déjà payé : ce point est dit, pas caché.

## Critères

Écrits avant de comparer. Les éliminatoires d'abord :

1. 0 €, sans carte bancaire à fournir.
2. En ligne jusqu'au 31 décembre : ni expiration, ni crédit qui s'épuise avant.
3. Accepte nos conteneurs tels quels.

Puis les critères pondérés, notés de 1 à 3 :

| Critère                                                 | Poids | Pourquoi ce poids                                                         |
| ------------------------------------------------------- | ----- | ------------------------------------------------------------------------- |
| Répond au premier clic, après une heure sans visite     | 3     | C'est ce que le jury voit en premier                                      |
| Le service `ia/` n'est joignable que par l'API          | 2     | L'[ADR 0010](0010-ia-seul-acces-au-modele.md), et aucune route sans garde |
| Les mêmes conteneurs qu'en développement                | 2     | Ce qui marche en développement marche en production                       |
| Déploiement à chaque fusion dans `main`, retour arrière | 2     | Livrer souvent, sans geste manuel                                         |
| Ne dépend pas d'une seule personne                      | 2     | Le lien doit vivre un mois, sans nous                                     |
| Effort jusqu'au premier déploiement                     | 1     | Trois jours avant le gel                                                  |
| Données dans l'Union européenne                         | 1     | Des données de démo, sans donnée personnelle                              |
| Réversibilité : changer d'hébergeur sans réécrire       | 1     | Une offre gratuite peut changer en décembre                               |

## Options

Offres lues sur leurs pages le 30 novembre 2026.

Écartées par un critère éliminatoire :

- **Koyeb** : carte bancaire exigée, avec une empreinte de 29 dollars (<https://www.koyeb.com/docs/faqs/pricing>).
- **Fly.io** : sans carte, 1 dollar de crédit qui expire après 7 jours (<https://fly.io/docs/about/free-plan/>).
- **Oracle Cloud** : carte bancaire exigée à l'inscription (<https://www.oracle.com/cloud/free/faq/>).
- **Railway** : 1 dollar d'usage par mois, soit 100 Mo de mémoire en continu. Crédit épuisé, les services s'arrêtent jusqu'au mois suivant (<https://docs.railway.com/pricing/free-plan>).
- **PostgreSQL de Render** : la base gratuite est supprimée 30 jours après sa création (<https://render.com/docs/free>).

Restent deux vraies options :

- **A. Render et Neon.** Deux services web gratuits sur Render, `app` et `ia`, et PostgreSQL chez Neon (<https://neon.com/pricing>, mise à jour le 4 novembre 2026). Sans carte, déploiement à chaque push, certificat fourni, région de Francfort chez les deux. Mais un service gratuit s'endort après 15 minutes et met environ une minute à se réveiller, et il ne reçoit pas le réseau privé : `ia` devrait être public.
- **B. Le serveur.** `docker compose` avec les trois conteneurs, nginx et un certificat Let's Encrypt devant.

| Critère                                                 | Poids | A. Render et Neon | B. Le serveur |
| ------------------------------------------------------- | ----- | ----------------- | ------------- |
| Répond au premier clic, après une heure sans visite     | 3     | 1                 | 3             |
| Le service `ia/` n'est joignable que par l'API          | 2     | 1                 | 3             |
| Les mêmes conteneurs qu'en développement                | 2     | 2                 | 3             |
| Déploiement à chaque fusion dans `main`, retour arrière | 2     | 3                 | 1             |
| Ne dépend pas d'une seule personne                      | 2     | 3                 | 1             |
| Effort jusqu'au premier déploiement                     | 1     | 2                 | 2             |
| Données dans l'Union européenne                         | 1     | 3                 | 3             |
| Réversibilité                                           | 1     | 3                 | 3             |
| **Total**                                               |       | **29**            | **33**        |

Ce qui fait la première ligne : avec A, deux services dorment. Le jury attend une minute pour la page, puis l'API appelle `ia`, qui dort aussi. Notre API abandonne après 30 secondes et notre front après 60 : le premier échange avec le guide répondrait « Service IA indisponible ».

L'écart est de quatre points : la matrice ne décide pas seule. Elle dit où B est faible, et c'est là que nous avons travaillé.

## Décision

Nous choisissons B : le serveur, avec `docker compose` et nginx. Chaque brique y a sa place :

| Brique | Où                                     | Joignable de l'extérieur           |
| ------ | -------------------------------------- | ---------------------------------- |
| nginx  | Le serveur                             | Oui : ports 80 et 443              |
| `app`  | Conteneur, l'API et le front compilé   | Non : la boucle locale, par nginx  |
| `ia`   | Conteneur, sans modèle                 | Non : le réseau interne de compose |
| `db`   | Conteneur, PostgreSQL 17 et son volume | Non : le réseau interne de compose |

Une seule image sert l'API et le front : une seule adresse, pas de CORS, pas d'adresse d'API fixée à la construction du front. C'est ce que l'ADR 0011 annonçait pour le jour où la tranche serait hébergée.

Docker vient des paquets d'Ubuntu, pas du dépôt de Docker : pas de source tierce sur le serveur, et les correctifs arrivent avec ceux du système.

Le nom est `hackathon-yama.dev`. Il a d'abord été `hackathon-yama.duckdns.org`, un sous-domaine gratuit : le changement et ses raisons sont dans l'[ADR 0016](0016-nom-de-domaine.md).

## Stratégie de déploiement

- **Déclenchement.** À la main, après la fusion de `develop` dans `main` : `git pull --ff-only`, puis `docker compose -f compose.prod.yaml up -d --build`, sur le serveur. La marche à suivre est dans [`deploy/README.md`](../../deploy/README.md). La construction se fait avant l'arrêt : si elle échoue, l'ancienne version continue de tourner.
- **Secrets.** Un seul : le mot de passe de la base. Il est tiré au hasard sur le serveur, dans un fichier `.env` que git et Docker ignorent, lisible par le seul administrateur. Il n'est ni dans le dépôt, ni dans une image. La clé du certificat reste dans le dossier de Let's Encrypt.
- **Base.** `db/init/` est joué au premier démarrage du volume. Quand le schéma change, on repart d'un volume vide : les données sont celles de la démo.
- **IA.** Pas de modèle. Le cache, puis les mots écrits par la marque (ADR 0015). Chaque réponse dit sa source à l'écran.
- **Ce qui protège.** De l'extérieur, l'application ne répond que sur les ports 80 et 443, par nginx. Le port 22 reste ouvert pour l'administration, par clé seulement : `sshd` refuse les mots de passe. Tout le reste écoute sur la boucle locale ou sur le réseau interne de compose (vérifié de l'extérieur le 1er décembre). `app` et `ia` tournent sans root, en lecture seule, sans privilège. nginx limite le débit sur `/api/` et refuse un corps de plus de 64 ko. Chaque conteneur a une limite de mémoire, pour ne pas gêner les autres services du serveur.
- **Vérification.** `curl -s https://hackathon-yama.dev/api/health`, puis le parcours de démo en navigation privée, sur un téléphone en 4G. Ensuite, une fois par semaine jusqu'au 31 décembre.
- **Retour arrière.** `git switch --detach <commit précédent>`, puis la même commande `up -d --build`.

## Conséquences

- Positives : la page et le guide répondent tout de suite, à toute heure ; les mêmes trois conteneurs qu'en développement ; `ia` et la base ne sont pas exposés ; rien n'expire avant le 31 décembre ; l'image ne dépend pas de l'hébergeur.
- Négatives, à accepter :
  - Nous sommes administrateurs : le certificat se renouvelle seul, mais les mises à jour du système et la surveillance sont à nous.
  - Un seul de nous a l'accès au serveur. S'il est absent, personne ne redéploie.
  - Le déploiement est manuel, et il n'y a pas de retour arrière en un clic.
  - Le serveur est partagé avec d'autres services, et ce n'est gratuit que parce qu'il est déjà payé. Une autre équipe ne pourrait pas refaire ce choix.
- Ce que nous faisons de ces faiblesses : la marche à suivre est écrite et tient en trois commandes ; la production ne bouge plus après le tag `m3` ; et l'option A reste notre plan de repli, puisque l'image lit son port dans `PORT`, prend sa configuration dans l'environnement et sert le front seule.
- À revoir si : le serveur est indisponible plus d'une heure pendant la période ; ou si le projet continue après décembre, auquel cas un hébergement que toute l'équipe peut administrer devient nécessaire.
