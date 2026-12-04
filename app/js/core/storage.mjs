// IndexedDB über Dexie. Tabellen:
//   meta      Einstellungen/Kennwerte (Schlüssel → Wert)
//   lexicon   eigenes Wörterbuch (id = "lemma|wortart")
//   messages  Chatverlauf mit Analyse und Testsatz-Markierung
// Strukturänderung: NIE eine bestehende version() ändern, sondern eine neue mit .upgrade()
// anhängen, die vorhandene Daten umbaut. So bleibt der Fortschritt im Browser erhalten.
import Dexie from '../../vendor/dexie.mjs';

export const DB_NAME = 'computerlinguistik';

// deps: { indexedDB, IDBKeyRange } für Tests (fake-indexeddb)
export function openStorage(name = DB_NAME, deps) {
  const db = deps ? new Dexie(name, deps) : new Dexie(name);
  db.version(1).stores({
    meta: '&key',
    lexicon: '&id, lemma, pos',
    messages: '++id, createdAt',
  });
  return db;
}

// Gespeicherte Analysen sind Zwischenstände: bei anderer Version neu berechnen.
// Text und Markierungen bleiben unverändert. Liefert die Anzahl neu berechneter Nachrichten.
// all: alle neu berechnen (z. B. nach Änderung am Wörterbuch)
export async function refreshAnalyses(db, analyze, version, { all = false } = {}) {
  const stale = (await db.messages.toArray()).filter((m) => all || m.analysis?.version !== version);
  for (const m of stale) await db.messages.update(m.id, { analysis: analyze(m.text) });
  return stale.length;
}

// Browser bitten, die Daten nicht automatisch zu löschen (Speicherdruck)
export async function requestPersistence() {
  try {
    return (await navigator.storage?.persist?.()) ?? false;
  } catch {
    return false;
  }
}
