// Deutsche Bezeichnungen für Wortarten und Merkmale, Tabellen für die Formvorschau. Rein.
import { generateForms } from '../logic/morphology.mjs';

export const POS_LABELS = {
  noun: 'Nomen',
  verb: 'Verb',
  adjective: 'Adjektiv',
  adverb: 'Adverb',
  interjection: 'Interjektion',
  article: 'Artikel',
  personal_pronoun: 'Personalpronomen',
  reflexive_pronoun: 'Reflexivpronomen',
  possessive: 'Possessivpronomen',
  relative_pronoun: 'Relativpronomen',
  demonstrative: 'Demonstrativpronomen',
  indefinite_pronoun: 'Indefinitpronomen',
  interrogative: 'Fragewort',
  preposition: 'Präposition',
  conjunction: 'Konjunktion',
  subjunction: 'Subjunktion',
  particle: 'Partikel',
  numeral: 'Zahlwort',
  verb_prefix: 'abgetrennte Vorsilbe',
  abbreviation: 'Abkürzung',
};

// Genauere Bezeichnung über den Typ (bestimmter Artikel, Modalpartikel …)
const TYPE_LABELS = {
  article: {
    definite: 'bestimmter Artikel',
    indefinite: 'unbestimmter Artikel',
    negative: 'Artikel (kein)',
  },
  particle: {
    modal: 'Modalpartikel',
    negation: 'Negationspartikel',
    answer: 'Antwortpartikel',
    focus: 'Fokuspartikel',
    intensity: 'Gradpartikel',
    infinitive: 'Infinitivpartikel (zu)',
    politeness: 'Höflichkeitspartikel',
  },
  verb: { auxiliary: 'Hilfsverb', modal: 'Modalverb' },
  preposition: { contraction: 'Präposition mit Artikel' },
  conjunction: { comparison: 'Vergleichskonjunktion' },
  adverb: {
    time: 'Adverb (Zeit)',
    place: 'Adverb (Ort)',
    manner: 'Adverb (Art und Weise)',
    cause: 'Adverb (Grund)',
    pronominal: 'Pronominaladverb',
  },
};
export const tagLabel = (t) => TYPE_LABELS[t.pos]?.[t.type] ?? POS_LABELS[t.pos] ?? t.pos;

// Feldermodell (Reihenfolge der Anzeige)
export const FIELD_LABELS = [
  ['before', 'vor dem Satz (Anrede, Antwort)'],
  ['prefield', 'Vorfeld'],
  ['left', 'linke Klammer'],
  ['middle', 'Mittelfeld'],
  ['right', 'rechte Klammer'],
  ['postfield', 'Nachfeld'],
];
export const TENSE_LABELS = {
  present: 'Präsens',
  preterite: 'Präteritum',
  perfect: 'Perfekt',
  pluperfect: 'Plusquamperfekt',
  future1: 'Futur I',
};
// „Perfekt, Passiv, Vollverb lesen“
export function predicateLabel(p) {
  const tense =
    p.mood === 'imperative'
      ? 'Imperativ'
      : p.tense === 'future1' && p.mood === 'subjunctive2'
        ? 'würde-Form'
        : TENSE_LABELS[p.tense];
  return [
    tense,
    p.mood === 'subjunctive1' && 'Konjunktiv I',
    p.mood === 'subjunctive2' && p.tense !== 'future1' && 'Konjunktiv II',
    p.voice === 'passive' && 'Passiv',
    p.modal && `Modalverb ${p.modal}`,
    `Vollverb ${p.main}`,
  ]
    .filter(Boolean)
    .join(', ');
}

export const GENDER_ARTICLES = { m: 'der', f: 'die', n: 'das' };
export const ADVERB_TYPES = { time: 'Zeit', place: 'Ort', manner: 'Art und Weise', cause: 'Grund' };

const VALUES = {
  case: { nom: 'Nominativ', gen: 'Genitiv', dat: 'Dativ', acc: 'Akkusativ' },
  gender: { m: 'maskulin', f: 'feminin', n: 'neutrum' },
  number: { sg: 'Singular', pl: 'Plural' },
  person: { 1: '1. Person', 2: '2. Person', 3: '3. Person' },
  tense: { present: 'Präsens', preterite: 'Präteritum' },
  mood: {
    indicative: 'Indikativ',
    subjunctive1: 'Konjunktiv I',
    subjunctive2: 'Konjunktiv II',
    imperative: 'Imperativ',
  },
  kind: {
    infinitive: 'Infinitiv',
    zu_infinitive: 'zu-Infinitiv',
    participle1: 'Partizip I',
    participle2: 'Partizip II',
    finite: null,
  },
  polite: { true: 'Höflichkeitsform' },
  separated: { true: 'Vorsilbe abgetrennt', false: 'mit Vorsilbe (Nebensatz)' },
  degree: { positive: 'Positiv', comparative: 'Komparativ', superlative: 'Superlativ' },
  declension: { strong: 'stark', weak: 'schwach', mixed: 'gemischt' },
  use: { predicative: 'prädikativ' },
  am: { true: 'mit „am“' },
};
const ORDER = Object.keys(VALUES);

