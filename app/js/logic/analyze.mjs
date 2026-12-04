// Analyse-Ablauf (rein, ohne DOM/Vue): Text → Sätze → Wörter → Status → Satzart → …
// Jede Stufe ergänzt das Ergebnis. Stand: Stufe 1 (docs/fahrplan.md).
import { checkSentence } from './checks.mjs';
import { determineMood } from './mood.mjs';
import { segment } from './sentences.mjs';

// Erhöhen, sobald sich Ergebnisse ändern: gespeicherte Analysen werden dann neu berechnet.
export const ANALYSIS_VERSION = 2;

// lang: createLanguage(...) aus language.mjs; lexicon: eigene Einträge (ab Stufe 2)
export function analyzeText(text, lang, _lexicon = []) {
  return {
    version: ANALYSIS_VERSION,
    sentences: segment(text, lang).map(({ text, words }) => {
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
