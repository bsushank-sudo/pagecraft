import JSZip from 'jszip';
import {
  AmbientEffect,
  ButtonAction,
  CardGridItem,
  DEFAULT_ANIMATION,
  DeckTransition,
  EntranceAnimation,
  FontPairId,
  FontRole,
  FreeformElement,
  GalleryItem,
  HoverEffect,
  IntroReveal,
  PlaybackMode,
  Project,
  STAGE_WIDTH,
  Section,
  ShapeType,
  StageHeight,
  ThemeId,
  ThemeOverrides,
  TimelineItem,
  createId,
  validateProject,
} from '../shared/schema';
import { sanitizeHexColor, sanitizeUrl } from '../shared/escape';
import { FONT_PAIRS } from '../shared/themes';
import { STICKER_CATALOG } from '../shared/stickers';
import {
  AssetMap,
  AssetRecord,
  collectReferencedAssetIds,
} from '../assets/assetStore';

export type ImportResult =
  | {
      ok: true;
      project: Project;
      assets: AssetMap;
      missingAssetIds: string[];
    }
  | { ok: false; error: string };

const EXT_TO_MIME: Record<string, string> = {
  png: 'image/png',
  jpg: 'image/jpeg',
  jpeg: 'image/jpeg',
  webp: 'image/webp',
  gif: 'image/gif',
  svg: 'image/svg+xml',
};

const MIME_TO_EXT: Record<string, string> = {
  'image/png': 'png',
  'image/jpeg': 'jpg',
  'image/webp': 'webp',
  'image/gif': 'gif',
  'image/svg+xml': 'svg',
};

const ALLOWED_IMAGE_MIMES = new Set(Object.keys(MIME_TO_EXT));
const MAX_ASSET_BYTES = 25 * 1024 * 1024;
const SAFE_ASSET_PATH_RE = /^\.?\/?assets\/[^/\\]+$/;

const VALID_THEMES = new Set<ThemeId>([
  'warm-editorial',
  'midnight-keynote',
  'soft-romantic',
  'retro-scrapbook',
  'swiss-minimal',
  'neo-brutalist',
]);
const VALID_TRANSITIONS = new Set<DeckTransition>(['slide', 'fade', 'zoom']);
const VALID_AMBIENTS = new Set<AmbientEffect>([
  'none',
  'sparkles',
  'petals',
  'hearts',
  'gradient-drift',
  'grain',
]);
const VALID_ENTRANCES = new Set<EntranceAnimation>([
  'none',
  'fade',
  'rise',
  'blur',
  'typewriter',
  'spring',
  'zoom',
]);
const VALID_HOVERS = new Set<HoverEffect>(['none', 'lift', 'tilt', 'glow', 'wiggle']);

function guessMimeFromPath(path: string): string {
  const dot = path.lastIndexOf('.');
  if (dot === -1) return 'application/octet-stream';
  const ext = path.slice(dot + 1).toLowerCase();
  return EXT_TO_MIME[ext] ?? 'application/octet-stream';
}

function makeObjectUrl(blob: Blob): string {
  if (typeof URL !== 'undefined' && typeof URL.createObjectURL === 'function') {
    return URL.createObjectURL(blob);
  }
  return '';
}

function findMissingAssetIds(project: Project, assets: AssetMap): string[] {
  const referenced = collectReferencedAssetIds(project);
  const missing: string[] = [];
  for (const id of referenced) {
    if (!assets.has(id)) {
      missing.push(id);
    }
  }
  return missing;
}

function readBlobAsText(blob: Blob): Promise<string> {
  if (typeof blob.text === 'function') {
    return blob.text();
  }
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result ?? ''));
    reader.onerror = () => reject(reader.error ?? new Error('Read failed'));
    reader.readAsText(blob);
  });
}

function readBlobAsArrayBuffer(blob: Blob): Promise<ArrayBuffer> {
  if (typeof blob.arrayBuffer === 'function') {
    return blob.arrayBuffer();
  }
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result as ArrayBuffer);
    reader.onerror = () => reject(reader.error ?? new Error('Read failed'));
    reader.readAsArrayBuffer(blob);
  });
}

