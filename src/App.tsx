import { useCallback, useEffect, useReducer, useRef, useState } from 'react';
import { Layers, Palette, Square } from 'lucide-react';
import {
  DEFAULT_ANIMATION,
  FreeformElement,
  createId,
} from './shared/schema';
import { createTemplateProject } from './shared/templates';
import { getGoogleFontsUrls } from './shared/themes';
import {
  AssetMap,
  processImageUpload,
  revokeAssetUrls,
} from './assets/assetStore';
import { buildExportZip, buildStandaloneHtml } from './exporter/exportZip';
import { slugifyFilename } from './shared/escape';
import { importProjectFile } from './importer/importProject';
import { createInitialEditorState, editorReducer } from './editor/editorStore';
import { useKeyboardShortcuts } from './editor/hooks/useKeyboardShortcuts';
import { TopBar } from './editor/components/TopBar';
import { TemplatePicker } from './editor/components/TemplatePicker';
import { LeftPanel } from './editor/components/LeftPanel';
import { CanvasStage } from './editor/components/CanvasStage';
import { Inspector } from './editor/components/Inspector';
import { PreviewModal } from './editor/components/PreviewModal';
import { ExportModal } from './editor/components/ExportModal';

interface ToastState {
  message: string;
  isError?: boolean;
}

