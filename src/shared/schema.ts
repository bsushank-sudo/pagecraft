export type PlaybackMode = 'scroll' | 'deck';
export type DeckTransition = 'slide' | 'fade' | 'zoom';
export type AmbientEffect =
  | 'none'
  | 'sparkles'
  | 'petals'
  | 'hearts'
  | 'gradient-drift'
  | 'grain';
export type StageHeight = 'standard' | 'tall';
export type ThemeId =
  | 'warm-editorial'
  | 'midnight-keynote'
  | 'soft-romantic'
  | 'retro-scrapbook'
  | 'swiss-minimal'
  | 'neo-brutalist';

export type FontPairId =
  | 'editorial-serif'
  | 'geometric-sans'
  | 'romantic-script'
  | 'retro-mono'
  | 'swiss-grotesque'
  | 'brutal-display';

export type FontRole = 'display' | 'body' | 'handwriting' | 'mono';

export type EntranceAnimation =
  | 'none'
  | 'fade'
  | 'rise'
  | 'blur'
  | 'typewriter'
  | 'spring'
  | 'zoom';

export type HoverEffect = 'none' | 'lift' | 'tilt' | 'glow' | 'wiggle';

export interface AnimationSpec {
  entrance: EntranceAnimation;
  durationMs: number;
  delayMs: number;
  hoverEffect: HoverEffect;
}

export interface ThemeOverrides {
  accentColor?: string;
  bgColor?: string;
  fontPairId?: FontPairId;
}

export interface IntroReveal {
  enabled: boolean;
  style: 'envelope' | 'curtain';
  headline: string;
  subtext: string;
  buttonLabel: string;
}

export interface ButtonAction {
  type: 'link' | 'copy' | 'modal' | 'goto-section';
  value: string;
  modalTitle?: string;
  modalBody?: string;
}

export type LayoutType =
  | 'hero-split'
  | 'hero-centered'
  | 'letter-card'
  | 'timeline'
  | 'grid-cards'
  | 'gallery'
  | 'quote-spotlight'
  | 'blank';

export interface HeroSplitSlots {
  eyebrow: string;
  heading: string;
  body: string;
  ctaLabel: string;
  ctaAction: ButtonAction;
  secondaryCtaLabel?: string;
  secondaryCtaAction?: ButtonAction;
  portraitAssetId?: string;
  portraitAlt?: string;
}

export interface HeroCenteredSlots {
  eyebrow: string;
  heading: string;
  body: string;
  ctaLabel: string;
  ctaAction: ButtonAction;
  imageAssetId?: string;
  imageAlt?: string;
}

export interface LetterCardSlots {
  date: string;
  salutation: string;
  body: string;
  signature: string;
  sealEmoji?: string;
}

export interface TimelineItem {
  id: string;
  period: string;
  title: string;
  subtitle: string;
  summary: string;
  detail?: string;
}

export interface TimelineSlots {
  eyebrow: string;
  heading: string;
  items: TimelineItem[];
}

export interface CardGridItem {
  id: string;
  title: string;
  subtitle: string;
  description: string;
  tags: string[];
  imageAssetId?: string;
  linkUrl?: string;
  linkLabel?: string;
  detail?: string;
}

export interface GridCardsSlots {
  eyebrow: string;
  heading: string;
  items: CardGridItem[];
}

export interface GalleryItem {
  id: string;
  imageAssetId?: string;
  caption: string;
  alt: string;
}

export interface GallerySlots {
  eyebrow: string;
  heading: string;
  items: GalleryItem[];
}

export interface QuoteSpotlightSlots {
  quote: string;
  attribution: string;
  subtext?: string;
}

export interface BlankSlots {
  hint?: string;
}

export type SectionLayout =
  | { type: 'hero-split'; slots: HeroSplitSlots }
  | { type: 'hero-centered'; slots: HeroCenteredSlots }
  | { type: 'letter-card'; slots: LetterCardSlots }
  | { type: 'timeline'; slots: TimelineSlots }
  | { type: 'grid-cards'; slots: GridCardsSlots }
  | { type: 'gallery'; slots: GallerySlots }
  | { type: 'quote-spotlight'; slots: QuoteSpotlightSlots }
  | { type: 'blank'; slots: BlankSlots };

