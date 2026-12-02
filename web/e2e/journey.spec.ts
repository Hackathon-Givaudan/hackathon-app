/* Le parcours d'une marque, joué dans un vrai navigateur, de son projet à sa demande d'échantillon. */
import { expect, test, type Locator, type Page } from '@playwright/test';

const SEASIDE = 'Une bougie pour un restaurant en bord de mer';
/* Ce que « Mes briefs » dit de ce projet, une fois la séance finie */
const BRIEF_SENTENCE = /Une bougie [^·]*au bord de la mer[^·]*\./;
const CLOSING = "J'ai ce qu'il me faut";

/* Trois projets types, tapés en entier : chacun donne au guide un produit, une ambiance et une émotion */
const PROJECTS = [
  `${SEASIDE}, fraîche et lumineuse`,
  'Un diffuseur pour les soirées d’hiver, réconfortant',
  'Un yaourt à la fraise pour le goûter, doux et gourmand',
];

/* La marque tape le projet qui commence par ces mots, et l'envoie */
async function tell(page: Page, start: string) {
  await page
    .getByLabel('Votre réponse')
    .fill(PROJECTS.find((project) => project.startsWith(start)) ?? start);
  await page.getByRole('button', { name: 'Envoyer' }).click();
}

/* Le menu de l'en-tête : les deux espaces, l'aide et la page « À propos » */
async function menu(page: Page, entry: string) {
  await page.getByRole('button', { name: 'Menu', exact: true }).click();
  await page
    .getByRole('navigation', { name: 'Menu' })
    .getByRole('button', { name: entry })
    .click();
}

/* Attend qu'Aurore ait parlé `count` fois */
const talk = (page: Page, count: number) =>
  expect(page.locator('[data-who="aurore"]')).toHaveCount(count);

/* L'accueil, puis la bienvenue : le compte de Léa est prêt, la marque choisit son guide */
async function enter(page: Page, universe: string, guide = 'Aurore') {
  await page.goto('/');
  await page.getByRole('button', { name: universe }).click();
  await page.getByRole('button', { name: guide, exact: true }).click();
  await page.getByRole('button', { name: 'Commencer la séance' }).click();
}

/* La séance : part d'un projet type et répond à Aurore jusqu'au bout */
async function describe(page: Page, universe: string, example: string) {
  await enter(page, universe);
  await converse(page, example);
}

async function converse(page: Page, example: string) {
  await tell(page, example);
  await talk(page, 2);
  // S'il manque encore une émotion, la marque la donne
  if (!(await page.getByText(CLOSING).isVisible())) {
    await page
      .getByLabel('Votre réponse')
      .fill('De la gourmandise et de l’évasion');
    await page.getByRole('button', { name: 'Envoyer' }).click();
    await talk(page, 3);
  }
  await page.getByRole('button', { name: 'Voir mon brief' }).click();
}

/* Le guide reformule chaque avis : la marque confirme */
const confirm = (page: Page) =>
  page.getByRole('button', { name: 'Oui, c’est ça' }).click();

/* Donne un avis sur la fiole en cours et le valide : le guide le reformule */
async function react(page: Page, choice: Locator) {
  await choice.click();
  await page.getByRole('button', { name: 'Valider ma réaction' }).click();
  await expect(
    page.getByRole('region', { name: 'Reformulation' }),
  ).toBeVisible();
}

/* Le kit : donne le même avis sur chaque fiole, jusqu'à la dernière */
async function smell(page: Page, opinion: string) {
  const choice = page.getByRole('button', { name: opinion, exact: true });
  const resume = page.getByRole('button', { name: 'C’est reparti' });
  await expect(choice).toBeVisible();
  // À mi-kit, une pause café : on repart et on continue
  while ((await choice.isVisible()) || (await resume.isVisible())) {
    if (await resume.isVisible()) {
      await resume.click();
      continue;
    }
    await react(page, choice);
    await confirm(page);
  }
}

const compose = (page: Page) =>
  page.getByRole('button', { name: 'Composer ma formule' });

/* Le titre de l'écran du kit : « Six notes à sentir chez vous. » */
const KIT = /notes? à sentir chez vous\./;

/* Le chemin court vers les fioles : le bouton « Démo » saute la livraison */
async function openKit(page: Page) {
  await page
    .getByRole('button', { name: 'Démo : j’ai déjà mon kit, on commence' })
    .click();
}

/* De l'accueil au kit, sans répondre aux questions du profil */
async function reachTray(page: Page, universe: string, example: string) {
  await describe(page, universe, example);
  await page.getByRole('button', { name: /^Établir mon profil/ }).click();
  await page.getByRole('button', { name: 'Passer cette étape' }).click();
  await openKit(page);
}

test('a perfume brand goes from its project to a sample request', async ({
  page,
}) => {
  await describe(page, 'Un parfum', SEASIDE);

  // Le brief : ce qu'Aurore a entendu, et ce qu'il reste à compléter
  await expect(page.getByRole('heading', { level: 1 })).toHaveText(
    'Voici votre brief.',
  );
  await expect(page.getByText('bord de mer', { exact: true })).toBeVisible();
  // Aurore a dit qu'elle avait de quoi rédiger : le brief ne dit donc pas qu'il manque quelque chose
  await expect(page.getByText('Ce qu’Aurore a entendu')).toBeVisible();
  await expect(page.getByText(/Rien n’est obligatoire/)).toBeVisible();
  await expect(page.getByText(/Il manque/)).toHaveCount(0);
  await page.getByRole('button', { name: /^Établir mon profil/ }).click();
  // Le profil ne pose que les questions que la séance n'a pas tranchées
  for (const answer of [
    'Le soir',
    'L’été',
    'Le calme',
    'L’évasion',
    'L’élégance',
  ]) {
    const choice = page.getByRole('button', { name: answer, exact: true });
    if (await choice.isVisible()) await choice.click();
  }
  await page.getByRole('button', { name: 'Voir mon kit' }).click();
  await openKit(page);

  // Le kit : un avis par fiole
  await smell(page, 'J’aime');
  await compose(page).click();
  await expect(page.getByText('Pourquoi cette proposition')).toBeVisible();

  await page.getByRole('button', { name: /^Recevoir l’échantillon/ }).click();
  await expect(page.getByText('prend forme.')).toBeVisible();
  await expect(page.getByText('Votre parfumeur ajuste')).toBeVisible();
});

test('a flavour brand follows the same journey with its own words', async ({
  page,
}) => {
  await reachTray(page, 'Un arôme alimentaire', 'Un yaourt à la fraise');
  await smell(page, 'J’aime');
  await compose(page).click();

  // Un arôme n'est pas contrôlé comme un parfum : pas d'IFRA, pas de test sur peau
  await expect(page.getByText('Validée par un aromaticien')).toBeVisible();
  await expect(page.getByText(/IFRA|sur peau/)).toHaveCount(0);
  await page.getByRole('button', { name: /^Recevoir l’échantillon/ }).click();
  await expect(page.getByText('Votre aromaticien ajuste')).toBeVisible();
});

test('aurore writes down what she hears, with the words of the brand', async ({
  page,
}) => {
  await enter(page, 'Un parfum');
  await expect(page.getByText('Racontez-moi votre projet.')).toBeVisible();

  await page.getByLabel('Votre réponse').fill(SEASIDE);
  await page.getByRole('button', { name: 'Envoyer' }).click();
  await talk(page, 2);

  const heard = page.getByRole('region', { name: 'Ce que je retiens' });
  await expect(heard.getByText('bord de mer', { exact: true })).toBeVisible();
  await expect(heard.getByText(`« ${SEASIDE} »`).first()).toBeVisible();
});

test('the brand can remove something aurore misheard', async ({ page }) => {
  await enter(page, 'Un parfum');
  await page.getByLabel('Votre réponse').fill(SEASIDE);
  await page.getByRole('button', { name: 'Envoyer' }).click();
  await talk(page, 2);

  const heard = page.getByRole('region', { name: 'Ce que je retiens' });
  await heard.getByRole('button', { name: 'Retirer bougie' }).click();
  await expect(heard.getByText('bougie', { exact: true })).toHaveCount(0);
});