// { case: 'gen', number: 'sg' } → „Genitiv Singular“
export function describeFeatures(f) {
  const parts = ORDER.filter((k) => k in f)
    .map((k) => VALUES[k][String(f[k])])
    .filter(Boolean);
  return parts.length ? parts.join(' ') : 'Grundform';
}

const PERSON_ROWS = ['ich', 'du', 'er/sie/es', 'wir', 'ihr', 'sie/Sie'];
const PERSONS = [
  [1, 'sg'],
  [2, 'sg'],
  [3, 'sg'],
  [1, 'pl'],
  [2, 'pl'],
  [3, 'pl'],
];
const CASES = ['nom', 'gen', 'dat', 'acc'];

// Formvorschau als Tabellen: [{ title, columns, rows: [[Zeilenname, …Zellen]] }]
export function formTables(entry) {
  let forms;
  try {
    forms = generateForms(entry);
  } catch {
    return [];
  }
  const pick = (f) =>
    forms
      .filter((x) => Object.entries(f).every(([k, v]) => x.features[k] === v))
      .map((x) => x.form)
      .filter((v, i, a) => a.indexOf(v) === i)
      .join(', ') || '–';

  if (entry.pos === 'noun')
    return [
      {
        title: 'Deklination',
        columns: ['', 'Singular', 'Plural'],
        rows: CASES.map((c) => [
          VALUES.case[c],
          pick({ case: c, number: 'sg' }),
          pick({ case: c, number: 'pl' }),
        ]),
      },
    ];

  if (entry.pos === 'verb') {
    const prefix = entry.prefix ? ` … ${entry.prefix}` : '';
    const fin = (f) => {
      const x = pick({ kind: 'finite', ...f, ...(entry.prefix ? { separated: true } : {}) });
      return x === '–' ? x : x + prefix;
    };
    const table = (title, tense, m1, m2) => ({
      title,
      columns: ['', VALUES.mood[m1], VALUES.mood[m2]],
      rows: PERSONS.map(([person, number], i) => [
        PERSON_ROWS[i],
        fin({ tense, mood: m1, person, number }),
        fin({ tense, mood: m2, person, number }),
      ]),
    });
    return [
      table('Präsens', 'present', 'indicative', 'subjunctive1'),
      table('Präteritum', 'preterite', 'indicative', 'subjunctive2'),
      {
        title: 'Imperativ und infinite Formen',
        columns: ['', 'Form'],
        rows: [
          ['Imperativ Singular', fin({ mood: 'imperative', number: 'sg' })],
          ['Imperativ Plural', fin({ mood: 'imperative', number: 'pl' })],
          ['Höflichkeitsform', fin({ mood: 'imperative', polite: true })],
          ['Infinitiv', pick({ kind: 'infinitive' })],
          ...(entry.prefix ? [['zu-Infinitiv', pick({ kind: 'zu_infinitive' })]] : []),
          ['Partizip I', pick({ kind: 'participle1' })],
          ['Partizip II', pick({ kind: 'participle2' })],
        ],
      },
    ];
  }

  if (entry.pos === 'adjective' && !entry.indeclinable) {
    const tables = [
      {
        title: 'Steigerung (prädikativ)',
        columns: ['', 'Form'],
        rows: [
          ['Positiv', pick({ degree: 'positive', use: 'predicative' })],
          ['Komparativ', pick({ degree: 'comparative', use: 'predicative' })],
          [
            'Superlativ',
            (() => {
              const s = pick({ degree: 'superlative', am: true });
              return s === '–' ? s : 'am ' + s;
            })(),
          ],
        ],
      },
    ];
    for (const d of ['strong', 'weak', 'mixed'])
      tables.push({
        title: `Positiv, ${VALUES.declension[d]}e Deklination`,
        columns: ['', 'maskulin', 'feminin', 'neutrum', 'Plural'],
        rows: CASES.map((c) => [
          VALUES.case[c],
          ...['m', 'f', 'n'].map((g) =>
            pick({ degree: 'positive', declension: d, case: c, gender: g }),
          ),
          pick({ degree: 'positive', declension: d, case: c, number: 'pl' }),
        ]),
      });
    return tables;
  }
  return [{ title: 'Form', columns: ['', 'Form'], rows: [['Grundform', pick({})]] }];
}

