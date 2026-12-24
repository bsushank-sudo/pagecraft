import {
  Download,
  FolderOpen,
  LayoutGrid,
  Play,
  Presentation,
  Redo2,
  ScrollText,
  Undo2,
} from 'lucide-react';
import { PlaybackMode } from '../../shared/schema';

interface TopBarProps {
  title: string;
  playbackMode: PlaybackMode;
  canUndo: boolean;
  canRedo: boolean;
  isDirty: boolean;
  onTitleChange: (title: string) => void;
  onModeChange: (mode: PlaybackMode) => void;
  onUndo: () => void;
  onRedo: () => void;
  onOpenTemplates: () => void;
  onOpenImport: () => void;
  onOpenPreview: () => void;
  onOpenExport: () => void;
}

export function TopBar({
  title,
  playbackMode,
  canUndo,
  canRedo,
  isDirty,
  onTitleChange,
  onModeChange,
  onUndo,
  onRedo,
  onOpenTemplates,
  onOpenImport,
  onOpenPreview,
  onOpenExport,
}: TopBarProps) {
  return (
    <header className="st-topbar">
      <div className="st-brand-group">
        <span className="st-logo">
          <span className="st-logo-dot" aria-hidden="true" />
          PageCraft
        </span>
        <input
          className="st-title-input"
          aria-label="Page title"
          value={title}
          onChange={(e) => onTitleChange(e.target.value)}
          placeholder="Untitled Page"
        />
        {isDirty && <span className="st-dirty-dot" title="Unexported changes" />}
      </div>

      <div className="st-mode-toggle" role="group" aria-label="Playback mode">
        <button
          type="button"
          className={`st-mode-btn${playbackMode === 'scroll' ? ' is-active' : ''}`}
          onClick={() => onModeChange('scroll')}
        >
          <ScrollText size={14} /> Scroll
        </button>
        <button
          type="button"
          className={`st-mode-btn${playbackMode === 'deck' ? ' is-active' : ''}`}
          onClick={() => onModeChange('deck')}
        >
          <Presentation size={14} /> Deck
        </button>
      </div>

      <div className="st-actions">
        <button
          type="button"
          className="st-btn st-btn-icon"
          title="Undo (Ctrl+Z)"
          aria-label="Undo"
          disabled={!canUndo}
          onClick={onUndo}
        >
          <Undo2 size={15} />
        </button>
        <button
          type="button"
          className="st-btn st-btn-icon"
          title="Redo (Ctrl+Shift+Z)"
          aria-label="Redo"
          disabled={!canRedo}
          onClick={onRedo}
        >
          <Redo2 size={15} />
        </button>
        <button type="button" className="st-btn" onClick={onOpenTemplates}>
          <LayoutGrid size={14} /> Templates
        </button>
        <button type="button" className="st-btn" onClick={onOpenImport}>
          <FolderOpen size={14} /> Open
        </button>
        <button type="button" className="st-btn" onClick={onOpenPreview}>
          <Play size={14} /> Play
        </button>
        <button type="button" className="st-btn st-btn-primary" onClick={onOpenExport}>
          <Download size={14} /> Export ZIP
        </button>
      </div>
    </header>
  );
}
