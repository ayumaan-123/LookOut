import crypto from 'node:crypto';
import fs from 'node:fs/promises';
import path from 'node:path';

const SNAPSHOT_VERIFIED_AT = '2026-12-06T00:00:00.000Z';
const PORTAL_URLS = {
  nsp: 'https://scholarships.gov.in/',
  mahadbt: 'https://mahadbt.maharashtra.gov.in/',
  buddy4study: 'https://www.buddy4study.com/',
};
const ALLOWED_RECHECK_HOSTS = new Set(['scholarships.gov.in', 'mahadbt.maharashtra.gov.in', 'www.buddy4study.com', 'buddy4study.com', 'www.aicte-india.org', 'aicte-india.org']);

const DATA = [
  { opportunityId: 'nsp-scholarships', title: 'National Scholarship Portal listings', source: 'nsp', portal: 'NSP', kind: 'scholarship', sourceUrl: PORTAL_URLS.nsp, applyUrl: PORTAL_URLS.nsp, deadline: null, amount: null, building: 'nsp', agentId: 'nsp-scout', why: 'Central scholarship listings relevant to the saved course, year and category profile.' },
  { opportunityId: 'mahadbt-scholarships', title: 'MahaDBT scholarship catalogue', source: 'mahadbt', portal: 'MahaDBT', kind: 'scholarship', sourceUrl: PORTAL_URLS.mahadbt, applyUrl: PORTAL_URLS.mahadbt, deadline: null, amount: null, building: 'mahadbt', agentId: 'mahadbt-scout', why: 'Maharashtra scholarship catalogue matched to state, domicile and study details.' },
  { opportunityId: 'buddy4study-listings', title: 'Buddy4Study scholarship listings', source: 'buddy4study', portal: 'Buddy4Study', kind: 'scholarship', sourceUrl: PORTAL_URLS.buddy4study, applyUrl: PORTAL_URLS.buddy4study, deadline: null, amount: null, building: 'foundations', agentId: 'foundations-scout', why: 'Private and foundation listings for undergraduate students.' },
  { opportunityId: 'csr-opportunities', title: 'Corporate and CSR scholarship listings', source: 'csr', portal: 'Buddy4Study', kind: 'scholarship', sourceUrl: PORTAL_URLS.buddy4study, applyUrl: PORTAL_URLS.buddy4study, deadline: null, amount: null, building: 'foundations', agentId: 'foundations-scout', why: 'Corporate and CSR opportunities grouped for manual source review.' },
  { opportunityId: 'aicte-student-opportunities', title: 'AICTE student development opportunities', source: 'aicte', portal: 'AICTE', kind: 'event', sourceUrl: 'https://www.aicte-india.org/schemes/students-development-schemes', applyUrl: 'https://www.aicte-india.org/schemes/students-development-schemes', deadline: null, amount: null, building: 'opportunities', agentId: 'opps-scout', why: 'Student development schemes and opportunities for technical education.' },
];

const AGENTS = [
  { id: 'mayor', name: 'Mayor Tara', role: 'Run coordinator' },
  { id: 'nsp-scout', name: 'Scout', role: 'NSP source scout' },
  { id: 'mahadbt-scout', name: 'Gita', role: 'MahaDBT source scout' },
  { id: 'foundations-scout', name: 'Libby', role: 'Buddy4Study and CSR scout' },
  { id: 'opps-scout', name: 'Aarav', role: 'Student opportunities scout' },
  { id: 'gatekeeper', name: 'Gatekeeper', role: 'Source safety checker' },
  { id: 'verifier', name: 'Vera', role: 'Source verifier' },
  { id: 'profiler', name: 'Profile Clerk', role: 'Eligibility profiler' },
  { id: 'kit-builder', name: 'Draft Clerk', role: 'Draft-only kit builder' },
  { id: 'conflict-checker', name: 'Auditor', role: 'Conflict checker' },
  { id: 'librarian', name: 'Archive Clerk', role: 'History librarian' },
  { id: 'watchman', name: 'Watch Officer', role: 'Source status watcher' },
];

