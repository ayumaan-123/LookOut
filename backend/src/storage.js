import fs from 'node:fs';
import path from 'node:path';
import Database from 'better-sqlite3';
import pg from 'pg';

const parse = (value, fallback) => {
  if (value && typeof value === 'object') return value;
  try { return value ? JSON.parse(value) : fallback; } catch { return fallback; }
};

function shape(row) {
  if (!row) return null;
  return {
    id: row.id,
    mode: row.mode,
    status: row.status,
    startedAt: row.started_at,
    finishedAt: row.finished_at,
    savedAt: row.finished_at,
    profile: parse(row.profile_json, {}),
    plan: parse(row.plan_json, null),
    kits: parse(row.kits_json, []),
    fallbackReason: row.fallback_reason || null,
  };
}

export class SqliteStore {
  constructor(file) {
    fs.mkdirSync(path.dirname(file), { recursive: true, mode: 0o700 });
    fs.chmodSync(path.dirname(file), 0o700);
    this.db = new Database(file);
    fs.chmodSync(file, 0o600);
    this.kind = 'sqlite';
    this.engine = 'better-sqlite3';
  }

  async init() {
    this.db.pragma('journal_mode = WAL');
    this.db.exec(`
      CREATE TABLE IF NOT EXISTS runs (
        id TEXT PRIMARY KEY,
        mode TEXT NOT NULL,
        status TEXT NOT NULL,
        started_at TEXT NOT NULL,
        finished_at TEXT,
        profile_json TEXT NOT NULL,
        plan_json TEXT,
        kits_json TEXT NOT NULL,
        fallback_reason TEXT
      );
      CREATE TABLE IF NOT EXISTS items (
        id TEXT PRIMARY KEY,
        run_id TEXT NOT NULL,
        opportunity_id TEXT NOT NULL,
        name TEXT NOT NULL,
        source TEXT NOT NULL,
        source_url TEXT NOT NULL,
        deadline TEXT,
        last_verified TEXT NOT NULL,
        status TEXT NOT NULL,
        rank INTEGER,
        data_json TEXT NOT NULL,
        FOREIGN KEY(run_id) REFERENCES runs(id) ON DELETE CASCADE
      );
      CREATE INDEX IF NOT EXISTS idx_runs_finished_at ON runs(finished_at DESC);
      CREATE INDEX IF NOT EXISTS idx_items_run_id ON items(run_id);
      CREATE INDEX IF NOT EXISTS idx_items_opportunity_id ON items(opportunity_id);
    `);
    this.saveRunStmt = this.db.prepare('INSERT OR REPLACE INTO runs (id, mode, status, started_at, finished_at, profile_json, plan_json, kits_json, fallback_reason) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)');
    this.deleteItemsStmt = this.db.prepare('DELETE FROM items WHERE run_id = ?');
    this.saveItemStmt = this.db.prepare('INSERT OR REPLACE INTO items (id, run_id, opportunity_id, name, source, source_url, deadline, last_verified, status, rank, data_json) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)');
    this.saveTransaction = this.db.transaction((run) => {
      this.saveRunStmt.run(run.id, run.mode, run.status, run.startedAt, run.finishedAt, JSON.stringify(run.profile), JSON.stringify(run.plan), JSON.stringify(run.kits), run.fallbackReason);
      this.deleteItemsStmt.run(run.id);
      for (const item of run.plan?.items ?? []) {
        this.saveItemStmt.run(`${run.id}:${item.opportunityId}`, run.id, item.opportunityId, item.title, item.source, item.sourceUrl, item.deadline, item.lastVerified, item.fit, item.rank, JSON.stringify(item));
      }
    });
  }

  async saveRun(run) { this.saveTransaction(run); }
  async listRuns(limit = 20) {
    return this.db.prepare('SELECT * FROM runs ORDER BY finished_at DESC LIMIT ?').all(limit).map(shape);
  }
  async getRun(id) { return shape(this.db.prepare('SELECT * FROM runs WHERE id = ?').get(id)); }
  async getItem(opportunityId) {
    const row = this.db.prepare('SELECT data_json FROM items WHERE opportunity_id = ? ORDER BY rowid DESC LIMIT 1').get(opportunityId);
    return parse(row?.data_json, null);
  }
  async deleteRun(id) { return this.db.prepare('DELETE FROM runs WHERE id = ?').run(id).changes > 0; }
  async purgeBefore(iso) { return this.db.prepare('DELETE FROM runs WHERE finished_at IS NOT NULL AND finished_at < ?').run(iso).changes; }
  async close() { this.db.close(); }
}

