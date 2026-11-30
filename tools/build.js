// Copies only the files the live site needs into dist/ (Cloudflare Pages or Netlify publishes dist/).
// Keeps tests, tools, docs and node_modules off the public site. Usage: node tools/build.js [outDir]
import { cpSync, mkdirSync, rmSync, existsSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const out = process.argv[2] ?? join(root, 'dist');
const FILES = ['index.html', 'favicon.svg', 'manifest.webmanifest', 'sw.js', 'icons', 'src', 'docs/screenshots'];

rmSync(out, { recursive: true, force: true });
for (const f of FILES) {
  const from = join(root, f);
  if (!existsSync(from)) throw new Error(`missing ${f}`);
  mkdirSync(dirname(join(out, f)), { recursive: true });
  cpSync(from, join(out, f), { recursive: true });
}
console.log(`built ${out}`);
