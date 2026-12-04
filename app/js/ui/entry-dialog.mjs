// Eintragsdialog: neues Wort ins Wörterbuch aufnehmen oder Eintrag bearbeiten.
// Bei einem unbekannten Wort: Vorschläge (Wortart, Grundform, Angaben), Auswahl der vorliegenden
// Form und Formvorschau. Gespeichert wird nur, wenn die Angaben das Wort auch erzeugen.
import {
  OPEN_POS,
  matchingForms,
  normalizeEntry,
  suggestEntries,
  validateEntry,
} from '../logic/lexicon.mjs';
import { compactFeatures } from '../logic/features.mjs';
import { generateForms, suggestAdjective, suggestWeakVerb } from '../logic/morphology.mjs';
import { ADVERB_TYPES, POS_LABELS, describeFeatures, formTables } from './labels.mjs';

const EMPTY = {
  lemma: '',
  pos: 'noun',
  class: '',
  note: '',
  variants: '',
  // Nomen
  gender: '',
  genitive: '',
  plural: '',
  proper: false,
  number: '',
  // Verb
  present3: '',
  preterite: '',
  participle: '',
  auxiliary: 'haben',
  prefix: '',
  reflexive: false,
  subjunctive2: '',
  valency: [[]],
  // Adjektiv
  comparative: '',
  superlative: '',
  attributiveStem: '',
  comparable: true,
  indeclinable: false,
  use: '',
  // Adverb
  type: 'manner',
};

// Eintrag → Formularwerte (Superlativ als „am …sten“, Listen als Text)
function toDraft(entry) {
  const d = { ...EMPTY, ...entry };
  if (entry.pos === 'adjective' && entry.superlative) d.superlative = `am ${entry.superlative}en`;
  if (Array.isArray(entry.variants)) d.variants = entry.variants.join(', ');
  d.valency = (entry.valency ?? [[]]).map((p) => [...p]);
  d.comparable = entry.comparable !== false;
  return d;
}

