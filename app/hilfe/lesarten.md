# Lesarten und Punktwertung

## Lesart

Viele Wortformen sind **mehrdeutig**: Sie passen zu mehreren Wörtern oder Formen. Jede Möglichkeit heißt **Lesart**.

| Form | Lesarten |
|---|---|
| die | Artikel, Relativpronomen, Demonstrativpronomen |
| sein | Verb (*sein*), Possessivpronomen (*sein Hund*) |
| laufen | Infinitiv, 1. oder 3. Person Plural Präsens |
| doch | Antwortpartikel, Modalpartikel, Konjunktion |

Die App bildet alle Lesarten und wählt die wahrscheinlichste **Kombination für den ganzen Satz** (**Disambiguierung**). Unter „Wörter“ steht je Wort die gewählte Lesart mit Begründung; die anderen Lesarten lassen sich aufklappen – mit ihren Punkten oder dem Grund, warum sie ausgeschlossen sind.

## Vorgehen

1. Für jedes Wort alle Lesarten nachschlagen.
2. Kombinationen Wort für Wort aufbauen. **Harte Regeln** schließen Kombinationen sofort aus, **weiche Regeln** vergeben Punkte. Weiterverfolgt werden nur die besten Teilkombinationen (Strahlsuche).
3. Am Satzende Regeln über den ganzen Satz anwenden (z. B. genau ein finites Verb).
4. Die Kombination mit der höchsten Summe gewinnt.

Regeln, Punkte und Texte stehen in der Datei `app/data/wortartregeln.json` und lassen sich dort ohne Programmänderung anpassen.

## Grundwert

Jede Lesart hat einen Ausgangswert nach ihrer Häufigkeit: „die“ ist öfter Artikel (3) als Pronomen (1). Wörter im eigenen Wörterbuch haben den Grundwert 1.

## Punktwert

**Punktwert = Grundwert + Punkte der weichen Regeln.** Die Punkte einer Regel zwischen zwei Wörtern zählen bei dem Wort, für das die Regel spricht (z. B. „Begleiter vor Nomen“ beim Begleiter).

## Harte Regeln

Schließen Lesarten aus, die grammatisch nicht passen. Eine ausgeschlossene Lesart zeigt den Grund, zum Beispiel „Artikel ohne folgendes Nomen“.

## Großschreibung

Nomen werden großgeschrieben. Ein kleingeschriebenes Wort mitten im Satz kann kein Nomen sein (hart); ein großgeschriebenes mitten im Satz ist sehr wahrscheinlich eines. Am Satzanfang sagt die Großschreibung nichts.

## Begleiter und Nomen

Artikel und Possessivpronomen (**Begleiter**) stehen vor einem Nomen, oft mit Adjektiv dazwischen: *der alte Hund*. Ohne Nomen danach ist die Artikel-Lesart ausgeschlossen – „Die kommt morgen.“ ist dann ein Demonstrativpronomen. Ein Pronomen direkt vor einem Nomen ist unwahrscheinlich.

## Kongruenz in der Nominalgruppe

