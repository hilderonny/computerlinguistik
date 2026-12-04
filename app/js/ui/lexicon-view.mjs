// Wörterbuch-Ansicht: eigene Einträge suchen, bearbeiten, löschen, neu anlegen
import { nounShorthand } from '../logic/lexicon.mjs';
import { ADVERB_TYPES, POS_LABELS } from './labels.mjs';

// Kurzangaben je Wortart: „der Brunnen, -s, -“, „gibt – gab – gegeben“
export function entrySummary(e) {
  if (e.pos === 'noun') return nounShorthand(e) + (e.proper ? ' (Eigenname)' : '');
  if (e.pos === 'verb') {
    const sep = e.prefix ? ` (trennbar: ${e.prefix})` : '';
    return `${e.present3} – ${e.preterite} – ${e.participle}, mit ${e.auxiliary}${sep}`;
  }
  if (e.pos === 'adjective')
    return e.indeclinable
      ? 'unveränderlich'
      : e.comparable === false
        ? 'nicht steigerbar'
        : [e.comparative, e.superlative && `am ${e.superlative}en`].filter(Boolean).join(' – ');
  if (e.pos === 'adverb') return ADVERB_TYPES[e.type] ?? '';
  return '';
}

export const LexiconView = {
  props: { entries: { type: Array, required: true }, classes: { type: Array, default: () => [] } },
  emits: ['edit', 'remove', 'create'],
  data() {
    return { query: '', posLabels: POS_LABELS };
  },
  computed: {
    filtered() {
      const q = this.query.trim().toLocaleLowerCase('de');
      return [...this.entries]
        .filter((e) => !q || e.lemma.toLocaleLowerCase('de').includes(q))
        .sort((a, b) => a.lemma.localeCompare(b.lemma, 'de'));
    },
  },
  methods: {
    summary: entrySummary,
    classLabel(id) {
      return this.classes.find((c) => c.id === id)?.label ?? '';
    },
  },
  template: /*html*/ `
    <section class="lexicon" data-test="lexicon">
      <nav class="help-nav"><a href="#">← Zurück zum Chat</a><a href="#hilfe/woerterbuch">Hilfe</a></nav>
      <h1>Wörterbuch</h1>
      <p class="hint">{{ entries.length }} eigene Einträge. Wörter des Grundwortschatzes (Artikel, Pronomen, Präpositionen …) sind fest eingebaut.</p>
      <div class="toolbar">
        <input v-model="query" type="search" placeholder="Suchen …" aria-label="Wörterbuch durchsuchen" />
        <button type="button" @click="$emit('create')">Neuer Eintrag</button>
      </div>
      <ul class="entries">
        <li v-for="e in filtered" :key="e.id" class="entry">
          <div>
            <strong>{{ e.lemma }}</strong> <span class="tag">{{ posLabels[e.pos] }}</span>
            <span v-if="e.class" class="tag">{{ classLabel(e.class) }}</span>
            <div class="hint">{{ summary(e) }}</div>
            <div v-if="e.extraForms" class="hint">Zusatzformen: {{ Object.keys(e.extraForms).join(', ') }}</div>
            <div v-if="e.note" class="hint">{{ e.note }}</div>
          </div>
          <div class="entry-actions">
            <button type="button" @click="$emit('edit', e)">Bearbeiten</button>
            <button type="button" @click="$emit('remove', e)">Löschen</button>
          </div>
        </li>
      </ul>
      <p v-if="!filtered.length" class="hint">Keine Einträge gefunden.</p>
    </section>`,
};
