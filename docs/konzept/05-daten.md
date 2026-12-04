# Daten, Speicher und Testsätze

## Speicher (IndexedDB über Dexie, `app/js/core/storage.mjs`)
| Tabelle | Inhalt |
|---|---|
| `meta` | Kennwerte (z. B. zuletzt verwendete Analyse-Version) |
| `lexicon` | eigene Wörterbucheinträge |
| `messages` | Chatverlauf: Text, Zeitpunkt, gespeicherte Analyse, Testsatz-Markierung |

## Fortschritt bleibt erhalten
- Neue App-Versionen dürfen Wörterbuch und Verlauf nie verlieren.
- Strukturänderung → neue `db.version(n)` mit `.upgrade()`, alte Versionen bleiben unverändert im Code; Test je Migration.
- Analysen sind abgeleitet: ändert sich `ANALYSIS_VERSION`, werden gespeicherte Analysen neu berechnet.
- Die App bittet den Browser um dauerhaften Speicher (`navigator.storage.persist`). Zusätzlich gilt: regelmäßig exportieren.

## Export/Import
Datei `computerlinguistik-JJJJ-MM-TT.cl.json` (Format `computerlinguistik-daten`, `version`) mit Wörterbuch und Verlauf. Import prüft streng, migriert ältere Versionen und **ersetzt** nach Rückfrage alle Daten (kein Zusammenführen).

## Testsätze
- Sammlung in `test/korpus/*.json`: `[{ "text": "…", "expected": [ { … je Satz } ] }]`; `npm test` prüft nur die angegebenen Felder ([06](06-stufe-1.md)).
- Übernahme aus der App: Nachricht vormerken → Menü → „Vorgemerkte Testsätze exportieren“ → Datei an Claude geben. Claude prüft die erwartete Analyse mit dem Nutzer und nimmt die Sätze auf.
- Exportdatei: `{ format: "computerlinguistik-testsaetze", sentences: [{ text, expected }], lexicon: [Einträge] }`. Die eigenen Wörterbucheinträge, die die Sätze brauchen, kommen in die Test-Wortliste `test/korpus/woerterbuch.json` (bzw. in den Grundwortschatz), damit die Tests ohne Browserdaten laufen.
