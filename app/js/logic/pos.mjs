// Stufe 2d: Wortarten mit Lesarten und Punktwertung (Disambiguierung).
// Jedes Wort hat alle Lesarten aus dem Wörterbuch. Harte Regeln schließen Kombinationen aus,
// weiche Regeln und der Grundwert geben Punkte. Gesucht wird die Kombination mit der höchsten
// Summe (Strahlsuche: je Wort die besten Teilkombinationen weiterverfolgen; Regeln über den
// ganzen Satz am Ende). Regeln mit Punkten und Texten: app/data/wortartregeln.json.
import { reason } from './reason.mjs';
import { endMarkOf } from './sentences.mjs';
import { lookupWord } from './lexicon.mjs';
import { clauseStarts } from './verbs.mjs';

const PLURAL_DETERMINERS = {
  alle: 'weak',
  beide: 'weak',
  viele: 'strong',
  einige: 'strong',
  wenige: 'strong',
  mehrere: 'strong',
};

const isFinite = (r) => r.pos === 'verb' && r.features.kind === 'finite';
const isImperative = (r) => isFinite(r) && r.features.mood === 'imperative';
const isNoun = (r) => r.pos === 'noun';
const isAttrAdj = (r) => r.pos === 'adjective' && !!r.features.declension;
const isContraction = (r) => r.pos === 'preposition' && r.type === 'contraction';
const isPrep = (r) => r.pos === 'preposition' && !isContraction(r);
const isDet = (r) =>
  r.pos === 'article' ||
  r.pos === 'possessive' ||
  (['demonstrative', 'indefinite_pronoun', 'interrogative'].includes(r.pos) &&
    (!!r.entry?.declension || r.lemma in PLURAL_DETERMINERS));
// Begleiter, die nicht allein stehen können
const needsNoun = (r) => r.pos === 'article' || r.pos === 'possessive';
const isPronoun = (r) =>
  [
    'personal_pronoun',
    'reflexive_pronoun',
    'demonstrative',
    'relative_pronoun',
    'indefinite_pronoun',
  ].includes(r.pos) ||
  (r.pos === 'interrogative' && r.type === 'pronoun');
const isNominal = (r) =>
  isNoun(r) || isAttrAdj(r) || isDet(r) || isPronoun(r) || r.pos === 'numeral';
const isParticle = (r, type) => r.pos === 'particle' && r.type === type;

// Erwartete Adjektivdeklination nach einem Begleiter
function expectedDeclension(det) {
  if (isContraction(det)) return 'weak';
  if (det.lemma in PLURAL_DETERMINERS) return PLURAL_DETERMINERS[det.lemma];
  if (det.pos === 'article') return det.type === 'definite' ? 'weak' : 'mixed';
  if (det.pos === 'possessive') return 'mixed';
  return 'weak'; // dieser, jener, jeder, welcher …
}

const genderOf = (r) => r.features.gender ?? (isNoun(r) ? r.entry?.gender : undefined);
// Kasus, Numerus, Genus stimmen überein, soweit beide sie haben
function agree(a, b) {
  for (const k of ['case', 'number'])
    if (
      a.features[k] !== undefined &&
      b.features[k] !== undefined &&
      a.features[k] !== b.features[k]
    )
      return false;
  const plural = a.features.number === 'pl' || b.features.number === 'pl';
  const ga = genderOf(a);
  const gb = genderOf(b);
  return plural || !ga || !gb || ga === gb;
}

// Kategorie für die Erkennung des ersten Satzglieds (Verbzweitstellung)
function cat(r) {
  if (isContraction(r)) return 'C';
  if (isPrep(r)) return 'P';
  // Vergleichs-„als/wie“ leitet wie eine Präposition ein Satzglied ein („Als Kind …“)
  if (r.pos === 'conjunction' && r.type === 'comparison') return 'P';
  if (r.pos === 'abbreviation') return 'A'; // Titel vor Namen („Dr. Müller“)
  if (isDet(r)) return 'D';
  if (isAttrAdj(r) || r.pos === 'numeral') return 'A';
  if (isNoun(r)) return 'N';
  if (isPronoun(r)) return 'R';
  if (r.pos === 'interrogative') return 'W';
  if (r.pos === 'verb') return 'V';
  return 'O';
}
const ONE_CONSTITUENT = /^((P?D?|C)A*N|P?R|P?W|O|D|P?[AO])$/;

