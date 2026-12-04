// Grundwortschatz: Aufbau prüfen und Stichproben nachschlagen
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { generateForms } from '../app/js/logic/morphology.mjs';
import { lang } from './language.mjs';

const { entries } = JSON.parse(
  readFileSync(new URL('../app/data/grundwortschatz.json', import.meta.url)),
);
const POS = [
  'article',
  'personal_pronoun',
  'reflexive_pronoun',
  'possessive',
  'relative_pronoun',
  'demonstrative',
  'indefinite_pronoun',
  'interrogative',
  'preposition',
  'conjunction',
  'subjunction',
  'particle',
  'adverb',
  'numeral',
  'interjection',
  'verb',
];

test('jeder Eintrag ist gültig und erzeugt Formen', () => {
  const keys = new Set();
  for (const e of entries) {
    const id = `${e.lemma}|${e.pos}|${e.type ?? ''}`;
    assert.ok(POS.includes(e.pos), `${id}: unbekannte Wortart`);
    assert.ok(!keys.has(id), `${id}: doppelt`);
    keys.add(id);
    assert.ok(Number.isInteger(e.weight ?? 1), `${id}: Grundwert`);
    assert.ok(generateForms(e).length > 0, `${id}: keine Formen`);
    for (const c of e.governs ?? []) assert.ok(['nom', 'gen', 'dat', 'acc'].includes(c), id);
    for (const p of e.contraction ?? []) assert.ok(lang.lookup(p).length, `${id}: ${p} fehlt`);
  }
});

// Lesarten einer Form als „lemma:pos merkmal=wert …“
const readings = (word, pos) =>
  lang
    .lookup(word)
    .filter((r) => !pos || r.pos === pos)
    .map((r) => `${r.lemma}:${Object.values(r.features).join(' ')}`);

test('Mehrdeutige Formen haben alle Lesarten', () => {
  const pos = new Set(lang.lookup('die').map((r) => r.pos));
  assert.deepEqual([...pos].sort(), ['article', 'demonstrative', 'relative_pronoun']);
  assert.ok(lang.is('possessive', 'sein') && lang.is('verb', 'sein'));
  assert.ok(lang.is('particle', 'doch') && lang.is('conjunction', 'doch'));
});

test('Pronomen, Begleiter und Verschmelzungen', () => {
  assert.deepEqual(readings('mich', 'personal_pronoun'), ['ich:acc 1 sg']);
  assert.deepEqual(readings('Ihnen'), ['sie:dat 3 pl', 'Sie:dat 3 pl true']);
  assert.deepEqual(readings('eurem'), ['euer:dat m sg', 'euer:dat n sg']);
  assert.deepEqual(readings('zur'), ['zur:dat f sg']);
  assert.ok(!lang.lookup('eine').some((r) => r.features.number === 'pl'));
  assert.ok(lang.lookup('keine').some((r) => r.features.number === 'pl'));
});

test('Hilfs- und Modalverben', () => {
  const v = (w) => readings(w, 'verb');
  assert.deepEqual(v('bin'), ['sein:finite present indicative 1 sg']);
  assert.deepEqual(v('seid').length, 2); // Indikativ und Imperativ
  assert.ok(v('wäre').includes('sein:finite preterite subjunctive2 1 sg'));
  assert.ok(v('hast').includes('haben:finite present indicative 2 sg'));
  assert.ok(v('wirst').includes('werden:finite present indicative 2 sg'));
  assert.ok(v('würde').includes('werden:finite preterite subjunctive2 3 sg'));
  assert.ok(v('möchte').includes('mögen:finite preterite subjunctive2 1 sg'));
  assert.ok(v('kannst').includes('können:finite present indicative 2 sg'));
  assert.deepEqual(
    lang.lookup('kann').map((r) => r.features.person),
    [1, 3],
  );
  assert.ok(v('weiß').includes('wissen:finite present indicative 1 sg'));
});

test('steigerbare Adverbien: gern – lieber – am liebsten', () => {
  assert.deepEqual(readings('lieber', 'adverb'), ['gern:comparative']);
  assert.deepEqual(readings('liebsten', 'adverb'), ['gern:superlative']);
  assert.ok(!lang.is('adjective', 'gern'));
});
