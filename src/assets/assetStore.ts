import { createId, Project } from '../shared/schema';
import { slugifyFilename } from '../shared/escape';

export interface AssetRecord {
  id: string;
  filename: string;
  mimeType: string;
  blob: Blob;
  objectUrl: string;
  isBuiltin?: boolean;
}

export type AssetMap = Map<string, AssetRecord>;

export const ALLOWED_IMAGE_TYPES = [
  'image/png',
  'image/jpeg',
  'image/webp',
  'image/gif',
  'image/svg+xml',
] as const;

const ALLOWED_SET = new Set<string>(ALLOWED_IMAGE_TYPES);
const MAX_UPLOAD_BYTES = 25 * 1024 * 1024;
const MAX_IMAGE_DIM = 1600;
const COMPRESS_QUALITY = 0.85;

export function computeScaledDimensions(
  width: number,
  height: number,
  maxDim = MAX_IMAGE_DIM
): { width: number; height: number; scaled: boolean } {
  if (width <= 0 || height <= 0) {
    return { width: 1, height: 1, scaled: false };
  }
  const longest = Math.max(width, height);
  if (longest <= maxDim) {
    return { width, height, scaled: false };
  }
  const ratio = maxDim / longest;
  return {
    width: Math.max(1, Math.round(width * ratio)),
    height: Math.max(1, Math.round(height * ratio)),
    scaled: true,
  };
}

export function allocateUniqueFilename(desiredName: string, existingNames: Set<string>): string {
  const safe = slugifyFilename(desiredName);
  if (!existingNames.has(safe)) {
    existingNames.add(safe);
    return safe;
  }

  const dot = safe.lastIndexOf('.');
  const base = dot > 0 ? safe.slice(0, dot) : safe;
  const ext = dot > 0 ? safe.slice(dot) : '';

  let counter = 2;
  while (existingNames.has(`${base}-${counter}${ext}`)) {
    counter += 1;
  }
  const unique = `${base}-${counter}${ext}`;
  existingNames.add(unique);
  return unique;
}

export function validateImageFile(file: {
  name: string;
  type: string;
  size: number;
}): { ok: true } | { ok: false; error: string } {
  const lowerName = file.name.toLowerCase();
  const lowerType = file.type.toLowerCase();

  if (
    lowerType === 'image/heic' ||
    lowerType === 'image/heif' ||
    lowerName.endsWith('.heic') ||
    lowerName.endsWith('.heif')
  ) {
    return {
      ok: false,
      error: 'HEIC photos are not supported in browsers yet. Please export or convert it to PNG, JPG, or WebP.',
    };
  }

  if (!ALLOWED_SET.has(lowerType)) {
    return {
      ok: false,
      error: 'Unsupported image format. Please choose a PNG, JPG, WebP, GIF, or SVG file.',
    };
  }

  if (file.size > MAX_UPLOAD_BYTES) {
    return {
      ok: false,
      error: 'That image is larger than 25 MB. Please choose a smaller image.',
    };
  }

  return { ok: true };
}

export function collectReferencedAssetIds(project: Project): Set<string> {
  const ids = new Set<string>();

  for (const section of project.sections) {
    const { layout, elements } = section;
    switch (layout.type) {
      case 'hero-split':
        if (layout.slots.portraitAssetId) ids.add(layout.slots.portraitAssetId);
        break;
      case 'hero-centered':
        if (layout.slots.imageAssetId) ids.add(layout.slots.imageAssetId);
        break;
      case 'grid-cards':
        for (const item of layout.slots.items) {
          if (item.imageAssetId) ids.add(item.imageAssetId);
        }
        break;
      case 'gallery':
        for (const item of layout.slots.items) {
          if (item.imageAssetId) ids.add(item.imageAssetId);
        }
        break;
      default:
        break;
    }

    for (const el of elements) {
      if (el.kind === 'image' && el.assetId) {
        ids.add(el.assetId);
      }
    }
  }

  return ids;
}

function loadHtmlImage(url: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error('Could not decode image file.'));
    img.src = url;
  });
}

function canvasToBlob(
  canvas: HTMLCanvasElement,
  mimeType: string,
  quality: number
): Promise<Blob | null> {
  return new Promise((resolve) => canvas.toBlob(resolve, mimeType, quality));
}

export async function processImageUpload(
  file: File,
  existingAssets: AssetMap
): Promise<AssetRecord> {
  const check = validateImageFile(file);
  if (!check.ok) {
    throw new Error(check.error);
  }

  const existingNames = new Set<string>();
  for (const record of existingAssets.values()) {
    existingNames.add(record.filename);
  }
  const filename = allocateUniqueFilename(file.name, existingNames);
  const id = createId('asset');

  // Keep animated GIFs and SVGs verbatim without canvas re-encoding.
  if (file.type === 'image/gif' || file.type === 'image/svg+xml') {
    const objectUrl = URL.createObjectURL(file);
    return {
      id,
      filename,
      mimeType: file.type,
      blob: file,
      objectUrl,
    };
  }

  const tempUrl = URL.createObjectURL(file);
  try {
    const img = await loadHtmlImage(tempUrl);
    const dims = computeScaledDimensions(img.naturalWidth || img.width, img.naturalHeight || img.height);
    if (!dims.scaled) {
      const objectUrl = URL.createObjectURL(file);
      return {
        id,
        filename,
        mimeType: file.type,
        blob: file,
        objectUrl,
      };
    }

    const canvas = document.createElement('canvas');
    canvas.width = dims.width;
    canvas.height = dims.height;
    const ctx = canvas.getContext('2d');
    if (!ctx) {
      const objectUrl = URL.createObjectURL(file);
      return { id, filename, mimeType: file.type, blob: file, objectUrl };
    }
    ctx.drawImage(img, 0, 0, dims.width, dims.height);

    const outType =
      file.type === 'image/png'
        ? 'image/png'
        : file.type === 'image/webp'
          ? 'image/webp'
          : 'image/jpeg';
    const resizedBlob = await canvasToBlob(canvas, outType, COMPRESS_QUALITY);
    const finalBlob = resizedBlob ?? file;
    const objectUrl = URL.createObjectURL(finalBlob);
    return {
      id,
      filename,
      mimeType: finalBlob.type || outType,
      blob: finalBlob,
      objectUrl,
    };
  } finally {
    URL.revokeObjectURL(tempUrl);
  }
}

export function revokeAssetUrls(assets: AssetMap): void {
  for (const record of assets.values()) {
    try {
      URL.revokeObjectURL(record.objectUrl);
    } catch {
      // ignore invalid URLs in tests
    }
  }
}
