# Rétrospective : la collaboration

- Équipe : groupe 11, YAMA
- Auteurs : Maxime et Wissem, tech-leads
- Période : du 9 novembre au 4 décembre 2026

## Le contexte

Nous étions six, Wissem et moi à la tech, Hamza et Ali à la Data/IA, Yasmina et Brandon au Product.

Les deux premiers jours, nous avons setup un Discord avec différents channels, différents rôles, et des messages automatiques détaillant ce que chacun devait faire ce jour-là, pour que chacun ait une ligne rouge du travail attendu.

Ce document a été rédigé par "Je", Maxime, avec relecture et validation explicite de Wissem.

## La chronologie

Les dates marquantes ont été les suivantes, de ce qu'on se rappelle et que l'on peut vérifier, cela n'est évidemment pas une liste exhaustive, mais elle représente les principaux tournants marquants qui ont nécessité que l'on s'adapte durant le hackathon :

- 10 novembre : nos premières décisions, aka le contrat d'API avant le code ([#16](https://github.com/Hackathon-Givaudan/hackathon-app/pull/16)), et le service IA qui démarre sans données de la Data ([#33](https://github.com/Hackathon-Givaudan/hackathon-app/pull/33))
- 12 novembre : changement semi-attendu qui se produit, la maquette change la veille de la démo ([#68](https://github.com/Hackathon-Givaudan/hackathon-app/pull/68)), et le second service IA de la Data est refusé ([#89](https://github.com/Hackathon-Givaudan/hackathon-app/pull/89))
- 30 novembre : seize tickets le matin, l'application en ligne à 16 h ([#146](https://github.com/Hackathon-Givaudan/hackathon-app/pull/146))
- 1er décembre : douze corrections du Product ([#159](https://github.com/Hackathon-Givaudan/hackathon-app/issues/159) à [#166](https://github.com/Hackathon-Givaudan/hackathon-app/issues/166)), 35 PR fusionnées
- 2 et 3 décembre : le gel dépassé ([#242](https://github.com/Hackathon-Givaudan/hackathon-app/pull/242)), la mise en ligne le jour de la démo ([#243](https://github.com/Hackathon-Givaudan/hackathon-app/pull/243))

## Avec la Data/IA

Malheureusement, les data n'ont pas réussi à cerner ce qu'ils devaient faire, et cela nous a obligés à prendre la main sur une partie de leur travail; par exemple, Wissem a intégré les fiches de la Data dans notre service ([#86](https://github.com/Hackathon-Givaudan/hackathon-app/pull/86)), et j'ai rempli le cache avec le vrai modèle ([#141](https://github.com/Hackathon-Givaudan/hackathon-app/pull/141)).

Ce qui nous a fait basculer a été la non-réponse. Malgré des messages et des relances, aucune réponse, et en personne sur site, lors de relances en personne, nous étions face à une réponse qui revenait "j'ai bien lu ce qu'on me demande, mais je ne comprends pas" ou "mais j'ai pourtant fait ce qu'on m'a demandé ?"

En semaine 1, j'ai vu qu'un des deux membres de la Data/IA était prêt à donner de sa personne. J'ai donc pris une décision pour que l'on puisse atteindre nos objectifs, qui était de donner du temps au second de comprendre et de se poser, sans lui assigner de travail trop lourd et assigner plus de travail au premier, puis prendre en main ce qui manque si c'est nécessaire. Le premier est passé d'une PR fusionnée en semaine 1 à onze en semaine 2 ([#115](https://github.com/Hackathon-Givaudan/hackathon-app/issues/115), [#130](https://github.com/Hackathon-Givaudan/hackathon-app/issues/130), [#136](https://github.com/Hackathon-Givaudan/hackathon-app/issues/136)).

J'ai expliqué la situation au second à plusieurs reprises, mais notre première vraie discussion date du 30 novembre, le premier jour de la deuxième semaine. Ce qu'on aurait dû faire est de lui parler plus tôt, pour comprendre plus tôt, et adopter une méthodologie de travail plus adaptée à son profil. C'est peut-être, et sûrement de notre faute aussi, et nous l'assumons, une étape plus pédagogique de compréhension des profils de chacun aurait aidé.

## Avec le Product

La collaboration s'est bien passée durant tout le projet. Avec Yasmina, ça a surtout été un travail de match entre la réalité et les ambitions, puisqu'elle avait énormément d'ambitions, et j'ai servi à recadrer tout ça dans un scope plus réaliste et faisable. Le parcours aurait dû être plus long, avec plus de visuels, plus d'IA, et je lui ai rappelé que ce hackathon avait plus de sens si on livrait quelque chose de plus humble mais complet, qu'un projet qui visait les étoiles à moitié fait.

La seule exception a été des gros changements de maquette qui ont été faits la veille pour le lendemain, le 12 novembre. Ça a un peu chamboulé l'organisation, mais nous avons pu discuter de ce changement ensemble, afin d'ajuster et d'avoir une rotation vers une nouvelle maquette réalisable.

## Nos décisions de tech-lead

Le gel était prévu le 2 décembre à 18 h. Nous l'avons dépassé ([#242](https://github.com/Hackathon-Givaudan/hackathon-app/pull/242)), et la dernière fonction est partie en ligne le 3 décembre à 13 h 11, le jour de la démo ([#122](https://github.com/Hackathon-Givaudan/hackathon-app/issues/122)). Honnêtement, je le referais sans hésiter, mais avec la nuance de le refaire en connaissant mieux notre équipe. Nous sommes exigeants et on hésite pas à prendre de la charge de travail si cela permet d'atteindre nos objectifs. Par contre, il est vrai que cela peut prendre de court l'équipe qui ne s'y attendait pas, ou déstabiliser d'autres qui aiment qu'on respecte à l'identique ce qui était prévu, même si ça concerne quelque chose de plutôt positif à la base, c'est-à-dire d'en faire plus.

Avec Wissem, on a vite pris l'habitude de parler, tester et décider ensemble, souvent sur un seul poste, plutôt que de faire des allers-retours incessants.

## La prochaine fois

Le réel axe d'amélioration est un mélange de travail pédagogique de compréhension des profils de l'équipe et de meilleure mesure des ambitions.

1. Parler à chacun plus tôt : dès le premier jour, on ne code pas ni ne travaillons pas directement; on se pose, on discute, et on tente de se comprendre les uns et les autres, afin d'aborder une méthodologie de travail qui convient à chacun
2. Mesurer les ambitions avec le Product : comprendre le profil des products, puis s'aligner sur un fil rouge qui convient aux deux camps : ce qu'imaginent les products et ce qui est réellement réalisable ne s'alignent pas toujours, et faire en sorte que ces deux fils ne forment plus qu'un est un travail essentiel à la bonne réussite du projet.
3. Protéger la relecture : des relectures humaines plus appliquées, l'ajout de "Judges" et une rigueur mieux appliquée pour que les erreurs et hallucinations soient catch avant même qu'elles ne puissent exister dans le repo.
