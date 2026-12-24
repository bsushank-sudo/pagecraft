import { FontPairId, ThemeId, ThemeOverrides } from './schema';
import { computeContrastInk, sanitizeHexColor } from './escape';

export interface FontPair {
  id: FontPairId;
  name: string;
  display: string;
  body: string;
  handwriting: string;
  mono: string;
  googleFontsUrl: string;
}

export interface ThemePreset {
  id: ThemeId;
  name: string;
  description: string;
  swatchBg: string;
  swatchAccent: string;
  swatchInk: string;
  defaultFontPairId: FontPairId;
}

export const FONT_PAIRS: FontPair[] = [
  {
    id: 'editorial-serif',
    name: 'Editorial Serif',
    display: `'Fraunces', Georgia, 'Times New Roman', serif`,
    body: `'Plus Jakarta Sans', -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif`,
    handwriting: `'Caveat', 'Segoe Script', cursive`,
    mono: `'JetBrains Mono', ui-monospace, SFMono-Regular, Menlo, monospace`,
    googleFontsUrl:
      'https://fonts.googleapis.com/css2?family=Caveat:wght@500;700&family=Fraunces:opsz,wght@9..144,500;9..144,700&family=JetBrains+Mono:wght@400;600&family=Plus+Jakarta+Sans:wght@400;500;600;700&display=swap',
  },
  {
    id: 'geometric-sans',
    name: 'Geometric Sans',
    display: `'Space Grotesk', -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif`,
    body: `'Inter', -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif`,
    handwriting: `'Caveat', 'Segoe Script', cursive`,
    mono: `'JetBrains Mono', ui-monospace, SFMono-Regular, Menlo, monospace`,
    googleFontsUrl:
      'https://fonts.googleapis.com/css2?family=Caveat:wght@500;700&family=Inter:wght@400;500;600;700&family=JetBrains+Mono:wght@400;600&family=Space+Grotesk:wght@500;700&display=swap',
  },
  {
    id: 'romantic-script',
    name: 'Romantic Serif & Script',
    display: `'Cormorant Garamond', Georgia, serif`,
    body: `'Lora', Georgia, serif`,
    handwriting: `'Caveat', 'Segoe Script', cursive`,
    mono: `'IBM Plex Mono', ui-monospace, SFMono-Regular, monospace`,
    googleFontsUrl:
      'https://fonts.googleapis.com/css2?family=Caveat:wght@500;700&family=Cormorant+Garamond:ital,wght@0,500;0,700;1,500&family=IBM+Plex+Mono:wght@400;500&family=Lora:ital,wght@0,400;0,600;1,400&display=swap',
  },
  {
    id: 'retro-mono',
    name: 'Retro Typewriter',
    display: `'Syne', 'Trebuchet MS', sans-serif`,
    body: `'IBM Plex Mono', ui-monospace, SFMono-Regular, Menlo, monospace`,
    handwriting: `'Caveat', 'Segoe Script', cursive`,
    mono: `'IBM Plex Mono', ui-monospace, SFMono-Regular, Menlo, monospace`,
    googleFontsUrl:
      'https://fonts.googleapis.com/css2?family=Caveat:wght@500;700&family=IBM+Plex+Mono:wght@400;500;700&family=Syne:wght@600;800&display=swap',
  },
  {
    id: 'swiss-grotesque',
    name: 'Swiss Grotesque',
    display: `'Inter', -apple-system, BlinkMacSystemFont, 'Helvetica Neue', sans-serif`,
    body: `'Inter', -apple-system, BlinkMacSystemFont, 'Helvetica Neue', sans-serif`,
    handwriting: `'Caveat', 'Segoe Script', cursive`,
    mono: `'JetBrains Mono', ui-monospace, SFMono-Regular, monospace`,
    googleFontsUrl:
      'https://fonts.googleapis.com/css2?family=Caveat:wght@500;700&family=Inter:wght@400;500;600;700;800&family=JetBrains+Mono:wght@400;600&display=swap',
  },
  {
    id: 'brutal-display',
    name: 'Bold Display',
    display: `'Bricolage Grotesque', 'Arial Black', sans-serif`,
    body: `'DM Sans', -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif`,
    handwriting: `'Caveat', 'Segoe Script', cursive`,
    mono: `'JetBrains Mono', ui-monospace, SFMono-Regular, monospace`,
    googleFontsUrl:
      'https://fonts.googleapis.com/css2?family=Bricolage+Grotesque:wght@600;800&family=Caveat:wght@500;700&family=DM+Sans:wght@400;500;700&family=JetBrains+Mono:wght@400;600&display=swap',
  },
];

