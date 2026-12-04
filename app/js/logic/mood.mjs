// Stufe 1: Satzart aus Satzschlusszeichen und Fragewörtern. Vorläufig – ab Stufe 2 entscheidet
// zusätzlich die Verbstellung (z. B. Aufforderung vs. Ausruf, Aussage mit Fragezeichen).
import { endMarkOf, isContent } from './sentences.mjs';

export const MOOD_LABELS = {
  declarative: 'Aussagesatz',
  wh_question: 'Ergänzungsfrage (W-Frage)',
  yn_question: 'Entscheidungsfrage',
  exclamative: 'Ausrufesatz',
  imperative: 'Aufforderungssatz',
  imperative_or_exclamative: 'Aufforderung oder Ausruf',
  short_utterance: 'Kurzäußerung',
};

const PROVISIONAL = 'Vorläufig: Verbstellung wird erst ab Stufe 2 geprüft.';

const result = (value, reasons) => ({ value, label: MOOD_LABELS[value], reasons });

// Beginnt der Satz mit einer der Wortfolgen (z. B. „was für“)?
const startsWith = (content, seq) =>
  seq.every((s, i) => content[i]?.text.toLocaleLowerCase('de') === s);

export function determineMood(words, lang) {
  const content = words.filter(isContent);
  const mark = endMarkOf(words);
  if (!content.length || !mark || !/^[.?!]+$/.test(mark)) return null;
  const markReason = mark.includes('?')
    ? `Fragezeichen am Ende${mark.length > 1 ? ' (mit Nachdruck)' : ''}.`
    : mark.includes('!')
      ? 'Ausrufezeichen am Ende.'
      : 'Punkt am Ende.';

  if (content.length === 1)
    return result('short_utterance', ['Nur ein Wort, kein vollständiger Satz.', markReason]);

  if (mark.includes('?')) {
    const [a, b] = content;
    if (lang.is('interrogative', a.text))
      return result('wh_question', [markReason, `Fragewort „${a.text}“ am Anfang.`]);
    if (lang.is('preposition', a.text) && lang.is('interrogative', b.text))
      return result('wh_question', [
        markReason,
        `Fragewort „${b.text}“ nach Präposition „${a.text}“.`,
      ]);
    return result('yn_question', [markReason, 'Kein Fragewort am Anfang.', PROVISIONAL]);
  }
  if (mark.includes('!')) {
    const starter = lang.exclamativeStarters.find((seq) => startsWith(content, seq));
    if (starter)
      return result('exclamative', [
        markReason,
        `Beginnt mit „${content
          .slice(0, starter.length)
          .map((w) => w.text)
          .join(' ')}“.`,
      ]);
    return result('imperative_or_exclamative', [
      markReason,
      'Ohne Verbformen nicht unterscheidbar – ab Stufe 2 bestimmbar.',
    ]);
  }
  return result('declarative', [markReason, PROVISIONAL]);
}
