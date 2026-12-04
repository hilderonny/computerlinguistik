// Stufe 2a: Formerzeugung (Flexion). Aus einem Wörterbucheintrag (Lemma + wenige Angaben) entstehen
// alle Wortformen mit Merkmalen: generateForms(entry) → [{ form, features }].
// Eintragsfelder: siehe docs/konzept/02-woerterbuch.md. Unregelmäßiges über entry.overrides
// ({ Merkmale: Form }, Merkmale in Kurzschreibweise wie „pres ind 1 sg“, siehe features.mjs).
import { featureKey, parseFeatures } from './features.mjs';

export { featureKey };

const CASES = ['nom', 'gen', 'dat', 'acc'];
const PERSONS = [
  [1, 'sg'],
  [2, 'sg'],
  [3, 'sg'],
  [1, 'pl'],
  [2, 'pl'],
  [3, 'pl'],
];

// Umlaut im letzten Vokal: gab → gäb, fuhr → führ, kauf → käuf; ie/ei/i/e bleiben
export function umlaut(s) {
  const m = /(au|aa|oo|[aou])([^aeiouäöü]*)$/i.exec(s);
  if (!m) return s;
  // Teil eines Doppellauts (eu, ei-…): kein Umlaut
  if (m[1].length === 1 && /[ei]/i.test(s[m.index - 1] ?? '')) return s;
  const map = { au: 'äu', aa: 'ä', oo: 'ö', a: 'ä', o: 'ö', u: 'ü' };
  const low = m[1].toLowerCase();
  const rep = m[1][0] === low[0] ? map[low] : map[low][0].toUpperCase() + map[low].slice(1);
  return s.slice(0, m.index) + rep + m[2];
}

// ---------------------------------------------------------------- Nomen

// entry: { lemma, gender: m|f|n, genitive, plural, number?: sg_only|pl_only }
export function nounForms(entry) {
  const { lemma, gender, genitive = lemma, plural } = entry;
  const out = [];
  const add = (form, c, number) => out.push({ form, features: { case: c, number } });
  if (entry.number !== 'pl_only') {
    // n-Deklination (Junge, Jungen) und gemischte (Name, Namens; Herz, Herzens)
    const weak = gender === 'm' && (genitive === lemma + 'n' || genitive === lemma + 'en');
    const mixed =
      /(e?n)s$/.test(genitive) &&
      genitive.slice(0, -1).startsWith(lemma) &&
      genitive !== lemma + 's';
    const dat = weak ? genitive : mixed ? genitive.slice(0, -1) : lemma;
    const acc = weak || (mixed && gender === 'm') ? dat : lemma;
    add(lemma, 'nom', 'sg');
    add(genitive, 'gen', 'sg');
    add(dat, 'dat', 'sg');
    add(acc, 'acc', 'sg');
  }
  if (entry.number !== 'sg_only' && plural) {
    const datPl = /[ns]$/.test(plural) ? plural : plural + 'n';
    for (const c of CASES) add(c === 'dat' ? datPl : plural, c, 'pl');
  }
  return applyOverrides(out, entry);
}

// ---------------------------------------------------------------- Verben

const INSEPARABLE = /^(be|ge|er|ver|zer|ent|emp|miss|hinter|über|unter|wider)/;

// Stamm aus Infinitiv: geben → geb, lächeln → lächel, tun → tu
export const verbStem = (inf) =>
  /[^e]en$/.test(inf) || inf.endsWith('een') ? inf.slice(0, -2) : inf.slice(0, -1);

// e-Einschub: arbeit-e-t, red-e-t, atm-e-t, rechn-e-t (nicht: lern-t, komm-t, filmt)
const needsE = (stem) => /[td]$/.test(stem) || /[^aeiouäöülrhmn][mn]$/.test(stem);