test('a brand cannot compose without keeping a vial', async ({ page }) => {
  await reachTray(page, 'Un parfum', SEASIDE);
  await smell(page, 'Pas pour moi');

  await expect(page.getByText('Gardez au moins une fiole.')).toBeVisible();
  await expect(compose(page)).toBeDisabled();
});

test('the brand can change its mind on a vial', async ({ page }) => {
  await reachTray(page, 'Un parfum', SEASIDE);
  await smell(page, 'Pas pour moi');

  // Sur la feuille de composition, un clic reprend une fiole écartée
  await page
    .getByRole('button', { name: /Reprendre/ })
    .first()
    .click();
  await expect(compose(page)).toBeEnabled();
});

test('the home says what the brand gets before any choice', async ({
  page,
}) => {
  await page.goto('/');

  // Les trois temps du parcours, annoncés avant le premier clic
  for (const promise of ['Vous décrivez', 'Nous traduisons', 'Vous recevez']) {
    await expect(page.getByText(promise)).toBeVisible();
  }
});

test('the organ of the home names the matter the brand looks at', async ({
  page,
}) => {
  await page.goto('/');
  const organ = page.getByRole('group', {
    name: 'Quelques matières de l’orgue du parfumeur',
  });
  const name = organ.locator('[aria-live]');
  await expect(name).toHaveText('bergamote');
  // Au clavier comme à la souris : la matière regardée donne son nom, en 3D ou sans
  const iris = organ.getByRole('button', { name: 'iris', exact: true });
  await iris.focus();
  await expect(name).toHaveText('iris');
  await expect(iris).toHaveAttribute('aria-pressed', 'true');
});

test('technical words are explained where they appear', async ({ page }) => {
  await reachTray(page, 'Un parfum', SEASIDE);
  await expect(page.getByText('Une note est une odeur')).toBeVisible();

  await smell(page, 'J’aime');
  await compose(page).click();
  await expect(page.getByText('ce que l’on sent en premier')).toBeVisible();
});

test('a long title stays whole on a narrow screen', async ({ page }) => {
  // Ticket #57 : l'animation d'entrée laissait un masque sur le titre, qui coupait sa deuxième ligne
  await page.setViewportSize({ width: 390, height: 844 });
  await reachTray(page, 'Un parfum', SEASIDE);
  await smell(page, 'J’aime');
  await compose(page).click();

  const title = page.getByRole('heading', { level: 1 });
  await expect(title).toHaveText('Écume Saline');
  await expect(title).toHaveCSS('clip-path', 'none');
});

test('the home shows how the atelier works before entering', async ({
  page,
}) => {
  await page.goto('/');
  await page.getByRole('button', { name: 'Comment ça marche' }).click();

  const guide = page.getByRole('dialog', { name: 'Comment ça marche' });
  for (const stage of [
    'La séance',
    'Le brief',
    'Le kit',
    'La formule',
    'L’échantillon',
  ]) {
    await expect(guide.getByText(stage, { exact: true })).toBeVisible();
  }
  await guide.getByRole('button', { name: 'Fermer' }).click();
  await expect(guide).toBeHidden();
});

test('aurore only answers with validated answers', async ({ page }) => {
  await page.goto('/');
  await menu(page, 'Aide');
  const help = page.getByRole('dialog', { name: 'Aide' });

  await help
    .getByLabel('Votre question')
    .fill('Quand vais-je recevoir mon échantillon ?');
  await help.getByRole('button', { name: 'Demander' }).click();
  await expect(
    help.getByText('Votre conseiller Givaudan vous le confirme'),
  ).toBeVisible();

  // Hors de notre projet : Aurore ne répond pas
  await help
    .getByLabel('Votre question')
    .fill('Quelle est la capitale de la France ?');
  await help.getByRole('button', { name: 'Demander' }).click();
  await expect(help.getByText('Je ne peux pas répondre à cela.')).toBeVisible();
});

test('the brand names its creation and follows its sample', async ({
  page,
}) => {
  await reachTray(page, 'Un parfum', SEASIDE);
  await smell(page, 'J’aime');
  await compose(page).click();

  await page.getByLabel('Le nom de votre création').fill('Marée du soir');
  await page.getByRole('button', { name: /^Recevoir l’échantillon/ }).click();
  await expect(page.getByText('Marée du soir', { exact: true })).toBeVisible();

  // Pas de devis avant l'essai : on ne chiffre pas une formule que la marque n'a pas sentie
  await expect(page.getByText('Prix au kilo')).toHaveCount(0);

  // Le suivi, puis le retour après essai
  await page
    .getByRole('button', { name: 'Simuler la réception de l’échantillon' })
    .click();
  await page.getByRole('button', { name: 'Plus de fraîcheur' }).click();
  await expect(page.getByText('Votre retour est noté.')).toBeVisible();

  // Le devis de Karim : aucun montant inventé, et des boutons qui disent qu'ils ne transmettent rien
  await expect(page.getByText('Prix au kilo')).toBeVisible();
  await expect(page.getByText('À confirmer par Karim')).toHaveCount(3);
  await page.getByRole('button', { name: 'Démo : accepter le devis' }).click();
  await expect(page.getByText('Démo : devis accepté')).toBeVisible();
  await page
    .getByRole('button', { name: 'Démo : commander cette version' })
    .click();
  await expect(
    page.getByRole('button', { name: 'Démo : commande notée' }),
  ).toBeVisible();
  await expect(page.getByText(/transmise à Karim/)).toHaveCount(0);

  // Le retour est enregistré : le conseiller le lit dans le brief
  await expect
    .poll(async () => {
      const { briefs } = await (await page.request.get('/api/briefs')).json();
      return briefs[0].feedback;
    })
    .toEqual(['plus_de_fraicheur']);
});

test('the profile does not ask again what the session already settled', async ({
  page,
}) => {
  await describe(page, 'Un parfum', 'Un diffuseur pour les soirées d’hiver');
  await page.getByRole('button', { name: /^Établir mon profil/ }).click();

  // La séance a entendu « hiver » : le profil ne redemande pas « l'été ou l'hiver »
  await expect(page.getByText('Plutôt le calme ou l’énergie ?')).toBeVisible();
  await expect(page.getByText('Plutôt l’été ou l’hiver ?')).toHaveCount(0);
});

test('the brand is welcomed and chooses its guide', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('button', { name: 'Un parfum' }).click();
  // Le compte de démonstration est proposé, et se change
  await expect(page.getByLabel('Nom')).toHaveValue('Léa Martin');
  await expect(page.getByLabel('Marque')).toHaveValue('Maison Lumen');
  await page.getByLabel('Nom').fill('Inès Vasseur');
  await page.getByLabel('Marque').fill('Maison Vasseur');
  await expect(page.getByRole('heading', { level: 1 })).toHaveText(
    'Bienvenue, Inès.',
  );
  // Le menu de l'en-tête porte le prénom : il se referme avec Échap et rend le focus à son bouton
  const toggle = page.getByRole('button', { name: 'Menu', exact: true });
  await toggle.click();
  await expect(toggle).toHaveAttribute('aria-expanded', 'true');
  await expect(
    page.getByRole('button', { name: 'Inès · Mon espace' }),
  ).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(toggle).toHaveAttribute('aria-expanded', 'false');
  await expect(toggle).toBeFocused();

  await page.getByRole('button', { name: 'Victor', exact: true }).click();
  await page.getByRole('button', { name: 'Commencer la séance' }).click();
  await expect(page.getByText('La séance · avec Victor')).toBeVisible();
});

