import { escapeHtml, sanitizeUrl } from './escape';

function replaceMarkdownLinks(rawLine: string): { text: string; linkTokens: string[] } {
  const linkTokens: string[] = [];
  let out = '';
  let i = 0;

  while (i < rawLine.length) {
    if (rawLine[i] === '[') {
      const closeBracket = rawLine.indexOf(']', i + 1);
      if (closeBracket > i + 1 && rawLine[closeBracket + 1] === '(') {
        let depth = 1;
        let j = closeBracket + 2;
        while (j < rawLine.length && depth > 0) {
          if (rawLine[j] === '(') depth += 1;
          else if (rawLine[j] === ')') depth -= 1;
          j += 1;
        }
        if (depth === 0) {
          const label = rawLine.slice(i + 1, closeBracket);
          const rawUrl = rawLine.slice(closeBracket + 2, j - 1);
          const safeLabel = escapeHtml(label);
          const safeHref = sanitizeUrl(rawUrl);
          const token = `\u0000LINK${linkTokens.length}\u0000`;
          if (safeHref) {
            const escapedHref = escapeHtml(safeHref);
            if (safeHref.startsWith('#')) {
              linkTokens.push(`<a href="${escapedHref}">${safeLabel}</a>`);
            } else {
              linkTokens.push(
                `<a href="${escapedHref}" target="_blank" rel="noopener noreferrer">${safeLabel}</a>`
              );
            }
          } else {
            linkTokens.push(safeLabel);
          }
          out += token;
          i = j;
          continue;
        }
      }
    }
    out += rawLine[i];
    i += 1;
  }

  return { text: out, linkTokens };
}

function formatInline(rawLine: string): string {
  const { text, linkTokens } = replaceMarkdownLinks(rawLine);

  // Escape all remaining raw text so HTML tags can never pass through.
  let out = escapeHtml(text);

  // Bold (**text**) then italic (*text*), supporting **bold *nested*** safely.
  out = out.replace(/\*\*([\s\S]+?)\*\*(?!\*)/g, (_m, inner: string) => {
    const nested = inner.replace(/\*([^*\n]+)\*/g, '<em>$1</em>');
    return `<strong>${nested}</strong>`;
  });
  out = out.replace(/\*([^*\n]+)\*/g, '<em>$1</em>');

  // Restore safe link HTML fragments.
  out = out.replace(/\u0000LINK(\d+)\u0000/g, (_m, idx: string) => {
    return linkTokens[Number(idx)] ?? '';
  });

  return out;
}

export function renderMarkdown(input: string): string {
  const normalized = String(input ?? '').replace(/\r\n?/g, '\n');
  if (!normalized.trim()) return '';

  const lines = normalized.split('\n');
  const blocks: string[] = [];
  let paragraphLines: string[] = [];
  let listItems: string[] = [];

  const flushParagraph = () => {
    if (paragraphLines.length > 0) {
      blocks.push(`<p>${paragraphLines.map(formatInline).join('<br>')}</p>`);
      paragraphLines = [];
    }
  };

  const flushList = () => {
    if (listItems.length > 0) {
      blocks.push(`<ul>${listItems.map((item) => `<li>${formatInline(item)}</li>`).join('')}</ul>`);
      listItems = [];
    }
  };

  for (const line of lines) {
    const trimmed = line.trim();
    if (!trimmed) {
      flushParagraph();
      flushList();
      continue;
    }
    const bulletMatch = /^[-*]\s+(.+)$/.exec(trimmed);
    if (bulletMatch) {
      flushParagraph();
      listItems.push(bulletMatch[1]);
    } else {
      flushList();
      paragraphLines.push(trimmed);
    }
  }

  flushParagraph();
  flushList();

  return blocks.join('');
}
