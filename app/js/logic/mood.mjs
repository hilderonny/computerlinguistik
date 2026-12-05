// Satzart aus Satzschlusszeichen, Fragewörtern und (ab Stufe 2e) der Verbstellung (verbs.mjs).
// Ohne Verbstellung (komplexer Satz, Wortarten unbestimmt) bleibt die Satzart vorläufig.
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
  confirmation_question: {
    label: 'Vergewisserungsfrage',
    help: 'satzarten#vergewisserungsfrage',
  },
  short_utterance: { label: 'Kurzäußerung', help: 'satzarten#kurzäußerung' },
};

const PROVISIONAL = reason(
  'Vorläufig: Verbstellung nicht ausgewertet (Satz zu komplex oder Wortarten nicht bestimmt).',
  'satzarten#vorläufige-satzart',
);

const result = (value, reasons) => ({ value, ...MOODS[value], reasons });

// Beginnt der Satz mit einer der Wortfolgen (z. B. „was für“)?
const startsWith = (content, seq) =>
  seq.every((s, i) => content[i]?.text.toLocaleLowerCase('de') === s);

// verbs: Ergebnis von analyzeVerbs; null → nur Satzzeichen und Fragewörter
export function determineMood(words, lang, verbs = null) {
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

  if (verbs && verbs.position !== 'unclear' && verbs.position !== 'VL')
    return moodFromVerbs(content, mark, markReason, lang, verbs);

  // „!“ → stets Ausruf oder Aufforderung, auch bei einem Wort („Hallo!“)
  if (content.length === 1 && !mark.includes('!'))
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
        'Ohne ausgewertete Verbstellung nicht unterscheidbar.',
        'satzarten#aufforderung-oder-ausruf',
      ),
    ]);
  }
  return result('declarative', [markReason, PROVISIONAL]);
}

// Fragewort am Anfang, auch nach Präposition („Mit wem …“)
function whStart(content, lang) {
  const [a, b] = content;
  if (lang.is('interrogative', a.text))
    return reason(`Fragewort „${a.text}“ am Anfang.`, 'satzarten#ergänzungsfrage');
  if (b && lang.is('preposition', a.text) && lang.is('interrogative', b.text))
    return reason(
      `Fragewort „${b.text}“ nach Präposition „${a.text}“.`,
      'satzarten#ergänzungsfrage',
    );
  return null;
}

// Stufe 2e: Satzart über die Verbstellung (V1, V2, kein finites Verb)
function moodFromVerbs(content, mark, markReason, lang, verbs) {
  const pos = verbs.reasons;
  if (mark.includes('!')) {
    const starter = lang.exclamativeStarters.find((seq) => startsWith(content, seq));
    if (starter) {
      const start = content.slice(0, starter.length).map((w) => w.text);
      return result('exclamative', [
        markReason,
        reason(`Beginnt mit „${start.join(' ')}“.`, 'satzarten#ausrufesatz'),
      ]);
    }
  }
  if (verbs.position === 'none' && mark.includes('!'))
    return result('exclamative', [
      ...pos,
      markReason,
      reason('Ohne finites Verb, mit Ausrufezeichen: Ausruf.', 'satzarten#ausrufesatz'),
    ]);
  if (verbs.position === 'none')
    return result('short_utterance', [
      ...pos,
      reason('Ohne finites Verb kein vollständiger Satz.', 'satzarten#kurzäußerung'),
      markReason,
    ]);
  if (verbs.imperative)
    return result('imperative', [
      ...pos,
      reason(`„${verbs.verb}“ ist ein Imperativ.`, 'satzarten#aufforderungssatz'),
      markReason,
    ]);
  const v1 = verbs.position === 'V1';
  if (mark.includes('?')) {
    const wh = whStart(content, lang);
    if (wh && !v1) return result('wh_question', [markReason, wh, ...pos]);
    if (v1)
      return result('yn_question', [
        markReason,
        ...pos,
        reason('Verb vorn, kein Fragewort.', 'satzarten#entscheidungsfrage'),
      ]);
    return result('confirmation_question', [
      markReason,
      ...pos,
      reason(
        'Bau eines Aussagesatzes, aber Fragezeichen: Bitte um Bestätigung.',
        'satzarten#vergewisserungsfrage',
      ),
    ]);
  }
  if (mark.includes('!'))
    return result('exclamative', [
      markReason,
      ...pos,
      reason(
        v1
          ? 'Verb vorn, aber kein Imperativ – Ausruf („Hast du ein Glück!“).'
          : 'Bau eines Aussagesatzes mit Ausrufezeichen – Ausruf.',
        'satzarten#ausrufesatz',
      ),
    ]);
  // Punkt: V1 ohne Imperativ ist ein Widerspruch (Fehler aus verbs.mjs), Satzart nach dem Bau
  if (v1)
    return result('yn_question', [
      markReason,
      ...pos,
      reason('Verb vorn, kein Fragewort.', 'satzarten#entscheidungsfrage'),
    ]);
  return result('declarative', [markReason, ...pos]);
}
