// Sprachdaten (Grundwortschatz, Satzregeln) in schnelle Nachschlagetabellen umwandeln.
// Rein: die Daten kommen als Parameter (App: fetch, Tests: Datei).
import { generateForms } from './morphology.mjs';

const lower = (s) => s.toLocaleLowerCase('de');

// Alle Lesarten eines Eintrags: { form, lemma, pos, type, weight, features, entry }
export function readingsOf(entry, source = 'basics') {
  return generateForms(entry).map(({ form, features }) => ({
    form,
    lemma: entry.lemma,
    pos: entry.pos,
    type: entry.type ?? null,
    weight: entry.weight ?? 1,
    features,
    entry,
    source,
  }));
}

// basics: Grundwortschatz; entries: eigene Wörterbucheinträge (source „user“)
// posRules: Regeln und Gewichte der Wortartbestimmung (wortartregeln.json)
export function createLanguage({
  basics = { entries: [] },
  rules = {},
  entries = [],
  posRules = { rules: {} },
} = {}) {
  // Form (klein geschrieben) → Lesarten
  const index = new Map();
  const all = [...basics.entries.map((e) => [e, 'basics']), ...entries.map((e) => [e, 'user'])];
  for (const [entry, source] of all)
    for (const r of readingsOf(entry, source)) {
      const key = lower(r.form);
      if (!index.has(key)) index.set(key, []);
      index.get(key).push(r);
    }
  const lookup = (word) => index.get(lower(word)) ?? [];
  return {
    lookup,
    entries,
    posRules,
    is: (pos, word) => lookup(word).some((r) => r.pos === pos),
    abbreviations: [...(rules.abbreviations ?? [])].sort((a, b) => b.length - a.length),
    months: new Set(rules.months ?? []),
    infinitiveIntroducers: new Set(rules.infinitiveIntroducers ?? []),
    exclamativeStarters: (rules.exclamativeStarters ?? []).map((s) => s.split(' ')),
  };
}
