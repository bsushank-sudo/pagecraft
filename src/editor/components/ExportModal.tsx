import { useMemo, useState } from 'react';
import { Download, X } from 'lucide-react';
import { Project } from '../../shared/schema';
import { AssetMap } from '../../assets/assetStore';
import { estimateExportSize } from '../../exporter/exportZip';

interface ExportModalProps {
  project: Project;
  assets: AssetMap;
  isExporting: boolean;
  onConfirmExport: (opts: { includeVercelJson: boolean; includeReadme: boolean }) => void;
  onDownloadStandaloneHtml: () => void;
  onClose: () => void;
}

function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

export function ExportModal({
  project,
  assets,
  isExporting,
  onConfirmExport,
  onDownloadStandaloneHtml,
  onClose,
}: ExportModalProps) {
  const [includeVercelJson, setIncludeVercelJson] = useState(true);
  const [includeReadme, setIncludeReadme] = useState(true);

  const estimate = useMemo(() => estimateExportSize(project, assets), [project, assets]);

  return (
    <div className="st-modal-backdrop" role="dialog" aria-modal="true" aria-label="Export ZIP">
      <div className="st-modal-panel is-narrow">
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 14 }}>
          <h2 style={{ margin: 0, fontSize: 18, fontWeight: 700 }}>Export Standalone Website</h2>
          <button type="button" className="st-btn st-btn-icon" aria-label="Close export dialog" onClick={onClose}>
            <X size={15} />
          </button>
        </div>

        <p style={{ margin: '0 0 10px', color: '#9ca3af', fontSize: 13, lineHeight: 1.5 }}>
          Downloads a flat-root ZIP with hardcoded <code style={{ color: '#fbbf24' }}>index.html</code>,{' '}
          <code style={{ color: '#fbbf24' }}>styles.css</code>, <code style={{ color: '#fbbf24' }}>app.js</code>,{' '}
          <code style={{ color: '#fbbf24' }}>assets/</code>, and <code style={{ color: '#fbbf24' }}>project.json</code> so you can upload to Vercel or reopen here anytime.
        </p>

        <p style={{ margin: '0 0 14px', padding: '8px 10px', borderRadius: 7, background: 'rgba(245,158,11,0.12)', border: '1px solid rgba(245,158,11,0.35)', color: '#fde68a', fontSize: 12, lineHeight: 1.45 }}>
          <strong>Viewing locally:</strong> right-click the ZIP and choose <strong>Extract All</strong> before opening <code>index.html</code> — or use <strong>Single .html</strong> below to share/open one file with everything embedded.
        </p>

        <div
          style={{
            background: '#1b1f2b',
            border: '1px solid rgba(255,255,255,0.08)',
            borderRadius: 9,
            padding: 12,
            display: 'grid',
            gridTemplateColumns: '1fr 1fr',
            gap: 8,
            marginBottom: 14,
            fontSize: 12,
          }}
        >
          <div>
            <div style={{ color: '#9ca3af' }}>Mode</div>
            <strong>{project.meta.playbackMode === 'deck' ? 'Slide Deck' : 'Scroll Story'}</strong>
          </div>
          <div>
            <div style={{ color: '#9ca3af' }}>Sections</div>
            <strong>{project.sections.length}</strong>
          </div>
          <div>
            <div style={{ color: '#9ca3af' }}>Images</div>
            <strong>{estimate.assetCount}</strong>
          </div>
          <div>
            <div style={{ color: '#9ca3af' }}>Est. ZIP Size</div>
            <strong>~{formatBytes(estimate.estimatedBytes)}</strong>
          </div>
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: 8, marginBottom: 18 }}>
          <label className="st-checkbox-row">
            <input
              type="checkbox"
              checked={includeVercelJson}
              onChange={(e) => setIncludeVercelJson(e.target.checked)}
            />
            Include <code>vercel.json</code> (clean URLs &amp; asset caching)
          </label>
          <label className="st-checkbox-row">
            <input
              type="checkbox"
              checked={includeReadme}
              onChange={(e) => setIncludeReadme(e.target.checked)}
            />
            Include <code>README.md</code> (local &amp; Vercel guide)
          </label>
        </div>

        <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 8, flexWrap: 'wrap' }}>
          <button type="button" className="st-btn" onClick={onClose}>
            Cancel
          </button>
          <button
            type="button"
            className="st-btn"
            disabled={isExporting}
            onClick={onDownloadStandaloneHtml}
          >
            Single .html
          </button>
          <button
            type="button"
            className="st-btn st-btn-primary"
            disabled={isExporting}
            onClick={() => onConfirmExport({ includeVercelJson, includeReadme })}
          >
            <Download size={14} /> {isExporting ? 'Packing ZIP…' : 'Download .zip'}
          </button>
        </div>
      </div>
    </div>
  );
}
