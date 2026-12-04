import { test } from 'node:test';
import assert from 'node:assert/strict';
import { indexedDB, IDBKeyRange } from 'fake-indexeddb';
import { openStorage } from '../app/js/core/storage.mjs';
import {
  exportData,
  exportTestSentences,
  importData,
  parseImport,
} from '../app/js/core/transfer.mjs';

const open = (name) => openStorage(name, { indexedDB, IDBKeyRange });

test('Daten bleiben nach erneutem Öffnen erhalten', async () => {
  const db = open('t1');
  await db.lexicon.add({ id: 'Brunnen|noun', lemma: 'Brunnen', pos: 'noun' });
  await db.messages.add({ text: 'Hallo.', createdAt: 'x', analysis: { sentences: [] } });
  db.close();
  const again = open('t1');
  assert.equal(await again.lexicon.count(), 1);
  assert.equal((await again.messages.toArray())[0].text, 'Hallo.');
  again.close();
});

test('Export und Import ergeben dieselben Daten', async () => {
  const a = open('t2');
  await a.lexicon.add({ id: 'rufen|verb', lemma: 'rufen', pos: 'verb' });
  await a.messages.add({ text: 'Ruf mich an!', createdAt: 'x', analysis: { sentences: [] } });
  const data = parseImport(JSON.stringify(await exportData(a)));
  const b = open('t3');
  await b.messages.add({ text: 'wird ersetzt', createdAt: 'y' });
  await importData(b, data);
  assert.deepEqual(await exportData(b), await exportData(a));
});

test('ungültige Importdateien werden abgelehnt', () => {
  assert.throws(() => parseImport('x'), /keine JSON/);
  assert.throws(() => parseImport('{"format":"anders"}'), /Dateiformat/);
  assert.throws(
    () =>
      parseImport(
        JSON.stringify({
          format: 'computerlinguistik-daten',
          version: 99,
          lexicon: [],
          messages: [],
        }),
      ),
    /neuer/,
  );
});

test('nur vorgemerkte Sätze werden als Testsätze exportiert', () => {
  const list = exportTestSentences([
    {
      testCandidate: true,
      analysis: { sentences: [{ text: 'A.', result: { mood: 'declarative' } }] },
    },
    { testCandidate: false, analysis: { sentences: [{ text: 'B.' }] } },
  ]);
  assert.deepEqual(list, [{ text: 'A.', expected: { mood: 'declarative' } }]);
});
