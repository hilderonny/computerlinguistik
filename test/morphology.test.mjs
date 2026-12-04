// Formerzeugung: Stichproben je Wortart und Bildungsmuster
import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  generateForms,
  suggestAdjective,
  suggestWeakVerb,
  umlaut,
} from '../app/js/logic/morphology.mjs';

// Formen mit allen angegebenen Merkmalen
const find = (entry, features) =>
  generateForms(entry)
    .filter((x) => Object.entries(features).every(([k, v]) => x.features[k] === v))
    .map((x) => x.form);

const noun = (lemma, gender, genitive, plural, extra) => ({
  pos: 'noun',
  lemma,
  gender,
  genitive,
  plural,
  ...extra,
});
const cases = (e, number) =>
  ['nom', 'gen', 'dat', 'acc'].map((c) => find(e, { case: c, number })[0]);

test('Nomen: starke, n- und gemischte Deklination, Feminina, Dativ Plural', () => {
  assert.deepEqual(cases(noun('Hund', 'm', 'Hundes', 'Hunde'), 'sg'), [
    'Hund',
    'Hundes',
    'Hund',
    'Hund',
  ]);
  assert.deepEqual(cases(noun('Hund', 'm', 'Hundes', 'Hunde'), 'pl'), [
    'Hunde',
    'Hunde',
    'Hunden',
    'Hunde',
  ]);
  assert.deepEqual(cases(noun('Junge', 'm', 'Jungen', 'Jungen'), 'sg'), [
    'Junge',
    'Jungen',
    'Jungen',
    'Jungen',
  ]);
  assert.deepEqual(cases(noun('Herr', 'm', 'Herrn', 'Herren'), 'sg'), [
    'Herr',
    'Herrn',
    'Herrn',
    'Herrn',
  ]);
  assert.deepEqual(cases(noun('Name', 'm', 'Namens', 'Namen'), 'sg'), [
    'Name',
    'Namens',
    'Namen',
    'Namen',
  ]);
  assert.deepEqual(cases(noun('Herz', 'n', 'Herzens', 'Herzen'), 'sg'), [
    'Herz',
    'Herzens',
    'Herzen',
    'Herz',
  ]);
  assert.deepEqual(cases(noun('Brunnen', 'm', 'Brunnens', 'Brunnen'), 'sg'), [
    'Brunnen',
    'Brunnens',
    'Brunnen',
    'Brunnen',
  ]);
  assert.deepEqual(cases(noun('Frau', 'f', 'Frau', 'Frauen'), 'sg'), [
    'Frau',
    'Frau',
    'Frau',
    'Frau',
  ]);
  assert.deepEqual(cases(noun('Kind', 'n', 'Kindes', 'Kinder'), 'pl'), [
    'Kinder',
    'Kinder',
    'Kindern',
    'Kinder',
  ]);
  assert.deepEqual(cases(noun('Auto', 'n', 'Autos', 'Autos'), 'pl'), [
    'Autos',
    'Autos',
    'Autos',
    'Autos',
  ]);
  assert.equal(generateForms(noun('Milch', 'f', 'Milch', null, { number: 'sg_only' })).length, 4);
  assert.equal(generateForms(noun('Leute', null, null, 'Leute', { number: 'pl_only' })).length, 4);
});

const verb = (lemma, present3, preterite, participle, extra) => ({
  pos: 'verb',
  lemma,
  present3,
  preterite,
  participle,
  ...extra,
});
const conj = (e, f) =>
  [
    [1, 'sg'],
    [2, 'sg'],
    [3, 'sg'],
    [1, 'pl'],
    [2, 'pl'],
    [3, 'pl'],
  ].map(([person, number]) => find(e, { ...f, person, number, separated: undefined })[0]);
const weak = (lemma, prefix) =>
  verb(lemma, ...Object.values(suggestWeakVerb(lemma, prefix)), { prefix });

