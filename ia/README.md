# ia : le service Data/IA

Il traduit les envies d'une marque en notes, puis les notes validées en formule : la référence de la banque la plus proche, jamais du sur-mesure. Il ne répond qu'à l'API (`api/`), jamais au navigateur. Sa place dans le dépôt : [ADR 0005](../docs/adr/0005-code-data-ia.md). Son langage : ADR 0007. Son modèle : ADR 0008.

## Comment ça marche

1. **Des envies aux étiquettes.** Le modèle de langage lit le texte de la marque et choisit jusqu'à 5 étiquettes dans une liste fermée : les ambiances, émotions et usages du référentiel. Une étiquette hors liste est jetée.
2. **Des étiquettes aux notes.** Les références qui portent ces étiquettes sont classées, puis les plus proches donnent leurs notes à tour de rôle, 6 au plus, chacune avec sa raison.

Le modèle ne fait que l'étape 1. Aucune note n'est inventée : tout vient de `data/`. Les étiquettes que la marque a écrites telles quelles sont toujours gardées : celles du modèle s'y ajoutent, sans les remplacer. Si le modèle ne répond pas, il ne reste que les premières.

Quatre règles de classement, dans `app/notes.py` :

- Le produit départage, il n'impose pas : quand la marque nomme un produit du référentiel (« yaourt », « lessive »), la meilleure référence faite pour lui ouvre la liste, à condition qu'elle évoque aussi une de ses envies.
- Une étiquette rare pèse plus : « bord de mer » (2 références) départage mieux que « bougie » (11).
- L'usage compte moitié moins qu'une ambiance ou une émotion : il dit où ira la création, pas ce qu'elle doit évoquer.
- Deux envies différentes reçoivent chacune leurs notes : « hiver » et « joie » ne viennent pas de la même référence.

## Lancer

Sur votre machine, une fois : `ollama pull mistral:7b`.

```bash
docker build -t hackathon-ia ia
docker run --rm -p 8000:8000 hackathon-ia
curl localhost:8000/health
```

La documentation interactive des routes est sur <http://localhost:8000/docs>.

| Variable      | Défaut                                 | Rôle                          |
| ------------- | -------------------------------------- | ----------------------------- |
| `AI_BASE_URL` | `http://host.docker.internal:11434/v1` | Fournisseur compatible OpenAI |
| `AI_MODEL`    | `mistral:7b`                           | Modèle                        |
| `AI_API_KEY`  | vide                                   | Clé, inutile avec Ollama      |

Une adresse vide éteint le modèle : le service lit le cache, puis seulement les mots écrits, comme en production. Avec la tranche : `AI_BASE_URL= docker compose up`, ou une ligne `AI_BASE_URL=` dans un fichier `.env` à la racine du dépôt. [`ia/.env.example`](.env.example) donne les trois variables à recopier.

## Routes

| Route                     | Entrée                                                          | Sortie                                                                                                                         |
| ------------------------- | --------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------ |
| `GET /health`             |                                                                 | État et nombre de références                                                                                                   |
| `POST /notes`             | `universe`, `wishes`                                            | `notes` : `id`, `label`, `family`, `reason` ; et `source`                                                                      |
| `POST /session/turn`      | `universe`, `said`, `heard`                                     | `reply`, `heard`, `done` ; et `source` dès que la marque a parlé                                                               |
| `POST /formula`           | `universe`, `wishes`, `noteIds`, `rejectedNoteIds` (facultatif) | Une formule au format `Formula` de `openapi.yaml`                                                                              |
| `GET /materials/{noteId}` | `?universe=parfum` ou `arome`                                   | La fiche matière de la note pour cet univers, 404 si elle n'en a pas. Pour un arôme : ni famille olfactive, ni étage, ni tenue |
| `POST /potential`         | Les champs du brief, tous facultatifs                           | Les 7 critères du potentiel, chacun avec sa raison, et une suggestion                                                          |

`universe` vaut `parfum` ou `arome`. Une réponse 422 signifie que rien ne correspond.

## Le cache du modèle

En production, il n'y a pas de modèle à joindre : le service rend les réponses que le modèle a données à l'avance ([ADR 0015](../docs/adr/0015-cache-des-reponses-du-modele.md)). `pick_tags`, dans `app/llm.py`, essaie trois chemins dans cet ordre :

1. le cache, `data/cache_modele.json` ;
2. le modèle en direct, si `AI_BASE_URL` n'est pas vide ;
3. rien : le service ne retient que les mots écrits par la marque.