test('the brand waits for its tray, then smells it', async ({ page }) => {
  await describe(page, 'Un parfum', SEASIDE);
  await page.getByRole('button', { name: /^Établir mon profil/ }).click();
  await page.getByRole('button', { name: 'Passer cette étape' }).click();

  // Écran 07 : les notes du kit et la raison de chacune, avant la demande
  const title = page.getByRole('heading', { level: 1 });
  await expect(title).toHaveText(KIT);
  const kit = page.getByRole('list', { name: 'Les notes de votre kit' });
  const first = kit.getByRole('button').first();
  await expect(first).toContainText(/Évoque « .+ »|Convient pour : /);
  await expect(page.getByText(/^Lecture /)).toBeVisible();
  // La note ouverte est décrite ; en choisir une autre l'ouvre à sa place
  await expect(first).toHaveAttribute('aria-expanded', 'true');
  const second = kit.getByRole('button').nth(1);
  await second.click();
  await expect(second).toHaveAttribute('aria-expanded', 'true');
  await expect(first).toHaveAttribute('aria-expanded', 'false');
  await page.getByRole('button', { name: /^Demander mon kit/ }).click();

  // Écran 07b : Karim vérifie, et l'écran dit comment sa réponse arrive
  await expect(title).toHaveText('Karim vérifie votre demande.');
  await expect(page.getByText('Par e-mail, dès qu’il a validé')).toBeVisible();
  await page
    .getByRole('button', { name: 'Démo : Karim a validé le kit' })
    .click();

  // Écran 08 : le suivi de la livraison
  await expect(title).toHaveText('Votre kit arrive.');
  await expect(page.getByText('En route')).toBeVisible();
  await page
    .getByRole('button', {
      name: 'Démo : le kit est arrivé, je me reconnecte',
    })
    .click();

  // Écran 08b : la marque se prépare, puis commence
  await expect(title).toHaveText('Votre kit est arrivé.');
  const ready = page.getByRole('status', { name: 'Préparation' });
  await expect(ready).toHaveText('1 sur 4 prêts');
  await page.getByRole('checkbox', { name: /Un café/ }).check();
  await expect(ready).toHaveText('2 sur 4 prêts');
  await page.getByRole('button', { name: /^Commencer maintenant/ }).click();
  await expect(page.getByText(/fiole 1 sur/)).toBeVisible();
});

test('the composition sheet fills as vials are kept', async ({ page }) => {
  await reachTray(page, 'Un parfum', SEASIDE);
  const sheet = page.getByRole('region', {
    name: 'Votre feuille de composition',
  });
  await expect(
    sheet.getByText('Aucune fiole gardée pour l’instant.'),
  ).toBeVisible();

  const first = await page.getByRole('heading', { level: 1 }).innerText();
  await react(page, page.getByRole('button', { name: 'J’aime', exact: true }));
  await confirm(page);
  await expect(sheet.getByText(first, { exact: false })).toBeVisible();
});

test('each vial shows its material sheet, or says it is coming', async ({
  page,
}) => {
  await reachTray(page, 'Un parfum', SEASIDE);

  const sheet = page.getByRole('region', { name: 'Fiche matière' });
  await expect(sheet).toBeVisible();
  // La première fiole, le sel marin, a une fiche documentée par la Data
  await expect(sheet.getByText(/Origine|Obtention/).first()).toBeVisible();
  // La famille est celle de la note (iodée), pas celle de la référence qui la contient
  await expect(sheet.getByText('Iodée')).toBeVisible();
});

test('the brand chooses its product before the session', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('button', { name: 'Un parfum' }).click();
  await page.getByRole('button', { name: 'Bougie', exact: true }).click();
  await page.getByRole('button', { name: 'Commencer la séance' }).click();

  // Le produit choisi ouvre la séance : Aurore l'a déjà retenu
  const heard = page.getByRole('region', { name: 'Ce que je retiens' });
  await expect(heard.getByText('bougie', { exact: true })).toBeVisible();
});

test('a solid perfume keeps its name from the welcome screen to the kit', async ({
  page,
}) => {
  await page.goto('/');
  await page.getByRole('button', { name: 'Un parfum' }).click();
  await page
    .getByRole('button', { name: 'Parfum solide', exact: true })
    .click();
  await page.getByRole('button', { name: 'Commencer la séance' }).click();

  // « Parfum solide » est une étiquette du référentiel : le guide la retient telle quelle
  await talk(page, 1);
  const heard = page.getByRole('region', { name: 'Ce que je retiens' });
  await expect(heard.getByText('parfum solide', { exact: true })).toBeVisible();

  await page.getByLabel('Votre réponse').fill('Le matin, au bord de mer.');
  await page.getByRole('button', { name: 'Envoyer' }).click();
  await talk(page, 2);
  await page
    .getByLabel('Votre réponse')
    .fill('Une sensation de liberté et de fraîcheur.');
  await page.getByRole('button', { name: 'Envoyer' }).click();
  await expect(page.getByText(CLOSING)).toBeVisible();
  await page.getByRole('button', { name: 'Voir mon brief' }).click();
  await expect(page.getByText('parfum solide', { exact: true })).toBeVisible();

  await page.getByRole('button', { name: /^Établir mon profil/ }).click();
  await page.getByRole('button', { name: 'Passer cette étape' }).click();
  await expect(page.getByText('Votre produit · parfum solide')).toBeVisible();

  // Le brief enregistré le dit aussi : le conseiller lit « parfum solide », pas « parfum »
  await menu(page, 'Espace conseiller');
  const briefs = page.getByRole('list', { name: 'Briefs reçus' });
  await expect(
    briefs.getByText('parfum solide', { exact: true }).first(),
  ).toBeVisible();
});

test('quick replies answer aurore in one click', async ({ page }) => {
  await enter(page, 'Un parfum');
  await page.getByLabel('Votre réponse').fill('Une bougie');
  await page.getByRole('button', { name: 'Envoyer' }).click();
  await talk(page, 2);

  const quick = page.getByRole('group', { name: 'Réponses rapides' });
  await quick.getByRole('button').first().click();
  await talk(page, 3);
});

test('the brief says what is left to complete', async ({ page }) => {
  await describe(page, 'Un parfum', SEASIDE);

  const progress = page.getByRole('status', { name: 'Précisions données' });
  await expect(progress).toHaveText(/0 sur 13/);
  await page.getByLabel('Budget visé au kilo').fill('120');
  await page.getByRole('button', { name: 'Grand public' }).click();
  await page.getByRole('button', { name: 'France', exact: true }).click();
  await page.getByRole('button', { name: 'Asie', exact: true }).click();
  await expect(progress).toHaveText(/3 sur 13/);
});

test('the brand can hesitate on a vial, then correct the guide with her own words', async ({
  page,
}) => {
  await reachTray(page, 'Un parfum', SEASIDE);
  const validate = page.getByRole('button', { name: 'Valider ma réaction' });
  const no = page.getByRole('button', { name: 'Pas pour moi', exact: true });

  // Sans avis, rien à valider : l'avis est la seule réponse obligatoire
  await expect(validate).toBeDisabled();
  // « Je ne sais pas » : le guide repose la question autrement, et la réponse devient un avis
  await page.getByRole('button', { name: 'Je ne sais pas' }).click();
  await page.getByRole('button', { name: 'Elle alourdit' }).click();
  await expect(no).toHaveAttribute('aria-pressed', 'true');
  await validate.click();
  // Le guide redit ce qu'il a compris : rien n'est enregistré avant « Oui, c'est ça »
  const heard = page.getByRole('region', { name: 'Reformulation' });
  await expect(heard).toContainText('vous hésitiez, et cette note alourdit');
  await expect(page.getByText(/fiole 1 sur/)).toBeVisible();

  // « Corriger » rouvre la même fiole avec ses réponses, et un champ pour le dire avec ses mots
  await heard.getByRole('button', { name: 'Corriger' }).click();
  await expect(page.getByText(/fiole 1 sur/)).toBeVisible();
  await expect(no).toHaveAttribute('aria-pressed', 'true');
  await page
    .getByLabel('Dites-le avec vos mots')
    .fill('Trop marin pour une bougie');
  // Choisir soi-même, c'est ne plus hésiter
  await react(page, no);
  await expect(heard).toContainText(
    'cette note n’est pas pour vous. Vous précisez : “Trop marin pour une bougie”. Je le transmets tel quel à votre conseiller. Je l’écarte.',
  );
  await confirm(page);
  await expect(page.getByText(/fiole 2 sur/)).toBeVisible();
});

