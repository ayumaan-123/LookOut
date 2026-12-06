import express from 'express';
import helmet from 'helmet';
import cors from 'cors';
import { rateLimit } from 'express-rate-limit';
import { z } from 'zod';
import { buildDraftKit } from './runManager.js';

const idSchema = z.string().uuid();
const documentSchema = z.object({
  incomeCertificate: z.boolean().optional(),
  casteValidity: z.boolean().optional(),
  domicile: z.boolean().optional(),
  bonafide: z.boolean().optional(),
  marksheets: z.boolean().optional(),
  bankPassbook: z.boolean().optional(),
}).strict();
export const profileSchema = z.object({
  institution: z.string().trim().min(1).max(140).optional(),
  course: z.string().trim().min(1).max(80).optional(),
  branch: z.string().trim().min(1).max(80).optional(),
  year: z.union([z.number().int().min(1).max(8), z.string().trim().min(1).max(24)]).optional(),
  state: z.string().trim().min(1).max(60).optional(),
  domicileStatus: z.string().trim().min(1).max(80).optional(),
  category: z.enum(['General', 'OBC', 'SC', 'ST', 'EWS', 'Minority']).optional(),
  incomeBand: z.string().trim().min(1).max(60).optional(),
  academicScore: z.string().trim().min(1).max(32).optional(),
  disability: z.boolean().optional(),
  firstGen: z.boolean().optional(),
  documents: documentSchema.optional(),
}).strict();

const runSchema = z.object({ mode: z.enum(['live', 'replay', 'mock']), speed: z.union([z.literal(1), z.literal(2), z.literal(4)]).default(1), profile: profileSchema.optional() }).strict();
const controlSchema = z.object({ paused: z.boolean().optional(), speed: z.union([z.literal(1), z.literal(2), z.literal(4)]).optional() }).strict().refine((value) => value.paused !== undefined || value.speed !== undefined);
const rejudgeSchema = z.object({ runId: idSchema.optional(), historyId: idSchema.optional(), profile: profileSchema.default({}) }).strict().refine((value) => value.runId || value.historyId);
const canonicalRejudgeSchema = z.object({ profile: profileSchema.default({}) }).strict();
const itemInput = z.object({ opportunityId: z.string().trim().min(1).max(100), title: z.string().trim().min(1).max(200), deadline: z.string().date().nullable(), source: z.string().trim().min(1).max(60), sourceUrl: z.string().url() }).strict();
const recheckSchema = z.object({ runId: idSchema.nullable().optional(), items: z.array(itemInput).min(1).max(20) }).strict();
const emptySchema = z.object({}).strict();
const draftSchema = z.object({ portal: z.enum(['NSP', 'MahaDBT', 'Buddy4Study']), profile: profileSchema.default({}) }).strict();

const sensitiveKey = /(password|passcode|otp|aadhaar|aadhar|token|secret|api.?key)/i;
function originAllowed(origin, allowedOrigins, requestHost = '') {
  if (!origin || allowedOrigins.includes(origin)) return true;
  try {
    const url = new URL(origin);
    return ['http:', 'https:'].includes(url.protocol) && Boolean(requestHost) && url.host === requestHost;
  } catch { return false; }
}
function containsSensitiveKey(value) {
  if (!value || typeof value !== 'object') return false;
  return Object.entries(value).some(([key, child]) => sensitiveKey.test(key) || containsSensitiveKey(child));
}

const validate = (schema) => (req, res, next) => {
  const parsed = schema.safeParse(req.body ?? {});
  if (!parsed.success) return res.status(400).json({ error: 'Invalid request payload' });
  req.validated = parsed.data;
  next();
};

function safeId(value) {
  const parsed = idSchema.safeParse(value);
  return parsed.success ? parsed.data : null;
}