const publicProfile = (profile = {}) => {
  const allowed = ['institution', 'course', 'branch', 'year', 'state', 'domicileStatus', 'category', 'incomeBand', 'academicScore', 'disability', 'firstGen', 'documents'];
  return Object.fromEntries(allowed.filter((key) => profile[key] !== undefined).map((key) => [key, profile[key]]));
};

const profileFacts = (profile) => {
  const labels = { institution: 'College / University', course: 'Course', branch: 'Branch', year: 'Year of study', state: 'State', domicileStatus: 'Domicile', category: 'Category', incomeBand: 'Annual family income', academicScore: 'Academic percentage / CGPA', disability: 'Disability', firstGen: 'First-generation learner' };
  const known = Object.entries(labels).filter(([key]) => profile[key] !== undefined && profile[key] !== '').map(([field, label]) => ({ field, label, value: typeof profile[field] === 'boolean' ? (profile[field] ? 'Yes' : 'No') : String(profile[field]) }));
  const unknown = Object.entries(labels).filter(([key]) => profile[key] === undefined || profile[key] === '').map(([field, label]) => ({ field, label, value: 'unknown', why: 'Not supplied in the saved profile.' }));
  return { label: 'Saved scholarship profile', known, unknown, support: { supported: true, reasons: [] } };
};

const fitFor = (item, profile) => {
  if (item.source === 'mahadbt' && profile.state && profile.state !== 'Maharashtra') return 'conditional';
  if (item.kind !== 'scholarship') return 'match';
  return profile.course || profile.category || profile.state ? 'match' : 'unclear';
};

function checkedAt(item, liveChecks) {
  return liveChecks[item.source]?.ok ? liveChecks[item.source].checkedAt : SNAPSHOT_VERIFIED_AT;
}

export function buildPlan(profile, mode, liveChecks = {}) {
  const prepared = DATA.map((item, index) => ({
    ...item,
    rank: index + 1,
    kindRank: index + 1,
    fit: fitFor(item, profile),
    rankWhy: item.deadline ? 'Verified deadline followed by profile fit.' : 'No deadline is listed; ranked by profile fit and source type.',
    kindRankWhy: 'Deterministic profile fit; no unverified score is shown.',
    checkedAt: checkedAt(item, liveChecks),
    lastVerified: SNAPSHOT_VERIFIED_AT,
    deadlineLabel: item.deadline ? 'Deadline' : 'No deadline listed',
    daysLeft: null,
    dateSource: null,
    needsVerification: true,
    kitId: ['nsp', 'mahadbt', 'buddy4study'].includes(item.source) ? `kit-${item.source}` : null,
  }));
  return {
    generatedAt: new Date().toISOString(),
    today: new Date().toISOString().slice(0, 10),
    profile: profileFacts(profile),
    items: prepared,
    missed: [],
    notApplicable: [],
    conflicts: [],
    headline: null,
    sources: {
      checked: Object.keys(liveChecks).filter((key) => liveChecks[key]?.ok).length,
      failed: Object.keys(liveChecks).filter((key) => !liveChecks[key]?.ok).length,
      lastChecked: new Date().toISOString(),
      list: DATA.map((item) => ({ name: item.portal, url: item.sourceUrl, ok: Boolean(liveChecks[item.source]?.ok) || mode !== 'live', cached: mode !== 'live' })),
      notUsed: [],
    },
  };
}

const DOCS = [
  ['incomeCertificate', 'Income Certificate'],
  ['casteValidity', 'Caste Certificate / Validity'],
  ['domicile', 'Domicile Certificate'],
  ['bonafide', 'Bonafide Certificate'],
  ['marksheets', 'Previous Marksheets'],
  ['bankPassbook', 'Bank Passbook'],
];

