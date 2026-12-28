/**
 * Lightweight, XSS-safe Markdown -> Quill-compatible HTML converter.
 * Supports headings (#, ##, ###), bold (**text**), italic (*text*),
 * links ([label](url)), lists (- / 1.), blockquotes (>), and GFM tables (| a | b |).
 */

function escapeHtml(raw: string): string {
  return raw
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function sanitizeHref(rawUrl: string): string {
  const url = rawUrl.trim();
  if (/^(https?:\/\/|mailto:|\/|#)/i.test(url)) return escapeHtml(url);
  if (/^www\./i.test(url)) return escapeHtml(`https://${url}`);
  return '#';
}

function formatInline(raw: string): string {
  const sanitizedInput = raw.replace(/\u0000/g, '');
  const links: string[] = [];
  // Extract Markdown links before escaping so query strings (?a=1&b=2) are escaped once, not double-escaped
  const withPlaceholders = sanitizedInput.replace(/\[([^\]]+)\]\(([^)\s]+)\)/g, (_, label: string, url: string) => {
    const safeUrl = sanitizeHref(url);
    const safeLabel = escapeHtml(label);
    const idx = links.push(`<a href="${safeUrl}" target="_blank" rel="noopener noreferrer">${safeLabel}</a>`) - 1;
    return `\u0000LINK_${idx}\u0000`;
  });
  let out = escapeHtml(withPlaceholders);
  // Bold: **text** or __text__
  out = out.replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>');
  out = out.replace(/__([^_]+)__/g, '<strong>$1</strong>');
  // Italic: *text* (avoid touching already-processed tags)
  out = out.replace(/(^|[^*])\*([^*\n]+)\*(?!\*)/g, '$1<em>$2</em>');
  // Inline code: `code`
  out = out.replace(/`([^`]+)`/g, '<code>$1</code>');
  // Restore pre-sanitized links
  out = out.replace(/\u0000LINK_(\d+)\u0000/g, (_, idxStr: string) => links[Number(idxStr)] || '');
  return out;
}

function splitTableRow(line: string): string[] {
  const trimmed = line.trim().replace(/^\|/, '').replace(/\|$/, '');
  return trimmed.split('|').map((cell) => cell.trim());
}

function isTableSeparatorRow(line: string): boolean {
  const cells = splitTableRow(line);
  return cells.length > 0 && cells.every((c) => /^:?-{2,}:?$/.test(c));
}

export function looksLikeMarkdown(text: string): boolean {
  const s = String(text || '');
  if (!s.trim()) return false;
  let score = 0;
  if (/^\s{0,3}#{1,6}\s+\S/m.test(s)) score += 2;
  if (/\*\*[^*\n]+\*\*/.test(s)) score += 2;
  if (/\[[^\]]+\]\((?:https?:\/\/|mailto:|www\.|\/)[^)\s]+\)/.test(s)) score += 2;
  if (/^\s*\|.+\|\s*\n\s*\|[\s:|\-]+\|/m.test(s)) score += 3;
  if (/^\s*[-*]\s+\S/m.test(s)) score += 1;
  if (/^\s*\d+\.\s+\S/m.test(s)) score += 1;
  if (/^\s*>\s+\S/m.test(s)) score += 1;
  return score >= 2;
}

export function markdownToHtml(markdown: string): string {
  const lines = String(markdown || '').replace(/\r\n?/g, '\n').split('\n');
  const htmlParts: string[] = [];

  let i = 0;
  while (i < lines.length) {
    const rawLine = lines[i];
    const line = rawLine.trim();

    if (!line) {
      i += 1;
      continue;
    }

    // Horizontal rule
    if (/^(-{3,}|\*{3,}|_{3,})$/.test(line)) {
      i += 1;
      continue;
    }

    // Headings
    const headingMatch = line.match(/^(#{1,6})\s+(.+)$/);
    if (headingMatch) {
      const level = Math.min(3, headingMatch[1].length);
      htmlParts.push(`<h${level}>${formatInline(headingMatch[2].trim())}</h${level}>`);
      i += 1;
      continue;
    }

    // GFM Table (header row + separator row + 0+ body rows)
    if (
      line.includes('|') &&
      i + 1 < lines.length &&
      lines[i + 1].trim().includes('|') &&
      isTableSeparatorRow(lines[i + 1])
    ) {
      const headerCells = splitTableRow(line);
      const rowsHtml: string[] = [];
      // Use <td><strong> for Quill v2 table module compatibility
      rowsHtml.push(
        `<tr>${headerCells.map((c) => `<td><strong>${formatInline(c)}</strong></td>`).join('')}</tr>`,
      );
      i += 2;
      while (i < lines.length && lines[i].trim().includes('|')) {
        const bodyCells = splitTableRow(lines[i]);
        while (bodyCells.length < headerCells.length) bodyCells.push('');
        rowsHtml.push(
          `<tr>${bodyCells
            .slice(0, headerCells.length)
            .map((c) => `<td>${formatInline(c)}</td>`)
            .join('')}</tr>`,
        );
        i += 1;
      }
      htmlParts.push(`<table><tbody>${rowsHtml.join('')}</tbody></table><p><br></p>`);
      continue;
    }

    // Blockquote
    if (/^>\s?/.test(line)) {
      const quoteLines: string[] = [];
      while (i < lines.length && /^>\s?/.test(lines[i].trim())) {
        quoteLines.push(formatInline(lines[i].trim().replace(/^>\s?/, '')));
        i += 1;
      }
      htmlParts.push(`<blockquote>${quoteLines.join('<br>')}</blockquote>`);
      continue;
    }

    // Unordered list
    if (/^[-*]\s+/.test(line)) {
      const items: string[] = [];
      while (i < lines.length && /^[-*]\s+/.test(lines[i].trim())) {
        items.push(`<li>${formatInline(lines[i].trim().replace(/^[-*]\s+/, ''))}</li>`);
        i += 1;
      }
      htmlParts.push(`<ul>${items.join('')}</ul>`);
      continue;
    }

    // Ordered list
    if (/^\d+\.\s+/.test(line)) {
      const items: string[] = [];
      while (i < lines.length && /^\d+\.\s+/.test(lines[i].trim())) {
        items.push(`<li>${formatInline(lines[i].trim().replace(/^\d+\.\s+/, ''))}</li>`);
        i += 1;
      }
      htmlParts.push(`<ol>${items.join('')}</ol>`);
      continue;
    }

    // Regular paragraph (group consecutive non-empty plain lines)
    const paraLines: string[] = [];
    while (i < lines.length) {
      const cur = lines[i].trim();
      if (
        !cur ||
        /^#{1,6}\s+/.test(cur) ||
        /^>\s?/.test(cur) ||
        /^[-*]\s+/.test(cur) ||
        /^\d+\.\s+/.test(cur) ||
        /^(-{3,}|\*{3,}|_{3,})$/.test(cur) ||
        (cur.includes('|') && i + 1 < lines.length && isTableSeparatorRow(lines[i + 1]))
      ) {
        break;
      }
      paraLines.push(formatInline(cur));
      i += 1;
    }
    htmlParts.push(`<p>${paraLines.join('<br>')}</p>`);
  }

  return htmlParts.join('');
}
