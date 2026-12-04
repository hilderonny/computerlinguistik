// Wörterbuch: Nachschlagen, Vorschläge für unbekannte Wörter, Eingaben prüfen, Anzeige
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { analyzeText } from '../app/js/logic/analyze.mjs';
import { createLanguage } from '../app/js/logic/language.mjs';
import {
  entryId,
  lookupWord,
  matchingForms,
  nounShorthand,
  normalizeEntry,
  suggestEntries,
  validateEntry,
} from '../app/js/logic/lexicon.mjs';
import { describeFeatures, formTables } from '../app/js/ui/labels.mjs';
import { entrySummary } from '../app/js/ui/lexicon-view.mjs';
import { baseLang, basics, lang, rules } from './language.mjs';

const first = (word, opts) =>
  suggestEntries(baseLang, word, opts).map((s) => `${s.kind}:${s.entry.pos}:${s.entry.lemma}`)[0];

test('unbekannte Wörter werden markiert und machen den Status „unbekannte Wörter“', () => {
  const [s] = analyzeText('Der Wombat schnarcht.', baseLang).sentences;
  assert.equal(s.status.value, 'unknown');
  assert.deepEqual(
    s.words.filter((w) => w.known === false).map((w) => w.text),
    ['Wombat', 'schnarcht'],
  );
  assert.ok(s.status.reasons.every((r) => r.help === 'woerterbuch#unbekannte-wörter'));
  // Fehler gehen vor
  assert.equal(analyzeText('der Wombat', baseLang).sentences[0].status.value, 'error');
});

test('Wörter tragen ihre Lemmas, Kurzform mit „’s“ über das Grundwort', () => {
  const [s] = analyzeText('Der Hund bellt.', lang).sentences;
  assert.deepEqual(s.words[0].lemmas, ['der|article', 'der|relative_pronoun', 'der|demonstrative']);
  assert.deepEqual(s.words[1].lemmas, ['Hund|noun']);
  assert.ok(lookupWord(lang, "geht's").some((r) => r.lemma === 'gehen'));
  assert.ok(lookupWord(lang, 'geht’s').length);
});

test('Vorschläge: Wortart nach Schreibung und Endung, Grundform ohne Endung', () => {
  assert.equal(first('Brunnens'), 'new:noun:Brunnen');
  assert.equal(first('Wombat'), 'new:noun:Wombat');
  assert.equal(first('bellt'), 'new:verb:bellen');
  assert.equal(first('gelacht'), 'new:verb:lachen');
  // ä kann Vokalwechsel sein (schläft → schlafen) oder zum Stamm gehören (lächelt): beide Vorschläge
  assert.equal(first('schläft'), 'new:verb:schlafen');
  const laecheln = suggestEntries(baseLang, 'lächelt').map((s) => s.entry.lemma);
  assert.deepEqual(laecheln.slice(0, 2), ['lacheln', 'lächeln']);
  assert.equal(first('Äpfel').split(':')[2], 'Äpfel');
  assert.ok(suggestEntries(baseLang, 'Äpfel').some((s) => s.entry.lemma === 'Apfel'));
  assert.ok(suggestEntries(baseLang, 'älter').some((s) => s.entry.lemma === 'alt'));
  assert.equal(first('schöne'), 'new:adjective:schön');
  assert.equal(first("schnarcht's"), 'new:verb:schnarchen');
  // Satzanfang: Kleinschreibung zuerst, Nomen erst danach
  assert.notEqual(first('Gestern', { sentenceStart: true }).split(':')[1], 'noun');
  // Jeder Vorschlag erzeugt das Wort tatsächlich
  for (const s of suggestEntries(baseLang, 'Hunde'))
    assert.ok(matchingForms(s.entry, 'Hunde').length, s.entry.lemma);
});

test('Vorschläge: vorhandener Eintrag für eine nicht gebildete Form (Lemmatisierung)', () => {
  const l = createLanguage({
    basics,
    rules,
    entries: [{ lemma: 'Hund', pos: 'noun', gender: 'm', genitive: 'Hundes', plural: 'Hunde' }],
  });
  const s = suggestEntries(l, 'Hunds');
  assert.equal(s[0].kind, 'extra');
  assert.equal(s[0].entry.lemma, 'Hund');
  // Zusatzform macht das Wort bekannt
  const withExtra = createLanguage({
    basics,
    rules,
    entries: [{ ...s[0].entry, extraForms: { Hunds: ['gen m sg'] } }],
  });
  assert.equal(withExtra.lookup('Hunds')[0].features.case, 'gen');
});

