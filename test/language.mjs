// Sprachdaten wie in der App, aber aus Dateien geladen
import { readFileSync } from 'node:fs';
import { createLanguage } from '../app/js/logic/language.mjs';

const read = (f) => JSON.parse(readFileSync(new URL(`../app/data/${f}`, import.meta.url)));
export const lang = createLanguage({
  basics: read('grundwortschatz.json'),
  rules: read('satzregeln.json'),
});
