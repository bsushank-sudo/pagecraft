import { describe, expect, it } from 'vitest';
import {
  FONT_PAIRS,
  THEME_PRESETS,
  getFontPair,
  getGoogleFontsUrls,
  getThemePreset,
  resolveThemeOverrideVars,
} from './themes';
import { SHAPE_TYPES, STICKER_CATALOG, renderShapeSvg, renderStickerSvg } from './stickers';

describe('themes', () => {
  it('defines all 6 unique theme presets from the spec', () => {
    const ids = THEME_PRESETS.map((t) => t.id);
    expect(ids).toEqual([
      'warm-editorial',
      'midnight-keynote',
      'soft-romantic',
      'retro-scrapbook',
      'swiss-minimal',
      'neo-brutalist',
    ]);
    expect(getThemePreset('soft-romantic').name).toBe('Soft Romantic');
    expect(FONT_PAIRS.length).toBe(6);
    expect(getFontPair('editorial-serif').display).toContain('serif');
  });

  it('resolves valid hex overrides with contrast-safe ink variables', () => {
    const vars = resolveThemeOverrideVars({
      accentColor: '#ff0066',
      bgColor: '#111827',
      fontPairId: 'retro-mono',
    });
    expect(vars['--pc-accent']).toBe('#ff0066');
    expect(vars['--pc-accent-ink']).toBe('#ffffff');
    expect(vars['--pc-bg']).toBe('#111827');
    expect(vars['--pc-ink']).toBe('#ffffff');
    expect(vars['--pc-font-display']).toBeDefined();
  });

  it('ignores unsafe override colors', () => {
    const vars = resolveThemeOverrideVars({
      accentColor: 'red;background:url(x)',
      bgColor: 'invalid',
    });
    expect(vars).toEqual({});
  });

  it('returns Google Fonts URLs including override font pair', () => {
    const urls = getGoogleFontsUrls('warm-editorial', { fontPairId: 'retro-mono' });
    expect(urls.length).toBeGreaterThanOrEqual(1);
    expect(urls.some((u) => u.includes('fonts.googleapis.com'))).toBe(true);
  });
});

describe('stickers and shapes', () => {
  it('renders crisp SVG markup for built-in stickers and shapes', () => {
    expect(STICKER_CATALOG.length).toBe(10);
    expect(SHAPE_TYPES.length).toBe(7);

    const heart = renderStickerSvg('heart', '#ec4899');
    expect(heart).toContain('<svg');
    expect(heart).toContain('#ec4899');

    const star = renderShapeSvg('star', '#f59e0b', '#111111', 2);
    expect(star).toContain('<svg');
    expect(star).toContain('#f59e0b');
    expect(star).toContain('#111111');
  });

  it('escapes custom emoji safely and falls back on unknown stickers', () => {
    const custom = renderStickerSvg('unknown', '#111111', '<script>x</script>');
    expect(custom).not.toContain('<script>');
    expect(custom).toContain('&lt;script&gt;');
  });
});
