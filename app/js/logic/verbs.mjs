// Stufe 2e: Stellung des finiten Verbs (V1, V2, Verbletzt) nach der Wortartbestimmung.
// Daraus folgen Satzart (mood.mjs), Widersprüche zwischen Satzzeichen und Satzbau (Fehler)
// und Grenzen (Verbletztstellung, Satzreihe ohne Komma → nicht verarbeitbar).
// Stufe 3.0: Felder (Feldermodell) und mehrteiliges Prädikat (Tempus, Passiv, Modalverb).
import { lookupWord } from './lexicon.mjs';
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
      fields: null,
      predicate: null,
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

  // Felder und Prädikat nur im einfachen Satz mit Verb vorn oder an zweiter Stelle
  let fields = null;
  let predicate = null;
  if ((position === 'V1' || position === 'V2') && finite.length === 1) {
    fields = buildFields(idx, content, tags, k, start);
    if (fields.postfield.length)
      complex.push(
        reason(
          `Nachfeld besetzt („${fields.postfield.map((i) => words[i].text).join(' ')}“ nach der rechten Klammer) – noch nicht verarbeitbar.`,
          'satzbau#nachfeld',
        ),
      );
    predicate = buildPredicate(words, lang, fields, errors, complex);
  }

  return { position, verb: v, imperative, reasons, errors, complex, fields, predicate };
}

// ---------- Stufe 3.0: Feldermodell ----------

const isInfParticle = (t) => t.pos === 'particle' && t.type === 'infinitive';
// Verbteil der rechten Klammer: infinite Verbform oder abgetrennte Vorsilbe
const isVerbPart = (t) =>
  (t.pos === 'verb' && t.features.kind !== 'finite') || t.pos === 'verb_prefix';

// Felder als Wortpositionen (Indizes in words). k: finites Verb, start: Teilsatzbeginn.
// Rechte Klammer: erste zusammenhängende Folge von Verbteilen (mit „zu“) nach dem finiten Verb.
function buildFields(idx, content, tags, k, start) {
  let r0 = -1;
  for (let m = k + 1; m < tags.length; m++)
    if (isVerbPart(tags[m]) || (isInfParticle(tags[m]) && tags[m + 1] && isVerbPart(tags[m + 1]))) {
      r0 = m;
      break;
    }
  let r1 = r0;
  while (
    r0 >= 0 &&
    r1 + 1 < tags.length &&
    (isVerbPart(tags[r1 + 1]) || isInfParticle(tags[r1 + 1]))
  )
    r1++;
  const at = (a, b) => idx.slice(a, b);
  return {
    before: at(0, start), // Anrede, Antwortpartikel vor dem Komma
    prefield: at(start, k),
    left: [idx[k]],
    middle: r0 < 0 ? at(k + 1, tags.length) : at(k + 1, r0),
    right: r0 < 0 ? [] : at(r0, r1 + 1),
    postfield: r0 < 0 ? [] : at(r1 + 1, tags.length),
  };
}

// ---------- Stufe 3.0: mehrteiliges Prädikat ----------

// Hilfsverb im Perfekt (haben/sein) laut Wörterbuch; fehlt die Angabe: haben
function perfectAuxiliary(word, lang) {
  const r = lookupWord(lang, word.text).find((x) => x.pos === 'verb' && x.lemma === word.tag.lemma);
  return r?.entry?.auxiliary ?? 'haben';
}

// Ein Schritt der Verbkette: regierendes Verb g, abhängiges d (je { word, tag, zu }).
// Ergebnis: { step } oder { error } bzw. { complex } (Begründung)
function chainStep(g, d, lang) {
  const gl = g.tag.lemma;
  const dt = d.word.text;
  const gt = g.word.text;
  const kind = d.zu ? 'zu_infinitive' : d.tag.features.kind;
  if (kind === 'zu_infinitive')
    return {
      complex: reason(
        `Verb mit zu-Infinitiv („${gt} … ${d.zu ? 'zu ' : ''}${dt}“) – noch nicht verarbeitbar.`,
        'satzbau#prädikat',
      ),
    };
  if ((gl === 'haben' || gl === 'sein') && kind === 'participle2') {
    if (d.tag.lemma === 'werden' && dt.toLocaleLowerCase('de') === 'worden')
      return gl === 'sein'
        ? { step: 'perfect' }
        : { error: reason(`„worden“ steht nur mit „sein“ („ist … ${dt}“).`, 'konjugation#passiv') };
    const aux = perfectAuxiliary(d.word, lang);
    if (aux === gl) return { step: 'perfect' };
    if (gl === 'haben')
      return {
        error: reason(
          `„${d.tag.lemma}“ bildet das Perfekt mit „sein“ („ist ${dt}“), nicht mit „haben“.`,
          'konjugation#perfekt-und-plusquamperfekt',
        ),
      };
    return {
      complex: reason(
        `„${gt}“ mit Partizip II „${dt}“ (Perfekt sonst mit „haben“): Zustandspassiv oder Adjektiv – noch nicht verarbeitbar.`,
        'konjugation#passiv',
      ),
    };
  }
  if (gl === 'werden' && kind === 'infinitive') return { step: 'future' };
  if (gl === 'werden' && kind === 'participle2') return { step: 'passive' };
  if (g.tag.type === 'modal' && kind === 'infinitive') return { step: 'modal' };
  if (gl === 'haben' && kind === 'infinitive' && d.tag.type === 'modal')
    return {
      complex: reason(
        `Ersatzinfinitiv („${gt} … ${dt}“) – noch nicht verarbeitbar.`,
        'satzbau#prädikat',
      ),
    };
  if (kind === 'infinitive' && !['haben', 'sein'].includes(gl) && g.tag.type !== 'auxiliary')
    return {
      complex: reason(
        `Verbverbindung „${gt} … ${dt}“ – noch nicht verarbeitbar.`,
        'satzbau#prädikat',
      ),
    };
  const need =
    gl === 'haben' || gl === 'sein'
      ? '„haben“ und „sein“ verlangen hier das Partizip II'
      : gl === 'werden'
        ? '„werden“ verlangt den Infinitiv (Futur) oder das Partizip II (Passiv)'
        : g.tag.type === 'modal'
          ? 'ein Modalverb verlangt den Infinitiv'
          : `„${gl}“ ist kein Hilfs- oder Modalverb`;
  return { error: reason(`„${gt}“ passt nicht zu „${dt}“: ${need}.`, 'satzbau#prädikat') };
}

