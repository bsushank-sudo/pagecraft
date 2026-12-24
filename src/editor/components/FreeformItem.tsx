import React from 'react';
import { FreeformElement, STAGE_WIDTH } from '../../shared/schema';
import { sanitizeHexColor } from '../../shared/escape';
import { renderMarkdown } from '../../shared/markdown';
import { renderShapeSvg, renderStickerSvg } from '../../shared/stickers';
import { AssetMap } from '../../assets/assetStore';

function fontVarForRole(role: string): string {
  switch (role) {
    case 'display':
      return 'var(--pc-font-display)';
    case 'handwriting':
      return 'var(--pc-font-handwriting)';
    case 'mono':
      return 'var(--pc-font-mono)';
    default:
      return 'var(--pc-font-body)';
  }
}

interface FreeformItemProps {
  element: FreeformElement;
  stageH: number;
  assets: AssetMap;
  isSelected: boolean;
  isEditing: boolean;
  onSelect: (e: React.PointerEvent) => void;
  onDoubleClick: () => void;
  onStartResize: (corner: 'nw' | 'ne' | 'sw' | 'se', e: React.PointerEvent) => void;
  onStartRotate: (e: React.PointerEvent) => void;
  onInlineTextChange: (next: string) => void;
  onEndInlineEdit: () => void;
  onReplaceImage: () => void;
}