const IND = { mood: 'indicative' };
test('Verben: schwache Verben mit e-Einschub, -eln/-ern', () => {
  assert.deepEqual(suggestWeakVerb('spielen'), {
    present3: 'spielt',
    preterite: 'spielte',
    participle: 'gespielt',
  });
  assert.deepEqual(suggestWeakVerb('arbeiten'), {
    present3: 'arbeitet',
    preterite: 'arbeitete',
    participle: 'gearbeitet',
  });
  assert.deepEqual(suggestWeakVerb('studieren').participle, 'studiert');
  assert.deepEqual(suggestWeakVerb('verkaufen').participle, 'verkauft');
  assert.deepEqual(suggestWeakVerb('einkaufen', 'ein').participle, 'eingekauft');
  assert.deepEqual(conj(weak('spielen'), { tense: 'present', ...IND }), [
    'spiele',
    'spielst',
    'spielt',
    'spielen',
    'spielt',
    'spielen',
  ]);
  assert.deepEqual(conj(weak('arbeiten'), { tense: 'present', ...IND }), [
    'arbeite',
    'arbeitest',
    'arbeitet',
    'arbeiten',
    'arbeitet',
    'arbeiten',
  ]);
  assert.deepEqual(conj(weak('atmen'), { tense: 'present', ...IND }), [
    'atme',
    'atmest',
    'atmet',
    'atmen',
    'atmet',
    'atmen',
  ]);
  assert.deepEqual(conj(weak('lächeln'), { tense: 'present', ...IND }), [
    'lächle',
    'lächelst',
    'lächelt',
    'lächeln',
    'lächelt',
    'lächeln',
  ]);
  assert.deepEqual(conj(weak('wandern'), { tense: 'present', ...IND }), [
    'wandere',
    'wanderst',
    'wandert',
    'wandern',
    'wandert',
    'wandern',
  ]);
  assert.deepEqual(conj(weak('spielen'), { tense: 'preterite', ...IND }), [
    'spielte',
    'spieltest',
    'spielte',
    'spielten',
    'spieltet',
    'spielten',
  ]);
  assert.deepEqual(conj(weak('spielen'), { mood: 'subjunctive2' }), [
    'spielte',
    'spieltest',
    'spielte',
    'spielten',
    'spieltet',
    'spielten',
  ]);
  assert.deepEqual(find(weak('arbeiten'), { mood: 'imperative', number: 'sg' }), ['arbeite']);
  assert.deepEqual(find(weak('spielen'), { mood: 'imperative', number: 'sg' }), [
    'spiel',
    'spiele',
  ]);
});

test('Verben: starke Verben mit Vokalwechsel, Imperativ, Konjunktiv', () => {
  const geben = verb('geben', 'gibt', 'gab', 'gegeben');
  assert.deepEqual(conj(geben, { tense: 'present', ...IND }), [
    'gebe',
    'gibst',
    'gibt',
    'geben',
    'gebt',
    'geben',
  ]);
  assert.deepEqual(conj(geben, { tense: 'preterite', ...IND }), [
    'gab',
    'gabst',
    'gab',
    'gaben',
    'gabt',
    'gaben',
  ]);
  assert.deepEqual(conj(geben, { mood: 'subjunctive1' }), [
    'gebe',
    'gebest',
    'gebe',
    'geben',
    'gebet',
    'geben',
  ]);
  assert.deepEqual(conj(geben, { mood: 'subjunctive2' }), [
    'gäbe',
    'gäbest',
    'gäbe',
    'gäben',
    'gäbet',
    'gäben',
  ]);
  assert.deepEqual(find(geben, { mood: 'imperative', number: 'sg' }), ['gib']);
  assert.deepEqual(find(geben, { mood: 'imperative', number: 'pl' }), ['gebt']);
  assert.deepEqual(find(geben, { mood: 'imperative', polite: true }), ['geben']);
  const fahren = verb('fahren', 'fährt', 'fuhr', 'gefahren');
  assert.deepEqual(conj(fahren, { tense: 'present', ...IND }).slice(0, 3), [
    'fahre',
    'fährst',
    'fährt',
  ]);
  assert.deepEqual(find(fahren, { mood: 'imperative', number: 'sg' }), ['fahr', 'fahre']);
  assert.deepEqual(conj(fahren, { mood: 'subjunctive2' })[0], 'führe');
  const halten = verb('halten', 'hält', 'hielt', 'gehalten');
  assert.deepEqual(conj(halten, { tense: 'present', ...IND }).slice(0, 3), [
    'halte',
    'hältst',
    'hält',
  ]);
  assert.deepEqual(conj(halten, { tense: 'preterite', ...IND })[4], 'hieltet');
  assert.deepEqual(
    conj(verb('treten', 'tritt', 'trat', 'getreten'), { tense: 'present', ...IND }).slice(1, 3),
    ['trittst', 'tritt'],
  );
  assert.deepEqual(
    conj(verb('lesen', 'liest', 'las', 'gelesen'), { tense: 'present', ...IND })[1],
    'liest',
  );
  assert.deepEqual(
    find(verb('lesen', 'liest', 'las', 'gelesen'), { mood: 'imperative', number: 'sg' }),
    ['lies'],
  );
  assert.deepEqual(
    conj(verb('laden', 'lädt', 'lud', 'geladen'), { tense: 'present', ...IND }).slice(1, 3),
    ['lädst', 'lädt'],
  );
  assert.deepEqual(
    conj(verb('waschen', 'wäscht', 'wusch', 'gewaschen'), { tense: 'present', ...IND })[1],
    'wäschst',
  );
  assert.deepEqual(
    conj(verb('finden', 'findet', 'fand', 'gefunden'), { tense: 'present', ...IND }).slice(1, 3),
    ['findest', 'findet'],
  );
  assert.deepEqual(
    conj(verb('laufen', 'läuft', 'lief', 'gelaufen'), { mood: 'subjunctive2' })[0],
    'liefe',
  );
  const tun = verb('tun', 'tut', 'tat', 'getan');
  assert.deepEqual(conj(tun, { tense: 'present', ...IND }), [
    'tue',
    'tust',
    'tut',
    'tun',
    'tut',
    'tun',
  ]);
  assert.deepEqual(find(tun, { kind: 'participle1' }), ['tuend']);
});

