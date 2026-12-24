import { Section } from '../../shared/schema';
import { renderMarkdown } from '../../shared/markdown';
import { AssetMap } from '../../assets/assetStore';

interface StructuredViewProps {
  section: Section;
  assets: AssetMap;
  onSelectSection: () => void;
  onReplaceMissingImage?: (assetId: string) => void;
}

function ImageOrMissing({
  assetId,
  alt,
  assets,
  fallbackLabel,
  onReplace,
}: {
  assetId?: string;
  alt: string;
  assets: AssetMap;
  fallbackLabel: string;
  onReplace?: () => void;
}) {
  const rec = assetId ? assets.get(assetId) : undefined;
  if (rec) {
    return <img src={rec.objectUrl} alt={alt} />;
  }
  if (assetId) {
    return (
      <button
        type="button"
        className="pc-missing-image"
        style={{ cursor: onReplace ? 'pointer' : 'default' }}
        onClick={(e) => {
          if (!onReplace) return;
          e.stopPropagation();
          onReplace();
        }}
      >
        <strong>Missing image</strong>
        <span>{onReplace ? 'Click to replace' : 'Replace in inspector'}</span>
      </button>
    );
  }
  return <div className="pc-media-placeholder">{fallbackLabel}</div>;
}

export function StructuredView({
  section,
  assets,
  onSelectSection,
  onReplaceMissingImage,
}: StructuredViewProps) {
  const { layout } = section;

  return (
    <div
      className="pc-stage-content"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget || !((e.target as HTMLElement).closest('.pc-el'))) {
          onSelectSection();
        }
      }}
    >
      {layout.type === 'hero-split' && (
        <div className="pc-layout-hero-split">
          <div data-entrance="rise">
            {layout.slots.eyebrow && <p className="pc-eyebrow">{layout.slots.eyebrow}</p>}
            <h1 className="pc-heading">{layout.slots.heading}</h1>
            <div
              className="pc-body pc-md"
              dangerouslySetInnerHTML={{ __html: renderMarkdown(layout.slots.body) }}
            />
            <div className="pc-cta-row">
              {layout.slots.ctaLabel && (
                <span className="pc-btn pc-btn-solid">{layout.slots.ctaLabel}</span>
              )}
              {layout.slots.secondaryCtaLabel && (
                <span className="pc-btn pc-btn-outline">{layout.slots.secondaryCtaLabel}</span>
              )}
            </div>
          </div>
          <div className="pc-hero-media" data-entrance="zoom">
            <ImageOrMissing
              assetId={layout.slots.portraitAssetId}
              alt={layout.slots.portraitAlt || layout.slots.heading}
              assets={assets}
              fallbackLabel="Portrait"
              onReplace={
                layout.slots.portraitAssetId && onReplaceMissingImage
                  ? () => onReplaceMissingImage(layout.slots.portraitAssetId!)
                  : undefined
              }
            />
          </div>
        </div>
      )}

      {layout.type === 'hero-centered' && (
        <div className="pc-layout-hero-centered" data-entrance="rise">
          {layout.slots.eyebrow && <p className="pc-eyebrow">{layout.slots.eyebrow}</p>}
          <h1 className="pc-heading">{layout.slots.heading}</h1>
          <div
            className="pc-body pc-md"
            dangerouslySetInnerHTML={{ __html: renderMarkdown(layout.slots.body) }}
          />
          {layout.slots.ctaLabel && (
            <div className="pc-cta-row">
              <span className="pc-btn pc-btn-solid">{layout.slots.ctaLabel}</span>
            </div>
          )}
          {layout.slots.imageAssetId && (
            <div className="pc-hero-banner">
              <ImageOrMissing
                assetId={layout.slots.imageAssetId}
                alt={layout.slots.imageAlt || layout.slots.heading}
                assets={assets}
                fallbackLabel="Banner"
                onReplace={
                  onReplaceMissingImage
                    ? () => onReplaceMissingImage(layout.slots.imageAssetId!)
                    : undefined
                }
              />
            </div>
          )}
        </div>
      )}

      {layout.type === 'letter-card' && (
        <div className="pc-layout-letter-card">
          <article className="pc-letter-sheet" data-entrance="rise">
            {layout.slots.date && <p className="pc-letter-date">{layout.slots.date}</p>}
            <h2 className="pc-letter-salutation">{layout.slots.salutation}</h2>
            <div
              className="pc-letter-body pc-md"
              dangerouslySetInnerHTML={{ __html: renderMarkdown(layout.slots.body) }}
            />
            <p className="pc-letter-signature">{layout.slots.signature}</p>
            {layout.slots.sealEmoji && (
              <div className="pc-letter-seal" aria-hidden="true">
                {layout.slots.sealEmoji}
              </div>
            )}
          </article>
        </div>
      )}

      {layout.type === 'timeline' && (
        <div className="pc-layout-timeline">
          {layout.slots.eyebrow && <p className="pc-eyebrow">{layout.slots.eyebrow}</p>}
          <h2 className="pc-heading-sm">{layout.slots.heading}</h2>
          <div className="pc-timeline-list">
            {layout.slots.items.map((item, idx) => (
              <div
                key={item.id}
                className="pc-timeline-item"
                data-entrance="rise"
                style={{ ['--pc-delay' as string]: `${idx * 90}ms` }}
              >
                <div className="pc-timeline-period">{item.period}</div>
                <div>
                  <h3 className="pc-timeline-title">{item.title}</h3>
                  <p className="pc-timeline-subtitle">{item.subtitle}</p>
                  <div
                    className="pc-timeline-summary pc-md"
                    dangerouslySetInnerHTML={{ __html: renderMarkdown(item.summary) }}
                  />
                </div>
                <div>
                  {item.detail && <span className="pc-link-pill">Read more</span>}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {layout.type === 'grid-cards' && (
        <div className="pc-layout-grid-cards">
          {layout.slots.eyebrow && <p className="pc-eyebrow">{layout.slots.eyebrow}</p>}
          <h2 className="pc-heading-sm">{layout.slots.heading}</h2>
          <div className="pc-cards-grid">
            {layout.slots.items.map((item, idx) => (
              <article
                key={item.id}
                className="pc-card-item"
                data-entrance="rise"
                style={{ ['--pc-delay' as string]: `${idx * 90}ms` }}
              >
                {item.imageAssetId && (
                  assets.has(item.imageAssetId) ? (
                    <img
                      className="pc-card-thumb"
                      src={assets.get(item.imageAssetId)!.objectUrl}
                      alt={item.title}
                    />
                  ) : (
                    <div className="pc-card-thumb">
                      <ImageOrMissing
                        assetId={item.imageAssetId}
                        alt={item.title}
                        assets={assets}
                        fallbackLabel="Image"
                        onReplace={
                          onReplaceMissingImage
                            ? () => onReplaceMissingImage(item.imageAssetId!)
                            : undefined
                        }
                      />
                    </div>
                  )
                )}
                <h3 className="pc-card-title">{item.title}</h3>
                <p className="pc-card-subtitle">{item.subtitle}</p>
                <div
                  className="pc-card-desc pc-md"
                  dangerouslySetInnerHTML={{ __html: renderMarkdown(item.description) }}
                />
                {item.tags.length > 0 && (
                  <div className="pc-tag-row">
                    {item.tags.map((t) => (
                      <span key={t} className="pc-tag">
                        {t}
                      </span>
                    ))}
                  </div>
                )}
                {(item.detail || item.linkUrl) && (
                  <div className="pc-card-actions">
                    {item.detail && <span className="pc-link-pill">Details</span>}
                    {item.linkUrl && (
                      <span className="pc-link-pill">{item.linkLabel || 'Open'}</span>
                    )}
                  </div>
                )}
              </article>
            ))}
          </div>
        </div>
      )}

      {layout.type === 'gallery' && (
        <div className="pc-layout-gallery">
          {layout.slots.eyebrow && <p className="pc-eyebrow">{layout.slots.eyebrow}</p>}
          <h2 className="pc-heading-sm">{layout.slots.heading}</h2>
          <div className="pc-gallery-grid">
            {layout.slots.items.map((item, idx) => (
              <figure
                key={item.id}
                className="pc-gallery-card"
                data-entrance="spring"
                style={{ ['--pc-delay' as string]: `${idx * 90}ms` }}
              >
                <div className="pc-gallery-frame">
                  <ImageOrMissing
                    assetId={item.imageAssetId}
                    alt={item.alt || item.caption}
                    assets={assets}
                    fallbackLabel="Photo"
                    onReplace={
                      item.imageAssetId && onReplaceMissingImage
                        ? () => onReplaceMissingImage(item.imageAssetId!)
                        : undefined
                    }
                  />
                </div>
                <figcaption className="pc-gallery-caption">{item.caption}</figcaption>
              </figure>
            ))}
          </div>
        </div>
      )}

      {layout.type === 'quote-spotlight' && (
        <div className="pc-layout-quote-spotlight" data-entrance="blur">
          <div className="pc-quote-mark" aria-hidden="true">
            “
          </div>
          <blockquote className="pc-quote-text">{layout.slots.quote}</blockquote>
          <p className="pc-quote-attribution">— {layout.slots.attribution}</p>
          {layout.slots.subtext && <p className="pc-quote-subtext">{layout.slots.subtext}</p>}
        </div>
      )}

      {layout.type === 'blank' && (
        <div className="pc-layout-blank" style={{ display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
          {section.elements.length === 0 && (
            <p style={{ color: 'var(--pc-ink-muted)', fontSize: '1.6cqw', opacity: 0.7, pointerEvents: 'none' }}>
              {layout.slots.hint || 'Drop elements from the left panel or drag an image onto this stage.'}
            </p>
          )}
        </div>
      )}
    </div>
  );
}
