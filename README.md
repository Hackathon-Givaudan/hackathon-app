# hackathon-app

Application assistée par l'IA, développée en deux semaines pour le hackathon HETIC × Givaudan 2026.

**En ligne : <https://hackathon-yama.dev/>**

C'est une version de démonstration : le modèle de langage n'y tourne pas, ses lectures sont calculées à l'avance. Ce que cela change est dit dans « [Ce qui est simulé](#ce-qui-est-simulé) », et à l'écran sur chaque page.

## Stack

- API : Node.js 24, TypeScript, Express, dans `api/`
- Front : React, Vite, TypeScript, dans `web/`
- Base de données : PostgreSQL 17
- IA : le service `ia/`, seul à appeler le modèle (tout fournisseur compatible OpenAI, Ollama en local par défaut)

Les décisions et leurs raisons sont dans [docs/adr](docs/adr).

## Voir la tranche tourner

Avec [Docker Desktop](https://www.docker.com/products/docker-desktop/) seul, depuis la racine du dépôt :

```bash
docker compose up
```

Puis ouvrez <http://localhost:5173>. La commande construit et lance le front, l'API, PostgreSQL et le service `ia/` ; ajoutez `--build` après un changement de code. Le parcours appelle l'API réelle.

Pour que le modèle de langage lise les envies, installez [Ollama](https://ollama.com/download) et téléchargez le modèle retenu par l'ADR 0008 (4,4 Go) :

```bash
ollama pull mistral:7b
```

Si vous aviez déjà lancé une version précédente, supprimez d'abord le dossier `db/data/` : la table des briefs a gagné des colonnes depuis, la dernière étant `reactions`, et une ancienne base fait échouer l'avis sur le kit.

Sans Ollama, la tranche fonctionne quand même : le service `ia/` cherche alors les mots de la marque dans le référentiel. Les phrases de la démo, elles, sortent du cache du modèle, avec ou sans Ollama. Sous Linux, Ollama doit écouter sur toutes les interfaces (`OLLAMA_HOST=0.0.0.0`).

## Ce qui est simulé

Le parcours suit la maquette du Product : la marque échange par écrit avec son guide, relit son brief, précise son profil, donne son avis sur un kit de notes, reçoit une formule, puis suit son échantillon. En face, le conseiller lit les briefs et leur potentiel.

**Ce qui est réel.** Le front, l'API, PostgreSQL, le service `ia/` et l'appel au modèle. La séance : le modèle ne retient que des étiquettes de notre référentiel, et le code jette ce que la marque n'a pas dit. Le brief, ses précisions, ce que la marque dit de chaque fiole (son avis, l'intensité, des mots, un souvenir) et le retour après essai, enregistrés en base. Les fiches matières, tirées des données de l'équipe Data, avec leurs sources. Le potentiel d'un brief : sept critères calculés par des règles écrites, sans modèle. Jusqu'à trois références proches, et pour un parfum une ou deux versions de la formule, plus fraîche ou plus chaude : calculées par des règles écrites, sans modèle.

**Ce qui est simulé, et dit à l'écran.**

- La banque : 40 références écrites pour la démonstration, 20 parfums et 20 arômes, marquées « fictif démo » dans `ia/data/`. Aucune formule de Givaudan. L'usage « parfum solide », celui du scénario de démo, a été ajouté aux sept références de parfum qui portaient déjà l'usage « parfum ».
- La formule proposée : la référence existante la plus proche des notes gardées, jamais une composition sur mesure. Si elle contient une note écartée, l'écran le dit avant l'explication ; une référence sans note écartée ne passe devant que si la marque n'y perd aucune note aimée. La banque ne donne pas de proportions : l'écran n'en affiche pas.
- Le guide : Aurore et Victor sont le même service, seul le prénom change. L'échange est écrit, il n'y a pas de voix. Ses questions, et ses reformulations à l'atelier, sont écrites dans le code, pas rédigées par le modèle.
- Le compte : Léa, de Maison Lumen, est un compte de démonstration proposé par défaut. Le visiteur peut écrire son nom et sa marque à la bienvenue : ils sont gardés dans son navigateur, avec le guide choisi, pour que son espace le reconnaisse après un rechargement, et ne sont jamais envoyés au serveur. Il n'y a pas de connexion : l'espace de la marque ne montre que les projets créés depuis le même navigateur, et celui du conseiller, ouvert à tous, montre tous les briefs. Ce tri n'est pas une protection : la route qui liste les briefs les rend tous à qui les demande. Depuis son espace, la marque reprend son projet à l'étape où il en est : le serveur connaît cette étape, ses notes et sa formule, pas la séance, ni le nom donné à la création, ni la version gardée, qui ne tiennent que le temps de la visite.
- Le conseiller : Karim n'existe pas. Sa validation du kit est un bouton « Démo ».
- Le kit : aucune fiole n'est envoyée. La livraison et le créneau réservé sont des écrans, et un bouton « Démo » les saute, et l'avis sur chaque note se donne à l'écran.
- Le devis et la commande : Givaudan n'a donné ni prix ni date de livraison, l'écran dit « À confirmer par Karim ». Les deux seuls délais affichés, environ un mois pour une formule de la banque et six mois en moyenne pour du sur-mesure, viennent de ses réponses citées dans la maquette (`ia/data/criteres_potentiel.json`). Accepter le devis ou commander ne transmet rien.
- L'échantillon : rien n'est envoyé, sa réception est un bouton.
- Les versions d'une formule de parfum : la version que la marque garde n'est pas enregistrée. Elle s'affiche dans son suivi, et le conseiller ne la voit pas.
- La roue du profil : elle montre où penchent les mots du brief et les réponses. Ce sont ces mots qui orientent le kit, pas la roue. La correspondance entre un mot et un axe est une lecture de l'équipe.

**Ce qui reste une hypothèse.** Les fiches couvrent 51 des 78 notes de parfum, et une partie de leurs valeurs est estimée par l'équipe Data. Les règles du potentiel sont à valider avec Givaudan : le conseiller décide. Les axes de fraîcheur et de chaleur qui donnent les versions d'une formule sont des estimations de l'équipe Data, à faire valider par un parfumeur.

**En ligne : un cache, pas de modèle.** Le serveur n'a pas de carte graphique : `mistral:7b` n'y tourne pas ([ADR 0015](docs/adr/0015-cache-des-reponses-du-modele.md)). Le service `ia/` rend à la place les lectures que ce modèle a données à l'avance, enregistrées dans `ia/data/cache_modele.json` par un script, jamais à la main. Trois chemins, dans cet ordre :

- le cache, pour les phrases du scénario de démo et les briefs qu'elles composent : l'écran dit « Lecture pré-calculée par le modèle » ;
- le modèle en direct, s'il y en a un à joindre, comme en local avec Ollama : « Lecture par le modèle, en direct » ;
- sinon, le chemin sans modèle, où seuls les mots du référentiel que la marque a dits sont retenus : « Lecture sans modèle ».

La source s'affiche sous chaque réponse du guide et sur le kit : elle vient de l'API, l'écran ne la devine pas. Un bandeau le rappelle sur chaque page, et la page « À propos » le résume. Hors du cache, donc lus sans modèle en ligne : une phrase tapée autrement que celles proposées, les réponses rapides, et un brief complété par les questions du profil.

**Ce que le modèle apporte, mesuré.** Dans le parcours, presque rien : sur les 38 phrases de la démo, il ne change pas ce que le guide entend, et il change deux kits sur 233. Le guide ne retient que ce que la marque a dit, et la règle sans modèle attrape déjà ces mots. Il change le résultat sur un texte libre envoyé d'un bloc, ce qu'aucun écran ne fait plus : 8 kits sur 15, dont 3 envies qui ne donnent aucune note sans lui. Le cœur du prototype est donc le choix des notes par des règles, sur un référentiel fermé. La mesure et la commande pour la rejouer sont dans [`ia/README.md`](ia/README.md).

**Ce que la maquette montre et que le code ne fait pas.** La voix, l'import d'un document de brief, la séance en direct côté conseiller.

## Mettre en ligne

La production tourne sur un serveur, par `docker compose -f compose.prod.yaml`, derrière nginx. La marche à suivre est dans [`deploy/README.md`](deploy/README.md), les raisons dans les ADR [0014](docs/adr/0014-deploiement.md) et [0016](docs/adr/0016-nom-de-domaine.md).

## Développer

Arrêtez d'abord la tranche (`docker compose down`) : elle occupe les ports 3000 et 5173.

Prérequis sur votre machine : [Docker Desktop](https://www.docker.com/products/docker-desktop/) (ou Docker Engine sous Linux), [VS Code](https://code.visualstudio.com/) avec l'extension [Dev Containers](https://marketplace.visualstudio.com/items?itemName=ms-vscode-remote.remote-containers), git configuré (nom, e-mail). Sous Windows, activez WSL 2 dans Docker Desktop et clonez le projet dans WSL, pas dans `C:\`.

1. Clonez le dépôt et ouvrez le dossier dans VS Code.
2. `F1` → **Dev Containers: Reopen in Container**. VS Code construit l'environnement, démarre PostgreSQL et le service `ia/`, et installe les dépendances. Comptez quelques minutes la première fois.
3. Dans le terminal de VS Code : `npm run dev`, puis ouvrez <http://localhost:5173>.

L'API suit le contrat de [`openapi.yaml`](openapi.yaml) : quatre gestes, des envies d'une marque à une formule acceptée. Les gestes 1 et 3 passent par le service Data/IA de [`ia/`](ia/README.md), que l'API joint par `DATA_AI_URL` (voir `api/.env.example`). Le front n'a qu'un mode : il appelle cette API ([ADR 0013](docs/adr/0013-front-sur-l-api-reelle.md)). Après un changement dans `ia/`, relancez le service depuis votre machine : `docker compose up -d --build ia`.

## Vérifier

Depuis le terminal de VS Code :

```bash
curl localhost:3000/api/health
curl -X POST localhost:3000/api/briefs -H 'content-type: application/json' -d '{"universe":"parfum","wishes":"Une bougie qui rappelle le bord de mer"}'
psql postgres://app:app@db:5432/app -c "SELECT id, universe, status FROM briefs"
```

Avant d'ouvrir une pull request : `npm run lint`, `npm run format:check`, `npm run build`. Le hook pre-commit lance les deux premiers sur les fichiers du commit, et la CI rejoue les trois.

## Travailler

- `develop` est la branche par défaut. Une tâche = une branche `feature/*`, fusionnée par pull request après une relecture.
- `main` ne reçoit que ce qui est démontrable, par pull request depuis `develop`.
- `api/.env` et `db/data/` restent sur votre machine. Pour repartir d'une base vide : fermez le conteneur, supprimez `db/data/`, rouvrez-le. C'est nécessaire après tout changement de `db/init/`, qui n'est joué que sur une base vide.
- Le dev container ne crée `api/.env` que s'il n'existe pas. Quand `api/.env.example` gagne une variable, recopiez-la dans votre `api/.env` : sans `DATA_AI_URL`, par exemple, le geste 1 répond 502.