Begleiter, Adjektiv und Nomen müssen in Kasus, Genus und Numerus übereinstimmen ([Kongruenz](kongruenz.md#kongruenz)). Die Adjektivendung richtet sich nach dem Begleiter ([Adjektivdeklination](deklination.md#adjektivdeklination)):

| davor | Deklination | Beispiel |
|---|---|---|
| *der, dieser, jeder, alle* | schwach | der alt**e** Mann |
| *ein, kein, mein* | gemischt | ein alt**er** Mann |
| kein Begleiter, *viele, einige* | stark | alt**e** Männer |

## Präposition und Kasus

Eine Präposition verlangt einen bestimmten Kasus ([Rektion](kongruenz.md#rektion)): *mit* + Dativ, *für* + Akkusativ. Lesarten im falschen Kasus sind ausgeschlossen. Verschmelzungen wie *im, zum* wirken zugleich als Artikel (*im alten Haus*).

## Relativpronomen

Ein Relativpronomen leitet einen [Relativsatz](status.md#relativsatz) ein und steht deshalb nur direkt nach einem Komma (auch nach Komma + Präposition: *…, in dem*). Sonst ist die Lesart ausgeschlossen.

## Reflexivpronomen

*mich, dich, uns, euch* können Personal- oder Reflexivpronomen sein. Reflexiv sind sie nur bei einem reflexiven Verb (*sich freuen*) – das steht im Wörterbuch beim Verb.

## Subjekt und Verb

Steht ein Personal- oder Demonstrativpronomen im Nominativ direkt neben dem finiten Verb, müssen Person und Numerus übereinstimmen ([Kongruenz](kongruenz.md#kongruenz)): *ihr lacht*, nicht *ihr lache*. Ein Imperativ hat kein Pronomen im Nominativ vor sich („Wir lacht.“ ist kein Imperativ). Passt es, gibt es Punkte. Die Übereinstimmung mit Nomen als Subjekt prüft erst Stufe 3.

## Verbstellung

Die Stellung des finiten Verbs ([Verbstellung](satzbau.md#verbstellung)) gibt Punkte:

- nach dem ersten Satzglied (zweite Stelle): Aussage, W-Frage – gezählt ab einem Komma am Satzanfang („Doch, ich komme.“); *als/wie* und Abkürzungen („Dr. Müller“) gehören zum Satzglied
- am Anfang einer Frage ohne Fragewort: Entscheidungsfrage
- Imperativ am Satzanfang (oder nach einer Anrede mit Komma); anderswo oder in einer Frage unwahrscheinlich

## Ein finites Verb

Ein einfacher Hauptsatz hat genau ein finites Verb. Mehr sind ausgeschlossen – außer sie sind durch *und, oder, bzw.* verbunden (sonst Status [nicht bestimmbar](status.md#nicht-bestimmbar)). Das einzige finite Verb bekommt Punkte.

## Infinitiv und Partizip

Ein Infinitiv braucht ein Modalverb, *werden* oder *zu* davor; ein Partizip II braucht *haben, sein* oder *werden*. Beide stehen meist am Satzende (rechte Satzklammer). „zu“ als Infinitivpartikel muss direkt vor einem Infinitiv stehen.

## Trennbare Verben

Eine abgetrennte Vorsilbe am Satzende gehört zu einem trennbaren Verb davor: *Er **ruft** mich **an**.* Die Lesart „trennbares Verb“ gilt nur mit Vorsilbe, die Vorsilbe nur mit passendem Verb. Die zusammengeschriebene Form (*anruft*) gibt es nur im Nebensatz.

## Partikeln

- **Antwortpartikeln** (*ja, nein, doch*) stehen allein oder vor einem Komma am Satzanfang.
- **Modalpartikeln** (*doch, mal, ja*) stehen im Satzinneren: *Komm **doch mal** her!*
- **Gradpartikeln** (*sehr, zu*) stehen vor einem Adjektiv oder Adverb: *zu alt*.
- Eine **Konjunktion** direkt nach dem finiten Verb ist unwahrscheinlich – dort steht eher eine Partikel.
- Eine **Subjunktion** ohne erkennbaren Nebensatz ist unwahrscheinlich: *Als Kind …* (Vergleichs-*als*).
- **Interjektionen** stehen meist am Satzanfang.

## Offene Merkmale

Manches lässt sich erst mit den Satzgliedern (Stufe 3) entscheiden, etwa ob „die Katze“ Nominativ oder Akkusativ ist. Gleich gute Merkmale derselben Lesart werden als „noch offen“ angezeigt.

## Unsicher

Liegen die beste und die nächste Kombination mit anderen Wortarten höchstens 1 Punkt auseinander, wird der Satz als **unsicher** markiert (Status „unsicher“). Die Alternativen zeigen, welche Lesart knapp unterlegen ist.
