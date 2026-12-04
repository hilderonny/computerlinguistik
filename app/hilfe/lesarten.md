# Lesarten und Punktwertung

## Lesart

Viele Wortformen sind **mehrdeutig**: Sie passen zu mehreren Wörtern oder Formen. Jede Möglichkeit heißt **Lesart**.

| Form | Lesarten |
|---|---|
| die | Artikel, Relativpronomen, Demonstrativpronomen |
| sein | Verb (*sein*), Possessivpronomen (*sein Hund*) |
| laufen | Infinitiv, 1. oder 3. Person Plural Präsens |
| Weg / weg | Nomen / Adverb |

Die App bildet alle Lesarten und wählt die wahrscheinlichste Kombination für den ganzen Satz (**Disambiguierung**).

## Harte Regeln

Schließen Lesarten aus, die grammatisch nicht passen:

- [Kongruenz](kongruenz.md#kongruenz) von Artikel, Adjektiv und Nomen sowie von Subjekt und Verb
- [Rektion](kongruenz.md#rektion) der Präposition
- [Valenz](kongruenz.md#valenz) des Verbs
- genau ein finites Verb im einfachen Hauptsatz

## Weiche Regeln

Geben Punkte für typische Stellungen und Nachbarn, zum Beispiel:

- „die“ direkt vor Adjektiv oder Nomen → Artikel
- großgeschrieben mitten im Satz → Nomen
- finites Verb an zweiter Stelle im Aussagesatz

## Grundwert

Jede Lesart hat einen Ausgangswert nach ihrer Häufigkeit: „die“ ist öfter Artikel als Pronomen.

## Punktwert

**Punktwert = Grundwert + Punkte der weichen Regeln.** Gewählt wird die Kombination aller Wörter mit der höchsten Summe, die keine harte Regel verletzt. Die Begründung zeigt jede angewandte Regel mit ihren Punkten; Alternativen lassen sich aufklappen.

## Unsicher

Liegen die beste und die zweitbeste Kombination sehr nah beieinander, wird der Satz als **unsicher** markiert.
