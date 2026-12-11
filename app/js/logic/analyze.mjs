// Analyse-Ablauf (rein, ohne DOM/Vue): Text → Sätze → Wörter → Nachschlagen → Status → Satzart …
// Jede Stufe ergänzt das Ergebnis. Stand: Stufe 3.0 (docs/fahrplan.md).
import { STATUS, checkSentence } from './checks.mjs';
import { lookupWord } from './lexicon.mjs';
import { determineMood } from './mood.mjs';
import { tagSentence } from './pos.mjs';
import { reason } from './reason.mjs';
import { segment } from './sentences.mjs';
import { analyzeVerbs } from './verbs.mjs';

// Erhöhen, sobald sich Ergebnisse ändern: gespeicherte Analysen werden dann neu berechnet.
export const ANALYSIS_VERSION = 7;

// Wörter nachschlagen: known (im Wörterbuch?) und lemmas („lemma|wortart“ aller Lesarten)
function lookUp(words, lang) {
  return words.map((w) => {
    if (w.type !== 'word') return w;
    const readings = lookupWord(lang, w.text);
    const lemmas = [...new Set(readings.map((r) => `${r.lemma}|${r.pos}`))];
    return { ...w, known: readings.length > 0, lemmas };
  });
}

// lang: createLanguage(...) aus language.mjs, mit Grundwortschatz und eigenen Einträgen
export function analyzeText(text, lang) {
  return {
    version: ANALYSIS_VERSION,
    sentences: segment(text, lang).map(({ text, words: raw }) => {
      let words = lookUp(raw, lang);
      let { status, notes } = checkSentence(words, lang);
      // Wortarten erst, wenn alle Wörter bekannt sind
      let tagging = null;
      if (status.value !== 'unknown') {
        const res = tagSentence(words, lang, lang.posRules, {
          complex: status.value === 'unsupported',
        });
        if (res?.tags) {
          let k = 0;
          words = words.map((w) => (w.type === 'punctuation' ? w : { ...w, tag: res.tags[k++] }));
          tagging = { total: res.total, margin: res.margin, uncertain: res.uncertain };
          if (res.uncertain && status.value === 'ok')
            status = {
              value: 'uncertain',
              ...STATUS.uncertain,
              reasons: [
                reason(
                  `Die beste und die nächste Kombination der Lesarten liegen nur ${res.margin} Punkt(e) auseinander.`,
                  'lesarten#unsicher',
                ),
              ],
            };
        } else if (res?.notes && status.value === 'ok')
          // Keine gültige Kombination: weder sicher falsch noch sicher zu komplex
          status = { value: 'undetermined', ...STATUS.undetermined, reasons: res.notes };
        else if (res?.notes) notes = [...notes, ...res.notes];
      }
      // Verbstellung: Widerspruch zum Satzzeichen → Fehler, Verbletzt/Satzreihe → nicht verarbeitbar
      const verbs = tagging ? analyzeVerbs(words, lang) : null;
      if (verbs && ['ok', 'uncertain', 'unsupported'].includes(status.value)) {
        const value = verbs.errors.length
          ? 'error'
          : verbs.complex.length && status.value !== 'unsupported'
            ? 'unsupported'
            : null;
        if (value)
          status = {
            value,
            ...STATUS[value],
            reasons: [
              ...(status.value === 'unsupported' ? status.reasons : []),
              ...verbs.errors,
              ...verbs.complex,
            ],
          };
      }
      const simple = status.value !== 'unsupported';
      const mood = determineMood(words, lang, simple ? verbs : null);
      return { text, words, status, mood, verbs, tagging, notes };
    }),
  };
}

// Kurzform für die Testsätze (test/korpus/): nur die geprüften Werte
export function summarizeSentence(s) {
  const out = {
    text: s.text,
    status: s.status.value,
    mood: s.mood?.value ?? null,
    words: s.words.map((w) => w.text),
    // Wortarten: „Lemma:Wortart“ je Inhaltswort
    tags: s.words.filter((w) => w.tag).map((w) => `${w.tag.lemma}:${w.tag.pos}`),
  };
  // Felder und Prädikat nur, wenn bestimmt (einfacher Satz mit V1/V2)
  if (s.verbs?.fields) {
    out.fields = fieldsShort(s);
    const p = s.verbs.predicate;
    out.predicate = p
      ? [p.tense ?? 'imperative', p.voice, p.modal && `modal:${p.modal}`, p.main]
          .filter(Boolean)
          .join(' ')
      : null;
  }
  return out;
}

function fieldsShort(s) {
  const f = s.verbs.fields;
  const t = (list) => list.map((i) => s.words[i].text).join(' ');
  const parts = [t(f.prefield), `[${t(f.left)}]`, t(f.middle), `[${t(f.right)}]`, t(f.postfield)];
  const main = parts.filter(Boolean).join(' ');
  return f.before.length ? `${t(f.before)} | ${main}` : main;
}
