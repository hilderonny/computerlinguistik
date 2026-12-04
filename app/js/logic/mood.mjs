// Stufe 1: Satzart aus Satzschlusszeichen und Fragewörtern. Vorläufig – ab Stufe 2 entscheidet
// zusätzlich die Verbstellung (z. B. Aufforderung vs. Ausruf, Aussage mit Fragezeichen).
import { reason } from './reason.mjs';
import { endMarkOf, isContent } from './sentences.mjs';

export const MOODS = {
  declarative: { label: 'Aussagesatz', help: 'satzarten#aussagesatz' },
  wh_question: { label: 'Ergänzungsfrage (W-Frage)', help: 'satzarten#ergänzungsfrage' },
  yn_question: { label: 'Entscheidungsfrage', help: 'satzarten#entscheidungsfrage' },
  exclamative: { label: 'Ausrufesatz', help: 'satzarten#ausrufesatz' },
  imperative: { label: 'Aufforderungssatz', help: 'satzarten#aufforderungssatz' },
  imperative_or_exclamative: {
    label: 'Aufforderung oder Ausruf',
    help: 'satzarten#aufforderung-oder-ausruf',
  },
  short_utterance: { label: 'Kurzäußerung', help: 'satzarten#kurzäußerung' },
};

const PROVISIONAL = reason(
  'Vorläufig: Verbstellung wird erst ab Stufe 2 geprüft.',
  'satzbau#verbstellung',
);

const result = (value, reasons) => ({ value, ...MOODS[value], reasons });

// Beginnt der Satz mit einer der Wortfolgen (z. B. „was für“)?
const startsWith = (content, seq) =>
  seq.every((s, i) => content[i]?.text.toLocaleLowerCase('de') === s);

export function determineMood(words, lang) {
  const content = words.filter(isContent);
  const mark = endMarkOf(words);
  if (!content.length || !mark || !/^[.?!]+$/.test(mark)) return null;
  const markReason = reason(
    mark.includes('?')
      ? `Fragezeichen am Ende${mark.length > 1 ? ' (mit Nachdruck)' : ''}.`
      : mark.includes('!')
        ? 'Ausrufezeichen am Ende.'
        : 'Punkt am Ende.',
    'satzarten#satzschlusszeichen-und-satzart',
  );

  if (content.length === 1)
    return result('short_utterance', [
      reason('Nur ein Wort, kein vollständiger Satz.', 'satzarten#kurzäußerung'),
      markReason,
    ]);

  if (mark.includes('?')) {
    const [a, b] = content;
    if (lang.is('interrogative', a.text))
      return result('wh_question', [
        markReason,
        reason(`Fragewort „${a.text}“ am Anfang.`, 'satzarten#ergänzungsfrage'),
      ]);
    if (lang.is('preposition', a.text) && lang.is('interrogative', b.text))
      return result('wh_question', [
        markReason,
        reason(`Fragewort „${b.text}“ nach Präposition „${a.text}“.`, 'satzarten#ergänzungsfrage'),
      ]);
    return result('yn_question', [
      markReason,
      reason('Kein Fragewort am Anfang.', 'satzarten#entscheidungsfrage'),
      PROVISIONAL,
    ]);
  }
  if (mark.includes('!')) {
    const starter = lang.exclamativeStarters.find((seq) => startsWith(content, seq));
    if (starter) {
      const start = content.slice(0, starter.length).map((w) => w.text);
      return result('exclamative', [
        markReason,
        reason(`Beginnt mit „${start.join(' ')}“.`, 'satzarten#ausrufesatz'),
      ]);
    }
    return result('imperative_or_exclamative', [
      markReason,
      reason(
        'Ohne Verbformen nicht unterscheidbar – ab Stufe 2 bestimmbar.',
        'satzarten#aufforderung-oder-ausruf',
      ),
    ]);
  }
  return result('declarative', [markReason, PROVISIONAL]);
}
