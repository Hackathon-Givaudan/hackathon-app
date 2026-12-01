/* Le seul fichier de l'API qui parle au service Data/IA (ia/) : une fonction par route.
   Les types sont ceux de openapi.yaml. */

export type Universe = 'parfum' | 'arome';

export type Note = {
  id: string;
  label: string;
  family: string;
  reason?: string;
  /* Sur une note validée : la marque a dit qu'elle l'aimait */
  loved?: boolean;
};

/* D'où vient la lecture des mots de la marque : le modèle en direct, sa réponse calculée à l'avance, ou aucun modèle */
export type ReadingSource = 'cache' | 'direct' | 'sans_modele';

const SOURCES = ['cache', 'direct', 'sans_modele'];

function isSource(value: unknown): value is ReadingSource {
  return typeof value === 'string' && SOURCES.includes(value);
}

export type Formula = {
  id: string;
  name: string;
  notes: { note: Note; share: number }[];
  explanation: string;
  /* La formule contient une note écartée : à lire avant l'explication */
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
  /* Deux versions pour un parfum : plus fraîche, plus chaude. Vide pour un arôme */
  versions?: { id: string; title: string; accent: string[]; why: string }[];
};

/* Une erreur du service, déjà traduite dans le code HTTP que l'API renvoie */
export class IaError extends Error {
  constructor(
    readonly status: 400 | 404 | 502,
    message: string,
  ) {
    super(message);
  }
}

const UNAVAILABLE = 'Service IA indisponible, réessayez';
const TIMEOUT_MS = 30_000;

export function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null;
}

function isNote(value: unknown): value is Note {
  return (
    isRecord(value) &&
    typeof value.id === 'string' &&
    typeof value.label === 'string' &&
    typeof value.family === 'string' &&
    (value.reason === undefined || typeof value.reason === 'string')
  );
}

function isFormula(value: unknown): value is Formula {
  return (
    isRecord(value) &&
    typeof value.id === 'string' &&
    typeof value.name === 'string' &&
    typeof value.explanation === 'string' &&
    (value.warning === undefined || typeof value.warning === 'string') &&
    typeof value.source === 'string' &&
    Array.isArray(value.notes) &&
    value.notes.every(
      (item) =>
        isRecord(item) && isNote(item.note) && Number.isInteger(item.share),
    )
  );
}

/* Sans corps, l'appel est un GET */
async function call(path: string, body?: unknown): Promise<unknown> {
  // Lu à chaque appel : api/.env est chargé après l'import de ce fichier
  const baseUrl = process.env.DATA_AI_URL;
  if (!baseUrl) throw new IaError(502, UNAVAILABLE);

  let response: Response;
  try {
    response = await fetch(`${baseUrl}${path}`, {
      method: body === undefined ? 'GET' : 'POST',
      headers:
        body === undefined ? undefined : { 'Content-Type': 'application/json' },
      body: body === undefined ? undefined : JSON.stringify(body),
      signal: AbortSignal.timeout(TIMEOUT_MS),
    });
  } catch {
    throw new IaError(502, UNAVAILABLE);
  }
  const data: unknown = await response.json().catch(() => null);

  // 422 : le service a compris la demande, mais rien ne lui correspond
  if (response.status === 422) {
    const detail = isRecord(data) ? data.detail : undefined;
    throw new IaError(
      400,
      typeof detail === 'string'
        ? detail
        : 'Rien ne correspond à cette demande',
    );
  }
  if (response.status === 404) throw new IaError(404, 'Introuvable');
  if (!response.ok) throw new IaError(502, UNAVAILABLE);
  return data;
}

export async function proposeNotes(
  universe: Universe,
  wishes: string,
): Promise<{ notes: Note[]; source: ReadingSource }> {
  const data = await call('/notes', { universe, wishes });
  const notes = isRecord(data) ? data.notes : undefined;
  const source = isRecord(data) ? data.source : undefined;
  if (
    !Array.isArray(notes) ||
    notes.length === 0 ||
    !notes.every(isNote) ||
    !isSource(source)
  ) {
    throw new IaError(502, UNAVAILABLE);
  }
  return { notes, source };
}

