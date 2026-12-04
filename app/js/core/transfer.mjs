// Export/Import aller Daten als *.cl.json (Wörterbuch + Chatverlauf). Import prüft streng
// und hebt ältere Dateiversionen über MIGRATIONS an.
import { summarizeSentence } from '../logic/analyze.mjs';

export const FORMAT = 'computerlinguistik-daten';
export const DATA_VERSION = 1;

// MIGRATIONS[n] hebt Daten von Version n auf n + 1
export const MIGRATIONS = {};

export async function exportData(db) {
  return {
    format: FORMAT,
    version: DATA_VERSION,
    lexicon: await db.lexicon.toArray(),
    messages: await db.messages.toArray(),
  };
}

function fail(msg) {
  throw new Error(`Ungültige Datei: ${msg}`);
}

export function parseImport(text) {
  let data;
  try {
    data = JSON.parse(text);
  } catch {
    fail('keine JSON-Datei');
  }
  if (!data || data.format !== FORMAT) fail('falsches Dateiformat');
  if (!Number.isInteger(data.version) || data.version < 1) fail('Version fehlt');
  if (data.version > DATA_VERSION) fail(`Version ${data.version} ist neuer als diese App`);
  for (let v = data.version; v < DATA_VERSION; v++)
    data = { ...MIGRATIONS[v](data), version: v + 1 };
  if (!Array.isArray(data.lexicon) || !Array.isArray(data.messages)) fail('Tabellen fehlen');
  if (data.lexicon.some((e) => !e || typeof e.id !== 'string')) fail('Wörterbucheintrag ohne Id');
  if (data.messages.some((m) => !m || typeof m.text !== 'string')) fail('Nachricht ohne Text');
  return data;
}

// Ersetzt alle Daten (kein Zusammenführen)
export async function importData(db, data) {
  await db.transaction('rw', db.lexicon, db.messages, async () => {
    await db.lexicon.clear();
    await db.messages.clear();
    await db.lexicon.bulkAdd(data.lexicon);
    await db.messages.bulkAdd(data.messages);
  });
}

// Vorgemerkte Nachrichten für die Testsammlung im Repository (test/korpus/):
// je Nachricht der Text und die Kurzform jedes Satzes (siehe summarizeSentence), dazu die eigenen
// Wörterbucheinträge, die diese Sätze brauchen (→ test/korpus/woerterbuch.json)
export const TEST_FORMAT = 'computerlinguistik-testsaetze';

export function exportTestSentences(messages, lexicon = []) {
  const picked = messages.filter((m) => m.testCandidate);
  const used = new Set(
    picked.flatMap((m) =>
      (m.analysis?.sentences ?? []).flatMap((s) => (s.words ?? []).flatMap((w) => w.lemmas ?? [])),
    ),
  );
  return {
    format: TEST_FORMAT,
    sentences: picked.map((m) => ({
      text: m.text,
      expected: (m.analysis?.sentences ?? []).map((s) =>
        s.status ? summarizeSentence(s) : { text: s.text },
      ),
    })),
    lexicon: lexicon.filter((e) => used.has(`${e.lemma}|${e.pos}`)),
  };
}
