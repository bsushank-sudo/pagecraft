import JSZip from 'jszip';
import { Project } from '../shared/schema';
import { slugifyFilename } from '../shared/escape';
import {
  AssetMap,
  allocateUniqueFilename,
  collectReferencedAssetIds,
} from '../assets/assetStore';
import { composeSharedCss, renderProjectHtml } from './renderHtml';
import { generateRuntimeJs } from './runtimeJs';

export interface ExportZipOptions {
  includeVercelJson?: boolean;
  includeReadme?: boolean;
}

export interface ExportZipResult {
  blob: Blob;
  filename: string;
  fileCount: number;
  assetCount: number;
  sizeBytes: number;
}

const VERCEL_JSON_CONTENT = JSON.stringify(
  {
    cleanUrls: true,
    headers: [
      {
        source: '/assets/(.*)',
        headers: [
          {
            key: 'Cache-Control',
            value: 'public, max-age=31536000, immutable',
          },
        ],
      },
    ],
  },
  null,
  2
);

function buildReadme(title: string): string {
  return `# ${title}

Built with **PageCraft** — a self-contained static webpage with zero backend or build step.

## View locally
1. **Unzip / Extract All first** (don't open \`index.html\` directly from inside the \`.zip\`, or the browser won't find \`styles.css\`, \`app.js\`, or \`assets/\`).
2. Double-click the extracted \`index.html\` in your browser.

## Deploy to Vercel
Upload this folder (or push it to a GitHub repo and import it in Vercel) — no build command or framework preset needed.

## Edit again later
Open PageCraft, click **Open**, and select this \`.zip\` file (or keep the ZIP handy to restore both your layout and all images inside \`assets/\`).
`;
}

export async function buildExportZip(
  project: Project,
  assets: AssetMap,
  options: ExportZipOptions = {}
): Promise<ExportZipResult> {
  const includeVercelJson = options.includeVercelJson ?? true;
  const includeReadme = options.includeReadme ?? true;

  const zip = new JSZip();
  const referencedIds = collectReferencedAssetIds(project);
  const usedNames = new Set<string>();
  const assetManifest: Record<string, string> = {};
  const assetUrlMap: Record<string, string> = {};

  let assetCount = 0;
  for (const id of referencedIds) {
    const record = assets.get(id);
    if (!record) continue;
    const uniqueName = allocateUniqueFilename(record.filename, usedNames);
    const relativePath = `assets/${uniqueName}`;
    assetManifest[id] = relativePath;
    assetUrlMap[id] = `./${relativePath}`;
    zip.file(relativePath, record.blob);
    assetCount += 1;
  }

  const indexHtml = renderProjectHtml(project, { assetUrlMap });
  const stylesCss = composeSharedCss();
  const appJs = generateRuntimeJs();

  const savedProject: Project = {
    ...project,
    assetManifest,
  };

  zip.file('index.html', indexHtml);
  zip.file('styles.css', stylesCss);
  zip.file('app.js', appJs);
  zip.file('project.json', JSON.stringify(savedProject, null, 2));

  let fileCount = 4 + assetCount;
  if (includeVercelJson) {
    zip.file('vercel.json', VERCEL_JSON_CONTENT);
    fileCount += 1;
  }
  if (includeReadme) {
    zip.file('README.md', buildReadme(project.meta.title || 'My Page'));
    fileCount += 1;
  }

  const blob = await zip.generateAsync({ type: 'blob' });
  const baseSlug = slugifyFilename(project.meta.title || 'pagecraft-site').replace(/\.[^.]+$/, '');
  const filename = `${baseSlug || 'pagecraft-site'}.zip`;

  return {
    blob,
    filename,
    fileCount,
    assetCount,
    sizeBytes: blob.size,
  };
}

export function buildPreviewSrcDoc(project: Project, assets: AssetMap): string {
  const assetUrlMap: Record<string, string> = {};
  const referencedIds = collectReferencedAssetIds(project);
  for (const id of referencedIds) {
    const record = assets.get(id);
    if (record) {
      assetUrlMap[id] = record.objectUrl;
    }
  }
  return renderProjectHtml(project, {
    assetUrlMap,
    inlineStyles: composeSharedCss(),
    inlineScript: generateRuntimeJs(),
  });
}

export async function buildPreviewSrcDocAsync(
  project: Project,
  assets: AssetMap
): Promise<string> {
  const assetUrlMap: Record<string, string> = {};
  const referencedIds = collectReferencedAssetIds(project);
  for (const id of referencedIds) {
    const record = assets.get(id);
    if (record) {
      assetUrlMap[id] = await blobToDataUrl(record.blob);
    }
  }
  return renderProjectHtml(project, {
    assetUrlMap,
    inlineStyles: composeSharedCss(),
    inlineScript: generateRuntimeJs(),
  });
}

function blobToDataUrl(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result ?? ''));
    reader.onerror = () => reject(reader.error ?? new Error('Failed to read image'));
    reader.readAsDataURL(blob);
  });
}

export async function buildStandaloneHtml(
  project: Project,
  assets: AssetMap
): Promise<string> {
  const assetUrlMap: Record<string, string> = {};
  const referencedIds = collectReferencedAssetIds(project);
  for (const id of referencedIds) {
    const record = assets.get(id);
    if (record) {
      assetUrlMap[id] = await blobToDataUrl(record.blob);
    }
  }
  return renderProjectHtml(project, {
    assetUrlMap,
    inlineStyles: composeSharedCss(),
    inlineScript: generateRuntimeJs(),
    embeddedProject: project,
  });
}

export function estimateExportSize(
  project: Project,
  assets: AssetMap
): { assetCount: number; estimatedBytes: number } {
  const referencedIds = collectReferencedAssetIds(project);
  let assetCount = 0;
  let assetBytes = 0;
  for (const id of referencedIds) {
    const record = assets.get(id);
    if (record) {
      assetCount += 1;
      assetBytes += record.blob.size;
    }
  }
  const baseTextBytes =
    composeSharedCss().length +
    generateRuntimeJs().length +
    JSON.stringify(project).length +
    4500;
  return {
    assetCount,
    estimatedBytes: Math.round(assetBytes + baseTextBytes * 0.45),
  };
}