test('Satzanfang: großgeschriebene Form passt zu kleingeschriebenem Eintrag', () => {
  const gestern = { pos: 'adverb', lemma: 'gestern' };
  assert.equal(matchingForms(gestern, 'Gestern').length, 1);
  assert.equal(
    matchingForms(
      { pos: 'noun', lemma: 'Hund', gender: 'm', genitive: 'Hundes', plural: 'Hunde' },
      'hund',
    ).length,
    0,
  );
});

test('Eingaben aufräumen und prüfen', () => {
  const e = normalizeEntry({
    lemma: ' alt ',
    pos: 'adjective',
    superlative: 'am ältesten',
    note: '',
    proper: false,
  });
  assert.deepEqual(e, { lemma: 'alt', pos: 'adjective', superlative: 'ältest' });
  assert.deepEqual(validateEntry({ lemma: 'Hund', pos: 'noun' }), [
    'Genus',
    'Genitiv Singular',
    'Nominativ Plural',
  ]);
  assert.deepEqual(
    validateEntry({
      lemma: 'Milch',
      pos: 'noun',
      gender: 'f',
      genitive: 'Milch',
      number: 'sg_only',
    }),
    [],
  );
  assert.deepEqual(validateEntry({ lemma: 'bellen', pos: 'verb' }).length, 4);
  assert.deepEqual(
    normalizeEntry({ lemma: 'x', pos: 'verb', valency: [['dat', 'acc', 'acc']] }).valency,
    [['acc', 'dat']],
  );
  assert.deepEqual(normalizeEntry({ lemma: 'x', pos: 'noun', variants: 'a, b,' }).variants, [
    'a',
    'b',
  ]);
});

test('Kennungen: weitere Bedeutung bekommt Zusatz', () => {
  assert.equal(entryId({ lemma: 'Bank', pos: 'noun' }, []), 'Bank|noun');
  assert.equal(entryId({ lemma: 'Bank', pos: 'noun' }, ['Bank|noun']), 'Bank|noun|2');
  assert.equal(
    entryId({ lemma: 'Bank', pos: 'noun' }, ['Bank|noun', 'Bank|noun|2']),
    'Bank|noun|3',
  );
});

test('Anzeige: Merkmale, Kurzangaben, Formvorschau', () => {
  assert.equal(describeFeatures({ case: 'gen', number: 'sg' }), 'Genitiv Singular');
  assert.equal(
    describeFeatures({
      kind: 'finite',
      tense: 'present',
      mood: 'indicative',
      person: 2,
      number: 'sg',
    }),
    'Singular 2. Person Präsens Indikativ',
  );
  assert.equal(describeFeatures({}), 'Grundform');
  assert.equal(
    nounShorthand({ lemma: 'Brunnen', gender: 'm', genitive: 'Brunnens', plural: 'Brunnen' }),
    'der Brunnen, -s, -',
  );
  assert.equal(
    nounShorthand({ lemma: 'Haus', gender: 'n', genitive: 'Hauses', plural: 'Häuser' }),
    'das Haus, -es, ¨-er',
  );
  assert.equal(
    entrySummary({
      pos: 'verb',
      present3: 'ruft',
      preterite: 'rief',
      participle: 'angerufen',
      auxiliary: 'haben',
      prefix: 'an',
    }),
    'ruft – rief – angerufen, mit haben (trennbar: an)',
  );
  const [praesens] = formTables({
    pos: 'verb',
    lemma: 'anrufen',
    prefix: 'an',
    present3: 'ruft',
    preterite: 'rief',
    participle: 'angerufen',
  });
  assert.deepEqual(praesens.rows[2], ['er/sie/es', 'ruft … an', 'rufe … an']);
  const [noun] = formTables({
    pos: 'noun',
    lemma: 'Kind',
    gender: 'n',
    genitive: 'Kindes',
    plural: 'Kinder',
  });
  assert.deepEqual(noun.rows[2], ['Dativ', 'Kind', 'Kindern']);
  assert.equal(
    formTables({ pos: 'adjective', lemma: 'alt', comparative: 'älter', superlative: 'ältest' })[0]
      .rows[2][1],
    'am ältesten',
  );
});
