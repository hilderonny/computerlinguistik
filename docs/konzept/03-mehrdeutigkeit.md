# Mehrdeutigkeit

Viele Formen haben mehrere Lesarten: „die“ (Artikel/Relativ-/Demonstrativpronomen), „sein“ (Verb/Possessivpronomen), „Weg“/„weg“, „laufen“ (Infinitiv/1./3. Person Plural). Die App bildet **alle** Lesarten und wählt per Punktwertung.

## Parameter
1. **Harte Regeln (Ausschluss):** Lesarten, die grammatisch nicht passen, fallen weg.
   - Kongruenz Artikel–Adjektiv–Nomen (Genus, Kasus, Numerus)
   - Kongruenz Subjekt–finites Verb (Person, Numerus) – bisher nur für Pronomen direkt neben dem Verb
   - Kasusrektion der Präposition („mit“ → Dativ)
   - Valenz des Verbs (geforderte Ergänzungen vorhanden) – erst mit den Satzgliedern (Stufe 3)
   - genau ein finites Verb im einfachen Hauptsatz
2. **Weiche Regeln (Punkte):** Stellung und Umgebung, z. B.
   - „die“ direkt vor Adjektiv/Nomen → Artikel (+)
   - „die“ allein vor finitem Verb am Satzanfang → Pronomen (+)
   - Großschreibung mitten im Satz → Nomen (+)
   - finites Verb an Position 2 im Aussagesatz (+)
3. **Häufigkeit (Grundwert):** jede Lesart hat einen Ausgangswert (Grundwortschatz: „die“ als Artikel häufiger als als Pronomen). Später steigt der Wert, wenn der Nutzer eine Lesart bestätigt oder korrigiert (gelernte Häufigkeit).

**Punktwert** = Häufigkeit + Summe der weichen Regeln. Gewählt wird die Kombination aller Wörter mit der höchsten Gesamtsumme, die keine harte Regel verletzt. Gewichte stehen als Daten in einer Regeldatei, damit sie sich ohne Codeänderung anpassen lassen.

## Umsetzung
Siehe [07 – Umsetzung 2d](07-stufe-2.md) und die Hilfeseite `app/hilfe/lesarten.md` (alle Regeln). Gelernte Häufigkeit folgt später.

## Anzeige
Gewählte Lesart mit Begründung (angewandte Regeln und Punkte), Alternativen aufklappbar mit ihren Punkten bzw. dem Ausschlussgrund. Ist der Abstand sehr klein, wird der Satz als „unsicher“ markiert.
