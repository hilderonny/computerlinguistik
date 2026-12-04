# Wörterbuch

Die App kennt von sich aus nur den **Grundwortschatz**: Artikel, Pronomen, Präpositionen, Konjunktionen, Partikeln, häufige Adverbien sowie Hilfs- und Modalverben. Nomen, Verben, Adjektive und die meisten Adverbien kommen ins **eigene Wörterbuch** (Menü → Wörterbuch).

## Unbekannte Wörter

Enthält ein Satz ein Wort, das weder im Grundwortschatz noch im eigenen Wörterbuch steht, hält die Analyse an: Der Satz bekommt den Status [unbekannte Wörter](status.md#unbekannte-wörter), und das Wort erscheint als Schaltfläche unter dem Status. Antippen öffnet den Eintragsdialog. Nach dem Speichern werden alle Nachrichten neu untersucht.

Die App rät nicht: Erst wenn feststeht, was für ein Wort es ist und in welcher Form es vorliegt, geht die Analyse weiter.

## Vorschläge

Für ein unbekanntes Wort schlägt die App mögliche Einträge vor. Sie trennt dazu typische Endungen ab und führt Umlaute zurück (**Lemmatisierung**):

| Wort | Vorschläge |
|---|---|
| Brunnens | Nomen *Brunnen* (Genitiv Singular) |
| bellt | Verb *bellen* (3. Person Singular Präsens) |
| schöne | Adjektiv *schön* |

Großgeschriebene Wörter mitten im Satz gelten zuerst als Nomen. Die Vorschläge sind Vermutungen – Wortart, Grundform und Angaben lassen sich frei ändern.

Steht das Wort schon im Wörterbuch, aber in einer Form, die die App nicht bildet (*Hunds* neben *Hundes*), lässt es sich als **Zusatzform** zum vorhandenen Eintrag speichern.

## Angaben je Wortart

Gespeichert wird die **Grundform** (Lemma) mit wenigen Angaben – alle anderen Formen erzeugt die App:

| Wortart | Angaben | Beispiel |
|---|---|---|
| Nomen | Genus, Genitiv Singular, Nominativ Plural | *der Brunnen, des Brunnens, die Brunnen* |
| Verb | [Stammformen](konjugation.md#stammformen), Hilfsverb, trennbare Vorsilbe, [Valenz](kongruenz.md#valenz) | *geben – gibt – gab – gegeben*, mit *haben* |
| Adjektiv | Komparativ und Superlativ, wenn unregelmäßig | *alt – älter – am ältesten* |
| Adverb | Art: Zeit, Ort, Art und Weise, Grund | *gestern* (Zeit) |

Bei schwachen Verben schlägt die App die Stammformen vor (*arbeiten → arbeitet, arbeitete, gearbeitet*), bei Adjektiven die Steigerung (*dunkel → dunkler, am dunkelsten*). Umlaute (*älter*) und unregelmäßige Formen werden selbst eingetragen.

Dazu kommen für alle Wörter: Bedeutungsklasse, andere Schreibweisen und eine Erklärung.

## Vorliegende Form

Im Dialog wird gewählt, welche Form das unbekannte Wort im Satz ist, zum Beispiel „Genitiv Singular“. Gespeichert werden kann nur, wenn die Angaben die Form auch erzeugen – sonst ist eine Angabe falsch (etwa der Genitiv).

## Formvorschau

Die Formvorschau zeigt alle Formen, die aus den Angaben entstehen; das unbekannte Wort ist hervorgehoben. So fallen Fehler sofort auf, zum Beispiel ein fehlender Umlaut im Plural.

## Bearbeiten und Löschen

Menü → Wörterbuch listet alle eigenen Einträge mit Suche. Jeder Eintrag lässt sich bearbeiten oder löschen; danach werden alle Nachrichten neu untersucht. Ein Wort mit mehreren Bedeutungen (*die Bank* zum Sitzen und als Geldinstitut) bekommt mehrere Einträge.
