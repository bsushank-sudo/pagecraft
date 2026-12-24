const HTML_ESCAPE_MAP: Record<string, string> = {
  '&': '&amp;',
  '<': '&lt;',
  '>': '&gt;',
  '"': '&quot;',
  "'": '&#39;',
};

export function escapeHtml(value: string): string {
  return String(value).replace(/[&<>"']/g, (ch) => HTML_ESCAPE_MAP[ch] ?? ch);
}

const ALLOWED_PROTOCOLS = new Set(['https:', 'http:', 'mailto:', 'tel:']);

export function sanitizeUrl(raw: string): string | null {
  const trimmed = raw.trim();
  if (!trimmed) return null;
  if (trimmed.startsWith('#')) {
    return /^#[A-Za-z0-9_-]+$/.test(trimmed) ? trimmed : null;
  }
  try {
    const parsed = new URL(trimmed);
    if (ALLOWED_PROTOCOLS.has(parsed.protocol.toLowerCase())) {
      return trimmed;
    }
    return null;
  } catch {
    return null;
  }
}

const HEX_COLOR_RE = /^#([0-9a-fA-F]{3}|[0-9a-fA-F]{6})$/;

export function sanitizeHexColor(value: string | undefined): string | null {
  if (!value) return null;
  const trimmed = value.trim();
  return HEX_COLOR_RE.test(trimmed) ? trimmed : null;
}

function expandHex(hex: string): [number, number, number] {
  const clean = hex.slice(1);
  if (clean.length === 3) {
    return [
      parseInt(clean[0] + clean[0], 16),
      parseInt(clean[1] + clean[1], 16),
      parseInt(clean[2] + clean[2], 16),
    ];
  }
  return [
    parseInt(clean.slice(0, 2), 16),
    parseInt(clean.slice(2, 4), 16),
    parseInt(clean.slice(4, 6), 16),
  ];
}

function relativeLuminance(hex: string): number {
  const [r, g, b] = expandHex(hex).map((c) => {
    const s = c / 255;
    return s <= 0.03928 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4);
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

export function computeContrastInk(hexBg: string): string {
  const valid = sanitizeHexColor(hexBg);
  if (!valid) return '#111111';
  const lum = relativeLuminance(valid);
  return lum > 0.42 ? '#111111' : '#ffffff';
}

export function slugifyFilename(name: string): string {
  const trimmed = name.trim();
  if (!trimmed) return 'file';

  const lastDot = trimmed.lastIndexOf('.');
  let base = trimmed;
  let ext = '';
  if (lastDot > 0 && lastDot < trimmed.length - 1) {
    base = trimmed.slice(0, lastDot);
    ext = trimmed
      .slice(lastDot + 1)
      .toLowerCase()
      .replace(/[^a-z0-9]/g, '');
  }

  const slug = base
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');

  const safeBase = slug || 'file';
  return ext ? `${safeBase}.${ext}` : safeBase;
}
