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

  it('builds async preview srcDoc with inline data-URL images (not blocked blob URLs) and no lazy loading on data URIs', async () => {
    const project = createTemplateProject('blank-canvas');
    project.sections[0].elements.push({
      id: 'img-preview',
      kind: 'image',
      assetId: 'a1',
      alt: 'Preview photo',
      fit: 'cover',
      borderRadius: 6,
      frameStyle: 'none',
      x: 20,
      y: 20,
      width: 200,
      height: 160,
      rotation: 0,
      zIndex: 1,
      opacity: 1,
      parallaxSpeed: 0,
      animation: { entrance: 'none', durationMs: 500, delayMs: 0, hoverEffect: 'none' },
    });

    const { buildPreviewSrcDocAsync } = await import('./exportZip');
    const srcDoc = await buildPreviewSrcDocAsync(project, makeAssetMap());
    expect(srcDoc).toContain('data:image/png;base64,');
    expect(srcDoc).not.toContain('blob:mock-1');
    expect(srcDoc).not.toContain('loading="lazy"');
    expect(srcDoc).toContain('pc-autoplay-start');
    expect(srcDoc).toContain('pc-autoplay-done');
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
    expect(html).toContain('id="pc-project-data"');
    expect(html).toContain('data-asset-id="a1"');
    expect(html).toContain('data:image/png;base64,');
    expect(html).not.toContain('href="./styles.css"');
    expect(html).not.toContain('src="./app.js"');
  });

  it('round-trips a newly exported standalone HTML file with embedded images and XSS-safe JSON', async () => {
    const project = createTemplateProject('birthday-card');
    project.meta.title = 'Alex </script><script>alert(1)</script> Birthday';
    project.meta.themeOverrides = { accentColor: '#e11d48', bgColor: '#fff1f2' };
    project.sections[0].elements.push({
      id: 'img-rt',
      kind: 'image',
      assetId: 'a1',
      alt: 'Party photo',
      fit: 'cover',
      borderRadius: 12,
      frameStyle: 'polaroid',
      x: 40,
      y: 60,
      width: 240,
      height: 200,
      rotation: -4,
      zIndex: 3,
      opacity: 0.95,
      parallaxSpeed: 0,
      animation: { entrance: 'spring', durationMs: 650, delayMs: 120, hoverEffect: 'tilt' },
    });

    const { buildStandaloneHtml } = await import('./exportZip');
    const html = await buildStandaloneHtml(project, makeAssetMap());
    expect(html).not.toContain('Alex </script><script>alert(1)</script>');
    expect(html).toContain('\\u003c/script>');

    const file = new Blob([html], { type: 'text/html' });
    const imported = await importProjectFile(file, 'birthday.html');
    expect(imported.ok).toBe(true);
    if (!imported.ok) return;
    expect(imported.missingAssetIds).toEqual([]);
    expect(imported.assets.has('a1')).toBe(true);
    expect(imported.assets.get('a1')?.mimeType).toBe('image/png');
    expect(imported.project.meta.title).toBe(project.meta.title);
    expect(imported.project.meta.themeOverrides).toEqual(project.meta.themeOverrides);
    expect(imported.project.sections.length).toBe(project.sections.length);
  });

  it('imports legacy PageCraft standalone HTML files exported without #pc-project-data', async () => {
    const project = createTemplateProject('birthday-card');
    project.meta.themeOverrides = { accentColor: '#db2777' };
    project.sections[0].elements.push({
      id: 'img-legacy',
      kind: 'image',
      assetId: 'a1',
      alt: 'Legacy photo',
      fit: 'contain',
      borderRadius: 8,
      frameStyle: 'shadow',
      x: 100,
      y: 120,
      width: 200,
      height: 150,
      rotation: 5,
      zIndex: 6,
      opacity: 1,
      parallaxSpeed: 0,
      animation: { entrance: 'rise', durationMs: 600, delayMs: 50, hoverEffect: 'lift' },
    });

    const { buildStandaloneHtml } = await import('./exportZip');
    const fullHtml = await buildStandaloneHtml(project, makeAssetMap());
    // Strip embedded JSON and data-asset-id attributes to simulate an older export.
    const legacyHtml = fullHtml
      .replace(/<script type="application\/json" id="pc-project-data">[\s\S]*?<\/script>/i, '')
      .replace(/\sdata-asset-id="[^"]*"/gi, '');

    const imported = await importProjectFile(
      new Blob([legacyHtml], { type: 'text/html' }),
      'old-export.html'
    );
    expect(imported.ok).toBe(true);
    if (!imported.ok) return;
    expect(imported.missingAssetIds).toEqual([]);
    expect(imported.assets.size).toBe(1);
    expect(imported.project.meta.title).toBe(project.meta.title);
    expect(imported.project.meta.themeId).toBe('neo-brutalist');
    expect(imported.project.meta.playbackMode).toBe('deck');
    expect(imported.project.meta.themeOverrides?.accentColor).toBe('#db2777');
    expect(imported.project.introReveal.enabled).toBe(true);
    expect(imported.project.sections.length).toBe(3);

    const restoredImg = imported.project.sections[0].elements.find((e) => e.id === 'img-legacy');
    expect(restoredImg?.kind).toBe('image');
    if (restoredImg?.kind === 'image') {
      expect(restoredImg.fit).toBe('contain');
      expect(restoredImg.frameStyle).toBe('shadow');
      expect(restoredImg.rotation).toBe(5);
      expect(imported.assets.has(restoredImg.assetId)).toBe(true);
    }

    const modalBtn = imported.project.sections[2].elements.find((e) => e.kind === 'button');
    expect(modalBtn?.kind).toBe('button');
    if (modalBtn?.kind === 'button') {
      expect(modalBtn.action.type).toBe('modal');
      expect(modalBtn.action.modalTitle).toContain('Happy Birthday');
      expect(modalBtn.action.modalBody).toContain('**dinner + dessert of your choice**');
    }
  });

  it('rejects non-PageCraft HTML and ignores non-image data URLs', async () => {
    const plain = new Blob(['<html><body><h1>Hello</h1></body></html>'], { type: 'text/html' });
    const res = await importProjectFile(plain, 'random.html');
    expect(res.ok).toBe(false);

    const project = createTemplateProject('blank-canvas');
    project.sections[0].elements.push({
      id: 'bad-img',
      kind: 'image',
      assetId: 'evil',
      alt: 'Evil',
      fit: 'cover',
      borderRadius: 0,
      frameStyle: 'none',
      x: 0,
      y: 0,
      width: 100,
      height: 100,
      rotation: 0,
      zIndex: 1,
      opacity: 1,
      parallaxSpeed: 0,
      animation: { entrance: 'none', durationMs: 500, delayMs: 0, hoverEffect: 'none' },
    });
    const fakeHtml = `<!DOCTYPE html><html><body>
      <img data-asset-id="evil" src="data:text/html;base64,PHNjcmlwdD5hbGVydCgxKTwvc2NyaXB0Pg==" />
      <script type="application/json" id="pc-project-data">${JSON.stringify(project)}</script>
    </body></html>`;
    const res2 = await importProjectFile(new Blob([fakeHtml], { type: 'text/html' }), 'fake.html');
    expect(res2.ok).toBe(true);
    if (res2.ok) {
      expect(res2.assets.has('evil')).toBe(false);
      expect(res2.missingAssetIds).toEqual(['evil']);
    }
  });
});
