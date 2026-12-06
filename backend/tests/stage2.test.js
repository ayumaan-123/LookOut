import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import test from 'node:test';
import request from 'supertest';
import { buildConfig } from '../src/config.js';
import { createStore } from '../src/storage.js';
import { RunManager } from '../src/runManager.js';
import { createApp } from '../src/app.js';

async function runtime(overrides = {}) {
  const dir = await fs.mkdtemp(path.join(os.tmpdir(), 'lookout-stage2-'));
  const config = buildConfig({ dataDir: dir, databasePath: path.join(dir, 'test.sqlite'), allowedOrigins: ['https://allowed.example'], tinyfishApiKey: null, rateLimitMax: 500, rateLimitWindowMs: 60_000, retentionDays: 30, ...overrides });
  const { store } = await createStore(config);
  const fetchImpl = async () => new Response('', { status: 200 });
  const manager = new RunManager({ store, config, fetchImpl });
  await manager.init();
  const app = createApp({ config, store, manager, fetchImpl });
  return { dir, config, store, manager, app, async close() { await store.close(); await fs.rm(dir, { recursive: true, force: true }); } };
}

test('health and security headers are strict', async () => {
  const rt = await runtime();
  try {
    const response = await request(rt.app).get('/api/health').expect(200);
    assert.equal(response.body.ok, true);
    assert.equal(response.body.mode, 'replay');
    assert.equal(response.body.db, 'sqlite');
    assert.match(response.headers['content-security-policy'], /default-src 'none'/);
    assert.equal(response.headers['x-content-type-options'], 'nosniff');
    assert.equal(response.headers['x-powered-by'], undefined);
    const fallback = await request(rt.app).get('/api/test-tinyfish').expect(200);
    assert.deepEqual(fallback.body, { ok: false, status: null, sampleTitle: 'TINYFISH_API_KEY is not configured' });
  } finally { await rt.close(); }
});

test('CORS, Zod validation, body limit and sensitive fields reject safely', async () => {
  const rt = await runtime();
  try {
    await request(rt.app).post('/api/runs').set('Origin', 'https://unauthorized.example').send({ mode: 'mock', speed: 1 }).expect(403);
    await request(rt.app).post('/api/runs').send({ mode: 'invalid', speed: 1 }).expect(400);
    await request(rt.app).post('/api/runs').send({ mode: 'mock', speed: 1, profile: { fullName: 'must stay local' } }).expect(400);
    await request(rt.app).post('/api/runs').set('Content-Type', 'application/json').send(JSON.stringify({ mode: 'mock', speed: 1, padding: 'x'.repeat(17_000) })).expect(413);
    const safe = await request(rt.app).get('/api/health').set('Origin', 'https://allowed.example').expect(200);
    assert.equal(safe.body.ok, true);
  } finally { await rt.close(); }
});

test('rate limit returns 429 and Retry-After', async () => {
  const rt = await runtime({ rateLimitMax: 2 });
  try {
    await request(rt.app).get('/api/health').set('X-Forwarded-For', '198.51.100.1').set('CF-Connecting-IP', '198.51.100.1').expect(200);
    await request(rt.app).get('/api/health').set('X-Forwarded-For', '203.0.113.2').set('CF-Connecting-IP', '203.0.113.2').expect(200);
    const limited = await request(rt.app).get('/api/health').set('X-Forwarded-For', '192.0.2.3').set('CF-Connecting-IP', '192.0.2.3').expect(429);
    assert.ok(limited.headers['retry-after']);
  } finally { await rt.close(); }
});