export function App() {
  const [state, dispatch] = useReducer(
    editorReducer,
    undefined,
    () => createInitialEditorState(createTemplateProject('digital-resume'))
  );
  const [assets, setAssets] = useState<AssetMap>(() => new Map());
  const [activeSectionId, setActiveSectionId] = useState<string>(state.project.sections[0].id);
  const [showTemplates, setShowTemplates] = useState(true);
  const [showPreview, setShowPreview] = useState(false);
  const [showExport, setShowExport] = useState(false);
  const [isExporting, setIsExporting] = useState(false);
  const [motionKey, setMotionKey] = useState(0);
  const [mobilePane, setMobilePane] = useState<'canvas' | 'slides' | 'style'>('canvas');
  const [toast, setToast] = useState<ToastState | null>(null);

  const importInputRef = useRef<HTMLInputElement>(null);
  const imageInputRef = useRef<HTMLInputElement>(null);
  const pendingImageCallbackRef = useRef<((assetId: string) => void) | null>(null);
  const toastTimerRef = useRef<number | null>(null);

  const activeSection =
    state.project.sections.find((s) => s.id === activeSectionId) ?? state.project.sections[0];

  const showToast = useCallback((message: string, isError = false) => {
    setToast({ message, isError });
    if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
    toastTimerRef.current = window.setTimeout(() => setToast(null), 4000);
  }, []);

  // Keep activeSectionId in sync when selection changes or sections are deleted.
  useEffect(() => {
    if (state.selected.kind !== 'page') {
      setActiveSectionId(state.selected.sectionId);
    } else if (!state.project.sections.some((s) => s.id === activeSectionId)) {
      setActiveSectionId(state.project.sections[0].id);
    }
  }, [state.selected, state.project.sections, activeSectionId]);

  // Warn before closing tab with unexported edits (spec §5).
  useEffect(() => {
    if (!state.isDirty) return;
    const handler = (e: BeforeUnloadEvent) => {
      e.preventDefault();
      e.returnValue = '';
    };
    window.addEventListener('beforeunload', handler);
    return () => window.removeEventListener('beforeunload', handler);
  }, [state.isDirty]);

  // Dynamically load active theme / override Google Fonts in the studio.
  useEffect(() => {
    const urls = getGoogleFontsUrls(state.project.meta.themeId, state.project.meta.themeOverrides);
    const id = 'pc-studio-fonts';
    let link = document.getElementById(id) as HTMLLinkElement | null;
    if (!link) {
      link = document.createElement('link');
      link.id = id;
      link.rel = 'stylesheet';
      document.head.appendChild(link);
    }
    if (urls[0] && link.href !== urls[0]) {
      link.href = urls[0];
    }
  }, [state.project.meta.themeId, state.project.meta.themeOverrides]);

  useKeyboardShortcuts({
    state,
    dispatch,
    disabled: showPreview || showExport || showTemplates,
    onEscape: () => {
      if (showPreview) setShowPreview(false);
      else if (showExport) setShowExport(false);
      else if (showTemplates && state.project.sections.length > 0) setShowTemplates(false);
      else dispatch({ type: 'SELECT', selection: { kind: 'page' } });
    },
  });

  async function handleImageFile(file: File, onUploaded: (assetId: string) => void) {
    try {
      const record = await processImageUpload(file, assets);
      setAssets((prev) => {
        const next = new Map(prev);
        next.set(record.id, record);
        return next;
      });
      onUploaded(record.id);
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Could not load that image.', true);
    }
  }

  function triggerImagePicker(onUploaded: (assetId: string) => void) {
    pendingImageCallbackRef.current = onUploaded;
    if (imageInputRef.current) {
      imageInputRef.current.value = '';
      imageInputRef.current.click();
    }
  }

  function handleAddElement(kind: 'text' | 'image' | 'note' | 'shape' | 'sticker' | 'button') {
    const secId = activeSection.id;
    const base = {
      id: createId('el'),
      x: 420,
      y: 220,
      rotation: 0,
      zIndex: 0,
      opacity: 1,
      parallaxSpeed: 0,
      animation: { ...DEFAULT_ANIMATION },
    };

    if (kind === 'image') {
      triggerImagePicker((assetId) => {
        const el: FreeformElement = {
          ...base,
          kind: 'image',
          assetId,
          alt: 'Uploaded photo',
          fit: 'cover',
          borderRadius: 10,
          frameStyle: 'polaroid',
          width: 260,
          height: 220,
        };
        dispatch({ type: 'ADD_ELEMENT', sectionId: secId, element: el });
      });
      return;
    }

    let el: FreeformElement;
    if (kind === 'text') {
      el = {
        ...base,
        kind: 'text',
        text: 'Double-click to edit text',
        fontRole: 'display',
        fontSize: 32,
        fontWeight: 700,
        color: '#231c16',
        align: 'left',
        width: 340,
        height: 80,
      };
    } else if (kind === 'note') {
      el = {
        ...base,
        kind: 'note',
        text: 'A little handwritten note ✨',
        tapeStyle: 'top',
        fill: '#fef3c7',
        inkColor: '#78350f',
        fontSize: 22,
        width: 240,
        height: 110,
        rotation: -3,
      };
    } else if (kind === 'shape') {
      el = {
        ...base,
        kind: 'shape',
        shapeType: 'blob',
        fill: '#fde68a',
        stroke: 'none',
        strokeWidth: 0,
        width: 180,
        height: 160,
      };
    } else if (kind === 'sticker') {
      el = {
        ...base,
        kind: 'sticker',
        stickerId: 'sparkle',
        color: '#f59e0b',
        width: 72,
        height: 72,
      };
    } else {
      const sections = state.project.sections;
      const currentIdx = sections.findIndex((s) => s.id === secId);
      const nextSection =
        sections.length > 1 ? sections[(currentIdx + 1) % sections.length] : null;
      el = {
        ...base,
        kind: 'button',
        label: nextSection ? `Go to ${nextSection.name}` : 'Open Note',
        action: nextSection
          ? { type: 'goto-section', value: nextSection.id }
          : {
              type: 'modal',
              value: '',
              modalTitle: 'A Quick Note',
              modalBody: 'Edit this popup message from the right Inspector panel.',
            },
        style: 'solid',
        width: 220,
        height: 52,
      };
    }
    dispatch({ type: 'ADD_ELEMENT', sectionId: secId, element: el });
    setMobilePane('canvas');
  }

  async function handleImportFile(file: File) {
    const result = await importProjectFile(file, file.name);
    if (!result.ok) {
      showToast(result.error, true);
      return;
    }
    revokeAssetUrls(assets);
    setAssets(result.assets);
    dispatch({
      type: 'LOAD_PROJECT',
      project: result.project,
      missingAssetIds: result.missingAssetIds,
    });
    setActiveSectionId(result.project.sections[0].id);
    setShowTemplates(false);
    if (result.missingAssetIds.length > 0) {
      showToast(
        `Opened project with ${result.missingAssetIds.length} missing image(s) — click placeholders to replace.`
      );
    } else {
      showToast(`Opened "${result.project.meta.title}"`);
    }
  }

  async function handleConfirmExport(opts: {
    includeVercelJson: boolean;
    includeReadme: boolean;
  }) {
    setIsExporting(true);
    try {
      const result = await buildExportZip(state.project, assets, opts);
      const url = URL.createObjectURL(result.blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = result.filename;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      setTimeout(() => URL.revokeObjectURL(url), 1000);
      dispatch({ type: 'MARK_SAVED' });
      setShowExport(false);
      showToast(`Downloaded ${result.filename} (${result.fileCount} files)`);
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Export failed.', true);
    } finally {
      setIsExporting(false);
    }
  }

  async function handleDownloadStandaloneHtml() {
    setIsExporting(true);
    try {
      const html = await buildStandaloneHtml(state.project, assets);
      const blob = new Blob([html], { type: 'text/html;charset=utf-8' });
      const url = URL.createObjectURL(blob);
      const baseSlug = slugifyFilename(state.project.meta.title || 'pagecraft-site').replace(/\.[^.]+$/, '');
      const filename = `${baseSlug || 'pagecraft-site'}.html`;
      const a = document.createElement('a');
      a.href = url;
      a.download = filename;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      setTimeout(() => URL.revokeObjectURL(url), 1000);
      setShowExport(false);
      showToast(`Downloaded standalone ${filename}`);
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Standalone HTML export failed.', true);
    } finally {
      setIsExporting(false);
    }
  }

  return (
    <div className="pc-studio">
      <TopBar
        title={state.project.meta.title}
        playbackMode={state.project.meta.playbackMode}
        canUndo={state.historyPast.length > 0}
        canRedo={state.historyFuture.length > 0}
        isDirty={state.isDirty}
        onTitleChange={(title) => dispatch({ type: 'UPDATE_META', patch: { title } })}
        onModeChange={(playbackMode) => dispatch({ type: 'UPDATE_META', patch: { playbackMode } })}
        onUndo={() => dispatch({ type: 'UNDO' })}
        onRedo={() => dispatch({ type: 'REDO' })}
        onOpenTemplates={() => setShowTemplates(true)}
        onOpenImport={() => {
          if (importInputRef.current) {
            importInputRef.current.value = '';
            importInputRef.current.click();
          }
        }}
        onOpenPreview={() => setShowPreview(true)}
        onOpenExport={() => setShowExport(true)}
      />

      <div className="st-body" data-mobile-pane={mobilePane}>
        <LeftPanel
          sections={state.project.sections}
          activeSectionId={activeSection.id}
          onSelectSection={(sectionId) => {
            setActiveSectionId(sectionId);
            dispatch({ type: 'SELECT', selection: { kind: 'section', sectionId } });
            setMobilePane('canvas');
          }}
          onSelectPage={() => {
            dispatch({ type: 'SELECT', selection: { kind: 'page' } });
            setMobilePane('style');
          }}
          onAddSection={(layoutType) =>
            dispatch({ type: 'ADD_SECTION', layoutType, afterSectionId: activeSection.id })
          }
          onDeleteSection={(sectionId) => dispatch({ type: 'DELETE_SECTION', sectionId })}
          onDuplicateSection={(sectionId) => dispatch({ type: 'DUPLICATE_SECTION', sectionId })}
          onMoveSection={(sectionId, direction) =>
            dispatch({ type: 'MOVE_SECTION', sectionId, direction })
          }
          onAddElement={handleAddElement}
        />

        <CanvasStage
          project={state.project}
          section={activeSection}
          selected={state.selected}
          assets={assets}
          motionKey={motionKey}
          dispatch={dispatch}
          onReplayMotion={() => setMotionKey((k) => k + 1)}
          onDropImageFile={(file) =>
            handleImageFile(file, (assetId) => {
              const el: FreeformElement = {
                id: createId('el'),
                kind: 'image',
                assetId,
                alt: file.name,
                fit: 'cover',
                borderRadius: 10,
                frameStyle: 'polaroid',
                x: 450,
                y: 200,
                width: 260,
                height: 220,
                rotation: 0,
                zIndex: 0,
                opacity: 1,
                parallaxSpeed: 0,
                animation: { ...DEFAULT_ANIMATION },
              };
              dispatch({ type: 'ADD_ELEMENT', sectionId: activeSection.id, element: el });
            })
          }
          onReplaceElementImage={(elementId) =>
            triggerImagePicker((assetId) => {
              dispatch({
                type: 'UPDATE_ELEMENT',
                sectionId: activeSection.id,
                elementId,
                patch: { assetId },
              });
            })
          }
          onReplaceStructuredImage={(missingId) =>
            triggerImagePicker((newAssetId) => {
              dispatch({
                type: 'UPDATE_SECTION',
                sectionId: activeSection.id,
                updater: (sec) => {
                  const l = sec.layout;
                  if (l.type === 'hero-split' && l.slots.portraitAssetId === missingId) {
                    return { ...sec, layout: { type: 'hero-split', slots: { ...l.slots, portraitAssetId: newAssetId } } };
                  }
                  if (l.type === 'hero-centered' && l.slots.imageAssetId === missingId) {
                    return { ...sec, layout: { type: 'hero-centered', slots: { ...l.slots, imageAssetId: newAssetId } } };
                  }
                  if (l.type === 'grid-cards') {
                    return {
                      ...sec,
                      layout: {
                        type: 'grid-cards',
                        slots: {
                          ...l.slots,
                          items: l.slots.items.map((item) =>
                            item.imageAssetId === missingId ? { ...item, imageAssetId: newAssetId } : item
                          ),
                        },
                      },
                    };
                  }
                  if (l.type === 'gallery') {
                    return {
                      ...sec,
                      layout: {
                        type: 'gallery',
                        slots: {
                          ...l.slots,
                          items: l.slots.items.map((item) =>
                            item.imageAssetId === missingId ? { ...item, imageAssetId: newAssetId } : item
                          ),
                        },
                      },
                    };
                  }
                  return sec;
                },
              });
              dispatch({ type: 'CLEAR_MISSING_ASSET', assetId: missingId });
            })
          }
        />

        <Inspector
          state={state}
          dispatch={dispatch}
          assets={assets}
          activeSectionId={activeSection.id}
          onPickImage={triggerImagePicker}
          onReplayMotion={() => setMotionKey((k) => k + 1)}
        />
      </div>

      <nav className="st-mobile-tabs" role="tablist" aria-label="Studio panels">
        <button
          type="button"
          role="tab"
          aria-selected={mobilePane === 'canvas'}
          className={`st-mobile-tab${mobilePane === 'canvas' ? ' is-active' : ''}`}
          onClick={() => setMobilePane('canvas')}
        >
          <Square size={17} />
          <span>Canvas</span>
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={mobilePane === 'slides'}
          className={`st-mobile-tab${mobilePane === 'slides' ? ' is-active' : ''}`}
          onClick={() => setMobilePane('slides')}
        >
          <Layers size={17} />
          <span>Slides</span>
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={mobilePane === 'style'}
          className={`st-mobile-tab${mobilePane === 'style' ? ' is-active' : ''}`}
          onClick={() => setMobilePane('style')}
        >
          <Palette size={17} />
          <span>Style</span>
        </button>
      </nav>

      {/* Hidden file inputs */}
      <input
        ref={importInputRef}
        type="file"
        accept=".zip,.json,.html,.htm"
        hidden
        onChange={(e) => {
          const file = e.target.files?.[0];
          if (file) void handleImportFile(file);
        }}
      />
      <input
        ref={imageInputRef}
        type="file"
        accept="image/png,image/jpeg,image/webp,image/gif,image/svg+xml"
        hidden
        onChange={(e) => {
          const file = e.target.files?.[0];
          const cb = pendingImageCallbackRef.current;
          pendingImageCallbackRef.current = null;
          if (file && cb) void handleImageFile(file, cb);
        }}
      />

      {showTemplates && (
        <TemplatePicker
          canClose={true}
          onSelectTemplate={(templateId) => {
            revokeAssetUrls(assets);
            setAssets(new Map());
            const project = createTemplateProject(templateId);
            dispatch({ type: 'LOAD_PROJECT', project });
            setActiveSectionId(project.sections[0].id);
            setShowTemplates(false);
          }}
          onOpenImport={() => {
            if (importInputRef.current) {
              importInputRef.current.value = '';
              importInputRef.current.click();
            }
          }}
          onClose={() => setShowTemplates(false)}
        />
      )}

      {showPreview && (
        <PreviewModal
          project={state.project}
          assets={assets}
          onClose={() => setShowPreview(false)}
        />
      )}

      {showExport && (
        <ExportModal
          project={state.project}
          assets={assets}
          isExporting={isExporting}
          onConfirmExport={(opts) => void handleConfirmExport(opts)}
          onDownloadStandaloneHtml={() => void handleDownloadStandaloneHtml()}
          onClose={() => setShowExport(false)}
        />
      )}

      {toast && (
        <div className={`st-toast${toast.isError ? ' is-error' : ''}`} role="status">
          {toast.message}
        </div>
      )}
    </div>
  );
}
