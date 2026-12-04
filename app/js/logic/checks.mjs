// Stufe 1: Status eines Satzes – ok, Fehler (mit Grund) oder nicht verarbeitbar (komplex).
// Grenzen: ohne Verbkenntnis (Stufe 2) erkennt die Prüfung Nebensätze nur an Komma und
// Einleitewort; Satzreihen ohne Komma („Ich esse und er trinkt.“) bleiben unerkannt.
import { lookupWord } from './lexicon.mjs';
import { reason } from './reason.mjs';
import { endMarkOf, isContent } from './sentences.mjs';

export const STATUS = {
  ok: { label: 'in Ordnung', help: 'status#in-ordnung' },
  error: { label: 'Fehler', help: 'status#fehler' },
  unknown: { label: 'unbekannte Wörter', help: 'status#unbekannte-wörter' },
  unsupported: { label: 'aktuell nicht verarbeitbar', help: 'status#nicht-verarbeitbar' },
  uncertain: { label: 'unsicher', help: 'status#unsicher' },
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
  const err = (text, help) => errors.push(reason(text, help));
  const cx = (text, help) => complex.push(reason(text, help));

  // Fehler: Form
  if (!content.length) err('Satz besteht nur aus Satzzeichen.', 'satzgrenzen#satzschlusszeichen');
  else {
    if (!endMark)
      err(
        'Satzschlusszeichen fehlt (Punkt, Fragezeichen oder Ausrufezeichen).',
        'satzgrenzen#satzschlusszeichen',
      );
    const first = content[0];
    if (first.type === 'word' && first.text[0] !== first.text[0].toUpperCase())
      err(
        `Satz beginnt mit Kleinbuchstaben („${first.text}“).`,
        'satzgrenzen#großschreibung-am-satzanfang',
      );
  }

  // Nicht verarbeitbar: Zeichen für komplexe Sätze
  for (const w of words) {
    if (QUOTES.test(w.text))
      cx('Anführungszeichen: wörtliche Rede oder Zitat.', 'status#wörtliche-rede');
    else if (w.text === ':')
      cx('Doppelpunkt: Satz mit Ankündigung oder wörtlicher Rede.', 'status#wörtliche-rede');
    else if (w.text === ';') cx('Semikolon: mehrere Hauptsätze.', 'status#satzreihe');
    else if (BRACKETS.test(w.text)) cx('Klammer: Einschub.', 'status#einschub');
    else if (DASHES.test(w.text)) cx('Gedankenstrich: Einschub.', 'status#einschub');
  }
  if (endMark && /^(?:\.{2,}|…)$/.test(endMark))
    cx('Auslassungspunkte: Satz bricht ab.', 'satzgrenzen#auslassungspunkte');
  if (
    content.length &&
    lang.is('subjunction', content[0].text) &&
    words.some((w) => w.text === ',')
  )
    cx(`Satz beginnt mit Nebensatz (Subjunktion „${content[0].text}“).`, 'status#nebensatz');

  // Kann im Abschnitt ab Index from (bis zum nächsten Komma) ein finites Verb stehen?
  // Unbekannte Wörter zählen vorsichtshalber als mögliches Verb.
  const finiteAhead = (from) => {
    for (const w of words.slice(from)) {
      if (w.text === ',') break;
      if (w.type !== 'word') continue;
      const readings = lookupWord(lang, w.text);
      if (
        !readings.length ||
        readings.some((r) => r.pos === 'verb' && r.features.kind === 'finite')
      )
        return true;
    }
    return false;
  };
  let plainComma = false;
  let apposition = false;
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
      cx(`Infinitivgruppe nach Komma („${n} … zu“).`, 'status#infinitivgruppe');
    else if (lang.is('subjunction', n))
      cx(`Nebensatz nach Komma (Subjunktion „${n}“).`, 'status#nebensatz');
    else if (lang.is('relative_pronoun', n) && !finiteAhead(i + 2)) apposition = true;
    else if (lang.is('relative_pronoun', n))
      cx(`Relativsatz nach Komma („${n}“).`, 'status#relativsatz');
    else if (lang.is('preposition', n) && after && lang.is('relative_pronoun', after.text))
      cx(`Relativsatz nach Komma („${n} ${after.text}“).`, 'status#relativsatz');
    else if (lang.is('interrogative', n))
      cx(`Indirekte Frage nach Komma („${n}“).`, 'status#indirekte-frage');
    else if (lang.is('conjunction', n) && finiteAhead(i + 2))
      cx(`Satzreihe: Komma vor „${n}“.`, 'status#satzreihe');
    else plainComma = true;
  });
  // „Peter, der Bäcker, kommt.“: nach dem Komma kein Verb → Beifügung, kein Relativsatz
  if (apposition && !complex.length)
    notes.push(
      reason(
        'Komma mit „der/die/das“, aber ohne Verb danach: vermutlich eine Apposition, kein Relativsatz.',
        'status#relativsatz',
      ),
    );
  else if (plainComma && !complex.length)
    notes.push(
      reason(
        'Komma ohne Nebensatz-Einleitung (Anrede, Aufzählung oder Einschub) – noch nicht ausgewertet.',
        'status#komma-ohne-nebensatz',
      ),
    );

  // Widerspruch zwischen Satzbau und Satzzeichen (nur bei einfachen Sätzen sinnvoll)
  if (
    !complex.length &&
    endMark === '.' &&
    content.length > 1 &&
    lang.is('interrogative', content[0].text)
  )
    err(
      `Fragewort „${content[0].text}“ am Anfang, aber Punkt am Ende – Fragezeichen erwartet.`,
      'satzarten#ergänzungsfrage',
    );

  // Unbekannte Wörter: Analyse hält an, bis sie im Wörterbuch stehen
  const unknown = words
    .filter((w) => w.known === false)
    .map((w) =>
      reason(
        `Unbekanntes Wort „${w.text}“ – zum Eintragen antippen.`,
        'woerterbuch#unbekannte-wörter',
      ),
    );

  const seen = new Set();
  const reasons = [...errors, ...unknown, ...complex].filter(
    (r) => !seen.has(r.text) && seen.add(r.text),
  );
  const value = errors.length
    ? 'error'
    : unknown.length
      ? 'unknown'
      : complex.length
        ? 'unsupported'
        : 'ok';
  return { status: { value, ...STATUS[value], reasons }, notes };
}