// Vorschlag der Stammformen für ein schwaches Verb
export function suggestWeakVerb(lemma, prefix = '') {
  const base = lemma.slice(prefix.length);
  const stem = verbStem(base);
  const e = needsE(stem) ? 'e' : '';
  const ge = INSEPARABLE.test(base) || base.endsWith('ieren') ? '' : 'ge';
  return {
    present3: stem + e + 't',
    preterite: stem + e + 'te',
    participle: prefix + ge + stem + e + 't',
  };
}

// entry: { lemma, present3, preterite, participle, prefix?, subjunctive2?, overrides? }
// present3/preterite ohne abgetrennte Vorsilbe („ruft“, „rief“), participle vollständig („angerufen“)
export function verbForms(entry) {
  const prefix = entry.prefix ?? '';
  const inf = entry.lemma.slice(prefix.length);
  const stem = verbStem(inf);
  const { present3, preterite } = entry;
  const elEr = /e[lr]$/.test(stem) && inf.endsWith('n') && !inf.endsWith('en');
  const finite = [];
  const add = (form, f) => finite.push({ form, features: f });

  // Präsens
  const eMode = !elEr && present3 === stem + 'et';
  // Präteritopräsentien (kann, muss, weiß): 3. Person ohne -t, 1. Person gleich
  const bare = !present3.endsWith('t');
  let s2 = eMode ? stem : present3.slice(0, -1);
  if (bare || (!eMode && /t$/.test(stem))) s2 = present3; // hält, gilt, rät, tritt
  const sibilant = (s) => /(s|ß|z|x)$/.test(s);
  const ich = bare ? present3 : elEr && stem.endsWith('el') ? stem.slice(0, -2) + 'le' : stem + 'e';
  const du = eMode ? stem + 'est' : s2 + (sibilant(s2) ? 't' : 'st');
  const ihr = stem + (needsE(stem) && !elEr ? 'et' : 't');
  const present = [ich, du, present3, inf, ihr, inf];

  // Präteritum
  const weakPret = preterite.endsWith('te');
  const pret = weakPret
    ? [preterite, preterite + 'st', preterite, preterite + 'n', preterite + 't', preterite + 'n']
    : [
        preterite,
        preterite + (sibilant(preterite) ? 'est' : 'st'),
        preterite,
        preterite + (preterite.endsWith('e') ? 'n' : 'en'),
        preterite + (/[td]$/.test(preterite) ? 'et' : 't'),
        preterite + (preterite.endsWith('e') ? 'n' : 'en'),
      ];

  // Konjunktiv I und II
  const k1du = elEr ? stem + 'st' : stem + 'est';
  const k1ihr = elEr ? stem + 't' : stem + 'et';
  const k1i = elEr && stem.endsWith('el') ? stem.slice(0, -2) + 'le' : stem + 'e';
  const k1 = [k1i, k1du, k1i, inf, k1ihr, inf];
  let k2;
  const regularWeak = weakPret && (preterite === stem + 'te' || preterite === stem + 'ete');
  if (entry.subjunctive2) k2 = eEndings(entry.subjunctive2.replace(/e$/, ''));
  else if (regularWeak) k2 = pret;
  else if (weakPret) k2 = eEndings(umlaut(preterite.slice(0, -1)));
  else k2 = eEndings(umlaut(preterite));

  PERSONS.forEach(([person, number], i) => {
    add(present[i], { tense: 'present', mood: 'indicative', person, number });
    add(pret[i], { tense: 'preterite', mood: 'indicative', person, number });
    add(k1[i], { tense: 'present', mood: 'subjunctive1', person, number });
    add(k2[i], { tense: 'preterite', mood: 'subjunctive2', person, number });
  });

  // Imperativ: e → i(e) bleibt (gib, lies), sonst Stamm mit/ohne -e
  const eToI = s2 !== stem && !/[äöü]/.test(s2) && /i/.test(s2) && /e/.test(stem);
  const impSg = eToI
    ? [s2]
    : elEr
      ? [ich]
      : needsE(stem) && weakPret
        ? [stem + 'e']
        : [stem, stem + 'e'];
  if (entry.imperative !== false) {
    for (const f of impSg) add(f, { mood: 'imperative', number: 'sg' });
    add(ihr, { mood: 'imperative', number: 'pl' });
    add(inf, { mood: 'imperative', polite: true });
  }

  const out = [];
  for (const { form, features } of finite) {
    const f = { kind: 'finite', ...features };
    if (!prefix) out.push({ form, features: f });
    else {
      // Hauptsatz: Vorsilbe abgetrennt („ruft … an“); Nebensatz: zusammen („anruft“)
      out.push({ form, features: { ...f, separated: true } });
      if (features.mood !== 'imperative')
        out.push({ form: prefix + form, features: { ...f, separated: false } });
    }
  }
  out.push({ form: entry.lemma, features: { kind: 'infinitive' } });
  if (prefix) out.push({ form: prefix + 'zu' + inf, features: { kind: 'zu_infinitive' } });
  const p1 = /[^e]n$/.test(inf) && !elEr ? prefix + stem + 'end' : entry.lemma + 'd'; // tuend
  out.push({ form: p1, features: { kind: 'participle1' } });
  out.push({ form: entry.participle, features: { kind: 'participle2' } });
  return applyOverrides(out, entry);
}

