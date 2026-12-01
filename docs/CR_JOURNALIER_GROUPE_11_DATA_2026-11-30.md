# YAMA × Givaudan — Compte rendu journalier de l'équipe Data/IA (Groupe 11)

**Date :** lundi 30 novembre 2026
**Projet :** YAMA — plateforme de commande d'arômes et de parfums guidée par l'IA (HETIC × Givaudan AI Innovation Challenge)
**Équipe rédactrice :** équipe Data/IA du groupe 11
**Nature du document :** compte rendu de la partie Data/IA : données olfactives, fiches matières, modèle de langage, cache des réponses, décisions d'architecture et qualité
**Périmètre :** travaux intégrés à la branche `develop` le 30 novembre 2026, vérifiés dans le dépôt [Hackathon-Givaudan/hackathon-app](https://github.com/Hackathon-Givaudan/hackathon-app). Les travaux antérieurs sont signalés comme tels. Heures en heure de Paris.

> **Deux règles guident la partie Data/IA.** Une fiche matière n'affiche que ce qu'une source confirme ; un fait déduit reste hors de la fiche. Le guide ne dit rien que la marque n'a pas dit : une étiquette proposée par le modèle n'est gardée que si la marque a employé un mot de la même famille.

## 1. Contexte et objectifs

YAMA aide une marque à traduire ses envies (un lieu, un moment, une émotion) en notes olfactives ou aromatiques, puis en une formule de référence qu'un conseiller Givaudan valide. La partie Data/IA fournit :

- le **référentiel** : 20 parfums et 20 arômes de référence fictifs, les étiquettes qui les décrivent et les axes olfactifs des notes ;
- les **fiches matières** : origine, obtention, accords et vigilance de chaque note, sources à l'appui ;
- la **lecture des envies** par un modèle de langage local, `mistral:7b`, limité à une liste fermée d'étiquettes ;
- depuis le 30 novembre, un **cache** des réponses du modèle, pour servir la démonstration en ligne sans carte graphique.

**Échéances :** démonstration le jeudi 3 décembre ; lien public du 3 au 31 décembre (ADR 0015) ; tag `m3` (ticket [#122](https://github.com/Hackathon-Givaudan/hackathon-app/issues/122), ouvert).

## 2. Synthèse opérationnelle

La journée a porté sur trois chantiers : compléter les fiches des notes qui apparaissent dans la démonstration, rendre la lecture du modèle disponible en ligne grâce à un cache, et trancher les décisions d'architecture encore ouvertes sur le modèle.

| Chantier                                                             | État au 30/11 au soir | Résultat vérifié                                                                                                                                                   |
| -------------------------------------------------------------------- | --------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Fiches des notes du scénario de démonstration                        | **FUSIONNÉ**          | 6 fiches ajoutées (72 → 78) ; les deux kits principaux décrits dans [#136](https://github.com/Hackathon-Givaudan/hackathon-app/issues/136) ont toutes leurs fiches |
| Cache des réponses du modèle                                         | **FUSIONNÉ**          | 245 lectures de `mistral:7b`, générées par script ; relecture favorable du Product                                                                                 |
| Mesure de l'apport du modèle                                         | **FUSIONNÉ**          | sur les phrases de démonstration : 0 lecture changée sur 37, 1 kit changé sur 208                                                                                  |
| Relecture des ADR 0007 et 0008                                       | **FUSIONNÉ**          | deux ADR acceptées ; l'ADR 0008 renvoie à l'ADR 0015 pour la production                                                                                            |
| Compteur de couverture des fiches                                    | **FUSIONNÉ**          | 44 des 78 notes de parfum ont une fiche ; un test vérifie ce chiffre                                                                                               |
| Source citée une seule fois sur une fiche                            | **EN REVUE**          | PR [#157](https://github.com/Hackathon-Givaudan/hackathon-app/pull/157) ouverte                                                                                    |
| Correspondances « même matière » (menthe, musc, sauge, coco, mousse) | **IDENTIFIÉ**         | relevées dans les données ; pas encore de ticket                                                                                                                   |
| Adjectifs de finale en bouche présentés comme des notes d'arôme      | **QUESTION OUVERTE**  | à soumettre au Product et à la Tech                                                                                                                                |

**Important :** « fusionné » signifie que le travail est intégré à `develop` et que la CI a réussi. Les valeurs estimées (axes, accords) restent à valider par un parfumeur.

## 3. État d'avancement global

| Domaine              | Avant le 30/11                                                                                                                                  | Le 30/11                                                             | Reste ouvert                                      |
| -------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------- | ------------------------------------------------- |
| Référentiel de notes | 72 fiches reprises du moteur Data V3 (`feature/data-ia-v3`) ; axes des 78 notes de parfum                                                       | +6 fiches ; conventions `usage` et `durable` documentées             | 34 notes de parfum et 36 notes d'arôme sans fiche |
| Lecture des envies   | `mistral:7b` local par défaut, repli sans modèle                                                                                                | servie depuis un cache ; source de chaque lecture affichée à l'écran | phrases hors scénario lues sans modèle            |
| Évaluation           | V1 contre V2 sur 30 cas (livrable du 13/11) ; spike sans carte graphique ([#50](https://github.com/Hackathon-Givaudan/hackathon-app/issues/50)) | mesure de l'apport du modèle le long du parcours                     | jugement du Product sur un jeu d'envies           |
| Architecture         | ADR 0007 et 0008 « proposées » depuis le 10/11                                                                                                  | 0007 et 0008 acceptées ; ADR 0015 (cache) et 0016 (nom de domaine)   | —                                                 |

## 4. Travaux techniques du 30 novembre

Sur les 22 pull requests fusionnées le 30 novembre (21 dans `develop`, et la livraison de `develop` vers `main`, [#146](https://github.com/Hackathon-Givaudan/hackathon-app/pull/146)), 12 relèvent du périmètre Data/IA :

| Heure | PR                                                                   | Ticket                                                                 | Objet                                                           |
| ----- | -------------------------------------------------------------------- | ---------------------------------------------------------------------- | --------------------------------------------------------------- |
| 11:35 | [#128](https://github.com/Hackathon-Givaudan/hackathon-app/pull/128) | [#115](https://github.com/Hackathon-Givaudan/hackathon-app/issues/115) | fiches Ozone et Feuille de figuier                              |
| 12:38 | [#134](https://github.com/Hackathon-Givaudan/hackathon-app/pull/134) | [#130](https://github.com/Hackathon-Givaudan/hackathon-app/issues/130) | fiches Menthe aquatique et Bois flotté                          |
| 13:43 | [#137](https://github.com/Hackathon-Givaudan/hackathon-app/pull/137) | [#113](https://github.com/Hackathon-Givaudan/hackathon-app/issues/113) | lecture du cache avant tout appel au modèle, ADR 0015           |
| 13:43 | [#140](https://github.com/Hackathon-Givaudan/hackathon-app/pull/140) | [#139](https://github.com/Hackathon-Givaudan/hackathon-app/issues/139) | une note et sa variante ne sont plus proposées dans le même kit |
| 14:51 | [#141](https://github.com/Hackathon-Givaudan/hackathon-app/pull/141) | [#114](https://github.com/Hackathon-Givaudan/hackathon-app/issues/114) | script de remplissage et cache rempli par `mistral:7b`          |
| 14:51 | [#142](https://github.com/Hackathon-Givaudan/hackathon-app/pull/142) | —                                                                      | compteur de couverture des fiches, testé contre les données     |
| 15:44 | [#145](https://github.com/Hackathon-Givaudan/hackathon-app/pull/145) | [#144](https://github.com/Hackathon-Givaudan/hackathon-app/issues/144) | mesure de ce que le modèle change au parcours                   |
| 15:44 | [#150](https://github.com/Hackathon-Givaudan/hackathon-app/pull/150) | [#116](https://github.com/Hackathon-Givaudan/hackathon-app/issues/116) | ADR 0007 et 0008 acceptées après relecture Data                 |
| 15:49 | [#151](https://github.com/Hackathon-Givaudan/hackathon-app/pull/151) | [#136](https://github.com/Hackathon-Givaudan/hackathon-app/issues/136) | fiche Menthe verte (kit arôme)                                  |
| 16:02 | [#153](https://github.com/Hackathon-Givaudan/hackathon-app/pull/153) | [#152](https://github.com/Hackathon-Givaudan/hackathon-app/issues/152) | l'ADR 0003 renvoie à l'ADR 0008                                 |
| 20:01 | [#155](https://github.com/Hackathon-Givaudan/hackathon-app/pull/155) | [#136](https://github.com/Hackathon-Givaudan/hackathon-app/issues/136) | fiche Lait de figue (kit parfum)                                |
| 20:01 | [#154](https://github.com/Hackathon-Givaudan/hackathon-app/pull/154) | [#123](https://github.com/Hackathon-Givaudan/hackathon-app/issues/123) | README : lien public et effet du cache                          |

Trois autres PR fusionnées le même jour touchent la donnée sans relever du périmètre Data/IA : l'origine de chaque lecture (`cache`, `direct`, `sans_modele`) entre dans le contrat ([#127](https://github.com/Hackathon-Givaudan/hackathon-app/pull/127)), dans le service et le brief enregistré ([#131](https://github.com/Hackathon-Givaudan/hackathon-app/pull/131)), puis à l'écran, avec les phrases de démonstration proposées près du champ ([#138](https://github.com/Hackathon-Givaudan/hackathon-app/pull/138)).

## 5. Collecte, structuration et enrichissement des données olfactives

**Le scénario de démonstration comme point de départ.** Le Product a publié le scénario dans [#120](https://github.com/Hackathon-Givaudan/hackathon-app/issues/120) : 16 phrases pour un parfum solide, 15 pour une boisson protéinée. Passées dans le service, ces phrases ont permis de relever les notes des kits qui n'avaient pas de fiche. Les fiches du jour couvrent celles des deux parcours principaux.

| Indicateur                                                       | Début de journée | Fin de journée                                                                                                                 |
| ---------------------------------------------------------------- | ---------------- | ------------------------------------------------------------------------------------------------------------------------------ |
| Fiches matières (`notes_atelier.json`)                           | 72               | **78**                                                                                                                         |
| Notes de parfum couvertes par une fiche                          | 39 / 78          | **44 / 78**                                                                                                                    |
| Notes d'arôme couvertes par une fiche                            | non mesuré       | 21 / 57 ; parmi les 36 notes non couvertes, 16 sont des adjectifs de finale en bouche qu'une fiche matière ne peut pas couvrir |
| Phrases de démonstration au format machine (`phrases_demo.json`) | —                | 31 phrases du Product, plus les ouvertures et le parcours joué                                                                 |

**Structure des données.** Chaque fiche garde le même jeu de 40 clés (plus 10 pour l'image), dans le même ordre. Deux conventions sont désormais documentées dans `ia/README.md` :

- `usage` vaut `parfum`, `arome` ou `les_deux`. La valeur `arome`, prévue par le dictionnaire des données de la V3, est utilisée pour la première fois avec la Menthe verte.
- `durable` vaut `null` quand aucune source ne documente ce point : une absence de vigilance n'est pas présentée comme une garantie de durabilité.

**Axes olfactifs.** `ia/data/axes_notes.csv` donne la fraîcheur et la chaleur des 78 notes de parfum. Une ligne passe de « estimation » à « fiche » quand la fiche existe, avec les mêmes valeurs. Les axes du lait de figue (fraîcheur 1, chaleur 3) n'ont pas changé : ils servent aux deux versions de la formule Figuier (PR [#105](https://github.com/Hackathon-Givaudan/hackathon-app/pull/105), ouverte), dont la plus chaude met en avant la coco et le lait de figue.

**Consolidation du référentiel.** Cinq anciennes PR Data (#69, #79, #100, #103, #108) ont été fermées sans fusion le 30 novembre. Elles visaient la branche `v2`, qui n'est plus utilisée, ou apportaient des fiches déjà présentes dans le référentiel. Le service lit désormais un seul fichier de fiches, `ia/data/notes_atelier.json`, ce qui évite les doublons. Le contenu de ces PR reste disponible sur leurs branches.

## 6. Documentation des fiches et traçabilité des sources

| Fiche                       | PR   | Nature                   | Source principale                                                | Point de vigilance documenté                                                                 |
| --------------------------- | ---- | ------------------------ | ---------------------------------------------------------------- | -------------------------------------------------------------------------------------------- |
| Ozone (accord)              | #128 | accord de synthèse       | PREMIERE PEAU, glossaire                                         | hélional restreint par l'IFRA (standard 059)                                                 |
| Feuille de figuier (accord) | #128 | accord de synthèse       | PREMIERE PEAU, glossaire                                         | absolue interdite par l'IFRA (standard 142)                                                  |
| Menthe aquatique            | #134 | huile essentielle        | Wikipédia (fr)                                                   | aucune vigilance documentée ; l'usage en parfumerie est indiqué comme une proposition        |
| Bois flotté (accord)        | #134 | accord de synthèse       | PREMIERE PEAU, glossaire                                         | OTNE restreint par l'IFRA (standard 068) : un plafond de concentration, pas une interdiction |
| Menthe verte                | #151 | huile essentielle, arôme | Wikipédia (fr) ; 21 CFR 182.20 pour l'usage alimentaire          | aucune vigilance documentée ; origine provisoire, non affichée                               |
| Lait de figue (accord)      | #155 | accord de synthèse       | Experimental Perfume Club, article d'une parfumeuse (17/09/2024) | aucune vigilance documentée ; distinct des fiches Figue et Feuille de figuier                |

**Règles appliquées :**

- **Les restrictions IFRA citées renvoient au standard publié.** Une restriction annoncée pour le cashmeran, que les standards consultés ne confirmaient pas, a été retirée avant la fusion.
- **Une source isolée ne suffit pas à confirmer un fait.** L'origine de la Menthe verte ne repose que sur Wikipédia : elle porte le statut « provisoire » et n'est pas affichée sur la fiche, ce qu'un test vérifie.
- **Pas de reprise entre fiches voisines.** Aucune information des fiches Figue et Feuille de figuier (latex, interdiction IFRA de l'absolue) n'a été reprise pour le Lait de figue sans source propre.
- **Les estimations restent signalées.** Les axes et les accords portent le statut « estimation » ou « proposition » de l'équipe Data.
- **Définir avant de documenter.** « Lait de figue » était un descripteur libre d'une référence fictive. La fiche a été écrite après la définition du Product : une facette lactée de la figue, recréée par un accord de lactones et de stémone.

## 7. Intelligence artificielle : `mistral:7b`

Le service `ia/` (Python, FastAPI) est le seul à appeler le modèle (ADR 0010). `pick_tags`, dans `ia/app/llm.py`, demande au modèle de choisir jusqu'à 5 étiquettes dans une liste fermée, à température 0, avec un délai maximal de 20 s. Une étiquette hors du référentiel est écartée.

```mermaid
flowchart LR
  A["Phrase de la marque"] --> B["Mots écrits<br/>règle sans modèle"]
  A --> C{"pick_tags"}
  C -->|"1. clé trouvée"| D["Cache<br/>cache_modele.json"]
  C -->|"2. AI_BASE_URL défini"| E["mistral:7b en direct"]
  C -->|"3. sinon"| F["Aucune lecture"]
  D --> G["Étiquettes du référentiel<br/>liste fermée"]
  E --> G
  B --> H["Guide : garde une étiquette<br/>si la marque a dit un mot de sa famille"]
  G --> H
  H --> I["Kit de 6 notes<br/>et leurs fiches"]
```

| Mesure                                                                        | Résultat                               | Source                                                                     |
| ----------------------------------------------------------------------------- | -------------------------------------- | -------------------------------------------------------------------------- |
| Envies bien traduites, Mac M3 Pro (10/11)                                     | 9 / 10 ; réponse la plus lente : 4,4 s | ADR 0008                                                                   |
| Textes absurdes refusés, après ajout d'un contrôle                            | 8 / 8                                  | `ia/README.md`                                                             |
| PC sans carte graphique, modèle de même taille (`qwen2.5:7b`)                 | 58 s médian, pour un seuil de 5 s      | spike [#50](https://github.com/Hackathon-Givaudan/hackathon-app/issues/50) |
| Lectures du guide changées par le modèle, 37 phrases de démonstration (30/11) | 0 / 37                                 | PR #145                                                                    |
| Kits changés, 208 briefs composés par ces phrases (30/11)                     | 1 / 208                                | PR #145                                                                    |
| Kits changés, 15 envies libres envoyées d'un bloc (30/11)                     | 8 / 15                                 | PR #145                                                                    |

**Lecture des résultats.** Sur les phrases du scénario, la lecture du modèle modifie très peu le parcours guidé : la règle qui ne retient que les mots de la marque capte déjà l'essentiel de ce que le modèle propose. Sur des envies libres envoyées d'un bloc, elle change plus de la moitié des kits mesurés. Ce cas n'est plus exposé à l'écran (ticket [#143](https://github.com/Hackathon-Givaudan/hackathon-app/issues/143), ouvert). Ces mesures portent sur le scénario de démonstration et sur 15 envies écrites par l'équipe : elles ne préjugent pas d'autres usages. La mesure et sa limite sont documentées dans le README.

## 8. Génération automatique et gestion du cache

Le serveur de production n'a pas de carte graphique. L'ADR 0015 retient un cache : les réponses du vrai modèle, calculées à l'avance pour les phrases de la démonstration, servies depuis un fichier versionné.

```mermaid
flowchart LR
  P["Scénario du Product<br/>#120"] --> J["phrases_demo.json<br/>31 phrases + ouvertures"]
  J --> S["fill_cache.py<br/>phrases, puis briefs composés comme à l'écran"]
  S --> M["ask_model<br/>mistral:7b, température 0"]
  M --> K["cache_key<br/>SHA-256 du modèle et du prompt complet"]
  K --> C["cache_modele.json<br/>245 lectures"]
  C --> R["Relecture du Product<br/>dans la PR #141"]
```

| Élément              | Valeur                                                                                                                                                |
| -------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------- |
| Fichier              | `ia/data/cache_modele.json` : modèle `mistral:7b`, version de prompt `2b0ef5e5196a`, généré le 30/11/2026                                             |
| Contenu              | 245 lectures, soit 37 phrases et 208 briefs ; 6 lectures sans étiquette                                                                               |
| Clé                  | empreinte SHA-256 du nom du modèle et du prompt complet, liste d'étiquettes comprise : changer de modèle, de prompt ou de référentiel invalide la clé |
| Génération           | `python -m scripts.fill_cache` réécrit le fichier en entier et ne redemande pas une lecture déjà connue ; le fichier n'est jamais modifié à la main   |
| Tests                | 7 fonctions de test dans `test_fill_cache.py`, 15 dans `test_llm.py`                                                                                  |
| Relecture du Product | favorable : aucune idée retenue que la marque n'a pas exprimée (commentaire sur #141)                                                                 |

## 9. Architecture et décisions

| ADR  | Décision                                        | Statut au 30/11         | Changement du jour                                            |
| ---- | ----------------------------------------------- | ----------------------- | ------------------------------------------------------------- |
| 0003 | API compatible OpenAI, Ollama en local          | acceptée                | complétée par 0008 (#153)                                     |
| 0007 | service Data/IA en Python et FastAPI            | **acceptée**            | relue par la Data (#150)                                      |
| 0008 | `mistral:7b` comme modèle local par défaut      | **acceptée**            | relue par la Data, complétée par 0015 (#150)                  |
| 0010 | seul le service `ia/` appelle le modèle         | acceptée                | respectée par le cache : `llm.py` reste le seul point d'accès |
| 0015 | en production, réponses servies depuis un cache | **acceptée** (nouvelle) | ajoutée avec #137                                             |
| 0016 | lien public sur un nom de domaine enregistré    | **acceptée** (nouvelle) | ajoutée avec #149                                             |

La relecture Data (#150) laisse deux remarques ouvertes sur l'ADR 0008. La vitesse n'a été mesurée que sur Mac : la clause « à revoir si une machine dépasse 5 s » est probablement atteinte sur un poste sans carte graphique, mais `mistral:7b` n'y a pas été mesuré. Et le jeu d'envies n'a pas encore été jugé par le Product.

## 10. Qualité des données, tests et validation

**Résultats de l'équipe Data/IA (contrôles locaux) :**

| Contrôle                                                | Résultat                                                                                      |
| ------------------------------------------------------- | --------------------------------------------------------------------------------------------- |
| Tests Python du service `ia/` sur `develop` (`c9c3e43`) | **110 tests réussis** (104 fonctions de test, dont certaines paramétrées)                     |
| Garde de documentation (#142)                           | le README et la page « À propos » doivent afficher la couverture réelle, sinon le test échoue |
| Garde des deux versions                                 | `test_deux_versions.py` : axes complets et cohérents avec les fiches                          |
| Fiches existantes inchangées lors d'un ajout            | vérifié pour #134, #151 et #155                                                               |
| Prettier, ESLint, build                                 | réussis localement pour #134, #151 et #155                                                    |

**Résultats globaux du dépôt (intégration continue) :**

| Contrôle                                                     | Résultat                                               |
| ------------------------------------------------------------ | ------------------------------------------------------ |
| Exécutions de la CI GitHub Actions le 30/11, toutes branches | **55, toutes réussies**                                |
| Dont exécutions sur `develop`                                | 26, toutes réussies ; la dernière (`c9c3e43`) a réussi |

La CI lance les tests Python (`tests-ia`) et les contrôles de qualité (`qualite` : lint, format, build) sur chaque pull request et sur chaque push vers `main` et `develop`.

Les fonctions de test de `ia/tests/` se répartissent ainsi : session 21, notes 18, modèle (`llm`) 15, formule 13, fiches 10, potentiel 9, cache 7, deux versions 5, routes 5, documentation 1.

## 11. Indicateurs chiffrés

| Indicateur                                       | Périmètre Data/IA                                                              | Tout le dépôt       |
| ------------------------------------------------ | ------------------------------------------------------------------------------ | ------------------- |
| PR fusionnées le 30/11                           | 12                                                                             | 22                  |
| Tickets fermés le 30/11                          | 11 : #50, #113, #114, #115, #116, #130, #136, #139, #144, #147 (doublon), #152 | 36                  |
| Fiches matières                                  | 78 (+6)                                                                        | —                   |
| Couverture des notes de parfum                   | 44 / 78 (+5)                                                                   | —                   |
| Lectures du cache                                | 245, dont 6 sans étiquette                                                     | —                   |
| Effet du modèle sur le parcours de démonstration | 0 / 37 lectures, 1 / 208 kits                                                  | —                   |
| ADR acceptées dans la journée                    | 4 (0007, 0008, 0015, 0016)                                                     | —                   |
| Tests Python (local)                             | 110 réussis                                                                    | —                   |
| Exécutions de la CI                              | —                                                                              | 55, aucune en échec |

## 12. Suivi des tickets, commits et pull requests

**Tickets du périmètre Data/IA :**

| Ticket                                                                                                                                         | Objet                                                    | État au 30/11 au soir                                                                     |
| ---------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------- | ----------------------------------------------------------------------------------------- |
| [#115](https://github.com/Hackathon-Givaudan/hackathon-app/issues/115)                                                                         | notes du parcours sans fiche (ozone, feuille de figuier) | fermé (#128)                                                                              |
| [#130](https://github.com/Hackathon-Givaudan/hackathon-app/issues/130)                                                                         | menthe aquatique, bois flotté                            | fermé après la fusion de #134                                                             |
| [#136](https://github.com/Hackathon-Givaudan/hackathon-app/issues/136)                                                                         | lait de figue, menthe verte                              | fermé (#151, #155)                                                                        |
| [#147](https://github.com/Hackathon-Givaudan/hackathon-app/issues/147)                                                                         | qualification du lait de figue                           | fermé comme doublon de #136, contenu repris dans #136                                     |
| [#113](https://github.com/Hackathon-Givaudan/hackathon-app/issues/113), [#114](https://github.com/Hackathon-Givaudan/hackathon-app/issues/114) | cache et remplissage                                     | fermés (#137, #141)                                                                       |
| [#116](https://github.com/Hackathon-Givaudan/hackathon-app/issues/116)                                                                         | relecture des ADR 0007 et 0008                           | fermé (#150)                                                                              |
| [#139](https://github.com/Hackathon-Givaudan/hackathon-app/issues/139), [#144](https://github.com/Hackathon-Givaudan/hackathon-app/issues/144) | variantes dans un kit ; apport du modèle                 | fermés (#140, #145)                                                                       |
| [#152](https://github.com/Hackathon-Givaudan/hackathon-app/issues/152)                                                                         | renvoi de l'ADR 0003 vers l'ADR 0008                     | fermé (#153)                                                                              |
| [#50](https://github.com/Hackathon-Givaudan/hackathon-app/issues/50)                                                                           | spike du modèle sur PC sans carte graphique (10/11)      | fermé                                                                                     |
| [#156](https://github.com/Hackathon-Givaudan/hackathon-app/issues/156)                                                                         | citer une seule fois la source d'une fiche               | ouvert ; PR [#157](https://github.com/Hackathon-Givaudan/hackathon-app/pull/157) en revue |
| [#120](https://github.com/Hackathon-Givaudan/hackathon-app/issues/120)                                                                         | scénario de démonstration et ses phrases                 | ouvert                                                                                    |
| [#143](https://github.com/Hackathon-Givaudan/hackathon-app/issues/143)                                                                         | brief collé en texte libre                               | ouvert                                                                                    |
| [#54](https://github.com/Hackathon-Givaudan/hackathon-app/issues/54)                                                                           | profils Scento                                           | ouvert                                                                                    |

**Commits de référence sur `develop` :**

- **Fiches :** `dfb2080` (#128), `b94de3d` (#134), `2d5b0ed` (#151), `5e5752d` (#155).
- **Cache :** `674c16e` (#137), `af94e02` (#141).
- **ADR :** `462a58e` (#150), `f5a8036` (#153).

## 13. Difficultés rencontrées et solutions

| Difficulté                                                                                      | Solution                                                                                                                   |
| ----------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------- |
| « Lait de figue », un descripteur libre sans source                                             | définition demandée au Product, puis fiche appuyée sur une source publique ; deux tickets regroupés en un (#147 dans #136) |
| Une restriction IFRA citée sans standard à l'appui (cashmeran)                                  | vérification dans les standards publiés ; affirmation retirée, celle de l'OTNE conservée avec son plafond                  |
| Le terme « mentholé » pouvait laisser croire à la présence de menthol                           | formulations « menthacée » et « menthée »                                                                                  |
| L'exécution directe du modèle sur le serveur sans GPU n'a pas été retenue pour la démonstration | cache des réponses du vrai modèle (ADR 0015)                                                                               |
| Le modèle modifie peu le parcours guidé                                                         | mesure publiée, avec ses limites, dans le README                                                                           |
| « menthe » et « menthe verte » proposées dans le même kit                                       | une note et sa variante ne sont plus proposées ensemble (#140)                                                             |
| Une URL de source répétée sur une fiche                                                         | correction en revue (#157)                                                                                                 |
| Image complète du dev container non construite (dépôt Debian en erreur 403)                     | contrôles relancés dans l'image Node 24 sur laquelle elle repose                                                           |

## 14. Limites actuelles et risques

- **Couverture du cache.** Seules les phrases prévues reçoivent la lecture du modèle ; une faute de frappe fait sortir du cache. Les « réponses rapides » et les exemples « Besoin d'inspiration ? » ne sont pas encore en cache, alors qu'ils seront sans doute utilisés en premier lors de la démonstration (remarque du Product sur #141).
- **Couverture des fiches.** 34 notes de parfum et 36 notes d'arôme n'ont pas de fiche. Parmi les notes d'arôme, 16 sont des adjectifs de finale en bouche (« acidulée », « fraîche »…) qu'une fiche matière ne peut pas couvrir.
- **Correspondances non exploitées.** Cinq notes ont une fiche sous un autre nom, déclarée « même matière » dans `axes_notes.csv` (menthe, musc, sauge, coco, mousse), mais l'API ne lit pas encore ces correspondances.
- **Sources.** Plusieurs fiches s'appuient principalement sur Wikipédia. Les bases botaniques et normatives consultées (Kew POWO, ISO 3033) ont refusé l'accès automatique et n'ont pas pu compléter ces sources. L'origine indiquée pour la Menthe aquatique correspond à l'aire naturelle de la plante plutôt qu'à des zones de production, comme le demande le dictionnaire des données.
- **Estimations.** Les axes, les accords et les ambiances restent des estimations de l'équipe Data, non validées par un parfumeur.
- **Références fictives.** Les 40 références sont des données de démonstration rédigées par le Product, pas des formules Givaudan.

## 15. Prochaines étapes proposées

Ces pistes sont des propositions de l'équipe Data/IA. Leur ordre et leur périmètre restent à arbitrer avec le Product et la Tech.

1. Finaliser la revue de [#157](https://github.com/Hackathon-Givaudan/hackathon-app/pull/157) (source citée une seule fois).
2. Étendre le cache aux réponses rapides et aux exemples d'inspiration, puis relancer `fill_cache.py`.
3. Ouvrir un ticket pour les correspondances « même matière », la menthe restant soumise à la confirmation du Product.
4. Soumettre au Product et à la Tech la question des adjectifs de finale en bouche.
5. Prioriser les fiches restantes selon le parcours présenté jeudi, et traiter à part l'origine de la Menthe aquatique.
6. Faire juger par le Product un jeu d'envies, pour lever la dernière réserve de l'ADR 0008.
7. Contribuer à la préparation du tag `m3` (#122) et de la démonstration du 3 décembre.

---

## Méthode et limites de vérification

**Sources techniques utilisées :**

- historique Git de `origin/develop`, état au commit `c9c3e43` (30/11, 20:01) ;
- API GitHub du dépôt : pull requests, tickets, commentaires et exécutions de la CI ;
- contenu des fichiers à cet état : `ia/data/notes_atelier.json`, `ia/data/axes_notes.csv`, `ia/data/cache_modele.json`, `ia/data/phrases_demo.json`, `ia/app/llm.py`, `ia/scripts/fill_cache.py`, `ia/README.md`, `docs/adr/` ;
- exécution locale des tests Python sur un instantané de `develop` (`git archive`).

**Méthode de comptage :**

- Heures et dates en heure de Paris.
- « Périmètre Data/IA » : les PR et tickets qui touchent `ia/`, les données, les fiches, le cache ou les ADR du modèle. Les autres chiffres portent sur l'ensemble du dépôt.
- Couverture des notes : même calcul que le test de documentation (#142), appliqué aux notes des références de parfum et d'arôme.

**Limites de vérification :**

- La machine et les conditions dans lesquelles `mistral:7b` a produit le cache ne sont pas consignées dans le dépôt.
- Une des sources publiques citées par le Product pour le lait de figue (Nose Paris) n'a pas pu être consultée : accès refusé aux outils.
- Le fonctionnement du lien public n'a pas été testé pour ce compte rendu.
- Les mesures de vitesse du modèle proviennent des ADR et du spike, et n'ont pas été rejouées.
