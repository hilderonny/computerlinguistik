import { test } from 'node:test';
import assert from 'node:assert/strict';
import { segment, tokenize } from '../app/js/logic/sentences.mjs';
import { lang } from './language.mjs';

const texts = (t) => segment(t, lang).map((s) => s.text);
const types = (t) => tokenize(t, lang).map((w) => `${w.text}:${w.type}`);

test('Satzschlusszeichen und Zeilenumbrüche trennen Sätze', () => {
  assert.deepEqual(texts('A b. C d? E f! G'), ['A b.', 'C d?', 'E f!', 'G']);
  assert.deepEqual(texts('Eins\r\nZwei\rDrei\nVier'), ['Eins', 'Zwei', 'Drei', 'Vier']);
  assert.deepEqual(texts('\n\n  \n'), []);
});

test('Abkürzungen, Ordnungszahlen und Auslassungspunkte trennen nicht', () => {
  assert.deepEqual(texts('Er kommt z. B. am 3. Mai. Gut.'), ['Er kommt z. B. am 3. Mai.', 'Gut.']);
  assert.deepEqual(texts('Ich weiß … nicht. Ja.'), ['Ich weiß … nicht.', 'Ja.']);
  assert.deepEqual(texts('Ich weiß nicht... Ja.'), ['Ich weiß nicht...', 'Ja.']);
});

test('schließende Anführungszeichen gehören zum Satz', () => {
  assert.deepEqual(texts('Er rief: „Halt!“ Dann ging er.'), ['Er rief: „Halt!“', 'Dann ging er.']);
});

test('Wortarten der Zerlegung', () => {
  assert.deepEqual(types('Geht’s 3,5 usw.?!'), [
    'Geht’s:word',
    '3,5:number',
    'usw.:abbreviation',
    '?!:punctuation',
  ]);
  assert.deepEqual(types('Am 3. Mai'), ['Am:word', '3.:number', 'Mai:word']);
  assert.deepEqual(types('Ich bin 3. Er'), [
    'Ich:word',
    'bin:word',
    '3:number',
    '.:punctuation',
    'Er:word',
  ]);
});

test('Abkürzung nur als ganzes Wort', () => {
  assert.deepEqual(types('Dra.'), ['Dra:word', '.:punctuation']);
});
