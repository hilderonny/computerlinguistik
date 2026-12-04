// Hilfeseiten: Renderer und Verweise (aus Seiten, Logik und Oberfläche) müssen auflösbar sein
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { outline, renderMarkdown, slugify } from '../app/js/ui/markdown.mjs';

const dir = new URL('../app/hilfe/', import.meta.url);
const pages = Object.fromEntries(
  readdirSync(dir)
    .filter((f) => f.endsWith('.md'))
    .map((f) => [f.slice(0, -3), outline(readFileSync(new URL(f, dir), 'utf8'))]),
);

function assertResolves(page, anchor, from) {
  assert.ok(pages[page], `${from}: Seite „${page}“ fehlt`);
  if (anchor)
    assert.ok(pages[page].ids.includes(anchor), `${from}: Abschnitt „${page}#${anchor}“ fehlt`);
}

test('Links zwischen Hilfeseiten führen zu vorhandenen Seiten und Abschnitten', () => {
  for (const [name, { links }] of Object.entries(pages))
    for (const l of links) assertResolves(l.page, l.anchor, `${name}.md`);
});

test('Hilfeverweise in Logik und Oberfläche sind auflösbar', () => {
  const sources = [
    ...readdirSync(new URL('../app/js/logic/', import.meta.url)).map((f) => `logic/${f}`),
    ...readdirSync(new URL('../app/js/ui/', import.meta.url)).map((f) => `ui/${f}`),
    'main.mjs',
  ];
  let count = 0;
  for (const f of sources) {
    const code = readFileSync(new URL(`../app/js/${f}`, import.meta.url), 'utf8');
    for (const m of code.matchAll(/'([a-z-]+)#([^'\s]+)'/g)) {
      assertResolves(m[1], m[2], f);
      count++;
    }
  }
  assert.ok(count > 20, 'zu wenige Verweise gefunden');
});

test('Überschriften-Kennungen sind eindeutig je Seite', () => {
  for (const [name, { ids }] of Object.entries(pages))
    assert.equal(new Set(ids).size, ids.length, `${name}.md hat doppelte Überschriften`);
});

test('Markdown wird sicher und vollständig umgesetzt', () => {
  assert.equal(slugify('Hilfs- und Modalverben'), 'hilfs-und-modalverben');
  assert.equal(slugify('n-Deklination'), 'n-deklination');
  const html = renderMarkdown(
    [
      '# Titel <b>',
      '',
      'Text mit **fett**, *kursiv*, `code` und [Link](deklination.md#n-deklination).',
      '',
      '- eins',
      '- zwei',
      '',
      '| A | B |',
      '|---|---|',
      '| 1 | 2 |',
      '',
      '> Zitat',
    ].join('\n'),
  );
  assert.match(html, /<h1 id="titel-b">Titel &lt;b&gt;<\/h1>/);
  assert.match(html, /<strong>fett<\/strong>, <em>kursiv<\/em>, <code>code<\/code>/);
  assert.match(html, /<a href="#hilfe\/deklination\/n-deklination">Link<\/a>/);
  assert.match(html, /<ul><li>eins<\/li><li>zwei<\/li><\/ul>/);
  assert.match(
    html,
    /<thead><tr><th>A<\/th><th>B<\/th><\/tr><\/thead><tbody><tr><td>1<\/td><td>2<\/td>/,
  );
  assert.match(html, /<blockquote>Zitat<\/blockquote>/);
});

test('Feldererklärungen des Eintragsdialogs: jede verwendet, jeder Verweis auflösbar', async () => {
  const { FIELD_HELP } = await import('../app/js/ui/labels.mjs');
  const dialog = readFileSync(new URL('../app/js/ui/entry-dialog.mjs', import.meta.url), 'utf8');
  const used = [...dialog.matchAll(/<field-tip k="(\w+)"/g)].map((m) => m[1]);
  assert.deepEqual([...new Set(used)].sort(), Object.keys(FIELD_HELP).sort());
  for (const [k, [text, ref]] of Object.entries(FIELD_HELP)) {
    assert.ok(text.length > 20, k);
    const [page, anchor] = ref.split('#');
    assertResolves(page, anchor, `FIELD_HELP.${k}`);
  }
});

test('Glossar ist alphabetisch sortiert', () => {
  const md = readFileSync(new URL('glossar.md', dir), 'utf8');
  const terms = md
    .split('\n')
    .filter((l) => l.startsWith('| ') && !l.startsWith('| Begriff'))
    .map((l) => l.split('|')[1].trim());
  const collator = new Intl.Collator('de', { sensitivity: 'base' });
  const sorted = [...terms].sort(collator.compare);
  assert.deepEqual(terms, sorted);
});

test('Regeln der Wortartbestimmung: Text, Punkte oder hart, Hilfeverweis auflösbar', () => {
  const { rules } = JSON.parse(
    readFileSync(new URL('../app/data/wortartregeln.json', import.meta.url)),
  );
  for (const [id, r] of Object.entries(rules)) {
    assert.ok(r.text, id);
    assert.ok(id === 'base' || r.hard === true || Number.isInteger(r.points), id);
    const [page, anchor] = r.help.split('#');
    assertResolves(page, anchor, `wortartregeln.${id}`);
  }
});
