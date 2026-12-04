// Satzart. Stufe 1: aus Satzschlusszeichen und Fragewörtern (vorläufig, solange Wortarten fehlen).
// Stufe 2e: mit Wortarten über die Stellung des finiten Verbs (V1, V2, Verbletzt) und den Imperativ;
// dazu Widersprüche zwischen Satzzeichen und Satzbau (problems).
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
  echo_question: { label: 'Vergewisserungsfrage', help: 'satzarten#vergewisserungsfrage' },
};

const PROVISIONAL = reason(
  'Vorläufig: Die Verbstellung wird geprüft, sobald alle Wörter bekannt sind.',
  'satzbau#verbstellung',
);

const result = (value, reasons) => ({ value, ...MOODS[value], reasons });

// Beginnt der Satz mit einer der Wortfolgen (z. B. „was für“)?
const startsWith = (content, seq) =>
  seq.every((s, i) => content[i]?.text.toLocaleLowerCase('de') === s);

// Mit Wortarten (words[i].tag) die Satzart über die Verbstellung bestimmen, sonst Stufe 1
export function determineMood(words, lang) {
  if (words.some((w) => w.tag)) return moodFromVerbs(words, lang);
  return { mood: moodFromMarks(words, lang), problems: [] };
}

function moodFromMarks(words, lang) {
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
        'Ohne bekannte Verbformen nicht unterscheidbar – erst alle Wörter eintragen.',
        'satzarten#aufforderung-oder-ausruf',
      ),
    ]);
  }
  return result('declarative', [markReason, PROVISIONAL]);
}

// ---------------------------------------------------------------- Stufe 2e: Verbstellung

const isFiniteTag = (t) => t?.pos === 'verb' && t.features.kind === 'finite';

// Stellung des (ersten) finiten Verbs: V1, V2, VL (letzte Stelle) oder other
export function verbPosition(words) {
  const content = words.filter(isContent);
  const k = content.findIndex((w) => isFiniteTag(w.tag));
  if (k < 0) return { position: null, verb: null, index: -1 };
  const verb = content[k];
  // Anrede vor Komma zählt nicht mit: „Peter, komm her!“
  const i = words.indexOf(verb);
  const afterVocative =
    words[i - 1]?.text === ',' && words.slice(0, i - 1).filter(isContent).length === 1;
  const lastIndex = content.findLastIndex((w) => w.tag?.pos !== 'verb_prefix');
  const position =
    k === 0 || afterVocative
      ? 'V1'
      : verb.tag.reasons.some((r) => r.rule === 'verb_second')
        ? 'V2'
        : k === lastIndex
          ? 'VL'
          : 'other';
  return { position, verb, index: k };
}

const VERB_HELP = 'satzbau#verbstellung';