function dataUrlToAsset(assetId: string, dataUrl: string): AssetRecord | null {
  const match = /^data:([^;,]+)(;base64)?,([\s\S]*)$/i.exec(dataUrl.trim());
  if (!match) return null;
  const mimeType = match[1].toLowerCase();
  if (!ALLOWED_IMAGE_MIMES.has(mimeType)) return null;
  const isBase64 = Boolean(match[2]);
  const payload = match[3];

  let bytes: Uint8Array;
  try {
    if (isBase64) {
      const binary = atob(payload.replace(/\s+/g, ''));
      if (binary.length > MAX_ASSET_BYTES) return null;
      bytes = new Uint8Array(binary.length);
      for (let i = 0; i < binary.length; i += 1) {
        bytes[i] = binary.charCodeAt(i);
      }
    } else {
      const decoded = decodeURIComponent(payload);
      bytes = new TextEncoder().encode(decoded);
      if (bytes.byteLength > MAX_ASSET_BYTES) return null;
    }
  } catch {
    return null;
  }

  const ext = MIME_TO_EXT[mimeType] ?? 'png';
  const blob = new Blob([bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength) as ArrayBuffer], {
    type: mimeType,
  });
  return {
    id: assetId,
    filename: `${assetId}.${ext}`,
    mimeType,
    blob,
    objectUrl: makeObjectUrl(blob),
  };
}

function parseInlineStyle(el: Element | null): Record<string, string> {
  const map: Record<string, string> = {};
  const raw = el?.getAttribute('style') ?? '';
  for (const part of raw.split(';')) {
    const idx = part.indexOf(':');
    if (idx === -1) continue;
    const key = part.slice(0, idx).trim().toLowerCase();
    const value = part.slice(idx + 1).trim();
    if (key && value) map[key] = value;
  }
  return map;
}