export function buildDraftKit(portal, profile = {}, opportunity = DATA.find((item) => item.portal === portal)) {
  const sourceUrl = opportunity?.sourceUrl || PORTAL_URLS[portal.toLowerCase()] || PORTAL_URLS.nsp;
  const applyUrl = opportunity?.applyUrl || sourceUrl;
  const fields = [
    { label: 'Full Name', profileKey: 'fullName', value: null, localOnly: true, from: 'device profile' },
    { label: 'College / University', profileKey: 'institution', value: profile.institution || null, from: 'profile' },
    { label: 'Course', profileKey: 'course', value: profile.course || null, from: 'profile' },
    { label: 'Branch', profileKey: 'branch', value: profile.branch || null, from: 'profile' },
    { label: 'Year of Study', profileKey: 'year', value: profile.year || null, from: 'profile' },
    { label: 'State', profileKey: 'state', value: profile.state || null, from: 'profile' },
    { label: 'Domicile Status', profileKey: 'domicileStatus', value: profile.domicileStatus || null, from: 'profile' },
    { label: 'Category', profileKey: 'category', value: profile.category || null, from: 'profile' },
    { label: 'Annual Family Income Bracket', profileKey: 'incomeBand', value: profile.incomeBand || null, from: 'profile' },
    { label: 'Academic Percentage / CGPA', profileKey: 'academicScore', value: profile.academicScore || null, from: 'profile' },
    { label: 'Disability', profileKey: 'disability', value: profile.disability === undefined ? null : (profile.disability ? 'Yes' : 'No'), from: 'profile' },
    { label: 'First-generation learner', profileKey: 'firstGen', value: profile.firstGen === undefined ? null : (profile.firstGen ? 'Yes' : 'No'), from: 'profile' },
  ];
  return {
    id: `kit-${portal.toLowerCase()}`,
    opportunityId: opportunity?.opportunityId || `draft-${portal.toLowerCase()}`,
    portal,
    title: `${portal} Draft Form Packet`,
    sourceUrl,
    applyUrl,
    lastVerified: opportunity ? SNAPSHOT_VERIFIED_AT : new Date().toISOString(),
    deadline: opportunity?.deadline ?? null,
    daysLeft: null,
    needsVerification: true,
    fields,
    documents: DOCS.map(([key, name]) => ({ key, name, available: Boolean(profile.documents?.[key]), from: null, suggested: true })),
    steps: [
      'Review every draft field and replace any unknown value.',
      'Open the official portal using the manual review button.',
      'Sign in yourself; never share a password or OTP with Lookout.',
      'Copy the reviewed draft fields into the official portal.',
      'Upload only the documents requested by the official portal.',
      'Submit manually after your own final review.',
    ],
  };
}

const safeMessage = (status) => status === 401 ? 'TinyFish authorization failed' : status === 429 ? 'TinyFish rate limit reached' : 'TinyFish source check failed';

async function tinyfishSearch(fetchImpl, key, query) {
  if (!key) return { ok: false, status: null, message: 'TinyFish key is not configured' };
  try {
    const response = await fetchImpl(`https://api.search.tinyfish.ai?query=${encodeURIComponent(query)}`, { headers: { 'X-API-Key': key }, signal: AbortSignal.timeout(6500) });
    if (!response.ok) return { ok: false, status: response.status, message: safeMessage(response.status) };
    const body = await response.json();
    const sampleTitle = body?.results?.[0]?.title || body?.results?.[0]?.snippet;
    return sampleTitle ? { ok: true, status: response.status, sampleTitle, checkedAt: new Date().toISOString() } : { ok: false, status: response.status, message: 'TinyFish returned no source result' };
  } catch { return { ok: false, status: null, message: 'TinyFish source check unavailable' }; }
}

function comparePlans(older, newer) {
  const before = new Map((older.plan?.items ?? []).map((item) => [item.opportunityId, item]));
  const after = new Map((newer.plan?.items ?? []).map((item) => [item.opportunityId, item]));
  const added = [...after.values()].filter((item) => !before.has(item.opportunityId));
  const removed = [...before.values()].filter((item) => !after.has(item.opportunityId));
  const pairs = [...after.values()].filter((item) => before.has(item.opportunityId)).map((item) => [before.get(item.opportunityId), item]);
  return {
    unchanged: pairs.filter(([a, b]) => a.fit === b.fit && a.deadline === b.deadline).length,
    added,
    removed,
    newlyClosed: [],
    deadlineMoved: pairs.filter(([a, b]) => a.deadline !== b.deadline).map(([a, b]) => ({ opportunityId: b.opportunityId, title: b.title, from: a.deadline, to: b.deadline })),
    fitChanged: pairs.filter(([a, b]) => a.fit !== b.fit).map(([a, b]) => ({ opportunityId: b.opportunityId, title: b.title, from: a.fit, to: b.fit })),
    verificationChanged: [],
  };
}

