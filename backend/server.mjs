import { buildConfig } from './src/config.js';
import { createStore } from './src/storage.js';
import { RunManager } from './src/runManager.js';
import { createApp } from './src/app.js';

const config = buildConfig();
if (!Number.isInteger(config.port) || config.port < 1) throw new Error('LOOKOUT_NODE_PORT is required');
const { store, fallbackReason } = await createStore(config);
const manager = new RunManager({ store, config });
await manager.init();
const purge = async () => {
try {
  const cutoff = new Date(Date.now() - config.retentionDays * 86_400_000).toISOString();
  const [runsRemoved, eventFilesRemoved] = await Promise.all([store.purgeBefore(cutoff), manager.purgeFilesBefore(cutoff)]);
  manager.retentionState = { lastPurgeAt: new Date().toISOString(), lastRemoved: { runs: runsRemoved, eventFiles: eventFilesRemoved }, lastError: null };
} catch {
  manager.retentionState = { lastPurgeAt: new Date().toISOString(), lastRemoved: { runs: 0, eventFiles: 0 }, lastError: 'Retention cleanup failed safely' };
}
};
await purge();
const retentionTimer = setInterval(purge, config.retentionSweepMs);
retentionTimer.unref();
const app = createApp({ config, store, manager });
const server = app.listen(config.port, '127.0.0.1', () => {
  process.stdout.write(`Lookout API ready on internal port ${config.port}${fallbackReason ? ' with database fallback' : ''}\n`);
});

const stop = async () => {
  clearInterval(retentionTimer);
  server.close(async () => {
    await store.close();
    process.exit(0);
  });
};
process.on('SIGTERM', stop);
process.on('SIGINT', stop);