# Computerlinguistik

Eine Werkstatt zum Verstehen deutscher Sprache – ohne Sprachmodell, nur mit nachvollziehbaren Regeln und einem eigenen, mitwachsenden Wörterbuch.

Sätze werden in einen Chat eingegeben. Die App zerlegt den Text in Sätze, bestimmt die **Satzart** (Aussage, Frage, Ausruf, Aufforderung), die **Wortarten** und (ab Stufe 3) die **Satzglieder** und begründet jede Entscheidung. Unbekannte Wörter können direkt ins Wörterbuch eingetragen werden.

Die hier entwickelten Algorithmen sollen später NPCs das Sprechen und Verstehen ermöglichen ([npc-welt](https://github.com/hilderonny/npc-welt), [npc-ki](https://github.com/hilderonny/npc-ki)). Deshalb ist die Logik strikt von der Oberfläche getrennt.

Läuft als PWA im Browser; alle Daten (Wörterbuch, Verlauf) bleiben lokal und lassen sich exportieren und importieren.

## Stand

Stand: Stufe 2 abgeschlossen – Sätze, Satzart über Satzzeichen und Verbstellung, Status (in Ordnung, Fehler, unbekannte Wörter, nicht verarbeitbar, nicht bestimmbar, unsicher), Wortarten mit Lesarten und Punktwertung, Formerzeugung, eigenes Wörterbuch mit Eintragsdialog und Wörterbuch-Ansicht, Hilfe mit Glossar. Chat mit dauerhaftem Verlauf, Testsätze vormerken und exportieren, Daten-Export/-Import. Weitere Stufen siehe [docs/fahrplan.md](docs/fahrplan.md).

## Starten und entwickeln

```
npm install
npm start            # http://127.0.0.1:8080
npm test             # Logik-Tests inkl. Testsatz-Sammlung
npm run test:e2e     # Oberflächentests (Chromium)
npm run check        # Formatieren, Service Worker, Lint, Tests – vor jedem Commit
```

Veröffentlichung: GitHub Actions lädt `app/` auf GitHub Pages (Branch `main`, Einstellung „Pages → Quelle: GitHub Actions“).

## Dokumentation

- [Konzept](docs/konzept/) – Entscheidungen, Analyse-Ablauf, Wörterbuch, Mehrdeutigkeit, Daten
- [Hilfe](app/hilfe/index.md) mit [Glossar](app/hilfe/glossar.md) – Grundlagen und Fachbegriffe (auch in der App: Menü → Hilfe)
- [Fahrplan](docs/fahrplan.md)

## Lizenz

[0BSD](LICENSE)