test('SSE run, history, re-judge, re-check and draft kits work end to end', async () => {
  const rt = await runtime();
  const server = rt.app.listen(0, '127.0.0.1');
  await new Promise((resolve) => server.once('listening', resolve));
  const base = `http://127.0.0.1:${server.address().port}`;
  try {
    const started = await fetch(`${base}/api/runs`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ mode: 'mock', speed: 4, profile: { course: 'B.Tech', branch: 'Computer Engineering', year: '2', state: 'Maharashtra', category: 'OBC' } }) });
    assert.equal(started.status, 201);
    const { runId, streamUrl } = await started.json();
    assert.equal(streamUrl, `/api/runs/${runId}/stream`);

    const stream = await fetch(`${base}${streamUrl}`);
    assert.equal(stream.status, 200);
    const reader = stream.body.getReader();
    const decoder = new TextDecoder();
    let text = '';
    while (!text.includes('"kind":"run.complete"')) {
      const { value, done } = await reader.read();
      if (done) break;
      text += decoder.decode(value, { stream: true });
    }
    await reader.cancel();
    const events = text.split('\n').filter((line) => line.startsWith('data: ')).map((line) => JSON.parse(line.slice(6)));
    assert.ok(events.some((event) => event.agent === 'Mayor Tara'));
    assert.ok(events.some((event) => event.agent === 'Scout'));
    assert.ok(events.some((event) => event.agent === 'Libby'));
    assert.ok(events.some((event) => event.agent === 'Gita'));
    for (const event of events) for (const field of ['agent', 'building', 'portal', 'status', 'message', 'findingsCount', 'timestamp']) assert.ok(Object.hasOwn(event, field));

    const resumedStream = await fetch(`${base}${streamUrl}`, { headers: { 'Last-Event-ID': '5' } });
    const resumedText = await resumedStream.text();
    const resumedIds = resumedText.split('\n').filter((line) => line.startsWith('id: ')).map((line) => Number(line.slice(4)));
    assert.equal(resumedIds[0], 6);

    await new Promise((resolve) => setTimeout(resolve, 250));
    const history = await (await fetch(`${base}/api/history`)).json();
    assert.equal(history.runs.length, 1);
    const detail = await (await fetch(`${base}/api/history/${runId}`)).json();
    assert.equal(detail.plan.items.length, 5);
    for (const item of detail.plan.items) {
      assert.match(item.sourceUrl, /^https:\/\//);
      assert.ok(item.lastVerified);
      assert.equal(item.deadline, null);
    }

    const judged = await fetch(`${base}/api/runs/${runId}/re-judge`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ profile: { state: 'Maharashtra', category: 'OBC' } }) });
    assert.equal(judged.status, 200);
    const rechecked = await fetch(`${base}/api/items/nsp-scholarships/re-check`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: '{}' });
    assert.equal(rechecked.status, 200);
    const draft = await fetch(`${base}/api/draft-kits`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ portal: 'NSP', profile: { institution: 'Example College', course: 'B.Tech' } }) });
    assert.equal(draft.status, 201);
    const draftBody = await draft.json();
    assert.equal(draftBody.kit.portal, 'NSP');
    assert.equal(draftBody.kit.deadline, null);

    const jsonl = await fs.readFile(path.join(rt.dir, 'runs', `${runId}.jsonl`), 'utf8');
    assert.ok(jsonl.includes('run.complete'));
    assert.ok(!jsonl.includes('must stay local'));
  } finally {
    await new Promise((resolve) => server.close(resolve));
    await rt.close();
  }
});

test('failed history is readable and in-memory/JSONL retention is bounded', async () => {
  const rt = await runtime();
  try {
    const finishedAt = new Date().toISOString();
    await rt.store.saveRun({ id: '00000000-0000-4000-8000-000000000001', mode: 'replay', status: 'failed', startedAt: finishedAt, finishedAt, profile: {}, plan: null, kits: [], fallbackReason: 'safe failure' });
    const detail = await rt.manager.historyDetail('00000000-0000-4000-8000-000000000001');
    assert.equal(detail.status, 'failed');
    assert.equal(detail.plan, null);

    rt.manager.maxRememberedRuns = 2;
    for (let index = 0; index < 5; index += 1) {
      rt.manager.runs.set(`run-${index}`, { id: `run-${index}`, status: 'complete', startedAt: new Date(Date.now() + index).toISOString(), finishedAt: new Date(Date.now() + index).toISOString(), events: [], clients: new Set() });
    }
    rt.manager.evictCompleted();
    assert.equal(rt.manager.runs.size, 2);

    const oldFile = path.join(rt.dir, 'runs', 'old.jsonl');
    await fs.writeFile(oldFile, '{}\n');
    const oldTime = new Date('2020-01-01T00:00:00.000Z');
    await fs.utimes(oldFile, oldTime, oldTime);
    const removed = await rt.manager.purgeFilesBefore('2021-01-01T00:00:00.000Z');
    assert.equal(removed, 1);

    rt.manager.config.sseConnectionLimit = 1;
    rt.manager.runs.set('00000000-0000-4000-8000-000000000002', { id: '00000000-0000-4000-8000-000000000002', status: 'running', startedAt: finishedAt, events: [], clients: new Set() });
    const fakeRequest = { get: () => null };
    const fakeResponse = { status() { return this; }, set() { return this; }, flushHeaders() {}, write() {}, on() { return this; } };
    assert.equal(rt.manager.subscribe('00000000-0000-4000-8000-000000000002', fakeRequest, fakeResponse), true);
    assert.equal(rt.manager.subscribe('00000000-0000-4000-8000-000000000002', fakeRequest, fakeResponse), 'limited');

    rt.manager.fetchImpl = async () => new Response(null, { status: 302, headers: { Location: 'https://untrusted.example/' } });
    const redirect = await rt.manager.checkUrl({ opportunityId: 'redirect-check', sourceUrl: 'https://scholarships.gov.in/' });
    assert.equal(redirect.status, 'unverified');
    assert.match(redirect.reason, /HTTP 302/);
  } finally { await rt.close(); }
});