export function FreeformItem({
  element,
  stageH,
  assets,
  isSelected,
  isEditing,
  onSelect,
  onDoubleClick,
  onStartResize,
  onStartRotate,
  onInlineTextChange,
  onEndInlineEdit,
  onReplaceImage,
}: FreeformItemProps) {
  const style: React.CSSProperties = {
    left: `${(element.x / STAGE_WIDTH) * 100}%`,
    top: `${(element.y / stageH) * 100}%`,
    width: `${(element.width / STAGE_WIDTH) * 100}%`,
    height: `${(element.height / stageH) * 100}%`,
    zIndex: element.zIndex,
    opacity: element.opacity,
    transform: `rotate(${element.rotation}deg)`,
  };
  const animStyle: React.CSSProperties = {
    ['--pc-dur' as string]: `${Math.max(0, element.animation.durationMs)}ms`,
    ['--pc-delay' as string]: `${Math.max(0, element.animation.delayMs)}ms`,
  };

  let body: React.ReactNode = null;

  if (isEditing && (element.kind === 'text' || element.kind === 'note' || element.kind === 'button')) {
    const current = element.kind === 'button' ? element.label : element.text;
    body = (
      <textarea
        className="st-inline-editor"
        autoFocus
        value={current}
        onPointerDown={(e) => e.stopPropagation()}
        onChange={(e) => onInlineTextChange(e.target.value)}
        onBlur={onEndInlineEdit}
        onKeyDown={(e) => {
          if (e.key === 'Escape') {
            e.stopPropagation();
            onEndInlineEdit();
          }
        }}
      />
    );
  } else {
    switch (element.kind) {
      case 'text': {
        const fontCqw = ((element.fontSize || 24) / STAGE_WIDTH) * 100;
        const safeBg = sanitizeHexColor(element.bgPill);
        body = (
          <div
            className="pc-el-inner pc-el-text"
            style={{
              fontFamily: fontVarForRole(element.fontRole),
              fontSize: `${fontCqw}cqw`,
              fontWeight: element.fontWeight,
              color: sanitizeHexColor(element.color) || 'var(--pc-ink)',
              textAlign: element.align,
              background: safeBg || undefined,
              padding: safeBg ? `${((element.padding ?? 10) / STAGE_WIDTH) * 100}cqw` : undefined,
              borderRadius: safeBg ? 10 : undefined,
            }}
          >
            <div className="pc-md" dangerouslySetInnerHTML={{ __html: renderMarkdown(element.text) }} />
          </div>
        );
        break;
      }
      case 'image': {
        const record = assets.get(element.assetId);
        const frameClass = element.frameStyle !== 'none' ? `pc-frame-${element.frameStyle}` : '';
        body = (
          <div className={`pc-el-inner pc-el-image ${frameClass}`}>
            {record ? (
              <img
                src={record.objectUrl}
                alt={element.alt}
                draggable={false}
                style={{ objectFit: element.fit, borderRadius: element.borderRadius }}
              />
            ) : (
              <button
                type="button"
                className="pc-missing-image"
                style={{ cursor: 'pointer' }}
                onDoubleClick={(e) => {
                  e.stopPropagation();
                  onReplaceImage();
                }}
              >
                <strong>Missing image</strong>
                <span>Double-click to replace</span>
              </button>
            )}
          </div>
        );
        break;
      }
      case 'note': {
        const tapeClass = element.tapeStyle !== 'none' ? `pc-tape-${element.tapeStyle}` : '';
        const fontCqw = ((element.fontSize || 22) / STAGE_WIDTH) * 100;
        body = (
          <div className="pc-el-inner pc-el-note">
            <div
              className={`pc-note-card ${tapeClass}`}
              style={{
                background: sanitizeHexColor(element.fill) || '#fef3c7',
                color: sanitizeHexColor(element.inkColor) || '#272017',
                fontSize: `${fontCqw}cqw`,
              }}
            >
              <div className="pc-md" dangerouslySetInnerHTML={{ __html: renderMarkdown(element.text) }} />
            </div>
          </div>
        );
        break;
      }
      case 'shape':
        body = (
          <div
            className="pc-el-inner pc-el-shape"
            dangerouslySetInnerHTML={{
              __html: renderShapeSvg(
                element.shapeType,
                element.fill,
                element.stroke,
                element.strokeWidth
              ),
            }}
          />
        );
        break;
      case 'sticker':
        body = (
          <div
            className="pc-el-inner pc-el-sticker"
            dangerouslySetInnerHTML={{
              __html: renderStickerSvg(element.stickerId, element.color, element.emoji),
            }}
          />
        );
        break;
      case 'button': {
        const styleClass =
          element.style === 'outline'
            ? 'pc-btn-outline'
            : element.style === 'soft'
              ? 'pc-btn-soft'
              : 'pc-btn-solid';
        body = (
          <div className="pc-el-inner pc-el-button">
            <span className={`pc-btn ${styleClass}`}>{element.label}</span>
          </div>
        );
        break;
      }
    }
  }

  return (
    <div
      className={`pc-el st-canvas-el-wrap${isSelected ? ' is-selected' : ''}`}
      data-el-id={element.id}
      data-el-kind={element.kind}
      style={style}
      onPointerDown={onSelect}
      onDoubleClick={(e) => {
        e.stopPropagation();
        onDoubleClick();
      }}
    >
      <div
        className="pc-el-anim"
        data-entrance={element.animation.entrance}
        data-hover={element.animation.hoverEffect}
        style={animStyle}
      >
        {body}
      </div>
      {isSelected && !isEditing && (
        <>
          <div
            className="st-handle st-handle-nw"
            onPointerDown={(e) => {
              e.stopPropagation();
              onStartResize('nw', e);
            }}
          />
          <div
            className="st-handle st-handle-ne"
            onPointerDown={(e) => {
              e.stopPropagation();
              onStartResize('ne', e);
            }}
          />
          <div
            className="st-handle st-handle-sw"
            onPointerDown={(e) => {
              e.stopPropagation();
              onStartResize('sw', e);
            }}
          />
          <div
            className="st-handle st-handle-se"
            onPointerDown={(e) => {
              e.stopPropagation();
              onStartResize('se', e);
            }}
          />
          <div
            className="st-handle st-handle-rot"
            title="Drag to rotate"
            onPointerDown={(e) => {
              e.stopPropagation();
              onStartRotate(e);
            }}
          />
        </>
      )}
    </div>
  );
}
