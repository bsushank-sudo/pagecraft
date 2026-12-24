import { describe, expect, it } from 'vitest';
import {
  computeContrastInk,
  escapeHtml,
  sanitizeHexColor,
  sanitizeUrl,
  slugifyFilename,
} from './escape';
import { createId, stageHeightPx, validateProject } from './schema';

describe('escape utilities', () => {
  it('escapes HTML special characters', () => {
    expect(escapeHtml(`<script>"x" & 'y'</script>`)).toBe(
      '&lt;script&gt;&quot;x&quot; &amp; &#39;y&#39;&lt;/script&gt;'
    );
  });

  it('allows safe URL protocols and rejects unsafe schemes', () => {
    expect(sanitizeUrl('https://example.com/a?b=1')).toBe('https://example.com/a?b=1');
    expect(sanitizeUrl('http://example.com')).toBe('http://example.com');
    expect(sanitizeUrl('mailto:hi@example.com')).toBe('mailto:hi@example.com');
    expect(sanitizeUrl('tel:+15551234')).toBe('tel:+15551234');
    expect(sanitizeUrl('#sec-1')).toBe('#sec-1');

    expect(sanitizeUrl('javascript:alert(1)')).toBeNull();
    expect(sanitizeUrl('  JavaScript:alert(1)')).toBeNull();
    expect(sanitizeUrl('data:text/html,<script>alert(1)</script>')).toBeNull();
    expect(sanitizeUrl('vbscript:msgbox(1)')).toBeNull();
    expect(sanitizeUrl('ftp://example.com')).toBeNull();
    expect(sanitizeUrl('')).toBeNull();
  });

  it('validates strict hex colors', () => {
    expect(sanitizeHexColor('#fff')).toBe('#fff');
    expect(sanitizeHexColor('#F59E0B')).toBe('#F59E0B');
    expect(sanitizeHexColor(' #0f172a ')).toBe('#0f172a');

    expect(sanitizeHexColor('red')).toBeNull();
    expect(sanitizeHexColor('url(x)')).toBeNull();
    expect(sanitizeHexColor('#12')).toBeNull();
    expect(sanitizeHexColor('123456;color:red')).toBeNull();
    expect(sanitizeHexColor(undefined)).toBeNull();
  });

  it('computes high-contrast foreground ink for hex backgrounds', () => {
    expect(computeContrastInk('#ffffff')).toBe('#111111');
    expect(computeContrastInk('#fef3c7')).toBe('#111111');
    expect(computeContrastInk('#0f172a')).toBe('#ffffff');
    expect(computeContrastInk('#111111')).toBe('#ffffff');
  });

  it('slugifies non-ASCII filenames while preserving extensions', () => {
    expect(slugifyFilename('My Résumé (Final)!.JPG')).toBe('my-resume-final.jpg');
    expect(slugifyFilename('   ...   ')).toBe('file');
    expect(slugifyFilename('photo.PNG')).toBe('photo.png');
  });
});

describe('schema helpers', () => {
  it('returns logical stage heights', () => {
    expect(stageHeightPx('standard')).toBe(675);
    expect(stageHeightPx('tall')).toBe(900);
  });

  it('generates distinct prefixed IDs', () => {
    const a = createId('el');
    const b = createId('el');
    expect(a.startsWith('el-')).toBe(true);
    expect(a).not.toBe(b);
  });

  it('validates project shape', () => {
    expect(validateProject(null).ok).toBe(false);
    expect(validateProject({}).ok).toBe(false);
    expect(
      validateProject({
        version: '1.0',
        meta: { title: 'Empty', themeId: 'warm-editorial', playbackMode: 'scroll' },
        sections: [],
      }).ok
    ).toBe(false);

    const valid = validateProject({
      version: '1.0',
      meta: {
        title: 'Hello',
        description: '',
        faviconEmoji: '✨',
        themeId: 'warm-editorial',
        playbackMode: 'scroll',
        deckTransition: 'slide',
        ambientEffect: 'none',
        enableParallax: false,
        showProgressBar: true,
      },
      introReveal: {
        enabled: false,
        style: 'envelope',
        headline: 'Open me',
        subtext: '',
        buttonLabel: 'Open',
      },
      sections: [
        {
          id: 's1',
          name: 'Hero',
          stageHeight: 'standard',
          layout: { type: 'blank', slots: {} },
          elements: [],
        },
      ],
      assetManifest: { 'a1': 'assets/pic.png' },
    });
    expect(valid.ok).toBe(true);
  });
});
