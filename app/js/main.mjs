// Start: Chat mit Analyse. Daten (Wörterbuch, Verlauf) liegen in IndexedDB.
import { openStorage, refreshAnalyses, requestPersistence } from './core/storage.mjs';
import { exportData, exportTestSentences, importData, parseImport } from './core/transfer.mjs';
import { ANALYSIS_VERSION, analyzeText } from './logic/analyze.mjs';
import { createLanguage } from './logic/language.mjs';
import { helpHref, renderMarkdown } from './ui/markdown.mjs';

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

// Hilfe: Adresse #hilfe/<seite>/<abschnitt>, Seiten aus app/hilfe/<seite>.md
const helpPages = new Map();
async function loadHelp(page) {
  if (!helpPages.has(page)) {
    const res = await fetch(`hilfe/${page}.md`);
    helpPages.set(page, res.ok ? renderMarkdown(await res.text()) : null);
  }
  return helpPages.get(page);
}
function parseHash() {
  const m = /^#hilfe(?:\/([\w-]+))?(?:\/(.+))?$/.exec(location.hash);
  return m ? { page: m[1] ?? 'index', anchor: m[2] ? decodeURIComponent(m[2]) : null } : null;
}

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
      <a class="button" href="#hilfe" @click="menu = false">Hilfe</a>
    </nav>
    <p v-if="message" class="message" role="status">{{ message }}</p>
    <main v-if="help" class="help" data-test="help" ref="help">
      <nav class="help-nav">
        <a href="#">← Zurück zum Chat</a>
        <a v-if="help.page !== 'index'" href="#hilfe">Übersicht</a>
        <a v-if="help.page !== 'glossar'" href="#hilfe/glossar">Glossar</a>
      </nav>
      <article v-if="help.html" class="help-page" v-html="help.html"></article>
      <p v-else class="hint">Hilfeseite „{{ help.page }}“ nicht gefunden.</p>
    </main>
    <main v-show="!help" class="chat" data-test="chat" ref="chat">
      <p v-if="!messages.length" class="hint">Sätze eingeben – Aussagen, Fragen, Ausrufe oder Aufforderungen.</p>
      <article v-for="m in messages" :key="m.id" class="msg">
        <p class="text">{{ m.text }}</p>
        <section class="analysis" aria-label="Analyse">
          <div v-for="(s, i) in m.analysis.sentences" :key="i" class="sentence">
            <p class="sentence-text">{{ s.text }}</p>
            <p class="status" :class="'status-' + s.status.value" data-test="status">
              <span aria-hidden="true">{{ icons[s.status.value] }}</span> {{ s.status.label }}
              <a class="help-link" :href="href(s.status.help)">mehr</a>
            </p>
            <ul v-if="s.status.reasons.length" class="reasons">
              <li v-for="r in s.status.reasons">{{ r.text }} <a v-if="r.help" class="help-link" :href="href(r.help)">mehr</a></li>
            </ul>
            <details v-if="s.mood" class="mood">
              <summary>Satzart: <strong data-test="mood">{{ s.mood.label }}</strong></summary>
              <ul class="reasons">
                <li v-for="r in s.mood.reasons">{{ r.text }} <a v-if="r.help" class="help-link" :href="href(r.help)">mehr</a></li>
                <li><a class="help-link" :href="href(s.mood.help)">Über diese Satzart</a></li>
              </ul>
            </details>
            <details class="words">
              <summary>Wörter ({{ s.words.length }})</summary>
              <p class="note"><a class="help-link" :href="href('satzgrenzen#zerlegung-in-wörter')">Wie Sätze in Wörter zerlegt werden</a></p>
              <ul class="word-list">
                <li v-for="w in s.words" :class="'word word-' + w.type">
                  <span class="word-text">{{ w.text }}</span>
                  <span class="word-type">{{ wordTypes[w.type] }}</span>
                </li>
              </ul>
            </details>
            <p v-for="n in s.notes" class="note">ℹ️ {{ n.text }} <a v-if="n.help" class="help-link" :href="href(n.help)">mehr</a></p>
          </div>
        </section>
        <label class="candidate">
          <input type="checkbox" :checked="m.testCandidate" @change="toggleCandidate(m)" />
          Als Testsatz vormerken
        </label>
      </article>
    </main>
    <form v-show="!help" class="input" @submit.prevent="send">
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
      help: null,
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
    window.addEventListener('hashchange', () => this.route());
    this.route();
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
    href: helpHref,
    async route() {
      const target = parseHash();
      if (!target) {
        this.help = null;
        return;
      }
      this.help = { ...target, html: await loadHelp(target.page) };
      await this.$nextTick();
      const el = target.anchor && document.getElementById(target.anchor);
      if (el) el.scrollIntoView();
      else this.$refs.help?.scrollTo(0, 0);
    },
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
