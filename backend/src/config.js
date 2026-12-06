import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.dirname(fileURLToPath(new URL('../server.mjs', import.meta.url)));
const split = (value = '') => value.split(',').map((item) => item.trim()).filter((item) => item && item !== '*');
const integer = (value, fallback) => {
  const parsed = Number.parseInt(value ?? '', 10);
  return Number.isFinite(parsed) && parsed > 0 ? parsed : fallback;
};

export function buildConfig(overrides = {}) {
  const appUrl = process.env.APP_URL?.trim();
  const allowedOrigins = new Set([
    ...split(process.env.CORS_ORIGINS),
    ...(appUrl ? [appUrl] : []),
    'http://localhost:3000',
    'http://127.0.0.1:3000',
  ]);
  return {
    port: Number(process.env.LOOKOUT_NODE_PORT),
    dataDir: process.env.LOOKOUT_DATA_DIR || path.join(ROOT, 'data'),
    databaseUrl: process.env.DATABASE_URL || null,
    databasePath: process.env.LOOKOUT_DB_PATH || path.join(ROOT, 'data', 'lookout.sqlite'),
    allowedOrigins: [...allowedOrigins],
    tinyfishApiKey: process.env.TINYFISH_API_KEY || null,
    rateLimitMax: integer(process.env.RATE_LIMIT_MAX, 120),
    rateLimitWindowMs: integer(process.env.RATE_LIMIT_WINDOW_MS, 60_000),
    sseConnectionLimit: integer(process.env.SSE_CONNECTION_LIMIT, 20),
    maxActiveRuns: integer(process.env.MAX_ACTIVE_RUNS, 8),
    runTimeoutMs: integer(process.env.RUN_TIMEOUT_MS, 120_000),
    retentionDays: integer(process.env.RETENTION_DAYS, 30),
    retentionSweepMs: integer(process.env.RETENTION_SWEEP_MS, 21_600_000),
    ...overrides,
  };
}