test('a reservation written about a vial does not turn it into a loved note', async ({
  page,
}) => {
  // Test utilisateur du 1er décembre : « les résines oui, mais pas la vanille » faisait passer la note en « Aimée »
  await reachTray(page, 'Un parfum', SEASIDE);
  const first = (
    await page.getByRole('heading', { level: 1 }).innerText()
  ).toLowerCase();
  await page.getByRole('button', { name: 'Trop forte' }).click();
  await page.getByRole('button', { name: 'sucré', exact: true }).click();
  await page.getByRole('button', { name: 'chaud', exact: true }).click();
  await page
    .getByLabel('Ça me rappelle…')
    .fill('Les résines oui, mais pas la vanille');
  await react(
    page,
    page.getByRole('button', { name: 'Pas pour moi', exact: true }),
  );
  await expect(
    page.getByRole('region', { name: 'Reformulation' }),
  ).toContainText(
    'cette note n’est pas pour vous. Vous lui trouvez un côté sucré et chaud. Vous la trouvez trop forte. Elle vous rappelle “Les résines oui, mais pas la vanille”. Je l’écarte.',
  );
  await confirm(page);
  // La fiole n'est pas gardée : le souvenir n'a pas décidé de l'avis
  const sheet = page.getByRole('region', {
    name: 'Votre feuille de composition',
  });
  await expect(sheet.getByText('Aucune fiole gardée')).toBeVisible();

  // Le conseiller lit ce qu'elle en a dit, bien que la note soit écartée
  await smell(page, 'J’aime');
  await compose(page).click();
  await menu(page, 'Espace conseiller');
  await page
    .getByRole('button', { name: /^Ouvrir le brief/ })
    .first()
    .click();
  const opinion = page.getByRole('region', {
    name: 'Avis de la marque sur son kit',
  });
  // Le nom de la note en tête de ligne, puis ce qu'elle en a dit
  await expect(
    opinion.getByRole('term').filter({ hasText: first }),
  ).toBeVisible();
  await expect(
    opinion.getByText(
      'trop forte · sucré, chaud · rappelle « Les résines oui, mais pas la vanille »',
    ),
  ).toBeVisible();
});

test('a neutral vial is kept in the composition, and says so', async ({
  page,
}) => {
  // Décision du Product du 1er décembre : « Neutre » remplace « Un peu », et la note reste gardée
  await reachTray(page, 'Un parfum', SEASIDE);
  const first = (
    await page.getByRole('heading', { level: 1 }).innerText()
  ).toLowerCase();
  await react(page, page.getByRole('button', { name: 'Neutre', exact: true }));
  await expect(
    page.getByRole('region', { name: 'Reformulation' }),
  ).toContainText(
    'cette note vous laisse neutre. Je la garde dans votre composition.',
  );
  await confirm(page);
  const sheet = page.getByRole('region', {
    name: 'Votre feuille de composition',
  });
  await expect(sheet.getByText(first, { exact: false })).toBeVisible();
});

test('a coffee break rests the nose halfway through the tray', async ({
  page,
}) => {
  await reachTray(page, 'Un parfum', SEASIDE);
  const love = page.getByRole('button', { name: 'J’aime', exact: true });
  const pause = page.getByRole('heading', { name: 'Pause café.' });
  while (!(await pause.isVisible())) {
    await react(page, love);
    await confirm(page);
  }
  await page.getByRole('button', { name: 'C’est reparti' }).click();
  await expect(love).toBeVisible();
});

/* Un parcours complet et court, jusqu'à la demande d'échantillon */
async function orderSample(page: Page) {
  await describe(page, 'Un parfum', SEASIDE);
  await page.getByLabel('Budget visé au kilo').fill('120');
  await page.getByLabel('Volume annuel').fill('500');
  await page.getByRole('button', { name: 'Grand public' }).click();
  await page.getByRole('button', { name: 'France', exact: true }).click();
  await page.getByRole('button', { name: /^Établir mon profil/ }).click();
  await page.getByRole('button', { name: 'Passer cette étape' }).click();
  await openKit(page);
  await smell(page, 'J’aime');
  await compose(page).click();
  await page.getByRole('button', { name: /^Recevoir l’échantillon/ }).click();
  await expect(page.getByText('prend forme.')).toBeVisible();
}

test('what the brand adds to its brief is saved with it', async ({ page }) => {
  await orderSample(page);
  const { briefs } = await (await page.request.get('/api/briefs')).json();
  expect(briefs[0].details).toEqual({
    budgetPerKg: 120,
    annualVolumeKg: 500,
    target: 'grand_public',
    salesCountries: ['france'],
  });
});

test('the brand finds its briefs and formulas in its space', async ({
  page,
}) => {
  await orderSample(page);
  await menu(page, 'Léa · Mon espace');

  await expect(page.getByRole('heading', { level: 1 })).toHaveText(
    'Bonjour Léa.',
  );
  const briefs = page.getByRole('region', { name: 'Mes briefs' });
  await expect(briefs.getByText(/au bord de la mer/).first()).toBeVisible();
  const formulas = page.getByRole('region', { name: 'Mes formules' });
  await expect(formulas.getByRole('listitem').first()).toBeVisible();
  await page.getByRole('button', { name: 'Revenir à l’atelier' }).click();
  await expect(page.getByText('prend forme.')).toBeVisible();
});

test('the brand space shows only the projects of this browser, and lets the brand resume', async ({
  page,
  browser,
  baseURL,
}) => {
  await reachTray(page, 'Un parfum', SEASIDE);
  await smell(page, 'J’aime');
  await compose(page).click();
  await page.getByLabel('Le nom de votre création').fill('Marée du soir');
  await page.getByRole('button', { name: /^Recevoir l’échantillon/ }).click();
  await menu(page, 'Léa · Mon espace');

  // Son projet en tête, sous le nom qu'elle lui a donné, avec ce qui vient ensuite
  const project = page.getByRole('region', { name: 'Votre projet en cours' });
  await expect(project.getByText('Marée du soir')).toBeVisible();
  await expect(
    project.getByText('Le rappel d’Aurore, l’échantillon en main.'),
  ).toBeVisible();
  // Un seul brief : le sien, pas ceux que les autres tests ont laissés en base
  await expect(
    page.getByRole('region', { name: 'Mes briefs' }).getByRole('listitem'),
  ).toHaveCount(1);
  await project.getByRole('button', { name: 'Reprendre mon projet' }).click();
  await expect(page.getByText('prend forme.')).toBeVisible();

  // Un autre navigateur ne voit pas ce projet
  const elsewhere = await browser.newContext({ baseURL });
  const visitor = await elsewhere.newPage();
  await visitor.goto('/');
  await menu(visitor, 'Léa · Mon espace');
  await expect(
    visitor.getByText(/Aucun projet pour l’instant\./),
  ).toBeVisible();
  await elsewhere.close();
});

test('after a reload, the space still knows the brand, tells its brief in one sentence and reopens its project where it stopped', async ({
  page,
}) => {
  await page.goto('/');
  await page.getByRole('button', { name: 'Un parfum' }).click();
  await page.getByLabel('Nom').fill('Inès Vasseur');
  await page.getByLabel('Marque').fill('Maison Vasseur');
  await page.getByRole('button', { name: 'Victor', exact: true }).click();
  await page.getByRole('button', { name: 'Commencer la séance' }).click();
  await converse(page, SEASIDE);
  await page.getByRole('button', { name: /^Établir mon profil/ }).click();
  await page.getByRole('button', { name: 'Passer cette étape' }).click();
  await expect(page.getByRole('heading', { name: KIT })).toBeVisible();

  const project = page.getByRole('region', { name: 'Votre projet en cours' });
  const resume = project.getByRole('button', { name: 'Reprendre mon projet' });

  // Le kit est proposé : après un rechargement, l'espace salue encore Inès et son brief se lit en une phrase
  await page.reload();
  await menu(page, 'Inès · Mon espace');
  await expect(page.getByRole('heading', { level: 1 })).toHaveText(
    'Bonjour Inès.',
  );
  await expect(page.getByText('Inès Vasseur · Maison Vasseur')).toBeVisible();
  await expect(
    page.getByRole('region', { name: 'Mes briefs' }).getByRole('listitem'),
  ).toContainText(BRIEF_SENTENCE);
  await expect(
    project.getByText(
      'Sentir votre kit et donner votre avis sur chaque fiole.',
    ),
  ).toBeVisible();
  await resume.click();
  await expect(page.getByRole('heading', { name: KIT })).toBeVisible();

  // La formule est proposée : le projet se rouvre sur elle, avec les avis donnés sur le kit
  await openKit(page);
  await smell(page, 'J’aime');
  await compose(page).click();
  const order = page.getByRole('button', { name: /^Recevoir l’échantillon/ });
  await expect(order).toBeVisible();
  await page.reload();
  await menu(page, 'Inès · Mon espace');
  await resume.click();
  await expect(order).toBeVisible();

  // L'échantillon est demandé, sans nom de création : le projet se rouvre sur son suivi
  await order.click();
  await expect(page.getByText('prend forme.')).toBeVisible();
  await page.reload();
  await menu(page, 'Inès · Mon espace');
  await expect(
    project.getByText('Le rappel de Victor, l’échantillon en main.'),
  ).toBeVisible();
  await resume.click();
  await expect(page.getByText('prend forme.')).toBeVisible();

  // Le nom et le guide choisis à la bienvenue y sont restés
  await page.reload();
  await page.getByRole('button', { name: 'Un parfum' }).click();
  await expect(page.getByLabel('Nom')).toHaveValue('Inès Vasseur');
  await expect(
    page.getByRole('button', { name: 'Victor', exact: true }),
  ).toHaveAttribute('aria-pressed', 'true');
});

