// Stufe 2e: Stellung des finiten Verbs (V1, V2, Verbletzt) nach der Wortartbestimmung.
// Daraus folgen Satzart (mood.mjs), Widersprüche zwischen Satzzeichen und Satzbau (Fehler)
// und Grenzen (Verbletztstellung, Satzreihe ohne Komma → nicht verarbeitbar).
import { reason } from './reason.mjs';
import { endMarkOf } from './sentences.mjs';

// Teilsatzbeginn je Inhaltswort: Index des ersten Inhaltsworts nach dem letzten Komma davor.
// idx: Positionen der Inhaltswörter in words. Was vor dem Komma steht (Anrede „Peter, …“,
// Antwortpartikel „Doch, …“), zählt nicht für die Verbstellung.
export function clauseStarts(idx, words) {
  let s = 0;
  return idx.map((i, k) => {
    if (k > 0 && words[i - 1]?.text === ',') s = k;
    return s;
  });
}

const isFiniteTag = (t) => t.pos === 'verb' && t.features.kind === 'finite';
const startsWith = (content, seq) =>
  seq.every((s, i) => content[i]?.text.toLocaleLowerCase('de') === s);

// words: Wörter mit tag (aus pos.mjs). Ergebnis null, wenn keine Wortarten bestimmt sind.
// position: none | V1 | V2 | VL | unclear
export function analyzeVerbs(words, lang) {
  const idx = [];
  words.forEach((w, i) => w.tag && idx.push(i));
  if (!idx.length) return null;
  const content = idx.map((i) => words[i]);
  const tags = content.map((w) => w.tag);
  const mark = endMarkOf(words) ?? '';
  const errors = [];
  const complex = [];
  const finite = tags.map((t, k) => (isFiniteTag(t) ? k : -1)).filter((k) => k >= 0);
  const exclamative =
    mark.includes('!') && lang.exclamativeStarters.some((seq) => startsWith(content, seq));

  if (!finite.length)
    return {
      position: 'none',
      verb: null,
      imperative: false,
      reasons: [reason('Kein finites Verb im Satz.', 'satzarten#kurzäußerung')],
      errors,
      complex,
    };

  const k = finite[0];
  const v = content[k].text;
  const start = clauseStarts(idx, words)[k];
  const imperative = tags[k].features.mood === 'imperative';
  const after = start > 0 ? ' (nach dem Komma)' : '';
  let position;
  let text;
  if (k === start) {
    position = 'V1';
    text = `Finites Verb „${v}“ an erster Stelle${after} (V1).`;
  } else if (tags[k].reasons.some((r) => r.rule === 'verb_second')) {
    position = 'V2';
    text = `Finites Verb „${v}“ nach dem ersten Satzglied${after} (V2).`;
  } else if (tags.slice(k + 1).every((t) => t.pos === 'verb' || t.pos === 'verb_prefix')) {
    position = 'VL';
    text = `Finites Verb „${v}“ am Ende (Verbletztstellung).`;
  } else {
    position = 'unclear';
    text = `Finites Verb „${v}“ weder an erster noch erkennbar an zweiter Stelle.`;
  }
  const reasons = [reason(text, 'satzbau#verbstellung')];

  // Verbletzt: Nebensatz ohne Hauptsatz – außer im Ausrufesatz („Wie schön das ist!“)
  if (position === 'VL' && !exclamative)
    complex.push(
      reason(
        `Verbletztstellung („${v}“ am Ende): Bau eines Nebensatzes ohne Hauptsatz.`,
        'status#verbletztstellung',
      ),
    );

  // Satzreihe ohne Komma: Konjunktion zwischen zwei finiten Verben, dahinter ein eigenes
  // Satzglied vor dem zweiten Verb („Ich komme und er bleibt.“). „Er kommt und geht.“ bleibt.
  for (let j = 1; j < finite.length; j++) {
    const a = finite[j - 1];
    const b = finite[j];
    const c = tags.findIndex(
      (t, m) => m > a && m < b && t.pos === 'conjunction' && t.type !== 'comparison',
    );
    if (c >= 0 && b - c > 1)
      complex.push(
        reason(
          `Satzreihe ohne Komma: „${content[c].text}“ verbindet zwei Hauptsätze („${content[a].text}“, „${content[b].text}“).`,
          'status#satzreihe',
        ),
      );
  }

  // Widerspruch zwischen Satzzeichen und Satzbau
  if (imperative && mark.includes('?'))
    errors.push(
      reason(
        `Verb „${v}“ im Imperativ, aber Fragezeichen am Ende – Punkt oder Ausrufezeichen erwartet.`,
        'satzarten#aufforderungssatz',
      ),
    );
  if (!imperative && position === 'V1' && mark === '.')
    errors.push(
      reason(
        `Finites Verb „${v}“ vorn wie in einer Entscheidungsfrage, aber Punkt am Ende – Fragezeichen erwartet.`,
        'satzarten#entscheidungsfrage',
      ),
    );

  return { position, verb: v, imperative, reasons, errors, complex };
}