export function createApp({ config, store, manager, fetchImpl = globalThis.fetch }) {
  const app = express();
  app.disable('x-powered-by');
  app.set('trust proxy', false);
  app.use(helmet({
    contentSecurityPolicy: { useDefaults: false, directives: { defaultSrc: ["'none'"], baseUri: ["'none'"], formAction: ["'none'"], frameAncestors: ["'none'"] } },
    crossOriginEmbedderPolicy: false,
  }));
  app.use((req, res, next) => {
    const origin = req.get('Origin');
    if (!originAllowed(origin, config.allowedOrigins, req.get('x-lookout-origin-host'))) return res.status(403).json({ error: 'Origin not allowed' });
    next();
  });
  app.use(cors({ origin: (origin, callback) => callback(null, originAllowed(origin, config.allowedOrigins)), credentials: false, methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'], allowedHeaders: ['Content-Type', 'Last-Event-ID'] }));
  app.use('/api', (req, res, next) => { res.set('Cache-Control', 'no-store'); next(); });
  app.use('/api', rateLimit({ windowMs: config.rateLimitWindowMs, limit: config.rateLimitMax, standardHeaders: 'draft-7', legacyHeaders: false, validate: { xForwardedForHeader: false }, message: { error: 'Too many requests' } }));
  app.use(express.json({ limit: '16kb', strict: true }));
  app.use((req, res, next) => {
    if (['POST', 'PUT'].includes(req.method) && containsSensitiveKey(req.body)) return res.status(400).json({ error: 'Sensitive credential fields are not accepted' });
    next();
  });

  app.get('/api/health', async (_req, res) => {
    const runs = await store.listRuns(1);
    res.json({
      ok: true,
      mode: config.tinyfishApiKey ? 'live' : 'replay',
      defaultMode: config.tinyfishApiKey ? 'live' : 'replay',
      db: store.kind,
      database: { kind: store.kind === 'postgres' ? 'postgres' : 'local', engine: store.engine },
      tinyfishKeyPresent: Boolean(config.tinyfishApiKey),
      keyPresent: Boolean(config.tinyfishApiKey),
      limits: { policy: 'shared across /api', apiPerMinute: config.rateLimitMax, runPerMinute: config.rateLimitMax, recheckPerMinute: config.rateLimitMax, readPerMinute: config.rateLimitMax, sseConnections: config.sseConnectionLimit },
      cache: { ...manager.cacheStats(), kind: 'bounded recent runs' },
      retention: { days: config.retentionDays, ...manager.retentionState },
      lastRunAt: manager.lastRunAt || runs[0]?.finishedAt || null,
    });
  });

  app.get('/api/test-tinyfish', async (_req, res) => {
    if (!config.tinyfishApiKey) return res.json({ ok: false, status: null, sampleTitle: 'TINYFISH_API_KEY is not configured' });
    try {
      const response = await fetchImpl('https://api.search.tinyfish.ai?query=NSP%20scholarship%20portal%20India', { headers: { 'X-API-Key': config.tinyfishApiKey }, signal: AbortSignal.timeout(6500) });
      if (!response.ok) return res.json({ ok: false, status: response.status, sampleTitle: response.status === 401 ? 'TinyFish authorization failed' : 'TinyFish search request failed' });
      const body = await response.json();
      return res.json({ ok: true, status: response.status, sampleTitle: body?.results?.[0]?.title || body?.results?.[0]?.snippet || 'TinyFish source reached' });
    } catch { return res.json({ ok: false, status: null, sampleTitle: 'Unable to reach TinyFish' }); }
  });

  app.post('/api/runs', validate(runSchema), async (req, res) => {
    const created = await manager.create(req.validated);
    return created ? res.status(201).json(created) : res.status(429).set('Retry-After', '30').json({ error: 'Too many active runs' });
  });
  app.get('/api/runs', async (_req, res) => res.json({ store: store.kind === 'postgres' ? 'postgres' : 'local', runs: await manager.runList() }));
  app.get('/api/runs/:id', async (req, res) => {
    const id = safeId(req.params.id);
    if (!id) return res.status(400).json({ error: 'Invalid run id' });
    const run = await manager.runDetail(id);
    return run ? res.json(run) : res.status(404).json({ error: 'Run not found' });
  });
  app.delete('/api/runs/:id', async (req, res) => {
    const id = safeId(req.params.id);
    if (!id) return res.status(400).json({ error: 'Invalid run id' });
    const deleted = await manager.deleteRun(id);
    return deleted ? res.status(204).end() : res.status(404).json({ error: 'Run not found' });
  });
  const stream = (req, res) => {
    const id = safeId(req.params.id);
    if (!id) return res.status(400).json({ error: 'Invalid run id' });
    const result = manager.subscribe(id, req, res);
    if (result === 'limited') return res.status(429).set('Retry-After', '60').json({ error: 'Too many event streams' });
    return result || res.status(404).json({ error: 'Run not found' });
  };
  app.get('/api/runs/:id/stream', stream);
  app.get('/api/runs/:id/events', stream);
  app.get('/api/runs/:id/control', (req, res) => {
    const id = safeId(req.params.id);
    const run = id ? manager.runs.get(id) : null;
    return run ? res.json({ control: { paused: run.paused, speed: run.speed } }) : res.status(404).json({ error: 'Run not found' });
  });
  app.post('/api/runs/:id/control', validate(controlSchema), (req, res) => {
    const id = safeId(req.params.id);
    const control = id ? manager.control(id, req.validated) : null;
    return control ? res.json({ control }) : res.status(404).json({ error: 'Run not found' });
  });

  app.get('/api/history', async (_req, res) => res.json({ runs: await manager.history() }));
  app.get('/api/history/compare', async (req, res) => {
    const a = safeId(req.query.a), b = safeId(req.query.b);
    if (!a || !b) return res.status(400).json({ error: 'Invalid history ids' });
    const comparison = await manager.compare(a, b);
    return comparison ? res.json(comparison) : res.status(404).json({ error: 'History entry not found' });
  });
  app.get('/api/history/:id', async (req, res) => {
    const id = safeId(req.params.id);
    const run = id ? await manager.historyDetail(id) : null;
    return run ? res.json(run) : res.status(id ? 404 : 400).json({ error: id ? 'History entry not found' : 'Invalid history id' });
  });

  app.post('/api/runs/:id/re-judge', validate(canonicalRejudgeSchema), async (req, res) => {
    const id = safeId(req.params.id);
    const plan = id ? await manager.rejudge(id, req.validated.profile) : null;
    return plan ? res.json({ plan }) : res.status(id ? 404 : 400).json({ error: id ? 'Run not found' : 'Invalid run id' });
  });
  app.post('/api/rejudge', validate(rejudgeSchema), async (req, res) => {
    const id = req.validated.runId || req.validated.historyId;
    const plan = await manager.rejudge(id, req.validated.profile);
    return plan ? res.json({ plan }) : res.status(404).json({ error: 'Run not found' });
  });

  app.post('/api/items/:id/re-check', validate(emptySchema), async (req, res) => {
    const result = await manager.recheckItem(req.params.id);
    return result ? res.json(result) : res.status(404).json({ error: 'Item not found' });
  });
  app.post('/api/recheck', validate(recheckSchema), async (req, res) => res.json(await manager.recheckItems(req.validated.items)));
  app.post('/api/draft-kits', validate(draftSchema), (req, res) => res.status(201).json({ kit: buildDraftKit(req.validated.portal, req.validated.profile) }));

  app.use('/api', (_req, res) => res.status(404).json({ error: 'Endpoint not found' }));
  app.use((error, _req, res, _next) => {
    if (error?.type === 'entity.too.large') return res.status(413).json({ error: 'Request body too large' });
    if (error instanceof SyntaxError) return res.status(400).json({ error: 'Invalid JSON body' });
    return res.status(500).json({ error: 'Internal server error' });
  });
  return app;
}