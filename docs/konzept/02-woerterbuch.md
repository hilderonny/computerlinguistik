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

## Gespeicherte Felder und Formerzeugung (`app/js/logic/morphology.mjs`)
`generateForms(entry)` → `[{ form, features }]`. Einzelne unregelmäßige Formen lassen sich über `overrides` (`{ featureKey(merkmale): form }`) ersetzen, z. B. *weiß* bei *wissen*.

| Wortart | Felder | Erzeugt |
|---|---|---|
| Nomen | `gender` (m/f/n), `genitive` (Genitiv Sg. ausgeschrieben), `plural` (Nominativ Pl.), `number` (`sg_only`/`pl_only`) | 8 Formen; n-Deklination (Gen. = Lemma + -(e)n), gemischt (*Namens*, *Herzens*), Dativ Plural -n |
| Verb | `present3`, `preterite` (ohne abgetrennte Vorsilbe), `participle` (vollständig), `prefix` (trennbar), `subjunctive2` (nur wenn unregelmäßig: *kennte*), `auxiliary`, `reflexive`, `valency` (Muster aus `acc`, `dat`, `gen`, `prep:<Präposition>`, `pred`) | Präsens, Präteritum, Konjunktiv I/II, Imperativ (Sg., Pl., Höflichkeitsform), Infinitiv, zu-Infinitiv (trennbar), Partizip I/II; trennbare finite Formen getrennt (`separated: true`) und zusammen (Nebensatz) |
| Adjektiv | `comparative`, `superlative` (Stamm, *ältest*), `attributiveStem` (*hoh*), `comparable: false`, `indeclinable`, `use` | prädikativ, *am …sten*, stark/schwach/gemischt × Kasus × Genus/Numerus je Steigerungsstufe |

Vorschläge für den Eintragsdialog: `suggestWeakVerb` (schwache Verben, auch *-ieren*, untrennbare und trennbare Vorsilben), `suggestAdjective` (*dunkler, teurer*; Umlaut trägt der Nutzer ein).

## Grundwortschatz (`app/data/grundwortschatz.json`, Version 2)
Ein Eintrag je Lesart: `{ lemma, pos, type?, weight?, … }`. `weight` ist der **Grundwert** (Häufigkeit, Standard 1; z. B. „der“ als Artikel 3, als Relativ- oder Demonstrativpronomen 1).

| Wortart (`pos`) | `type` / Besonderheiten |
|---|---|
| `article` | `definite`, `indefinite`, `negative` (kein) |
| `personal_pronoun`, `reflexive_pronoun`, `possessive`, `relative_pronoun`, `demonstrative`, `indefinite_pronoun` | – |
| `interrogative` | `pronoun`, `determiner`, `adverb` |
| `preposition` | `governs` (Kasus); Verschmelzungen (`type: contraction`, `contraction: ["an", "dem"]`) |
| `conjunction`, `subjunction`, `numeral` (`cardinal`), `interjection` | – |
| `particle` | `modal`, `negation`, `answer`, `focus`, `intensity`, `infinitive`, `politeness` |
| `adverb` | `time`, `place`, `manner`, `cause`, `pronominal` |
| `verb` | `auxiliary`, `modal`, `irregular`; Stammformen wie eigene Verben, `imperative: false` bei Modalverben; Feld `auxiliary` (Hilfsverb im Perfekt) und `valency` wie bei eigenen Verben (*sein, werden*: Prädikativ `pred`) |

Formen entstehen auf drei Wegen:
- **ausgeschrieben**: `forms: { "der": ["nom m sg", "gen f sg"], … }`
- **Begleiter-Muster**: `declension: "ein" | "dieser"` (mit `stem` bei *euer → eur-*, `plural: false` bei *ein*)
- **Verben**: Stammformen + `overrides` (z. B. *sein*); Präteritopräsentien (*kann, muss, weiß*) erkennt die Formerzeugung an der 3. Person ohne *-t*

Merkmale in **Kurzschreibweise** (`app/js/logic/features.mjs`): `nom gen dat acc`, `m f n`, `sg pl`, `1 2 3`, `pres pret`, `ind subj1 subj2 imp`, `polite`, `inf zuinf part1 part2`, `sep joined`, `pos comp sup`, `strong weak mixed`, `pred`. Unbekannte Kürzel sind ein Fehler.

Nachschlagen: `createLanguage(...).lookup(wort)` liefert alle Lesarten (Groß-/Kleinschreibung egal; die Form steht in jeder Lesart).
