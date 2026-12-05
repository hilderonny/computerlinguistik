# Stufe 2: Wörterbuch und Wortarten

Abgestimmt mit dem Nutzer am 04.12.2026. Umsetzung in Teilstufen, jede lauffähig, getestet, einzeln committet und vom Nutzer abgenommen.

## 2.0 Hilfe
- Menü → **Hilfe**: Fachglossar und Grundlagenseiten (Satzarten, Satzgrenzen, Wortarten, Deklination inkl. n-Deklination, Konjugation, Stammformen, Kongruenz, Rektion, Lesarten und Punktwertung …).
- Seiten als Markdown in `app/hilfe/*.md` (einfacher eigener Renderer: Überschriften, Absätze, Listen, Tabellen, Fett, Links). Das Glossar zieht von `docs/glossar.md` nach `app/hilfe/glossar.md` (eine Quelle für Doku und App).
- Begründungen der Analyse verweisen auf Hilfeseiten: Begründung = `{ text, help }`, `help` = Seite und Abschnitt (`deklination#n-deklination`). Gilt auch rückwirkend für Stufe 1.

## 2a Formerzeugung (`morphology.mjs`)
- Nomen: aus Genus, Genitiv Sg., Nominativ Pl. alle 8 Formen; Dativ-Plural-n, n-Deklination.
- Verb: aus Stammformen Präsens, Präteritum, Imperativ, **Konjunktiv I und II für alle Verben**, Infinitiv, zu-Infinitiv, Partizip I/II; trennbare Verben in beiden Stellungen. Schwache Verben: Stammformen werden vorgeschlagen.
- Adjektiv: Positiv/Komparativ/Superlativ × stark/schwach/gemischt × Kasus × Genus/Numerus, prädikative Form.
- Zusammengesetzte Zeiten erst in Stufe 3.

## 2b Grundwortschatz vollständig
Artikel, Pronomen (Personal-, Possessiv-, Reflexiv-, Demonstrativ-, Indefinit-), Präpositionen mit Verschmelzungen, Hilfs- und Modalverben, Partikeln, häufige Adverbien, Zahlwörter – mit allen Formen und Grundwert je Lesart.

## 2c Wörterbuch und unbekannte Wörter (`lexicon.mjs`)
- Formtabelle „Form → Lesarten“ aus Grundwortschatz und eigenen Einträgen.
- **Unbekanntes Wort:** Die Analyse des Satzes hält an (Status „unbekannte Wörter“) und der Nutzer wird gefragt. Er gibt an, **was für ein Wort es ist und in welcher Form es vorliegt** (z. B. „Brunnens“ = Nomen *Brunnen*, Genitiv Singular). Vorschläge aus der Lemmatisierung sind vorausgefüllt. Mit der Formvorschau wird geprüft, ob die erzeugten Formen die eingegebene enthalten. Danach wird das Wort ins Wörterbuch übernommen und alle Nachrichten neu analysiert. Nichts wird geraten.
- **Vorschläge im Dialog** (vom Nutzer abgestimmt): schwache Verben bekommen ihre Stammformen vorgeschlagen (*arbeitet, arbeitete, gearbeitet*; *studiert*; *eingekauft*), Adjektive die Steigerung (*dunkler, teurer*); Umlaut und unregelmäßige Formen trägt der Nutzer ein (`suggestWeakVerb`, `suggestAdjective` in `morphology.mjs`).
- Wörterbuch-Ansicht: suchen, bearbeiten, löschen.
- Testsatz-Export nimmt benötigte eigene Einträge mit (`test/korpus/woerterbuch.json`).

