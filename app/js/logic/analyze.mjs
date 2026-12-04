// Analyse-Ablauf (rein, ohne DOM/Vue): Text → Sätze → Satzart → Wörter → Satzglieder …
// Jede Stufe ergänzt das Ergebnis. Stand: Grundgerüst, Stufe 1 folgt (docs/fahrplan.md).
export const ANALYSIS_VERSION = 0;

export function analyzeText(text, _lexicon = []) {
  const trimmed = text.trim();
  return {
    version: ANALYSIS_VERSION,
    sentences: trimmed
      ? [{ text: trimmed, result: null, notes: ['Analyse folgt in Stufe 1.'] }]
      : [],
  };
}