export class RunManager {
  constructor({ store, config, fetchImpl = globalThis.fetch }) {
    this.store = store;
    this.config = config;
    this.fetchImpl = fetchImpl;
    this.runs = new Map();
    this.runsDir = path.join(config.dataDir, 'runs');
    this.lastRunAt = null;
    this.maxRememberedRuns = 24;
    this.activeSseClients = 0;
    this.retentionState = { lastPurgeAt: null, lastRemoved: { runs: 0, eventFiles: 0 }, lastError: null };
  }

  async init() {
    await fs.mkdir(this.config.dataDir, { recursive: true, mode: 0o700 });
    await fs.chmod(this.config.dataDir, 0o700);
    await fs.mkdir(this.runsDir, { recursive: true, mode: 0o700 });
    await fs.chmod(this.runsDir, 0o700);
  }

  cacheStats() {
    const bytes = [...this.runs.values()].reduce((sum, run) => sum + Buffer.byteLength(JSON.stringify(run.events ?? [])), 0);
    return { entries: this.runs.size, bytes };
  }

  async purgeFilesBefore(iso) {
    let removed = 0;
    const cutoff = Date.parse(iso);
    for (const entry of await fs.readdir(this.runsDir, { withFileTypes: true })) {
      if (!entry.isFile() || !entry.name.endsWith('.jsonl')) continue;
      const file = path.join(this.runsDir, entry.name);
      const stat = await fs.stat(file);
      if (stat.mtimeMs < cutoff) { await fs.unlink(file); removed += 1; }
    }
    return removed;
  }

  evictCompleted() {
    const completed = [...this.runs.values()].filter((run) => ['complete', 'failed'].includes(run.status)).sort((a, b) => Date.parse(a.finishedAt || a.startedAt) - Date.parse(b.finishedAt || b.startedAt));
    while (completed.length > this.maxRememberedRuns) {
      const oldest = completed.shift();
      this.runs.delete(oldest.id);
    }
  }

  async create({ mode, speed, profile = {} }) {
    const active = [...this.runs.values()].filter((entry) => ['starting', 'running'].includes(entry.status)).length;
    if (active >= this.config.maxActiveRuns) return null;
    const id = crypto.randomUUID();
    const run = { id, requestedMode: mode, mode, speed, paused: false, status: 'starting', startedAt: new Date().toISOString(), finishedAt: null, profile: publicProfile(profile), events: [], clients: new Set(), seq: 0, fallbackReason: null, plan: null, kits: [], cancelled: false };
    run.timeoutTimer = setTimeout(() => this.timeoutRun(run), this.config.runTimeoutMs);
    run.timeoutTimer.unref();
    this.runs.set(id, run);
    this.lastRunAt = run.startedAt;
    setTimeout(() => this.execute(run).catch(() => this.fail(run)), 60);
    return { runId: id, streamUrl: `/api/runs/${id}/stream`, control: { paused: false, speed } };
  }

  async timeoutRun(run) {
    if (!['starting', 'running'].includes(run.status)) return;
    run.paused = false;
    run.fallbackReason = 'Run timed out safely';
    await this.fail(run, 'Run timed out safely');
  }

  async fail(run, message = 'Run processing failed safely') {
    if (run.cancelled || run.status === 'complete' || run.status === 'failed') return;
    run.paused = false;
    await this.emit(run, 'run.failed', { status: 'failed', message, payload: { message } });
    run.status = 'failed';
    run.finishedAt = new Date().toISOString();
    await this.finish(run);
  }

