import JSZip from 'jszip';
import { Project, validateProject } from '../shared/schema';
import {
  AssetMap,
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

const MAX_ASSET_BYTES = 25 * 1024 * 1024;
const SAFE_ASSET_PATH_RE = /^\.?\/?assets\/[^/\\]+$/;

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

export async function importProjectFile(
  file: File | Blob,
  filename: string
): Promise<ImportResult> {
  const lower = filename.toLowerCase();

  if (lower.endsWith('.json')) {
    let parsed: unknown;
    try {
      const text = await readBlobAsText(file);
      parsed = JSON.parse(text);
    } catch {
      return { ok: false, error: 'That file is not valid JSON. Please pick an exported .zip or project.json file.' };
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
      error: 'Could not read that ZIP archive. Make sure it is a valid .zip exported from PageCraft.',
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
