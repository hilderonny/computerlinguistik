# Analyse-Ablauf

Rein funktional: `analyzeText(text, lexicon)` → Ergebnis mit Begründungen. Jede Stufe ergänzt das Ergebnis der vorigen.

1. **Satzgrenzen** (Segmentierung): Text an `.`, `?`, `!` teilen; Abkürzungen („z. B.“, „Dr.“), Zahlen („3.“) und Auslassungspunkte beachten.
2. **Zerlegung in Wörter** (Tokenisierung): Wörter, Satzzeichen, Zahlen.
3. **Satzart** (Satzmodus) aus:
   - Satzschlusszeichen
   - Fragewort am Anfang (W-Frage) bzw. finites Verb an erster Stelle (Entscheidungsfrage, Aufforderung)
   - Imperativform des Verbs, Modalpartikeln („doch“, „mal“)
   - Ausrufesatz: „!“ ohne Imperativ, oft mit „Wie …!“, „Was für …!“
   Bis Stufe 2 die Verben kennt, entscheiden Satzzeichen und Fragewörter; danach die Verbstellung.
4. **Fehler und Grenzen** – der Satz bekommt einen Status:
   - `ok`
   - `fehler` mit Grund (kein Satzschlusszeichen, kleiner Satzanfang, kein finites Verb, Widerspruch zwischen Zeichen und Bau …)
   - `nicht verarbeitbar` (komplex): Nebensatz (Komma + Subjunktion/Relativpronomen, Verbletztstellung), mehrere finite Verben, Satzreihe mit „und/aber“ zwischen zwei Hauptsätzen
5. **Wörter nachschlagen**: Lemmatisierung gegen das Wörterbuch; unbekannte Wörter → Dialog ([02](02-woerterbuch.md)).
6. **Wortarten** mit allen Lesarten, Auswahl nach [03](03-mehrdeutigkeit.md).
7. **Satzglieder** über Verbstellung (Felder: Vorfeld, linke Klammer, Mittelfeld, rechte Klammer), Kasus und Valenz des Verbs: Prädikat, Subjekt, Akkusativ-/Dativ-/Genitivobjekt, Präpositionalobjekt, Adverbiale (Zeit, Ort, Art, Grund), Prädikativ.
8. **Bedeutung** (später): Handlung mit Rollen (Handelnder, Betroffener, Empfänger, Ort, Zeit …).
9. **Sprechakt** (später): Zuordnung zu den Sprechakten aus npc-ki.

## Ergebnis (Skizze, wächst mit den Stufen)
```json
{
  "text": "Gib mir den Eimer!",
  "status": "ok",
  "mood": { "value": "imperative", "label": "Aufforderungssatz", "reasons": ["Verb in Imperativform an erster Stelle", "Ausrufezeichen"] },
  "tokens": [ { "text": "Gib", "lemma": "geben", "pos": "verb", "features": { "mode": "imperative", "number": "sg" }, "alternatives": [] } ],
  "constituents": [ { "role": "predicate", "tokens": [0] }, { "role": "dative_object", "tokens": [1] }, { "role": "accusative_object", "tokens": [2, 3] } ]
}
```
