// Sprachdaten (Grundwortschatz, Satzregeln) in schnelle Nachschlagetabellen umwandeln.
// Rein: die Daten kommen als Parameter (App: fetch, Tests: Datei).
import { generateForms } from './morphology.mjs';

const lower = (s) => s.toLocaleLowerCase('de');

// Alle Lesarten eines Eintrags: { form, lemma, pos, type, weight, features, entry }
export function readingsOf(entry) {
  return generateForms(entry).map(({ form, features }) => ({
    form,
    lemma: entry.lemma,
    pos: entry.pos,
    type: entry.type ?? null,
    weight: entry.weight ?? 1,
    features,
    entry,
  }));
}

export function createLanguage({ basics = { entries: [] }, rules = {} } = {}) {
  // Form (klein geschrieben) → Lesarten
  const index = new Map();
  for (const entry of basics.entries)
    for (const r of readingsOf(entry)) {
      const key = lower(r.form);
      if (!index.has(key)) index.set(key, []);
      index.get(key).push(r);
    }
  const lookup = (word) => index.get(lower(word)) ?? [];
  return {
    lookup,
    is: (pos, word) => lookup(word).some((r) => r.pos === pos),
    abbreviations: [...(rules.abbreviations ?? [])].sort((a, b) => b.length - a.length),
    months: new Set(rules.months ?? []),
    infinitiveIntroducers: new Set(rules.infinitiveIntroducers ?? []),
    exclamativeStarters: (rules.exclamativeStarters ?? []).map((s) => s.split(' ')),
  };
}
