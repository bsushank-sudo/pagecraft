import { useEffect, useMemo } from 'react';
import { X } from 'lucide-react';
import { Project } from '../../shared/schema';
import { AssetMap } from '../../assets/assetStore';
import { buildPreviewSrcDoc } from '../../exporter/exportZip';

interface PreviewModalProps {
  project: Project;
  assets: AssetMap;
  onClose: () => void;
}

export function PreviewModal({ project, assets, onClose }: PreviewModalProps) {
  const srcDoc = useMemo(() => buildPreviewSrcDoc(project, assets), [project, assets]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  return (
    <div className="st-preview-shell" role="dialog" aria-modal="true" aria-label="Live preview">
      <div className="st-preview-bar">
        <span style={{ fontSize: 13, fontWeight: 600 }}>
          Live Export Preview — {project.meta.playbackMode === 'deck' ? 'Slide Deck' : 'Scroll Story'}
        </span>
        <button type="button" className="st-btn" onClick={onClose}>
          <X size={14} /> Close Preview
        </button>
      </div>
      <iframe
        className="st-preview-frame"
        title="Page preview"
        sandbox="allow-scripts allow-modals allow-popups allow-popups-to-escape-sandbox"
        allow="clipboard-write"
        srcDoc={srcDoc}
      />
    </div>
  );
}