  async resolveMode(run) {
    if (run.requestedMode !== 'live') return {};
    if (!this.config.tinyfishApiKey) {
      run.mode = 'replay';
      run.fallbackReason = 'Live search unavailable; using the recorded scholarship snapshot';
      return {};
    }
    const checks = await Promise.all([
      ['nsp', 'NSP scholarship portal India'],
      ['mahadbt', 'MahaDBT scholarship portal Maharashtra'],
      ['buddy4study', 'Buddy4Study scholarships India'],
    ].map(async ([source, query]) => [source, await tinyfishSearch(this.fetchImpl, this.config.tinyfishApiKey, query)]));
    const result = Object.fromEntries(checks);
    if (!Object.values(result).some((check) => check.ok)) {
      run.mode = 'replay';
      run.fallbackReason = 'Live source checks failed; using the recorded scholarship snapshot';
    } else if (Object.values(result).some((check) => !check.ok)) {
      run.fallbackReason = 'Some sources used the recorded scholarship snapshot';
    }
    return result;
  }

  async execute(run) {
    const liveChecks = await this.resolveMode(run);
    run.status = 'running';
    const replay = run.mode !== 'live';
    await this.emit(run, 'run.mode', { status: 'running', message: replay ? 'Recorded scholarship run' : 'Live scholarship source checks', payload: { mode: run.mode, recording: replay ? 'scholarship-season' : null, recordedAt: replay ? SNAPSHOT_VERIFIED_AT : null, fallbackReason: run.fallbackReason } });
    await this.emit(run, 'run.started', { status: 'running', message: 'Run started', payload: { mode: run.mode, profile: { label: 'saved scholarship profile' }, sourcesNotUsed: [] } });
    for (const agent of AGENTS) {
      await this.emit(run, 'agent.spawned', { agentId: agent.id, status: 'idle', message: `${agent.name} arrived at Town Hall`, payload: { name: agent.name, role: agent.role } });
      await this.wait(run, 32);
    }
    await this.emit(run, 'run.assembled', { agentId: 'mayor', building: 'townhall', status: 'working', message: 'The office team assembled', payload: { agents: AGENTS.map((agent) => agent.id) } });
    const assignments = [
      { agentId: 'nsp-scout', name: 'Scout', to: 'nsp', task: 'Check NSP' },
      { agentId: 'mahadbt-scout', name: 'Gita', to: 'mahadbt', task: 'Check MahaDBT' },
      { agentId: 'foundations-scout', name: 'Libby', to: 'foundations', task: 'Check Buddy4Study and CSR' },
      { agentId: 'opps-scout', name: 'Aarav', to: 'opportunities', task: 'Check student opportunities' },
    ];
    await this.emit(run, 'plan.split', { agentId: 'mayor', building: 'townhall', status: 'working', message: 'Mayor Tara assigned source routes', payload: { mode: run.mode, assignments, sources: DATA.map((item) => item.sourceUrl) } });
    await this.emit(run, 'profile.ready', { agentId: 'profiler', building: 'townhall', status: 'working', message: 'Eligibility profile prepared', payload: profileFacts(run.profile) });

    const tasks = [
      { agentId: 'nsp-scout', building: 'nsp', portal: 'NSP' },
      { agentId: 'mahadbt-scout', building: 'mahadbt', portal: 'MahaDBT' },
      { agentId: 'foundations-scout', building: 'foundations', portal: 'Buddy4Study' },
      { agentId: 'opps-scout', building: 'opportunities', portal: 'AICTE' },
    ];
    for (const task of tasks) {
      const items = DATA.filter((item) => item.agentId === task.agentId);
      await this.emit(run, 'agent.walking', { ...task, status: 'walking', message: `${task.portal} route`, payload: { to: task.building, reason: `Review ${task.portal}` } });
      await this.wait(run, 110);
      await this.emit(run, 'agent.working', { ...task, status: 'working', message: `Checking ${task.portal}`, payload: { tool: run.mode === 'live' ? 'search' : 'replay', label: task.portal, target: items[0].sourceUrl } });
      await this.emit(run, run.mode === 'live' ? 'cache.miss' : 'cache.hit', { agentId: 'gatekeeper', building: 'checkpoint', portal: task.portal, status: 'working', message: run.mode === 'live' ? 'Live source request' : 'Recorded source snapshot', payload: { url: items[0].sourceUrl, call: task.portal, ageMs: run.mode === 'live' ? 0 : 1_000 } });
      for (const item of items) {
        await this.emit(run, 'agent.found', { ...task, status: 'working', message: item.title, findingsCount: 1, payload: { title: item.title, text: item.title, bubble: `${task.portal}: item found`, sourceUrl: item.sourceUrl } });
      }
      await this.emit(run, 'agent.done', { ...task, status: 'done', message: `${items.length} findings`, findingsCount: items.length, payload: { findings: items.length } });
      await this.emit(run, 'agent.returning', { ...task, status: 'walking', message: 'Returning to Town Hall', payload: { to: 'townhall' } });
    }

    run.plan = buildPlan(run.profile, run.mode, liveChecks);
    run.kits = ['NSP', 'MahaDBT', 'Buddy4Study'].map((portal) => buildDraftKit(portal, run.profile, DATA.find((item) => item.portal === portal)));
    await this.emit(run, 'plan.updated', { agentId: 'mayor', building: 'townhall', status: 'working', message: 'Mayor Tara ranked the findings', findingsCount: run.plan.items.length, payload: run.plan });
    await this.emit(run, 'handoff', { agentId: 'nsp-scout', building: 'cafeteria', status: 'working', message: 'Scout handed source notes to Gita', payload: { from: 'nsp-scout', to: 'mahadbt-scout', summary: 'Central and state source notes' } });
    await this.emit(run, 'handoff', { agentId: 'foundations-scout', building: 'cafeteria', status: 'working', message: 'Libby handed draft notes to the Application Desk', payload: { from: 'foundations-scout', to: 'kit-builder', summary: 'Buddy4Study and CSR source notes' } });

    for (const item of run.plan.items) {
      const connected = Boolean(liveChecks[item.source]?.ok);
      await this.emit(run, 'verify.result', { agentId: 'verifier', building: 'inspection', portal: item.portal, status: 'done', message: `Source status recorded for ${item.title}`, payload: { opportunityId: item.opportunityId, title: item.title, status: connected ? 'reachable' : 'unverified', reason: connected ? 'TinyFish Search returned a source result; listing and eligibility details still require portal review' : 'Recorded source snapshot; review the official portal', checkedAt: connected ? liveChecks[item.source].checkedAt : item.lastVerified } });
    }
    for (const kit of run.kits) {
      await this.emit(run, 'kit.building', { agentId: 'kit-builder', building: 'appdesk', portal: kit.portal, status: 'working', message: `Preparing ${kit.portal} draft packet`, payload: { title: kit.title, opportunityId: kit.opportunityId } });
      await this.emit(run, 'kit.ready', { agentId: 'kit-builder', building: 'appdesk', portal: kit.portal, status: 'done', message: `${kit.portal} draft packet ready`, payload: kit });
    }
    await this.emit(run, 'conflict.check', { agentId: 'conflict-checker', building: 'auditor', status: 'done', message: 'No automatic conflict claim was made', payload: { title: 'Scholarship combination rules', result: 'ok', text: 'Confirm combination rules on each official portal.' } });
    await this.emit(run, 'library.request', { agentId: 'mayor', building: 'library', status: 'working', message: 'Checking earlier runs', payload: {} });
    await this.emit(run, 'library.result', { agentId: 'librarian', building: 'library', status: 'done', message: 'Saved-run lookup complete', payload: { store: this.store.kind, summary: 'History is ready for comparison.' } });
    await this.emit(run, 'watchtower.checked', { agentId: 'watchman', building: 'watchtower', status: 'done', message: 'Source status snapshot recorded', payload: { schemesTracked: run.plan.items.length, checkedAt: new Date().toISOString() } });
    await this.emit(run, 'plan.ready', { agentId: 'mayor', building: 'townhall', status: 'done', message: 'Ranked plan and draft packets are ready', findingsCount: run.plan.items.length, payload: run.plan });
    await this.emit(run, 'run.complete', { agentId: 'mayor', building: 'townhall', status: 'complete', message: 'Run complete', findingsCount: run.plan.items.length, payload: { findings: run.plan.items.length, errors: 0, gatekeeper: { calls: Object.keys(liveChecks).length, ok: Object.values(liveChecks).filter((entry) => entry.ok).length, failed: Object.values(liveChecks).filter((entry) => !entry.ok).length } } });
    run.status = 'complete';
    run.finishedAt = new Date().toISOString();
    await this.finish(run);
  }

