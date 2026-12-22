import { describe, expect, it } from 'vitest';
import { notePlainText, parseInline, parseNote, readingMinutes, wordCount } from '../src/lib/note-text';

describe('note text', () => {
  it('makes paragraphs, headings, lists and quotes', () => {
    const blocks = parseNote('## Start\nFirst line\nsame paragraph.\n\n- one\n- two\n\n1. a\n2. b\n\n> A quote\n\nLast.');
    expect(blocks.map((block) => block.type)).toEqual(['h2', 'p', 'ul', 'ol', 'quote', 'p']);
    expect(blocks[1]).toEqual({ type: 'p', parts: [{ text: 'First line same paragraph.' }] });
  });

  it('makes links from link marks and bare https addresses only', () => {
    expect(parseInline('See [my site](https://example.com) and https://a.example/b.')).toEqual([
      { text: 'See ' },
      { text: 'my site', href: 'https://example.com' },
      { text: ' and ' },
      { text: 'https://a.example/b', href: 'https://a.example/b' },
      { text: '.' },
    ]);
    expect(parseInline('[x](javascript:alert(1))')).toEqual([{ text: '[x](javascript:alert(1))' }]);
  });

  it('counts words and minutes from the plain text', () => {
    expect(notePlainText('## Head\n\n[a](https://x.example) b')).toBe('Head\n\na b');
    expect(wordCount('one two\n\nthree')).toBe(3);
    expect(readingMinutes('word '.repeat(450))).toBe(2);
    expect(readingMinutes('')).toBe(1);
  });
});
