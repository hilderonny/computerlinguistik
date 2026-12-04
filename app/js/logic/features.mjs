// Kurzschreibweise für Merkmale in den Sprachdaten: „nom m sg“, „pres ind 1 sg“, „imp sg“.
// Jedes Kürzel setzt genau ein Merkmal. Lesbar für Menschen, eindeutig für die Logik.

export const CODES = {
  nom: ['case', 'nom'],
  gen: ['case', 'gen'],
  dat: ['case', 'dat'],
  acc: ['case', 'acc'],
  m: ['gender', 'm'],
  f: ['gender', 'f'],
  n: ['gender', 'n'],
  sg: ['number', 'sg'],
  pl: ['number', 'pl'],
  1: ['person', 1],
  2: ['person', 2],
  3: ['person', 3],
  pres: ['tense', 'present'],
  pret: ['tense', 'preterite'],
  ind: ['mood', 'indicative'],
  subj1: ['mood', 'subjunctive1'],
  subj2: ['mood', 'subjunctive2'],
  imp: ['mood', 'imperative'],
  polite: ['polite', true],
  inf: ['kind', 'infinitive'],
  zuinf: ['kind', 'zu_infinitive'],
  part1: ['kind', 'participle1'],
  part2: ['kind', 'participle2'],
  sep: ['separated', true],
  joined: ['separated', false],
  pos: ['degree', 'positive'],
  comp: ['degree', 'comparative'],
  sup: ['degree', 'superlative'],
  strong: ['declension', 'strong'],
  weak: ['declension', 'weak'],
  mixed: ['declension', 'mixed'],
  pred: ['use', 'predicative'],
};

export function parseFeatures(text) {
  const f = {};
  for (const code of text.trim().split(/\s+/).filter(Boolean)) {
    const c = CODES[code];
    if (!c) throw new Error(`Unbekanntes Merkmal „${code}“ in „${text}“`);
    f[c[0]] = c[1];
  }
  // Modus gesetzt → finite Verbform
  if (f.mood && !f.kind) f.kind = 'finite';
  return f;
}

// Eindeutiger Schlüssel eines Merkmalssatzes (Reihenfolge egal)
export function featureKey(f) {
  return Object.keys(f)
    .sort()
    .map((k) => `${k}=${f[k]}`)
    .join(',');
}

// Merkmale → Kurzschreibweise (Umkehrung von parseFeatures)
export function compactFeatures(f) {
  const codes = [];
  for (const [code, [key, value]] of Object.entries(CODES)) if (f[key] === value) codes.push(code);
  return codes.join(' ');
}
