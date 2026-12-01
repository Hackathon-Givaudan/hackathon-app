/* Types du contrat d'API : voir openapi.yaml à la racine du dépôt */

export type Universe = 'parfum' | 'arome';

export type BriefStatus =
  | 'notes_proposed'
  | 'notes_validated'
  | 'formula_proposed'
  | 'formula_accepted';

/* D'où vient la lecture des mots de la marque : à afficher tel quel, jamais à deviner */
export type ReadingSource = 'cache' | 'direct' | 'sans_modele';

export type Note = {
  id: string;
  label: string;
  family: string;
  reason?: string;
  /* Sur une note validée : la marque a dit « Je l'aime », pas « Un peu » */
  loved?: boolean;
};

/* Ce que la marque dit d'une fiole en plus de son avis : KitReaction dans openapi.yaml.
   Le conseiller le lit ; aucun calcul ne s'en sert. */
export type KitReaction = {
  intensity?: 'trop_discrete' | 'juste' | 'trop_forte';
  words?: string[];
  /* Ce que la fiole lui rappelle, et ce qu'elle précise en corrigeant le guide : cités, jamais interprétés */
  memo?: string;
  comment?: string;
};

export type Brief = {
  id: number;
  universe: Universe;
  wishes: string;
  status: BriefStatus;
  proposedNotes: Note[];
  notesSource: ReadingSource;
  validatedNotes: Note[];
  /* Par identifiant de note, gardée ou écartée */
  reactions?: Record<string, KitReaction>;
  /* Les précisions du brief : budget, cible, pays… toutes facultatives */
  details?: BriefDetails;
  /* Absents tant qu'il n'y a ni formule ni retour après essai */
  formulaName?: string;
  feedback?: string[];
  createdAt: string;
};

export type BriefDetails = Record<string, number | string | string[]>;

/* Le potentiel d'un brief pour le conseiller : sept critères et une suggestion */
export type Potential = {
  criteria: {
    id: string;
    label: string;
    status: 'favorable' | 'a_verifier' | 'a_completer';
    reason: string;
  }[];
  favorable: number;
  suggestion: string;
  suggestionLabel: string;
  note: string;
};

export type Formula = {
  id: string;
  name: string;
  notes: { note: Note; share: number }[];
  explanation: string;
  /* La formule contient une note que la marque a écartée : à lire avant l'explication */
  warning?: string;
  source: string;
  /* Jusqu'à trois références proches, la proposée en premier */
  nearby?: {
    id: string;
    name: string;
    family: string;
    shared: string[];
    why: string;
  }[];
  /* Pour un parfum : la version plus fraîche, la plus chaude, ou une seule des deux. Vide pour un arôme */
  versions?: { id: string; title: string; accent: string[]; why: string }[];
};

/* Les quatre gestes du parcours */
/* Une idée retenue par Aurore, avec la phrase de la marque dont elle vient */
export type Idea = {
  kind: 'usage' | 'ambiance' | 'emotion' | 'sensation';
  label: string;
  quote: string;
};

/* source est absent à l'ouverture de la séance : la marque n'a encore rien dit */
export type Turn = {
  reply: string;
  heard: Idea[];
  done: boolean;
  source?: ReadingSource;
};

/* La fiche matière d'une note : seulement ce que la Data a documenté */
export type Material = {
  noteId: string;
  name: string;
  family?: string;
  tier?: string;
  description?: string;
  material?: string;
  origin?: string;
  obtained?: string;
  hold?: string;
  pairsWith?: string[];
  vigilance?: string;
  sources?: string[];
};

export type Api = {
  sessionTurn(universe: Universe, said: string, heard: Idea[]): Promise<Turn>;
  createBrief(universe: Universe, wishes: string): Promise<Brief>;
  /* Les notes gardées, parmi elles celles que la marque aime, et ce qu'elle a dit de chaque fiole */
  validateNotes(
    briefId: number,
    noteIds: string[],
    lovedNoteIds: string[],
    reactions?: Record<string, KitReaction>,
  ): Promise<Brief>;
  proposeFormula(briefId: number): Promise<Formula>;
  acceptFormula(briefId: number): Promise<Brief>;
  /* La fiche d'une note pour un univers : null si elle n'est pas documentée pour lui */
  material(noteId: string, universe: Universe): Promise<Material | null>;
  completeBrief(briefId: number, details: BriefDetails): Promise<Brief>;
  /* Sans `ids`, la liste du conseiller ; avec, seulement ces briefs-là */
  listBriefs(ids?: number[]): Promise<Brief[]>;
  potential(briefId: number): Promise<Potential>;
  giveFeedback(briefId: number, adjustments: string[]): Promise<Brief>;
};