### Umsetzung 2c
- `lexicon.mjs`: `lookupWord` (Kurzform *geht's* über das Grundwort), `suggestEntries` (Vorschläge: Wortart nach Schreibung/Endung, Endungen abtrennen, Umlaut und Vokalwechsel zurückführen; nur Vorschläge, die das Wort erzeugen; vorhandene Einträge als „Zusatzform“), `normalizeEntry`, `validateEntry`, `entryId`, `matchingForms`.
- Wörter tragen `known` und `lemmas` (`lemma|wortart` aller Lesarten). Status `unknown` („unbekannte Wörter“) zwischen Fehler und „nicht verarbeitbar“. `ANALYSIS_VERSION` 3.
- Eigene Einträge fließen über `createLanguage({ …, entries })` in die Nachschlagetabelle; nach jeder Änderung am Wörterbuch werden alle Nachrichten neu analysiert.
- Dialog (`app/js/ui/entry-dialog.mjs`): Vorschläge als Auswahl, Felder je Wortart, Auswahl der vorliegenden Form, Formvorschau mit hervorgehobenem Wort; Speichern nur, wenn die Angaben das Wort erzeugen. Zusatzformen (`extraForms` in Kurzschreibweise) für Formen, die die App nicht bildet.
- Wörterbuch-Ansicht (`#woerterbuch`, `app/js/ui/lexicon-view.mjs`): Suche, Bearbeiten (Grundform/Wortart geändert → neue Kennung), Löschen, neuer Eintrag.
- Testsatz-Export: `{ format: "computerlinguistik-testsaetze", sentences, lexicon }`; benötigte Einträge kommen nach `test/korpus/woerterbuch.json`. Ein Test stellt sicher, dass alle Testsätze ohne unbekannte Wörter auskommen (außer mit `"unknown": true` markierte).

## 2d Wortarten mit Lesarten und Punktwertung (`pos.mjs`)
Wie [03](03-mehrdeutigkeit.md): harte Regeln schließen aus, weiche Regeln und Grundwert geben Punkte (`app/data/wortartregeln.json`), beste Kombination über dynamische Programmierung, Satzregeln an den besten Kandidaten geprüft, „unsicher“ bei kleinem Abstand.

### Umsetzung 2d
- `pos.mjs`: `tagSentence(words, lang, posRules)` – Strahlsuche über alle Lesarten (Breite `beam`), Regeln je Wort, zwischen Nachbarn und am Satzende; Regeln mit Punkten/hart, Text und Hilfeverweis in `app/data/wortartregeln.json` (Code enthält nur die Logik je Regel-ID).
- Je Wort `tag`: Lemma, Wortart, Typ, Merkmale, Punkte mit Begründungen, „noch offen“ (gleich gute Merkmale derselben Lesart, z. B. Nominativ/Akkusativ – Entscheidung in Stufe 3), Alternativen je Lemma+Wortart mit Satzsumme oder Ausschlussgrund (eigene Suche mit festgelegter Lesart).
- Zusätzliche Lesarten: Zahlen, Abkürzungen, abgetrennte Vorsilbe (`verb_prefix`); Grundwortschatz um *als/wie* (Vergleichskonjunktion) ergänzt.
- Status `uncertain` („unsicher“), wenn die beste und die nächste Kombination mit anderen Wortarten höchstens `uncertainMargin` Punkte auseinanderliegen (nur bei sonst „in Ordnung“).
- Satz: `tagging: { total, margin, uncertain }`; Testsatz-Kurzform um `tags` („Lemma:Wortart“) erweitert. `ANALYSIS_VERSION` 4.
- Wortarten werden nur bestimmt, wenn alle Wörter bekannt sind.

## 2e Satzart über Verbstellung
V1 → Entscheidungsfrage/Aufforderung, V2 → Aussage/W-Frage, Verbletzt → nicht verarbeitbar; Kurzäußerung = kein finites Verb; Satzreihe ohne Komma, Widerspruch Zeichen/Bau, Vergewisserungsfrage („Du kommst?“).

### Umsetzung 2e
- `verbs.mjs`: `analyzeVerbs(words, lang)` nach der Wortartbestimmung – Stellung des ersten finiten Verbs: `V1` (erstes Wort des Teilsatzes), `V2` (Regel `verb_second` aus `pos.mjs`), `VL` (danach nur Verbteile), `unclear`, `none` (kein finites Verb). Teilsatz beginnt nach einem Komma am Satzanfang (Anrede, Antwortpartikel: „Peter, komm her!“, „Doch, ich komme.“).
- Satzart (`mood.mjs`): Ausrufe-Einleitung (*Wie/Was für/Welch*) → Ausruf; `!` ist stets Ausruf oder Aufforderung (vom Nutzer festgelegt; „Hallo!“ → Ausruf); sonst kein finites Verb → Kurzäußerung; Imperativ → Aufforderung; `?`: Fragewort + V2 → W-Frage, V1 → Entscheidungsfrage, V2 ohne Fragewort → **Vergewisserungsfrage** (neu); `!` ohne Imperativ → Ausruf; `.`: V2 → Aussage. „Aufforderung oder Ausruf“ nur noch bei vorläufiger Satzart (komplexer Satz, Wortarten unbestimmt, Verbstellung unklar).
- Status: Fehler bei Widerspruch (V1 ohne Imperativ + Punkt; Imperativ + Fragezeichen); nicht verarbeitbar bei Verbletztstellung (außer Ausrufesatz) und Satzreihe ohne Komma (Konjunktion zwischen zwei finiten Verben, danach eigenes Satzglied).
- `pos.mjs`: Verbzweitstellung ab Teilsatzbeginn; Vergleichs-*als/wie* und Abkürzungen gehören zum ersten Satzglied.
- Satz trägt `verbs` (Stellung mit Begründung). `ANALYSIS_VERSION` 5.
- Nach Durchsicht (vom Nutzer entschieden): findet die Wortartbestimmung keine gültige Kombination, lautet der Status **nicht bestimmbar** (statt „in Ordnung“ mit Hinweis), Begründung = häufigste verletzte harte Regeln. `ANALYSIS_VERSION` 6.

## Später
Gelernte Häufigkeit (Bestätigen/Korrigieren von Lesarten) erst, wenn die Regeln aus 2d stabil sind.
