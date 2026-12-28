// Reads BACKEND_URL from .env and writes src/environments/environment.ts
// so the Angular app can use it. Runs automatically before start/build/test.
import { readFileSync, writeFileSync, mkdirSync, existsSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const envPath = resolve(root, '.env');
const outPath = resolve(root, 'src/environments/environment.ts');

const env = {};
if (existsSync(envPath)) {
  for (const line of readFileSync(envPath, 'utf8').split(/\r?\n/)) {
    const match = line.match(/^\s*([A-Z_][A-Z0-9_]*)\s*=\s*(.*?)\s*$/);
    if (match && !line.trimStart().startsWith('#')) env[match[1]] = match[2];
  }
}

const required = ['BACKEND_URL', 'TOKEN_KEY'];
for (const name of required) {
  if (!env[name]) throw new Error(`${name} is missing or empty in .env`);
}

mkdirSync(dirname(outPath), { recursive: true });
writeFileSync(
  outPath,
  `// Generated from .env by scripts/generate-env.mjs. Do not edit.\n` +
    `export const environment = {\n  backendUrl: '${env.BACKEND_URL}',
  tokenKey: '${env.TOKEN_KEY}',\n};\n`,
);
console.log(`Wrote ${outPath}`);