test('the advisor reads the brief and its potential in seven criteria', async ({
  page,
}) => {
  await orderSample(page);
  await menu(page, 'Espace conseiller');
  await expect(page.getByRole('heading', { level: 1 })).toHaveText(
    'Tableau de bord',
  );
  await page
    .getByRole('button', { name: /^Ouvrir le brief/ })
    .first()
    .click();

  // Ce que la marque a précisé, puis les sept critères et une suggestion
  const given = page.getByRole('region', { name: 'Précisions du brief' });
  await expect(given.getByText('Grand public')).toBeVisible();
  await expect(given.getByText('120 € / kg')).toBeVisible();
  const criteria = page.getByRole('region', { name: 'Critères' });
  await expect(criteria.getByRole('listitem')).toHaveCount(7);
  await expect(criteria.getByText(/^Suggestion :/)).toBeVisible();
  // Givaudan n'a pas donné de seuil de volume : la raison le dit
  await expect(
    criteria.getByText(/Givaudan ne nous a pas donné son seuil/),
  ).toBeVisible();
});

test('the profile wheel follows the brief and each answer', async ({
  page,
}) => {
  await describe(page, 'Un parfum', SEASIDE);
  await page.getByRole('button', { name: /^Établir mon profil/ }).click();

  // Le brief parle de bord de mer : la roue penche déjà vers le marin
  const wheel = page.getByRole('region', { name: 'Votre roue olfactive' });
  await expect(wheel.getByRole('status')).toContainText('marin');
  // Rien n'a été dit sur les agrumes : la roue ne les cite pas
  await expect(wheel.getByRole('status')).not.toContainText('hespéridé');
  // Deux réponses chaudes, et la roue penche vers l'ambré
  await page.getByRole('button', { name: 'L’hiver', exact: true }).click();
  await page.getByRole('button', { name: 'Le réconfort', exact: true }).click();
  await expect(wheel.getByRole('status')).toContainText('ambré');
  // Aucun bouton ne prétend régler la roue à la main
  await expect(wheel.getByRole('button')).toHaveCount(0);
});

test('the workshop notebook says where the brand is', async ({ page }) => {
  await enter(page, 'Un parfum');
  await expect(
    page.getByRole('status', { name: 'Carnet d’atelier' }),
  ).toHaveText(/étape 3 sur 8 · Séance/);
});

/* Rien ne doit dépasser de l'écran d'un téléphone : ni page qui défile de côté, ni texte coupé */
async function expectNothingOverflows(page: Page, screen: string) {
  const overflowing = await page.evaluate(() => {
    const width = document.documentElement.clientWidth;
    return [...document.querySelectorAll<HTMLElement>('body *')]
      .filter((element) => {
        const box = element.getBoundingClientRect();
        return box.width > 0 && (box.right > width + 1 || box.left < -1);
      })
      .map(
        (element) =>
          `${element.tagName.toLowerCase()} « ${(element.getAttribute('aria-label') ?? element.textContent ?? '').trim().slice(0, 40)} »`,
      )
      .slice(0, 5);
  });
  expect(overflowing, `ce qui dépasse sur l'écran « ${screen} »`).toEqual([]);
}

test('nothing overflows on a phone, from the home to the recall', async ({
  page,
}) => {
  test.setTimeout(120_000);
  await page.setViewportSize({ width: 375, height: 812 });
  await page.goto('/');
  await expectNothingOverflows(page, 'accueil');
  await page.getByRole('button', { name: 'Un parfum' }).click();
  await expectNothingOverflows(page, 'bienvenue');
  await page.getByRole('button', { name: 'Commencer la séance' }).click();
  await tell(page, SEASIDE);
  await talk(page, 2);
  await expectNothingOverflows(page, 'séance');
  if (!(await page.getByText(CLOSING).isVisible())) {
    await page.getByLabel('Votre réponse').fill('De l’évasion et du calme');
    await page.getByRole('button', { name: 'Envoyer' }).click();
    await talk(page, 3);
  }
  await page.getByRole('button', { name: 'Voir mon brief' }).click();
  await expectNothingOverflows(page, 'brief');
  await page.getByRole('button', { name: /^Établir mon profil/ }).click();
  await expectNothingOverflows(page, 'profil');
  await page.getByRole('button', { name: 'Passer cette étape' }).click();
  await expect(page.getByRole('heading', { level: 1 })).toHaveText(KIT);
  await expectNothingOverflows(page, 'notes du kit');
  await page.getByRole('button', { name: /^Demander mon kit/ }).click();
  await expectNothingOverflows(page, 'validation par Karim');
  await page
    .getByRole('button', { name: 'Démo : Karim a validé le kit' })
    .click();
  await expectNothingOverflows(page, 'livraison');
  await page
    .getByRole('button', {
      name: 'Démo : le kit est arrivé, je me reconnecte',
    })
    .click();
  await expectNothingOverflows(page, 'reprise');
  await page.getByRole('button', { name: /^Commencer maintenant/ }).click();
  await expect(page.getByText(/fiole 1 sur/)).toBeVisible();
  await expectNothingOverflows(page, 'fioles');
  await smell(page, 'J’aime');
  await expectNothingOverflows(page, 'feuille de composition');
  await compose(page).click();
  await expect(page.getByText('Pourquoi cette proposition')).toBeVisible();
  await expectNothingOverflows(page, 'formule');
  await page.getByRole('button', { name: /^Recevoir l’échantillon/ }).click();
  await expect(page.getByText('prend forme.')).toBeVisible();
  await expectNothingOverflows(page, 'suivi et devis');
  await page
    .getByRole('button', { name: 'Simuler la réception de l’échantillon' })
    .click();
  await page.getByRole('button', { name: 'Plus de fraîcheur' }).click();
  await expectNothingOverflows(page, 'rappel');
  await menu(page, 'Léa · Mon espace');
  await expect(page.getByText('Bonjour Léa.')).toBeVisible();
  await expectNothingOverflows(page, 'espace client');
  await page.getByRole('button', { name: 'Revenir à l’atelier' }).click();
  await menu(page, 'Espace conseiller');
  await page
    .getByRole('button', { name: /^Ouvrir le brief/ })
    .first()
    .click();
  await expect(page.getByText(/^Suggestion :/)).toBeVisible();
  await expectNothingOverflows(page, 'espace conseiller');
});

test('the guide the brand chose is the one it reads everywhere', async ({
  page,
}) => {
  await enter(page, 'Un parfum', 'Victor');
  await expect(page.getByText('La séance · avec Victor')).toBeVisible();
  await menu(page, 'Aide');
  const help = page.getByRole('dialog', { name: 'Aide' });
  await expect(help.getByText(/Posez votre question à Victor/)).toBeVisible();
  // Aucun écran ne parle d'Aurore quand la marque a choisi Victor
  await expect(page.getByText(/Aurore/)).toHaveCount(0);
});

