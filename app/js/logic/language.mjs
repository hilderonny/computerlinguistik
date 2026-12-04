// Sprachdaten (Grundwortschatz, Satzregeln) in schnelle Nachschlagetabellen umwandeln.
// Rein: die Daten kommen als Parameter (App: fetch, Tests: Datei).

const lower = (s) => s.toLocaleLowerCase('de');

export function createLanguage({ basics = { entries: [] }, rules = {} } = {}) {
  // Wortart → Menge aller Formen (klein geschrieben)
  const forms = new Map();
  for (const e of basics.entries) {
    if (!forms.has(e.pos)) forms.set(e.pos, new Set());
    for (const f of e.forms ?? [e.lemma]) forms.get(e.pos).add(lower(f));
  }
  return {
    is: (pos, word) => forms.get(pos)?.has(lower(word)) ?? false,
    abbreviations: [...(rules.abbreviations ?? [])].sort((a, b) => b.length - a.length),
    months: new Set(rules.months ?? []),
    infinitiveIntroducers: new Set(rules.infinitiveIntroducers ?? []),
    exclamativeStarters: (rules.exclamativeStarters ?? []).map((s) => s.split(' ')),
  };
}
