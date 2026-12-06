import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const excluded = new Set(['.git', 'node_modules', 'dist', 'data', 'test_reports']);
const banned = [
  ['sam', 'rat'].join(''),
  ['sam', 'rat7207'].join(''),
  ['81', 'b648d'].join(''),
  ['copied', ' from'].join(''),
  ['based', ' on another repo'].join(''),
];
const findings = [];

function walk(dir) {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    if (excluded.has(entry.name) || entry.name.startsWith('.env')) continue;
    const full = path.join(dir, entry.name);
    const relative = path.relative(root, full);
    if (banned.some((term) => relative.toLowerCase().includes(term))) findings.push(`forbidden filename: ${relative}`);
    if (entry.isDirectory()) walk(full);
    else {
      let text;
      try { text = fs.readFileSync(full, 'utf8'); } catch { continue; }
      const lower = text.toLowerCase();
      for (const term of banned) if (lower.includes(term)) findings.push(`forbidden text in ${relative}`);
      if (/sk-[a-z0-9]{20,}/i.test(text) || /tinyfish_api_key\s*=\s*[^\s#]+/i.test(text)) findings.push(`possible hardcoded key in ${relative}`);
    }
  }
}
walk(root);

const tracked = execFileSync('git', ['-C', root, 'ls-files'], { encoding: 'utf8' }).split('\n').filter(Boolean);
for (const file of tracked) if (/(^|\/)\.env($|\.)/.test(file) && !file.endsWith('.env.example')) findings.push(`tracked environment file: ${file}`);
if (findings.length) {
  process.stderr.write(`${findings.join('\n')}\n`);
  process.exit(1);
}
process.stdout.write('Lookout audit passed: provenance, secret and environment checks are clean.\n');