function normalizeHexOrRgb(raw: string | undefined): string | null {
  if (!raw) return null;
  const hex = sanitizeHexColor(raw);
  if (hex) return hex;
  const rgb = /^rgba?\(\s*(\d+)\s*,\s*(\d+)\s*,\s*(\d+)/i.exec(raw.trim());
  if (!rgb) return null;
  const toHex = (n: string) => Math.max(0, Math.min(255, Number(n))).toString(16).padStart(2, '0');
  return `#${toHex(rgb[1])}${toHex(rgb[2])}${toHex(rgb[3])}`;
}

function inlineNodeToMarkdown(node: Node): string {
  if (node.nodeType === 3) {
    return node.textContent ?? '';
  }
  if (node.nodeType !== 1) return '';
  const el = node as Element;
  const tag = el.tagName.toLowerCase();
  if (tag === 'br') return '\n';
  const inner = Array.from(el.childNodes).map(inlineNodeToMarkdown).join('');
  if (tag === 'strong' || tag === 'b') return inner ? `**${inner}**` : '';
  if (tag === 'em' || tag === 'i') return inner ? `*${inner}*` : '';
  if (tag === 'a') {
    const href = sanitizeUrl(el.getAttribute('href') ?? '');
    return href ? `[${inner || href}](${href})` : inner;
  }
  return inner;
}

function htmlContainerToMarkdown(container: ParentNode | null): string {
  if (!container) return '';
  const blocks: string[] = [];
  for (const child of Array.from(container.childNodes)) {
    if (child.nodeType === 3) {
      const txt = (child.textContent ?? '').trim();
      if (txt) blocks.push(txt);
      continue;
    }
    if (child.nodeType !== 1) continue;
    const el = child as Element;
    const tag = el.tagName.toLowerCase();
    if (tag === 'ul' || tag === 'ol') {
      const items = Array.from(el.querySelectorAll(':scope > li'))
        .map((li) => `- ${Array.from(li.childNodes).map(inlineNodeToMarkdown).join('').trim()}`)
        .filter((s) => s !== '- ');
      if (items.length > 0) blocks.push(items.join('\n'));
    } else if (tag === 'p') {
      const text = Array.from(el.childNodes).map(inlineNodeToMarkdown).join('').trim();
      if (text) blocks.push(text);
    } else {
      const text = inlineNodeToMarkdown(el).trim();
      if (text) blocks.push(text);
    }
  }
  return blocks.join('\n\n');
}

function parseFaviconEmoji(doc: Document): string {
  const icon = doc.querySelector('link[rel="icon"]')?.getAttribute('href') ?? '';
  try {
    const decoded = decodeURIComponent(icon);
    const match = /<text[^>]*>([^<]+)<\/text>/i.exec(decoded);
    if (match?.[1]) return match[1].trim();
  } catch {
    // ignore malformed favicon
  }
  return '✨';
}

function parseThemeOverrides(doc: Document, themeId: ThemeId): ThemeOverrides | undefined {
  const styles = Array.from(doc.querySelectorAll('style'))
    .map((s) => s.textContent ?? '')
    .join('\n');
  const escapedTheme = themeId.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const match = new RegExp(`\\.pc-page\\[data-theme="${escapedTheme}"\\]\\s*\\{([^}]+)\\}`).exec(
    styles
  );
  if (!match) return undefined;

  const overrides: ThemeOverrides = {};
  for (const part of match[1].split(';')) {
    const idx = part.indexOf(':');
    if (idx === -1) continue;
    const key = part.slice(0, idx).trim();
    const val = part.slice(idx + 1).trim();
    if (key === '--pc-accent') {
      const hex = normalizeHexOrRgb(val);
      if (hex) overrides.accentColor = hex;
    } else if (key === '--pc-bg') {
      const hex = normalizeHexOrRgb(val);
      if (hex) overrides.bgColor = hex;
    } else if (key === '--pc-font-display') {
      const found = FONT_PAIRS.find((f) => f.display === val);
      if (found) overrides.fontPairId = found.id as FontPairId;
    }
  }
  return Object.keys(overrides).length > 0 ? overrides : undefined;
}

function parseActionElement(
  el: Element | null,
  modals: Map<string, { title: string; body: string }>
): ButtonAction {
  if (!el) return { type: 'link', value: '' };
  if (el.tagName.toLowerCase() === 'a') {
    const href = el.getAttribute('href') ?? '';
    return { type: 'link', value: sanitizeUrl(href) ?? '' };
  }
  const copyVal = el.getAttribute('data-copy');
  if (copyVal !== null) return { type: 'copy', value: copyVal };
  const gotoVal = el.getAttribute('data-goto');
  if (gotoVal !== null) return { type: 'goto-section', value: gotoVal };
  const modalId = el.getAttribute('data-modal-id');
  if (modalId) {
    const payload = modals.get(modalId);
    return {
      type: 'modal',
      value: '',
      modalTitle: payload?.title ?? (el.textContent ?? '').trim(),
      modalBody: payload?.body ?? '',
    };
  }
  return { type: 'link', value: '' };
}

function registerLegacyImage(img: Element | null, assets: AssetMap): string | undefined {
  if (!img) return undefined;
  const src = img.getAttribute('src') ?? '';
  if (!src.startsWith('data:')) return undefined;
  const existingId = img.getAttribute('data-asset-id');
  const assetId = existingId && existingId.trim() ? existingId.trim() : createId('asset');
  if (assets.has(assetId)) return assetId;
  const record = dataUrlToAsset(assetId, src);
  if (!record) return undefined;
  assets.set(assetId, record);
  return assetId;
}

function parseFontRole(rawFontFamily: string | undefined): FontRole {
  const value = (rawFontFamily ?? '').toLowerCase();
  if (value.includes('display')) return 'display';
  if (value.includes('handwriting')) return 'handwriting';
  if (value.includes('mono')) return 'mono';
  return 'body';
}

function parseShapeSvg(svg: Element | null): {
  shapeType: ShapeType;
  fill: string;
  stroke: string;
  strokeWidth: number;
} {
  const child = svg?.firstElementChild;
  if (!child) return { shapeType: 'rect', fill: '#fde68a', stroke: 'none', strokeWidth: 0 };
  const tag = child.tagName.toLowerCase();
  const fill = child.getAttribute('fill') ?? 'transparent';
  const stroke = child.getAttribute('stroke') ?? 'none';
  const strokeWidth = Number(child.getAttribute('stroke-width') ?? 0) || 0;
  let shapeType: ShapeType = 'rect';
  if (tag === 'circle') shapeType = 'circle';
  else if (tag === 'polygon') shapeType = 'star';
  else if (tag === 'line') shapeType = 'line';
  else if (tag === 'rect') shapeType = child.getAttribute('rx') === '30' ? 'pill' : 'rect';
  else if (tag === 'path') {
    shapeType = (child.getAttribute('d') ?? '').startsWith('M50 86') ? 'heart' : 'blob';
  }
  return { shapeType, fill, stroke, strokeWidth };
}

function parseAnimation(animEl: Element | null) {
  const rawEntrance = animEl?.getAttribute('data-entrance') ?? DEFAULT_ANIMATION.entrance;
  const rawHover = animEl?.getAttribute('data-hover') ?? DEFAULT_ANIMATION.hoverEffect;
  const durationMs = Number(animEl?.getAttribute('data-dur'));
  const delayMs = Number(animEl?.getAttribute('data-delay'));
  return {
    entrance: VALID_ENTRANCES.has(rawEntrance as EntranceAnimation)
      ? (rawEntrance as EntranceAnimation)
      : DEFAULT_ANIMATION.entrance,
    hoverEffect: VALID_HOVERS.has(rawHover as HoverEffect)
      ? (rawHover as HoverEffect)
      : DEFAULT_ANIMATION.hoverEffect,
    durationMs: Number.isFinite(durationMs) ? durationMs : DEFAULT_ANIMATION.durationMs,
    delayMs: Number.isFinite(delayMs) ? delayMs : DEFAULT_ANIMATION.delayMs,
  };
}

function parseLegacyPageCraftHtml(doc: Document): ImportResult {
  const pageEl = doc.querySelector('.pc-page');
  if (!pageEl) {
    return {
      ok: false,
      error:
        'This HTML file was not exported from PageCraft. Please open a PageCraft .html, .zip, or project.json file.',
    };
  }

  const rawTheme = pageEl.getAttribute('data-theme') ?? 'warm-editorial';
  const themeId: ThemeId = VALID_THEMES.has(rawTheme as ThemeId)
    ? (rawTheme as ThemeId)
    : 'warm-editorial';
  const playbackMode: PlaybackMode =
    pageEl.getAttribute('data-mode') === 'deck' ? 'deck' : 'scroll';
  const rawTransition = pageEl.getAttribute('data-transition') ?? 'slide';
  const deckTransition: DeckTransition = VALID_TRANSITIONS.has(rawTransition as DeckTransition)
    ? (rawTransition as DeckTransition)
    : 'slide';
  const rawAmbient = pageEl.getAttribute('data-ambient') ?? 'none';
  const ambientEffect: AmbientEffect = VALID_AMBIENTS.has(rawAmbient as AmbientEffect)
    ? (rawAmbient as AmbientEffect)
    : 'none';
  const enableParallax = pageEl.getAttribute('data-parallax') === 'true';
  const showProgressBar = pageEl.getAttribute('data-progress') !== 'false';
  const themeOverrides = parseThemeOverrides(doc, themeId);

  const revealEl = pageEl.querySelector('.pc-reveal-overlay');
  const introReveal: IntroReveal = revealEl
    ? {
        enabled: true,
        style: revealEl.querySelector('.pc-envelope-flap') ? 'envelope' : 'curtain',
        headline: (revealEl.querySelector('.pc-reveal-headline')?.textContent ?? '').trim(),
        subtext: (revealEl.querySelector('.pc-reveal-subtext')?.textContent ?? '').trim(),
        buttonLabel: (revealEl.querySelector('.pc-reveal-btn')?.textContent ?? 'Open').trim(),
      }
    : {
        enabled: false,
        style: 'curtain',
        headline: 'Welcome',
        subtext: '',
        buttonLabel: 'Open',
      };

  const modals = new Map<string, { title: string; body: string }>();
  for (const tpl of Array.from(doc.querySelectorAll('template[id^="modal-data-"]'))) {
    const modalId = tpl.id.slice('modal-data-'.length);
    const title = tpl.getAttribute('data-title') ?? 'Details';
    const content = (tpl as HTMLTemplateElement).content ?? tpl;
    modals.set(modalId, { title, body: htmlContainerToMarkdown(content) });
  }

  const deckDotNames = Array.from(pageEl.querySelectorAll('.pc-deck-dot')).map((btn) => {
    const label = btn.getAttribute('aria-label') ?? '';
    const idx = label.indexOf(':');
    return idx !== -1 ? label.slice(idx + 1).trim() : '';
  });

  const assets: AssetMap = new Map();
  const sections: Section[] = [];

  for (const [secIdx, secEl] of Array.from(pageEl.querySelectorAll('.pc-section')).entries()) {
    const sectionId = secEl.getAttribute('data-section-id') || createId('sec');
    const stageEl = secEl.querySelector('.pc-stage');
    const stageHeight: StageHeight =
      stageEl?.getAttribute('data-stage-height') === 'tall' ? 'tall' : 'standard';
    const stageH = stageHeight === 'tall' ? 900 : 675;
    const secStyles = parseInlineStyle(secEl);
    const backgroundOverride = normalizeHexOrRgb(secStyles.background) ?? undefined;
    const contentEl = secEl.querySelector('.pc-stage-content');

    let layout: Section['layout'] = { type: 'blank', slots: {} };
    let fallbackName = `Section ${secIdx + 1}`;

    const heroSplit = contentEl?.querySelector('.pc-layout-hero-split');
    const heroCentered = contentEl?.querySelector('.pc-layout-hero-centered');
    const letterCard = contentEl?.querySelector('.pc-layout-letter-card');
    const timeline = contentEl?.querySelector('.pc-layout-timeline');
    const gridCards = contentEl?.querySelector('.pc-layout-grid-cards');
    const gallery = contentEl?.querySelector('.pc-layout-gallery');
    const quoteSpotlight = contentEl?.querySelector('.pc-layout-quote-spotlight');

    if (heroSplit) {
      const ctas = Array.from(heroSplit.querySelectorAll('.pc-cta-row .pc-btn'));
      const img = heroSplit.querySelector('.pc-hero-media img');
      const heading = (heroSplit.querySelector('.pc-heading')?.textContent ?? '').trim();
      fallbackName = heading || 'Intro';
      layout = {
        type: 'hero-split',
        slots: {
          eyebrow: (heroSplit.querySelector('.pc-eyebrow')?.textContent ?? '').trim(),
          heading,
          body: htmlContainerToMarkdown(heroSplit.querySelector('.pc-body')),
          ctaLabel: (ctas[0]?.textContent ?? '').trim(),
          ctaAction: parseActionElement(ctas[0] ?? null, modals),
          ...(ctas[1]
            ? {
                secondaryCtaLabel: (ctas[1].textContent ?? '').trim(),
                secondaryCtaAction: parseActionElement(ctas[1], modals),
              }
            : {}),
          portraitAssetId: registerLegacyImage(img, assets),
          portraitAlt: img?.getAttribute('alt') ?? 'Portrait placeholder',
        },
      };
    } else if (heroCentered) {
      const cta = heroCentered.querySelector('.pc-cta-row .pc-btn');
      const img = heroCentered.querySelector('.pc-hero-banner img');
      const heading = (heroCentered.querySelector('.pc-heading')?.textContent ?? '').trim();
      fallbackName = heading || 'Cover';
      layout = {
        type: 'hero-centered',
        slots: {
          eyebrow: (heroCentered.querySelector('.pc-eyebrow')?.textContent ?? '').trim(),
          heading,
          body: htmlContainerToMarkdown(heroCentered.querySelector('.pc-body')),
          ctaLabel: (cta?.textContent ?? '').trim(),
          ctaAction: parseActionElement(cta, modals),
          imageAssetId: registerLegacyImage(img, assets),
          imageAlt: img?.getAttribute('alt') ?? undefined,
        },
      };
    } else if (letterCard) {
      fallbackName = 'Letter';
      layout = {
        type: 'letter-card',
        slots: {
          date: (letterCard.querySelector('.pc-letter-date')?.textContent ?? '').trim(),
          salutation: (letterCard.querySelector('.pc-letter-salutation')?.textContent ?? '').trim(),
          body: htmlContainerToMarkdown(letterCard.querySelector('.pc-letter-body')),
          signature: (letterCard.querySelector('.pc-letter-signature')?.textContent ?? '').trim(),
          sealEmoji: (letterCard.querySelector('.pc-letter-seal')?.textContent ?? '').trim() || undefined,
        },
      };
    } else if (timeline) {
      const heading = (timeline.querySelector('.pc-heading-sm')?.textContent ?? '').trim();
      fallbackName = heading || 'Timeline';
      const items: TimelineItem[] = Array.from(timeline.querySelectorAll('.pc-timeline-item')).map(
        (itemEl) => {
          const modalId = itemEl.querySelector('[data-modal-id]')?.getAttribute('data-modal-id');
          return {
            id: createId('tl'),
            period: (itemEl.querySelector('.pc-timeline-period')?.textContent ?? '').trim(),
            title: (itemEl.querySelector('.pc-timeline-title')?.textContent ?? '').trim(),
            subtitle: (itemEl.querySelector('.pc-timeline-subtitle')?.textContent ?? '').trim(),
            summary: htmlContainerToMarkdown(itemEl.querySelector('.pc-timeline-summary')),
            detail: modalId ? modals.get(modalId)?.body : undefined,
          };
        }
      );
      layout = {
        type: 'timeline',
        slots: {
          eyebrow: (timeline.querySelector('.pc-eyebrow')?.textContent ?? '').trim(),
          heading,
          items,
        },
      };
    } else if (gridCards) {
      const heading = (gridCards.querySelector('.pc-heading-sm')?.textContent ?? '').trim();
      fallbackName = heading || 'Cards';
      const items: CardGridItem[] = Array.from(gridCards.querySelectorAll('.pc-card-item')).map(
        (cardEl) => {
          const thumb = cardEl.querySelector('.pc-card-thumb');
          const linkEl = cardEl.querySelector('a.pc-link-pill');
          const modalId = cardEl.querySelector('button[data-modal-id]')?.getAttribute('data-modal-id');
          const safeLink = linkEl ? sanitizeUrl(linkEl.getAttribute('href') ?? '') : null;
          return {
            id: createId('card'),
            title: (cardEl.querySelector('.pc-card-title')?.textContent ?? '').trim(),
            subtitle: (cardEl.querySelector('.pc-card-subtitle')?.textContent ?? '').trim(),
            description: htmlContainerToMarkdown(cardEl.querySelector('.pc-card-desc')),
            tags: Array.from(cardEl.querySelectorAll('.pc-tag'))
              .map((t) => (t.textContent ?? '').trim())
              .filter(Boolean),
            imageAssetId: registerLegacyImage(thumb, assets),
            ...(safeLink
              ? { linkUrl: safeLink, linkLabel: (linkEl?.textContent ?? 'Open').trim() }
              : {}),
            detail: modalId ? modals.get(modalId)?.body : undefined,
          };
        }
      );
      layout = {
        type: 'grid-cards',
        slots: {
          eyebrow: (gridCards.querySelector('.pc-eyebrow')?.textContent ?? '').trim(),
          heading,
          items,
        },
      };
    } else if (gallery) {
      const heading = (gallery.querySelector('.pc-heading-sm')?.textContent ?? '').trim();
      fallbackName = heading || 'Gallery';
      const items: GalleryItem[] = Array.from(gallery.querySelectorAll('.pc-gallery-card')).map(
        (figEl) => {
          const img = figEl.querySelector('img');
          const caption = (figEl.querySelector('.pc-gallery-caption')?.textContent ?? '').trim();
          return {
            id: createId('gal'),
            imageAssetId: registerLegacyImage(img, assets),
            caption,
            alt: img?.getAttribute('alt') ?? caption,
          };
        }
      );
      layout = {
        type: 'gallery',
        slots: {
          eyebrow: (gallery.querySelector('.pc-eyebrow')?.textContent ?? '').trim(),
          heading,
          items,
        },
      };
    } else if (quoteSpotlight) {
      fallbackName = 'Quote';
      const rawAttr = (quoteSpotlight.querySelector('.pc-quote-attribution')?.textContent ?? '')
        .trim()
        .replace(/^—\s*/, '');
      const subtext = (quoteSpotlight.querySelector('.pc-quote-subtext')?.textContent ?? '').trim();
      layout = {
        type: 'quote-spotlight',
        slots: {
          quote: (quoteSpotlight.querySelector('.pc-quote-text')?.textContent ?? '').trim(),
          attribution: rawAttr,
          ...(subtext ? { subtext } : {}),
        },
      };
    }

    const elements: FreeformElement[] = [];
    for (const elNode of Array.from(secEl.querySelectorAll('.pc-freeform-layer > .pc-el'))) {
      const kind = elNode.getAttribute('data-el-kind');
      const id = elNode.getAttribute('data-el-id') || createId('el');
      const style = parseInlineStyle(elNode);
      const x = (parseFloat(style.left) / 100) * STAGE_WIDTH || 0;
      const y = (parseFloat(style.top) / 100) * stageH || 0;
      const width = (parseFloat(style.width) / 100) * STAGE_WIDTH || 120;
      const height = (parseFloat(style.height) / 100) * stageH || 60;
      const zIndex = Number.isFinite(parseInt(style['z-index'], 10))
        ? parseInt(style['z-index'], 10)
        : 1;
      const opacity = Number.isFinite(parseFloat(style.opacity)) ? parseFloat(style.opacity) : 1;
      const rotMatch = /rotate\(([-\d.]+)deg\)/.exec(style.transform ?? '');
      const rotation = rotMatch ? Number(rotMatch[1]) || 0 : 0;
      const parallaxSpeed = Number(elNode.getAttribute('data-parallax-speed')) || 0;
      const animation = parseAnimation(elNode.querySelector('.pc-el-anim'));
      const base = {
        id,
        x: Math.round(x * 10) / 10,
        y: Math.round(y * 10) / 10,
        width: Math.round(width * 10) / 10,
        height: Math.round(height * 10) / 10,
        rotation,
        zIndex,
        opacity,
        parallaxSpeed,
        animation,
      };

      if (kind === 'text') {
        const inner = elNode.querySelector('.pc-el-text');
        const ts = parseInlineStyle(inner);
        const fontSize = Math.round(((parseFloat(ts['font-size']) || 2) / 100) * STAGE_WIDTH);
        const rawWeight = Number(ts['font-weight']);
        const fontWeight = ([400, 500, 600, 700, 800].includes(rawWeight)
          ? rawWeight
          : 400) as 400 | 500 | 600 | 700 | 800;
        const alignRaw = ts['text-align'];
        const align =
          alignRaw === 'center' || alignRaw === 'right' ? alignRaw : 'left';
        const bgPill = normalizeHexOrRgb(ts.background) ?? undefined;
        const padding = ts.padding
          ? Math.round(((parseFloat(ts.padding) || 0) / 100) * STAGE_WIDTH)
          : undefined;
        elements.push({
          ...base,
          kind: 'text',
          text: htmlContainerToMarkdown(inner?.querySelector('.pc-md') ?? inner),
          fontRole: parseFontRole(ts['font-family']),
          fontSize,
          fontWeight,
          color: normalizeHexOrRgb(ts.color) ?? '#111111',
          align,
          ...(bgPill ? { bgPill } : {}),
          ...(padding !== undefined ? { padding } : {}),
        });
      } else if (kind === 'image') {
        const inner = elNode.querySelector('.pc-el-image');
        const img = inner?.querySelector('img');
        const isStyle = parseInlineStyle(img ?? null);
        const classList = inner?.className ?? '';
        const frameStyle = classList.includes('pc-frame-polaroid')
          ? 'polaroid'
          : classList.includes('pc-frame-shadow')
            ? 'shadow'
            : classList.includes('pc-frame-border')
              ? 'border'
              : 'none';
        const assetId = registerLegacyImage(img ?? null, assets) ?? createId('asset');
        const placeholder = inner?.querySelector('.pc-media-placeholder');
        elements.push({
          ...base,
          kind: 'image',
          assetId,
          alt: img?.getAttribute('alt') ?? (placeholder?.textContent ?? 'Image').trim(),
          fit: isStyle['object-fit'] === 'contain' ? 'contain' : 'cover',
          borderRadius: Math.max(0, parseInt(isStyle['border-radius'] ?? '0', 10) || 0),
          frameStyle,
        });
      } else if (kind === 'note') {
        const noteCard = elNode.querySelector('.pc-note-card');
        const ns = parseInlineStyle(noteCard);
        const cls = noteCard?.className ?? '';
        const tapeStyle = cls.includes('pc-tape-corners')
          ? 'corners'
          : cls.includes('pc-tape-top')
            ? 'top'
            : 'none';
        elements.push({
          ...base,
          kind: 'note',
          text: htmlContainerToMarkdown(noteCard?.querySelector('.pc-md') ?? noteCard),
          tapeStyle,
          fill: normalizeHexOrRgb(ns.background) ?? '#fef3c7',
          inkColor: normalizeHexOrRgb(ns.color) ?? '#272017',
          fontSize: Math.round(((parseFloat(ns['font-size']) || 1.83) / 100) * STAGE_WIDTH),
        });
      } else if (kind === 'shape') {
        const svg = elNode.querySelector('svg');
        const shape = parseShapeSvg(svg);
        elements.push({ ...base, kind: 'shape', ...shape });
      } else if (kind === 'sticker') {
        const svg = elNode.querySelector('svg');
        const ss = parseInlineStyle(svg);
        const ariaLabel = svg?.getAttribute('aria-label') ?? '';
        const isEmoji = svg?.getAttribute('role') === 'img' && Boolean(svg.querySelector('text'));
        const catalogEntry = STICKER_CATALOG.find((s) => s.label === ariaLabel);
        elements.push({
          ...base,
          kind: 'sticker',
          stickerId: catalogEntry?.id ?? 'sparkle',
          color: normalizeHexOrRgb(ss.color) ?? '#f59e0b',
          ...(isEmoji && ariaLabel ? { emoji: ariaLabel } : {}),
        });
      } else if (kind === 'button') {
        const btn = elNode.querySelector('.pc-btn');
        const cls = btn?.className ?? '';
        const styleType = cls.includes('pc-btn-outline')
          ? 'outline'
          : cls.includes('pc-btn-soft')
            ? 'soft'
            : 'solid';
        elements.push({
          ...base,
          kind: 'button',
          label: (btn?.textContent ?? 'Button').trim(),
          action: parseActionElement(btn, modals),
          style: styleType,
        });
      }
    }

    sections.push({
      id: sectionId,
      name: deckDotNames[secIdx] || fallbackName,
      stageHeight,
      ...(backgroundOverride ? { backgroundOverride } : {}),
      layout,
      elements,
    });
  }

  const project: Project = {
    version: '1.0',
    meta: {
      title: (doc.title || 'Imported Page').trim(),
      description: doc.querySelector('meta[name="description"]')?.getAttribute('content') ?? '',
      faviconEmoji: parseFaviconEmoji(doc),
      themeId,
      ...(themeOverrides ? { themeOverrides } : {}),
      playbackMode,
      deckTransition,
      ambientEffect,
      enableParallax,
      showProgressBar,
    },
    introReveal,
    sections,
  };

  const validation = validateProject(project);
  if (!validation.ok) {
    return { ok: false, error: `Could not reconstruct this HTML file: ${validation.error}` };
  }
  const missingAssetIds = findMissingAssetIds(validation.project, assets);
  return { ok: true, project: validation.project, assets, missingAssetIds };
}

async function importHtmlFile(file: File | Blob): Promise<ImportResult> {
  let html: string;
  try {
    html = await readBlobAsText(file);
  } catch {
    return { ok: false, error: 'Could not read that HTML file.' };
  }

  if (typeof DOMParser === 'undefined') {
    return { ok: false, error: 'HTML import requires a browser environment.' };
  }

  const doc = new DOMParser().parseFromString(html, 'text/html');
  const embeddedNode = doc.getElementById('pc-project-data');

  if (embeddedNode && embeddedNode.textContent) {
    let parsed: unknown;
    try {
      parsed = JSON.parse(embeddedNode.textContent);
    } catch {
      return {
        ok: false,
        error: 'The embedded project data in this HTML file could not be parsed.',
      };
    }

    const validation = validateProject(parsed);
    if (!validation.ok) {
      return { ok: false, error: validation.error };
    }

    const assets: AssetMap = new Map();
    for (const img of Array.from(doc.querySelectorAll('img[data-asset-id]'))) {
      const assetId = (img.getAttribute('data-asset-id') ?? '').trim();
      const src = img.getAttribute('src') ?? '';
      if (!assetId || !src.startsWith('data:') || assets.has(assetId)) continue;
      const record = dataUrlToAsset(assetId, src);
      if (record) assets.set(assetId, record);
    }

    const missingAssetIds = findMissingAssetIds(validation.project, assets);
    return { ok: true, project: validation.project, assets, missingAssetIds };
  }

  return parseLegacyPageCraftHtml(doc);
}

export async function importProjectFile(
  file: File | Blob,
  filename: string
): Promise<ImportResult> {
  const lower = filename.toLowerCase();

  if (lower.endsWith('.html') || lower.endsWith('.htm')) {
    return importHtmlFile(file);
  }

  if (lower.endsWith('.json')) {
    let parsed: unknown;
    try {
      const text = await readBlobAsText(file);
      parsed = JSON.parse(text);
    } catch {
      return {
        ok: false,
        error: 'That file is not valid JSON. Please pick an exported .html, .zip, or project.json file.',
      };
    }
    const validation = validateProject(parsed);
    if (!validation.ok) {
      return { ok: false, error: validation.error };
    }
    const assets: AssetMap = new Map();
    const missingAssetIds = findMissingAssetIds(validation.project, assets);
    return { ok: true, project: validation.project, assets, missingAssetIds };
  }

  // Treat anything else (primarily .zip) as a PageCraft ZIP archive.
  let zip: JSZip;
  try {
    const buffer = await readBlobAsArrayBuffer(file);
    zip = await JSZip.loadAsync(buffer);
  } catch {
    return {
      ok: false,
      error:
        'Could not read that file. Please select a .html, .zip, or project.json exported from PageCraft.',
    };
  }

  const projectEntry = zip.file('project.json');
  if (!projectEntry) {
    return {
      ok: false,
      error: 'This ZIP does not contain a project.json file. Export a project from PageCraft to re-edit it.',
    };
  }

  let parsed: unknown;
  try {
    const raw = await projectEntry.async('string');
    parsed = JSON.parse(raw);
  } catch {
    return {
      ok: false,
      error: 'The project.json inside this ZIP could not be parsed.',
    };
  }

  const validation = validateProject(parsed);
  if (!validation.ok) {
    return { ok: false, error: validation.error };
  }

  const assets: AssetMap = new Map();
  const manifest = validation.project.assetManifest ?? {};

  for (const [assetId, relPath] of Object.entries(manifest)) {
    if (typeof relPath !== 'string' || !SAFE_ASSET_PATH_RE.test(relPath)) continue;
    const cleanPath = relPath.replace(/^\.?\//, '');
    const mimeType = guessMimeFromPath(cleanPath);
    if (mimeType === 'application/octet-stream') continue;
    const entry = zip.file(cleanPath);
    if (!entry) continue;
    const rawBlob = await entry.async('blob');
    if (rawBlob.size > MAX_ASSET_BYTES) continue;
    const typedBlob = new Blob([rawBlob], { type: mimeType });
    const nameOnly = cleanPath.split('/').pop() || `${assetId}`;
    assets.set(assetId, {
      id: assetId,
      filename: nameOnly,
      mimeType,
      blob: typedBlob,
      objectUrl: makeObjectUrl(typedBlob),
    });
  }

  const missingAssetIds = findMissingAssetIds(validation.project, assets);
  return { ok: true, project: validation.project, assets, missingAssetIds };
}
