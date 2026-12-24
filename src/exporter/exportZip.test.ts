import { describe, expect, it } from 'vitest';
import JSZip from 'jszip';
import { buildExportZip, buildPreviewSrcDoc, estimateExportSize } from './exportZip';
import { importProjectFile } from '../importer/importProject';
import { createTemplateProject } from '../shared/templates';
import { AssetMap } from '../assets/assetStore';

function makeAssetMap(): AssetMap {
  const map: AssetMap = new Map();
  const blob1 = new Blob(['png-bytes-1'], { type: 'image/png' });
  const blob2 = new Blob(['png-bytes-2'], { type: 'image/png' });
  map.set('a1', {
    id: 'a1',
    filename: 'photo.png',
    mimeType: 'image/png',
    blob: blob1,
    objectUrl: 'blob:mock-1',
  });
  map.set('a2', {
    id: 'a2',
    filename: 'photo.png',
    mimeType: 'image/png',
    blob: blob2,
    objectUrl: 'blob:mock-2',
  });
  map.set('unused', {
    id: 'unused',
    filename: 'orphan.png',
    mimeType: 'image/png',
    blob: new Blob(['orphan'], { type: 'image/png' }),
    objectUrl: 'blob:mock-orphan',
  });
  return map;
}

describe('ZIP exporter & round-trip importer', () => {
  it('writes flat-root ZIP files, deduplicates image names, and skips orphan assets', async () => {
    const project = createTemplateProject('blank-canvas');
    project.meta.title = 'My Cool Resume!';
    project.sections[0].elements.push(
      {
        id: 'e1',
        kind: 'image',
        assetId: 'a1',
        alt: 'First',
        fit: 'cover',
        borderRadius: 8,
        frameStyle: 'none',
        x: 0,
        y: 0,
        width: 200,
        height: 200,
        rotation: 0,
        zIndex: 1,
        opacity: 1,
        parallaxSpeed: 0,
        animation: { entrance: 'none', durationMs: 500, delayMs: 0, hoverEffect: 'none' },
      },
      {
        id: 'e2',
        kind: 'image',
        assetId: 'a2',
        alt: 'Second',
        fit: 'cover',
        borderRadius: 8,
        frameStyle: 'none',
        x: 220,
        y: 0,
        width: 200,
        height: 200,
        rotation: 0,
        zIndex: 2,
        opacity: 1,
        parallaxSpeed: 0,
        animation: { entrance: 'none', durationMs: 500, delayMs: 0, hoverEffect: 'none' },
      }
    );

    const assets = makeAssetMap();
    const result = await buildExportZip(project, assets);
    expect(result.filename).toBe('my-cool-resume.zip');
    expect(result.assetCount).toBe(2);

    const zip = await JSZip.loadAsync(result.blob);
    const names = Object.keys(zip.files).sort();
    expect(names).toContain('index.html');
    expect(names).toContain('styles.css');
    expect(names).toContain('app.js');
    expect(names).toContain('project.json');
    expect(names).toContain('vercel.json');
    expect(names).toContain('README.md');
    expect(names).toContain('assets/photo.png');
    expect(names).toContain('assets/photo-2.png');
    expect(names.some((n) => n.includes('orphan'))).toBe(false);

    const html = await zip.file('index.html')!.async('string');
    expect(html).toContain('./assets/photo.png');
    expect(html).toContain('./assets/photo-2.png');
  });

  it('round-trips an exported ZIP cleanly with all assets restored', async () => {
    const project = createTemplateProject('blank-canvas');
    project.sections[0].elements.push({
      id: 'e1',
      kind: 'image',
      assetId: 'a1',
      alt: 'Restored',
      fit: 'cover',
      borderRadius: 4,
      frameStyle: 'polaroid',
      x: 10,
      y: 20,
      width: 180,
      height: 180,
      rotation: 0,
      zIndex: 1,
      opacity: 1,
      parallaxSpeed: 0,
      animation: { entrance: 'fade', durationMs: 500, delayMs: 0, hoverEffect: 'none' },
    });

    const exported = await buildExportZip(project, makeAssetMap());
    const imported = await importProjectFile(exported.blob, exported.filename);
    expect(imported.ok).toBe(true);
    if (!imported.ok) return;
    expect(imported.missingAssetIds).toEqual([]);
    expect(imported.assets.has('a1')).toBe(true);
    expect(imported.project.meta.title).toBe(project.meta.title);
    expect(imported.project.sections[0].elements[0].id).toBe('e1');
  });

  it('supports bare project.json import with missing-asset tracking and safe re-export', async () => {
    const project = createTemplateProject('blank-canvas');
    project.sections[0].elements.push({
      id: 'e1',
      kind: 'image',
      assetId: 'missing-id',
      alt: 'Lost Photo',
      fit: 'cover',
      borderRadius: 0,
      frameStyle: 'none',
      x: 0,
      y: 0,
      width: 200,
      height: 200,
      rotation: 0,
      zIndex: 1,
      opacity: 1,
      parallaxSpeed: 0,
      animation: { entrance: 'none', durationMs: 500, delayMs: 0, hoverEffect: 'none' },
    });

    const jsonBlob = new Blob([JSON.stringify(project)], { type: 'application/json' });
    const imported = await importProjectFile(jsonBlob, 'project.json');
    expect(imported.ok).toBe(true);
    if (!imported.ok) return;
    expect(imported.missingAssetIds).toEqual(['missing-id']);

    const reexported = await buildExportZip(imported.project, imported.assets);
    const zip = await JSZip.loadAsync(reexported.blob);
    const html = await zip.file('index.html')!.async('string');
    expect(html).not.toContain('assets/undefined');
    expect(html).not.toContain('src="undefined"');
    expect(html).toContain('Lost Photo');
  });

  it('rejects corrupt ZIP and invalid JSON gracefully', async () => {
    const badZip = new Blob(['not a zip file'], { type: 'application/zip' });
    const r1 = await importProjectFile(badZip, 'broken.zip');
    expect(r1.ok).toBe(false);

    const badJson = new Blob(['{not valid json'], { type: 'application/json' });
    const r2 = await importProjectFile(badJson, 'project.json');
    expect(r2.ok).toBe(false);
  });

  it('omits optional vercel.json and README.md when toggled off', async () => {
    const project = createTemplateProject('blank-canvas');
    const result = await buildExportZip(project, new Map(), {
      includeVercelJson: false,
      includeReadme: false,
    });
    const zip = await JSZip.loadAsync(result.blob);
    expect(zip.file('vercel.json')).toBeNull();
    expect(zip.file('README.md')).toBeNull();
    expect(zip.file('index.html')).not.toBeNull();
  });

  it('builds self-contained preview srcDoc and estimates export size', () => {
    const project = createTemplateProject('digital-resume');
    const assets = makeAssetMap();
    const srcDoc = buildPreviewSrcDoc(project, assets);
    expect(srcDoc).toContain('<style>');
    expect(srcDoc).toContain('<script>');
    expect(srcDoc).toContain('Aarav Mehta');

    const est = estimateExportSize(project, new Map());
    expect(est.assetCount).toBe(0);
    expect(est.estimatedBytes).toBeGreaterThan(1000);
  });

  it('builds a completely self-contained single-file HTML export with inline CSS, JS, and data-URL images', async () => {
    const project = createTemplateProject('blank-canvas');
    project.sections[0].elements.push({
      id: 'img-single',
      kind: 'image',
      assetId: 'a1',
      alt: 'Embedded',
      fit: 'cover',
      borderRadius: 4,
      frameStyle: 'polaroid',
      x: 10,
      y: 20,
      width: 180,
      height: 180,
      rotation: 0,
      zIndex: 1,
      opacity: 1,
      parallaxSpeed: 0,
      animation: { entrance: 'none', durationMs: 500, delayMs: 0, hoverEffect: 'none' },
    });

    const { buildStandaloneHtml } = await import('./exportZip');
    const html = await buildStandaloneHtml(project, makeAssetMap());
    expect(html).toContain('<style>');
    expect(html).toContain('<script>');
    expect(html).toContain('data:image/png;base64,');
    expect(html).not.toContain('href="./styles.css"');
    expect(html).not.toContain('src="./app.js"');
  });
});
