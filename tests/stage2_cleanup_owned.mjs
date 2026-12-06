// Cleanup only exact reviewer-captured run IDs; never touches other runs.
import fs from 'node:fs/promises';
import path from 'node:path';
import { buildConfig } from '../backend/src/config.js';
import { createStore } from '../backend/src/storage.js';
const config=buildConfig();
const {store}=await createStore(config);
const ledger=JSON.parse(await fs.readFile('/app/test_reports/public_test_run.json','utf8'));
const ids=['4471f779-4a05-43b1-a41d-d989f7b48575',ledger.runId,'32220dfc-e677-4c97-8eb7-fff4cb71c12f','1068130b-deff-4838-ace6-f3f36bb5032d','a1b4bfcc-830f-45ea-8f2a-cbcb108d1aba'];
try {
  for(const id of new Set(ids)) {
    await store.deleteRun(id);
    await fs.rm(path.join(config.dataDir,'runs',`${id}.jsonl`),{force:true});
    if(await store.getRun(id))throw new Error('Owned row cleanup failed');
  }
  console.log(`Removed ${new Set(ids).size} reviewer-captured runs and their event logs only.`);
} finally {await store.close();}