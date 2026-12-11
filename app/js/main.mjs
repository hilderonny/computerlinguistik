// Start: Chat mit Analyse. Daten (Wörterbuch, Verlauf) liegen in IndexedDB.
import { openStorage, refreshAnalyses, requestPersistence } from './core/storage.mjs';
import { exportData, exportTestSentences, importData, parseImport } from './core/transfer.mjs';
import { ANALYSIS_VERSION, analyzeText } from './logic/analyze.mjs';
import { createLanguage } from './logic/language.mjs';
import { entryId } from './logic/lexicon.mjs';
import { EntryDialog } from './ui/entry-dialog.mjs';
import { LexiconView } from './ui/lexicon-view.mjs';
import { FIELD_LABELS, describeFeatures, predicateLabel, tagLabel } from './ui/labels.mjs';
import { helpHref, renderMarkdown } from './ui/markdown.mjs';

const { createApp, markRaw } = Vue;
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
// Sprachdaten: Grundwortschatz + Satzregeln (fest) und eigene Einträge (IndexedDB)
const data = { basics: { entries: [] }, rules: {}, posRules: { rules: {} } };
let lang = createLanguage();
const analyze = (text) => analyzeText(text, lang);

const STATUS_ICONS = {
  ok: '✅',
  error: '❌',
  unknown: '❓',
  unsupported: '⏸️',
  uncertain: '⚠️',
  undetermined: '🚫',
};
const WORD_TYPES = {
  word: 'Wort',
  number: 'Zahl',
  abbreviation: 'Abkürzung',
  punctuation: 'Satzzeichen',
};

// Hilfe: Adresse #hilfe/<seite>/<abschnitt>, Seiten aus app/hilfe/<seite>.md; Wörterbuch: #woerterbuch
const helpPages = new Map();
async function loadHelp(page) {
  if (!helpPages.has(page)) {
    const res = await fetch(`hilfe/${page}.md`);
    helpPages.set(page, res.ok ? renderMarkdown(await res.text()) : null);
  }
  return helpPages.get(page);
}
function parseHash() {
  if (location.hash === '#woerterbuch') return { view: 'lexicon' };
  const m = /^#hilfe(?:\/([\w-]+))?(?:\/(.+))?$/.exec(location.hash);
  return m
    ? { view: 'help', page: m[1] ?? 'index', anchor: m[2] ? decodeURIComponent(m[2]) : null }
    : { view: 'chat' };
}

const today = () => new Date().toISOString().slice(0, 10);
const isFirstContent = (s, i) => s.words.findIndex((w) => w.type !== 'punctuation') === i;

