// Independent Stage 2 fallback, URL safety, concurrency and PostgreSQL TLS regression tests.
import assert from 'node:assert/strict';
import test from 'node:test';
import { RunManager } from '../src/runManager.js';
import { PostgresStore } from '../src/storage.js';

const manager = (fetchImpl, key = null) => new RunManager({store:{}, config:{dataDir:'/tmp/TEST_lookout-review',tinyfishApiKey:key},fetchImpl});

test('no-key live resolves honestly to replay without network',async()=>{
  let calls=0;
  const m=manager(async()=>{calls++;throw new Error('offline');});
  const run={requestedMode:'live',mode:'live'};
  assert.deepEqual(await m.resolveMode(run),{});
  assert.equal(calls,0);
  assert.equal(run.mode,'replay');
  assert.match(run.fallbackReason,/recorded/);
});

test('network outage falls back to replay',async()=>{
  const m=manager(async()=>{throw new Error('offline');},'TEST_key_not_real');
  const run={requestedMode:'live',mode:'live'};
  const checks=await m.resolveMode(run);
  assert.equal(Object.keys(checks).length,3);
  assert.equal(run.mode,'replay');
  assert.ok(Object.values(checks).every(x=>!x.ok));
});

test('allowlisted recheck never follows redirects and unknown host never fetched',async()=>{
  let calls=0, options;
  const m=manager(async(_url,opts)=>{calls++;options=opts;return new Response(null,{status:302,headers:{Location:'https://untrusted.example/'}});});
  assert.match((await m.checkUrl({sourceUrl:'https://untrusted.example/',opportunityId:'TEST_blocked'})).reason,/not allowlisted/);
  assert.equal(calls,0);
  assert.match((await m.checkUrl({sourceUrl:'https://scholarships.gov.in/',opportunityId:'TEST_redirect'})).reason,/302/);
  assert.equal(calls,1);
  assert.equal(options.redirect,'manual');
});

test('remote PostgreSQL cannot opt out of verified TLS via URL',async()=>{
  const s=new PostgresStore('postgresql://TEST_user:TEST_pass@db.example/TEST_db?sslmode=no-verify');
  try {
    const client=new s.pool.Client(s.pool.options);
    assert.equal(client.connectionParameters.ssl.rejectUnauthorized,true);
  }
  finally {await s.close();}
});

test('in-memory cap also bounds paused active runs',()=>{
  const m=manager(async()=>{});
  for(let i=0;i<30;i++)m.runs.set(`TEST_${i}`,{id:`TEST_${i}`,status:'running',paused:true,events:[]});
  m.evictCompleted();
  assert.ok(m.runs.size<=m.maxRememberedRuns,`active paused entries: ${m.runs.size}; configured completed cap: ${m.maxRememberedRuns}`);
});