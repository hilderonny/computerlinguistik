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

// Browser bitten, die Daten nicht automatisch zu löschen (Speicherdruck)
export async function requestPersistence() {
  try {
    return (await navigator.storage?.persist?.()) ?? false;
  } catch {
    return false;
  }
}
