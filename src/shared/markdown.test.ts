import { describe, expect, it } from 'vitest';
import { renderMarkdown } from './markdown';

describe('renderMarkdown', () => {
  it('returns empty string for empty or whitespace input', () => {
    expect(renderMarkdown('')).toBe('');
    expect(renderMarkdown('   \n  ')).toBe('');
  });

  it('renders paragraphs and single line breaks', () => {
    expect(renderMarkdown('Hello\nWorld')).toBe('<p>Hello<br>World</p>');
    expect(renderMarkdown('First\n\nSecond')).toBe('<p>First</p><p>Second</p>');
  });

  it('renders bold and italic inline formatting', () => {
    expect(renderMarkdown('Make **bold** and *italic*')).toBe(
      '<p>Make <strong>bold</strong> and <em>italic</em></p>'
    );
    expect(renderMarkdown('Try **bold *nested*** here')).toBe(
      '<p>Try <strong>bold <em>nested</em></strong> here</p>'
    );
  });

  it('renders unordered bullet lists', () => {
    expect(renderMarkdown('Intro\n\n- One\n- Two\n\nOutro')).toBe(
      '<p>Intro</p><ul><li>One</li><li>Two</li></ul><p>Outro</p>'
    );
  });

  it('renders safe external and anchor links', () => {
    expect(renderMarkdown('See [Docs](https://example.com)')).toBe(
      '<p>See <a href="https://example.com" target="_blank" rel="noopener noreferrer">Docs</a></p>'
    );
    expect(renderMarkdown('Jump [Down](#section-2)')).toBe(
      '<p>Jump <a href="#section-2">Down</a></p>'
    );
  });

  it('strips unsafe javascript links while keeping escaped label', () => {
    expect(renderMarkdown('[Bad](javascript:alert(1))')).toBe('<p>Bad</p>');
  });

  it('escapes raw HTML tags instead of rendering them', () => {
    expect(renderMarkdown('<img src=x onerror=alert(1)>')).toBe(
      '<p>&lt;img src=x onerror=alert(1)&gt;</p>'
    );
  });
});