const App = {
  components: { EntryDialog, LexiconView },
  template: /*html*/ `
    <header class="bar">
      <strong>Computerlinguistik</strong>
      <button type="button" @click="menu = !menu" :aria-expanded="menu">Menü</button>
    </header>
    <nav v-if="menu" class="menu">
      <a class="button" href="#woerterbuch" @click="menu = false">Wörterbuch ({{ lexicon.length }})</a>
      <button type="button" @click="exportAll">Daten exportieren</button>
      <label class="button">Daten importieren
        <input type="file" accept=".json,application/json" @change="importAll" hidden />
      </label>
      <button type="button" @click="exportTests">Vorgemerkte Testsätze exportieren ({{ candidates }})</button>
      <a class="button" href="#hilfe" @click="menu = false">Hilfe</a>
    </nav>
    <p v-if="message" class="message" role="status">{{ message }}</p>
    <main v-if="view === 'help'" class="help" data-test="help" ref="help">
      <nav class="help-nav">
        <a href="#">← Zurück zum Chat</a>
        <a v-if="help.page !== 'index'" href="#hilfe">Übersicht</a>
        <a v-if="help.page !== 'glossar'" href="#hilfe/glossar">Glossar</a>
      </nav>
      <article v-if="help.html" class="help-page" v-html="help.html"></article>
      <p v-else class="hint">Hilfeseite „{{ help.page }}“ nicht gefunden.</p>
    </main>
    <main v-if="view === 'lexicon'" class="help">
      <lexicon-view :entries="lexicon" :classes="classes" @edit="openEdit" @remove="removeEntry" @create="openCreate" />
    </main>
    <main v-show="view === 'chat'" class="chat" data-test="chat" ref="chat">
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
            <p v-if="s.words.some((w) => w.known === false)" class="unknown-words">
              Eintragen:
              <template v-for="(w, wi) in s.words">
                <button v-if="w.known === false" type="button" class="unknown" data-test="unknown"
                  @click="openUnknown(w.text, isFirstContent(s, wi))">{{ w.text }}</button>
              </template>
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
            <details v-if="s.verbs?.fields" class="fields">
              <summary>Felder<template v-if="s.verbs.predicate">, Prädikat: <strong data-test="predicate">{{ predicateLabel(s.verbs.predicate) }}</strong></template></summary>
              <table class="field-table">
                <tr v-for="f in fieldRows(s)" :key="f.key">
                  <th scope="row">{{ f.label }}</th>
                  <td>{{ f.text || '–' }}</td>
                </tr>
              </table>
              <ul class="reasons">
                <li v-for="r in s.verbs.predicate?.reasons ?? []">{{ r.text }} <a v-if="r.help" class="help-link" :href="href(r.help)">mehr</a></li>
                <li><a class="help-link" :href="href('satzbau#feldermodell')">Wie die Felder bestimmt werden</a></li>
              </ul>
            </details>
            <details class="words">
              <summary>Wörter und Wortarten ({{ s.words.filter((w) => w.type !== 'punctuation').length }})</summary>
              <ul class="word-list">
                <li v-for="w in s.words" :class="['word', 'word-' + w.type, { 'word-unknown': w.known === false }]">
                  <span class="word-text">{{ w.text }}</span>
                  <span class="word-type">{{ w.known === false ? 'unbekannt' : w.tag ? tagLabel(w.tag) : wordTypes[w.type] }}</span>
                </li>
              </ul>
              <p v-if="s.tagging" class="note">
                Punktsumme {{ s.tagging.total }}<template v-if="s.tagging.margin !== null">, Abstand zur nächsten Kombination {{ s.tagging.margin }}</template>.
                <a class="help-link" :href="href('lesarten#vorgehen')">Wie die Wortarten bestimmt werden</a>
              </p>
              <p v-else class="note"><a class="help-link" :href="href('satzgrenzen#zerlegung-in-wörter')">Wie Sätze in Wörter zerlegt werden</a></p>
              <details v-for="w in s.words.filter((x) => x.tag)" class="word-detail" data-test="word-detail">
                <summary>
                  <strong>{{ w.text }}</strong>: {{ tagSummary(w) }} · {{ w.tag.points }} P.
                </summary>
                <ul class="reasons">
                  <li v-for="r in w.tag.reasons">{{ r.points > 0 ? '+' : '' }}{{ r.points }} {{ r.text }} <a v-if="r.help" class="help-link" :href="href(r.help)">mehr</a></li>
                </ul>
                <p v-if="w.tag.open.length" class="note">Noch offen (gleich gut): {{ w.tag.open.map(describe).join('; ') }} <a class="help-link" :href="href('lesarten#offene-merkmale')">mehr</a></p>
                <template v-if="w.tag.alternatives.length">
                  <p class="note">Andere Lesarten:</p>
                  <ul class="reasons">
                    <li v-for="a in w.tag.alternatives">
                      {{ tagLabel(a) }} „{{ a.lemma }}“:
                      <template v-if="a.excluded">ausgeschlossen – {{ a.excluded.text }} <a class="help-link" :href="href(a.excluded.help)">mehr</a></template>
                      <template v-else-if="a.total !== undefined">{{ s.tagging.total - a.total }} Punkte weniger für den Satz</template>
                      <template v-else>ausgeschlossen</template>
                    </li>
                  </ul>
                </template>
              </details>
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
    <form v-show="view === 'chat'" class="input" @submit.prevent="send">
      <textarea v-model="draft" rows="2" aria-label="Text eingeben" placeholder="Text eingeben …"
        @keydown.enter.exact.prevent="send"></textarea>
      <button type="submit" :disabled="!draft.trim()">Senden</button>
    </form>
    <entry-dialog v-if="dialog" v-show="view !== 'help'" :key="dialog.key" :word="dialog.word" :sentence-start="dialog.sentenceStart"
      :entry="dialog.entry" :lang="dialog.lang" :classes="classes" @save="saveEntry" @cancel="dialog = null" />`,
  data() {
    return {
      messages: [],
      lexicon: [],
      classes: [],
      draft: '',
      menu: false,
      message: '',
      view: 'chat',
      help: null,
      dialog: null,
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
    const [basics, rules, posRules, classes] = await Promise.all([
      loadJson('data/grundwortschatz.json'),
      loadJson('data/satzregeln.json'),
      loadJson('data/wortartregeln.json'),
      loadJson('data/bedeutungsklassen.json'),
    ]);
    Object.assign(data, { basics, rules, posRules });
    this.classes = classes.classes;
    await this.reloadLexicon();
    await refreshAnalyses(db, analyze, ANALYSIS_VERSION);
    await this.load();
  },
  methods: {
    href: helpHref,
    describe: describeFeatures,
    tagLabel,
    predicateLabel,
    // Felder als Tabellenzeilen (Anrede nur, wenn vorhanden)
    fieldRows(s) {
      const f = s.verbs.fields;
      const text = (list) => list.map((i) => s.words[i].text).join(' ');
      return FIELD_LABELS.filter(([key]) => key !== 'before' || f.before.length).map(
        ([key, label]) => ({ key, label, text: text(f[key]) }),
      );
    },
    // „Verb von „schlafen“, Singular 3. Person Präsens Indikativ“
    tagSummary(w) {
      const t = w.tag;
      const lemma = t.lemma !== w.text ? ` von „${t.lemma}“` : '';
      const f = Object.keys(t.features).length ? `, ${describeFeatures(t.features)}` : '';
      return tagLabel(t) + lemma + f;
    },
    isFirstContent,
    async route() {
      const target = parseHash();
      if (target.view !== 'help') {
        this.view = target.view;
        this.help = null;
        return;
      }
      this.help = { ...target, html: await loadHelp(target.page) };
      this.view = 'help';
      await this.$nextTick();
      const el = target.anchor && document.getElementById(target.anchor);
      if (el) el.scrollIntoView();
      else this.$refs.help?.scrollTo(0, 0);
    },
    async load() {
      this.messages = await db.messages.orderBy('id').toArray();
      this.$nextTick(() => this.$refs.chat?.scrollTo(0, this.$refs.chat.scrollHeight));
    },
    // Eigene Einträge neu laden und die Sprache damit neu aufbauen
    async reloadLexicon() {
      this.lexicon = await db.lexicon.toArray();
      lang = createLanguage({ ...data, entries: this.lexicon });
    },
    async afterLexiconChange() {
      await this.reloadLexicon();
      await refreshAnalyses(db, analyze, ANALYSIS_VERSION, { all: true });
      await this.load();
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
    openUnknown(word, sentenceStart) {
      this.dialog = { key: Date.now(), word, sentenceStart, entry: null, lang: markRaw(lang) };
    },
    openEdit(entry) {
      this.dialog = { key: Date.now(), word: '', entry: { ...entry }, lang: markRaw(lang) };
    },
    openCreate() {
      this.dialog = { key: Date.now(), word: '', entry: null, lang: markRaw(lang) };
    },
    async saveEntry(entry) {
      const plain = JSON.parse(JSON.stringify(entry));
      const ids = this.lexicon.map((e) => e.id);
      const old = plain.id && this.lexicon.find((e) => e.id === plain.id);
      // Grundform oder Wortart geändert: neue Kennung, alter Eintrag entfällt
      if (old && (old.lemma !== plain.lemma || old.pos !== plain.pos)) {
        await db.lexicon.delete(old.id);
        plain.id = entryId(
          plain,
          ids.filter((i) => i !== old.id),
        );
      } else if (!plain.id) plain.id = entryId(plain, ids);
      await db.lexicon.put(plain);
      this.dialog = null;
      this.message = `„${plain.lemma}“ im Wörterbuch gespeichert.`;
      await this.afterLexiconChange();
    },
    async removeEntry(entry) {
      if (!confirm(`„${entry.lemma}“ aus dem Wörterbuch löschen?`)) return;
      await db.lexicon.delete(entry.id);
      this.message = `„${entry.lemma}“ gelöscht.`;
      await this.afterLexiconChange();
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
        const parsed = parseImport(await file.text());
        if (!confirm('Alle vorhandenen Daten werden durch die Datei ersetzt. Fortfahren?')) return;
        await importData(db, parsed);
        await this.afterLexiconChange();
        this.message = 'Daten importiert.';
      } catch (err) {
        this.message = err.message;
      }
    },
    exportTests() {
      download(`testsaetze-${today()}.json`, exportTestSentences(this.messages, this.lexicon));
      this.message =
        'Testsätze exportiert. Datei an Claude geben, um sie in test/korpus/ aufzunehmen.';
    },
  },
};

createApp(App).mount('#app');

if ('serviceWorker' in navigator && location.hostname !== '127.0.0.1') {
  navigator.serviceWorker.register('sw.js').catch(() => {});
}
