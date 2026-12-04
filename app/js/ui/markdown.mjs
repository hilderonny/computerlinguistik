// Kleiner Markdown-Renderer für die Hilfeseiten (app/hilfe/*.md), rein und ohne DOM.
// Unterstützt: Überschriften (# bis ####), Absätze, Listen (- und 1.), Tabellen, Zitate (>),
// **fett**, *kursiv*, `Code`, Links. Links auf andere Hilfeseiten (seite.md#abschnitt) werden
// zu App-Adressen (#hilfe/seite/abschnitt).

// Kennung einer Überschrift: klein, Umlaute bleiben, Leerzeichen → Bindestrich
export const slugify = (text) =>
  text
    .toLocaleLowerCase('de')
    .replace(/[*`]/g, '')
    .replace(/[^\p{L}\p{N}\s-]/gu, '')
    .trim()
    .replace(/\s+/g, '-')
    .replace(/-+/g, '-');

const escapeHtml = (s) =>
  s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

// Hilfeverweis „seite#abschnitt“ → App-Adresse
export const helpHref = (ref) => {
  const [page, anchor] = ref.split('#');
  return `#hilfe/${page}${anchor ? `/${anchor}` : ''}`;
};

function linkHref(url) {
  const m = /^([\w-]+)\.md(?:#(.+))?$/.exec(url);
  if (m) return helpHref(m[2] ? `${m[1]}#${m[2]}` : m[1]);
  return url;
}

function inline(text) {
  return escapeHtml(text)
    .replace(/`([^`]+)`/g, '<code>$1</code>')
    .replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>')
    .replace(/\*([^*]+)\*/g, '<em>$1</em>')
    .replace(/\[([^\]]+)\]\(([^)\s]+)\)/g, (_, label, url) => {
      const href = linkHref(url.replace(/&amp;/g, '&'));
      const external = /^https?:/.test(href) ? ' target="_blank" rel="noopener"' : '';
      return `<a href="${escapeHtml(href)}"${external}>${label}</a>`;
    });
}

const cells = (line) =>
  line
    .trim()
    .replace(/^\||\|$/g, '')
    .split('|')
    .map((c) => c.trim());

export function renderMarkdown(md) {
  const lines = md.replace(/\r\n?/g, '\n').split('\n');
  const out = [];
  let i = 0;
  while (i < lines.length) {
    const line = lines[i];
    let m;
    if (!line.trim()) {
      i++;
    } else if ((m = /^(#{1,4})\s+(.*)$/.exec(line))) {
      const n = m[1].length;
      out.push(`<h${n} id="${escapeHtml(slugify(m[2]))}">${inline(m[2])}</h${n}>`);
      i++;
    } else if (line.startsWith('|')) {
      const rows = [];
      while (i < lines.length && lines[i].startsWith('|')) rows.push(cells(lines[i++]));
      const [head, , ...body] = rows;
      out.push(
        '<table><thead><tr>' +
          head.map((c) => `<th>${inline(c)}</th>`).join('') +
          '</tr></thead><tbody>' +
          body
            .map((r) => '<tr>' + r.map((c) => `<td>${inline(c)}</td>`).join('') + '</tr>')
            .join('') +
          '</tbody></table>',
      );
    } else if (/^(\s*)(-|\d+\.)\s/.test(line)) {
      const ordered = /^\s*\d+\./.test(line);
      const items = [];
      while (i < lines.length && /^\s*(-|\d+\.)\s/.test(lines[i]))
        items.push(lines[i++].replace(/^\s*(-|\d+\.)\s+/, ''));
      const tag = ordered ? 'ol' : 'ul';
      out.push(`<${tag}>${items.map((t) => `<li>${inline(t)}</li>`).join('')}</${tag}>`);
    } else if (line.startsWith('>')) {
      const quote = [];
      while (i < lines.length && lines[i].startsWith('>'))
        quote.push(lines[i++].replace(/^>\s?/, ''));
      out.push(`<blockquote>${inline(quote.join(' '))}</blockquote>`);
    } else {
      const para = [];
      while (i < lines.length && lines[i].trim() && !/^(#|\||>|\s*(-|\d+\.)\s)/.test(lines[i]))
        para.push(lines[i++]);
      out.push(`<p>${inline(para.join(' '))}</p>`);
    }
  }
  return out.join('\n');
}

// Alle Kennungen (Überschriften) und Links einer Seite – für Tests und Sprungziele
export function outline(md) {
  const ids = [...md.matchAll(/^#{1,4}\s+(.*)$/gm)].map((m) => slugify(m[1]));
  const links = [...md.matchAll(/\]\(([\w-]+)\.md(?:#([^)]+))?\)/g)].map((m) => ({
    page: m[1],
    anchor: m[2] ?? null,
  }));
  return { ids, links };
}
