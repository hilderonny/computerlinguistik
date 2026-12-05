# Analyse-Ablauf

Rein funktional: `analyzeText(text, lang)` (`lang` aus `createLanguage`, enthält Grundwortschatz und eigene Einträge) → Ergebnis mit Begründungen. Jede Stufe ergänzt das Ergebnis der vorigen.

1. **Satzgrenzen** (Segmentierung): Text an `.`, `?`, `!` und Zeilenumbrüchen teilen; Abkürzungen („z. B.“, „Dr.“), Zahlen („3.“) und Auslassungspunkte beachten.
2. **Zerlegung in Wörter** (Tokenisierung): Wörter, Zahlen, Abkürzungen, Satzzeichen. Details zu 1–4: [06](06-stufe-1.md).
3. **Satzart** (Satzmodus) aus:
   - Satzschlusszeichen
   - Fragewort am Anfang (W-Frage) bzw. finites Verb an erster Stelle (Entscheidungsfrage, Aufforderung)
   - Imperativform des Verbs, Modalpartikeln („doch“, „mal“)
   - Ausrufesatz: „!“ ohne Imperativ, oft mit „Wie …!“, „Was für …!“
   Seit Stufe 2e entscheidet die Verbstellung nach der Wortartbestimmung (Schritt 6, `verbs.mjs`); ohne sie bleibt die Satzart vorläufig. Satz mit „!“ ist stets Ausruf oder Aufforderung. Details: [07](07-stufe-2.md#umsetzung-2e).
4. **Fehler und Grenzen** – der Satz bekommt einen Status:
   - `ok`
   - `fehler` mit Grund (kein Satzschlusszeichen, kleiner Satzanfang, Widerspruch zwischen Zeichen und Bau …); ein Satz ohne finites Verb ist kein Fehler, sondern Kurzäußerung
   - `unbekannte Wörter`: Analyse hält an, bis sie eingetragen sind
   - `nicht verarbeitbar` (komplex): Nebensatz (Komma + Subjunktion/Relativpronomen, Verbletztstellung), Satzreihe (mit Komma oder „und/aber“ zwischen zwei Hauptsätzen)
   - `nicht bestimmbar`: keine Kombination der Lesarten erfüllt alle harten Regeln (z. B. zwei unverbundene finite Verben, „Wir lacht.“) – falsch oder fehlende Regel, nicht unterscheidbar
   - `unsicher`: zwei Kombinationen der Lesarten fast gleichauf
   Verbstellung, Verbletzt und Satzreihe ohne Komma werden erst nach Schritt 6 geprüft.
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
  "words": [ { "text": "Gib", "lemma": "geben", "pos": "verb", "features": { "mode": "imperative", "number": "sg" }, "alternatives": [] } ],
  "constituents": [ { "role": "predicate", "words": [0] }, { "role": "dative_object", "words": [1] }, { "role": "accusative_object", "words": [2, 3] } ]
}
```