export interface FreeformElementBase {
  id: string;
  x: number;
  y: number;
  width: number;
  height: number;
  rotation: number;
  zIndex: number;
  opacity: number;
  animation: AnimationSpec;
  parallaxSpeed: number;
}

export interface TextElement extends FreeformElementBase {
  kind: 'text';
  text: string;
  fontRole: FontRole;
  fontSize: number;
  fontWeight: 400 | 500 | 600 | 700 | 800;
  color: string;
  align: 'left' | 'center' | 'right';
  bgPill?: string;
  padding?: number;
}

export interface ImageElement extends FreeformElementBase {
  kind: 'image';
  assetId: string;
  alt: string;
  fit: 'cover' | 'contain';
  borderRadius: number;
  frameStyle: 'none' | 'polaroid' | 'shadow' | 'border';
}

export interface NoteElement extends FreeformElementBase {
  kind: 'note';
  text: string;
  tapeStyle: 'none' | 'top' | 'corners';
  fill: string;
  inkColor: string;
  fontSize?: number;
}

export type ShapeType = 'rect' | 'circle' | 'pill' | 'star' | 'heart' | 'line' | 'blob';

export interface ShapeElement extends FreeformElementBase {
  kind: 'shape';
  shapeType: ShapeType;
  fill: string;
  stroke: string;
  strokeWidth: number;
}

export interface StickerElement extends FreeformElementBase {
  kind: 'sticker';
  stickerId: string;
  color: string;
  emoji?: string;
}

export interface ButtonElement extends FreeformElementBase {
  kind: 'button';
  label: string;
  action: ButtonAction;
  style: 'solid' | 'outline' | 'soft';
}

export type FreeformElement =
  | TextElement
  | ImageElement
  | NoteElement
  | ShapeElement
  | StickerElement
  | ButtonElement;

export interface Section {
  id: string;
  name: string;
  stageHeight: StageHeight;
  backgroundOverride?: string;
  layout: SectionLayout;
  elements: FreeformElement[];
}

export interface ProjectMeta {
  title: string;
  description: string;
  faviconEmoji: string;
  themeId: ThemeId;
  themeOverrides?: ThemeOverrides;
  playbackMode: PlaybackMode;
  deckTransition: DeckTransition;
  ambientEffect: AmbientEffect;
  enableParallax: boolean;
  showProgressBar: boolean;
}

export interface Project {
  version: '1.0';
  meta: ProjectMeta;
  introReveal: IntroReveal;
  sections: Section[];
  assetManifest?: Record<string, string>;
}

export type ProjectValidationResult =
  | { ok: true; project: Project }
  | { ok: false; error: string };

export const STAGE_WIDTH = 1200;

export function stageHeightPx(height: StageHeight): number {
  return height === 'tall' ? 900 : 675;
}

let fallbackCounter = 0;

export function createId(prefix = 'id'): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return `${prefix}-${crypto.randomUUID().slice(0, 8)}`;
  }
  fallbackCounter += 1;
  return `${prefix}-${Date.now().toString(36)}-${fallbackCounter}`;
}

export const DEFAULT_ANIMATION: AnimationSpec = {
  entrance: 'rise',
  durationMs: 650,
  delayMs: 0,
  hoverEffect: 'none',
};

const VALID_LAYOUT_TYPES = new Set<LayoutType>([
  'hero-split',
  'hero-centered',
  'letter-card',
  'timeline',
  'grid-cards',
  'gallery',
  'quote-spotlight',
  'blank',
]);

const VALID_THEME_IDS = new Set<ThemeId>([
  'warm-editorial',
  'midnight-keynote',
  'soft-romantic',
  'retro-scrapbook',
  'swiss-minimal',
  'neo-brutalist',
]);