export const EntryDialog = {
  props: {
    word: { type: String, default: '' }, // unbekanntes Wort aus dem Satz (leer: freier Eintrag)
    sentenceStart: Boolean,
    entry: { type: Object, default: null }, // vorhandener Eintrag zum Bearbeiten
    lang: { type: Object, required: true },
    classes: { type: Array, default: () => [] },
  },
  emits: ['save', 'cancel'],
  data() {
    const suggestions =
      this.word && !this.entry
        ? suggestEntries(this.lang, this.word, { sentenceStart: this.sentenceStart })
        : [];
    const first = suggestions.find((s) => s.kind === 'new');
    return {
      suggestions,
      chosen: this.entry ? -1 : suggestions.indexOf(first),
      draft: toDraft(this.entry ?? first?.entry ?? { pos: 'noun', lemma: this.word }),
      formIndex: 0,
      extraFor: null, // vorhandener Eintrag, zu dem das Wort als Zusatzform gespeichert wird
      extraFeatures: '',
      posLabels: POS_LABELS,
      openPos: OPEN_POS,
      adverbTypes: ADVERB_TYPES,
    };
  },
  computed: {
    normalized() {
      const e = normalizeEntry(this.draft);
      if (e.pos !== 'verb')
        for (const k of [
          'present3',
          'preterite',
          'participle',
          'auxiliary',
          'prefix',
          'reflexive',
          'subjunctive2',
          'valency',
        ])
          delete e[k];
      if (e.pos !== 'noun')
        for (const k of ['gender', 'genitive', 'plural', 'proper', 'number']) delete e[k];
      if (e.pos !== 'adjective')
        for (const k of [
          'comparative',
          'superlative',
          'attributiveStem',
          'comparable',
          'indeclinable',
          'use',
        ])
          delete e[k];
      if (e.pos === 'adjective' && this.draft.comparable === false) e.comparable = false;
      else delete e.comparable;
      if (e.pos !== 'adverb') delete e.type;
      return e;
    },
    missing() {
      return validateEntry(this.normalized);
    },
    matches() {
      if (!this.word || this.missing.length) return [];
      try {
        return matchingForms(this.normalized, this.word);
      } catch {
        return [];
      }
    },
    tables() {
      return this.missing.length ? [] : formTables(this.normalized);
    },
    canSave() {
      return !this.missing.length && (!this.word || this.matches.length > 0);
    },
    extras() {
      return this.suggestions.filter((s) => s.kind === 'extra');
    },
    // Merkmalssätze des vorhandenen Eintrags zur Auswahl für die Zusatzform
    extraOptions() {
      if (!this.extraFor) return [];
      const seen = new Map();
      for (const { features } of generateForms(this.extraFor)) {
        const code = compactFeatures(features);
        if (!seen.has(code)) seen.set(code, describeFeatures(features));
      }
      return [...seen].map(([code, label]) => ({ code, label }));
    },
  },
  methods: {
    describe: describeFeatures,
    choose(i) {
      this.chosen = i;
      this.draft = toDraft(this.suggestions[i].entry);
      this.formIndex = 0;
    },
    suggestVerb() {
      Object.assign(this.draft, suggestWeakVerb(this.draft.lemma, this.draft.prefix));
    },
    suggestAdj() {
      const s = suggestAdjective(this.draft.lemma);
      this.draft.comparative = s.comparative;
      this.draft.superlative = `am ${s.superlative}en`;
    },
    toggleObject(pattern, obj) {
      const i = pattern.indexOf(obj);
      if (i >= 0) pattern.splice(i, 1);
      else pattern.push(obj);
    },
    prepOf(pattern) {
      return (pattern.find((x) => x.startsWith('prep:')) ?? '').slice(5);
    },
    setPrep(pattern, value) {
      const i = pattern.findIndex((x) => x.startsWith('prep:'));
      if (i >= 0) pattern.splice(i, 1);
      if (value.trim()) pattern.push('prep:' + value.trim());
    },
    saveExtra() {
      // Unbekannte Form als Zusatzform zum vorhandenen Eintrag (z. B. „Hunds“ neben „Hundes“)
      const e = this.extraFor;
      const list = [...(e.extraForms?.[this.word] ?? []), this.extraFeatures];
      this.$emit('save', { ...e, extraForms: { ...e.extraForms, [this.word]: list } });
    },
    save() {
      const e = { ...this.normalized };
      if (this.entry?.id) e.id = this.entry.id;
      if (this.entry?.extraForms) e.extraForms = this.entry.extraForms;
      this.$emit('save', e);
    },
  },
  template: /*html*/ `
    <div class="dialog-backdrop" @click.self="$emit('cancel')">
      <form class="dialog" role="dialog" aria-modal="true" aria-labelledby="entry-title" @submit.prevent="save" data-test="entry-dialog">
        <h2 id="entry-title">{{ entry ? 'Eintrag bearbeiten' : word ? 'Unbekanntes Wort „' + word + '“' : 'Neuer Eintrag' }}</h2>

        <section v-if="suggestions.length" class="suggestions">
          <p class="hint">Vorschläge (aus Endungen erraten – bitte prüfen):</p>
          <div class="chips">
            <button v-for="(s, i) in suggestions" type="button" v-show="s.kind === 'new'"
              :class="{ active: chosen === i }" @click="choose(i)">
              {{ posLabels[s.entry.pos] }}: {{ s.entry.lemma }}
            </button>
          </div>
          <p v-for="s in extras" class="hint">
            Vielleicht eine weitere Form von „{{ s.entry.lemma }}“ ({{ posLabels[s.entry.pos] }}):
            <button type="button" @click="extraFor = s.entry; extraFeatures = ''">als Form von {{ s.entry.lemma }} eintragen</button>
          </p>
        </section>

        <section v-if="extraFor" class="extra-form">
          <label>„{{ word }}“ ist bei „{{ extraFor.lemma }}“ die Form:
            <select v-model="extraFeatures">
              <option value="">–</option>
              <option v-for="o in extraOptions" :value="o.code">{{ o.label }}</option>
            </select>
          </label>
          <div class="actions">
            <button type="button" @click="extraFor = null">Zurück</button>
            <button type="button" class="primary" :disabled="!extraFeatures" @click="saveExtra">Als Form speichern</button>
          </div>
        </section>

        <div v-show="!extraFor" class="fields">
          <label>Wortart
            <select v-model="draft.pos">
              <option v-for="p in openPos" :value="p">{{ posLabels[p] }}</option>
            </select>
          </label>
          <label>Grundform (Lemma)<input v-model="draft.lemma" required /></label>

          <template v-if="draft.pos === 'noun'">
            <label>Genus
              <select v-model="draft.gender" required>
                <option value="">–</option><option value="m">der (maskulin)</option>
                <option value="f">die (feminin)</option><option value="n">das (neutrum)</option>
              </select>
            </label>
            <label>Genitiv Singular <small>(des …)</small><input v-model="draft.genitive" :disabled="draft.number === 'pl_only'" /></label>
            <label>Nominativ Plural <small>(die …)</small><input v-model="draft.plural" :disabled="draft.number === 'sg_only'" /></label>
            <label>Zahl
              <select v-model="draft.number">
                <option value="">Singular und Plural</option><option value="sg_only">nur Singular</option><option value="pl_only">nur Plural</option>
              </select>
            </label>
            <label class="check"><input type="checkbox" v-model="draft.proper" /> Eigenname</label>
          </template>

          <template v-if="draft.pos === 'verb'">
            <label>Trennbare Vorsilbe <small>(an|rufen → an)</small><input v-model="draft.prefix" /></label>
            <label>3. Person Singular Präsens <small>(er …)</small><input v-model="draft.present3" /></label>
            <label>Präteritum <small>(er …)</small><input v-model="draft.preterite" /></label>
            <label>Partizip II <small>(hat …)</small><input v-model="draft.participle" /></label>
            <button type="button" @click="suggestVerb">Stammformen als schwaches Verb vorschlagen</button>
            <label>Konjunktiv II <small>(nur wenn unregelmäßig, z. B. kennte)</small><input v-model="draft.subjunctive2" /></label>
            <label>Hilfsverb
              <select v-model="draft.auxiliary"><option value="haben">haben</option><option value="sein">sein</option></select>
            </label>
            <label class="check"><input type="checkbox" v-model="draft.reflexive" /> reflexiv (sich …)</label>
            <fieldset class="valency">
              <legend>Valenz: Ergänzungen neben dem Subjekt</legend>
              <div v-for="(p, i) in draft.valency" class="pattern">
                <span>Muster {{ i + 1 }}:</span>
                <label class="check"><input type="checkbox" :checked="p.includes('acc')" @change="toggleObject(p, 'acc')" /> Akkusativ</label>
                <label class="check"><input type="checkbox" :checked="p.includes('dat')" @change="toggleObject(p, 'dat')" /> Dativ</label>
                <label class="check"><input type="checkbox" :checked="p.includes('gen')" @change="toggleObject(p, 'gen')" /> Genitiv</label>
                <label>Präposition <input :value="prepOf(p)" @input="setPrep(p, $event.target.value)" size="6" /></label>
                <button v-if="draft.valency.length > 1" type="button" @click="draft.valency.splice(i, 1)">entfernen</button>
              </div>
              <button type="button" @click="draft.valency.push([])">weiteres Muster</button>
            </fieldset>
          </template>

          <template v-if="draft.pos === 'adjective'">
            <label class="check"><input type="checkbox" v-model="draft.indeclinable" /> unveränderlich (lila, rosa)</label>
            <label class="check"><input type="checkbox" v-model="draft.comparable" /> steigerbar</label>
            <template v-if="draft.comparable && !draft.indeclinable">
              <label>Komparativ<input v-model="draft.comparative" /></label>
              <label>Superlativ <small>(am …)</small><input v-model="draft.superlative" /></label>
              <button type="button" @click="suggestAdj">Steigerung vorschlagen</button>
            </template>
            <label>Stamm vor Endung <small>(nur wenn abweichend, z. B. hoh)</small><input v-model="draft.attributiveStem" /></label>
            <label>Verwendung
              <select v-model="draft.use">
                <option value="">prädikativ und attributiv</option>
                <option value="predicative_only">nur prädikativ</option>
                <option value="attributive_only">nur attributiv</option>
              </select>
            </label>
          </template>

          <label v-if="draft.pos === 'adverb'">Art
            <select v-model="draft.type"><option v-for="(l, k) in adverbTypes" :value="k">{{ l }}</option></select>
          </label>

          <label>Bedeutungsklasse
            <select v-model="draft.class">
              <option value="">–</option>
              <option v-for="c in classes" :value="c.id">{{ c.label }}</option>
            </select>
          </label>
          <label>Andere Schreibweisen <small>(optional, mit Komma)</small><input v-model="draft.variants" /></label>
          <label>Erklärung <small>(optional)</small><textarea v-model="draft.note" rows="2"></textarea></label>
        </div>

        <template v-if="!extraFor">
        <p v-if="missing.length" class="hint" data-test="missing">Noch anzugeben: {{ missing.join(', ') }}</p>
        <section v-else-if="word" class="form-choice">
          <template v-if="matches.length">
            <label>„{{ word }}“ ist hier:
              <select v-model.number="formIndex" data-test="form-choice">
                <option v-for="(m, i) in matches" :value="i">{{ describe(m.features) }}</option>
              </select>
            </label>
          </template>
          <p v-else class="problem" role="alert">Aus diesen Angaben entsteht die Form „{{ word }}“ nicht – Angaben prüfen.</p>
        </section>

        <details v-if="tables.length" class="preview" open>
          <summary>Formvorschau</summary>
          <table v-for="t in tables" class="forms">
            <caption>{{ t.title }}</caption>
            <thead><tr><th v-for="c in t.columns">{{ c }}</th></tr></thead>
            <tbody><tr v-for="r in t.rows"><th>{{ r[0] }}</th><td v-for="c in r.slice(1)" :class="{ hit: word && c.split(', ').includes(word) }">{{ c }}</td></tr></tbody>
          </table>
        </details>

        <div class="actions">
          <button type="button" @click="$emit('cancel')">Abbrechen</button>
          <button type="submit" class="primary" :disabled="!canSave">Speichern</button>
        </div>
        </template>
        <p class="hint"><a href="#hilfe/woerterbuch">Hilfe zum Eintragen</a></p>
      </form>
    </div>`,
};