test('a flavour brand reads flavour words, not perfume words', async ({
  page,
}) => {
  await page.goto('/');
  await page.getByRole('button', { name: 'Un arôme alimentaire' }).click();
  await expect(page.getByText(/Aromaticienne IA/)).toBeVisible();
  await expect(page.getByText(/Parfumeu/)).toHaveCount(0);

  await describe(page, 'Un arôme alimentaire', 'Un yaourt à la fraise');
  await page
    .getByRole('button', { name: 'Établir mon profil gustatif' })
    .click();
  await expect(
    page.getByRole('region', { name: 'Votre roue des saveurs' }),
  ).toBeVisible();
  await page.getByRole('button', { name: 'Passer cette étape' }).click();
  await expect(
    page.getByRole('button', { name: /^Demander mon kit/ }),
  ).toBeVisible();
  // Les fiches d'un arôme décrivent la note, sans famille olfactive : « fraise, famille florale » est un classement de parfumeur
  const kit = page.getByRole('list', { name: 'Les notes de votre kit' });
  await expect(kit.getByRole('button').first()).toBeVisible();
  await expect(kit.getByText(/^Famille /)).toHaveCount(0);
  await expect(page.getByText(/parfum|olfacti/i)).toHaveCount(0);
});

test('the brand space does not promise a privacy the prototype lacks', async ({
  page,
}) => {
  await page.goto('/');
  await menu(page, 'Léa · Mon espace');
  await expect(page.getByText(/pas de comptes/)).toBeVisible();
  await expect(page.getByText(/restent privées/)).toHaveCount(0);
});

test('going back from the tray keeps the profile and the same brief', async ({
  page,
}) => {
  await describe(page, 'Un parfum', SEASIDE);
  await page.getByRole('button', { name: /^Établir mon profil/ }).click();
  const answer = page.getByRole('button', { name: 'Le calme', exact: true });
  await answer.click();
  const count = async () =>
    (await (await page.request.get('/api/briefs')).json()).briefs.length;
  const offers = page.getByRole('heading', { name: KIT });
  await page.getByRole('button', { name: 'Voir mon kit' }).click();
  await expect(offers).toBeVisible();
  const before = await count();
  await page.getByRole('button', { name: 'Revenir au profil' }).click();

  // La réponse est restée, et repartir ne crée pas un deuxième brief
  await expect(answer).toHaveAttribute('aria-pressed', 'true');
  await page.getByRole('button', { name: 'Voir mon kit' }).click();
  await expect(offers).toBeVisible();
  expect(await count()).toBe(before);
});

/* Le parcours de démo du Product (#120), cliqué phrase par phrase, jusqu'au kit */
async function reachDemoTray(page: Page) {
  await enter(page, 'Un parfum');
  const demo = page.getByRole('group', { name: 'Phrases de la démo' });
  const phrases = [
    'On lance notre premier parfum solide, pour une marque née au bord de mer.',
    'Surtout le soir, après la plage.',
    "L'impression d'être en vacances, une vraie évasion.",
  ];
  for (const [index, phrase] of phrases.entries()) {
    await demo.getByRole('button', { name: phrase }).click();
    await talk(page, index + 2);
  }
  await page.getByRole('button', { name: 'Voir mon brief' }).click();
  await page.getByRole('button', { name: /^Établir mon profil/ }).click();
  await page.getByRole('button', { name: 'Passer cette étape' }).click();
  await openKit(page);
}

/* Le kit, fiole par fiole : la marque garde les notes données et écarte les autres */
async function keepOnly(page: Page, kept: string[]) {
  const love = page.getByRole('button', { name: 'J’aime', exact: true });
  const no = page.getByRole('button', { name: 'Pas pour moi', exact: true });
  const resume = page.getByRole('button', { name: 'C’est reparti' });
  await expect(love).toBeVisible();
  while ((await love.isVisible()) || (await resume.isVisible())) {
    if (await resume.isVisible()) {
      await resume.click();
      continue;
    }
    const vial = await page.getByRole('heading', { level: 1 }).innerText();
    await react(page, kept.includes(vial.toLowerCase()) ? love : no);
    await confirm(page);
  }
}

test('the brand picks one of two versions and sees the nearby references', async ({
  page,
}) => {
  // Le parcours de jeudi : la marque garde les notes du figuier
  await reachDemoTray(page);
  await keepOnly(page, ['feuille de figuier', 'lait de figue', 'bergamote']);
  await compose(page).click();
  await expect(page.getByRole('heading', { level: 1 })).toContainText(
    'Figuier',
  );

  // Jusqu'à trois références proches, la proposée en premier
  const nearby = page.getByRole('region', { name: 'Références proches' });
  await expect(nearby.getByRole('listitem').first()).toContainText('proposée');
  expect(await nearby.getByRole('listitem').count()).toBeLessThanOrEqual(3);
  // Écume Saline contient la bergamote gardée, mais aussi les notes marines écartées : elle n'est pas montrée
  await expect(nearby.getByText('Écume Saline')).toHaveCount(0);

  // Deux versions : la plus chaude met en avant les notes chaudes de la formule, pas seulement celles gardées
  const versions = page.getByRole('region', { name: 'Deux versions' });
  const warmer = versions.getByRole('button', {
    name: /Version B, plus chaude/,
  });
  await expect(warmer).toContainText('coco et lait de figue');
  await warmer.click();
  await page.getByRole('button', { name: /^Recevoir l’échantillon/ }).click();
  await expect(page.getByText(/Version B, plus chaude/)).toBeVisible();
});

test('a formula that holds a rejected note says so before it explains itself', async ({
  page,
}) => {
  // La marque aime le sel marin et la bergamote : Écume Saline reste la plus proche, avec deux notes écartées
  await reachDemoTray(page);
  await keepOnly(page, ['sel marin', 'bergamote']);
  await compose(page).click();
  await expect(page.getByRole('heading', { level: 1 })).toContainText(
    'Écume Saline',
  );
  await expect(
    page.getByRole('note', { name: 'Note écartée dans la formule' }),
  ).toContainText(
    'Écume Saline contient des notes que vous avez écartées : algue et menthe aquatique. Votre parfumeur pourra les retirer.',
  );
  // La proposée d'abord, puis seulement des références sans note écartée
  const nearby = page.getByRole('region', { name: 'Références proches' });
  await expect(nearby.getByRole('listitem').first()).toContainText(
    'Écume Saline',
  );
  await expect(nearby.getByText('Figuier')).toHaveCount(0);

  // Le conseiller lit l'avis de la marque sur son kit, et ce qu'il faudra retirer de la formule
  await menu(page, 'Espace conseiller');
  await page
    .getByRole('button', { name: /^Ouvrir le brief/ })
    .first()
    .click();
  const opinion = page.getByRole('region', {
    name: 'Avis de la marque sur son kit',
  });
  await expect(opinion.getByText('sel marin, bergamote')).toBeVisible();
  await expect(
    page.getByRole('note', { name: 'Notes à retirer de la formule' }),
  ).toContainText(
    'Écume Saline contient des notes que la marque a écartées : algue et menthe aquatique.',
  );
});

test('the follow-up says which material was rejected and which kept note is missing', async ({
  page,
}) => {
  // Test utilisateur du 1er décembre : la note écartée restait listée comme les autres
  await reachDemoTray(page);
  // Trois notes aimées sont dans Écume Saline, qui contient aussi la menthe aquatique, écartée
  await keepOnly(page, [
    'sel marin',
    'bergamote',
    'algue',
    'feuille de figuier',
  ]);
  await compose(page).click();
  await expect(page.getByRole('heading', { level: 1 })).toContainText(
    'Écume Saline',
  );
  await page.getByRole('button', { name: /^Recevoir l’échantillon/ }).click();

  const materials = page
    .getByRole('list')
    .filter({ hasText: 'Écartée de votre kit' });
  await expect(
    materials.getByRole('listitem').filter({ hasText: 'menthe aquatique' }),
  ).toContainText('Écartée de votre kit : votre parfumeur la retirera.');
  await expect(
    materials.getByRole('listitem').filter({ hasText: 'Sel marin' }),
  ).not.toContainText('Écartée');
  // La feuille de figuier, gardée, n'est pas dans Écume Saline : l'écran le dit, et dit pourquoi
  await expect(
    page.getByText(
      'Une note que vous avez gardée n’est pas dans cette formule : feuille de figuier.',
    ),
  ).toBeVisible();
});

