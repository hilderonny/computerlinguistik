// Testsammlung: jeder Text in test/korpus/*.json muss die erwartete Analyse liefern.
// Format: { text, expected: [ { text?, status?, mood?, words? } je Satz ] }.
// Geprüft werden nur die angegebenen Felder – spätere Stufen ergänzen Felder, ohne alte Sätze
// zu brechen. Neue Sätze kommen aus der App (Menü → Testsätze exportieren).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { analyzeText, summarizeSentence } from '../app/js/logic/analyze.mjs';
import { lang } from './language.mjs';

const dir = new URL('./korpus/', import.meta.url);
for (const file of readdirSync(dir).filter((f) => f.endsWith('.json'))) {
  const cases = JSON.parse(readFileSync(new URL(file, dir)));
  for (const c of cases) {
    test(`${file}: ${c.text}`, () => {
      const actual = analyzeText(c.text, lang).sentences.map(summarizeSentence);
      const picked = actual.map((s, i) =>
        Object.fromEntries(Object.keys(c.expected[i] ?? s).map((k) => [k, s[k]])),
      );
      assert.deepEqual(picked, c.expected);
    });
  }
}

test('Analyse ist rein und liefert je Satz ein Ergebnis', () => {
  assert.deepEqual(analyzeText('   ', lang).sentences, []);
  assert.equal(analyzeText('Der Hund bellt.', lang).sentences.length, 1);
});
