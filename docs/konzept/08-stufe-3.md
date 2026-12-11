# Stufe 3: Satzglieder

Abgestimmt mit dem Nutzer am 11.12.2026 (Empfehlungen aus der Planung übernommen). Umsetzung in Teilstufen, jede lauffähig, getestet, einzeln committet und vom Nutzer abgenommen. Baut auf der Verbstellung aus 2e auf (`verbs.mjs`).

## Entscheidungen
| Frage | Entscheidung |
|---|---|
| Satzart über Verbstellung | in 2e erledigt; 3.0 erweitert `verbs.mjs` um Felder und mehrteilige Prädikate |
| Kopplung Wortarten ↔ Satzglieder | Satzglied-Analyse prüft die **besten k Wortart-Kombinationen** (nicht nur die beste); Gesamtsumme aus Wortart- und Satzgliedpunkten entscheidet. So kann eine Lesart wegfallen, die keinen gültigen Satzbau ergibt |
| Kein Valenzmuster passt („Ich gebe.“) | Status **unsicher** mit Grund (Wörterbuch evtl. unvollständig) und Hinweis, das Muster zu ergänzen – kein Fehler |
| Mehrteilige Verbformen | Perfekt, Plusquamperfekt, Futur I, Modalverb + Infinitiv, Vorgangspassiv (*werden* + Partizip II). Futur II und Zustandspassiv später |
| Attribute | Genitivattribut (*das Haus des Vaters*) wird erkannt. Präpositionalgruppe nach Nomen (*der Mann mit dem Hut*) bis auf Weiteres eigenes Satzglied, Satz „unsicher“. Besetztes Nachfeld → nicht verarbeitbar |

## 3.0 Felder und Prädikat (`verbs.mjs`)
- Feldermodell: linke Klammer (finites Verb), rechte Klammer (Infinitiv, Partizip II, abgetrennte Vorsilbe, *zu*-Infinitiv), Vorfeld, Mittelfeld, Nachfeld. Je Feld die Wortbereiche mit Begründung.
- Prädikat aus mehreren Teilen: Tempus (Präsens, Präteritum, Perfekt, Plusquamperfekt, Futur I), Aktiv/Vorgangspassiv, Modalverb. Hilfsverb muss passen (*haben*/*sein* laut Eintrag, *werden* + Infinitiv/Partizip II); passt es nicht → Fehler mit Grund.
- Valenz für den Grundwortschatz: *sein, werden, bleiben* mit Prädikativ, *haben* mit Akkusativ; Modalverben regieren den Infinitiv über ihren Typ (keine Valenz nötig).
- Neuer Valenzwert `pred` (Prädikativ: Nomen im Nominativ oder Adjektiv) – auch im Eintragsdialog (*heißen, bleiben*). Rein additiv, keine Migration nötig.
- Hilfeseite **Feldermodell**; `ANALYSIS_VERSION` erhöhen.

### Umsetzung 3.0
- `verbs.mjs`: `analyzeVerbs` liefert zusätzlich `fields` (Wortpositionen je Feld: `before` für Anrede/Antwortpartikel vor dem Komma, `prefield`, `left`, `middle`, `right`, `postfield`) und `predicate` (`parts`, `main` = Vollverb, `tense` – `present`, `preterite`, `perfect`, `pluperfect`, `future1`, beim Imperativ `null` –, `mood`, `voice` – `active`/`passive` –, `modal`, `reasons`). Nur bei V1/V2 mit genau einem finiten Verb.
- Rechte Klammer = erste zusammenhängende Folge von Verbteilen (Infinitiv, Partizip II, abgetrennte Vorsilbe, *zu* + Infinitiv) nach dem finiten Verb; danach Nachfeld → nicht verarbeitbar.
- Verbkette: rechte Klammer von hinten gelesen; je Schritt *haben/sein* + Partizip II (Perfekt, Hilfsverb laut Eintrag `auxiliary`), *werden* + Infinitiv (Futur I; *würde* → würde-Form), *werden* + Partizip II (Passiv; Perfekt mit *worden*), Modalverb + Infinitiv. Falsche Form oder falsches Hilfsverb → Fehler. Futur II, Infinitiv Perfekt, Ersatzinfinitiv, Zustandspassiv (*sein* + Partizip II eines *haben*-Verbs), zu-Infinitiv und andere Verbverbindungen → nicht verarbeitbar.
- Grundwortschatz: `auxiliary` und `valency` für Hilfs-, Modal- und unregelmäßige Verben, *worden* als Zusatzform von *werden*. Valenzwert `pred` im Eintragsdialog.
- Anzeige: „Felder, Prädikat: …“ aufklappbar mit Feldertabelle und Begründung. Testsatz-Kurzform um `fields` (`Er [ruft] mich morgen [an]`, Anrede mit `|` davor) und `predicate` (`perfect passive modal:müssen lesen`) erweitert, nur wenn Felder bestimmt sind. `ANALYSIS_VERSION` 7.
- Hilfe: `satzbau#feldermodell`, `#nachfeld`, `#prädikat`; `konjugation#tempus`, `#perfekt-und-plusquamperfekt`, `#passiv`, `#würde-form`; Glossar ergänzt.

## 3a Wortgruppen (`phrases.mjs`)
- Nominalgruppe: (Artikel/Begleiter) + Adjektive + Nomen; Pronomen; Eigenname; Genitivattribut.
- Präpositionalgruppe: Präposition + Nominalgruppe, Kasus durch die Präposition (`governs`); Verschmelzungen (*im, zum*).
- **Harte Regel:** Kongruenz innerhalb der Gruppe (Kasus, Genus, Numerus, Deklinationsart des Adjektivs). Schränkt das „noch offen“ aus 2d ein.
- **Harte Regel:** Im Vorfeld steht genau ein Satzglied.
- Hilfeseite **Wortgruppen**.

## 3b Satzglieder (`syntax.mjs`)
- Kongruenz Subjekt–finites Verb (Person, Numerus) als harte Regel; Imperativ ohne Subjekt.
- Valenzmuster des Verbs ordnen die Gruppen zu: Subjekt, Akkusativ-, Dativ-, Genitivobjekt, Präpositionalobjekt (Präposition im Muster), Prädikativ. Bestes Muster nach Punkten; keins passt → „unsicher“ (siehe oben).
- Adverbiale: Art aus dem Adverbtyp (`time`, `place`, `manner`, `cause`) bzw. aus der Bedeutungsklasse des Nomens in der Präpositionalgruppe (Ort, Zeit); sonst „Adverbial (Art unbestimmt)“.
- Weiche Regeln, z. B. Subjekt vor Objekt im Mittelfeld, Pronomen vor Nominalgruppe; „unsicher“ bei kleinem Abstand (*Die Frau sieht das Mädchen*).
- Regeln, Punkte, Texte und Hilfeverweise in `app/data/satzgliedregeln.json` (Code nur die Logik je Regel-ID, wie bei `wortartregeln.json`).
- Hilfeseiten **Satzglieder** und **Valenz** (Kongruenz/Rektion ergänzen).

## 3c Darstellung
- Satzglieder farbig hinterlegt **und** beschriftet, Begründung je Satzglied aufklappbar.
- Feldertabelle aufklappbar; Prädikat mit Tempus und Aktiv/Passiv.
- Testsatz-Kurzform um `constituents` erweitern (z. B. `"Subjekt:Der Hund"`); neue Testsätze je Regel.

## Später
Futur II, Zustandspassiv, Präpositionalattribut, Nebensätze, Satzbaum.