test('a formula without a warm note does not promise two versions', async ({
  page,
}) => {
  // La marque garde les notes marines : la formule est Écume Saline, qui n'a pas de note chaude
  await reachDemoTray(page);
  await keepOnly(page, ['sel marin', 'algue', 'menthe aquatique']);
  await compose(page).click();
  await expect(page.getByRole('heading', { level: 1 })).toContainText(
    'Écume Saline',
  );

  // Ni titre « Deux versions », ni bouton pour choisir : il n'y a rien à choisir
  await expect(page.getByText(/Deux versions/)).toHaveCount(0);
  const single = page.getByRole('region', { name: 'Une seule version' });
  await expect(single).toContainText('Une seule version est possible.');
  await expect(single).toContainText('pas de note chaude');
  await expect(single.getByRole('button')).toHaveCount(0);

  // Le suivi ne parle pas d'une « version A » qui n'a pas de version B en face
  await page.getByRole('button', { name: /^Recevoir l’échantillon/ }).click();
  await expect(page.getByText('prend forme.')).toBeVisible();
  await expect(page.getByText(/Version A/)).toHaveCount(0);
});

test('the stage holds one object per step, from the session on', async ({
  page,
}) => {
  // Avant la séance, rien à montrer : pas de scène vide qui prend la moitié de l'écran
  await page.goto('/');
  await page.getByRole('button', { name: 'Un parfum' }).click();
  await expect(page.locator('aside.stage')).toHaveCount(0);

  // Dès la séance, le guide tient son carnet sur la scène : il dit ce qu'il lui manque encore
  await page.getByRole('button', { name: 'Commencer la séance' }).click();
  const stage = page.locator('aside.stage');
  const notebook = stage.getByRole('region', { name: 'Ce que je retiens' });
  await expect(notebook.getByText('À venir')).toHaveCount(3);
  await tell(page, SEASIDE);
  await expect(notebook.getByText('bougie', { exact: true })).toBeVisible();
  await expect(notebook.getByText('À venir')).toHaveCount(0);

  // Au brief, le carnet se relit, sans bouton pour retirer
  await page.getByRole('button', { name: 'Voir mon brief' }).click();
  const read = stage.getByRole('region', { name: 'Ce qu’Aurore a entendu' });
  await expect(read.getByText('bougie', { exact: true })).toBeVisible();
  await expect(read.getByRole('button')).toHaveCount(0);

  // Au kit, les fioles sont là
  await reachTray(page, 'Un parfum', SEASIDE);
  await expect(page.locator('aside.stage')).toHaveCount(1);
});

test('the tray offers only what the journey then delivers', async ({
  page,
}) => {
  await describe(page, 'Un parfum', SEASIDE);
  await page.getByRole('button', { name: /^Établir mon profil/ }).click();
  await page.getByRole('button', { name: 'Passer cette étape' }).click();
  // Une seule offre, le kit découverte, et autant de notes à l'écran que de fioles demandées
  const kit = page.getByRole('list', { name: 'Les notes de votre kit' });
  await expect(kit.getByRole('button').first()).toBeVisible();
  const vials = await kit.getByRole('button').count();
  await expect(
    page.getByRole('button', { name: `Demander mon kit · ${vials} fioles` }),
  ).toBeVisible();
  // Pas d'offre « parfums existants » : la suite fait sentir des notes, pas des parfums finis
  await expect(page.getByText(/existants/)).toHaveCount(0);
});

test('going back to the session finds the conversation as it was', async ({
  page,
}) => {
  await describe(page, 'Un parfum', SEASIDE);
  await page.getByRole('button', { name: 'Reprendre la séance' }).click();

  // Les échanges et ce que le guide a retenu sont toujours là
  await expect(page.getByText(new RegExp(SEASIDE)).first()).toBeVisible();
  const heard = page.getByRole('region', { name: 'Ce que je retiens' });
  await expect(heard.getByText('bougie', { exact: true })).toBeVisible();
  await expect(page.getByText(CLOSING)).toBeVisible();
});

test('removing an idea reopens the conversation', async ({ page }) => {
  await enter(page, 'Un parfum');
  await tell(page, SEASIDE);
  await expect(page.getByText(CLOSING)).toBeVisible();
  const heard = page.getByRole('region', { name: 'Ce que je retiens' });
  await heard.getByRole('button', { name: 'Retirer bougie' }).click();

  // Le guide ne dit plus qu'il a tout : il redemande ce qui manque
  await expect(page.getByLabel('Votre réponse')).toHaveAttribute(
    'placeholder',
    'Écrivez votre réponse…',
  );
  await expect(
    page.getByRole('group', { name: 'Réponses rapides' }),
  ).toBeVisible();
  // « C'est retiré » se lit sous la liste, pas dans la conversation : la liste ne bouge pas sous le doigt
  await expect(heard.getByRole('status')).toContainText('retiré');
  await expect(page.locator('[data-who="aurore"]').last()).toContainText(
    CLOSING,
  );
});

test('the wording stays true and correct along the demo path', async ({
  page,
}) => {
  await page.goto('/');
  // Le parcours prend plus de deux minutes : l'accueil ne le promet pas
  await expect(page.getByText(/deux\s+minutes/)).toHaveCount(0);

  await reachTray(page, 'Un parfum', SEASIDE);
  await smell(page, 'J’aime');
  await compose(page).click();
  // « d'Écume Saline », pas « de Écume Saline »
  const sample = page.getByRole('button', { name: /^Recevoir l’échantillon/ });
  await expect(sample).not.toHaveText(/ de [AEÉÈIOUH]/);
  await sample.click();
  await expect(page.getByText(/chantillon de [AEÉÈIOUH]/)).toHaveCount(0);
  // La demande est enregistrée en base : l'écran ne dit pas qu'elle est envoyée
  await expect(page.getByText('Demande enregistrée')).toBeVisible();
});

const DEMO =
  /Version de démonstration : certaines réponses de l.IA sont pré-calculées\. En production, elles seraient générées en direct\./;

test('every page says it is a demonstration version', async ({ page }) => {
  const banner = page.getByRole('note', { name: 'Version de démonstration' });

  // L'accueil, puis le parcours
  await page.goto('/');
  await expect(banner).toHaveText(DEMO);
  await enter(page, 'Un parfum');
  await expect(banner).toHaveText(DEMO);

  // L'espace de la marque, celui du conseiller, et la page « À propos »
  await menu(page, 'Léa · Mon espace');
  await expect(page.getByRole('heading', { level: 1 })).toHaveText(
    'Bonjour Léa.',
  );
  await expect(banner).toHaveText(DEMO);
  await menu(page, 'Espace conseiller');
  await expect(page.getByRole('heading', { level: 1 })).toHaveText(
    'Tableau de bord',
  );
  await expect(banner).toHaveText(DEMO);
  await menu(page, 'À propos');
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('À propos');
  await expect(banner).toHaveText(DEMO);
});

test('the about page says what is real, what is simulated and why', async ({
  page,
}) => {
  await page.goto('/');
  await menu(page, 'À propos');

  for (const title of ['Ce qui est réel', 'Ce qui est simulé', 'Pourquoi']) {
    await expect(
      page.getByRole('heading', { level: 2, name: title }),
    ).toBeVisible();
  }
  // En ligne, les lectures du modèle sont calculées à l'avance : la page le dit
  await expect(
    page.getByText(/calculées à l’avance pour les phrases de la démo/),
  ).toBeVisible();
  // Le code est public : la page y renvoie
  await expect(
    page.getByRole('link', { name: /Hackathon-Givaudan\/hackathon-app/ }),
  ).toHaveAttribute(
    'href',
    'https://github.com/Hackathon-Givaudan/hackathon-app',
  );

  // On revient au parcours, là où on l'avait laissé
  await page.getByRole('button', { name: 'Revenir à l’atelier' }).click();
  await expect(page.getByRole('heading', { level: 1 })).toHaveText(
    'De votre idée à un échantillon.',
  );
});