test('Verben: gemischte Verben und Konjunktiv-II-Angabe', () => {
  assert.equal(
    conj(verb('bringen', 'bringt', 'brachte', 'gebracht'), { mood: 'subjunctive2' })[0],
    'brächte',
  );
  assert.equal(
    conj(verb('kennen', 'kennt', 'kannte', 'gekannt', { subjunctive2: 'kennte' }), {
      mood: 'subjunctive2',
    })[0],
    'kennte',
  );
});

test('Verben: trennbare Verben in Haupt- und Nebensatzstellung', () => {
  const anrufen = verb('anrufen', 'ruft', 'rief', 'angerufen', { prefix: 'an' });
  const p3 = { kind: 'finite', tense: 'present', mood: 'indicative', person: 3, number: 'sg' };
  assert.deepEqual(find(anrufen, { ...p3, separated: true }), ['ruft']);
  assert.deepEqual(find(anrufen, { ...p3, separated: false }), ['anruft']);
  assert.deepEqual(find(anrufen, { kind: 'zu_infinitive' }), ['anzurufen']);
  assert.deepEqual(find(anrufen, { kind: 'participle2' }), ['angerufen']);
  assert.deepEqual(find(anrufen, { kind: 'participle1' }), ['anrufend']);
  assert.deepEqual(find(anrufen, { mood: 'imperative', number: 'sg' }), ['ruf', 'rufe']);
});

test('Verben: Präteritopräsentien und unregelmäßige Formen über overrides', () => {
  const wissen = verb('wissen', 'weiß', 'wusste', 'gewusst');
  assert.deepEqual(conj(wissen, { tense: 'present', ...IND }), [
    'weiß',
    'weißt',
    'weiß',
    'wissen',
    'wisst',
    'wissen',
  ]);
  assert.equal(conj(wissen, { mood: 'subjunctive2' })[0], 'wüsste');
  const koennen = verb('können', 'kann', 'konnte', 'gekonnt', { imperative: false });
  assert.deepEqual(conj(koennen, { tense: 'present', ...IND }), [
    'kann',
    'kannst',
    'kann',
    'können',
    'könnt',
    'können',
  ]);
  assert.equal(conj(koennen, { mood: 'subjunctive1' })[0], 'könne');
  assert.equal(conj(koennen, { mood: 'subjunctive2' })[0], 'könnte');
  assert.deepEqual(find(koennen, { mood: 'imperative' }), []);
  const geben = verb('geben', 'gibt', 'gab', 'gegeben', { overrides: { 'imp sg': 'gib!' } });
  assert.deepEqual(find(geben, { mood: 'imperative', number: 'sg' }), ['gib!']);
});

