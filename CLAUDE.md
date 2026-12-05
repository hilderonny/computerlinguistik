# CLAUDE.md – Computerlinguistik (PWA)

## Ziel
Werkstatt zum schrittweisen Entwerfen und Testen von Algorithmen, die **deutsche** Sätze verstehen (später auch bilden). **Regelbasiert mit eigenem Wörterbuch, kein Sprachmodell.** Ergebnisse werden später nach npc-welt/npc-ki übertragen – daher Logik rein und ohne Oberfläche. Entwickelt gemeinsam mit dem Nutzer. **Alle Entscheidungen: `docs/konzept/`** (vor Arbeit lesen, mitpflegen). Fachbegriffe: `app/hilfe/glossar.md` (neue Begriffe dort eintragen); Grundlagen in `app/hilfe/*.md` (Menü → Hilfe), Begründungen verweisen per `help` dorthin. Stufen: `docs/fahrplan.md`.

## Techstack
Vue 3 (Global-Build mit Template-Compiler) ohne Build-Schritt, Dexie 4 über IndexedDB (`app/vendor/`). Tests: `node:test` + `fake-indexeddb` (Logik), Playwright (E2E, vorinstalliert). ESLint + Prettier. Keine CDNs, kein Server.

## Befehle
```
npm install
npm start            # http://127.0.0.1:8080
npm test             # Logik-Tests + Testsatz-Sammlung (test/korpus/)
npm run test:e2e
npm run sw           # app/sw.js neu erzeugen – nach JEDER Änderung in app/ (Test prüft)
npm run check        # vor jedem Commit, nur bei Grün committen
```

## Aufbau
- `app/js/logic/`: Analyse (rein, synchron, ohne DOM/Vue/Zeit/Zufall – Test prüft). Einstieg `analyze.mjs`; je Stufe ein eigenes Modul (z. B. `sentences.mjs`, `checks.mjs`, `mood.mjs`, `morphology.mjs`, `lexicon.mjs`, `pos.mjs`, `verbs.mjs`; später `syntax.mjs`).
- `app/js/core/`: `storage.mjs` (Dexie-Schema), `transfer.mjs` (Export/Import, Testsätze).
- `app/js/main.mjs`: Oberfläche; Komponenten und reine Anzeigehilfen in `app/js/ui/` (Eintragsdialog, Wörterbuch-Ansicht, Markdown, Bezeichnungen).
- `app/data/`: mitgelieferte Daten – `grundwortschatz.json` (geschlossene Wortarten, von Claude gepflegt), `bedeutungsklassen.json` (feste Liste, erweiterbar), `satzregeln.json` (Abkürzungen, Monate, Satzanfänge), `wortartregeln.json` (Regeln und Punkte der Wortartbestimmung). Logik bekommt die Daten als Parameter (`createLanguage` in `language.mjs`); Merkmale in Kurzschreibweise (`features.mjs`), Format siehe `docs/konzept/02-woerterbuch.md`.
- `test/korpus/*.json`: Testsätze mit erwarteter Analyse `[{ text, expected }]`; `test/korpus/woerterbuch.json`: eigene Einträge, die die Testsätze brauchen.

## Konventionen
- **Fortschritt im Browser darf nie verloren gehen.** Dexie: bestehende `db.version(n)` nie ändern, neue Version mit `.upgrade()` anhängen, die Daten umbaut; Test für jede Migration. Exportformat: `DATA_VERSION` erhöhen + `MIGRATIONS`. Gespeicherte Analysen sind Zwischenstände und werden bei neuer `ANALYSIS_VERSION` neu berechnet, nie die Eingaben oder das Wörterbuch verwerfen.
- **Jede Entscheidung der Analyse wird begründet** (welche Regel, welche Punkte). Der Nutzer soll nachvollziehen können, warum etwas erkannt wurde.
- Regeln und Gewichte als Daten, wo sinnvoll; Sprache Deutsch, aber sprachspezifisches getrennt halten (Englisch später möglich).
- Neue Regel → Testsätze ergänzen; bestehende Testsätze dürfen nicht brechen (sonst bewusst anpassen und im Commit begründen).
- UI deutsch, neutral formuliert (ohne Anrede). Code, Bezeichner, Commits englisch; Kommentare knapp deutsch. Doku und README deutsch.
- Status nie nur per Farbe: Satzglieder farbig **und** beschriftet.
- Glossar (`app/hilfe/glossar.md`) **alphabetisch sortiert** halten (deutsche Sortierung, Test prüft); neue Fachbegriffe aus Oberfläche und Hilfe dort erklären.
- Eingabefelder bekommen eine kurze Erklärung (`FIELD_HELP` in `app/js/ui/labels.mjs`, „?“ hinter dem Feldnamen, mit Verweis auf die Hilfe); Fachbegriffe in Auswahllisten mit Beispiel ausschreiben.

Nicht bauen: Sprachmodelle, Server, Login, Cloud-Sync.
