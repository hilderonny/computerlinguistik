# Satzgrenzen und Wörter

Bevor ein Satz untersucht werden kann, wird der Text in **Sätze** geteilt (Segmentierung) und jeder Satz in **Wörter** zerlegt (Tokenisierung).

## Satzschlusszeichen

Ein Satz endet mit einem **Satzschlusszeichen**: Punkt `.`, Fragezeichen `?` oder Ausrufezeichen `!`. Zusammengesetzte Zeichen wie `?!` oder `!!` zählen als ein Zeichen.

Fehlt das Satzschlusszeichen, ist der Satz fehlerhaft – auch in Aufzählungen und Chats. Besteht ein Satz nur aus Satzzeichen, ist er ebenfalls fehlerhaft.

## Zeilenumbruch

Jeder Zeilenumbruch beendet einen Satz. So werden Aufzählungen Zeile für Zeile getrennt:

> Äpfel ⏎ Birnen ⏎ Pflaumen → drei Sätze (jeweils ohne Satzschlusszeichen)

## Abkürzungen

Ein Punkt nach einer bekannten Abkürzung beendet keinen Satz: *z.B., d.h., usw., bzw., Dr., Nr. …* Mehrteilige Abkürzungen werden mit und ohne Leerzeichen erkannt („z.B.“ und „z. B.“).

## Ordnungszahlen

Eine Zahl mit Punkt ist eine **Ordnungszahl**, wenn danach ein kleingeschriebenes Wort oder ein Monat folgt: „am **3.** Mai“, „der **2.** Versuch“ – kein Satzende. In „Ich bin 30. Er …“ endet der Satz dagegen nach der Zahl.

## Auslassungspunkte

Drei Punkte `...` oder `…` zeigen eine Auslassung. Folgt ein Kleinbuchstabe, geht der Satz weiter („Ich weiß … nicht.“). Steht die Auslassung am Satzende, bricht der Satz ab und ist [nicht verarbeitbar](status.md#nicht-verarbeitbar).

## Anführungszeichen am Satzende

Schließende Anführungszeichen und Klammern direkt nach dem Satzschlusszeichen gehören noch zum Satz. Folgt danach ein Komma, geht der Satz weiter: „„Komm!“, ruft er.“ ist ein Satz.

## Großschreibung am Satzanfang

Das erste Wort eines Satzes wird großgeschrieben. Ein Satz, der mit einem Kleinbuchstaben beginnt, ist fehlerhaft – oft ein Hinweis auf einen Punkt an falscher Stelle.

## Zerlegung in Wörter

Die App nennt jede Einheit eines Satzes **Wort** und unterscheidet vier Arten:

| Art | Beispiele | Bemerkung |
|---|---|---|
| Wort | Hund, E-Mail, geht's | Bindestrich und Apostroph bleiben im Wort |
| Zahl | 3, 3,5, 1.000, 3. | Ordnungszahl mit Punkt |
| Abkürzung | z.B., Dr., usw. | mit Punkt |
| Satzzeichen | . , ? ! ?! … „ “ | jedes Zeichen einzeln, `?!` und `...` als eines |
