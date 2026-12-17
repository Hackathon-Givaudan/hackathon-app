# Rétrospective : l'IA

- Équipe : groupe 11, YAMA
- Auteurs : Maxime et Wissem, tech-leads

## Ce que nous avons appris

L'importance de tester, tester, et tester. Il est très facile de se fier à ce que dit un modèle, de se fier à une assurance qui ne lui appartient pas vraiment, et de produire des résultats erronés basés sur une confiance qui n'existe pas vraiment.

Un petit modèle peut ainsi être même pire que pas de modèle du tout, puisque des réponses inventées feront plus de mal qu'aucune réponse du tout. On l'a mesuré le 10 novembre : `llama3.2:1b` réussissait 4 envies sur 10, contre 6 sur 10 sans modèle ([ADR 0008](../adr/0008-mistral-7b-modele-par-defaut.md)). À « xyz qsdf », il proposait six notes, justifiées par « automne » et « Bretagne ».

Pour pallier ça, on teste et on vérifie. Cela nous a menés vers Mistral, où 9 réponses passent bien sur 10. La limite, ce n'était que dix envies, écrites par Wissem, qui codait aussi le service.

Cela, en contrepartie, demande de la puissance, et on voit très vite un équilibre à chercher : un modèle fiable, testé, approuvé, mais qui ne serait pas trop lourd afin que, dans un projet de ce scope, il soit réaliste et intégrable.

## Ce que nous avons construit pour la Data/IA, ou avec elle

Pour ce hackathon, on pense que la mise en cache était un choix solide. Dans l'immédiat, l'important était d'avoir une démo qui fonctionne, un site fluide qui marche devant le jury. La mise en cache était donc la meilleure solution pour arriver à ce résultat dans le temps limité dont on disposait.

La limite : on arrive très vite vers une architecture de liste fermée, ou quelqu'un d'un peu tech pourrait faire la comparaison ironique de "on dirait juste une longue liste de 'if' votre histoire", et c'est partiellement vrai, l'impact de l'IA peut vite être limité si on cerne cet aspect.

Dans un autre contexte, ou si on devrait refaire dans des conditions différentes, une étude complète du modèle, de ce qu'il coûte, et des moyens à mettre en place afin d'avoir un réel modèle qui écoute et qui répond en direct aurait été faite d'entrée de jeu pour mesurer et appliquer un vrai modèle qui parle au client.

## Nos nouvelles compétences en IA

Principalement de la mesure, de la limite, et de la backup. Nous avions déjà fait tourner des modèles en local sur nos propres PC Windows personnels, mais dans ce cadre, nous vérifions beaucoup moins l'exactitude des réponses du modèle, car on connait parfaitement nos propres scope et ce que qu'on en attends, et on peut filtrer nous-même ce qu'on retiens ou non.

Dans le contexte du hackathon, cela n'est absolument pas possible, ce qui nous a obligé à s'attarder et à mettre en place ces mesures et ce filtrage du modèle, afin de vérifier ce qu'il répond, comment il répond, et à quel coût. Et quand le modèle n'est pas joignable, le service ne garde que les mots écrits par la marque; c'est moins bon, mais il n'invente rien.

## L'IA dans de futurs projets

On ne s'en servirai que lorsque cela est nécessaire selon nos critères, c'est-à-dire principalement lorsqu'il faut cerner en profondeur un besoin qui est difficilement mesurable via des questions préfaites.

Par exemple, dans certains domaines, seul x nombre de réponses et/ou thèmes sont possibles, donc une série de questions qui mènent à, disons, 10 réponses finales différentes est très simple à mettre en place. Par contre, quand on veut cerner un besoin client avec de la nuance, de la profondeur, et des réponses différentes selon chaque profil humain qui se situe derrière l'écran, là, l'usage de l'IA devient pertinent, puisqu'elle s'adapte aux réponses, cerne les nuances et avance avec l'utilisateur. À condition de vérifier ce qu'elle a compris.

Nos mesures vont dans ce sens, puisque avec les questions du guide, le modèle changeait 2 kits sur 233; sur un texte libre envoyé d'un bloc, 8 sur 15.

## L'IA pour coder

Dans le contexte de ce hackathon, avec nos ambitions et la quantité de travail, l'IA a eu une place centrale dans le code. Nous avons travaillé en flux tendu avec un agent, Claude Code, pour la mise en place claire des règles, du contexte, transmission des idées, de l'architecture, de la méthode de travail, puis toujours, avant de coder, mise au clair de ce qui sera fait. Les règles du projet sont dans notre [`AGENTS.md`](../../AGENTS.md). Ensuite, des relectures, des checks, et des questions / réponses avec l'agent pour s'assurer que le code qui va être produit est cohérent, puis que le code qui a été produit est propre.

Il y a également une marge d'erreur à prévoir avec n'importe quel agent, aussi puissant soit-il, puisqu'une affirmation erronée qui se base sur un mauvais contexte est toujours possible, et c'est arrivé (oui oui, même avec Fable 5.2...). Le 1er décembre, une de nos relectures affirmait que le parcours avait été testé sans modèle. C'était faux : `compose.yaml` remettait l'adresse du modèle tout seul, et on l'a vu en relisant un fichier de la Data, rectifié dans [#105](https://github.com/Hackathon-Givaudan/hackathon-app/pull/105) et corrigé dans [#174](https://github.com/Hackathon-Givaudan/hackathon-app/pull/174).

Donc ce qui a marché a été le flux tendu avec l'agent IA et le workflow propre, mais c'est ce même flux tendu qui a causé quelques erreurs, que le workflow strict a permis de catch, au moins celles qu'on a vues.

## Les risques à surveiller, en tech-lead

Le premier risque est toujours l'hallucination, aka l'affirmation via des fondations qui sont fausses. Quand on code avec l'IA, il est très facile de tomber dans cette boucle où l'agent semble tout faire, et tout BIEN faire, donc on se met à poser les pieds sur la table et à ne plus rien vérifier puisque l'agent gère tout pour nous, et c'est précisément là que les erreurs interviennent.

Le plus important est donc de toujours passer par une validation finale humaine, que ce soit via une validation explicite ou des questions / réponses. L'agent n'est jamais autorisé à finaliser quoi que ce soit tant que l'humain derrière n'est pas passé par une série de checks, et des relectures sont régulièrement imposées pour s'assurer que le contexte est sain et qu'aucune hallucination n'est passée à travers le filet.

Enfin, il peut souvent s'avérer efficace d'ajouter une seconde couche d'IA, appelée "judges", qui fait des relectures de la première production d'IA avec un contexte plus léger et strict; bien que, ironiquement, ces judges ajoutent aussi un potentiel risque de tout ce que je viens de citer.
