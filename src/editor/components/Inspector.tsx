import {
  ArrowDownToLine,
  ArrowUpToLine,
  Copy,
  ImagePlus,
  RotateCcw,
  Trash2,
} from 'lucide-react';
import {
  AmbientEffect,
  ButtonAction,
  DeckTransition,
  EntranceAnimation,
  FontPairId,
  FontRole,
  FreeformElement,
  HoverEffect,
  LayoutType,
  Section,
  ShapeType,
  createId,
} from '../../shared/schema';
import { FONT_PAIRS, THEME_PRESETS } from '../../shared/themes';
import { SHAPE_TYPES, STICKER_CATALOG, renderStickerSvg } from '../../shared/stickers';
import { AssetMap } from '../../assets/assetStore';
import { EditorAction, EditorState } from '../editorStore';
import { MarkdownField } from './MarkdownField';

interface InspectorProps {
  state: EditorState;
  dispatch: (action: EditorAction) => void;
  assets: AssetMap;
  activeSectionId: string;
  onPickImage: (onUploaded: (assetId: string) => void) => void;
  onReplayMotion: () => void;
}

const LAYOUT_LABELS: Array<{ value: LayoutType; label: string }> = [
  { value: 'hero-split', label: 'Hero Split' },
  { value: 'hero-centered', label: 'Hero Centered' },
  { value: 'letter-card', label: 'Letter Card' },
  { value: 'timeline', label: 'Timeline' },
  { value: 'grid-cards', label: 'Card Grid' },
  { value: 'gallery', label: 'Gallery' },
  { value: 'quote-spotlight', label: 'Quote Spotlight' },
  { value: 'blank', label: 'Blank Canvas' },
];

interface ButtonActionEditorProps {
  action: ButtonAction;
  sections: Section[];
  currentSectionId: string;
  labelPrefix?: string;
  onChange: (next: ButtonAction) => void;
}

function ButtonActionEditor({
  action,
  sections,
  currentSectionId,
  labelPrefix = 'Button',
  onChange,
}: ButtonActionEditorProps) {
  const targetExists =
    action.type !== 'goto-section' || sections.some((s) => s.id === action.value);
  const pickDefaultSlideId = () => {
    const idx = sections.findIndex((s) => s.id === currentSectionId);
    if (sections.length > 1 && idx >= 0) {
      return sections[(idx + 1) % sections.length].id;
    }
    return sections[0]?.id ?? '';
  };

  return (
    <>
      <label className="st-field">
        <span className="st-field-label">{labelPrefix} Action</span>
        <select
          aria-label={`${labelPrefix} Action`}
          className="st-select"
          value={action.type}
          onChange={(e) => {
            const nextType = e.target.value as ButtonAction['type'];
            const nextValue =
              nextType === 'modal'
                ? ''
                : nextType === 'goto-section'
                  ? sections.some((s) => s.id === action.value)
                    ? action.value
                    : pickDefaultSlideId()
                  : action.type === 'goto-section'
                    ? ''
                    : action.value;
            onChange({
              ...action,
              type: nextType,
              value: nextValue,
            });
          }}
        >
          <option value="goto-section">Jump to Slide / Section</option>
          <option value="link">Open URL</option>
          <option value="copy">Copy Text</option>
          <option value="modal">Open Popup Modal</option>
        </select>
      </label>
      {action.type === 'goto-section' ? (
        <label className="st-field">
          <span className="st-field-label">Target Slide</span>
          <select
            aria-label={`${labelPrefix} Target Slide`}
            className="st-select"
            value={targetExists ? action.value : ''}
            onChange={(e) => onChange({ ...action, value: e.target.value })}
          >
            <option value="">Choose slide...</option>
            {sections.map((s, i) => (
              <option key={s.id} value={s.id}>
                {i + 1}. {s.name}
              </option>
            ))}
          </select>
          {!targetExists && (
            <span style={{ fontSize: 11, color: '#fca5a5', marginTop: 2 }}>
              Target slide was deleted — pick another slide.
            </span>
          )}
        </label>
      ) : action.type === 'modal' ? (
        <>
          <label className="st-field">
            <span className="st-field-label">Modal Title</span>
            <input
              className="st-input"
              value={action.modalTitle ?? ''}
              onChange={(e) => onChange({ ...action, modalTitle: e.target.value })}
            />
          </label>
          <MarkdownField
            label="Modal Body"
            value={action.modalBody ?? ''}
            onChange={(modalBody) => onChange({ ...action, modalBody })}
          />
        </>
      ) : (
        <label className="st-field">
          <span className="st-field-label">
            {action.type === 'copy' ? 'Text to Copy' : 'URL'}
          </span>
          <input
            className="st-input"
            placeholder={action.type === 'copy' ? 'email@example.com' : 'https://example.com'}
            value={action.value}
            onChange={(e) => onChange({ ...action, value: e.target.value })}
          />
        </label>
      )}
    </>
  );
}

