import { useState } from 'react';
import {
  ArrowDown,
  ArrowUp,
  Copy,
  Image as ImageIcon,
  MousePointerClick,
  Plus,
  Shapes,
  Sparkles,
  StickyNote,
  Trash2,
  Type,
} from 'lucide-react';
import { LayoutType, Section } from '../../shared/schema';

const LAYOUT_OPTIONS: Array<{ type: LayoutType; label: string }> = [
  { type: 'hero-split', label: 'Hero Split (Text + Portrait)' },
  { type: 'hero-centered', label: 'Centered Hero' },
  { type: 'letter-card', label: 'Letter Card' },
  { type: 'timeline', label: 'Timeline' },
  { type: 'grid-cards', label: 'Card Grid' },
  { type: 'gallery', label: 'Polaroid Gallery' },
  { type: 'quote-spotlight', label: 'Quote Spotlight' },
  { type: 'blank', label: 'Blank Hybrid Canvas' },
];

interface LeftPanelProps {
  sections: Section[];
  activeSectionId: string;
  onSelectSection: (sectionId: string) => void;
  onSelectPage: () => void;
  onAddSection: (layoutType: LayoutType) => void;
  onDeleteSection: (sectionId: string) => void;
  onDuplicateSection: (sectionId: string) => void;
  onMoveSection: (sectionId: string, direction: 'up' | 'down') => void;
  onAddElement: (kind: 'text' | 'image' | 'note' | 'shape' | 'sticker' | 'button') => void;
}

export function LeftPanel({
  sections,
  activeSectionId,
  onSelectSection,
  onSelectPage,
  onAddSection,
  onDeleteSection,
  onDuplicateSection,
  onMoveSection,
  onAddElement,
}: LeftPanelProps) {
  const [showAddMenu, setShowAddMenu] = useState(false);

  return (
    <aside className="st-left" aria-label="Sections and elements">
      <div>
        <div className="st-section-label">
          <span>Sections / Slides</span>
          <button
            type="button"
            className="st-mini-btn"
            style={{ fontSize: 10, color: '#f59e0b' }}
            onClick={onSelectPage}
          >
            Page Style
          </button>
        </div>

        <div className="st-slide-list">
          {sections.map((sec, idx) => (
            <div
              key={sec.id}
              className={`st-slide-card${sec.id === activeSectionId ? ' is-active' : ''}`}
              onClick={() => onSelectSection(sec.id)}
              role="button"
              tabIndex={0}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                  e.preventDefault();
                  onSelectSection(sec.id);
                }
              }}
            >
              <div className="st-slide-top">
                <span className="st-slide-name">
                  {String(idx + 1).padStart(2, '0')} · {sec.name}
                </span>
                <div className="st-slide-tools" onClick={(e) => e.stopPropagation()}>
                  <button
                    type="button"
                    className="st-mini-btn"
                    title="Move up"
                    aria-label={`Move ${sec.name} up`}
                    disabled={idx === 0}
                    onClick={() => onMoveSection(sec.id, 'up')}
                  >
                    <ArrowUp size={12} />
                  </button>
                  <button
                    type="button"
                    className="st-mini-btn"
                    title="Move down"
                    aria-label={`Move ${sec.name} down`}
                    disabled={idx === sections.length - 1}
                    onClick={() => onMoveSection(sec.id, 'down')}
                  >
                    <ArrowDown size={12} />
                  </button>
                  <button
                    type="button"
                    className="st-mini-btn"
                    title="Duplicate section"
                    aria-label={`Duplicate ${sec.name}`}
                    onClick={() => onDuplicateSection(sec.id)}
                  >
                    <Copy size={12} />
                  </button>
                  <button
                    type="button"
                    className="st-mini-btn"
                    title="Delete section"
                    aria-label={`Delete ${sec.name}`}
                    disabled={sections.length <= 1}
                    onClick={() => onDeleteSection(sec.id)}
                  >
                    <Trash2 size={12} />
                  </button>
                </div>
              </div>
              <span className="st-slide-meta">
                {sec.layout.type} · {sec.elements.length} overlay{sec.elements.length === 1 ? '' : 's'}
              </span>
            </div>
          ))}
        </div>

        <button
          type="button"
          className="st-btn"
          style={{ width: '100%', marginTop: 8 }}
          onClick={() => setShowAddMenu((v) => !v)}
        >
          <Plus size={14} /> Add Section
        </button>

        {showAddMenu && (
          <div className="st-layout-popover" role="menu">
            {LAYOUT_OPTIONS.map((opt) => (
              <button
                key={opt.type}
                type="button"
                className="st-layout-opt"
                onClick={() => {
                  onAddSection(opt.type);
                  setShowAddMenu(false);
                }}
              >
                {opt.label}
              </button>
            ))}
          </div>
        )}
      </div>

      <div style={{ marginTop: 'auto', paddingTop: 12, borderTop: '1px solid rgba(255,255,255,0.08)' }}>
        <div className="st-section-label">
          <span>Add Overlay Element</span>
        </div>
        <div className="st-add-grid">
          <button type="button" className="st-add-tile" onClick={() => onAddElement('text')}>
            <Type size={16} /> Text
          </button>
          <button type="button" className="st-add-tile" onClick={() => onAddElement('image')}>
            <ImageIcon size={16} /> Photo
          </button>
          <button type="button" className="st-add-tile" onClick={() => onAddElement('note')}>
            <StickyNote size={16} /> Note
          </button>
          <button type="button" className="st-add-tile" onClick={() => onAddElement('shape')}>
            <Shapes size={16} /> Shape
          </button>
          <button type="button" className="st-add-tile" onClick={() => onAddElement('sticker')}>
            <Sparkles size={16} /> Sticker
          </button>
          <button type="button" className="st-add-tile" onClick={() => onAddElement('button')}>
            <MousePointerClick size={16} /> Button
          </button>
        </div>
      </div>
    </aside>
  );
}
