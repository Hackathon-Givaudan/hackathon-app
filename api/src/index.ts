import express, {
  type ErrorRequestHandler,
  type Request,
  type Response,
} from 'express';
import { join } from 'node:path';
import pg from 'pg';
import { readDetails, readFeedback, type BriefDetails } from './details.js';
import { readReactions, type KitReactions } from './reactions.js';
import {
  getMaterial,
  getPotential,
  IaError,
  isRecord,
  proposeFormula,
  proposeNotes,
  sessionTurn,
  isIdea,
  MAX_HEARD,
  type Formula,
  type Note,
  type ReadingSource,
  type Universe,
} from './ia.js';

try {
  process.loadEnvFile();
} catch {
  // Pas de .env : la configuration vient de l'hébergeur
}

const PORT = Number(process.env.PORT ?? 3000);
const MAX_ID = 2_147_483_647;

type BriefStatus =
  | 'notes_proposed'
  | 'notes_validated'
  | 'formula_proposed'
  | 'formula_accepted';

type BriefRow = {
  id: number;
  universe: Universe;
  wishes: string;
  status: BriefStatus;
  proposed_notes: Note[];
  notes_source: ReadingSource;
  validated_notes: Note[];
  reactions: KitReactions;
  formula: Formula | null;
  details: BriefDetails;
  feedback: string[] | null;
  created_at: Date;
};

const db = new pg.Pool({ connectionString: process.env.DATABASE_URL });
const app = express();
app.disable('x-powered-by');
app.use(express.json());

/* Le schéma Brief de openapi.yaml : la formule a sa propre route */
function toBrief(row: BriefRow) {
  return {
    id: row.id,
    universe: row.universe,
    wishes: row.wishes,
    status: row.status,
    proposedNotes: row.proposed_notes,
    notesSource: row.notes_source,
    validatedNotes: row.validated_notes,
    reactions: row.reactions,
    details: row.details,
    // Absents tant qu'il n'y a ni formule ni retour
    formulaName: row.formula?.name,
    feedback: row.feedback ?? undefined,
    createdAt: row.created_at.toISOString(),
  };
}

function fail(res: Response, status: number, error: string) {
  res.status(status).json({ error });
}

/* Renvoie le brief, ou répond 404 et renvoie undefined */
async function findBrief(req: Request, res: Response) {
  const id = Number(req.params.briefId);
  const { rows } =
    Number.isInteger(id) && id >= 1 && id <= MAX_ID
      ? await db.query<BriefRow>('SELECT * FROM briefs WHERE id = $1', [id])
      : { rows: [] };
  if (!rows[0]) fail(res, 404, 'Brief introuvable');
  return rows[0];
}

app.get('/api/health', async (_req, res) => {
  const { rows } = await db.query('SELECT version()');
  res.json({ status: 'ok', db: rows[0].version });
});

/* Geste 1 : envoyer ses envies */
app.post('/api/briefs', async (req, res) => {
  const body: unknown = req.body;
  const universe = isRecord(body) ? body.universe : undefined;
  const wishes =
    isRecord(body) && typeof body.wishes === 'string' ? body.wishes.trim() : '';
  if (universe !== 'parfum' && universe !== 'arome') {
    return fail(res, 400, 'Univers inconnu : parfum ou arome');
  }
  if (wishes.length < 3) return fail(res, 400, 'Envies manquantes');
  if (wishes.length > 2000) {
    return fail(res, 400, 'Envies trop longues : 2000 caractères au plus');
  }

  const { notes, source } = await proposeNotes(universe, wishes);
  const { rows } = await db.query<BriefRow>(
    `INSERT INTO briefs (universe, wishes, proposed_notes, notes_source)
     VALUES ($1, $2, $3::jsonb, $4) RETURNING *`,
    [universe, wishes, JSON.stringify(notes), source],
  );
  res.status(201).json(toBrief(rows[0]));
});

/* La séance avec Aurore : un échange. L'API ne garde rien, le front renvoie ce qui a été entendu */
app.post('/api/session/turn', async (req, res) => {
  const body: unknown = req.body;
  const universe = isRecord(body) ? body.universe : undefined;
  const said = isRecord(body) && typeof body.said === 'string' ? body.said : '';
  const heard: unknown[] =
    isRecord(body) && Array.isArray(body.heard) ? body.heard : [];
  if (universe !== 'parfum' && universe !== 'arome') {
    return fail(res, 400, 'Univers inconnu : parfum ou arome');
  }
  if (said.length > 2000 || heard.length > MAX_HEARD || !heard.every(isIdea)) {
    return fail(res, 400, 'Échange invalide');
  }
  res.json(await sessionTurn(universe, said.trim(), heard.filter(isIdea)));
});

