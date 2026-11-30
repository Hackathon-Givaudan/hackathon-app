# 0016. Donner au lien public un nom de domaine enregistré, `hackathon-yama.dev`

- Statut : acceptée
- Date : 2026-11-30
- Décideurs : Maxime, Wissem (tech-leads)

## Contexte

L'[ADR 0014](0014-deploiement.md) pose l'application sur un serveur. Un serveur n'a qu'une adresse IP : il lui faut un nom, pour trois raisons.

- **Le certificat.** Let's Encrypt signe un nom, et c'est ce certificat qui donne le `https://` demandé.
- **Le lien est écrit ailleurs** : dans la feuille des groupes, en tête du README, et il sera dit à l'oral. Il doit rester le même si le serveur change, sans quoi le plan de repli de l'ADR 0014 casse le lien.
- **Il doit répondre du 3 au 31 décembre, sans nous.**

Le budget est le même : 0 €.

Le matin du 30 novembre, pour valider le déploiement sans attendre, nous avons pris un sous-domaine gratuit chez DuckDNS : `hackathon-yama.duckdns.org`. Deux minutes, sans carte bancaire, et le certificat a suivi. L'ADR 0014 l'a écrit ainsi : « acheter un domaine sortait du budget ».

L'après-midi, un fait a changé. L'un de nous a le statut étudiant vérifié sur GitHub, et le GitHub Student Developer Pack offre un domaine pendant un an chez le registraire Name.com. Un domaine ne sortait plus du budget.

## Options

Lues le 30 novembre 2026.

1. **Garder le sous-domaine DuckDNS.** 0 €, sans carte, déjà en place. Mais le service est gratuit et tenu par une équipe de deux ingénieurs, d'après sa page de présentation (<https://www.duckdns.org/about.jsp>). Ni cette page, ni l'accueil, ni la FAQ ne promettent une disponibilité. Si leur DNS ne répond pas, notre lien ne répond pas, alors que notre serveur tourne.
2. **Acheter un domaine.** 18,90 € la première année pour un `.dev` chez Name.com, prix affiché ce jour-là. Écartée à 0 €.
3. **Le domaine du GitHub Student Developer Pack**, chez Name.com : un domaine standard, gratuit la première année, un seul par étudiant, dans une liste d'extensions où figurent `.dev` et `.app` (<https://education.github.com/pack>).

| Critère                  | 1. DuckDNS                                  | 3. Domaine du Student Pack                                     |
| ------------------------ | ------------------------------------------- | -------------------------------------------------------------- |
| Coût                     | 0 €                                         | 0 € la première année, 21,74 € par an ensuite                  |
| Carte bancaire           | Non                                         | Oui, pour le renouvellement                                    |
| Qui fait répondre le nom | Un service gratuit, tenu par deux personnes | Un registraire accrédité par l'ICANN, et le registre de Google |
| HTTPS                    | À nous de le forcer                         | Imposé par le navigateur                                       |
| Ce que le nom dit        | Le nom d'un service de DNS dynamique        | Le nom du projet                                               |
| Dépend d'un seul de nous | Oui : un compte                             | Oui : un compte et un statut étudiant                          |

## Décision

Nous choisissons l'option 3 : le lien est `https://hackathon-yama.dev`.

- **Pourquoi `.dev`.** Tout le domaine `.dev` est inscrit dans la liste HSTS des navigateurs : ils n'ouvrent un site `.dev` qu'en HTTPS (<https://www.registry.google/domains/dev/>). Notre redirection du port 80 reste, mais elle n'est plus la seule garde.
- **Le DNS.** Un seul enregistrement chez Name.com : `A`, de `hackathon-yama.dev` vers l'adresse du serveur, avec une durée de vie de 300 secondes. Changer de serveur, c'est changer cette ligne : le lien écrit dans la feuille des groupes ne bouge pas.
- **Le certificat.** Un certificat Let's Encrypt au nom de `hackathon-yama.dev`, obtenu comme le premier ([`deploy/README.md`](../../deploy/README.md)). Il se renouvelle seul.
- **L'ancien nom.** Il a renvoyé vers le nouveau par une redirection 301, le temps de vérifier le nouveau lien. Le sous-domaine DuckDNS a ensuite été supprimé, puis sa redirection et son certificat retirés du serveur, le jour même : un seul nom à surveiller, un seul certificat à renouveler.
- **Le coût, dit en entier.** La commande est à 0,00 €. Le registraire exige un moyen de paiement, pour le renouvellement automatique : nous l'avons donné, puis nous avons coupé ce renouvellement le jour même. Le domaine est à nous jusqu'au 30 novembre 2027, puis il expire sans rien coûter. L'ADR 0014 écartait les hébergeurs qui demandent une carte : ici, une carte a été donnée. C'est un écart à ce critère, accepté parce que plus rien ne peut être débité.
- **Les coordonnées du titulaire** ne sont pas publiques : la protection WHOIS est incluse et active.

## Conséquences

- Positives : le nom ne dépend plus d'un service gratuit sans engagement ; le navigateur impose HTTPS avant même la première requête ; le lien est court et se dit à l'oral ; il survivrait à un changement de serveur.
- Négatives, à accepter :
  - Le domaine est sur le compte d'un seul de nous, comme le serveur. C'est la faiblesse déjà écrite dans l'ADR 0014, pas une nouvelle.
  - L'offre vaut un domaine par étudiant : celui de ce compte est utilisé.
  - Le nom a changé le jour du déploiement : un second certificat à demander, une redirection provisoire posée puis retirée, et l'ancien lien à corriger là où il avait été donné. Il n'était ni dans le README ni dans la feuille des groupes : c'est pour cela que nous avons changé tout de suite, et pas après l'annonce.
- À revoir si : le projet continue après novembre 2027, auquel cas le domaine se renouvelle à 21,74 € par an, ou change ; ou si le serveur change, auquel cas seul l'enregistrement `A` bouge.
