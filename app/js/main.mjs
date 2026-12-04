// Start: Chat mit Analyse. Daten (Wörterbuch, Verlauf) liegen in IndexedDB.
import { openStorage, refreshAnalyses, requestPersistence } from './core/storage.mjs';
import { exportData, exportTestSentences, importData, parseImport } from './core/transfer.mjs';
import { ANALYSIS_VERSION, analyzeText } from './logic/analyze.mjs';
import { createLanguage } from './logic/language.mjs';

const { createApp } = Vue;
const db = openStorage();

function download(name, data) {
  const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = name;
  a.click();
  URL.revokeObjectURL(a.href);
}

const loadJson = (path) => fetch(path).then((r) => r.json());
let lang = createLanguage();
let lexicon = [];
const analyze = (text) => analyzeText(text, lang, lexicon);

const STATUS_ICONS = { ok: '✅', error: '❌', unsupported: '⏸️' };
const WORD_TYPES = {
  word: 'Wort',
  number: 'Zahl',
  abbreviation: 'Abkürzung',
  punctuation: 'Satzzeichen',
};

const today = () => new Date().toISOString().slice(0, 10);

const App = {
  template: /*html*/ `
    <header class="bar">
      <strong>Computerlinguistik</strong>
      <button type="button" @click="menu = !menu" :aria-expanded="menu">Menü</button>
    </header>
    <nav v-if="menu" class="menu">
      <button type="button" @click="exportAll">Daten exportieren</button>
      <label class="button">Daten importieren
        <input type="file" accept=".json,application/json" @change="importAll" hidden />
      </label>
      <button type="button" @click="exportTests">Vorgemerkte Testsätze exportieren ({{ candidates }})</button>
    </nav>
    <p v-if="message" class="message" role="status">{{ message }}</p>
    <main class="chat" data-test="chat" ref="chat">
      <p v-if="!messages.length" class="hint">Sätze eingeben – Aussagen, Fragen, Ausrufe oder Aufforderungen.</p>
      <article v-for="m in messages" :key="m.id" class="msg">
        <p class="text">{{ m.text }}</p>
        <section class="analysis" aria-label="Analyse">
          <div v-for="(s, i) in m.analysis.sentences" :key="i" class="sentence">
            <p class="sentence-text">{{ s.text }}</p>
            <p class="status" :class="'status-' + s.status.value" data-test="status">
              <span aria-hidden="true">{{ icons[s.status.value] }}</span> {{ s.status.label }}
            </p>
            <ul v-if="s.status.reasons.length" class="reasons">
              <li v-for="r in s.status.reasons">{{ r }}</li>
            </ul>
            <details v-if="s.mood" class="mood">
              <summary>Satzart: <strong data-test="mood">{{ s.mood.label }}</strong></summary>
              <ul class="reasons"><li v-for="r in s.mood.reasons">{{ r }}</li></ul>
            </details>
            <details class="words">
              <summary>Wörter ({{ s.words.length }})</summary>
              <ul class="word-list">
                <li v-for="w in s.words" :class="'word word-' + w.type">
                  <span class="word-text">{{ w.text }}</span>
                  <span class="word-type">{{ wordTypes[w.type] }}</span>
                </li>
              </ul>
            </details>
            <p v-for="n in s.notes" class="note">ℹ️ {{ n }}</p>
          </div>
        </section>
        <label class="candidate">
          <input type="checkbox" :checked="m.testCandidate" @change="toggleCandidate(m)" />
          Als Testsatz vormerken
        </label>
      </article>
    </main>
    <form class="input" @submit.prevent="send">
      <textarea v-model="draft" rows="2" aria-label="Text eingeben" placeholder="Text eingeben …"
        @keydown.enter.exact.prevent="send"></textarea>
      <button type="submit" :disabled="!draft.trim()">Senden</button>
    </form>`,
  data() {
    return {
      messages: [],
      draft: '',
      menu: false,
      message: '',
      icons: STATUS_ICONS,
      wordTypes: WORD_TYPES,
    };
  },
  computed: {
    candidates() {
      return this.messages.filter((m) => m.testCandidate).length;
    },
  },
  async mounted() {
    requestPersistence();
    const [basics, rules] = await Promise.all([
      loadJson('data/grundwortschatz.json'),
      loadJson('data/satzregeln.json'),
    ]);
    lang = createLanguage({ basics, rules });
    lexicon = await db.lexicon.toArray();
    await refreshAnalyses(db, analyze, ANALYSIS_VERSION);
    await this.load();
  },
  methods: {
    async load() {
      this.messages = await db.messages.orderBy('id').toArray();
      this.$nextTick(() => this.$refs.chat?.scrollTo(0, this.$refs.chat.scrollHeight));
    },
    async send() {
      const text = this.draft.trim();
      if (!text) return;
      await db.messages.add({
        text,
        createdAt: new Date().toISOString(),
        analysis: analyze(text),
        testCandidate: false,
      });
      this.draft = '';
      await this.load();
    },
    async toggleCandidate(m) {
      await db.messages.update(m.id, { testCandidate: !m.testCandidate });
      await this.load();
    },
    async exportAll() {
      download(`computerlinguistik-${today()}.cl.json`, await exportData(db));
      this.message = 'Daten exportiert.';
    },
    async importAll(e) {
      const file = e.target.files[0];
      e.target.value = '';
      if (!file) return;
      try {
        const data = parseImport(await file.text());
        if (!confirm('Alle vorhandenen Daten werden durch die Datei ersetzt. Fortfahren?')) return;
        await importData(db, data);
        lexicon = await db.lexicon.toArray();
        await refreshAnalyses(db, analyze, ANALYSIS_VERSION);
        await this.load();
        this.message = 'Daten importiert.';
      } catch (err) {
        this.message = err.message;
      }
    },
    exportTests() {
      download(`testsaetze-${today()}.json`, exportTestSentences(this.messages));
      this.message =
        'Testsätze exportiert. Datei an Claude geben, um sie in test/korpus/ aufzunehmen.';
    },
  },
};

createApp(App).mount('#app');

if ('serviceWorker' in navigator && location.hostname !== '127.0.0.1') {
  navigator.serviceWorker.register('sw.js').catch(() => {});
}