const VALID_STAGE_HEIGHTS = new Set<StageHeight>(['standard', 'tall']);
const VALID_DECK_TRANSITIONS = new Set<DeckTransition>(['slide', 'fade', 'zoom']);
const VALID_AMBIENT_EFFECTS = new Set<AmbientEffect>([
  'none',
  'sparkles',
  'petals',
  'hearts',
  'gradient-drift',
  'grain',
]);
const VALID_FRAME_STYLES = new Set(['none', 'polaroid', 'shadow', 'border']);
const VALID_FITS = new Set(['cover', 'contain']);
const VALID_TAPE_STYLES = new Set(['none', 'top', 'corners']);
const VALID_FONT_WEIGHTS = new Set([400, 500, 600, 700, 800]);
const VALID_ACTION_TYPES = new Set(['link', 'copy', 'modal', 'goto-section']);
const VALID_ELEMENT_KINDS = new Set(['text', 'image', 'note', 'shape', 'sticker', 'button']);
const VALID_ENTRANCES = new Set([
  'none',
  'fade',
  'rise',
  'blur',
  'typewriter',
  'spring',
  'zoom',
]);
const VALID_HOVERS = new Set(['none', 'lift', 'tilt', 'glow', 'wiggle']);

function isPlainObject(v: unknown): v is Record<string, unknown> {
  return Boolean(v) && typeof v === 'object' && !Array.isArray(v);
}

function isValidAction(action: unknown): boolean {
  return (
    isPlainObject(action) &&
    typeof action.type === 'string' &&
    VALID_ACTION_TYPES.has(action.type) &&
    typeof action.value === 'string'
  );
}

function isValidAnimation(anim: unknown): boolean {
  return (
    isPlainObject(anim) &&
    typeof anim.entrance === 'string' &&
    VALID_ENTRANCES.has(anim.entrance) &&
    typeof anim.hoverEffect === 'string' &&
    VALID_HOVERS.has(anim.hoverEffect) &&
    typeof anim.durationMs === 'number' &&
    Number.isFinite(anim.durationMs) &&
    typeof anim.delayMs === 'number' &&
    Number.isFinite(anim.delayMs)
  );
}

