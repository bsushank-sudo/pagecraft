import { ShapeType } from './schema';
import { escapeHtml, sanitizeHexColor } from './escape';

export interface StickerDef {
  id: string;
  label: string;
  body: string;
}

export const STICKER_CATALOG: StickerDef[] = [
  {
    id: 'sparkle',
    label: 'Sparkle',
    body: `<path d="M12 2l2.2 6.8L21 11l-6.8 2.2L12 20l-2.2-6.8L3 11l6.8-2.2L12 2z" fill="currentColor"/>`,
  },
  {
    id: 'heart',
    label: 'Heart',
    body: `<path d="M12 20.6s-7.5-4.7-9.5-9.1C1 8.1 3.1 4.5 6.8 4.5c2.2 0 3.9 1.2 5.2 2.9 1.3-1.7 3-2.9 5.2-2.9 3.7 0 5.8 3.6 4.3 7-2 4.4-9.5 9.1-9.5 9.1z" fill="currentColor"/>`,
  },
  {
    id: 'stamp',
    label: 'Stamp',
    body: `<rect x="2.5" y="5" width="19" height="14" rx="2" fill="none" stroke="currentColor" stroke-width="2" stroke-dasharray="3 2"/><circle cx="12" cy="12" r="3.2" fill="currentColor"/>`,
  },
  {
    id: 'arrow',
    label: 'Arrow',
    body: `<path d="M4 16c4-8 10-9 15-6m0 0l-3.8-2.4M19 10l-1.5 4.2" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/>`,
  },
  {
    id: 'tape',
    label: 'Tape',
    body: `<path d="M2 8l20-2 1 10-20 2z" fill="currentColor" fill-opacity="0.72" stroke="currentColor" stroke-opacity="0.25" stroke-width="0.6"/>`,
  },
  {
    id: 'flower',
    label: 'Flower',
    body: `<g fill="currentColor"><circle cx="12" cy="6.2" r="3.2"/><circle cx="17.5" cy="10.2" r="3.2"/><circle cx="15.4" cy="16.6" r="3.2"/><circle cx="8.6" cy="16.6" r="3.2"/><circle cx="6.5" cy="10.2" r="3.2"/><circle cx="12" cy="12" r="2.7" fill="#fef3c7"/></g>`,
  },
  {
    id: 'crown',
    label: 'Crown',
    body: `<path d="M3 18l1.6-9.2L9.2 13 12 6l2.8 7 4.6-4.2L21 18H3z" fill="currentColor" stroke="currentColor" stroke-width="1" stroke-linejoin="round"/>`,
  },
  {
    id: 'pin',
    label: 'Pin',
    body: `<path d="M12 2a5 5 0 00-5 5c0 4 5 11 5 11s5-7 5-11a5 5 0 00-5-5zm0 7.2a2.2 2.2 0 110-4.4 2.2 2.2 0 010 4.4z" fill="currentColor"/>`,
  },
  {
    id: 'ribbon',
    label: 'Ribbon',
    body: `<path d="M6 3h12v18l-6-4-6 4V3z" fill="currentColor"/>`,
  },
  {
    id: 'check',
    label: 'Check',
    body: `<circle cx="12" cy="12" r="9.5" fill="currentColor"/><path d="M8 12.4l2.7 2.8L16.3 9" fill="none" stroke="#ffffff" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/>`,
  },
];

export const SHAPE_TYPES: ShapeType[] = [
  'rect',
  'circle',
  'pill',
  'star',
  'heart',
  'line',
  'blob',
];

function sanitizeSvgColor(value: string | undefined, fallback: string): string {
  if (!value) return fallback;
  const trimmed = value.trim().toLowerCase();
  if (trimmed === 'none' || trimmed === 'transparent') return trimmed;
  return sanitizeHexColor(value) ?? fallback;
}

export function renderStickerSvg(
  stickerId: string,
  color: string,
  customEmoji?: string
): string {
  const safeColor = sanitizeHexColor(color) ?? '#f59e0b';
  if (customEmoji && customEmoji.trim()) {
    return `<svg viewBox="0 0 24 24" width="100%" height="100%" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="${escapeHtml(customEmoji)}"><text x="12" y="17" text-anchor="middle" font-size="16">${escapeHtml(customEmoji)}</text></svg>`;
  }
  const found = STICKER_CATALOG.find((s) => s.id === stickerId);
  if (!found) {
    return `<svg viewBox="0 0 24 24" width="100%" height="100%" xmlns="http://www.w3.org/2000/svg" style="color:${safeColor}"><circle cx="12" cy="12" r="8" fill="currentColor"/></svg>`;
  }
  return `<svg viewBox="0 0 24 24" width="100%" height="100%" xmlns="http://www.w3.org/2000/svg" style="color:${safeColor}" aria-label="${escapeHtml(found.label)}">${found.body}</svg>`;
}

export function renderShapeSvg(
  shapeType: ShapeType | string,
  fill: string,
  stroke: string,
  strokeWidth: number
): string {
  const safeFill = sanitizeSvgColor(fill, 'transparent');
  const safeStroke = sanitizeSvgColor(stroke, 'none');
  const sw = Number.isFinite(strokeWidth) ? Math.max(0, Math.min(24, strokeWidth)) : 0;

  let shapeBody = '';
  switch (shapeType) {
    case 'circle':
      shapeBody = `<circle cx="50" cy="50" r="44" fill="${safeFill}" stroke="${safeStroke}" stroke-width="${sw}"/>`;
      break;
    case 'pill':
      shapeBody = `<rect x="4" y="20" width="92" height="60" rx="30" fill="${safeFill}" stroke="${safeStroke}" stroke-width="${sw}"/>`;
      break;
    case 'star':
      shapeBody = `<polygon points="50,6 62,36 94,38 69,58 78,90 50,72 22,90 31,58 6,38 38,36" fill="${safeFill}" stroke="${safeStroke}" stroke-width="${sw}" stroke-linejoin="round"/>`;
      break;
    case 'heart':
      shapeBody = `<path d="M50 86C50 86 10 61 10 34C10 19 22 10 34 10C42 10 47 14 50 20C53 14 58 10 66 10C78 10 90 19 90 34C90 61 50 86 50 86Z" fill="${safeFill}" stroke="${safeStroke}" stroke-width="${sw}" stroke-linejoin="round"/>`;
      break;
    case 'line':
      shapeBody = `<line x1="4" y1="50" x2="96" y2="50" stroke="${safeStroke !== 'none' ? safeStroke : safeFill}" stroke-width="${Math.max(2, sw || 4)}" stroke-linecap="round"/>`;
      break;
    case 'blob':
      shapeBody = `<path d="M54 9c17 1 31 12 36 28s1 34-12 45-33 13-48 5S5 63 8 44 20 14 36 10c6-2 12-2 18-1z" fill="${safeFill}" stroke="${safeStroke}" stroke-width="${sw}"/>`;
      break;
    case 'rect':
    default:
      shapeBody = `<rect x="4" y="4" width="92" height="92" rx="12" fill="${safeFill}" stroke="${safeStroke}" stroke-width="${sw}"/>`;
      break;
  }

  return `<svg viewBox="0 0 100 100" preserveAspectRatio="none" width="100%" height="100%" xmlns="http://www.w3.org/2000/svg">${shapeBody}</svg>`;
}