// Erklärungen zu den Feldern des Eintragsdialogs: [Text, Hilfeverweis]
export const FIELD_HELP = {
  pos: [
    'Art des Wortes: Nomen (Hund), Verb (gehen), Adjektiv (alt), Adverb (gestern), Interjektion (hallo).',
    'wortarten',
  ],
  lemma: [
    'Grundform, unter der das Wort im Wörterbuch steht: Nomen im Nominativ Singular (Hund), Verben im Infinitiv (gehen), Adjektive ohne Endung (alt).',
    'woerterbuch#angaben-je-wortart',
  ],
  gender: [
    'Grammatisches Geschlecht, erkennbar am Artikel: der (maskulin), die (feminin), das (neutrum).',
    'deklination#kasus-genus-numerus',
  ],
  genitive: [
    'Form nach „des“ bzw. „der“: des Hundes, des Jungen, der Frau. Daraus erkennt die App die Deklination.',
    'deklination#nomen',
  ],
  plural: [
    'Form nach „die“ in der Mehrzahl: die Hunde, die Häuser, die Autos.',
    'deklination#nomen',
  ],
  number: [
    'Manche Nomen gibt es nur im Singular (Milch, Glück) oder nur im Plural (Leute, Ferien).',
    'deklination#kasus-genus-numerus',
  ],
  proper: ['Name einer bestimmten Person, eines Orts o. Ä. (Peter, Berlin).', 'glossar'],
  prefix: [
    'Betonte Vorsilbe, die im Hauptsatz ans Ende wandert: anrufen → „Er ruft mich an.“ Leer lassen, wenn das Verb nicht trennbar ist.',
    'konjugation#trennbare-verben',
  ],
  present3: [
    'Form nach „er“ im Präsens: er gibt, er spielt. Zeigt Vokalwechsel (geben → gibt).',
    'konjugation#stammformen',
  ],
  preterite: ['Form nach „er“ im Präteritum: er gab, er spielte.', 'konjugation#stammformen'],
  participle: [
    'Form nach „hat“ bzw. „ist“: hat gegeben, ist gegangen, hat angerufen.',
    'konjugation#partizipien',
  ],
  subjunctive2: [
    'Nur ausfüllen, wenn die App den Konjunktiv II falsch bildet, z. B. kennte statt kännte.',
    'konjugation#konjunktiv-ii',
  ],
  auxiliary: [
    'Hilfsverb im Perfekt: „hat gespielt“ (haben) oder „ist gegangen“ (sein). Bewegung und Zustandsänderung meist mit sein.',
    'konjugation#hilfs-und-modalverben',
  ],
  reflexive: ['Das Verb braucht ein „sich“: sich freuen, sich waschen.', 'glossar'],
  valency: [
    'Welche Ergänzungen das Verb neben dem Subjekt verlangt: geben → Dativ + Akkusativ („gibt mir den Eimer“), warten → Präposition „auf“, bleiben → Prädikativ („bleibt müde“, „bleibt Lehrer“). Mehrere Muster möglich (essen / etwas essen).',
    'kongruenz#valenz',
  ],
  indeclinable: [
    'Das Adjektiv bekommt nie eine Endung: ein lila Kleid, ein rosa Schal.',
    'wortarten#unveränderliche-adjektive',
  ],
  comparable: [
    'Lässt sich das Adjektiv steigern (alt – älter – am ältesten)? Nicht steigerbar sind z. B. tot, schwanger.',
    'deklination#steigerung',
  ],
  comparative: ['Erste Steigerungsstufe: älter, besser, dunkler.', 'deklination#steigerung'],
  superlative: [
    'Höchste Steigerungsstufe mit „am“: am ältesten, am besten.',
    'deklination#steigerung',
  ],
  attributiveStem: [
    'Nur nötig, wenn sich der Stamm vor einer Endung ändert: hoch → hohe, hoher. Sonst leer lassen.',
    'deklination#adjektivdeklination',
  ],
  use: [
    'Attributiv = vor einem Nomen mit Endung („ein alter Hund“). Prädikativ = nach sein/werden/bleiben ohne Endung („Der Hund ist alt“). Die meisten Adjektive können beides.',
    'wortarten#attributiv-und-prädikativ',
  ],
  adverbType: [
    'Welchen Umstand das Adverb angibt: Zeit (gestern), Ort (hier), Art und Weise (gern), Grund (deshalb).',
    'wortarten#adverb',
  ],
  class: [
    'Grobe Einteilung nach der Bedeutung, später für die Bedeutungsanalyse (Stufe 4) wichtig.',
    'woerterbuch#angaben-je-wortart',
  ],
  variants: [
    'Weitere Schreibweisen desselben Wortes, z. B. Foto, Photo. Werden gespeichert, aber noch nicht ausgewertet.',
    'woerterbuch#angaben-je-wortart',
  ],
  note: [
    'Freier Text zur eigenen Erinnerung, z. B. die Bedeutung. Wird nicht ausgewertet.',
    'woerterbuch#angaben-je-wortart',
  ],
  form: [
    'Welche Form das Wort in diesem Satz ist. Zur Auswahl stehen nur Formen, die aus den Angaben entstehen.',
    'woerterbuch#vorliegende-form',
  ],
};
