/**
 * The text format of a note. It is plain text with a few marks:
 *
 *   A blank line starts a new paragraph.
 *   "## " at the start of a line makes a heading ("### " a smaller heading).
 *   Lines that start with "- " make a list. Lines that start with "1. " make a numbered list.
 *   "> " at the start of a line makes a quote.
 *   [link text](https://example.com) makes a link. A bare https:// address is a link too.
 *
 * The page renders the blocks as elements, not as HTML text. Thus the
 * text of a note cannot add scripts or other HTML to the page.
 */

export interface Inline {
  text: string;
  href?: string;
}

export type NoteBlock =
  | { type: 'p' | 'h2' | 'h3' | 'quote'; parts: Inline[] }
  | { type: 'ul' | 'ol'; items: Inline[][] };

const LINK = /\[([^\]\n]+)\]\((https?:\/\/[^\s)]+|\/[^\s)]*)\)|(https:\/\/[^\s<>()]+[^\s<>().,;:!?'"])/g;

export function parseInline(text: string): Inline[] {
  const parts: Inline[] = [];
  let last = 0;
  for (const match of text.matchAll(LINK)) {
    const index = match.index ?? 0;
    if (index > last) parts.push({ text: text.slice(last, index) });
    if (match[3]) parts.push({ text: match[3], href: match[3] });
    else parts.push({ text: match[1], href: match[2] });
    last = index + match[0].length;
  }
  if (last < text.length) parts.push({ text: text.slice(last) });
  return parts.filter((part) => part.text.length > 0);
}

export function parseNote(body: string): NoteBlock[] {
  const blocks: NoteBlock[] = [];
  const chunks = body.replace(/\r\n?/g, '\n').split(/\n\s*\n/);
  for (const chunk of chunks) {
    const lines = chunk.split('\n').map((line) => line.trim()).filter(Boolean);
    if (lines.length === 0) continue;
    const join = (items: string[]) => items.join(' ').replace(/\s+/g, ' ');
    if (lines.every((line) => /^[-*]\s+/.test(line))) {
      blocks.push({ type: 'ul', items: lines.map((line) => parseInline(line.replace(/^[-*]\s+/, ''))) });
    } else if (lines.every((line) => /^\d+[.)]\s+/.test(line))) {
      blocks.push({ type: 'ol', items: lines.map((line) => parseInline(line.replace(/^\d+[.)]\s+/, ''))) });
    } else if (lines.every((line) => line.startsWith('>'))) {
      blocks.push({ type: 'quote', parts: parseInline(join(lines.map((line) => line.replace(/^>\s?/, '')))) });
    } else if (/^###\s+/.test(lines[0])) {
      blocks.push({ type: 'h3', parts: parseInline(lines[0].replace(/^###\s+/, '')) });
      if (lines.length > 1) blocks.push({ type: 'p', parts: parseInline(join(lines.slice(1))) });
    } else if (/^##\s+/.test(lines[0])) {
      blocks.push({ type: 'h2', parts: parseInline(lines[0].replace(/^##\s+/, '')) });
      if (lines.length > 1) blocks.push({ type: 'p', parts: parseInline(join(lines.slice(1))) });
    } else {
      blocks.push({ type: 'p', parts: parseInline(join(lines)) });
    }
  }
  return blocks;
}

/** The note as plain text, without the marks. */
export function notePlainText(body: string): string {
  return parseNote(body)
    .map((block) =>
      'items' in block
        ? block.items.map((item) => item.map((part) => part.text).join('')).join('. ')
        : block.parts.map((part) => part.text).join(''),
    )
    .join('\n\n');
}

export function wordCount(body: string): number {
  const text = notePlainText(body).trim();
  return text ? text.split(/\s+/).length : 0;
}

/** Minutes to read, at 200 words a minute. 1 minute at least. */
export function readingMinutes(body: string): number {
  return Math.max(1, Math.round(wordCount(body) / 200));
}
