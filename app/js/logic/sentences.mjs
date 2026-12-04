// Stufe 1: Text in Sätze teilen (Segmentierung) und Sätze in Wörter zerlegen (Tokenisierung).
// „Wort“ meint hier jede Einheit: Wort, Zahl, Abkürzung oder Satzzeichen (type).

const LETTER = /\p{L}/u;
const WORD = /^\p{L}[\p{L}\p{M}\p{N}]*(?:[-'’]\p{L}[\p{L}\p{M}\p{N}]*)*/u;
const NUMBER = /^\d+(?:[.,]\d+)*/;
const END_MARK = /^(?:[?!][?!]*|\.{2,}|…|\.)/;
const CLOSING = new Set(['“', '"', '”', '«', '»', '‘', "'", ')', ']']);

const escape = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

// Abkürzung am Anfang von rest? Gespeichert zusammengeschrieben („z.B.“), erkannt auch mit
// Leerzeichen nach innerem Punkt („z. B.“)
function matchAbbreviation(rest, lang) {
  for (const a of lang.abbreviations) {
    const re = new RegExp('^' + escape(a).replace(/\\\.(?=.)/g, '\\.\\s?'));
    const m = re.exec(rest);
    if (m && !LETTER.test(rest[m[0].length] ?? '')) return m[0];
  }
  return null;
}

// Ordnungszahl („3.“), wenn danach ein Kleinbuchstabe oder ein Monat folgt
function isOrdinal(after, lang) {
  const next = /^\s+(\p{L}+)/u.exec(after);
  if (!next) return false;
  return next[1][0] === next[1][0].toLocaleLowerCase('de') || lang.months.has(next[1]);
}

// Eine Zeile in Wörter zerlegen
export function tokenize(line, lang) {
  const words = [];
  let i = 0;
  while (i < line.length) {
    const rest = line.slice(i);
    if (/^\s/.test(rest)) {
      i++;
      continue;
    }
    let m;
    const abbr = matchAbbreviation(rest, lang);
    if (abbr) {
      words.push({ text: abbr, type: 'abbreviation', at: i });
    } else if ((m = WORD.exec(rest))) {
      words.push({ text: m[0], type: 'word', at: i });
    } else if ((m = NUMBER.exec(rest))) {
      let text = m[0];
      if (rest[text.length] === '.' && isOrdinal(rest.slice(text.length + 1), lang)) text += '.';
      words.push({ text, type: 'number', at: i });
      m = [text];
    } else if ((m = END_MARK.exec(rest))) {
      words.push({ text: m[0], type: 'punctuation', end: true, at: i });
    } else {
      m = [rest[0]];
      words.push({ text: m[0], type: 'punctuation', at: i });
    }
    i += (abbr ?? m[0]).length;
  }
  return words;
}

const startsLower = (w) => w && LETTER.test(w.text[0]) && w.text[0] !== w.text[0].toUpperCase();

// Satzschlusszeichen beendet den Satz; Auslassungspunkte nur, wenn kein Kleinbuchstabe folgt.
// Schließende Anführungszeichen/Klammern direkt danach gehören noch zum Satz, ein Komma danach
// setzt ihn fort.
function splitWords(words) {
  const sentences = [];
  let current = [];
  for (let i = 0; i < words.length; i++) {
    const w = words[i];
    current.push(w);
    if (!w.end) continue;
    const ellipsis = w.text === '…' || /^\.{2,}$/.test(w.text);
    while (words[i + 1] && CLOSING.has(words[i + 1].text)) current.push(words[++i]);
    if (ellipsis && startsLower(words[i + 1])) continue;
    if (words[i + 1]?.text === ',') continue; // wörtliche Rede: „Komm!“, ruft er.
    sentences.push(current);
    current = [];
  }
  if (current.length) sentences.push(current);
  return sentences;
}

// Satzgrenzen: Satzschlusszeichen und jeder Zeilenumbruch (CR, LF, CRLF).
// Satztext = Originalausschnitt der Zeile; Wörter ohne Hilfsangaben (at, end).
export function segment(text, lang) {
  return text.split(/\r\n|\r|\n/).flatMap((line) =>
    splitWords(tokenize(line, lang)).map((words) => {
      const last = words.at(-1);
      return {
        text: line.slice(words[0].at, last.at + last.text.length),
        words: words.map(({ text, type }) => ({ text, type })),
      };
    }),
  );
}

// Hilfen für spätere Stufen
export const isEndMark = (w) => w.type === 'punctuation' && END_MARK.test(w.text);
export const isClosing = (w) => w.type === 'punctuation' && CLOSING.has(w.text);
export const isContent = (w) => w.type !== 'punctuation';

// Satzschlusszeichen (schließende Anführungszeichen/Klammern übersprungen)
export function endMarkOf(words) {
  for (let i = words.length - 1; i >= 0; i--) {
    if (isEndMark(words[i])) return words[i].text;
    if (!isClosing(words[i])) return null;
  }
  return null;
}
