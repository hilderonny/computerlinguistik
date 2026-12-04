// Analyse-Ablauf (rein, ohne DOM/Vue): Text → Sätze → Wörter → Nachschlagen → Status → Satzart …
// Jede Stufe ergänzt das Ergebnis. Stand: Stufe 2c (docs/fahrplan.md).
import { checkSentence } from './checks.mjs';
import { lookupWord } from './lexicon.mjs';
import { determineMood } from './mood.mjs';
import { segment } from './sentences.mjs';

// Erhöhen, sobald sich Ergebnisse ändern: gespeicherte Analysen werden dann neu berechnet.
export const ANALYSIS_VERSION = 3;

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
      const words = lookUp(raw, lang);
      const { status, notes } = checkSentence(words, lang);
      return { text, words, status, mood: determineMood(words, lang), notes };
    }),
  };
}

// Kurzform für die Testsätze (test/korpus/): nur die geprüften Werte
export function summarizeSentence(s) {
  return {
    text: s.text,
    status: s.status.value,
    mood: s.mood?.value ?? null,
    words: s.words.map((w) => w.text),
  };
}