const eEndings = (s) => [s + 'e', s + 'est', s + 'e', s + 'en', s + 'et', s + 'en'];

// ---------------------------------------------------------------- Adjektive

// Endungen: [Deklination][Kasus] = [m, f, n, pl]
const ADJ_ENDINGS = {
  strong: {
    nom: ['er', 'e', 'es', 'e'],
    gen: ['en', 'er', 'en', 'er'],
    dat: ['em', 'er', 'em', 'en'],
    acc: ['en', 'e', 'es', 'e'],
  },
  weak: {
    nom: ['e', 'e', 'e', 'en'],
    gen: ['en', 'en', 'en', 'en'],
    dat: ['en', 'en', 'en', 'en'],
    acc: ['en', 'e', 'e', 'en'],
  },
  mixed: {
    nom: ['er', 'e', 'es', 'en'],
    gen: ['en', 'en', 'en', 'en'],
    dat: ['en', 'en', 'en', 'en'],
    acc: ['en', 'e', 'es', 'en'],
  },
};
const SLOTS = [
  ['m', 'sg'],
  ['f', 'sg'],
  ['n', 'sg'],
  [null, 'pl'],
];

// Stamm vor Endung: dunkel → dunkl, teuer → teur, leise → leis (bitter bleibt)
const attributive = (s) =>
  /el$/.test(s)
    ? s.slice(0, -2) + 'l'
    : /(au|eu)er$/.test(s)
      ? s.slice(0, -2) + 'r'
      : s.replace(/e$/, '');

export function suggestAdjective(lemma) {
  const base = lemma.replace(/e$/, '');
  const comparative = attributive(lemma) + 'er';
  const superlative = base + (/(d|t|s|ß|x|z|sch)$/.test(base) ? 'est' : 'st');
  return { comparative, superlative };
}