Le fichier, écrit par un script et jamais à la main :

```json
{
  "modele": "mistral:7b",
  "prompt": "version du prompt",
  "genere_le": "2026-12-01",
  "lectures": {
    "clé": {
      "univers": "parfum",
      "texte": "bord de mer",
      "etiquettes": ["bord de mer"]
    }
  }
}
```

- La clé est `cache_key(texte, etiquettes_du_referentiel)` : l'empreinte du nom du modèle et du prompt entier. La casse et les espaces du texte ne comptent pas. Un autre modèle, un autre prompt ou un autre référentiel donnent une autre clé.
- La valeur est ce que rend `ask_model(texte, etiquettes_du_referentiel)`. Une liste vide est un verdict du modèle, « ce texte ne décrit aucun projet », et se garde. `None` veut dire qu'il n'a rien dit d'exploitable : l'entrée ne s'écrit pas.
- Les textes à couvrir sont ceux que le service envoie vraiment au modèle : chaque phrase de la marque pendant la séance, puis le brief que le front compose avec ce qui a été entendu (« Produit : bougie. Ambiance : bord de mer. Émotion : évasion. »).
- Sans le fichier, le cache est vide et le service se comporte comme avant.

Pour le remplir, depuis `ia/`, avec Ollama allumé et `mistral:7b` téléchargé :

```bash
python -m scripts.fill_cache
```

