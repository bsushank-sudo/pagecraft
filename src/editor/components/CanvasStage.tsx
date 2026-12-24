import React, { useRef, useState } from 'react';
import { RotateCw } from 'lucide-react';
import {
  FreeformElement,
  Project,
  STAGE_WIDTH,
  Section,
  stageHeightPx,
} from '../../shared/schema';
import { resolveThemeOverrideVars } from '../../shared/themes';
import { AssetMap } from '../../assets/assetStore';
import { EditorAction, Selection } from '../editorStore';
import { StructuredView } from './StructuredView';
import { FreeformItem } from './FreeformItem';

const SNAP_THRESHOLD = 6;

interface CanvasStageProps {
  project: Project;
  section: Section;
  selected: Selection;
  assets: AssetMap;
  motionKey: number;
  dispatch: (action: EditorAction) => void;
  onReplayMotion: () => void;
  onDropImageFile: (file: File) => void;
  onReplaceElementImage: (elementId: string) => void;
}

export function CanvasStage({
  project,
  section,
  selected,
  assets,
  motionKey,
  dispatch,
  onReplayMotion,
  onDropImageFile,
  onReplaceElementImage,
}: CanvasStageProps) {
  const stageRef = useRef<HTMLDivElement>(null);
  const [editingElId, setEditingElId] = useState<string | null>(null);
  const [snapV, setSnapV] = useState<number | null>(null);
  const [snapH, setSnapH] = useState<number | null>(null);
  const [isDragOver, setIsDragOver] = useState(false);

  const stageH = stageHeightPx(section.stageHeight);
  const overrideVars = resolveThemeOverrideVars(project.meta.themeOverrides);

  function getScale(): number {
    const rect = stageRef.current?.getBoundingClientRect();
    return rect ? rect.width / STAGE_WIDTH : 1;
  }

  function startDrag(el: FreeformElement, e: React.PointerEvent) {
    if (editingElId === el.id) return;
    e.stopPropagation();
    dispatch({
      type: 'SELECT',
      selection: { kind: 'element', sectionId: section.id, elementId: el.id },
    });

    const startX = e.clientX;
    const startY = e.clientY;
    const origX = el.x;
    const origY = el.y;
    const scale = getScale();

    function onMove(ev: PointerEvent) {
      let nextX = origX + (ev.clientX - startX) / scale;
      let nextY = origY + (ev.clientY - startY) / scale;

      const elCenterX = nextX + el.width / 2;
      const elCenterY = nextY + el.height / 2;
      let vLine: number | null = null;
      let hLine: number | null = null;

      if (Math.abs(elCenterX - STAGE_WIDTH / 2) < SNAP_THRESHOLD) {
        nextX = STAGE_WIDTH / 2 - el.width / 2;
        vLine = 50;
      } else if (Math.abs(nextX) < SNAP_THRESHOLD) {
        nextX = 0;
        vLine = 0;
      } else if (Math.abs(nextX + el.width - STAGE_WIDTH) < SNAP_THRESHOLD) {
        nextX = STAGE_WIDTH - el.width;
        vLine = 100;
      }

      if (Math.abs(elCenterY - stageH / 2) < SNAP_THRESHOLD) {
        nextY = stageH / 2 - el.height / 2;
        hLine = 50;
      } else if (Math.abs(nextY) < SNAP_THRESHOLD) {
        nextY = 0;
        hLine = 0;
      } else if (Math.abs(nextY + el.height - stageH) < SNAP_THRESHOLD) {
        nextY = stageH - el.height;
        hLine = 100;
      }

      setSnapV(vLine);
      setSnapH(hLine);
      dispatch({
        type: 'UPDATE_ELEMENT',
        sectionId: section.id,
        elementId: el.id,
        patch: { x: Math.round(nextX), y: Math.round(nextY) },
        skipHistory: true,
      });
    }

    function onUp() {
      setSnapV(null);
      setSnapH(null);
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
    }

    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onUp);
  }

  function startResize(
    el: FreeformElement,
    corner: 'nw' | 'ne' | 'sw' | 'se',
    e: React.PointerEvent
  ) {
    const startX = e.clientX;
    const startY = e.clientY;
    const orig = { x: el.x, y: el.y, w: el.width, h: el.height };
    const scale = getScale();

    function onMove(ev: PointerEvent) {
      const dx = (ev.clientX - startX) / scale;
      const dy = (ev.clientY - startY) / scale;
      let { x, y, w, h } = orig;

      if (corner.includes('e')) w = Math.max(36, orig.w + dx);
      if (corner.includes('s')) h = Math.max(28, orig.h + dy);
      if (corner.includes('w')) {
        const nextW = Math.max(36, orig.w - dx);
        x = orig.x + (orig.w - nextW);
        w = nextW;
      }
      if (corner.includes('n')) {
        const nextH = Math.max(28, orig.h - dy);
        y = orig.y + (orig.h - nextH);
        h = nextH;
      }

      dispatch({
        type: 'UPDATE_ELEMENT',
        sectionId: section.id,
        elementId: el.id,
        patch: { x: Math.round(x), y: Math.round(y), width: Math.round(w), height: Math.round(h) },
        skipHistory: true,
      });
    }

    function onUp() {
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
    }

    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onUp);
  }

  function startRotate(el: FreeformElement, _e: React.PointerEvent) {
    const rect = stageRef.current?.getBoundingClientRect();
    if (!rect) return;
    const cx = rect.left + ((el.x + el.width / 2) / STAGE_WIDTH) * rect.width;
    const cy = rect.top + ((el.y + el.height / 2) / stageH) * rect.height;

    function onMove(ev: PointerEvent) {
      const angle = (Math.atan2(ev.clientY - cy, ev.clientX - cx) * 180) / Math.PI + 90;
      dispatch({
        type: 'UPDATE_ELEMENT',
        sectionId: section.id,
        elementId: el.id,
        patch: { rotation: Math.round(angle) },
        skipHistory: true,
      });
    }

    function onUp() {
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
    }

    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onUp);
  }

  return (
    <main
      className="st-canvas-well"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) {
          setEditingElId(null);
          dispatch({ type: 'SELECT', selection: { kind: 'page' } });
        }
      }}
      onDragOver={(e) => {
        e.preventDefault();
        setIsDragOver(true);
      }}
      onDragLeave={() => setIsDragOver(false)}
      onDrop={(e) => {
        e.preventDefault();
        setIsDragOver(false);
        const file = e.dataTransfer.files?.[0];
        if (file) onDropImageFile(file);
      }}
    >
      <div className="st-canvas-toolbar">
        <button type="button" className="st-btn" onClick={onReplayMotion}>
          <RotateCw size={13} /> Replay Motion
        </button>
      </div>

      <div
        className={`st-canvas-stage-wrap${isDragOver ? ' is-drag-over' : ''}`}
        data-theme={project.meta.themeId}
        style={overrideVars as React.CSSProperties}
      >
        <div
          key={`${section.id}-${motionKey}`}
          ref={stageRef}
          className="pc-stage is-visible"
          data-stage-height={section.stageHeight}
          style={section.backgroundOverride ? { background: section.backgroundOverride } : undefined}
        >
          <StructuredView
            section={section}
            assets={assets}
            onSelectSection={() => {
              setEditingElId(null);
              dispatch({ type: 'SELECT', selection: { kind: 'section', sectionId: section.id } });
            }}
          />

          <div className="pc-freeform-layer">
            {[...section.elements]
              .sort((a, b) => a.zIndex - b.zIndex)
              .map((el) => (
                <FreeformItem
                  key={el.id}
                  element={el}
                  stageH={stageH}
                  assets={assets}
                  isSelected={
                    selected.kind === 'element' &&
                    selected.sectionId === section.id &&
                    selected.elementId === el.id
                  }
                  isEditing={editingElId === el.id}
                  onSelect={(e) => startDrag(el, e)}
                  onDoubleClick={() => {
                    if (el.kind === 'text' || el.kind === 'note' || el.kind === 'button') {
                      setEditingElId(el.id);
                    }
                  }}
                  onStartResize={(corner, e) => startResize(el, corner, e)}
                  onStartRotate={(e) => startRotate(el, e)}
                  onInlineTextChange={(next) => {
                    if (el.kind === 'button') {
                      dispatch({
                        type: 'UPDATE_ELEMENT',
                        sectionId: section.id,
                        elementId: el.id,
                        patch: { label: next },
                        skipHistory: true,
                      });
                    } else if (el.kind === 'text' || el.kind === 'note') {
                      dispatch({
                        type: 'UPDATE_ELEMENT',
                        sectionId: section.id,
                        elementId: el.id,
                        patch: { text: next },
                        skipHistory: true,
                      });
                    }
                  }}
                  onEndInlineEdit={() => setEditingElId(null)}
                  onReplaceImage={() => onReplaceElementImage(el.id)}
                />
              ))}
          </div>

          {snapV !== null && <div className="st-snap-line-v" style={{ left: `${snapV}%` }} />}
          {snapH !== null && <div className="st-snap-line-h" style={{ top: `${snapH}%` }} />}
        </div>
      </div>
    </main>
  );
}
