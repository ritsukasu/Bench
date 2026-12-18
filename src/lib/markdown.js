import { escapeHtml, highlightToHtml } from './highlight';

const fencePattern = /^\s*(```|~~~)\s*([\w#+-]*)\s*$/;
const headingPattern = /^(#{1,6})\s+(.*?)\s*#*\s*$/;
const rulePattern = /^\s*([-*_])(?:\s*\1){2,}\s*$/;
const quotePattern = /^\s*>\s?/;
const listPattern = /^(\s*)([-*+]|\d+[.)])\s+(.*)$/;

function safeUrl(url) {
  const decoded = url.replace(/&amp;/g, '&');
  if (/^(https?:|mailto:|#|\/|\.\/|\.\.\/)/i.test(decoded) || !/^[a-z][a-z0-9+.-]*:/i.test(decoded)) return url;
  return '#';
}

export function renderInline(text) {
  const stash = [];
  const hold = (html) => `\u0000${stash.push(html) - 1}\u0000`;

  let html = escapeHtml(text);
  html = html.replace(/`([^`]+)`/g, (_, code) => hold(`<code>${code}</code>`));
  html = html.replace(/\[([^\]]+)\]\(([^)\s]+)\)/g, (_, label, url) => {
    const href = safeUrl(url);
    const external = /^https?:/i.test(href);
    return hold(`<a href="${href}"${external ? ' target="_blank" rel="noopener noreferrer"' : ''}>${label}</a>`);
  });
  html = html.replace(/(^|[\s(])(https?:\/\/[^\s<]+[^\s<.,;:!?)])/g, (_, lead, url) =>
    lead + hold(`<a href="${url}" target="_blank" rel="noopener noreferrer">${url}</a>`),
  );
  html = html
    .replace(/\*\*(?=\S)([\s\S]*?\S)\*\*/g, '<strong>$1</strong>')
    .replace(/__(?=\S)([\s\S]*?\S)__/g, '<strong>$1</strong>')
    .replace(/(^|[^*\w])\*(?=\S)([^*]*?\S)\*(?!\*)/g, '$1<em>$2</em>')
    .replace(/(^|[^_\w])_(?=\S)([^_]*?\S)_(?![_\w])/g, '$1<em>$2</em>')
    .replace(/~~(?=\S)([\s\S]*?\S)~~/g, '<del>$1</del>')
    .replace(/==(?=\S)([\s\S]*?\S)==/g, '<mark>$1</mark>');
  return html.replace(/\u0000(\d+)\u0000/g, (_, index) => stash[Number(index)]);
}

const isBlockStart = (line) =>
  fencePattern.test(line) || headingPattern.test(line) || rulePattern.test(line) || quotePattern.test(line) || listPattern.test(line);

function renderList(lines, startIndex) {
  const first = lines[startIndex].match(listPattern);
  const ordered = /\d/.test(first[2]);
  const baseIndent = first[1].length;
  const items = [];
  let index = startIndex;

  while (index < lines.length) {
    const match = lines[index].match(listPattern);
    if (match && match[1].length <= baseIndent + 1 && /\d/.test(match[2]) === ordered) {
      items.push([match[3]]);
      index += 1;
      continue;
    }
    if (items.length && lines[index].trim() && /^\s{2,}/.test(lines[index])) {
      items[items.length - 1].push(lines[index].replace(/^\s{2,4}/, ''));
      index += 1;
      continue;
    }
    break;
  }

  const startAttr = ordered && parseInt(first[2], 10) !== 1 ? ` start="${parseInt(first[2], 10)}"` : '';
  const body = items
    .map(([head, ...rest]) => {
      const nested = rest.length ? renderMarkdown(rest.join('\n')) : '';
      const task = head.match(/^\[([ xX])\]\s+(.*)$/);
      if (task) {
        const checked = task[1] !== ' ';
        return `<li class="task"><input type="checkbox" disabled${checked ? ' checked' : ''} aria-label="${checked ? 'Done' : 'To do'}">${renderInline(task[2])}${nested}</li>`;
      }
      return `<li>${renderInline(head)}${nested}</li>`;
    })
    .join('');
  return { html: ordered ? `<ol${startAttr}>${body}</ol>` : `<ul>${body}</ul>`, next: index };
}

/** Renders a safe subset of CommonMark: every text node is HTML-escaped before markup is added. */
export function renderMarkdown(source) {
  const lines = source.replace(/\r\n?/g, '\n').split('\n');
  const blocks = [];
  let index = 0;

  while (index < lines.length) {
    const line = lines[index];

    const fence = line.match(fencePattern);
    if (fence) {
      const code = [];
      index += 1;
      while (index < lines.length && !new RegExp(`^\\s*${fence[1]}\\s*$`).test(lines[index])) {
        code.push(lines[index]);
        index += 1;
      }
      index += 1;
      blocks.push(`<pre><code>${highlightToHtml(code.join('\n'), fence[2])}</code></pre>`);
      continue;
    }

    if (!line.trim()) {
      index += 1;
      continue;
    }

    const heading = line.match(headingPattern);
    if (heading) {
      const level = heading[1].length;
      blocks.push(`<h${level}>${renderInline(heading[2])}</h${level}>`);
      index += 1;
      continue;
    }

    if (rulePattern.test(line)) {
      blocks.push('<hr>');
      index += 1;
      continue;
    }

    if (quotePattern.test(line)) {
      const quoted = [];
      while (index < lines.length && quotePattern.test(lines[index])) {
        quoted.push(lines[index].replace(quotePattern, ''));
        index += 1;
      }
      blocks.push(`<blockquote>${renderMarkdown(quoted.join('\n'))}</blockquote>`);
      continue;
    }

    if (listPattern.test(line)) {
      const list = renderList(lines, index);
      blocks.push(list.html);
      index = list.next;
      continue;
    }

    const paragraph = [];
    while (index < lines.length && lines[index].trim() && !(paragraph.length && isBlockStart(lines[index]))) {
      paragraph.push(lines[index]);
      index += 1;
    }
    const html = paragraph
      .map((text, position) => renderInline(text.trim()) + (position < paragraph.length - 1 ? (/\s{2,}$/.test(text) ? '<br>' : ' ') : ''))
      .join('');
    blocks.push(`<p>${html}</p>`);
  }

  return blocks.join('\n');
}
