// Stufe 2c: Wörter nachschlagen, unbekannte Wörter erkennen, Vorschläge für neue Einträge
// (Lemmatisierung). Rein: Sprache (lang) mit Grundwortschatz und eigenen Einträgen als Parameter.
import { generateForms, suggestAdjective, suggestWeakVerb, umlaut } from './morphology.mjs';

// Offene Wortarten: diese Einträge legt der Nutzer an
export const OPEN_POS = ['noun', 'verb', 'adjective', 'adverb', 'interjection'];

const CLITIC = /^(.+)['’]s$/; // geht's = geht + es

// Lesarten eines Wortes; Kurzform mit „'s“ über das Grundwort
export function lookupWord(lang, text) {
  const direct = lang.lookup(text);
  if (direct.length) return direct;
  const m = CLITIC.exec(text);
  return m ? lang.lookup(m[1]) : [];
}

// Kennung eines eigenen Eintrags: „lemma|wortart“, bei weiteren Bedeutungen „|2“, „|3“ …
export function entryId(entry, existingIds = []) {
  const base = `${entry.lemma}|${entry.pos}`;
  if (!existingIds.includes(base)) return base;
  let n = 2;
  while (existingIds.includes(`${base}|${n}`)) n++;
  return `${base}|${n}`;
}

// Erzeugt der Eintrag die Form? Liefert die passenden Merkmale (leer = nein)
export function matchingForms(entry, word) {
  return generateForms(entry).filter((f) => f.form === word || f.form === lowerFirst(word, f.form));
}
// Satzanfang: „Gestern“ passt zu „gestern“, „Hund“ bleibt groß
const lowerFirst = (word, form) =>
  form[0] === form[0].toLowerCase() ? word[0].toLowerCase() + word.slice(1) : word;

const REV = { ä: 'a', ö: 'o', ü: 'u', Ä: 'A', Ö: 'O', Ü: 'U' };
const rev = (s) => s.replace(/[äöüÄÖÜ]/g, (c) => REV[c]);
const cap = (s) => s[0].toUpperCase() + s.slice(1);
const unique = (list) => [...new Set(list)];

// Mögliche Grundformen durch Abtrennen von Endungen (und Umlaut zurückführen)
function stems(word, endings) {
  const out = [];
  for (const e of endings)
    if (word.length > e.length + 1 && word.endsWith(e)) {
      const s = word.slice(0, word.length - e.length);
      out.push(rev(s), s); // Umlaut zurückgeführt zuerst: Äpfel → Apfel, älter → alt
    }
  return unique(out);
}

// Vorschläge für ein unbekanntes Wort, wahrscheinlichster zuerst:
// { kind: 'extra', entry } – Zusatzform zu einem vorhandenen Eintrag (Lemmatisierung)
// { kind: 'new', entry }   – neuer Eintrag mit vorausgefüllten Angaben
export function suggestEntries(lang, text, { sentenceStart = false } = {}) {
  const word = CLITIC.exec(text)?.[1] ?? text;
  const lower = word.toLocaleLowerCase('de');
  const capital = word[0] !== lower[0];
  const out = [];

  // Vorhandene eigene Einträge, deren Grundform zum Wortstamm passt
  const candidates = stems(lower, [
    's',
    'es',
    'n',
    'en',
    'e',
    'er',
    'ern',
    'st',
    'est',
    't',
    'et',
    'te',
    'ten',
    'em',
  ]);
  for (const entry of lang.entries ?? [])
    if (
      candidates.some((c) => c === entry.lemma.toLocaleLowerCase('de')) ||
      entry.lemma.toLocaleLowerCase('de') === lower
    )
      out.push({ kind: 'extra', entry });

  const nouns = () => {
    // Genitiv auf -s: Grundform ohne -s zuerst (Brunnens → Brunnen); sonst Wort als Grundform
    // oder als Plural (Äpfel → Apfel, Hunde → Hund)
    const stripped = stems(word, ['es', 's', 'en', 'n', 'e', 'er', 'ern']);
    const lemmas = unique(
      /s$/.test(word) ? [...stripped, word] : [word, rev(word), ...stripped],
    ).map(cap);
    return lemmas.map((lemma) => {
      const genitive = word === lemma + 's' || word === lemma + 'es' ? word : lemma + 's';
      const plural = lemma === word || genitive === word ? lemma + 'e' : word;
      return { kind: 'new', entry: { pos: 'noun', lemma, gender: null, genitive, plural } };
    });
  };
  const verbs = () => {
    const out = [];
    const add = (base, present3) => {
      // Vokalwechsel zurückführen: schläf → schlaf, gib → geb, lies → les
      const variants = unique([
        rev(base),
        base,
        base.replace(/ie/, 'e'),
        base.replace(/i(?!e)/, 'e'),
      ]);
      for (const v of variants) {
        if (v.length < 2) continue;
        const lemma = /e[lr]$/.test(v) ? v + 'n' : v + 'en';
        const entry = { pos: 'verb', lemma, ...suggestWeakVerb(lemma), auxiliary: 'haben' };
        if (present3) entry.present3 = present3;
        out.push({ kind: 'new', entry });
      }
    };
    if (/^ge.+(t|en)$/.test(lower)) add(lower.replace(/^ge/, '').replace(/e?t$|en$/, ''));
    if (/(en|ln|rn)$/.test(lower)) add(lower.replace(/e?n$/, ''));
    for (const [ending, p3] of [
      ['test'],
      ['tet'],
      ['ten'],
      ['te'],
      ['est', (b) => b + 'et'],
      ['st', (b) => b + 't'],
      ['et', () => lower],
      ['t', () => lower],
      ['e'],
    ])
      if (lower.length > ending.length + 1 && lower.endsWith(ending)) {
        const base = lower.slice(0, -ending.length);
        add(base, p3?.(base));
      }
    return out;
  };
  const adjectives = () => {
    const out = [];
    for (const ending of ['esten', 'este', 'sten', 'ste', 'er', 'em', 'en', 'es', 'e', '']) {
      if (!lower.endsWith(ending) || lower.length < ending.length + 2) continue;
      const b = lower.slice(0, lower.length - ending.length);
      // Steigerung mit Umlaut: älter → alt (Komparativ älter, Superlativ ältest)
      const base = b.replace(/(est|st|er)$/, (m) => (ending === '' && m === 'er' ? m : ''));
      for (const lemma of unique([rev(base), base, rev(b), b])) {
        const entry = { pos: 'adjective', lemma, ...suggestAdjective(lemma) };
        if (rev(base) === lemma && base !== lemma) {
          entry.comparative = base + 'er';
          entry.superlative = base + (/(d|t|s|ß|x|z|sch)$/.test(base) ? 'est' : 'st');
        }
        out.push({ kind: 'new', entry });
      }
    }
    return out;
  };
  const adverb = { kind: 'new', entry: { pos: 'adverb', lemma: lower, type: 'manner' } };

  if (capital && !sentenceStart) out.push(...nouns());
  else if (/(t|st|en|ln|rn|te)$/.test(lower)) out.push(...verbs(), ...adjectives(), adverb);
  else out.push(...adjectives(), ...verbs(), adverb);
  if (capital && sentenceStart) out.push(...nouns());

  // Vorschläge behalten, die das Wort tatsächlich erzeugen; doppelte Grundformen nur einmal;
  // unplausible Stämme (auf Vokal: „lien“, „arbeien“) nach hinten
  const seen = new Set();
  const fitting = out.filter((s) => {
    if (s.kind === 'extra') return true;
    const key = `${s.entry.pos}|${s.entry.lemma}`;
    if (seen.has(key) || !matchingForms(s.entry, word).length) return false;
    seen.add(key);
    return true;
  });
  const plausible = (s) =>
    s.kind === 'extra' || s.entry.pos !== 'verb' || /[^aeiouäöü]e?[nlr]?n$/.test(s.entry.lemma)
      ? 0
      : 1;
  fitting.sort((a, b) => plausible(a) - plausible(b));
  return fitting.slice(0, 8);
}

// Lesbare Kurzform eines Nomen-Eintrags: „der Brunnen, -s, -“
export function nounShorthand({ lemma, gender, genitive, plural }) {
  const art = { m: 'der', f: 'die', n: 'das' }[gender] ?? '?';
  const diff = (form) => {
    if (!form) return '–';
    if (form === lemma) return '-';
    if (form.startsWith(lemma)) return '-' + form.slice(lemma.length);
    if (form.startsWith(umlaut(lemma))) return '¨-' + form.slice(lemma.length);
    return form;
  };
  return `${art} ${lemma}, ${diff(genitive)}, ${diff(plural)}`;
}

// Eingaben des Dialogs aufräumen: leere Felder weg, Superlativ „am ältesten“ → „ältest“
export function normalizeEntry(draft) {
  const e = {};
  for (const [k, v] of Object.entries(draft)) {
    if (v === '' || v === null || v === undefined || v === false) continue;
    e[k] = typeof v === 'string' ? v.trim() : v;
  }
  if (e.pos === 'adjective' && e.superlative)
    e.superlative = e.superlative.replace(/^am\s+/, '').replace(/en$/, '');
  if (e.pos === 'verb' && e.valency) e.valency = e.valency.map((p) => [...new Set(p)].sort());
  if (e.variants && typeof e.variants === 'string')
    e.variants = e.variants
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);
  return e;
}

// Fehlende Pflichtangaben (leer = vollständig)
export function validateEntry(e) {
  const missing = [];
  const need = (field, label) => !e[field] && missing.push(label);
  need('lemma', 'Grundform');
  need('pos', 'Wortart');
  if (e.pos === 'noun') {
    need('gender', 'Genus');
    if (e.number !== 'pl_only') need('genitive', 'Genitiv Singular');
    if (e.number !== 'sg_only') need('plural', 'Nominativ Plural');
  }
  if (e.pos === 'verb') {
    need('present3', '3. Person Singular Präsens');
    need('preterite', 'Präteritum');
    need('participle', 'Partizip II');
    need('auxiliary', 'Hilfsverb');
  }
  return missing;
}
