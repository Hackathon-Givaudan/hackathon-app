# Deux versions d'une formule : plus fraîche, plus chaude

Règle reprise du moteur de l'équipe Data (branche `feature/data-ia-v3`, `proposer_formule`), adaptée aux formules de `ia/`. Elle s'applique aux parfums (`parfums.csv`). Les arômes ne sont pas concernés pour l'instant.

## La règle

1. **Point de départ.** On part de toutes les notes de la formule. Les notes validées par la marque ne changent pas les versions (décision du Product du 30 novembre : parmi les seules notes validées, « les plus chaudes » pouvaient ne pas être chaudes du tout).
2. **Version A, plus fraîche.** On classe les notes par fraîcheur décroissante. Les 2 premières sont l'**accent** de la version A : elles passent en premier dans leur étage.
3. **Version B, plus chaude.** Même chose avec la chaleur : les 2 notes les plus chaudes sont l'accent de la version B.
4. **À égalité**, on départage par ordre alphabétique de l'identifiant de note (`note_id`). Le résultat est toujours le même.
5. **La pyramide reste la même.** Chaque note garde son étage (tête, cœur, fond).
6. **Pas de dosage.** Les proportions sont fixées par le parfumeur. Les deux versions changent l'accent, pas les parts.
7. **Si les deux accents sont identiques** (toutes les notes ont les mêmes axes), on le dit : une seule version est possible.
8. **Une version n'existe que si la formule a une note qui la porte** (décision du Product du 30 novembre). Une note est franchement fraîche, ou franchement chaude, à partir de 3 sur 5. Sans note chaude, il n'y a pas de version B : la formule n'a que sa version A, et on le dit. De même, sans note fraîche, il n'y a que la version B. Sur les 20 références : 11 ont deux versions, 7 n'ont que la plus fraîche, 2 n'ont que la plus chaude.

Exemple, `DEMO-F-012` (feuille de figuier, bergamote ; lait de figue ; cèdre, coco) :

- version A, plus fraîche : accent **bergamote** (5) et **feuille de figuier** (4) ;
- version B, plus chaude : **coco** et **lait de figue** sont à égalité (3), l'accent est donc coco puis lait de figue (ordre alphabétique).

## Les axes (`axes_notes.csv`)

Une ligne par note du référentiel Product (les 78 notes de `parfums.csv`), avec son identifiant de `ia/` (`note_id`, même calcul que `slug`) :

| Colonne     | Contenu                                                                                          |
| ----------- | ------------------------------------------------------------------------------------------------ |
| `fraicheur` | de 0 (aucune fraîcheur) à 5 (très fraîche)                                                       |
| `chaleur`   | de 0 (aucune chaleur) à 5 (très chaude)                                                          |
| `source`    | `fiche <id>` : repris de `notes_atelier.json` ; `estimation : …` : note sans fiche, axes estimés |

- **39 notes** reprennent les axes de leur fiche, et 5 de plus (`menthe`, `sauge`, `mousse`, `musc`, `coco`) ceux de la fiche de la même matière sous un autre nom.
- **34 notes** n'ont pas de fiche : leurs axes sont estimés, avec la raison en quelques mots.

Tous les axes sont des **estimations de l'équipe Data, à faire valider par une personne externe** (parfumeur ou Givaudan), comme ceux des fiches.
