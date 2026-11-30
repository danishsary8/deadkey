import { test } from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { existsSync, mkdtempSync, readFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

test('the build copies the game and PWA files, and leaves tests, tools and functions out', () => {
  const out = join(mkdtempSync(join(tmpdir(), 'deadkey-')), 'dist');
  execFileSync(process.execPath, ['tools/build.js', out]);
  for (const f of ['index.html', 'sw.js', 'manifest.webmanifest', 'icons/icon-192.png', 'src/main.js', 'docs/screenshots/gameplay.jpg']) assert.ok(existsSync(join(out, f)), f);
  for (const f of ['tests', 'tools', 'netlify', 'package.json']) assert.ok(!existsSync(join(out, f)), f);
  const manifest = JSON.parse(readFileSync(join(out, 'manifest.webmanifest'), 'utf8'));
  for (const i of manifest.icons) assert.ok(existsSync(join(out, i.src)), i.src);
  const sw = readFileSync(join(out, 'sw.js'), 'utf8');
  for (const f of JSON.parse(/SHELL = (\[.*?\])/.exec(sw)[1].replace(/'/g, '"'))) if (f !== './') assert.ok(existsSync(join(out, f)), `sw caches ${f}`);
});