/* La fiche d'une matière, relayée depuis le service Data/IA */
app.get('/api/materials/:noteId', async (req, res) => {
  const noteId = req.params.noteId;
  if (!/^[a-z0-9-]{1,100}$/.test(noteId)) {
    return fail(res, 404, 'Cette note n’a pas encore de fiche');
  }
  // Une fiche est écrite pour un univers : « fraise » n'a pas de famille olfactive pour un aromaticien
  const universe = req.query.universe;
  if (universe !== 'parfum' && universe !== 'arome') {
    return fail(res, 400, 'Univers inconnu : parfum ou arome');
  }
  const material = await getMaterial(noteId, universe);
  if (!material) return fail(res, 404, 'Cette note n’a pas encore de fiche');
  res.json(material);
});

/* Les cinquante briefs les plus récents, pour le conseiller. Avec `ids`, seulement ceux-là : l'espace de
   la marque ne demande que les briefs créés depuis son navigateur, faute de comptes. */
app.get('/api/briefs', async (req, res) => {
  const asked = req.query.ids;
  if (asked === undefined) {
    const { rows } = await db.query<BriefRow>(
      'SELECT * FROM briefs ORDER BY created_at DESC, id DESC LIMIT 50',
    );
    return res.json({ briefs: rows.map(toBrief) });
  }
  const ids = typeof asked === 'string' ? asked.split(',').map(Number) : [];
  if (
    ids.length === 0 ||
    ids.length > 50 ||
    !ids.every((id) => Number.isInteger(id) && id > 0)
  ) {
    return fail(
      res,
      400,
      'Identifiants invalides : des entiers séparés par des virgules, 50 au plus',
    );
  }
  const { rows } = await db.query<BriefRow>(
    'SELECT * FROM briefs WHERE id = ANY($1::int[]) ORDER BY created_at DESC, id DESC',
    [ids],
  );
  res.json({ briefs: rows.map(toBrief) });
});

app.get('/api/briefs/:briefId', async (req, res) => {
  const brief = await findBrief(req, res);
  if (brief) res.json(toBrief(brief));
});

/* Compléter le brief : la route remplace l'ensemble des précisions */
app.put('/api/briefs/:briefId/details', async (req, res) => {
  const details = readDetails(req.body);
  if (typeof details === 'string') return fail(res, 400, details);
  const brief = await findBrief(req, res);
  if (!brief) return;
  const { rows } = await db.query<BriefRow>(
    'UPDATE briefs SET details = $1::jsonb WHERE id = $2 RETURNING *',
    [JSON.stringify(details), brief.id],
  );
  res.json(toBrief(rows[0]));
});

/* Le potentiel du brief pour le conseiller : calculé à la demande, rien n'est enregistré */
app.get('/api/briefs/:briefId/potential', async (req, res) => {
  const brief = await findBrief(req, res);
  if (!brief) return;
  res.json(
    await getPotential({
      universe: brief.universe,
      ...brief.details,
      closestReference: brief.formula?.name,
    }),
  );
});

/* Le retour après l'essai : renvoyer la route remplace le retour précédent */
app.post('/api/briefs/:briefId/feedback', async (req, res) => {
  const feedback = readFeedback(req.body);
  if (typeof feedback === 'string') return fail(res, 400, feedback);
  const brief = await findBrief(req, res);
  if (!brief) return;
  if (brief.status !== 'formula_accepted') {
    return fail(res, 409, 'Demandez d’abord votre échantillon');
  }
  const { rows } = await db.query<BriefRow>(
    'UPDATE briefs SET feedback = $1::jsonb WHERE id = $2 RETURNING *',
    [JSON.stringify(feedback), brief.id],
  );
  res.json(toBrief(rows[0]));
});

