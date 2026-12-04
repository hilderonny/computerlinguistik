// Testsammlung: jeder Satz in test/korpus/*.json muss die erwartete Analyse liefern.
// Neue Sätze kommen aus der App (Menü → Testsätze exportieren) und werden hier eingepflegt.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { analyzeText } from '../app/js/logic/analyze.mjs';

const dir = new URL('./korpus/', import.meta.url);
for (const file of readdirSync(dir).filter((f) => f.endsWith('.json'))) {
  const cases = JSON.parse(readFileSync(new URL(file, dir)));
  for (const c of cases) {
    test(`${file}: ${c.text}`, () => {
      const [s] = analyzeText(c.text).sentences;
      assert.deepEqual(s.result, c.expected);
    });
  }
}

test('Analyse ist rein und liefert je Satz ein Ergebnis', () => {
  assert.deepEqual(analyzeText('   ').sentences, []);
  assert.equal(analyzeText('Der Hund bellt.').sentences.length, 1);
});