function moodFromVerbs(words, lang) {
  const content = words.filter(isContent);
  const mark = endMarkOf(words);
  if (!content.length || !mark || !/^[.?!]+$/.test(mark)) return { mood: null, problems: [] };
  const problems = [];
  const markReason = reason(
    mark.includes('?')
      ? `Fragezeichen am Ende${mark.length > 1 ? ' (mit Nachdruck)' : ''}.`
      : mark.includes('!')
        ? 'Ausrufezeichen am Ende.'
        : 'Punkt am Ende.',
    'satzarten#satzschlusszeichen-und-satzart',
  );
  const { position, verb } = verbPosition(words);
  const v = verb ? `„${verb.text}“` : '';
  const posReason = {
    V1: reason(`Finites Verb ${v} am Satzanfang (Verberststellung).`, VERB_HELP),
    V2: reason(`Finites Verb ${v} an zweiter Stelle (Verbzweitstellung).`, VERB_HELP),
    VL: reason(`Finites Verb ${v} am Satzende (Verbletztstellung).`, VERB_HELP),
    other: reason(
      `Finites Verb ${v} weder vorn noch an zweiter Stelle – Satzbau noch nicht ausgewertet.`,
      VERB_HELP,
    ),
  }[position];
  const [a, b] = content;
  const wh =
    a.tag?.pos === 'interrogative' ||
    (a.tag?.pos === 'preposition' && b?.tag?.pos === 'interrogative');
  const whWord = a.tag?.pos === 'interrogative' ? a : b;
  const whReason = () =>
    reason(`Fragewort „${whWord.text}“ am Anfang.`, 'satzarten#ergänzungsfrage');
  const starter = lang.exclamativeStarters.find((seq) => startsWith(content, seq));
  const imperative = verb?.tag.features.mood === 'imperative' && position === 'V1';
  const subjunctionFirst = a.tag?.pos === 'subjunction';

  // Nebensatz ohne Hauptsatz: „Weil er müde ist.“
  if (subjunctionFirst && position === 'VL')
    problems.push({
      severity: 'unsupported',
      reason: reason(
        `Nebensatz ohne Hauptsatz (Subjunktion „${a.text}“, Verb am Ende).`,
        'status#nebensatz',
      ),
    });

  // Satzreihe ohne Komma: zweites finites Verb mit eigenem Subjekt nach „und/oder …“
  const finite = content.filter((w) => isFiniteTag(w.tag));
  if (finite.length > 1) {
    const from = content.indexOf(finite[0]);
    const to = content.indexOf(finite[1]);
    const between = content.slice(from + 1, to);
    const c = between.findIndex((w) => w.tag.pos === 'conjunction');
    const subject = between
      .slice(c + 1)
      .some(
        (w) =>
          (w.tag.pos === 'personal_pronoun' && w.tag.features.case === 'nom') ||
          w.tag.pos === 'noun',
      );
    const comma = words
      .slice(words.indexOf(finite[0]), words.indexOf(finite[1]))
      .some((w) => w.text === ',');
    if (c >= 0 && subject && !comma)
      problems.push({
        severity: 'unsupported',
        reason: reason(
          `Satzreihe ohne Komma: zwei Hauptsätze mit „${between[c].text}“ verbunden.`,
          'status#satzreihe',
        ),
      });
  }

  if (!verb) {
    if (starter)
      return {
        mood: result('exclamative', [
          markReason,
          reason(
            `Beginnt mit „${content
              .slice(0, starter.length)
              .map((w) => w.text)
              .join(' ')}“.`,
            'satzarten#ausrufesatz',
          ),
        ]),
        problems,
      };
    return {
      mood: result('short_utterance', [
        reason('Kein finites Verb – kein vollständiger Satz.', 'satzarten#kurzäußerung'),
        markReason,
      ]),
      problems,
    };
  }

  if (mark.includes('?')) {
    if (wh) return { mood: result('wh_question', [markReason, whReason(), posReason]), problems };
    if (position === 'V1')
      return { mood: result('yn_question', [markReason, posReason]), problems };
    return {
      mood: result('echo_question', [
        markReason,
        posReason,
        reason('Satzbau einer Aussage mit Fragezeichen.', 'satzarten#vergewisserungsfrage'),
      ]),
      problems,
    };
  }
  if (mark.includes('!')) {
    if (starter)
      return {
        mood: result('exclamative', [
          markReason,
          reason(
            `Beginnt mit „${content
              .slice(0, starter.length)
              .map((w) => w.text)
              .join(' ')}“.`,
            'satzarten#ausrufesatz',
          ),
          posReason,
        ]),
        problems,
      };
    if (imperative)
      return {
        mood: result('imperative', [
          markReason,
          reason(`Verb ${v} im Imperativ vorn.`, 'konjugation#imperativ'),
        ]),
        problems,
      };
    return {
      mood: result('exclamative', [
        markReason,
        posReason,
        reason('Kein Imperativ – Ausruf statt Aufforderung.', 'satzarten#ausrufesatz'),
      ]),
      problems,
    };
  }
  // Punkt
  if (imperative)
    return {
      mood: result('imperative', [
        markReason,
        reason(`Verb ${v} im Imperativ vorn.`, 'konjugation#imperativ'),
      ]),
      problems,
    };
  if (position === 'V1' && !wh) {
    problems.push({
      severity: 'error',
      reason: reason(
        `Verb ${v} vorn wie in einer Entscheidungsfrage, aber Punkt am Ende – Fragezeichen erwartet.`,
        'satzarten#entscheidungsfrage',
      ),
    });
    return { mood: result('yn_question', [markReason, posReason]), problems };
  }
  return { mood: result('declarative', [markReason, posReason]), problems };
}