export function validateProject(value: unknown): ProjectValidationResult {
  if (!isPlainObject(value)) {
    return { ok: false, error: 'Project file must be a JSON object.' };
  }

  if (value.version !== '1.0') {
    return { ok: false, error: 'Unsupported or missing project version (expected "1.0").' };
  }

  if (!isPlainObject(value.meta)) {
    return { ok: false, error: 'Missing project metadata.' };
  }
  const meta = value.meta;
  if (typeof meta.title !== 'string') {
    return { ok: false, error: 'Project title must be text.' };
  }
  if (typeof meta.themeId !== 'string' || !VALID_THEME_IDS.has(meta.themeId as ThemeId)) {
    return { ok: false, error: 'Unknown or missing theme preset.' };
  }
  if (meta.playbackMode !== 'scroll' && meta.playbackMode !== 'deck') {
    return { ok: false, error: 'Playback mode must be "scroll" or "deck".' };
  }
  if (
    meta.deckTransition !== undefined &&
    (typeof meta.deckTransition !== 'string' ||
      !VALID_DECK_TRANSITIONS.has(meta.deckTransition as DeckTransition))
  ) {
    return { ok: false, error: 'Invalid deck transition value.' };
  }
  if (
    meta.ambientEffect !== undefined &&
    (typeof meta.ambientEffect !== 'string' ||
      !VALID_AMBIENT_EFFECTS.has(meta.ambientEffect as AmbientEffect))
  ) {
    return { ok: false, error: 'Invalid ambient effect value.' };
  }

  if (!isPlainObject(value.introReveal)) {
    return { ok: false, error: 'Missing or invalid introReveal configuration.' };
  }
  const reveal = value.introReveal;
  if (
    typeof reveal.enabled !== 'boolean' ||
    (reveal.style !== 'envelope' && reveal.style !== 'curtain') ||
    typeof reveal.headline !== 'string' ||
    typeof reveal.buttonLabel !== 'string'
  ) {
    return { ok: false, error: 'Invalid introReveal fields.' };
  }

  if (value.assetManifest !== undefined) {
    if (!isPlainObject(value.assetManifest)) {
      return { ok: false, error: 'assetManifest must be an object mapping asset IDs to paths.' };
    }
    for (const [k, v] of Object.entries(value.assetManifest)) {
      if (typeof k !== 'string' || typeof v !== 'string') {
        return { ok: false, error: 'assetManifest entries must be string paths.' };
      }
    }
  }

  if (!Array.isArray(value.sections) || value.sections.length === 0) {
    return { ok: false, error: 'Project must contain at least one section.' };
  }

  for (const rawSection of value.sections) {
    if (!isPlainObject(rawSection)) {
      return { ok: false, error: 'Each section must be an object.' };
    }
    if (typeof rawSection.id !== 'string' || !rawSection.id) {
      return { ok: false, error: 'Each section must have a string id.' };
    }
    if (
      typeof rawSection.stageHeight !== 'string' ||
      !VALID_STAGE_HEIGHTS.has(rawSection.stageHeight as StageHeight)
    ) {
      return { ok: false, error: `Section "${rawSection.id}" has an invalid stageHeight.` };
    }
    if (!isPlainObject(rawSection.layout)) {
      return { ok: false, error: `Section "${rawSection.id}" is missing a layout.` };
    }
    const layout = rawSection.layout;
    if (typeof layout.type !== 'string' || !VALID_LAYOUT_TYPES.has(layout.type as LayoutType)) {
      return { ok: false, error: `Section "${rawSection.id}" has an unknown layout type.` };
    }
    if (!isPlainObject(layout.slots)) {
      return { ok: false, error: `Section "${rawSection.id}" layout slots must be an object.` };
    }

    if (layout.type === 'timeline' || layout.type === 'grid-cards' || layout.type === 'gallery') {
      if (!Array.isArray(layout.slots.items)) {
        return { ok: false, error: `Section "${rawSection.id}" items must be an array.` };
      }
      if (layout.type === 'grid-cards') {
        for (const item of layout.slots.items) {
          if (!isPlainObject(item) || !Array.isArray(item.tags)) {
            return { ok: false, error: `Card item in "${rawSection.id}" is missing tags array.` };
          }
        }
      }
    }

    if (!Array.isArray(rawSection.elements)) {
      return { ok: false, error: `Section "${rawSection.id}" elements must be an array.` };
    }
    for (const rawEl of rawSection.elements) {
      if (!isPlainObject(rawEl)) {
        return { ok: false, error: `Invalid element inside section "${rawSection.id}".` };
      }
      if (
        typeof rawEl.id !== 'string' ||
        typeof rawEl.kind !== 'string' ||
        !VALID_ELEMENT_KINDS.has(rawEl.kind)
      ) {
        return { ok: false, error: `Unknown element kind inside section "${rawSection.id}".` };
      }
      if (!isValidAnimation(rawEl.animation)) {
        return { ok: false, error: `Element "${rawEl.id}" has invalid animation settings.` };
      }
      if (rawEl.kind === 'image') {
        if (!VALID_FRAME_STYLES.has(String(rawEl.frameStyle)) || !VALID_FITS.has(String(rawEl.fit))) {
          return { ok: false, error: `Image element "${rawEl.id}" has invalid frameStyle or fit.` };
        }
      } else if (rawEl.kind === 'note') {
        if (!VALID_TAPE_STYLES.has(String(rawEl.tapeStyle))) {
          return { ok: false, error: `Note element "${rawEl.id}" has invalid tapeStyle.` };
        }
      } else if (rawEl.kind === 'text') {
        if (!VALID_FONT_WEIGHTS.has(Number(rawEl.fontWeight))) {
          return { ok: false, error: `Text element "${rawEl.id}" has invalid fontWeight.` };
        }
      } else if (rawEl.kind === 'button') {
        if (!isValidAction(rawEl.action)) {
          return { ok: false, error: `Button element "${rawEl.id}" has invalid action.` };
        }
      }
    }
  }

  return { ok: true, project: value as unknown as Project };
}