export function Inspector({
  state,
  dispatch,
  assets,
  activeSectionId,
  onPickImage,
  onReplayMotion,
}: InspectorProps) {
  const { project, selected } = state;
  const activeSection =
    project.sections.find((s) =>
      selected.kind !== 'page' ? s.id === selected.sectionId : s.id === activeSectionId
    ) ?? project.sections[0];

  const selectedElement: FreeformElement | undefined =
    selected.kind === 'element'
      ? activeSection.elements.find((el) => el.id === selected.elementId)
      : undefined;

  // --- Page / Global Inspector ---
  if (selected.kind === 'page' || !activeSection) {
    const overrides = project.meta.themeOverrides ?? {};
    return (
      <aside className="st-right" aria-label="Inspector">
        <div className="st-inspector-group">
          <div className="st-section-label"><span>Style Preset</span></div>
          <div className="st-theme-grid">
            {THEME_PRESETS.map((theme) => (
              <button
                key={theme.id}
                type="button"
                className={`st-theme-btn${project.meta.themeId === theme.id ? ' is-active' : ''}`}
                onClick={() => dispatch({ type: 'UPDATE_META', patch: { themeId: theme.id } })}
              >
                <span
                  className="st-swatch"
                  style={{
                    background: `linear-gradient(135deg, ${theme.swatchBg} 50%, ${theme.swatchAccent} 50%)`,
                  }}
                />
                <span>{theme.name}</span>
              </button>
            ))}
          </div>
        </div>

        <div className="st-inspector-group">
          <div className="st-section-label">
            <span>Custom Colors &amp; Fonts</span>
            {(overrides.accentColor || overrides.bgColor || overrides.fontPairId) && (
              <button
                type="button"
                className="st-mini-btn"
                onClick={() => dispatch({ type: 'UPDATE_META', patch: { themeOverrides: {} } })}
              >
                <RotateCcw size={11} /> Reset
              </button>
            )}
          </div>
          <div className="st-row">
            <label className="st-field">
              <span className="st-field-label">Accent Color</span>
              <div className="st-color-row">
                <input
                  type="color"
                  aria-label="Accent Color"
                  className="st-color-input"
                  value={overrides.accentColor || '#c2410c'}
                  onChange={(e) =>
                    dispatch({
                      type: 'UPDATE_META',
                      patch: { themeOverrides: { ...overrides, accentColor: e.target.value } },
                    })
                  }
                />
                <span style={{ fontSize: 11, color: '#9ca3af' }}>
                  {overrides.accentColor || 'Preset'}
                </span>
              </div>
            </label>
            <label className="st-field">
              <span className="st-field-label">Background Color</span>
              <div className="st-color-row">
                <input
                  type="color"
                  aria-label="Background Color"
                  className="st-color-input"
                  value={overrides.bgColor || '#fbf6ee'}
                  onChange={(e) =>
                    dispatch({
                      type: 'UPDATE_META',
                      patch: { themeOverrides: { ...overrides, bgColor: e.target.value } },
                    })
                  }
                />
                <span style={{ fontSize: 11, color: '#9ca3af' }}>
                  {overrides.bgColor || 'Preset'}
                </span>
              </div>
            </label>
          </div>
          <label className="st-field">
            <span className="st-field-label">Font Pairing</span>
            <select
              aria-label="Font Pairing"
              className="st-select"
              value={overrides.fontPairId ?? ''}
              onChange={(e) =>
                dispatch({
                  type: 'UPDATE_META',
                  patch: {
                    themeOverrides: {
                      ...overrides,
                      fontPairId: (e.target.value || undefined) as FontPairId | undefined,
                    },
                  },
                })
              }
            >
              <option value="">Theme default</option>
              {FONT_PAIRS.map((fp) => (
                <option key={fp.id} value={fp.id}>
                  {fp.name}
                </option>
              ))}
            </select>
          </label>
        </div>

        <div className="st-inspector-group">
          <div className="st-section-label"><span>Motion &amp; Atmosphere</span></div>
          <label className="st-field">
            <span className="st-field-label">Deck Transition</span>
            <select
              aria-label="Deck Transition"
              className="st-select"
              value={project.meta.deckTransition}
              onChange={(e) =>
                dispatch({
                  type: 'UPDATE_META',
                  patch: { deckTransition: e.target.value as DeckTransition },
                })
              }
            >
              <option value="slide">Slide</option>
              <option value="fade">Fade</option>
              <option value="zoom">Zoom</option>
            </select>
          </label>
          <label className="st-field">
            <span className="st-field-label">Ambient Effect</span>
            <select
              aria-label="Ambient Effect"
              className="st-select"
              value={project.meta.ambientEffect}
              onChange={(e) =>
                dispatch({
                  type: 'UPDATE_META',
                  patch: { ambientEffect: e.target.value as AmbientEffect },
                })
              }
            >
              <option value="none">None</option>
              <option value="sparkles">Sparkles</option>
              <option value="petals">Floating Petals</option>
              <option value="hearts">Floating Hearts</option>
              <option value="gradient-drift">Gradient Drift</option>
              <option value="grain">Film Grain</option>
            </select>
          </label>
          <label className="st-checkbox-row">
            <input
              type="checkbox"
              checked={project.meta.enableParallax}
              onChange={(e) =>
                dispatch({ type: 'UPDATE_META', patch: { enableParallax: e.target.checked } })
              }
            />
            Subtle scroll parallax
          </label>
          <label className="st-checkbox-row">
            <input
              type="checkbox"
              checked={project.meta.showProgressBar}
              onChange={(e) =>
                dispatch({ type: 'UPDATE_META', patch: { showProgressBar: e.target.checked } })
              }
            />
            Show progress bar
          </label>
        </div>

        <div className="st-inspector-group">
          <div className="st-section-label"><span>Intro Reveal</span></div>
          <label className="st-checkbox-row">
            <input
              type="checkbox"
              aria-label="Intro Reveal"
              checked={project.introReveal.enabled}
              onChange={(e) =>
                dispatch({ type: 'UPDATE_INTRO_REVEAL', patch: { enabled: e.target.checked } })
              }
            />
            Enable “Click to open” cover
          </label>
          {project.introReveal.enabled && (
            <>
              <label className="st-field">
                <span className="st-field-label">Reveal Style</span>
                <select
                  className="st-select"
                  value={project.introReveal.style}
                  onChange={(e) =>
                    dispatch({
                      type: 'UPDATE_INTRO_REVEAL',
                      patch: { style: e.target.value as 'envelope' | 'curtain' },
                    })
                  }
                >
                  <option value="envelope">Envelope</option>
                  <option value="curtain">Curtain Card</option>
                </select>
              </label>
              <label className="st-field">
                <span className="st-field-label">Cover Headline</span>
                <input
                  className="st-input"
                  value={project.introReveal.headline}
                  onChange={(e) =>
                    dispatch({ type: 'UPDATE_INTRO_REVEAL', patch: { headline: e.target.value } })
                  }
                />
              </label>
              <label className="st-field">
                <span className="st-field-label">Cover Subtext</span>
                <input
                  className="st-input"
                  value={project.introReveal.subtext}
                  onChange={(e) =>
                    dispatch({ type: 'UPDATE_INTRO_REVEAL', patch: { subtext: e.target.value } })
                  }
                />
              </label>
              <label className="st-field">
                <span className="st-field-label">Open Button Label</span>
                <input
                  className="st-input"
                  value={project.introReveal.buttonLabel}
                  onChange={(e) =>
                    dispatch({
                      type: 'UPDATE_INTRO_REVEAL',
                      patch: { buttonLabel: e.target.value },
                    })
                  }
                />
              </label>
            </>
          )}
        </div>

        <div className="st-inspector-group">
          <div className="st-section-label"><span>Page Details</span></div>
          <div className="st-row">
            <label className="st-field">
              <span className="st-field-label">Favicon Emoji</span>
              <input
                className="st-input"
                value={project.meta.faviconEmoji}
                onChange={(e) =>
                  dispatch({ type: 'UPDATE_META', patch: { faviconEmoji: e.target.value } })
                }
              />
            </label>
          </div>
          <label className="st-field">
            <span className="st-field-label">Description (SEO)</span>
            <input
              className="st-input"
              value={project.meta.description}
              onChange={(e) =>
                dispatch({ type: 'UPDATE_META', patch: { description: e.target.value } })
              }
            />
          </label>
        </div>
      </aside>
    );
  }

  // --- Element Inspector ---
  if (selected.kind === 'element' && selectedElement) {
    const updateEl = (patch: Partial<FreeformElement>) =>
      dispatch({
        type: 'UPDATE_ELEMENT',
        sectionId: activeSection.id,
        elementId: selectedElement.id,
        patch,
      });

    return (
      <aside className="st-right" aria-label="Element inspector">
        <div className="st-inspector-group">
          <div className="st-section-label">
            <span>{selectedElement.kind.toUpperCase()} Element</span>
            <div style={{ display: 'flex', gap: 4 }}>
              <button
                type="button"
                className="st-mini-btn"
                title="Duplicate"
                onClick={() =>
                  dispatch({
                    type: 'DUPLICATE_ELEMENT',
                    sectionId: activeSection.id,
                    elementId: selectedElement.id,
                  })
                }
              >
                <Copy size={13} />
              </button>
              <button
                type="button"
                className="st-mini-btn"
                title="Delete"
                style={{ color: '#f87171' }}
                onClick={() =>
                  dispatch({
                    type: 'DELETE_ELEMENT',
                    sectionId: activeSection.id,
                    elementId: selectedElement.id,
                  })
                }
              >
                <Trash2 size={13} />
              </button>
            </div>
          </div>

          {selectedElement.kind === 'text' && (
            <>
              <MarkdownField
                label="Text"
                value={selectedElement.text}
                onChange={(text) => updateEl({ text })}
              />
              <div className="st-row">
                <label className="st-field">
                  <span className="st-field-label">Font</span>
                  <select
                    className="st-select"
                    value={selectedElement.fontRole}
                    onChange={(e) => updateEl({ fontRole: e.target.value as FontRole })}
                  >
                    <option value="display">Display</option>
                    <option value="body">Body</option>
                    <option value="handwriting">Handwriting</option>
                    <option value="mono">Mono</option>
                  </select>
                </label>
                <label className="st-field">
                  <span className="st-field-label">Size</span>
                  <input
                    type="number"
                    className="st-input"
                    min={12}
                    max={140}
                    value={selectedElement.fontSize}
                    onChange={(e) => updateEl({ fontSize: Number(e.target.value) || 24 })}
                  />
                </label>
              </div>
              <div className="st-row">
                <label className="st-field">
                  <span className="st-field-label">Color</span>
                  <input
                    type="color"
                    className="st-color-input"
                    value={selectedElement.color || '#111111'}
                    onChange={(e) => updateEl({ color: e.target.value })}
                  />
                </label>
                <label className="st-field">
                  <span className="st-field-label">Align</span>
                  <select
                    className="st-select"
                    value={selectedElement.align}
                    onChange={(e) =>
                      updateEl({ align: e.target.value as 'left' | 'center' | 'right' })
                    }
                  >
                    <option value="left">Left</option>
                    <option value="center">Center</option>
                    <option value="right">Right</option>
                  </select>
                </label>
              </div>
            </>
          )}

          {selectedElement.kind === 'image' && (
            <>
              <button
                type="button"
                className="st-btn"
                onClick={() =>
                  onPickImage((assetId) => {
                    updateEl({ assetId });
                    dispatch({ type: 'CLEAR_MISSING_ASSET', assetId: selectedElement.assetId });
                  })
                }
              >
                <ImagePlus size={14} />{' '}
                {assets.has(selectedElement.assetId) ? 'Replace Photo' : 'Upload Photo'}
              </button>
              <label className="st-field">
                <span className="st-field-label">Alt Text</span>
                <input
                  className="st-input"
                  value={selectedElement.alt}
                  onChange={(e) => updateEl({ alt: e.target.value })}
                />
              </label>
              <div className="st-row">
                <label className="st-field">
                  <span className="st-field-label">Frame</span>
                  <select
                    className="st-select"
                    value={selectedElement.frameStyle}
                    onChange={(e) =>
                      updateEl({
                        frameStyle: e.target.value as 'none' | 'polaroid' | 'shadow' | 'border',
                      })
                    }
                  >
                    <option value="none">None</option>
                    <option value="polaroid">Polaroid</option>
                    <option value="shadow">Shadow</option>
                    <option value="border">Border</option>
                  </select>
                </label>
                <label className="st-field">
                  <span className="st-field-label">Fit</span>
                  <select
                    className="st-select"
                    value={selectedElement.fit}
                    onChange={(e) => updateEl({ fit: e.target.value as 'cover' | 'contain' })}
                  >
                    <option value="cover">Cover</option>
                    <option value="contain">Contain</option>
                  </select>
                </label>
              </div>
            </>
          )}

          {selectedElement.kind === 'note' && (
            <>
              <MarkdownField
                label="Note Text"
                value={selectedElement.text}
                onChange={(text) => updateEl({ text })}
              />
              <div className="st-row">
                <label className="st-field">
                  <span className="st-field-label">Paper Fill</span>
                  <input
                    type="color"
                    className="st-color-input"
                    value={selectedElement.fill}
                    onChange={(e) => updateEl({ fill: e.target.value })}
                  />
                </label>
                <label className="st-field">
                  <span className="st-field-label">Ink Color</span>
                  <input
                    type="color"
                    className="st-color-input"
                    value={selectedElement.inkColor}
                    onChange={(e) => updateEl({ inkColor: e.target.value })}
                  />
                </label>
              </div>
              <label className="st-field">
                <span className="st-field-label">Tape Style</span>
                <select
                  className="st-select"
                  value={selectedElement.tapeStyle}
                  onChange={(e) =>
                    updateEl({ tapeStyle: e.target.value as 'none' | 'top' | 'corners' })
                  }
                >
                  <option value="none">None</option>
                  <option value="top">Top Strip</option>
                  <option value="corners">Corner Tape</option>
                </select>
              </label>
            </>
          )}

          {selectedElement.kind === 'shape' && (
            <>
              <label className="st-field">
                <span className="st-field-label">Shape</span>
                <select
                  className="st-select"
                  value={selectedElement.shapeType}
                  onChange={(e) => updateEl({ shapeType: e.target.value as ShapeType })}
                >
                  {SHAPE_TYPES.map((st) => (
                    <option key={st} value={st}>
                      {st}
                    </option>
                  ))}
                </select>
              </label>
              <div className="st-row">
                <label className="st-field">
                  <span className="st-field-label">Fill</span>
                  <input
                    type="color"
                    className="st-color-input"
                    value={selectedElement.fill}
                    onChange={(e) => updateEl({ fill: e.target.value })}
                  />
                </label>
                <label className="st-field">
                  <span className="st-field-label">Stroke</span>
                  <input
                    type="color"
                    className="st-color-input"
                    value={selectedElement.stroke === 'none' ? '#111111' : selectedElement.stroke}
                    onChange={(e) => updateEl({ stroke: e.target.value, strokeWidth: Math.max(2, selectedElement.strokeWidth) })}
                  />
                </label>
              </div>
            </>
          )}

          {selectedElement.kind === 'sticker' && (
            <>
              <div className="st-sticker-grid">
                {STICKER_CATALOG.map((st) => (
                  <button
                    key={st.id}
                    type="button"
                    className={`st-sticker-pick${selectedElement.stickerId === st.id && !selectedElement.emoji ? ' is-active' : ''}`}
                    title={st.label}
                    onClick={() => updateEl({ stickerId: st.id, emoji: undefined })}
                    dangerouslySetInnerHTML={{ __html: renderStickerSvg(st.id, selectedElement.color) }}
                  />
                ))}
              </div>
              <div className="st-row">
                <label className="st-field">
                  <span className="st-field-label">Color</span>
                  <input
                    type="color"
                    className="st-color-input"
                    value={selectedElement.color}
                    onChange={(e) => updateEl({ color: e.target.value })}
                  />
                </label>
                <label className="st-field">
                  <span className="st-field-label">Custom Emoji</span>
                  <input
                    className="st-input"
                    placeholder="e.g. 🌸"
                    value={selectedElement.emoji ?? ''}
                    onChange={(e) => updateEl({ emoji: e.target.value || undefined })}
                  />
                </label>
              </div>
            </>
          )}

          {selectedElement.kind === 'button' && (
            <>
              <label className="st-field">
                <span className="st-field-label">Label</span>
                <input
                  className="st-input"
                  value={selectedElement.label}
                  onChange={(e) => updateEl({ label: e.target.value })}
                />
              </label>
              <label className="st-field">
                <span className="st-field-label">Style</span>
                <select
                  className="st-select"
                  value={selectedElement.style}
                  onChange={(e) =>
                    updateEl({ style: e.target.value as 'solid' | 'outline' | 'soft' })
                  }
                >
                  <option value="solid">Solid</option>
                  <option value="outline">Outline</option>
                  <option value="soft">Soft</option>
                </select>
              </label>
              <ButtonActionEditor
                action={selectedElement.action}
                sections={project.sections}
                currentSectionId={activeSection.id}
                onChange={(action) => updateEl({ action })}
              />
            </>
          )}
        </div>

        <div className="st-inspector-group">
          <div className="st-section-label"><span>Motion &amp; Layer</span></div>
          <label className="st-field">
            <span className="st-field-label">Entrance</span>
            <select
              className="st-select"
              value={selectedElement.animation.entrance}
              onChange={(e) =>
                updateEl({
                  animation: {
                    ...selectedElement.animation,
                    entrance: e.target.value as EntranceAnimation,
                  },
                })
              }
            >
              <option value="none">None</option>
              <option value="fade">Fade</option>
              <option value="rise">Rise</option>
              <option value="blur">Blur In</option>
              <option value="spring">Spring Pop</option>
              <option value="zoom">Zoom</option>
              <option value="typewriter">Typewriter</option>
            </select>
          </label>
          <div className="st-row">
            <label className="st-field">
              <span className="st-field-label">Duration (ms)</span>
              <input
                type="number"
                className="st-input"
                step={50}
                value={selectedElement.animation.durationMs}
                onChange={(e) =>
                  updateEl({
                    animation: {
                      ...selectedElement.animation,
                      durationMs: Number(e.target.value) || 0,
                    },
                  })
                }
              />
            </label>
            <label className="st-field">
              <span className="st-field-label">Delay (ms)</span>
              <input
                type="number"
                className="st-input"
                step={50}
                value={selectedElement.animation.delayMs}
                onChange={(e) =>
                  updateEl({
                    animation: {
                      ...selectedElement.animation,
                      delayMs: Number(e.target.value) || 0,
                    },
                  })
                }
              />
            </label>
          </div>
          <label className="st-field">
            <span className="st-field-label">Hover Effect</span>
            <select
              className="st-select"
              value={selectedElement.animation.hoverEffect}
              onChange={(e) =>
                updateEl({
                  animation: {
                    ...selectedElement.animation,
                    hoverEffect: e.target.value as HoverEffect,
                  },
                })
              }
            >
              <option value="none">None</option>
              <option value="lift">Lift</option>
              <option value="tilt">Tilt</option>
              <option value="glow">Glow</option>
              <option value="wiggle">Wiggle</option>
            </select>
          </label>
          <div className="st-row">
            <label className="st-field">
              <span className="st-field-label">Opacity</span>
              <input
                type="range"
                min={0.1}
                max={1}
                step={0.05}
                value={selectedElement.opacity}
                onChange={(e) => updateEl({ opacity: Number(e.target.value) })}
              />
            </label>
            <label className="st-field">
              <span className="st-field-label">Rotation°</span>
              <input
                type="number"
                className="st-input"
                value={Math.round(selectedElement.rotation)}
                onChange={(e) => updateEl({ rotation: Number(e.target.value) || 0 })}
              />
            </label>
          </div>
          <div className="st-row">
            <button
              type="button"
              className="st-btn"
              onClick={() =>
                dispatch({
                  type: 'REORDER_ELEMENT',
                  sectionId: activeSection.id,
                  elementId: selectedElement.id,
                  order: 'front',
                })
              }
            >
              <ArrowUpToLine size={13} /> Front
            </button>
            <button
              type="button"
              className="st-btn"
              onClick={() =>
                dispatch({
                  type: 'REORDER_ELEMENT',
                  sectionId: activeSection.id,
                  elementId: selectedElement.id,
                  order: 'back',
                })
              }
            >
              <ArrowDownToLine size={13} /> Back
            </button>
          </div>
          <button type="button" className="st-btn" onClick={onReplayMotion}>
            Replay Motion
          </button>
        </div>
      </aside>
    );
  }

  // --- Section Inspector ---
  const updateSection = (updater: (sec: Section) => Section) =>
    dispatch({ type: 'UPDATE_SECTION', sectionId: activeSection.id, updater });

  return (
    <aside className="st-right" aria-label="Section inspector">
      <div className="st-inspector-group">
        <div className="st-section-label"><span>Section Settings</span></div>
        <label className="st-field">
          <span className="st-field-label">Name</span>
          <input
            className="st-input"
            value={activeSection.name}
            onChange={(e) => updateSection((sec) => ({ ...sec, name: e.target.value }))}
          />
        </label>
        <label className="st-field">
          <span className="st-field-label">Layout</span>
          <select
            aria-label="Layout"
            className="st-select"
            value={activeSection.layout.type}
            onChange={(e) =>
              dispatch({
                type: 'SWITCH_SECTION_LAYOUT',
                sectionId: activeSection.id,
                layoutType: e.target.value as LayoutType,
              })
            }
          >
            {LAYOUT_LABELS.map((opt) => (
              <option key={opt.value} value={opt.value}>
                {opt.label}
              </option>
            ))}
          </select>
        </label>
        <div className="st-field">
          <span className="st-field-label">Stage Height</span>
          <div className="st-mode-toggle" style={{ width: '100%' }}>
            <button
              type="button"
              style={{ flex: 1, justifyContent: 'center' }}
              className={`st-mode-btn${activeSection.stageHeight === 'standard' ? ' is-active' : ''}`}
              onClick={() =>
                dispatch({
                  type: 'SET_STAGE_HEIGHT',
                  sectionId: activeSection.id,
                  stageHeight: 'standard',
                })
              }
            >
              Standard 16:9
            </button>
            <button
              type="button"
              style={{ flex: 1, justifyContent: 'center' }}
              className={`st-mode-btn${activeSection.stageHeight === 'tall' ? ' is-active' : ''}`}
              onClick={() =>
                dispatch({
                  type: 'SET_STAGE_HEIGHT',
                  sectionId: activeSection.id,
                  stageHeight: 'tall',
                })
              }
            >
              Tall
            </button>
          </div>
        </div>
      </div>

      <div className="st-inspector-group">
        <div className="st-section-label"><span>Content</span></div>
        {activeSection.layout.type === 'hero-split' && (
          <>
            <label className="st-field">
              <span className="st-field-label">Eyebrow</span>
              <input
                className="st-input"
                value={activeSection.layout.slots.eyebrow}
                onChange={(e) =>
                  updateSection((sec) =>
                    sec.layout.type === 'hero-split'
                      ? { ...sec, layout: { type: 'hero-split', slots: { ...sec.layout.slots, eyebrow: e.target.value } } }
                      : sec
                  )
                }
              />
            </label>
            <label className="st-field">
              <span className="st-field-label">Heading</span>
              <input
                className="st-input"
                value={activeSection.layout.slots.heading}
                onChange={(e) =>
                  updateSection((sec) =>
                    sec.layout.type === 'hero-split'
                      ? { ...sec, layout: { type: 'hero-split', slots: { ...sec.layout.slots, heading: e.target.value } } }
                      : sec
                  )
                }
              />
            </label>
            <MarkdownField
              label="Body"
              value={activeSection.layout.slots.body}
              onChange={(body) =>
                updateSection((sec) =>
                  sec.layout.type === 'hero-split'
                    ? { ...sec, layout: { type: 'hero-split', slots: { ...sec.layout.slots, body } } }
                    : sec
                )
              }
            />
            <label className="st-field">
              <span className="st-field-label">Primary Button Label</span>
              <input
                className="st-input"
                value={activeSection.layout.slots.ctaLabel}
                onChange={(e) =>
                  updateSection((sec) =>
                    sec.layout.type === 'hero-split'
                      ? { ...sec, layout: { type: 'hero-split', slots: { ...sec.layout.slots, ctaLabel: e.target.value } } }
                      : sec
                  )
                }
              />
            </label>
            <ButtonActionEditor
              action={activeSection.layout.slots.ctaAction}
              sections={project.sections}
              currentSectionId={activeSection.id}
              labelPrefix="Primary Button"
              onChange={(ctaAction) =>
                updateSection((sec) =>
                  sec.layout.type === 'hero-split'
                    ? { ...sec, layout: { type: 'hero-split', slots: { ...sec.layout.slots, ctaAction } } }
                    : sec
                )
              }
            />
            {activeSection.layout.slots.secondaryCtaAction && (
              <>
                <label className="st-field">
                  <span className="st-field-label">Secondary Button Label</span>
                  <input
                    className="st-input"
                    value={activeSection.layout.slots.secondaryCtaLabel ?? ''}
                    onChange={(e) =>
                      updateSection((sec) =>
                        sec.layout.type === 'hero-split'
                          ? {
                              ...sec,
                              layout: {
                                type: 'hero-split',
                                slots: { ...sec.layout.slots, secondaryCtaLabel: e.target.value },
                              },
                            }
                          : sec
                      )
                    }
                  />
                </label>
                <ButtonActionEditor
                  action={activeSection.layout.slots.secondaryCtaAction}
                  sections={project.sections}
                  currentSectionId={activeSection.id}
                  labelPrefix="Secondary Button"
                  onChange={(secondaryCtaAction) =>
                    updateSection((sec) =>
                      sec.layout.type === 'hero-split'
                        ? {
                            ...sec,
                            layout: {
                              type: 'hero-split',
                              slots: { ...sec.layout.slots, secondaryCtaAction },
                            },
                          }
                        : sec
                    )
                  }
                />
              </>
            )}
            <button
              type="button"
              className="st-btn"
              onClick={() =>
                onPickImage((assetId) =>
                  updateSection((sec) =>
                    sec.layout.type === 'hero-split'
                      ? { ...sec, layout: { type: 'hero-split', slots: { ...sec.layout.slots, portraitAssetId: assetId } } }
                      : sec
                  )
                )
              }
            >
              <ImagePlus size={14} />{' '}
              {activeSection.layout.slots.portraitAssetId ? 'Replace Portrait' : 'Add Portrait Photo'}
            </button>
          </>
        )}

        {activeSection.layout.type === 'hero-centered' && (
          <>
            <label className="st-field">
              <span className="st-field-label">Eyebrow</span>
              <input
                className="st-input"
                value={activeSection.layout.slots.eyebrow}
                onChange={(e) =>
                  updateSection((sec) =>
                    sec.layout.type === 'hero-centered'
                      ? { ...sec, layout: { type: 'hero-centered', slots: { ...sec.layout.slots, eyebrow: e.target.value } } }
                      : sec
                  )
                }
              />
            </label>
            <label className="st-field">
              <span className="st-field-label">Heading</span>
              <input
                className="st-input"
                value={activeSection.layout.slots.heading}
                onChange={(e) =>
                  updateSection((sec) =>
                    sec.layout.type === 'hero-centered'
                      ? { ...sec, layout: { type: 'hero-centered', slots: { ...sec.layout.slots, heading: e.target.value } } }
                      : sec
                  )
                }
              />
            </label>
            <MarkdownField
              label="Body"
              value={activeSection.layout.slots.body}
              onChange={(body) =>
                updateSection((sec) =>
                  sec.layout.type === 'hero-centered'
                    ? { ...sec, layout: { type: 'hero-centered', slots: { ...sec.layout.slots, body } } }
                    : sec
                )
              }
            />
            <label className="st-field">
              <span className="st-field-label">Button Label</span>
              <input
                className="st-input"
                value={activeSection.layout.slots.ctaLabel}
                onChange={(e) =>
                  updateSection((sec) =>
                    sec.layout.type === 'hero-centered'
                      ? { ...sec, layout: { type: 'hero-centered', slots: { ...sec.layout.slots, ctaLabel: e.target.value } } }
                      : sec
                  )
                }
              />
            </label>
            <ButtonActionEditor
              action={activeSection.layout.slots.ctaAction}
              sections={project.sections}
              currentSectionId={activeSection.id}
              labelPrefix="Button"
              onChange={(ctaAction) =>
                updateSection((sec) =>
                  sec.layout.type === 'hero-centered'
                    ? { ...sec, layout: { type: 'hero-centered', slots: { ...sec.layout.slots, ctaAction } } }
                    : sec
                )
              }
            />
            <button
              type="button"
              className="st-btn"
              onClick={() =>
                onPickImage((assetId) =>
                  updateSection((sec) =>
                    sec.layout.type === 'hero-centered'
                      ? { ...sec, layout: { type: 'hero-centered', slots: { ...sec.layout.slots, imageAssetId: assetId } } }
                      : sec
                  )
                )
              }
            >
              <ImagePlus size={14} />{' '}
              {activeSection.layout.slots.imageAssetId ? 'Replace Banner' : 'Add Banner Image'}
            </button>
          </>
        )}

        {activeSection.layout.type === 'letter-card' && (
          <>
            <label className="st-field">
              <span className="st-field-label">Date</span>
              <input
                className="st-input"
                value={activeSection.layout.slots.date}
                onChange={(e) =>
                  updateSection((sec) =>
                    sec.layout.type === 'letter-card'
                      ? { ...sec, layout: { type: 'letter-card', slots: { ...sec.layout.slots, date: e.target.value } } }
                      : sec
                  )
                }
              />
            </label>
            <label className="st-field">
              <span className="st-field-label">Salutation</span>
              <input
                className="st-input"
                value={activeSection.layout.slots.salutation}
                onChange={(e) =>
                  updateSection((sec) =>
                    sec.layout.type === 'letter-card'
                      ? { ...sec, layout: { type: 'letter-card', slots: { ...sec.layout.slots, salutation: e.target.value } } }
                      : sec
                  )
                }
              />
            </label>
            <MarkdownField
              label="Letter Body"
              rows={5}
              value={activeSection.layout.slots.body}
              onChange={(body) =>
                updateSection((sec) =>
                  sec.layout.type === 'letter-card'
                    ? { ...sec, layout: { type: 'letter-card', slots: { ...sec.layout.slots, body } } }
                    : sec
                )
              }
            />
            <label className="st-field">
              <span className="st-field-label">Signature</span>
              <input
                className="st-input"
                value={activeSection.layout.slots.signature}
                onChange={(e) =>
                  updateSection((sec) =>
                    sec.layout.type === 'letter-card'
                      ? { ...sec, layout: { type: 'letter-card', slots: { ...sec.layout.slots, signature: e.target.value } } }
                      : sec
                  )
                }
              />
            </label>
          </>
        )}

        {activeSection.layout.type === 'quote-spotlight' && (
          <>
            <label className="st-field">
              <span className="st-field-label">Quote</span>
              <textarea
                className="st-textarea"
                value={activeSection.layout.slots.quote}
                onChange={(e) =>
                  updateSection((sec) =>
                    sec.layout.type === 'quote-spotlight'
                      ? { ...sec, layout: { type: 'quote-spotlight', slots: { ...sec.layout.slots, quote: e.target.value } } }
                      : sec
                  )
                }
              />
            </label>
            <label className="st-field">
              <span className="st-field-label">Attribution</span>
              <input
                className="st-input"
                value={activeSection.layout.slots.attribution}
                onChange={(e) =>
                  updateSection((sec) =>
                    sec.layout.type === 'quote-spotlight'
                      ? { ...sec, layout: { type: 'quote-spotlight', slots: { ...sec.layout.slots, attribution: e.target.value } } }
                      : sec
                  )
                }
              />
            </label>
          </>
        )}

        {activeSection.layout.type === 'timeline' && (
          <>
            <label className="st-field">
              <span className="st-field-label">Heading</span>
              <input
                className="st-input"
                value={activeSection.layout.slots.heading}
                onChange={(e) =>
                  updateSection((sec) =>
                    sec.layout.type === 'timeline'
                      ? { ...sec, layout: { type: 'timeline', slots: { ...sec.layout.slots, heading: e.target.value } } }
                      : sec
                  )
                }
              />
            </label>
            {activeSection.layout.slots.items.map((item, idx) => (
              <div key={item.id} className="st-item-card">
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <span style={{ fontSize: 11, fontWeight: 700 }}>Entry {idx + 1}</span>
                  <button
                    type="button"
                    className="st-mini-btn"
                    style={{ color: '#f87171' }}
                    onClick={() =>
                      updateSection((sec) =>
                        sec.layout.type === 'timeline'
                          ? {
                              ...sec,
                              layout: {
                                type: 'timeline',
                                slots: {
                                  ...sec.layout.slots,
                                  items: sec.layout.slots.items.filter((i) => i.id !== item.id),
                                },
                              },
                            }
                          : sec
                      )
                    }
                  >
                    <Trash2 size={12} />
                  </button>
                </div>
                <input
                  className="st-input"
                  placeholder="Period"
                  value={item.period}
                  onChange={(e) =>
                    updateSection((sec) =>
                      sec.layout.type === 'timeline'
                        ? {
                            ...sec,
                            layout: {
                              type: 'timeline',
                              slots: {
                                ...sec.layout.slots,
                                items: sec.layout.slots.items.map((i) =>
                                  i.id === item.id ? { ...i, period: e.target.value } : i
                                ),
                              },
                            },
                          }
                        : sec
                    )
                  }
                />
                <input
                  className="st-input"
                  placeholder="Title"
                  value={item.title}
                  onChange={(e) =>
                    updateSection((sec) =>
                      sec.layout.type === 'timeline'
                        ? {
                            ...sec,
                            layout: {
                              type: 'timeline',
                              slots: {
                                ...sec.layout.slots,
                                items: sec.layout.slots.items.map((i) =>
                                  i.id === item.id ? { ...i, title: e.target.value } : i
                                ),
                              },
                            },
                          }
                        : sec
                    )
                  }
                />
                <input
                  className="st-input"
                  placeholder="Subtitle"
                  value={item.subtitle}
                  onChange={(e) =>
                    updateSection((sec) =>
                      sec.layout.type === 'timeline'
                        ? {
                            ...sec,
                            layout: {
                              type: 'timeline',
                              slots: {
                                ...sec.layout.slots,
                                items: sec.layout.slots.items.map((i) =>
                                  i.id === item.id ? { ...i, subtitle: e.target.value } : i
                                ),
                              },
                            },
                          }
                        : sec
                    )
                  }
                />
                <textarea
                  className="st-textarea"
                  rows={2}
                  placeholder="Summary"
                  value={item.summary}
                  onChange={(e) =>
                    updateSection((sec) =>
                      sec.layout.type === 'timeline'
                        ? {
                            ...sec,
                            layout: {
                              type: 'timeline',
                              slots: {
                                ...sec.layout.slots,
                                items: sec.layout.slots.items.map((i) =>
                                  i.id === item.id ? { ...i, summary: e.target.value } : i
                                ),
                              },
                            },
                          }
                        : sec
                    )
                  }
                />
                <textarea
                  className="st-textarea"
                  rows={2}
                  placeholder="Expandable detail popup (Markdown supported)"
                  value={item.detail ?? ''}
                  onChange={(e) =>
                    updateSection((sec) =>
                      sec.layout.type === 'timeline'
                        ? {
                            ...sec,
                            layout: {
                              type: 'timeline',
                              slots: {
                                ...sec.layout.slots,
                                items: sec.layout.slots.items.map((i) =>
                                  i.id === item.id ? { ...i, detail: e.target.value } : i
                                ),
                              },
                            },
                          }
                        : sec
                    )
                  }
                />
              </div>
            ))}
            <button
              type="button"
              className="st-btn"
              onClick={() =>
                updateSection((sec) =>
                  sec.layout.type === 'timeline'
                    ? {
                        ...sec,
                        layout: {
                          type: 'timeline',
                          slots: {
                            ...sec.layout.slots,
                            items: [
                              ...sec.layout.slots.items,
                              {
                                id: createId('tl'),
                                period: '2026',
                                title: 'New Role',
                                subtitle: 'Team',
                                summary: 'Summary line.',
                              },
                            ],
                          },
                        },
                      }
                    : sec
                )
              }
            >
              + Add Entry
            </button>
          </>
        )}

        {activeSection.layout.type === 'grid-cards' && (
          <>
            <label className="st-field">
              <span className="st-field-label">Heading</span>
              <input
                className="st-input"
                value={activeSection.layout.slots.heading}
                onChange={(e) =>
                  updateSection((sec) =>
                    sec.layout.type === 'grid-cards'
                      ? { ...sec, layout: { type: 'grid-cards', slots: { ...sec.layout.slots, heading: e.target.value } } }
                      : sec
                  )
                }
              />
            </label>
            {activeSection.layout.slots.items.map((item, idx) => (
              <div key={item.id} className="st-item-card">
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <span style={{ fontSize: 11, fontWeight: 700 }}>Card {idx + 1}</span>
                  <button
                    type="button"
                    className="st-mini-btn"
                    style={{ color: '#f87171' }}
                    onClick={() =>
                      updateSection((sec) =>
                        sec.layout.type === 'grid-cards'
                          ? {
                              ...sec,
                              layout: {
                                type: 'grid-cards',
                                slots: {
                                  ...sec.layout.slots,
                                  items: sec.layout.slots.items.filter((i) => i.id !== item.id),
                                },
                              },
                            }
                          : sec
                      )
                    }
                  >
                    <Trash2 size={12} />
                  </button>
                </div>
                <input
                  className="st-input"
                  placeholder="Title"
                  value={item.title}
                  onChange={(e) =>
                    updateSection((sec) =>
                      sec.layout.type === 'grid-cards'
                        ? {
                            ...sec,
                            layout: {
                              type: 'grid-cards',
                              slots: {
                                ...sec.layout.slots,
                                items: sec.layout.slots.items.map((i) =>
                                  i.id === item.id ? { ...i, title: e.target.value } : i
                                ),
                              },
                            },
                          }
                        : sec
                    )
                  }
                />
                <input
                  className="st-input"
                  placeholder="Subtitle"
                  value={item.subtitle}
                  onChange={(e) =>
                    updateSection((sec) =>
                      sec.layout.type === 'grid-cards'
                        ? {
                            ...sec,
                            layout: {
                              type: 'grid-cards',
                              slots: {
                                ...sec.layout.slots,
                                items: sec.layout.slots.items.map((i) =>
                                  i.id === item.id ? { ...i, subtitle: e.target.value } : i
                                ),
                              },
                            },
                          }
                        : sec
                    )
                  }
                />
                <textarea
                  className="st-textarea"
                  rows={2}
                  placeholder="Description"
                  value={item.description}
                  onChange={(e) =>
                    updateSection((sec) =>
                      sec.layout.type === 'grid-cards'
                        ? {
                            ...sec,
                            layout: {
                              type: 'grid-cards',
                              slots: {
                                ...sec.layout.slots,
                                items: sec.layout.slots.items.map((i) =>
                                  i.id === item.id ? { ...i, description: e.target.value } : i
                                ),
                              },
                            },
                          }
                        : sec
                    )
                  }
                />
                <textarea
                  className="st-textarea"
                  rows={2}
                  placeholder="Expandable detail popup (Markdown supported)"
                  value={item.detail ?? ''}
                  onChange={(e) =>
                    updateSection((sec) =>
                      sec.layout.type === 'grid-cards'
                        ? {
                            ...sec,
                            layout: {
                              type: 'grid-cards',
                              slots: {
                                ...sec.layout.slots,
                                items: sec.layout.slots.items.map((i) =>
                                  i.id === item.id ? { ...i, detail: e.target.value } : i
                                ),
                              },
                            },
                          }
                        : sec
                    )
                  }
                />
                <div className="st-row">
                  <input
                    className="st-input"
                    placeholder="Link label"
                    value={item.linkLabel ?? ''}
                    onChange={(e) =>
                      updateSection((sec) =>
                        sec.layout.type === 'grid-cards'
                          ? {
                              ...sec,
                              layout: {
                                type: 'grid-cards',
                                slots: {
                                  ...sec.layout.slots,
                                  items: sec.layout.slots.items.map((i) =>
                                    i.id === item.id ? { ...i, linkLabel: e.target.value } : i
                                  ),
                                },
                              },
                            }
                          : sec
                      )
                    }
                  />
                  <input
                    className="st-input"
                    placeholder="https://..."
                    value={item.linkUrl ?? ''}
                    onChange={(e) =>
                      updateSection((sec) =>
                        sec.layout.type === 'grid-cards'
                          ? {
                              ...sec,
                              layout: {
                                type: 'grid-cards',
                                slots: {
                                  ...sec.layout.slots,
                                  items: sec.layout.slots.items.map((i) =>
                                    i.id === item.id ? { ...i, linkUrl: e.target.value } : i
                                  ),
                                },
                              },
                            }
                          : sec
                      )
                    }
                  />
                </div>
                <button
                  type="button"
                  className="st-btn"
                  onClick={() =>
                    onPickImage((assetId) =>
                      updateSection((sec) =>
                        sec.layout.type === 'grid-cards'
                          ? {
                              ...sec,
                              layout: {
                                type: 'grid-cards',
                                slots: {
                                  ...sec.layout.slots,
                                  items: sec.layout.slots.items.map((i) =>
                                    i.id === item.id ? { ...i, imageAssetId: assetId } : i
                                  ),
                                },
                              },
                            }
                          : sec
                      )
                    )
                  }
                >
                  <ImagePlus size={13} /> {item.imageAssetId ? 'Replace Image' : 'Add Image'}
                </button>
              </div>
            ))}
            <button
              type="button"
              className="st-btn"
              onClick={() =>
                updateSection((sec) =>
                  sec.layout.type === 'grid-cards'
                    ? {
                        ...sec,
                        layout: {
                          type: 'grid-cards',
                          slots: {
                            ...sec.layout.slots,
                            items: [
                              ...sec.layout.slots.items,
                              {
                                id: createId('card'),
                                title: 'New Card',
                                subtitle: 'Category',
                                description: 'Short description.',
                                tags: [],
                              },
                            ],
                          },
                        },
                      }
                    : sec
                )
              }
            >
              + Add Card
            </button>
          </>
        )}

        {activeSection.layout.type === 'gallery' && (
          <>
            <label className="st-field">
              <span className="st-field-label">Heading</span>
              <input
                className="st-input"
                value={activeSection.layout.slots.heading}
                onChange={(e) =>
                  updateSection((sec) =>
                    sec.layout.type === 'gallery'
                      ? { ...sec, layout: { type: 'gallery', slots: { ...sec.layout.slots, heading: e.target.value } } }
                      : sec
                  )
                }
              />
            </label>
            {activeSection.layout.slots.items.map((item, idx) => (
              <div key={item.id} className="st-item-card">
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <span style={{ fontSize: 11, fontWeight: 700 }}>Photo {idx + 1}</span>
                  <button
                    type="button"
                    className="st-mini-btn"
                    style={{ color: '#f87171' }}
                    onClick={() =>
                      updateSection((sec) =>
                        sec.layout.type === 'gallery'
                          ? {
                              ...sec,
                              layout: {
                                type: 'gallery',
                                slots: {
                                  ...sec.layout.slots,
                                  items: sec.layout.slots.items.filter((i) => i.id !== item.id),
                                },
                              },
                            }
                          : sec
                      )
                    }
                  >
                    <Trash2 size={12} />
                  </button>
                </div>
                <input
                  className="st-input"
                  placeholder="Caption"
                  value={item.caption}
                  onChange={(e) =>
                    updateSection((sec) =>
                      sec.layout.type === 'gallery'
                        ? {
                            ...sec,
                            layout: {
                              type: 'gallery',
                              slots: {
                                ...sec.layout.slots,
                                items: sec.layout.slots.items.map((i) =>
                                  i.id === item.id ? { ...i, caption: e.target.value } : i
                                ),
                              },
                            },
                          }
                        : sec
                    )
                  }
                />
                <button
                  type="button"
                  className="st-btn"
                  onClick={() =>
                    onPickImage((assetId) =>
                      updateSection((sec) =>
                        sec.layout.type === 'gallery'
                          ? {
                              ...sec,
                              layout: {
                                type: 'gallery',
                                slots: {
                                  ...sec.layout.slots,
                                  items: sec.layout.slots.items.map((i) =>
                                    i.id === item.id ? { ...i, imageAssetId: assetId } : i
                                  ),
                                },
                              },
                            }
                          : sec
                      )
                    )
                  }
                >
                  <ImagePlus size={13} /> {item.imageAssetId ? 'Replace Photo' : 'Upload Photo'}
                </button>
              </div>
            ))}
            <button
              type="button"
              className="st-btn"
              onClick={() =>
                updateSection((sec) =>
                  sec.layout.type === 'gallery'
                    ? {
                        ...sec,
                        layout: {
                          type: 'gallery',
                          slots: {
                            ...sec.layout.slots,
                            items: [
                              ...sec.layout.slots.items,
                              { id: createId('gal'), caption: 'New memory', alt: 'Photo' },
                            ],
                          },
                        },
                      }
                    : sec
                )
              }
            >
              + Add Photo
            </button>
          </>
        )}

        {activeSection.layout.type === 'blank' && (
          <p style={{ margin: 0, fontSize: 12, color: '#9ca3af', lineHeight: 1.5 }}>
            Blank hybrid canvas — add text, photos, notes, shapes, stickers, or buttons from the left panel and drag them anywhere.
          </p>
        )}
      </div>
    </aside>
  );
}
