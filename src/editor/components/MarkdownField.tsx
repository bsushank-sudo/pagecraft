import { useRef } from 'react';

interface MarkdownFieldProps {
  label: string;
  value: string;
  onChange: (next: string) => void;
  placeholder?: string;
  rows?: number;
}

export function MarkdownField({
  label,
  value,
  onChange,
  placeholder,
  rows = 3,
}: MarkdownFieldProps) {
  const ref = useRef<HTMLTextAreaElement>(null);

  function wrapSelection(prefix: string, suffix: string, fallback: string) {
    const el = ref.current;
    if (!el) return;
    const start = el.selectionStart ?? value.length;
    const end = el.selectionEnd ?? value.length;
    const selected = value.slice(start, end) || fallback;
    const next = value.slice(0, start) + prefix + selected + suffix + value.slice(end);
    onChange(next);
  }

  function insertBullet() {
    const el = ref.current;
    if (!el) return;
    const start = el.selectionStart ?? value.length;
    const before = value.slice(0, start);
    const needsNewline = before.length > 0 && !before.endsWith('\n');
    const next = before + (needsNewline ? '\n' : '') + '- ' + value.slice(start);
    onChange(next);
  }

  return (
    <div className="st-field">
      <div className="st-field-label">
        <label htmlFor={`md-${label.replace(/\s+/g, '-')}`}>{label}</label>
        <div className="st-md-toolbar">
          <button
            type="button"
            className="st-md-btn"
            aria-label="Bold"
            title="Bold (**text**)"
            onClick={() => wrapSelection('**', '**', 'bold')}
          >
            <strong>B</strong>
          </button>
          <button
            type="button"
            className="st-md-btn"
            aria-label="Italic"
            title="Italic (*text*)"
            onClick={() => wrapSelection('*', '*', 'italic')}
          >
            <em>I</em>
          </button>
          <button
            type="button"
            className="st-md-btn"
            aria-label="Bullet"
            title="Bullet item"
            onClick={insertBullet}
          >
            •
          </button>
          <button
            type="button"
            className="st-md-btn"
            aria-label="Link"
            title="Link ([label](https://...))"
            onClick={() => wrapSelection('[', '](https://example.com)', 'link')}
          >
            Link
          </button>
        </div>
      </div>
      <textarea
        ref={ref}
        id={`md-${label.replace(/\s+/g, '-')}`}
        className="st-textarea"
        rows={rows}
        value={value}
        placeholder={placeholder}
        onChange={(e) => onChange(e.target.value)}
      />
    </div>
  );
}
