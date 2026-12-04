// Sprachdaten wie in der App, aber aus Dateien geladen; dazu die Test-Wortliste
// (test/korpus/woerterbuch.json: eigene Einträge, die die Testsätze brauchen)
import { readFileSync } from 'node:fs';
import { createLanguage } from '../app/js/logic/language.mjs';

const read = (url) => JSON.parse(readFileSync(url));
const data = (f) => read(new URL(`../app/data/${f}`, import.meta.url));
export const testEntries = read(new URL('./korpus/woerterbuch.json', import.meta.url));
export const basics = data('grundwortschatz.json');
export const rules = data('satzregeln.json');
export const posRules = data('wortartregeln.json');
// Nur Grundwortschatz (ohne Test-Wortliste)
export const baseLang = createLanguage({ basics, rules, posRules });
export const lang = createLanguage({ basics, rules, posRules, entries: testEntries });
