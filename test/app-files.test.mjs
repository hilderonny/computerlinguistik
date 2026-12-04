// Querschnittsprüfungen über die App-Dateien
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { buildServiceWorker } from '../scripts/gen-sw.mjs';

const ROOT = new URL('../app/', import.meta.url).pathname;
const walk = (d) =>
  readdirSync(d).flatMap((n) =>
    statSync(join(d, n)).isDirectory() ? walk(join(d, n)) : [join(d, n)],
  );

test('app/sw.js ist aktuell (sonst: npm run sw)', () => {
  assert.equal(readFileSync(join(ROOT, 'sw.js'), 'utf8'), buildServiceWorker());
});

test('Logik ist rein: kein DOM, kein Vue, keine Zufalls- oder Zeitquellen', () => {
  for (const f of walk(join(ROOT, 'js', 'logic'))) {
    const code = readFileSync(f, 'utf8').replace(/^\s*\/\/.*$/gm, '');
    assert.doesNotMatch(code, /\b(document|window|Vue|Math\.random|Date\.now|new Date)\b/, f);
  }
});