const TENSE_TEXT = {
  present: 'Präsens',
  preterite: 'Präteritum',
  perfect: 'Perfekt',
  pluperfect: 'Plusquamperfekt',
  future1: 'Futur I',
};

// Prädikat aus linker und rechter Klammer: Verbkette vom finiten Verb aus nach hinten
// (rechte Klammer von rechts nach links gelesen: „hat … gemacht werden müssen“).
function buildPredicate(words, lang, fields, errors, complex) {
  const fin = { word: words[fields.left[0]], tag: words[fields.left[0]].tag };
  const chain = [fin];
  const parts = [...fields.left, ...fields.right];
  for (let j = fields.right.length - 1; j >= 0; j--) {
    const w = words[fields.right[j]];
    if (w.tag.pos !== 'verb') continue; // Vorsilbe gehört zum finiten Verb, „zu“ zum Infinitiv
    const prev = fields.right[j - 1] !== undefined ? words[fields.right[j - 1]] : null;
    chain.push({ word: w, tag: w.tag, zu: prev ? isInfParticle(prev.tag) : false });
  }
  const steps = [];
  const reasons = [];
  for (let j = 1; j < chain.length; j++) {
    const res = chainStep(chain[j - 1], chain[j], lang);
    if (res.error) errors.push(res.error);
    if (res.complex) complex.push(res.complex);
    if (!res.step) return null;
    steps.push(res.step);
  }
  const f = fin.tag.features;
  const shown = parts.map((i) => words[i].text).join(' … ');
  const later = steps.slice(1);
  if (later.includes('perfect')) {
    complex.push(
      reason(
        steps[0] === 'future'
          ? `Futur II („${shown}“) – noch nicht verarbeitbar.`
          : `Infinitiv Perfekt („${shown}“) – noch nicht verarbeitbar.`,
        'satzbau#prädikat',
      ),
    );
    return null;
  }
  if (later.includes('future')) {
    errors.push(reason('Futur mit „werden“ nur als finites Verb.', 'konjugation#tempus'));
    return null;
  }
  const tenseOf = {
    perfect: f.tense === 'preterite' ? 'pluperfect' : 'perfect',
    future: 'future1',
  };
  const tense = f.mood === 'imperative' ? null : (tenseOf[steps[0]] ?? f.tense ?? 'present');
  const voice = steps.includes('passive') ? 'passive' : 'active';
  const modalAt = steps.indexOf('modal');
  const modal = modalAt >= 0 ? chain[modalAt].tag.lemma : null;
  const main = chain.at(-1).tag.lemma;
  const MOOD_TEXT = { subjunctive1: 'Konjunktiv I', subjunctive2: 'Konjunktiv II' };
  const form =
    f.mood === 'imperative'
      ? 'Imperativ'
      : steps[0] === 'future' && f.mood === 'subjunctive2'
        ? 'würde-Form (Konjunktiv II)'
        : TENSE_TEXT[tense] + (MOOD_TEXT[f.mood] ? ` ${MOOD_TEXT[f.mood]}` : '');
  const details = [
    form,
    voice === 'passive' ? 'Passiv' : null,
    modal ? `Modalverb „${modal}“` : null,
  ].filter(Boolean);
  reasons.push(
    reason(
      chain.length === 1
        ? `Prädikat „${shown}“: ein Verb, ${details.join(', ')}.`
        : `Prädikat „${shown}“: ${details.join(', ')}; Vollverb „${main}“.`,
      steps[0] === 'perfect'
        ? 'konjugation#perfekt-und-plusquamperfekt'
        : steps.includes('passive')
          ? 'konjugation#passiv'
          : 'konjugation#tempus',
    ),
  );
  return { parts, main, tense, mood: f.mood, voice, modal, reasons };
}