  async emit(run, kind, data = {}) {
    const agent = AGENTS.find((entry) => entry.id === data.agentId)?.name ?? null;
    const evt = {
      seq: ++run.seq,
      t: Date.now() - Date.parse(run.startedAt),
      runId: run.id,
      replay: run.mode !== 'live',
      kind,
      agentId: data.agentId ?? null,
      agent,
      building: data.building ?? null,
      portal: data.portal ?? null,
      status: data.status ?? 'info',
      message: data.message ?? kind,
      findingsCount: data.findingsCount ?? 0,
      timestamp: new Date().toISOString(),
      payload: data.payload ?? {},
    };
    run.events.push(evt);
    await fs.appendFile(path.join(this.runsDir, `${run.id}.jsonl`), `${JSON.stringify(evt)}\n`, { encoding: 'utf8', mode: 0o600 });
    for (const client of run.clients) client.write(`id: ${evt.seq}\ndata: ${JSON.stringify(evt)}\n\n`);
    await this.wait(run, 74);
  }

  async wait(run, baseMs) {
    let remaining = baseMs / Math.max(1, run.speed);
    while (remaining > 0) {
      if (run.cancelled) throw new Error('Run cancelled');
      if (run.paused) { await new Promise((resolve) => setTimeout(resolve, 40)); continue; }
      const slice = Math.min(remaining, 30);
      await new Promise((resolve) => setTimeout(resolve, slice));
      remaining -= slice;
    }
  }

