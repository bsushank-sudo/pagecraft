import { FolderOpen, X } from 'lucide-react';
import { STARTER_TEMPLATES } from '../../shared/templates';
import { THEME_PRESETS, getThemePreset } from '../../shared/themes';

interface TemplatePickerProps {
  canClose: boolean;
  onSelectTemplate: (templateId: string) => void;
  onOpenImport: () => void;
  onClose: () => void;
}

export function TemplatePicker({
  canClose,
  onSelectTemplate,
  onOpenImport,
  onClose,
}: TemplatePickerProps) {
  return (
    <div className="st-modal-backdrop" role="dialog" aria-modal="true" aria-label="Choose a starter template">
      <div className="st-modal-panel">
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 12, flexWrap: 'wrap' }}>
          <div>
            <h1 style={{ margin: '0 0 6px', fontSize: 24, fontWeight: 800, letterSpacing: '-0.02em' }}>
              Start something expressive
            </h1>
            <p style={{ margin: 0, color: '#9ca3af', fontSize: 13 }}>
              Pick a template to customize in seconds — switch themes or toggle Scroll ↔ Deck anytime.
            </p>
          </div>
          <div style={{ display: 'flex', gap: 8 }}>
            <button type="button" className="st-btn" onClick={onOpenImport}>
              <FolderOpen size={14} /> Open HTML / ZIP / JSON
            </button>
            {canClose && (
              <button type="button" className="st-btn st-btn-icon" aria-label="Close templates" onClick={onClose}>
                <X size={16} />
              </button>
            )}
          </div>
        </div>

        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginTop: 16 }}>
          {THEME_PRESETS.map((theme) => (
            <span
              key={theme.id}
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: 6,
                padding: '4px 9px',
                borderRadius: 999,
                background: '#1b1f2b',
                border: '1px solid rgba(255,255,255,0.08)',
                fontSize: 11,
                color: '#d1d5db',
              }}
            >
              <span
                style={{
                  width: 10,
                  height: 10,
                  borderRadius: '50%',
                  background: `linear-gradient(135deg, ${theme.swatchBg}, ${theme.swatchAccent})`,
                }}
              />
              {theme.name}
            </span>
          ))}
        </div>

        <div className="st-template-grid">
          {STARTER_TEMPLATES.map((tpl) => {
            const preset = getThemePreset(tpl.themeId);
            return (
              <button
                key={tpl.id}
                type="button"
                className="st-template-card"
                onClick={() => onSelectTemplate(tpl.id)}
              >
                <div
                  className="st-template-preview"
                  style={{
                    background: preset.swatchBg,
                    color: preset.swatchInk,
                  }}
                >
                  <span style={{ fontWeight: 800, fontSize: 14 }}>{tpl.name}</span>
                  <span
                    style={{
                      fontSize: 10,
                      fontWeight: 700,
                      padding: '2px 7px',
                      borderRadius: 999,
                      background: preset.swatchAccent,
                      color: preset.swatchBg === '#0b1120' ? '#062133' : '#fff',
                      textTransform: 'uppercase',
                    }}
                  >
                    {tpl.playbackMode}
                  </span>
                </div>
                <p style={{ margin: 0, fontSize: 12, color: '#9ca3af', lineHeight: 1.4 }}>
                  {tpl.tagline}
                </p>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}