// Pseudo-Lesarten für Zahlen und Abkürzungen
const pseudo = (w, pos) => ({
  form: w.text,
  lemma: w.text,
  pos,
  type: null,
  weight: 1,
  features: {},
  entry: null,
});

export function tagSentence(words, lang, data, { complex = false } = {}) {
  const rules = data.rules;
  const beam = data.beam ?? 120;
  const R = (id, points = rules[id]?.points ?? 0) => ({
    rule: id,
    points,
    text: rules[id]?.text ?? id,
    help: rules[id]?.help,
  });

  // Inhaltswörter (ohne Satzzeichen) mit Lesarten
  const pos = [];
  words.forEach((w, i) => {
    if (w.type === 'punctuation') return;
    const readings =
      w.type === 'number'
        ? [pseudo(w, 'numeral')]
        : w.type === 'abbreviation'
          ? [pseudo(w, 'abbreviation')]
          : lookupWord(lang, w.text);
    pos.push({ i, word: w, readings: [...readings] });
  });
  if (!pos.length || pos.some((p) => !p.readings.length)) return null;

  // Abgetrennte Vorsilben: Wort, das einer Vorsilbe eines Verbs davor gleicht
  pos.forEach((p, k) => {
    const lower = p.word.text.toLocaleLowerCase('de');
    const verbs = new Set();
    for (const q of pos.slice(0, k))
      for (const r of q.readings)
        if (isFinite(r) && r.features.separated && r.entry.prefix === lower) verbs.add(r.lemma);
    for (const lemma of verbs)
      p.readings.push({
        form: p.word.text,
        lemma,
        pos: 'verb_prefix',
        type: null,
        weight: 1,
        features: {},
        entry: null,
      });
  });

  const mark = endMarkOf(words) ?? '';
  const question = mark.includes('?');
  const adjacent = (k) => k > 0 && pos[k].i === pos[k - 1].i + 1;
  const after = (k, text) => words[pos[k].i - 1]?.text === text;
  const first = 0;
  // Teilsatzbeginn je Wort: nach dem letzten Komma davor (Anrede, Antwortpartikel …)
  const starts = clauseStarts(
    pos.map((p) => p.i),
    words,
  );
  const capital = (w) => w.text[0] !== w.text[0].toLocaleLowerCase('de');

  // Punkte einer Lesart für sich (ohne Nachbarn)
  function unary(k, r) {
    const out = [R('base', r.weight)];
    const w = pos[k].word;
    if (r.pos === 'relative_pronoun') {
      const prepBefore =
        k > 0 && pos[k - 1].readings.some(isPrep) && words[pos[k - 1].i - 1]?.text === ',';
      if (!after(k, ',') && !prepBefore) return { fail: 'relative_without_comma' };
      out.push(R('relative_after_comma'));
    }
    if (k !== first) {
      if (isNoun(r) && capital(w)) out.push(R('noun_capitalized'));
      if (isNoun(r) && !capital(w)) return { fail: 'noun_lowercase' };
      if (
        !isNoun(r) &&
        capital(w) &&
        !r.features.polite &&
        w.type === 'word' &&
        r.form[0] === r.form[0].toLowerCase()
      )
        out.push(R('capitalized_not_noun'));
    }
    if (isImperative(r))
      out.push(
        R(
          !question && (k === first || after(k, ',')) ? 'imperative_first' : 'imperative_elsewhere',
        ),
      );
    else if (isFinite(r) && k === first && question) out.push(R('verb_first_question'));
    if (isFinite(r) && r.features.separated === false && !complex)
      out.push(R('joined_in_main_clause'));
    if (isParticle(r, 'answer')) {
      const alone = pos.length === 1 || words[pos[k].i + 1]?.text === ',';
      out.push(R(k === first && alone ? 'answer_particle_start' : 'answer_particle_elsewhere'));
    }
    if (isParticle(r, 'modal'))
      out.push(R(k === first ? 'modal_particle_start' : 'modal_particle_middle'));
    if (r.pos === 'interjection' && k === first) out.push(R('interjection_start'));
    if (r.pos === 'subjunction' && !complex) out.push(R('subjunction_in_main_clause'));
    if (r.pos === 'interrogative' && k === first && /[?!]/.test(mark))
      out.push(R('interrogative_first'));
    return out;
  }

  // Beziehung zur vorigen Lesart: null = hart ausgeschlossen (Regel in fail), sonst Punkte
  // { cur: [Begründungen für dieses Wort], prev: [für das vorige Wort] }
  function binary(k, path, r) {
    const res = { cur: [], prev: [] };
    if (k === 0) return res;
    const p = path.picks[k - 1];
    const near = adjacent(k);
    if (r.pos === 'relative_pronoun' && !after(k, ',') && !isPrep(p))
      return { fail: 'relative_without_comma' };
    if (r.pos === 'conjunction' && isFinite(p)) res.cur.push(R('conjunction_after_verb'));
    if (!near) {
      if (needsNoun(p)) return { fail: 'determiner_without_noun' };
      if (isParticle(p, 'infinitive')) return { fail: 'zu_without_infinitive' };
      return res;
    }
    // Begleiter → Adjektiv/Nomen
    if (isDet(p) || isContraction(p)) {
      if (isAttrAdj(r) || isNoun(r)) {
        if (!agree(p, r)) return { fail: 'np_agreement' };
        if (isAttrAdj(r) && r.features.declension !== expectedDeclension(p))
          return { fail: 'adjective_declension' };
        if (isDet(p)) res.prev.push(R('determiner_before_nominal'));
      } else if (needsNoun(p)) return { fail: 'determiner_without_noun' };
    } else if (isAttrAdj(r) && !isAttrAdj(p) && r.features.declension !== 'strong') {
      return { fail: 'adjective_declension' };
    }
    if (isPronoun(p) && !isDet(p) && (isNoun(r) || isAttrAdj(r)))
      res.prev.push(R('pronoun_before_nominal'));
    // Adjektiv → Adjektiv/Nomen
    if (isAttrAdj(p)) {
      if (isAttrAdj(r) || isNoun(r)) {
        if (!agree(p, r)) return { fail: 'np_agreement' };
        if (isAttrAdj(r) && r.features.declension !== p.features.declension)
          return { fail: 'adjective_declension' };
      } else res.prev.push(R('attributive_without_noun'));
    }
    // Präposition → Kasus
    if (isPrep(p)) {
      if (isNominal(r)) {
        if (r.features.case && !(p.entry?.governs ?? []).includes(r.features.case))
          return { fail: 'preposition_case' };
      } else if (r.pos !== 'interrogative') res.prev.push(R('preposition_without_noun'));
    }
    // „zu“ + Infinitiv
    if (isParticle(p, 'infinitive')) {
      if (r.features.kind !== 'infinitive') return { fail: 'zu_without_infinitive' };
      res.prev.push(R('zu_infinitive'));
    }
    if (isParticle(p, 'intensity'))
      res.prev.push(
        R(
          r.pos === 'adjective' || r.pos === 'adverb'
            ? 'intensity_before_adjective'
            : 'intensity_alone',
        ),
      );
    // Pronomen im Nominativ neben finitem Verb
    const [v, pr] = isFinite(p) ? [p, r] : [r, p];
    // Personal- oder Demonstrativpronomen (der, die, das = 3. Person) als Subjekt
    const subjectPronoun =
      pr.pos === 'personal_pronoun' || (pr.pos === 'demonstrative' && !isDet(pr));
    // Imperativ hat kein Subjekt davor („Wir lacht.“ ist kein Imperativ)
    if (isImperative(r) && pr === p && subjectPronoun && pr.features.case === 'nom')
      return { fail: 'subject_verb_agreement' };
    if (isFinite(v) && !isImperative(v) && subjectPronoun && pr.features.case === 'nom') {
      if (
        (pr.features.person ?? 3) !== v.features.person ||
        pr.features.number !== v.features.number
      )
        return { fail: 'subject_verb_agreement' };
      (pr === r ? res.cur : res.prev).push(R('subject_pronoun_agrees'));
    }
    // Verbzweitstellung
    if (isFinite(r) && !isImperative(r)) {
      const s = starts[k];
      const prefix = path.picks.slice(s, k);
      const contiguous = pos.slice(s + 1, k).every((_, j) => adjacent(s + 1 + j));
      if (k > s && contiguous && ONE_CONSTITUENT.test(prefix.map(cat).join('')))
        res.cur.push(R('verb_second'));
    }
    return res;
  }

  // Regeln über den ganzen Satz
  function finish(path) {
    const picks = path.picks;
    const reasons = path.reasons.map((x) => [...x]);
    const last = picks.at(-1);
    if (needsNoun(last)) return { fail: 'determiner_without_noun', k: picks.length - 1 };
    if (isParticle(last, 'infinitive'))
      return { fail: 'zu_without_infinitive', k: picks.length - 1 };
    if (isAttrAdj(last)) reasons.at(-1).push(R('attributive_without_noun'));
    if (isPrep(last)) reasons.at(-1).push(R('preposition_without_noun'));
    if (isParticle(last, 'intensity')) reasons.at(-1).push(R('intensity_alone'));
    const finite = picks.map((r, k) => (isFinite(r) ? k : -1)).filter((k) => k >= 0);
    // mehrere finite Verben nur, wenn sie verbunden sind (kommt bzw. ruft an; isst und trinkt)
    const linked = (a, b) =>
      picks.slice(a + 1, b).some((x) => x.pos === 'conjunction' || x.pos === 'abbreviation');
    if (!complex && finite.some((k, j) => j > 0 && !linked(finite[j - 1], k)))
      return { fail: 'one_finite_verb', k: finite[1] };
    if (finite.length === 1) reasons[finite[0]].push(R('finite_verb_present'));
    // trennbare Verben
    for (const [k, r] of picks.entries()) {
      if (isFinite(r) && r.features.separated) {
        const j = picks.findIndex(
          (x, m) => m > k && x.pos === 'verb_prefix' && x.lemma === r.lemma,
        );
        if (j < 0) return { fail: 'separable_prefix', k };
        reasons[j].push(R('separable_prefix_found'));
      }
      if (
        r.pos === 'verb_prefix' &&
        !picks.some((x, m) => m < k && isFinite(x) && x.features.separated && x.lemma === r.lemma)
      )
        return { fail: 'separable_prefix', k };
    }
    // Reflexivpronomen nur bei reflexivem Verb
    const reflexiveVerb = picks.some((x) => x.pos === 'verb' && x.entry?.reflexive);
    for (const [k, r] of picks.entries())
      if (r.pos === 'reflexive_pronoun')
        reasons[k].push(R(reflexiveVerb ? 'reflexive_with_verb' : 'reflexive_without_verb'));
    // Infinitiv und Partizip brauchen ein passendes Hilfs-/Modalverb oder „zu“
    const aux = picks.filter(isFinite);
    for (const [k, r] of picks.entries()) {
      const kind = r.pos === 'verb' ? r.features.kind : null;
      if (kind !== 'infinitive' && kind !== 'participle2') continue;
      const ok =
        kind === 'infinitive'
          ? aux.some((a) => a.type === 'modal' || a.lemma === 'werden') ||
            isParticle(picks[k - 1] ?? {}, 'infinitive')
          : aux.some((a) => ['haben', 'sein', 'werden'].includes(a.lemma));
      reasons[k].push(R(ok ? 'nonfinite_with_auxiliary' : 'nonfinite_alone'));
      // rechte Satzklammer: danach nur noch Verbteile
      if (picks.slice(k + 1).some((x) => x.pos !== 'verb' && x.pos !== 'verb_prefix'))
        reasons[k].push(R('nonfinite_not_at_end'));
    }
    const score = reasons.flat().reduce((s, x) => s + x.points, 0);
    return { picks, reasons, score };
  }

  // Strahlsuche; restrict: { k, keep: (r) => bool } beschränkt ein Wort auf bestimmte Lesarten
  function search(restrict) {
    let paths = [{ picks: [], reasons: [], score: 0 }];
    const fails = [];
    for (let k = 0; k < pos.length; k++) {
      const next = [];
      for (const path of paths)
        for (const r of pos[k].readings) {
          if (restrict && restrict.k === k && !restrict.keep(r)) continue;
          const u = unary(k, r);
          if (u.fail) {
            fails.push({ k, rule: u.fail });
            continue;
          }
          const b = binary(k, path, r);
          if (b.fail) {
            fails.push({ k, rule: b.fail });
            continue;
          }
          const reasons = [...path.reasons];
          if (b.prev.length) reasons[k - 1] = [...reasons[k - 1], ...b.prev];
          reasons.push([...u, ...b.cur]);
          const score = reasons.flat().reduce((s, x) => s + x.points, 0);
          next.push({ picks: [...path.picks, r], reasons, score });
        }
      next.sort((a, b) => b.score - a.score);
      paths = next.slice(0, beam);
      if (!paths.length) break;
    }
    const done = [];
    for (const p of paths) {
      const f = finish(p);
      if (f.fail) fails.push({ k: f.k, rule: f.fail });
      else done.push(f);
    }
    done.sort((a, b) => b.score - a.score);
    return { done, fails };
  }

  const key = (r) => `${r.lemma}|${r.pos}`;
  const signature = (p) => p.picks.map(key).join(' ');
  const { done, fails } = search();
  if (!done.length) {
    // häufigste verletzte harte Regeln als Begründung (höchstens drei)
    const counts = {};
    for (const f of fails) counts[f.rule] = (counts[f.rule] ?? 0) + 1;
    const top = Object.entries(counts)
      .sort((a, b) => b[1] - a[1])
      .slice(0, 3)
      .map(([rule]) => R(rule));
    return {
      tags: null,
      total: null,
      notes: [
        reason(
          'Keine Kombination der Lesarten erfüllt alle harten Regeln.',
          'lesarten#harte-regeln',
        ),
        ...top.map((x) => reason(`Verletzt: ${x.text}.`, x.help)),
      ],
    };
  }

  const best = done[0];
  const second = done.find((p) => signature(p) !== signature(best));
  const margin = second ? best.score - second.score : null;
  const uncertain = margin !== null && margin <= (data.uncertainMargin ?? 1);

  const tags = pos.map((p, k) => {
    const r = best.picks[k];
    const points = best.reasons[k].reduce((s, x) => s + x.points, 0);
    // gleich gute Kombinationen mit anderen Merkmalen derselben Lesart (z. B. Nominativ/Akkusativ)
    const open = [
      ...new Set(
        done
          .filter((d) => d.score === best.score && key(d.picks[k]) === key(r))
          .map((d) => JSON.stringify(d.picks[k].features)),
      ),
    ]
      .map((f) => JSON.parse(f))
      .filter((f) => JSON.stringify(f) !== JSON.stringify(r.features));
    // Alternativen: andere Lesarten (Lemma + Wortart) mit bestem Ergebnis oder Ausschlussgrund
    const groups = [...new Set(p.readings.map(key))].filter((g) => g !== key(r));
    const alternatives = groups.map((g) => {
      const sample = p.readings.find((x) => key(x) === g);
      const res = search({ k, keep: (x) => key(x) === g });
      const alt = res.done[0];
      if (alt) {
        const altPoints = alt.reasons[k].reduce((s, x) => s + x.points, 0);
        return {
          lemma: sample.lemma,
          pos: sample.pos,
          type: sample.type,
          features: alt.picks[k].features,
          points: altPoints,
          total: alt.score,
          reasons: alt.reasons[k].map(plain),
        };
      }
      const counts = {};
      for (const f of res.fails) counts[f.rule] = (counts[f.rule] ?? 0) + 1;
      const rule = Object.entries(counts).sort((a, b) => b[1] - a[1])[0]?.[0];
      return {
        lemma: sample.lemma,
        pos: sample.pos,
        type: sample.type,
        excluded: rule ? plain(R(rule)) : null,
      };
    });
    return {
      lemma: r.lemma,
      pos: r.pos,
      type: r.type,
      features: r.features,
      points,
      reasons: best.reasons[k].map(plain),
      open,
      alternatives,
    };
  });
  return { tags, total: best.score, margin, uncertain };
}

const plain = (x) => ({ text: x.text, points: x.points, help: x.help, rule: x.rule });