export async function proposeFormula(
  universe: Universe,
  wishes: string,
  noteIds: string[],
  rejectedNoteIds: string[],
  lovedNoteIds: string[],
): Promise<Formula> {
  const data = await call('/formula', {
    universe,
    wishes,
    noteIds,
    rejectedNoteIds,
    lovedNoteIds,
  });
  if (!isFormula(data)) throw new IaError(502, UNAVAILABLE);
  return data;
}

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

const KINDS = ['usage', 'ambiance', 'emotion', 'sensation'];
/* Bornes de ce que le front renvoie à chaque échange : une séance ne retient que quelques idées */
export const MAX_HEARD = 50;
const MAX_LABEL = 100;
const MAX_QUOTE = 200;

export function isIdea(value: unknown): value is Idea {
  return (
    isRecord(value) &&
    typeof value.kind === 'string' &&
    KINDS.includes(value.kind) &&
    typeof value.label === 'string' &&
    value.label.length <= MAX_LABEL &&
    typeof value.quote === 'string' &&
    value.quote.length <= MAX_QUOTE
  );
}

/* Un échange de la séance : ce qu'Aurore répond, et ce qu'elle a entendu */
export async function sessionTurn(
  universe: Universe,
  said: string,
  heard: Idea[],
): Promise<Turn> {
  const data = await call('/session/turn', { universe, said, heard });
  if (
    !isRecord(data) ||
    typeof data.reply !== 'string' ||
    typeof data.done !== 'boolean' ||
    !Array.isArray(data.heard) ||
    !data.heard.every(isIdea) ||
    (data.source !== undefined && !isSource(data.source))
  ) {
    throw new IaError(502, UNAVAILABLE);
  }
  return {
    reply: data.reply,
    heard: data.heard,
    done: data.done,
    source: data.source,
  };
}

/* La fiche d'une matière, telle que le service la donne : seuls noteId et name sont sûrs */
export type Material = { noteId: string; name: string } & Record<
  string,
  unknown
>;

/* La fiche d'une note pour un univers, ou null si la Data ne l'a pas documentée pour lui */
export async function getMaterial(
  noteId: string,
  universe: Universe,
): Promise<Material | null> {
  let data: unknown;
  try {
    data = await call(
      `/materials/${encodeURIComponent(noteId)}?universe=${universe}`,
    );
  } catch (error) {
    if (error instanceof IaError && error.status === 404) return null;
    throw error;
  }
  if (
    !isRecord(data) ||
    typeof data.noteId !== 'string' ||
    typeof data.name !== 'string'
  ) {
    throw new IaError(502, UNAVAILABLE);
  }
  return data as Material;
}

export type Potential = {
  criteria: { id: string; label: string; status: string; reason: string }[];
  favorable: number;
  suggestion: string;
  suggestionLabel: string;
  note: string;
};

function isPotential(value: unknown): value is Potential {
  return (
    isRecord(value) &&
    Number.isInteger(value.favorable) &&
    typeof value.suggestion === 'string' &&
    typeof value.suggestionLabel === 'string' &&
    typeof value.note === 'string' &&
    Array.isArray(value.criteria) &&
    value.criteria.every(
      (item) =>
        isRecord(item) &&
        typeof item.id === 'string' &&
        typeof item.label === 'string' &&
        typeof item.status === 'string' &&
        typeof item.reason === 'string',
    )
  );
}

/* Le potentiel d'un brief : sept critères calculés par des règles écrites, sans modèle */
export async function getPotential(
  brief: Record<string, unknown>,
): Promise<Potential> {
  const data = await call('/potential', brief);
  if (!isPotential(data)) throw new IaError(502, UNAVAILABLE);
  return data;
}