/* Geste 2 : valider les notes */
app.put('/api/briefs/:briefId/notes', async (req, res) => {
  const body: unknown = req.body;
  const noteIds: unknown[] =
    isRecord(body) && Array.isArray(body.noteIds) ? body.noteIds : [];
  if (noteIds.length === 0 || !noteIds.every((id) => typeof id === 'string')) {
    return fail(res, 400, 'Gardez au moins une note');
  }

  const brief = await findBrief(req, res);
  if (!brief) return;
  if (brief.status === 'formula_accepted') {
    return fail(res, 409, 'La formule est acceptée : ce brief est terminé');
  }
  const unknown = noteIds.find(
    (id) => !brief.proposed_notes.some((note) => note.id === id),
  );
  if (unknown !== undefined) {
    return fail(res, 400, `Note inconnue : ${unknown}`);
  }
  // Les notes aimées, parmi celles gardées : « Je l'aime » pèse plus que « Un peu » dans le choix de la formule
  const loved: unknown[] =
    isRecord(body) && Array.isArray(body.lovedNoteIds) ? body.lovedNoteIds : [];
  if (!loved.every((id) => typeof id === 'string' && noteIds.includes(id))) {
    return fail(res, 400, 'Une note aimée doit être une note gardée');
  }

  // Ce que la marque a dit de chaque fiole, gardée ou écartée : le conseiller le lit, aucun calcul ne s'en sert
  const reactions = readReactions(
    isRecord(body) ? body.reactions : undefined,
    brief.proposed_notes.map((note) => note.id),
  );
  if (typeof reactions === 'string') return fail(res, 400, reactions);

  // Changer les notes rend caduque une formule déjà proposée
  const validated = brief.proposed_notes
    .filter((note) => noteIds.includes(note.id))
    .map((note) => (loved.includes(note.id) ? { ...note, loved: true } : note));
  const { rows } = await db.query<BriefRow>(
    `UPDATE briefs
     SET validated_notes = $1::jsonb, reactions = $2::jsonb, status = 'notes_validated', formula = NULL
     WHERE id = $3 RETURNING *`,
    [JSON.stringify(validated), JSON.stringify(reactions), brief.id],
  );
  res.json(toBrief(rows[0]));
});

/* Geste 3 : recevoir une formule */
app.post('/api/briefs/:briefId/formula', async (req, res) => {
  const brief = await findBrief(req, res);
  if (!brief) return;
  // Rappeler la route renvoie la même formule, sans rappeler le service
  if (brief.formula) return void res.json(brief.formula);
  if (brief.status === 'notes_proposed') {
    return fail(res, 409, 'Validez les notes avant de demander une formule');
  }

  // Les notes proposées puis retirées : la formule doit dire si elle en contient une
  const keptIds = brief.validated_notes.map((note) => note.id);
  const formula = await proposeFormula(
    brief.universe,
    brief.wishes,
    keptIds,
    brief.proposed_notes
      .map((note) => note.id)
      .filter((id) => !keptIds.includes(id)),
    brief.validated_notes.filter((note) => note.loved).map((note) => note.id),
  );
  await db.query(
    `UPDATE briefs SET formula = $1::jsonb, status = 'formula_proposed'
     WHERE id = $2`,
    [JSON.stringify(formula), brief.id],
  );
  res.json(formula);
});

/* Geste 4 : accepter la formule */
app.post('/api/briefs/:briefId/formula/acceptance', async (req, res) => {
  const brief = await findBrief(req, res);
  if (!brief) return;
  if (!brief.formula) return fail(res, 409, 'Aucune formule à accepter');

  const { rows } = await db.query<BriefRow>(
    `UPDATE briefs SET status = 'formula_accepted' WHERE id = $1 RETURNING *`,
    [brief.id],
  );
  res.json(toBrief(rows[0]));
});

app.use('/api', (_req, res) => fail(res, 404, 'Route inconnue'));

/* En production, l'API sert aussi le front construit : une seule adresse, pas de CORS.
   Vite met une empreinte dans le nom des fichiers de assets/ : le navigateur peut les garder. */
const WEB_DIST = process.env.WEB_DIST;
if (WEB_DIST) {
  app.use(
    '/assets',
    express.static(join(WEB_DIST, 'assets'), { immutable: true, maxAge: '1y' }),
  );
  app.use(express.static(WEB_DIST));
}

/* Toute erreur sort au format { "error": "…" } du contrat */
const onError: ErrorRequestHandler = (error, _req, res, next) => {
  if (res.headersSent) return next(error);
  if (error instanceof IaError) return fail(res, error.status, error.message);
  if (isRecord(error) && error.type === 'entity.parse.failed') {
    return fail(res, 400, 'JSON invalide');
  }
  console.error(error);
  fail(res, 500, 'Erreur interne');
};
app.use(onError);

app.listen(PORT, () => console.log(`API sur http://localhost:${PORT}`));
