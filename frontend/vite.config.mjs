import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';

function offlineShell() {
  return {
    name: 'lookout-offline-shell',
    apply: 'build',
    generateBundle(_, bundle) {
      const files = Object.keys(bundle).filter((file) => !file.endsWith('.map'));
      const shell = ['/', '/index.html', ...files.filter((file) => file !== 'index.html').map((file) => `/${file}`)];
      const template = readFileSync(new URL('./src/offline/sw-template.js', import.meta.url), 'utf8');
      const version = createHash('sha1').update(files.sort().join('|')).update(template).digest('hex').slice(0, 12);
      this.emitFile({ type: 'asset', fileName: 'sw.js', source: template.replace('__VERSION__', version).replace('__SHELL__', JSON.stringify(shell)) });
    },
  };
}

export default defineConfig({
  plugins: [react(), offlineShell()],
  server: {
    host: '0.0.0.0',
    port: 3000,
    allowedHosts: ['.preview.emergentagent.com', '.preview.emergentcf.cloud'],
    proxy: { '/api': 'http://localhost:8001' },
  },
  preview: {
    host: '0.0.0.0',
    port: 3000,
    proxy: { '/api': 'http://localhost:8001' },
  },
  build: { chunkSizeWarningLimit: 1400 },
});