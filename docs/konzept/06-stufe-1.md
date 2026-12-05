# Stufe 1: Sätze und Satzart

Abgestimmt mit dem Nutzer am 04.12.2026. Code: `app/js/logic/sentences.mjs`, `checks.mjs`, `mood.mjs`; Daten: `app/data/grundwortschatz.json`, `app/data/satzregeln.json`.

## Begriff „Wort“
Die Zerlegung liefert **Wörter**, nicht „Tokens“. Ein Wort hat eine Art: Wort, Zahl, Abkürzung oder Satzzeichen.

## Satzgrenzen
- Ein Satz endet nach `.`, `?`, `!` (auch `?!` und `!!`) und an **jedem Zeilenumbruch** (CR, LF, CRLF). Das hilft bei Aufzählungen, eine Zeile ohne Schlusszeichen bleibt aber ein Fehler.
- Keine Grenze nach Abkürzungen aus `satzregeln.json` (dort zusammengeschrieben: „z.B.“; erkannt wird auch „z. B.“) und nach Ordnungszahlen vor Kleinbuchstaben oder einem Monat („am 3. Mai“).
- Folgt nach Auslassungspunkten (`...`, `…`) ein Kleinbuchstabe, geht der Satz weiter.
- Schließende Anführungszeichen und Klammern direkt nach dem Schlusszeichen gehören noch zum Satz. Folgt danach ein Komma, geht der Satz weiter („„Komm!“, ruft er.“).

## Wörter
Einzelne Wörter bleiben:
- Bindestrichwörter (E-Mail)
- Apostrophformen (geht's)
- Zahlen (3, 3,5, 1.000)
- Ordnungszahlen (3.)
- Abkürzungen

Jedes Satzzeichen ist ein eigenes Wort; `?!` und `...` zählen als eines.

## Status
| Status | Gründe |
|---|---|
| **Fehler** | Satzschlusszeichen fehlt (bewusst streng, auch im Chat) · Kleinbuchstabe am Anfang · nur Satzzeichen · Fragewort am Anfang, aber Punkt am Ende |
| **nicht verarbeitbar** | Komma + Subjunktion, Relativpronomen (auch nach Präposition), Fragewort oder nebenordnende Konjunktion · Subjunktion am Anfang, wenn der Satz ein Komma enthält („Als Kind …“ bleibt ok) · „, um/ohne/statt … zu“ · Anführungszeichen, Doppelpunkt, Semikolon, Klammer, Gedankenstrich · Auslassungspunkte am Ende |
| **ok** | sonst. Ein Komma ohne diese Fälle (Anrede, Aufzählung) ergibt einen Hinweis |

Grenzen: Satzreihen ohne Komma und Verbletztstellung erkennt erst 2e. Appositionen („Peter, der Bäcker, …“) gelten fälschlich als Relativsatz. Ab Stufe 2 übernimmt die Verbstellung.

## Satzart (Stand Stufe 1)
Seit 2e gilt diese Tabelle nur noch für die vorläufige Satzart (komplexer Satz, Wortarten nicht bestimmt, Verbstellung unklar); Einzelwort mit „!“ ist dann Ausruf. Sonst: [07 – Umsetzung 2e](07-stufe-2.md#umsetzung-2e).

| Satzart | Regel |
|---|---|
| Kurzäußerung | nur ein Wort („Hallo!“, „Ja.“, „Warum?“). Ab Stufe 2: kein finites Verb |
| Ergänzungsfrage | `?` und Fragewort am Anfang oder nach Präposition („Mit wem …?“) |
| Entscheidungsfrage | `?` ohne Fragewort |
| Ausrufesatz | `!` und Beginn mit „Wie“, „Was für“, „Welch(e…)“ |
| Aufforderung oder Ausruf | `!` sonst – ohne Verbformen nicht unterscheidbar, wird ab Stufe 2 bestimmt |
| Aussagesatz | `.` |

Fehlt das Schlusszeichen oder endet der Satz mit Auslassungspunkten, gibt es keine Satzart.

## Ergebnis je Satz
`{ text, words: [{ text, type }], status: { value, label, help, reasons }, mood: { value, label, help, reasons } | null, notes }` – Begründungen und Hinweise als `{ text, help }` (ab 2.0). Ab 2c/2d/2e kommen `known`, `lemmas`, `tag` je Wort sowie `tagging` und `verbs` je Satz hinzu.

## Testsätze
`test/korpus/*.json`: `{ text, expected: [ { text?, status?, mood?, words?, tags? } ] }` mit einem Eintrag je Satz. Geprüft werden nur die angegebenen Felder (Kurzform: `summarizeSentence`). Spätere Stufen fügen Felder hinzu, ohne alte Testsätze zu brechen.
