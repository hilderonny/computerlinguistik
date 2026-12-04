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
};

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