// entry: { lemma, comparative?, superlative? (Stamm, z. B. „ältest“), attributiveStem?,
//          comparable?: false, indeclinable?: true, use?: predicative_only|attributive_only }
export function adjectiveForms(entry) {
  // unveränderlich (lila, rosa): nur eine Form, prädikativ und attributiv
  if (entry.indeclinable) return [{ form: entry.lemma, features: { degree: 'positive' } }];
  const s = { ...suggestAdjective(entry.lemma), ...pick(entry, ['comparative', 'superlative']) };
  const degrees = [['positive', entry.attributiveStem ?? attributive(entry.lemma), entry.lemma]];
  if (entry.comparable !== false) {
    degrees.push(['comparative', s.comparative, s.comparative]);
    degrees.push(['superlative', s.superlative, null]);
  }
  const out = [];
  for (const [degree, stem, predicative] of degrees) {
    if (entry.use !== 'attributive_only') {
      if (predicative) out.push({ form: predicative, features: { degree, use: 'predicative' } });
      if (degree === 'superlative')
        out.push({ form: stem + 'en', features: { degree, use: 'predicative', am: true } });
    }
    if (entry.use === 'predicative_only') continue;
    for (const [decl, table] of Object.entries(ADJ_ENDINGS))
      for (const c of CASES)
        SLOTS.forEach(([gender, number], i) =>
          out.push({
            form: stem + table[c][i],
            features: { degree, declension: decl, case: c, ...(gender ? { gender } : {}), number },
          }),
        );
  }
  return applyOverrides(out, entry);
}

// ---------------------------------------------------------------- Allgemein

const pick = (o, keys) => Object.fromEntries(keys.filter((k) => o[k]).map((k) => [k, o[k]]));

function applyOverrides(forms, entry) {
  if (!entry.overrides) return forms;
  const o = Object.fromEntries(
    Object.entries(entry.overrides).map(([k, v]) => [featureKey(parseFeatures(k)), v]),
  );
  return forms.map((x) => {
    const k = featureKey(x.features);
    return k in o ? { form: o[k], features: x.features } : x;
  });
}

// ---------------------------------------------------------------- Begleiter (Artikelwörter)

// Endungen [m, f, n, pl] je Kasus: „ein“-Muster (ein, kein, mein …), „dieser“-Muster (dieser, jeder …)
const DET_ENDINGS = {
  ein: {
    nom: ['', 'e', '', 'e'],
    gen: ['es', 'er', 'es', 'er'],
    dat: ['em', 'er', 'em', 'en'],
    acc: ['en', 'e', '', 'e'],
  },
  dieser: {
    nom: ['er', 'e', 'es', 'e'],
    gen: ['es', 'er', 'es', 'er'],
    dat: ['em', 'er', 'em', 'en'],
    acc: ['en', 'e', 'es', 'e'],
  },
};

// entry: { lemma, declension: ein|dieser, stem? (eur- bei euer), base? (Form ohne Endung), plural?: false }
export function determinerForms(entry) {
  const table = DET_ENDINGS[entry.declension];
  const stem =
    entry.stem ?? (entry.declension === 'dieser' ? entry.lemma.replace(/er$/, '') : entry.lemma);
  const base = entry.base ?? entry.lemma;
  const out = [];
  for (const c of CASES)
    SLOTS.forEach(([gender, number], i) => {
      if (number === 'pl' && entry.plural === false) return;
      const ending = table[c][i];
      out.push({
        form: ending ? stem + ending : base,
        features: { case: c, ...(gender ? { gender } : {}), number },
      });
    });
  return out;
}

// Ausgeschriebene Formen: { Form: [Merkmale, …] } → [{ form, features }]
function listedForms(forms) {
  return Object.entries(forms).flatMap(([form, list]) =>
    (list.length ? list : ['']).map((f) => ({ form, features: parseFeatures(f) })),
  );
}

// Einstieg: alle Formen eines Eintrags; unveränderliche Wortarten nur mit Grundform
// extraForms: zusätzliche Formen wie bei forms (z. B. „Hunds“ neben „Hundes“)
export function generateForms(entry) {
  const extra = entry.extraForms ? listedForms(entry.extraForms) : [];
  return [...baseForms(entry), ...extra];
}

function baseForms(entry) {
  if (entry.forms) return listedForms(entry.forms);
  if (entry.declension) return determinerForms(entry);
  if (entry.pos === 'noun') return nounForms(entry);
  if (entry.pos === 'verb') return verbForms(entry);
  if (entry.pos === 'adjective') return adjectiveForms(entry);
  return [{ form: entry.lemma, features: {} }];
}