export const THEME_PRESETS: ThemePreset[] = [
  {
    id: 'warm-editorial',
    name: 'Warm Editorial',
    description: 'Cream paper, expressive serif, terracotta warmth',
    swatchBg: '#fbf6ee',
    swatchAccent: '#c2410c',
    swatchInk: '#231c16',
    defaultFontPairId: 'editorial-serif',
  },
  {
    id: 'midnight-keynote',
    name: 'Midnight Keynote',
    description: 'Deep slate stage, crisp white type, electric sky',
    swatchBg: '#0b1120',
    swatchAccent: '#38bdf8',
    swatchInk: '#f8fafc',
    defaultFontPairId: 'geometric-sans',
  },
  {
    id: 'soft-romantic',
    name: 'Soft Romantic',
    description: 'Blush ivory glow, delicate serif, rose accent',
    swatchBg: '#fff5f7',
    swatchAccent: '#db2777',
    swatchInk: '#3b1d2a',
    defaultFontPairId: 'romantic-script',
  },
  {
    id: 'retro-scrapbook',
    name: 'Retro Scrapbook',
    description: 'Dotted kraft paper, typewriter feel, stamp red',
    swatchBg: '#f3ebd9',
    swatchAccent: '#b91c1c',
    swatchInk: '#272017',
    defaultFontPairId: 'retro-mono',
  },
  {
    id: 'swiss-minimal',
    name: 'Swiss Minimal',
    description: 'Pure gallery white, crisp rules, cobalt pop',
    swatchBg: '#ffffff',
    swatchAccent: '#1d4ed8',
    swatchInk: '#0a0a0a',
    defaultFontPairId: 'swiss-grotesque',
  },
  {
    id: 'neo-brutalist',
    name: 'Neo-Brutalist',
    description: 'Playful lemon canvas, chunky ink borders, hard shadows',
    swatchBg: '#fef9c3',
    swatchAccent: '#7c3aed',
    swatchInk: '#111111',
    defaultFontPairId: 'brutal-display',
  },
];

export function getThemePreset(id: ThemeId): ThemePreset {
  return THEME_PRESETS.find((t) => t.id === id) ?? THEME_PRESETS[0];
}

export function getFontPair(id: FontPairId): FontPair {
  return FONT_PAIRS.find((f) => f.id === id) ?? FONT_PAIRS[0];
}

export function resolveThemeOverrideVars(overrides?: ThemeOverrides): Record<string, string> {
  if (!overrides) return {};
  const vars: Record<string, string> = {};

  const accent = sanitizeHexColor(overrides.accentColor);
  if (accent) {
    vars['--pc-accent'] = accent;
    vars['--pc-accent-ink'] = computeContrastInk(accent);
  }

  const bg = sanitizeHexColor(overrides.bgColor);
  if (bg) {
    vars['--pc-bg'] = bg;
    const ink = computeContrastInk(bg);
    vars['--pc-ink'] = ink;
    vars['--pc-ink-muted'] =
      ink === '#ffffff' ? 'rgba(255,255,255,0.72)' : 'rgba(17,17,17,0.66)';
    vars['--pc-surface'] =
      ink === '#ffffff' ? 'rgba(255,255,255,0.08)' : 'rgba(255,255,255,0.78)';
    vars['--pc-surface-alt'] =
      ink === '#ffffff' ? 'rgba(255,255,255,0.13)' : 'rgba(17,17,17,0.05)';
    vars['--pc-border'] =
      ink === '#ffffff' ? 'rgba(255,255,255,0.18)' : 'rgba(17,17,17,0.14)';
  }

  if (overrides.fontPairId) {
    const pair = FONT_PAIRS.find((f) => f.id === overrides.fontPairId);
    if (pair) {
      vars['--pc-font-display'] = pair.display;
      vars['--pc-font-body'] = pair.body;
      vars['--pc-font-handwriting'] = pair.handwriting;
      vars['--pc-font-mono'] = pair.mono;
    }
  }

  return vars;
}

export function getGoogleFontsUrls(themeId: ThemeId, overrides?: ThemeOverrides): string[] {
  const preset = getThemePreset(themeId);
  const pairId = overrides?.fontPairId ?? preset.defaultFontPairId;
  const pair = getFontPair(pairId);
  return [pair.googleFontsUrl];
}
