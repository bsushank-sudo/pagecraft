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

const VALID_ELEMENT_KINDS = new Set([
  'text',
  'image',
  'note',
  'shape',
  'sticker',
  'button',
]);

export function validateProject(value: unknown): ProjectValidationResult {
  if (!value || typeof value !== 'object') {
    return { ok: false, error: 'Project file must be a JSON object.' };
  }

  const candidate = value as Record<string, unknown>;
  if (candidate.version !== '1.0') {
    return { ok: false, error: 'Unsupported or missing project version (expected "1.0").' };
  }

  if (!candidate.meta || typeof candidate.meta !== 'object') {
    return { ok: false, error: 'Missing project metadata.' };
  }
  const meta = candidate.meta as Record<string, unknown>;
  if (typeof meta.title !== 'string') {
    return { ok: false, error: 'Project title must be text.' };
  }
  if (typeof meta.themeId !== 'string' || !VALID_THEME_IDS.has(meta.themeId as ThemeId)) {
    return { ok: false, error: 'Unknown or missing theme preset.' };
  }
  if (meta.playbackMode !== 'scroll' && meta.playbackMode !== 'deck') {
    return { ok: false, error: 'Playback mode must be "scroll" or "deck".' };
  }

  if (!Array.isArray(candidate.sections) || candidate.sections.length === 0) {
    return { ok: false, error: 'Project must contain at least one section.' };
  }

  for (const rawSection of candidate.sections) {
    if (!rawSection || typeof rawSection !== 'object') {
      return { ok: false, error: 'Each section must be an object.' };
    }
    const sec = rawSection as Record<string, unknown>;
    if (typeof sec.id !== 'string' || !sec.id) {
      return { ok: false, error: 'Each section must have a string id.' };
    }
    if (!sec.layout || typeof sec.layout !== 'object') {
      return { ok: false, error: `Section "${sec.id}" is missing a layout.` };
    }
    const layout = sec.layout as Record<string, unknown>;
    if (typeof layout.type !== 'string' || !VALID_LAYOUT_TYPES.has(layout.type as LayoutType)) {
      return { ok: false, error: `Section "${sec.id}" has an unknown layout type.` };
    }
    if (!Array.isArray(sec.elements)) {
      return { ok: false, error: `Section "${sec.id}" elements must be an array.` };
    }
    for (const rawEl of sec.elements) {
      if (!rawEl || typeof rawEl !== 'object') {
        return { ok: false, error: `Invalid element inside section "${sec.id}".` };
      }
      const el = rawEl as Record<string, unknown>;
      if (typeof el.id !== 'string' || typeof el.kind !== 'string' || !VALID_ELEMENT_KINDS.has(el.kind)) {
        return { ok: false, error: `Unknown element kind inside section "${sec.id}".` };
      }
    }
  }

  return { ok: true, project: value as Project };
}
