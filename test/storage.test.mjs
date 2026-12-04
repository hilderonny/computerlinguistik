import { test } from 'node:test';
import assert from 'node:assert/strict';
import { indexedDB, IDBKeyRange } from 'fake-indexeddb';
import { openStorage, refreshAnalyses } from '../app/js/core/storage.mjs';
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

test('nur vorgemerkte Nachrichten werden als Testsätze exportiert, mit benötigten Einträgen', () => {
  const sentence = {
    text: 'Hund!',
    words: [{ text: 'Hund', lemmas: ['Hund|noun'] }, { text: '!' }],
    status: { value: 'ok' },
    mood: { value: 'short_utterance' },
  };
  const hund = { id: 'Hund|noun', lemma: 'Hund', pos: 'noun' };
  const katze = { id: 'Katze|noun', lemma: 'Katze', pos: 'noun' };
  const data = exportTestSentences(
    [
      { text: 'Hund!', testCandidate: true, analysis: { sentences: [sentence] } },
      { text: 'Katze!', testCandidate: false, analysis: { sentences: [] } },
    ],
    [hund, katze],
  );
  assert.equal(data.format, 'computerlinguistik-testsaetze');
  assert.deepEqual(data.sentences, [
    {
      text: 'Hund!',
      expected: [
        { text: 'Hund!', status: 'ok', mood: 'short_utterance', words: ['Hund', '!'], tags: [] },
      ],
    },
  ]);
  assert.deepEqual(data.lexicon, [hund]);
});

test('veraltete Analysen werden neu berechnet, Text und Markierung bleiben', async () => {
  const db = open('t4');
  await db.messages.add({ text: 'Alt.', testCandidate: true, analysis: { version: 0 } });
  await db.messages.add({ text: 'Neu.', analysis: { version: 1 } });
  const n = await refreshAnalyses(db, (t) => ({ version: 1, sentences: [{ text: t }] }), 1);
  assert.equal(n, 1);
  const [a, b] = await db.messages.orderBy('id').toArray();
  assert.deepEqual(a.analysis, { version: 1, sentences: [{ text: 'Alt.' }] });
  assert.equal(a.testCandidate, true);
  assert.deepEqual(b.analysis, { version: 1 });
});

test('nach Wörterbuchänderung werden alle Analysen neu berechnet', async () => {
  const db = open('t5');
  await db.messages.add({ text: 'A.', analysis: { version: 1 } });
  const n = await refreshAnalyses(db, () => ({ version: 1, neu: true }), 1, { all: true });
  assert.equal(n, 1);
  assert.equal((await db.messages.toArray())[0].analysis.neu, true);
});