/* Met une route de l'API en panne : elle fait attendre, puis répond une erreur, jusqu'à ce qu'on la répare */
async function breakRoute(page: Page, url: string | RegExp, error: string) {
  let broken = true;
  await page.route(url, async (route) => {
    if (!broken) return route.continue();
    await new Promise((resolve) => setTimeout(resolve, 600));
    await route.fulfill({ status: 502, json: { error } });
  });
  return () => {
    broken = false;
  };
}

test('the brand space says it is loading, then lets the brand retry', async ({
  page,
}) => {
  // L'espace ne demande que les briefs créés depuis ce navigateur : il lui en faut un pour avoir à charger
  await page.addInitScript(() => localStorage.setItem('atelier.briefs', '[1]'));
  const repair = await breakRoute(
    page,
    /\/api\/briefs\?ids=/,
    'Service indisponible, réessayez',
  );
  await page.goto('/');
  await menu(page, 'Léa · Mon espace');

  // Pendant l'attente, la page le dit : pas de blanc sous le titre
  await expect(page.getByText('Chargement de vos projets…')).toBeVisible();
  // Une phrase à nous, pas le message brut de l'API
  const failure = page.getByText('Vos projets n’ont pas pu être chargés.');
  await expect(failure).toBeVisible();
  await expect(page.getByText('Service indisponible, réessayez')).toHaveCount(
    0,
  );
  await expect(page.getByText('Chargement de vos projets…')).toHaveCount(0);

  repair();
  await page.getByRole('button', { name: 'Réessayer' }).click();
  await expect(failure).toHaveCount(0);
  await expect(
    page.getByText(/Aucun projet pour l’instant|Mes briefs/).first(),
  ).toBeVisible();
});

test('the advisor space says it is loading, then lets the advisor retry', async ({
  page,
}) => {
  const repair = await breakRoute(
    page,
    '**/api/briefs',
    'Service indisponible, réessayez',
  );
  await page.goto('/');
  await menu(page, 'Espace conseiller');

  await expect(page.getByText('Chargement des briefs…')).toBeVisible();
  const failure = page.getByText('Les briefs n’ont pas pu être chargés.');
  await expect(failure).toBeVisible();
  await expect(page.getByText('Service indisponible, réessayez')).toHaveCount(
    0,
  );
  await expect(page.getByText('Chargement des briefs…')).toHaveCount(0);

  repair();
  await page.getByRole('button', { name: 'Réessayer' }).click();
  await expect(failure).toHaveCount(0);
  await expect(page.getByText('Chargement des briefs…')).toHaveCount(0);
});

test('a material sheet says it is loading, and says so when it fails', async ({
  page,
}) => {
  const repair = await breakRoute(
    page,
    '**/api/materials/*',
    'Service IA indisponible, réessayez',
  );
  await reachTray(page, 'Un parfum', SEASIDE);

  const sheet = page.getByRole('region', { name: 'Fiche matière' });
  await expect(sheet.getByText('Chargement de la fiche…')).toBeVisible();
  await expect(
    sheet.getByText('La fiche n’a pas pu être chargée.'),
  ).toBeVisible();
  // Une panne n'est pas une fiche manquante : on ne dit pas que la Data ne l'a pas documentée
  await expect(sheet.getByText(/pas encore documentée/)).toHaveCount(0);

  repair();
  await sheet.getByRole('button', { name: 'Réessayer' }).click();
  await expect(sheet.getByText(/Origine|Obtention/).first()).toBeVisible();
});

test('the advisor can retry when the potential of a brief fails', async ({
  page,
}) => {
  // Un brief existe : la marque est allée jusqu'à son kit
  await reachTray(page, 'Un parfum', SEASIDE);
  const repair = await breakRoute(
    page,
    '**/api/briefs/*/potential',
    'Service IA indisponible, réessayez',
  );
  await menu(page, 'Espace conseiller');
  await page
    .getByRole('button', { name: /^Ouvrir le brief/ })
    .first()
    .click();

  const criteria = page.getByRole('region', { name: 'Critères' });
  await expect(criteria.getByText('Calcul en cours…')).toBeVisible();
  const failure = criteria.getByText('Le potentiel n’a pas pu être calculé.');
  await expect(failure).toBeVisible();

  repair();
  await criteria.getByRole('button', { name: 'Réessayer' }).click();
  await expect(failure).toHaveCount(0);
  await expect(criteria.getByText(/^Suggestion :/)).toBeVisible();
});

/* Laisse l'API répondre, puis remplace la source dans sa réponse : l'écran doit afficher ce qu'il reçoit */
async function answerFrom(
  page: Page,
  url: string,
  field: 'source' | 'notesSource',
  source: string,
) {
  await page.route(url, async (route) => {
    const response = await route.fetch();
    const body: unknown = await response.json();
    const known =
      typeof body === 'object' && body !== null && field in body
        ? { ...body, [field]: source }
        : body;
    await route.fulfill({ response, json: known });
  });
}

const SOURCES = [
  ['cache', 'Lecture pré-calculée par le modèle'],
  ['direct', 'Lecture par le modèle, en direct'],
  ['sans_modele', 'Lecture sans modèle'],
];

for (const [source, label] of SOURCES) {
  test(`the guide shows a ${source} reading as the API gives it`, async ({
    page,
  }) => {
    await answerFrom(page, '**/api/session/turn', 'source', source);
    await enter(page, 'Un parfum');
    // À l'ouverture, la marque n'a rien dit : il n'y a aucune lecture à signaler
    await talk(page, 1);
    await expect(page.getByText(/^Lecture /)).toHaveCount(0);

    await tell(page, SEASIDE);
    await talk(page, 2);
    await expect(page.locator('[data-who="aurore"]').last()).toContainText(
      label,
    );
  });

  test(`the tray shows a ${source} reading as the API gives it`, async ({
    page,
  }) => {
    await answerFrom(page, '**/api/briefs', 'notesSource', source);
    await answerFrom(page, '**/api/briefs/*/details', 'notesSource', source);
    await reachTray(page, 'Un parfum', SEASIDE);
    await expect(page.getByText(/fiole 1 sur/)).toBeVisible();
    await expect(page.getByText(label)).toBeVisible();
  });
}

test('without any patch, the real source is shown on the guide and the tray', async ({
  page,
}) => {
  // Modèle allumé : « en direct ». Modèle éteint : « sans modèle ». Jamais rien d'autre, jamais rien du tout
  const real = /Lecture (par le modèle, en direct|sans modèle)/;
  await enter(page, 'Un parfum');
  await tell(page, SEASIDE);
  await talk(page, 2);
  await expect(page.locator('[data-who="aurore"]').last()).toContainText(real);
  if (!(await page.getByText(CLOSING).isVisible())) {
    await page.getByLabel('Votre réponse').fill('De l’évasion');
    await page.getByRole('button', { name: 'Envoyer' }).click();
    await talk(page, 3);
  }
  await page.getByRole('button', { name: 'Voir mon brief' }).click();
  await page.getByRole('button', { name: /^Établir mon profil/ }).click();
  await page.getByRole('button', { name: 'Passer cette étape' }).click();
  await openKit(page);
  await expect(page.getByText(/fiole 1 sur/)).toBeVisible();
  await expect(page.getByText(real)).toBeVisible();
});

test('the demo phrases are offered near the field, and one click sends them', async ({
  page,
}) => {
  await enter(page, 'Un parfum');
  const demo = page.getByRole('group', { name: 'Phrases de la démo' });
  await demo
    .getByRole('button', {
      name: 'On lance notre premier parfum solide, pour une marque née au bord de mer.',
    })
    .click();
  await talk(page, 2);
  const heard = page.getByRole('region', { name: 'Ce que je retiens' });
  // La phrase dit « parfum solide » : c'est l'étiquette que le guide retient
  await expect(heard.getByText('parfum solide', { exact: true })).toBeVisible();
  await expect(heard.getByText('bord de mer', { exact: true })).toBeVisible();

  // La phrase dite n'est plus proposée ; la suite du scénario l'est
  await expect(
    demo.getByRole('button', { name: /^On lance notre premier parfum/ }),
  ).toHaveCount(0);
  await demo
    .getByRole('button', {
      name: "L'impression d'être en vacances, une vraie évasion.",
    })
    .click();
  await expect(page.getByText(CLOSING)).toBeVisible();
});
