// Stufe 1: Status eines Satzes – ok, Fehler (mit Grund) oder nicht verarbeitbar (komplex).
// Grenzen: ohne Verbkenntnis (Stufe 2) erkennt die Prüfung Nebensätze nur an Komma und
// Einleitewort; Satzreihen ohne Komma („Ich esse und er trinkt.“) bleiben unerkannt.
import { endMarkOf, isContent } from './sentences.mjs';

export const STATUS_LABELS = {
  ok: 'in Ordnung',
  error: 'Fehler',
  unsupported: 'aktuell nicht verarbeitbar',
};

const QUOTES = /^[„“”"«»‚‘’']$/;
const BRACKETS = /^[()[\]{}]$/;
const DASHES = /^[-–—]$/;

export function checkSentence(words, lang) {
  const errors = [];
  const complex = [];
  const notes = [];
  const content = words.filter(isContent);
  const endMark = endMarkOf(words);

  // Fehler: Form
  if (!content.length) errors.push('Satz besteht nur aus Satzzeichen.');
  else {
    if (!endMark)
      errors.push('Satzschlusszeichen fehlt (Punkt, Fragezeichen oder Ausrufezeichen).');
    const first = content[0];
    if (first.type === 'word' && first.text[0] !== first.text[0].toUpperCase())
      errors.push(`Satz beginnt mit Kleinbuchstaben („${first.text}“).`);
  }

  // Nicht verarbeitbar: Zeichen für komplexe Sätze
  for (const w of words) {
    if (QUOTES.test(w.text)) complex.push('Anführungszeichen: wörtliche Rede oder Zitat.');
    else if (w.text === ':')
      complex.push('Doppelpunkt: Satz mit Ankündigung oder wörtlicher Rede.');
    else if (w.text === ';') complex.push('Semikolon: mehrere Hauptsätze.');
    else if (BRACKETS.test(w.text)) complex.push('Klammer: Einschub.');
    else if (DASHES.test(w.text)) complex.push('Gedankenstrich: Einschub.');
  }
  if (endMark && /^(?:\.{2,}|…)$/.test(endMark)) complex.push('Auslassungspunkte: Satz bricht ab.');
  if (
    content.length &&
    lang.is('subjunction', content[0].text) &&
    words.some((w) => w.text === ',')
  )
    complex.push(`Satz beginnt mit Nebensatz (Subjunktion „${content[0].text}“).`);

  let plainComma = false;
  words.forEach((w, i) => {
    if (w.text !== ',') return;
    const next = words[i + 1];
    const after = words[i + 2];
    if (!next) return;
    const n = next.text;
    if (
      lang.infinitiveIntroducers.has(n.toLocaleLowerCase('de')) &&
      words.slice(i + 2).some((x) => x.text === 'zu')
    )
      complex.push(`Infinitivgruppe nach Komma („${n} … zu“).`);
    else if (lang.is('subjunction', n)) complex.push(`Nebensatz nach Komma (Subjunktion „${n}“).`);
    else if (lang.is('relative_pronoun', n)) complex.push(`Relativsatz nach Komma („${n}“).`);
    else if (lang.is('preposition', n) && after && lang.is('relative_pronoun', after.text))
      complex.push(`Relativsatz nach Komma („${n} ${after.text}“).`);
    else if (lang.is('interrogative', n)) complex.push(`Indirekte Frage nach Komma („${n}“).`);
    else if (lang.is('conjunction', n)) complex.push(`Satzreihe: Komma vor „${n}“.`);
    else plainComma = true;
  });
  if (plainComma && !complex.length)
    notes.push(
      'Komma ohne Nebensatz-Einleitung (Anrede, Aufzählung oder Einschub) – noch nicht ausgewertet.',
    );

  // Widerspruch zwischen Satzbau und Satzzeichen (nur bei einfachen Sätzen sinnvoll)
  if (
    !complex.length &&
    endMark === '.' &&
    content.length > 1 &&
    lang.is('interrogative', content[0].text)
  )
    errors.push(
      `Fragewort „${content[0].text}“ am Anfang, aber Punkt am Ende – Fragezeichen erwartet.`,
    );

  const unique = (list) => [...new Set(list)];
  const value = errors.length ? 'error' : complex.length ? 'unsupported' : 'ok';
  return {
    status: { value, label: STATUS_LABELS[value], reasons: unique([...errors, ...complex]) },
    notes,
  };
}