export class PostgresStore {
  constructor(url) {
    const parsed = new URL(url);
    const hostname = parsed.hostname;
    for (const key of ['sslmode', 'sslcert', 'sslkey', 'sslrootcert']) parsed.searchParams.delete(key);
    const local = ['localhost', '127.0.0.1', '::1'].includes(hostname);
    this.pool = new pg.Pool({ connectionString: parsed.toString(), ssl: local ? false : { rejectUnauthorized: true } });
    this.kind = 'postgres';
    this.engine = 'pg';
  }

  async init() {
    await this.pool.query(`
      CREATE TABLE IF NOT EXISTS runs (
        id TEXT PRIMARY KEY,
        mode TEXT NOT NULL,
        status TEXT NOT NULL,
        started_at TIMESTAMPTZ NOT NULL,
        finished_at TIMESTAMPTZ,
        profile_json JSONB NOT NULL,
        plan_json JSONB,
        kits_json JSONB NOT NULL,
        fallback_reason TEXT
      );
      CREATE TABLE IF NOT EXISTS items (
        id TEXT PRIMARY KEY,
        run_id TEXT NOT NULL REFERENCES runs(id) ON DELETE CASCADE,
        opportunity_id TEXT NOT NULL,
        name TEXT NOT NULL,
        source TEXT NOT NULL,
        source_url TEXT NOT NULL,
        deadline DATE,
        last_verified TIMESTAMPTZ NOT NULL,
        status TEXT NOT NULL,
        rank INTEGER,
        data_json JSONB NOT NULL
      );
      CREATE INDEX IF NOT EXISTS idx_runs_finished_at ON runs(finished_at DESC);
      CREATE INDEX IF NOT EXISTS idx_items_run_id ON items(run_id);
      CREATE INDEX IF NOT EXISTS idx_items_opportunity_id ON items(opportunity_id);
    `);
  }

  async saveRun(run) {
    const client = await this.pool.connect();
    try {
      await client.query('BEGIN');
      await client.query('INSERT INTO runs (id, mode, status, started_at, finished_at, profile_json, plan_json, kits_json, fallback_reason) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9) ON CONFLICT (id) DO UPDATE SET mode=EXCLUDED.mode,status=EXCLUDED.status,finished_at=EXCLUDED.finished_at,profile_json=EXCLUDED.profile_json,plan_json=EXCLUDED.plan_json,kits_json=EXCLUDED.kits_json,fallback_reason=EXCLUDED.fallback_reason', [run.id, run.mode, run.status, run.startedAt, run.finishedAt, run.profile, run.plan, run.kits, run.fallbackReason]);
      await client.query('DELETE FROM items WHERE run_id = $1', [run.id]);
      for (const item of run.plan?.items ?? []) {
        await client.query('INSERT INTO items (id, run_id, opportunity_id, name, source, source_url, deadline, last_verified, status, rank, data_json) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11)', [`${run.id}:${item.opportunityId}`, run.id, item.opportunityId, item.title, item.source, item.sourceUrl, item.deadline, item.lastVerified, item.fit, item.rank, item]);
      }
      await client.query('COMMIT');
    } catch (error) {
      await client.query('ROLLBACK');
      throw error;
    } finally { client.release(); }
  }

  async listRuns(limit = 20) { return (await this.pool.query('SELECT * FROM runs ORDER BY finished_at DESC LIMIT $1', [limit])).rows.map(shape); }
  async getRun(id) { return shape((await this.pool.query('SELECT * FROM runs WHERE id = $1', [id])).rows[0]); }
  async getItem(opportunityId) { return (await this.pool.query('SELECT data_json FROM items WHERE opportunity_id = $1 ORDER BY last_verified DESC LIMIT 1', [opportunityId])).rows[0]?.data_json ?? null; }
  async deleteRun(id) { return (await this.pool.query('DELETE FROM runs WHERE id = $1', [id])).rowCount > 0; }
  async purgeBefore(iso) { return (await this.pool.query('DELETE FROM runs WHERE finished_at IS NOT NULL AND finished_at < $1', [iso])).rowCount; }
  async close() { await this.pool.end(); }
}

export async function createStore(config) {
  if (config.databaseUrl) {
    try {
      const store = new PostgresStore(config.databaseUrl);
      await store.init();
      return { store, fallbackReason: null };
    } catch {
      const store = new SqliteStore(config.databasePath);
      await store.init();
      return { store, fallbackReason: 'PostgreSQL unavailable; using SQLite' };
    }
  }
  const store = new SqliteStore(config.databasePath);
  await store.init();
  return { store, fallbackReason: null };
}