  async finish(run) {
    clearTimeout(run.timeoutTimer);
    await this.store.saveRun({ id: run.id, mode: run.mode, status: run.status, startedAt: run.startedAt, finishedAt: run.finishedAt, profile: run.profile, plan: run.plan, kits: run.kits, fallbackReason: run.fallbackReason });
    setTimeout(() => {
      for (const client of run.clients) client.end();
      run.clients.clear();
      this.evictCompleted();
    }, 120);
  }

  subscribe(id, req, res) {
    const run = this.runs.get(id);
    if (!run) return false;
    const finished = run.status === 'complete' || run.status === 'failed';
    if (!finished && this.activeSseClients >= this.config.sseConnectionLimit) return 'limited';
    const last = Number(req.get('Last-Event-ID') || 0);
    res.status(200).set({ 'Content-Type': 'text/event-stream; charset=utf-8', 'Cache-Control': 'no-cache, no-transform', Connection: 'keep-alive', 'X-Accel-Buffering': 'no' });
    res.flushHeaders();
    for (const event of run.events.filter((entry) => entry.seq > last)) res.write(`id: ${event.seq}\ndata: ${JSON.stringify(event)}\n\n`);
    if (finished) { res.end(); return true; }
    this.activeSseClients += 1;
    run.clients.add(res);
    let released = false;
    const release = () => {
      run.clients.delete(res);
      if (!released) { released = true; this.activeSseClients = Math.max(0, this.activeSseClients - 1); }
    };
    res.on('close', release);
    res.on('finish', release);
    return true;
  }

  control(id, patch) {
    const run = this.runs.get(id);
    if (!run) return null;
    if (patch.paused !== undefined) run.paused = patch.paused;
    if (patch.speed !== undefined) run.speed = patch.speed;
    return { paused: run.paused, speed: run.speed };
  }

  async deleteRun(id) {
    const run = this.runs.get(id);
    if (run) {
      run.cancelled = true;
      clearTimeout(run.timeoutTimer);
      for (const client of run.clients) client.end();
      run.clients.clear();
      this.runs.delete(id);
    }
    const deleted = await this.store.deleteRun(id);
    try { await fs.unlink(path.join(this.runsDir, `${id}.jsonl`)); } catch (error) { if (error?.code !== 'ENOENT') throw error; }
    return deleted || Boolean(run);
  }