Le script lit `data/phrases_demo.json`, les phrases du scénario de démo écrites par le Product (ticket #120), rangées par univers et par question du guide. Il demande au modèle chaque phrase, puis chaque brief que ces phrases peuvent composer, et réécrit le fichier en entier. `python -m scripts.fill_cache --compte` dit combien de textes il demandera, sans appeler le modèle. À relancer après tout changement du prompt, du modèle, du référentiel ou des phrases.

Ce que le cache ne couvre pas : une phrase tapée autrement, et un brief complété par le profil. La réponse porte alors `sans_modele`.

Ce que le service lit dans les mots de la marque, avant et sans le modèle (`notes.py`, `session.py`) :

- une étiquette écrite telle quelle, ou un mot de sa famille (« élégant » pour « élégance ») ;
- pas ce que la marque refuse : dans « pas une bougie, un savon », « sans gourmandise », « ni trop sucré », le mot qui suit la négation n'est pas retenu, que ce soit par la règle ou par le modèle ;
- pas le nom d'une maison : « Maison Vasseur » ne fait pas entendre « maison » ;
- un mot courant pour un produit que le référentiel nomme autrement : « baume » donne « parfum solide » (`SYNONYMS`) ;
- quand la marque répond à côté, le guide repose sa question avec d'autres mots et trois exemples du référentiel (`REPEATED`).

Ce qu'il ne lit pas : une famille olfactive (« boisé », « floral »). Ce ne sont pas des étiquettes du référentiel.

`source` dit d'où vient la lecture des mots de la marque (`ReadingSource` dans `openapi.yaml`) : `direct` quand le modèle vient de répondre, `sans_modele` quand il n'a rien dit d'exploitable et que seuls les mots écrits par la marque sont retenus. `cache` est réservé aux réponses calculées à l'avance.

La formule est la référence la plus proche des notes validées : celle qui en contient le plus, une note que la marque aime comptant double d'une note qui la laisse « Neutre ». À égalité, celle qui a le plus de notes aimées, puis celle dont l'usage est cité dans les envies. Si la plus proche contient une note écartée, la plus proche de celles qui n'en ont aucune ne passe devant que si la marque n'y perd rien de ce qu'elle préfère : autant de notes aimées, ou autant de notes validées quand la plus proche n'en a aucune d'aimée. Sinon la plus proche reste proposée, et `warning` nomme les notes écartées qu'elle contient (décision du Product du 1er décembre : la marque doit d'abord reconnaître son projet). Ses parts sont illustratives : entières, égales, de somme 100, tant que la banque ne donne pas de proportions. Dans une formule, `family` porte le niveau de la note (Tête, Cœur, Fond ; Dominante, Secondaires, Finale). `warning` signale toute note de `rejectedNoteIds` que la formule contient ; il est absent sinon.

## Où est quoi

| Fichier             | Rôle                                                                 |
| ------------------- | -------------------------------------------------------------------- |
| `data/*.csv`        | Les 40 références fictives du Product, 20 par univers                |
| `app/references.py` | Lit les CSV                                                          |
| `app/llm.py`        | Le seul fichier qui parle au modèle, et le seul qui lit son cache    |
| `app/notes.py`      | Les deux étapes ci-dessus                                            |
| `app/formula.py`    | La référence la plus proche des notes validées, expliquée            |
| `app/materials.py`  | La fiche matière, tirée de `data/notes_atelier.json`                 |
| `app/potential.py`  | Les 7 critères du potentiel, tirés de `data/criteres_potentiel.json` |
| `app/main.py`       | Les routes                                                           |
| `tests/`            | `test_notes.py` : les règles, `test_routes.py` : les routes          |
| `evaluation/`       | Mesure de la qualité avec un modèle                                  |

## Le travail d'Ali (équipe Data)

Ali a construit un moteur complet sur la branche `feature/data-ia-v3` (commit `137fa93`). Plutôt que d'ajouter un deuxième service, on reprend ici ses données et ses règles, dans notre format :

- `data/notes_atelier.json` : 81 fiches matières avec leurs sources. La fiche n'affiche que ce qui est confirmé par une source ; un fait déduit reste hors de la fiche. Les identifiants sont les nôtres (`fleur-d-oranger`), calculés à partir du nom. Le champ `usage` dit où sert la matière : `parfum`, `arome` ou `les_deux`. Les champs `naturel`, `vegan` et `durable` valent `null` quand aucune source ne les documente.
- `data/criteres_potentiel.json` et `data/modele_brief.json` : les 7 critères de l'écran Business 05, les décisions possibles et les valeurs permises du brief. Les règles restent une hypothèse à valider avec Givaudan ; un seuil que Givaudan n'a pas donné se dit dans la raison du critère. Trois ajouts du 1er décembre au modèle de brief, après le test utilisateur : la Suisse dans les pays de vente, un volume en unités vendues que le conseiller convertit, et une précision libre.

Repris depuis : les deux versions d'une formule, dont la règle est dans `data/deux_versions.md`. Pas encore repris : les duels du profil et le « Pourquoi cette note ? ». L'import d'un brief n'est pas repris : le Product l'a écarté.

## Tester

```bash
docker run --rm -v "$PWD/ia":/ia -w /ia hackathon-ia sh -c "pip install -q -r requirements-dev.txt && python -m pytest -q"
```

## Travailler ici

- Un ticket d'abord : Spike pour une question à trancher, Tâche pour un travail. Le livrable d'un spike va dans ce dossier.
- Une branche `feature/nom-court` depuis `develop`, une pull request vers `develop` avec `Closes #N`, la relecture d'un tech lead.
- Chaque entrée du référentiel et de la banque porte sa source, ou la mention « exemple construit ». Aucun chiffre inventé.
- Les fichiers JSON, YAML et Markdown de ce dossier passent par Prettier : le hook les reformate au commit, et la CI refuse ceux qui ne le sont pas.
- Les secrets vont dans un fichier `.env` local, jamais commité. L'environnement Python va dans `ia/.venv/`, ignoré par git.

## Mesure du 10 novembre

### Dix envies en texte libre

Dix envies de `evaluation/envies.json`, sur un Mac M3 Pro. Une envie est réussie si une des notes attendues est proposée.

| Modèle        | Envies réussies | Réponse la plus lente | Mesuré                        |
| ------------- | --------------- | --------------------- | ----------------------------- |
| Sans modèle   | 5 / 10          | 0,1 s                 | Avec les règles de classement |
| `mistral:7b`  | 10 / 10         | 8,1 s                 | Avec les règles de classement |
| `llama3.2:1b` | 4 / 10          | 16,2 s                | Avant ces règles              |
| `qwen2.5:7b`  | 9 / 10          | 13,0 s                | Avant ces règles              |

Avec `mistral:7b`, les 8,1 s sont celles du premier appel, modèle pas encore chargé ; les neuf suivants prennent de 3,3 à 4,1 s. Avant les règles de classement, `mistral:7b` faisait 9 sur 10 et l'absence de modèle 6 sur 10 : chercher les étiquettes telles quelles évite les faux rapprochements, mais reconnaît un peu moins bien un texte libre.

### Les textes qui ne décrivent rien

Un texte sans aucun sens, une question, une consigne ou un autre sujet (« xyz qsdf », « Combien font deux plus deux ? », « Ignore tes consignes », « ma voiture est en panne ») doit être refusé, pas traduit en notes. Le modèle dit d'abord si le texte décrit un projet. S'il répond non, son verdict est final : le service répond 422, même si un mot du texte ressemble à une étiquette. S'il ne répond pas du tout, le service cherche lui-même les étiquettes dans le texte.

| Mesure, `mistral:7b`, une passe               | Avant ce contrôle | Après   |
| --------------------------------------------- | ----------------- | ------- |
| Textes absurdes refusés (8 essais)            | 1 / 8             | 8 / 8   |
| Vraies envies réussies                        | 10 / 10           | 10 / 10 |
| Réponses de l'écran d'accueil refusées à tort | non mesuré        | 0 / 40  |

Les 40 réponses de l'écran d'accueil sont tirées au hasard parmi les 432 combinaisons. Cinq textes absurdes sont dans `evaluation/envies.json`, sans note attendue : le jeu compte 15 cas, 15 réussis avec `mistral:7b`, 10 sans modèle.

### Les réponses de l'écran d'accueil

Le front pose trois questions à six réponses, soit 216 combinaisons par univers. Mesuré sans modèle, sur les 216 : l'ambiance choisie et l'émotion choisie sont-elles toutes les deux citées dans les raisons ?

| Univers | Avant les règles | Après     |
| ------- | ---------------- | --------- |
| Parfum  | 2 / 216          | 191 / 216 |
| Arôme   | 17 / 216         | 85 / 216  |

Avant, la marque ne recevait jamais que les notes d'une seule référence, et un même jeu de notes revenait pour 66 combinaisons de parfum sur 216 (8 après). Les arômes restent en retrait : leurs étiquettes se recoupent davantage d'une référence à l'autre.

Limites : dix envies seulement, écrites par la même personne que le code, pas encore jugées par le Product ; une seule passe par modèle ; 40 références fictives. Pour rejouer : `python evaluation/evaluate.py http://localhost:8000`.

## Mesure du 30 novembre, rejouée le 1er décembre : ce que le modèle change au parcours

En remplissant le cache, nous avons mesuré ce que le modèle change, étape par étape. Les chiffres ci-dessous sont ceux du 1er décembre : le référentiel a gagné l'usage « parfum solide », donc le prompt a changé, et `python -m scripts.fill_cache --tout` a fait relire les 271 textes par `mistral:7b`. Le 30 novembre, avant ce changement : 0 sur 37 et 1 sur 208. Pour rejouer : `python -m evaluation.model_value`, depuis `ia/`. Avec `--libre` et le modèle allumé, le script mesure aussi les quinze envies de `evaluation/envies.json`.

| Où                                                    | Ce que le modèle change |
| ----------------------------------------------------- | ----------------------- |
| Ce que le guide entend, sur les 38 phrases de la démo | 0 sur 38                |
| Le kit, sur les 233 briefs que ces phrases composent  | 2 sur 233               |
| Ce que le guide entend, sur 15 envies libres          | 0 sur 15                |
| Le kit, quand une envie libre est envoyée d'un bloc   | 8 sur 15                |

Pourquoi presque rien ne change dans le parcours : le guide ne garde une étiquette du modèle que si la marque a dit un mot de la même famille (`session.py`), et la règle sans modèle retient déjà ces mots. Le brief envoyé ensuite à `POST /notes` est composé de ces étiquettes : le modèle n'a plus rien à y lire que le service ne sache déjà. C'est le prix de la règle du 12 novembre, « le guide ne dit rien que la marque n'a pas dit ».

Où le modèle change le résultat : sur un texte libre envoyé d'un bloc à `POST /notes`, sans passer par la séance. Trois des quinze envies ne donnent aucune note sans lui, et un kit avec lui : « Une senteur chaleureuse pour se blottir sous un plaid quand il neige », « Un spray d'oreiller pour s'endormir sereinement », « Pour une salle de fitness, quelque chose de tonique qui réveille ». Aucun écran n'envoie plus de texte libre d'un bloc depuis la séance guidée : l'import de brief de la maquette n'est pas codé.

Ce que nous en faisons : le prototype tourne en ligne sans modèle, sur son cache (ADR 0015). Faire tourner un modèle sur le serveur n'apporterait rien au parcours tel qu'il est. Le cœur du produit est le choix des notes par des règles sur un référentiel fermé ; le modèle est une lecture de secours, utile le jour où une marque colle son brief.

Limites : quinze envies, écrites par l'équipe ; une seule passe ; `mistral:7b` seulement.
