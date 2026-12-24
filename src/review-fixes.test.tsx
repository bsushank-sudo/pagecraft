import { describe, expect, it, vi } from 'vitest';
import { fireEvent, render } from '@testing-library/react';
import JSZip from 'jszip';
import { validateProject } from './shared/schema';
import { renderShapeSvg, renderStickerSvg } from './shared/stickers';
import { renderProjectHtml } from './exporter/renderHtml';
import { generateRuntimeJs } from './exporter/runtimeJs';
import { importProjectFile } from './importer/importProject';
import { createTemplateProject } from './shared/templates';
import { createInitialEditorState, editorReducer } from './editor/editorStore';
import { useKeyboardShortcuts } from './editor/hooks/useKeyboardShortcuts';

describe('whole-branch review regressions', () => {
  it('Critical #1: validateProject rejects missing nested objects and invalid attribute enums', () => {
    const p = createTemplateProject('blank-canvas') as unknown as Record<string, unknown>;
    const badIntro = { ...p, introReveal: null };
    expect(validateProject(badIntro).ok).toBe(false);

    const badStage = createTemplateProject('blank-canvas');
    (badStage.sections[0] as unknown as { stageHeight: string }).stageHeight = 'x" onclick="alert(1)';
    expect(validateProject(badStage).ok).toBe(false);

    const badFrame = createTemplateProject('blank-canvas');
    badFrame.sections[0].elements.push({
      id: 'img-1',
      kind: 'image',
      assetId: 'a1',
      alt: 'ok',
      fit: 'cover',
      borderRadius: 0,
      frameStyle: 'polaroid" onclick="alert(1)' as 'polaroid',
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
    expect(validateProject(badFrame).ok).toBe(false);
  });

  it('Critical #1: renderProjectHtml strictly allowlists frameStyle, fit, tapeStyle, stageHeight, and fontWeight', () => {
    const p = createTemplateProject('blank-canvas');
    (p.sections[0] as unknown as { stageHeight: string }).stageHeight = 'tall" onload="x';
    p.sections[0].elements.push(
      {
        id: 'i1',
        kind: 'image',
        assetId: 'a1',
        alt: 'a',
        fit: 'cover;background:url(evil)' as 'cover',
        borderRadius: 0,
        frameStyle: 'shadow" onclick="evil' as 'shadow',
        x: 0,
        y: 0,
        width: 100,
        height: 100,
        rotation: 0,
        zIndex: 1,
        opacity: 1,
        parallaxSpeed: 0,
        animation: { entrance: 'none', durationMs: 500, delayMs: 0, hoverEffect: 'none' },
      },
      {
        id: 't1',
        kind: 'text',
        text: 'Hi',
        fontRole: 'body',
        fontSize: 20,
        fontWeight: '700;color:red' as unknown as 700,
        color: '#111111',
        align: 'left',
        x: 0,
        y: 0,
        width: 100,
        height: 40,
        rotation: 0,
        zIndex: 2,
        opacity: 1,
        parallaxSpeed: 0,
        animation: { entrance: 'none', durationMs: 500, delayMs: 0, hoverEffect: 'none' },
      }
    );

    const html = renderProjectHtml(p, { assetUrlMap: { a1: './assets/a1.png' } });
    expect(html).not.toContain('onload="x');
    expect(html).not.toContain('onclick="evil');
    expect(html).not.toContain('background:url(evil)');
    expect(html).not.toContain('color:red');
  });

  it('Critical #2: custom theme overrides target .pc-page[data-theme] instead of :root', () => {
    const p = createTemplateProject('warm-editorial' === 'warm-editorial' ? 'digital-resume' : 'blank-canvas');
    p.meta.themeOverrides = { accentColor: '#ff0066', bgColor: '#101820', fontPairId: 'retro-mono' };
    const html = renderProjectHtml(p, { assetUrlMap: {} });
    expect(html).toContain('.pc-page[data-theme="warm-editorial"]{');
    expect(html).not.toContain(':root{--pc-accent:#ff0066');
  });

  it('Critical #3: entrance animation wrapper is separate from outer .pc-el holding rotation, opacity, and parallax', () => {
    const p = createTemplateProject('digital-resume');
    const html = renderProjectHtml(p, { assetUrlMap: {} });
    expect(html).toContain('pc-el-anim');
    // Outer .pc-el must NOT carry data-entrance directly (which would override rotate/opacity/parallax)
    expect(html).not.toMatch(/<div class="pc-el"[^>]*data-entrance="/);
  });

  it('Important #4: renderStickerSvg and renderShapeSvg block CSS injection in color/fill/stroke', () => {
    const sticker = renderStickerSvg('heart', 'red;background-image:url(https://evil.example)');
    expect(sticker).not.toContain('background-image');
    const shape = renderShapeSvg('circle', 'red;x:1', 'blue;y:2', 2);
    expect(shape).not.toContain('x:1');
    expect(shape).not.toContain('y:2');
  });

  it('Important #5: importProjectFile safely rejects malformed assetManifest and non-assets paths', async () => {
    const zip = new JSZip();
    const project = createTemplateProject('blank-canvas');
    (project as unknown as { assetManifest: unknown }).assetManifest = { bad: null };
    zip.file('project.json', JSON.stringify(project));
    const blob = await zip.generateAsync({ type: 'blob' });
    const res = await importProjectFile(blob, 'bad-manifest.zip');
    expect(res.ok).toBe(false);

    const zip2 = new JSZip();
    const project2 = createTemplateProject('blank-canvas');
    project2.assetManifest = { secret: 'project.json' };
    zip2.file('project.json', JSON.stringify(project2));
    const blob2 = await zip2.generateAsync({ type: 'blob' });
    const res2 = await importProjectFile(blob2, 'traversal.zip');
    expect(res2.ok).toBe(true);
    if (res2.ok) {
      expect(res2.assets.has('secret')).toBe(false);
    }
  });

  it('Important #6 & #7: COMMIT_HISTORY records pre-drag snapshot and UNDO clamps dangling selected IDs', () => {
    let state = createInitialEditorState(createTemplateProject('blank-canvas'));
    const secId = state.project.sections[0].id;
    const preAdd = state.project;

    state = editorReducer(state, { type: 'ADD_SECTION', layoutType: 'quote-spotlight' });
    const addedSecId = state.selected.kind === 'section' ? state.selected.sectionId : '';
    expect(addedSecId).not.toBe(secId);

    // Undo ADD_SECTION — selected sectionId must NOT dangle at deleted addedSecId
    state = editorReducer(state, { type: 'UNDO' });
    const afterUndoSel = state.selected;
    if (afterUndoSel.kind !== 'page') {
      expect(state.project.sections.some((s) => s.id === afterUndoSel.sectionId)).toBe(true);
    }

    // COMMIT_HISTORY pushes prior snapshot onto historyPast
    const beforeCommitLen = state.historyPast.length;
    state = editorReducer(state, { type: 'COMMIT_HISTORY', snapshot: preAdd });
    expect(state.historyPast.length).toBe(beforeCommitLen + 1);
  });

  it('Important #8 & #9: runtimeJs uses low IntersectionObserver threshold, revealOpened guard, emoji-safe typewriter, and copy success check', () => {
    const js = generateRuntimeJs();
    expect(js).toContain('threshold: 0.01');
    expect(js).toContain('revealOpened');
    expect(js).toContain('Array.from(');
    expect(js).toContain('origLabel');
    expect(js).toContain('removeAttribute(\'src\')');
  });

  it('Important #14: useKeyboardShortcuts ignores non-Escape shortcuts when disabled (modal open)', () => {
    const dispatch = vi.fn();
    function ModalHarness() {
      const project = createTemplateProject('blank-canvas');
      const secId = project.sections[0].id;
      project.sections[0].elements.push({
        id: 'el-1',
        kind: 'text',
        text: 'Hi',
        fontRole: 'body',
        fontSize: 20,
        fontWeight: 500,
        color: '#111111',
        align: 'left',
        x: 50,
        y: 50,
        width: 120,
        height: 40,
        rotation: 0,
        zIndex: 1,
        opacity: 1,
        parallaxSpeed: 0,
        animation: { entrance: 'none', durationMs: 500, delayMs: 0, hoverEffect: 'none' },
      });
      const state = {
        ...createInitialEditorState(project),
        selected: { kind: 'element' as const, sectionId: secId, elementId: 'el-1' },
      };
      useKeyboardShortcuts({ state, dispatch, disabled: true });
      return null;
    }
    render(<ModalHarness />);
    fireEvent.keyDown(window, { key: 'Delete' });
    fireEvent.keyDown(window, { key: 'z', ctrlKey: true });
    expect(dispatch).not.toHaveBeenCalled();
  });
});
