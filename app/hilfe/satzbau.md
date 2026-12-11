# Satzbau und Verbstellung

## Verbstellung

Im Deutschen verrät die Stellung des **finiten Verbs** (des gebeugten Verbs) viel über den Satz:

| Stellung | Kürzel | Satz | Beispiel |
|---|---|---|---|
| erste Stelle | V1 | Entscheidungsfrage, Aufforderung | **Kommst** du? **Komm** her! |
| zweite Stelle | V2 | Aussagesatz, Ergänzungsfrage | Er **kommt** morgen. Wann **kommt** er? |
| letzte Stelle | VL | Nebensatz | …, weil er morgen **kommt**. |

„Zweite Stelle“ meint das zweite **Satzglied**, nicht das zweite Wort: „Der alte Hund **bellt**.“

Was vor einem Komma am Satzanfang steht (Anrede, Antwortpartikel), zählt nicht mit: „Peter, **komm** her!“ (V1), „Doch, ich **komme**.“ (V2).

Die App bestimmt die Stellung nach den [Wortarten](lesarten.md#verbstellung). Steht das Verb weder vorn noch erkennbar nach dem ersten Satzglied noch am Ende, bleibt die Satzart [vorläufig](satzarten.md#vorläufige-satzart).

## Feldermodell

Das **topologische Feldermodell** teilt den deutschen Satz in Felder. Das finite Verb (linke Klammer) und weitere Verbteile (rechte Klammer) bilden die **Satzklammer**:

| Vorfeld | linke Klammer | Mittelfeld | rechte Klammer | Nachfeld |
|---|---|---|---|---|
| Er | ruft | mich morgen | an. | |
| Gestern | hat | er den Eimer | geholt. | |
| | Gib | mir den Eimer! | | |

Im Vorfeld steht genau ein Satzglied. Das Feldermodell ist die Grundlage für die Satzgliedanalyse.

So bestimmt die App die Felder:

- **linke Klammer**: das finite Verb (V1 oder V2)
- **rechte Klammer**: die erste zusammenhängende Folge von Verbteilen danach – Infinitiv, Partizip II, abgetrennte Vorsilbe, *zu* vor dem Infinitiv
- **Vorfeld**: alles vor der linken Klammer (nach einer Anrede oder Antwortpartikel mit Komma)
- **Mittelfeld**: alles zwischen den Klammern; ohne rechte Klammer alles nach dem finiten Verb
- **Nachfeld**: alles nach der rechten Klammer

Felder werden nur im einfachen Hauptsatz mit genau einem finiten Verb bestimmt.

### Nachfeld

Nach der rechten Klammer stehen z. B. Vergleiche (*Er ist größer geworden **als ich***) oder ausgeklammerte Satzglieder. Ein besetztes Nachfeld ist im Moment **nicht verarbeitbar**. Ohne rechte Klammer lässt sich ein Nachfeld nicht erkennen; alles zählt dann zum Mittelfeld.

## Prädikat

Das **Prädikat** besteht aus dem finiten Verb und den Verbteilen der rechten Klammer. Die App liest die rechte Klammer von hinten nach vorn: jedes Verb bestimmt die Form des nächsten.

| Verb | verlangt | ergibt | Beispiel |
|---|---|---|---|
| *haben* / *sein* | Partizip II | [Perfekt](konjugation.md#perfekt-und-plusquamperfekt) | Er **hat** das Buch **gelesen**. |
| *werden* | Infinitiv | Futur I | Er **wird** kommen. |
| *werden* | Partizip II | [Passiv](konjugation.md#passiv) | Das Buch **wird** gelesen. |
| Modalverb | Infinitiv | Modalverb + Vollverb | Ich **muss** das Buch **lesen**. |

Das letzte Verb der Kette ist das **Vollverb**: Es trägt die Bedeutung und bestimmt später die Ergänzungen ([Valenz](kongruenz.md#valenz)). Passt eine Form nicht (*Er kann gegangen*), ist das ein Fehler. Noch nicht verarbeitbar: Futur II, Infinitiv Perfekt (*muss gegangen sein*), Ersatzinfinitiv (*hat kommen müssen*), Zustandspassiv, zu-Infinitiv (*hat zu arbeiten*) und andere Verbverbindungen (*geht schwimmen, lässt reparieren*).
