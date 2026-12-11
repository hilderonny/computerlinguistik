# Entscheidungen im Überblick

Abgestimmt mit dem Nutzer am 04.12.2026.

| Thema | Entscheidung | Details |
|---|---|---|
| Zweck | Algorithmen zum Verstehen (später Bilden) von Sprache getrennt von npc-welt entwerfen und testen; später übertragen | [CLAUDE.md](../../CLAUDE.md) |
| Sprache | Deutsch (Englisch später möglich, sprachspezifisches getrennt halten) | – |
| Ansatz | Regeln + eigenes Wörterbuch, **kein Sprachmodell** | [01](01-analyse-ablauf.md) |
| Wörterbuch | Klein und mitwachsend; unbekannte Wörter trägt der Nutzer über einen Dialog ein. Geschlossene Wortarten liefert der Grundwortschatz | [02](02-woerterbuch.md) |
| Beugung | Von Anfang an: Wörterbuch speichert Lemma + Angaben, App erzeugt alle Formen; Lemmatisierung mit Vorschlägen | [02](02-woerterbuch.md) |
| Umfang | Zuerst einfache Hauptsätze; komplexe Sätze werden erkannt und als „aktuell nicht verarbeitbar“ markiert | [01](01-analyse-ablauf.md) |
| Fehler | Nicht bestimmbare Sätze werden mit Grund angezeigt | [01](01-analyse-ablauf.md) |
| Mehrdeutigkeit | Wahrscheinlichste Lesart mit Begründung, Alternativen aufklappbar | [03](03-mehrdeutigkeit.md) |
| Bedeutungsklassen | Feste Liste, bei Bedarf erweitert | [02](02-woerterbuch.md) |
| Darstellung | Chat; je Satz Satzart als Text, Satzglieder farbig und beschriftet, Wortarten mit Begründung aufklappbar; später Satzbaum | [04](04-oberflaeche.md) |
| Testsätze | Sammlung mit erwarteter Analyse, bei jedem Test geprüft; Sätze aus dem Chat vormerken und exportieren | [05](05-daten.md) |
| Daten | IndexedDB, Export/Import; **Fortschritt geht bei App-Änderungen nie verloren** | [05](05-daten.md) |
| Stufe 1 | Zeilenumbruch beendet Satz; fehlendes Schlusszeichen ist Fehler; „Wort“ statt „Token“; Kurzäußerung als Satzart; „!“ ohne Verbformen = „Aufforderung oder Ausruf“ | [06](06-stufe-1.md) |
| Stufe 2 | Teilstufen 2.0–2e; unbekannte Wörter werden abgefragt (Wortart und Form), nicht geraten; Konjunktiv für alle Verben; Hilfe im Menü mit Glossar, Begründungen verlinken dorthin; gelernte Häufigkeit später; Satzart über Verbstellung, Satz mit „!“ ist stets Ausruf oder Aufforderung | [07](07-stufe-2.md) |
| Stufe 3 | Teilstufen 3.0–3c; Satzglieder prüfen die besten k Wortart-Kombinationen; kein passendes Valenzmuster → unsicher; Perfekt, Plusquamperfekt, Futur I, Modalverb, Vorgangspassiv; Präpositionalgruppe nach Nomen vorerst eigenes Satzglied | [08](08-stufe-3.md) |
| Technik | PWA, Vue ohne Build, GitHub Pages | [CLAUDE.md](../../CLAUDE.md) |