  async history() {
    const runs = await this.store.listRuns(20);
    return runs.map((run) => ({ id: run.id, savedAt: run.savedAt, mode: run.mode, status: run.status, fallbackReason: run.fallbackReason, counts: { items: run.plan?.items?.length ?? 0, notApplicable: run.plan?.notApplicable?.length ?? 0 }, sources: run.plan?.sources ?? null }));
  }

  async historyDetail(id) {
    const run = await this.store.getRun(id);
    return run ? { id: run.id, mode: run.mode, status: run.status, savedAt: run.savedAt, fallbackReason: run.fallbackReason, plan: run.plan, kits: run.kits } : null;
  }

  async runList() {
    const runs = await this.store.listRuns(20);
    return runs.map((run) => ({ id: run.id, mode: run.mode, status: run.status, startedAt: run.startedAt, finishedAt: run.finishedAt, items: run.plan?.items?.length ?? 0 }));
  }

  async runDetail(id) {
    const run = await this.store.getRun(id);
    if (!run) return null;
    return { id: run.id, mode: run.mode, status: run.status, unknown: run.plan?.profile?.unknown?.map((entry) => entry.label) ?? [], items: (run.plan?.items ?? []).map((item) => ({ id: item.opportunityId, name: item.title, rank: item.rank, status: item.fit, deadline: item.deadline, deadlineNote: item.deadline ? null : 'No deadline listed', sourceUrl: item.sourceUrl, lastChecked: item.lastVerified })) };
  }

  async compare(a, b) {
    const [left, right] = await Promise.all([this.store.getRun(a), this.store.getRun(b)]);
    if (!left || !right) return null;
    const older = Date.parse(left.savedAt) <= Date.parse(right.savedAt) ? left : right;
    const newer = older.id === left.id ? right : left;
    return { older: { id: older.id, mode: older.mode, savedAt: older.savedAt }, newer: { id: newer.id, mode: newer.mode, savedAt: newer.savedAt }, diff: comparePlans(older, newer) };
  }

  async rejudge(id, profile) {
    const run = await this.store.getRun(id);
    if (!run) return null;
    const clean = publicProfile(profile);
    const plan = buildPlan(clean, run.mode, {});
    plan.rejudged = { at: new Date().toISOString(), from: 'saved run', moved: plan.items.map((item) => item.opportunityId) };
    return plan;
  }

  async recheckItem(id) {
    const item = await this.store.getItem(id);
    if (!item) return null;
    return this.checkUrl(item);
  }

  async checkUrl(item) {
    let host;
    try { host = new URL(item.sourceUrl).host; } catch { return { opportunityId: item.opportunityId, status: 'unverified', reason: 'Invalid source URL', checkedAt: new Date().toISOString() }; }
    if (!ALLOWED_RECHECK_HOSTS.has(host)) return { opportunityId: item.opportunityId, status: 'unverified', reason: 'Source host is not allowlisted', checkedAt: new Date().toISOString() };
    try {
      const response = await this.fetchImpl(item.sourceUrl, { method: 'HEAD', redirect: 'manual', signal: AbortSignal.timeout(3500) });
      return { opportunityId: item.opportunityId, status: response.ok ? 'reachable' : 'unverified', reason: response.ok ? 'Official source reached; listing content was not compared' : `Source returned HTTP ${response.status}`, checkedAt: new Date().toISOString() };
    } catch { return { opportunityId: item.opportunityId, status: 'unverified', reason: 'Source could not be reached', checkedAt: new Date().toISOString() }; }
  }

  async recheckItems(items) {
    const results = [];
    for (const item of items) results.push(await this.checkUrl(item));
    return { results, summary: { checkedAt: new Date().toISOString(), reachable: results.filter((item) => item.status === 'reachable').length, unchecked: results.filter((item) => item.status !== 'reachable').length, sources: results.length, comparison: 'not-performed' } };
  }
}