test('Begleiter nach ein- und dieser-Muster', () => {
  const forms = (e, c) => ['m', 'f', 'n'].map((g) => find(e, { case: c, gender: g })[0]);
  const euer = { pos: 'possessive', lemma: 'euer', declension: 'ein', stem: 'eur' };
  assert.deepEqual(forms(euer, 'nom'), ['euer', 'eure', 'euer']);
  assert.deepEqual(forms(euer, 'dat'), ['eurem', 'eurer', 'eurem']);
  const ein = { pos: 'article', lemma: 'ein', declension: 'ein', plural: false };
  assert.deepEqual(find(ein, { number: 'pl' }), []);
  const dieser = { pos: 'demonstrative', lemma: 'dieser', declension: 'dieser' };
  assert.deepEqual(forms(dieser, 'acc'), ['diesen', 'diese', 'dieses']);
});

test('Ausgeschriebene Formen in Kurzschreibweise', () => {
  const der = {
    pos: 'article',
    lemma: 'der',
    forms: { der: ['nom m sg', 'gen f sg'], das: ['nom n sg'] },
  };
  assert.deepEqual(generateForms(der), [
    { form: 'der', features: { case: 'nom', gender: 'm', number: 'sg' } },
    { form: 'der', features: { case: 'gen', gender: 'f', number: 'sg' } },
    { form: 'das', features: { case: 'nom', gender: 'n', number: 'sg' } },
  ]);
  assert.throws(
    () => generateForms({ lemma: 'x', forms: { x: ['nominativ'] } }),
    /Unbekanntes Merkmal/,
  );
});

test('Adjektive: Deklination, Steigerung, Sonderfälle', () => {
  const alt = { pos: 'adjective', lemma: 'alt', comparative: 'älter', superlative: 'ältest' };
  const f = (e, x) => find(e, x)[0];
  assert.equal(
    f(alt, { degree: 'positive', declension: 'weak', case: 'nom', gender: 'm' }),
    'alte',
  );
  assert.equal(
    f(alt, { degree: 'positive', declension: 'strong', case: 'dat', gender: 'm' }),
    'altem',
  );
  assert.equal(
    f(alt, { degree: 'positive', declension: 'mixed', case: 'nom', gender: 'n' }),
    'altes',
  );
  assert.equal(
    f(alt, { degree: 'positive', declension: 'mixed', case: 'nom', number: 'pl' }),
    'alten',
  );
  assert.equal(
    f(alt, { degree: 'comparative', declension: 'strong', case: 'nom', gender: 'm' }),
    'älterer',
  );
  assert.deepEqual(find(alt, { use: 'predicative' }), ['alt', 'älter', 'ältesten']);
  assert.equal(generateForms(alt).length, 3 * 48 + 3);
  assert.deepEqual(suggestAdjective('dunkel'), { comparative: 'dunkler', superlative: 'dunkelst' });
  assert.deepEqual(suggestAdjective('teuer'), { comparative: 'teurer', superlative: 'teuerst' });
  assert.deepEqual(suggestAdjective('leise'), { comparative: 'leiser', superlative: 'leisest' });
  assert.equal(
    f(
      { pos: 'adjective', lemma: 'dunkel' },
      { degree: 'positive', declension: 'weak', case: 'nom', gender: 'f' },
    ),
    'dunkle',
  );
  const hoch = {
    pos: 'adjective',
    lemma: 'hoch',
    comparative: 'höher',
    superlative: 'höchst',
    attributiveStem: 'hoh',
  };
  assert.equal(
    f(hoch, { degree: 'positive', declension: 'weak', case: 'nom', gender: 'f' }),
    'hohe',
  );
  assert.deepEqual(
    generateForms({ pos: 'adjective', lemma: 'lila', indeclinable: true }).map((x) => x.form),
    ['lila'],
  );
  assert.equal(generateForms({ pos: 'adjective', lemma: 'tot', comparable: false }).length, 49);
});

test('Umlaut im letzten Vokal', () => {
  assert.deepEqual(['gab', 'fuhr', 'flog', 'lief', 'ging', 'Haus', 'bracht', 'neu'].map(umlaut), [
    'gäb',
    'führ',
    'flög',
    'lief',
    'ging',
    'Häus',
    'brächt',
    'neu',
  ]);
});
