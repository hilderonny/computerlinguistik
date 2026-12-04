# Wörterbuch

## Grundsatz
- Gespeichert wird das **Lemma** (Grundform) mit wenigen Angaben; alle **Flexionsformen** erzeugt die App (Konjugation, Deklination). Nachschlagen über eine Tabelle „Form → mögliche Einträge mit Merkmalen“.
- **Lemmatisierung** unbekannter Formen: Endungen probeweise abtrennen bzw. Umlaut/Ablaut zurückführen und gegen das Wörterbuch prüfen; Kandidaten als Vorschlag („Brunnens“ → „Brunnen“?).
- **Grundwortschatz** (`app/data/grundwortschatz.json`, von Claude gepflegt): geschlossene Wortarten vollständig – Artikel, Pronomen, Präpositionen (mit Kasus), Konjunktionen, Subjunktionen, Hilfs- und Modalverben, Fragewörter, häufige Partikeln und Adverbien. Der Nutzer trägt fast nur Nomen, Verben und Adjektive ein.
- **Eigene Einträge** in IndexedDB (`lexicon`), Id `lemma|wortart`. Ein Wort kann mehrere Einträge haben („Bank|noun“ zweimal mit verschiedener Bedeutung → Id mit Zusatz).

## Eintragsdialog (erscheint bei unbekannten Wörtern)
Vorab ausgefüllt mit Vermutungen (Großschreibung → Nomen, Endung „-en“ → Verb …). Zeigt eine **Vorschau der erzeugten Formen** zur Kontrolle.

| Für | Felder |
|---|---|
| alle | Lemma, Wortart, Bedeutungsklasse (Liste), andere Schreibweisen (optional), Erklärung (optional, freier Text, wird nicht ausgewertet) |
| Nomen | Genus (der/die/das), Genitiv Singular, Nominativ Plural (wie *der Brunnen, -s, -*), Eigenname ja/nein, nur Singular/nur Plural |
| Verb | Stammformen (Infinitiv, 3. Person Singular Präsens, Präteritum, Partizip II), Hilfsverb haben/sein, trennbare Vorsilbe (*an\|rufen*), reflexiv; **Valenz**: Ergänzungen (Subjekt, Akkusativ, Dativ, Genitiv, Präpositionalobjekt mit Präposition) – mehrere Muster möglich |
| Adjektiv | Komparativ und Superlativ, nur wenn unregelmäßig; nur prädikativ/attributiv |
| Adverb | Art (Zeit, Ort, Art und Weise, Grund) |

## Bedeutungsklassen
Feste Liste in `app/data/bedeutungsklassen.json` (Person, Tier/Lebewesen, Ort, Gebäude, Gegenstand, Essen und Trinken, Stoff, Zeit, Menge, Handlung, Zustand, Eigenschaft, Gefühl, Ereignis, Abstraktes, Funktionswort). Erweiterung nur bei Bedarf und nur hinten anfügen.
