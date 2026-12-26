import baseCss from '../shared/styles/base.css?raw';
import themesCss from '../shared/styles/themes.css?raw';
import layoutsCss from '../shared/styles/layouts.css?raw';
import animationsCss from '../shared/styles/animations.css?raw';
import {
  AnimationSpec,
  ButtonAction,
  FreeformElement,
  Project,
  Section,
  STAGE_WIDTH,
} from '../shared/schema';
import { escapeHtml, sanitizeHexColor, sanitizeUrl } from '../shared/escape';
import { renderMarkdown } from '../shared/markdown';
import { getGoogleFontsUrls, resolveThemeOverrideVars } from '../shared/themes';
import { renderShapeSvg, renderStickerSvg } from '../shared/stickers';

export interface ExportRenderOptions {
  assetUrlMap: Record<string, string>;
  inlineStyles?: string;
  inlineScript?: string;
  embeddedProject?: Project;
}

interface ModalPayload {
  id: string;
  title: string;
  bodyHtml: string;
  imageUrl?: string;
}

const VALID_FRAME_STYLES = new Set(['none', 'polaroid', 'shadow', 'border']);
const VALID_FITS = new Set(['cover', 'contain']);
const VALID_TAPE_STYLES = new Set(['none', 'top', 'corners']);
const VALID_FONT_WEIGHTS = new Set([400, 500, 600, 700, 800]);
const VALID_ALIGNS = new Set(['left', 'center', 'right']);

export function composeSharedCss(): string {
  return [themesCss, baseCss, layoutsCss, animationsCss].join('\n\n');
}

function safeStageHeight(h: unknown): 'standard' | 'tall' {
  return h === 'tall' ? 'tall' : 'standard';
}

function animAttrs(anim: AnimationSpec): string {
  const dur = Math.max(0, Math.round(anim.durationMs || 0));
  const delay = Math.max(0, Math.round(anim.delayMs || 0));
  return [
    `data-entrance="${escapeHtml(anim.entrance)}"`,
    `data-dur="${dur}"`,
    `data-delay="${delay}"`,
    `data-hover="${escapeHtml(anim.hoverEffect)}"`,
    `style="--pc-dur:${dur}ms;--pc-delay:${delay}ms;"`,
  ].join(' ');
}

function renderActionButton(
  label: string,
  action: ButtonAction,
  styleClass: string,
  validSectionIds: Set<string>,
  modals: ModalPayload[],
  extraClass = ''
): string {
  const safeLabel = escapeHtml(label || 'Button');
  const classes = ['pc-btn', styleClass, extraClass].filter(Boolean).join(' ');

  if (action.type === 'link') {
    const safeHref = sanitizeUrl(action.value || '');
    if (safeHref) {
      const targetAttr = safeHref.startsWith('#')
        ? ''
        : ' target="_blank" rel="noopener noreferrer"';
      return `<a class="${classes}" href="${escapeHtml(safeHref)}"${targetAttr}>${safeLabel}</a>`;
    }
    return `<button type="button" class="${classes}" disabled>${safeLabel}</button>`;
  }

  if (action.type === 'copy') {
    return `<button type="button" class="${classes}" data-copy="${escapeHtml(action.value || '')}">${safeLabel}</button>`;
  }

  if (action.type === 'goto-section') {
    if (action.value && validSectionIds.has(action.value)) {
      return `<button type="button" class="${classes}" data-goto="${escapeHtml(action.value)}">${safeLabel}</button>`;
    }
    return `<button type="button" class="${classes}" disabled>${safeLabel}</button>`;
  }

  if (action.type === 'modal') {
    const modalId = `m-${modals.length + 1}`;
    modals.push({
      id: modalId,
      title: action.modalTitle || label || 'Details',
      bodyHtml: renderMarkdown(action.modalBody || ''),
    });
    return `<button type="button" class="${classes}" data-modal-id="${modalId}">${safeLabel}</button>`;
  }

  return `<button type="button" class="${classes}">${safeLabel}</button>`;
}

function lazyAttr(url: string): string {
  return url.startsWith('data:') ? '' : ' loading="lazy"';
}

function renderImageOrPlaceholder(
  assetId: string | undefined,
  alt: string,
  assetUrlMap: Record<string, string>,
  placeholderText = 'Add a photo'
): string {
  const url = assetId ? assetUrlMap[assetId] : undefined;
  if (url) {
    const idAttr = assetId ? ` data-asset-id="${escapeHtml(assetId)}"` : '';
    return `<img src="${escapeHtml(url)}" alt="${escapeHtml(alt)}"${idAttr}${lazyAttr(url)} />`;
  }
  return `<div class="pc-media-placeholder">${escapeHtml(placeholderText)}</div>`;
}

function renderStructuredLayout(
  section: Section,
  options: ExportRenderOptions,
  validSectionIds: Set<string>,
  modals: ModalPayload[]
): string {
  const { layout } = section;
  const { assetUrlMap } = options;

  switch (layout.type) {
    case 'hero-split': {
      const s = layout.slots;
      const primary = s.ctaLabel
        ? renderActionButton(s.ctaLabel, s.ctaAction, 'pc-btn-solid', validSectionIds, modals)
        : '';
      const secondary =
        s.secondaryCtaLabel && s.secondaryCtaAction
          ? renderActionButton(
              s.secondaryCtaLabel,
              s.secondaryCtaAction,
              'pc-btn-outline',
              validSectionIds,
              modals
            )
          : '';
      return `
        <div class="pc-layout-hero-split">
          <div ${animAttrs({ entrance: 'rise', durationMs: 650, delayMs: 0, hoverEffect: 'none' })}>
            ${s.eyebrow ? `<p class="pc-eyebrow">${escapeHtml(s.eyebrow)}</p>` : ''}
            <h1 class="pc-heading">${escapeHtml(s.heading)}</h1>
            <div class="pc-body pc-md">${renderMarkdown(s.body)}</div>
            ${primary || secondary ? `<div class="pc-cta-row">${primary}${secondary}</div>` : ''}
          </div>
          <div class="pc-hero-media" ${animAttrs({ entrance: 'zoom', durationMs: 750, delayMs: 120, hoverEffect: 'none' })}>
            ${renderImageOrPlaceholder(s.portraitAssetId, s.portraitAlt || s.heading, assetUrlMap, 'Portrait')}
          </div>
        </div>
      `;
    }

    case 'hero-centered': {
      const s = layout.slots;
      const cta = s.ctaLabel
        ? renderActionButton(s.ctaLabel, s.ctaAction, 'pc-btn-solid', validSectionIds, modals)
        : '';
      const banner = s.imageAssetId && assetUrlMap[s.imageAssetId]
        ? `<div class="pc-hero-banner">${renderImageOrPlaceholder(s.imageAssetId, s.imageAlt || s.heading, assetUrlMap)}</div>`
        : '';
      return `
        <div class="pc-layout-hero-centered" ${animAttrs({ entrance: 'rise', durationMs: 700, delayMs: 0, hoverEffect: 'none' })}>
          ${s.eyebrow ? `<p class="pc-eyebrow">${escapeHtml(s.eyebrow)}</p>` : ''}
          <h1 class="pc-heading">${escapeHtml(s.heading)}</h1>
          <div class="pc-body pc-md">${renderMarkdown(s.body)}</div>
          ${cta ? `<div class="pc-cta-row">${cta}</div>` : ''}
          ${banner}
        </div>
      `;
    }

    case 'letter-card': {
      const s = layout.slots;
      return `
        <div class="pc-layout-letter-card">
          <article class="pc-letter-sheet" ${animAttrs({ entrance: 'rise', durationMs: 750, delayMs: 0, hoverEffect: 'none' })}>
            ${s.date ? `<p class="pc-letter-date">${escapeHtml(s.date)}</p>` : ''}
            <h2 class="pc-letter-salutation">${escapeHtml(s.salutation)}</h2>
            <div class="pc-letter-body pc-md">${renderMarkdown(s.body)}</div>
            <p class="pc-letter-signature">${escapeHtml(s.signature)}</p>
            ${s.sealEmoji ? `<div class="pc-letter-seal" aria-hidden="true">${escapeHtml(s.sealEmoji)}</div>` : ''}
          </article>
        </div>
      `;
    }

    case 'timeline': {
      const s = layout.slots;
      const itemsHtml = s.items
        .map((item, idx) => {
          let detailBtn = '';
          if (item.detail && item.detail.trim()) {
            const modalId = `m-${modals.length + 1}`;
            modals.push({
              id: modalId,
              title: item.title,
              bodyHtml: renderMarkdown(item.detail),
            });
            detailBtn = `<button type="button" class="pc-link-pill" data-modal-id="${modalId}">Read more</button>`;
          }
          return `
            <div class="pc-timeline-item" ${animAttrs({ entrance: 'rise', durationMs: 600, delayMs: idx * 90, hoverEffect: 'none' })}>
              <div class="pc-timeline-period">${escapeHtml(item.period)}</div>
              <div>
                <h3 class="pc-timeline-title">${escapeHtml(item.title)}</h3>
                <p class="pc-timeline-subtitle">${escapeHtml(item.subtitle)}</p>
                <div class="pc-timeline-summary pc-md">${renderMarkdown(item.summary)}</div>
              </div>
              <div>${detailBtn}</div>
            </div>
          `;
        })
        .join('');
      return `
        <div class="pc-layout-timeline">
          ${s.eyebrow ? `<p class="pc-eyebrow">${escapeHtml(s.eyebrow)}</p>` : ''}
          <h2 class="pc-heading-sm">${escapeHtml(s.heading)}</h2>
          <div class="pc-timeline-list">${itemsHtml}</div>
        </div>
      `;
    }

    case 'grid-cards': {
      const s = layout.slots;
      const cardsHtml = s.items
        .map((item, idx) => {
          const thumb =
            item.imageAssetId && assetUrlMap[item.imageAssetId]
              ? `<img class="pc-card-thumb" src="${escapeHtml(assetUrlMap[item.imageAssetId])}" alt="${escapeHtml(item.title)}" data-asset-id="${escapeHtml(item.imageAssetId)}"${lazyAttr(assetUrlMap[item.imageAssetId])} />`
              : '';
          const tags = item.tags
            .filter(Boolean)
            .map((t) => `<span class="pc-tag">${escapeHtml(t)}</span>`)
            .join('');
          const safeLink = item.linkUrl ? sanitizeUrl(item.linkUrl) : null;
          const linkTarget =
            safeLink && safeLink.startsWith('#')
              ? ''
              : ' target="_blank" rel="noopener noreferrer"';
          const linkEl = safeLink
            ? `<a class="pc-link-pill" href="${escapeHtml(safeLink)}"${linkTarget}>${escapeHtml(item.linkLabel || 'Open')}</a>`
            : '';
          let detailEl = '';
          if (item.detail && item.detail.trim()) {
            const modalId = `m-${modals.length + 1}`;
            modals.push({
              id: modalId,
              title: item.title,
              bodyHtml: renderMarkdown(item.detail),
              imageUrl: item.imageAssetId ? assetUrlMap[item.imageAssetId] : undefined,
            });
            detailEl = `<button type="button" class="pc-link-pill" data-modal-id="${modalId}">Details</button>`;
          }
          return `
            <article class="pc-card-item" ${animAttrs({ entrance: 'rise', durationMs: 600, delayMs: idx * 90, hoverEffect: 'none' })}>
              ${thumb}
              <h3 class="pc-card-title">${escapeHtml(item.title)}</h3>
              <p class="pc-card-subtitle">${escapeHtml(item.subtitle)}</p>
              <div class="pc-card-desc pc-md">${renderMarkdown(item.description)}</div>
              ${tags ? `<div class="pc-tag-row">${tags}</div>` : ''}
              ${linkEl || detailEl ? `<div class="pc-card-actions">${detailEl}${linkEl}</div>` : ''}
            </article>
          `;
        })
        .join('');
      return `
        <div class="pc-layout-grid-cards">
          ${s.eyebrow ? `<p class="pc-eyebrow">${escapeHtml(s.eyebrow)}</p>` : ''}
          <h2 class="pc-heading-sm">${escapeHtml(s.heading)}</h2>
          <div class="pc-cards-grid">${cardsHtml}</div>
        </div>
      `;
    }

    case 'gallery': {
      const s = layout.slots;
      const itemsHtml = s.items
        .map(
          (item, idx) => `
          <figure class="pc-gallery-card" ${animAttrs({ entrance: 'spring', durationMs: 650, delayMs: idx * 90, hoverEffect: 'none' })}>
            <div class="pc-gallery-frame">
              ${renderImageOrPlaceholder(item.imageAssetId, item.alt || item.caption, assetUrlMap, 'Photo')}
            </div>
            ${item.caption ? `<figcaption class="pc-gallery-caption">${escapeHtml(item.caption)}</figcaption>` : ''}
          </figure>
        `
        )
        .join('');
      return `
        <div class="pc-layout-gallery">
          ${s.eyebrow ? `<p class="pc-eyebrow">${escapeHtml(s.eyebrow)}</p>` : ''}
          <h2 class="pc-heading-sm">${escapeHtml(s.heading)}</h2>
          <div class="pc-gallery-grid">${itemsHtml}</div>
        </div>
      `;
    }

    case 'quote-spotlight': {
      const s = layout.slots;
      return `
        <div class="pc-layout-quote-spotlight" ${animAttrs({ entrance: 'blur', durationMs: 750, delayMs: 0, hoverEffect: 'none' })}>
          <div class="pc-quote-mark" aria-hidden="true">“</div>
          <blockquote class="pc-quote-text">${escapeHtml(s.quote)}</blockquote>
          <p class="pc-quote-attribution">— ${escapeHtml(s.attribution)}</p>
          ${s.subtext ? `<p class="pc-quote-subtext">${escapeHtml(s.subtext)}</p>` : ''}
        </div>
      `;
    }

    case 'blank':
    default:
      return `<div class="pc-layout-blank"></div>`;
  }
}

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

function renderElement(
  el: FreeformElement,
  stageH: number,
  options: ExportRenderOptions,
  validSectionIds: Set<string>,
  modals: ModalPayload[]
): string {
  const left = (el.x / STAGE_WIDTH) * 100;
  const top = (el.y / stageH) * 100;
  const width = (el.width / STAGE_WIDTH) * 100;
  const height = (el.height / stageH) * 100;
  const mobileRole = el.kind === 'shape' || el.kind === 'sticker' ? 'decor' : 'content';
  const dur = Math.max(0, Math.round(el.animation.durationMs || 0));
  const delay = Math.max(0, Math.round(el.animation.delayMs || 0));

  // Outer .pc-el holds positioning, rotation, opacity, and parallax so entrance keyframes never clobber them.
  const baseStyle = [
    `left:${left.toFixed(3)}%`,
    `top:${top.toFixed(3)}%`,
    `width:${width.toFixed(3)}%`,
    `height:${height.toFixed(3)}%`,
    `z-index:${Math.round(el.zIndex)}`,
    `opacity:${Math.max(0, Math.min(1, el.opacity))}`,
    `transform:rotate(${Number(el.rotation) || 0}deg)`,
  ].join(';');

  const parallaxAttr = el.parallaxSpeed
    ? ` data-parallax-speed="${Number(el.parallaxSpeed)}" data-rotation="${Number(el.rotation) || 0}"`
    : '';

  let inner = '';
  switch (el.kind) {
    case 'text': {
      const fontCqw = ((el.fontSize || 24) / STAGE_WIDTH) * 100;
      const safeBg = sanitizeHexColor(el.bgPill);
      const pillStyle = safeBg
        ? `background:${safeBg};padding:${((el.padding ?? 10) / STAGE_WIDTH) * 100}cqw;border-radius:10px;`
        : '';
      const safeColor = sanitizeHexColor(el.color) || 'var(--pc-ink)';
      const safeWeight = VALID_FONT_WEIGHTS.has(Number(el.fontWeight)) ? Number(el.fontWeight) : 400;
      const safeAlign = VALID_ALIGNS.has(el.align) ? el.align : 'left';
      inner = `<div class="pc-el-inner pc-el-text" style="font-family:${fontVarForRole(el.fontRole)};font-size:${fontCqw.toFixed(2)}cqw;font-weight:${safeWeight};color:${safeColor};text-align:${safeAlign};${pillStyle}"><div class="pc-md">${renderMarkdown(el.text)}</div></div>`;
      break;
    }
    case 'image': {
      const url = options.assetUrlMap[el.assetId];
      const safeFrame = VALID_FRAME_STYLES.has(el.frameStyle) ? el.frameStyle : 'none';
      const safeFit = VALID_FITS.has(el.fit) ? el.fit : 'cover';
      const frameClass = safeFrame !== 'none' ? `pc-frame-${safeFrame}` : '';
      const content = url
        ? `<img src="${escapeHtml(url)}" alt="${escapeHtml(el.alt)}" data-asset-id="${escapeHtml(el.assetId)}" style="object-fit:${safeFit};border-radius:${Math.max(0, Number(el.borderRadius) || 0)}px;"${lazyAttr(url)} />`
        : `<div class="pc-media-placeholder">${escapeHtml(el.alt || 'Missing image')}</div>`;
      inner = `<div class="pc-el-inner pc-el-image ${frameClass}">${content}</div>`;
      break;
    }
    case 'note': {
      const safeTape = VALID_TAPE_STYLES.has(el.tapeStyle) ? el.tapeStyle : 'none';
      const tapeClass = safeTape !== 'none' ? `pc-tape-${safeTape}` : '';
      const fill = sanitizeHexColor(el.fill) || '#fef3c7';
      const ink = sanitizeHexColor(el.inkColor) || '#272017';
      const fontCqw = ((el.fontSize || 22) / STAGE_WIDTH) * 100;
      inner = `<div class="pc-el-inner pc-el-note"><div class="pc-note-card ${tapeClass}" style="background:${fill};color:${ink};font-size:${fontCqw.toFixed(2)}cqw;"><div class="pc-md">${renderMarkdown(el.text)}</div></div></div>`;
      break;
    }
    case 'shape': {
      inner = `<div class="pc-el-inner pc-el-shape">${renderShapeSvg(el.shapeType, el.fill, el.stroke, el.strokeWidth)}</div>`;
      break;
    }
    case 'sticker': {
      inner = `<div class="pc-el-inner pc-el-sticker">${renderStickerSvg(el.stickerId, el.color, el.emoji)}</div>`;
      break;
    }
    case 'button': {
      const styleClass =
        el.style === 'outline' ? 'pc-btn-outline' : el.style === 'soft' ? 'pc-btn-soft' : 'pc-btn-solid';
      inner = `<div class="pc-el-inner pc-el-button">${renderActionButton(el.label, el.action, styleClass, validSectionIds, modals)}</div>`;
      break;
    }
  }

  return `<div class="pc-el" data-el-id="${escapeHtml(el.id)}" data-el-kind="${el.kind}" data-mobile-role="${mobileRole}"${parallaxAttr} style="${baseStyle}"><div class="pc-el-anim" data-entrance="${escapeHtml(el.animation.entrance)}" data-dur="${dur}" data-delay="${delay}" data-hover="${escapeHtml(el.animation.hoverEffect)}" style="--pc-dur:${dur}ms;--pc-delay:${delay}ms;">${inner}</div></div>`;
}

function escapeInlineScript(code: string): string {
  return code.replace(/<\/script/gi, '<\\/script');
}

function serializeEmbeddedProject(project: Project): string {
  const { assetManifest: _manifest, ...rest } = project;
  void _manifest;
  return JSON.stringify(rest)
    .replace(/</g, '\\u003c')
    .replace(/\u2028/g, '\\u2028')
    .replace(/\u2029/g, '\\u2029');
}

export function renderProjectHtml(project: Project, options: ExportRenderOptions): string {
  const { meta, introReveal, sections } = project;
  const overrideVars = resolveThemeOverrideVars(meta.themeOverrides);
  const overrideCss = Object.keys(overrideVars).length
    ? `.pc-page[data-theme="${escapeHtml(meta.themeId)}"]{${Object.entries(overrideVars)
        .map(([k, v]) => `${k}:${v}`)
        .join(';')};}`
    : '';

  const fontsUrls = getGoogleFontsUrls(meta.themeId, meta.themeOverrides);
  const fontLinks = fontsUrls
    .map((url) => `<link rel="stylesheet" href="${escapeHtml(url)}" />`)
    .join('\n  ');

  const safeFaviconChar = encodeURIComponent(escapeHtml(meta.faviconEmoji || '✨'));
  const faviconSvg = `data:image/svg+xml,<svg xmlns=%22http://www.w3.org/2000/svg%22 viewBox=%220 0 100 100%22><text y=%22.9em%22 font-size=%2290%22>${safeFaviconChar}</text></svg>`;

  const validSectionIds = new Set(sections.map((s) => s.id));
  const modals: ModalPayload[] = [];

  const sectionsHtml = sections
    .map((section, idx) => {
      const stageHeight = safeStageHeight(section.stageHeight);
      const stageH = stageHeight === 'tall' ? 900 : 675;
      const safeBg = sanitizeHexColor(section.backgroundOverride);
      const bgStyle = safeBg ? ` style="background:${safeBg};"` : '';
      const activeCls = meta.playbackMode === 'deck' && idx === 0 ? ' is-active' : '';
      const structured = renderStructuredLayout(section, options, validSectionIds, modals);
      const freeform = [...section.elements]
        .sort((a, b) => a.zIndex - b.zIndex)
        .map((el) => renderElement(el, stageH, options, validSectionIds, modals))
        .join('');

      return `
        <section class="pc-section${activeCls}" data-section-id="${escapeHtml(section.id)}"${bgStyle}>
          <div class="pc-stage" data-stage-height="${stageHeight}">
            <div class="pc-stage-content">${structured}</div>
            ${freeform ? `<div class="pc-freeform-layer">${freeform}</div>` : ''}
          </div>
        </section>
      `;
    })
    .join('\n');

  const revealHtml = introReveal.enabled
    ? `
      <div class="pc-reveal-overlay" role="dialog" aria-modal="true" aria-label="${escapeHtml(introReveal.headline)}">
        <div class="pc-envelope-card">
          ${introReveal.style === 'envelope' ? '<div class="pc-envelope-flap" aria-hidden="true"></div>' : ''}
          <h1 class="pc-reveal-headline">${escapeHtml(introReveal.headline)}</h1>
          ${introReveal.subtext ? `<p class="pc-reveal-subtext">${escapeHtml(introReveal.subtext)}</p>` : ''}
          <button type="button" class="pc-btn pc-btn-solid pc-reveal-btn">${escapeHtml(introReveal.buttonLabel || 'Open')}</button>
        </div>
      </div>
    `
    : '';

  const deckNavHtml =
    meta.playbackMode === 'deck'
      ? `
      <nav class="pc-deck-nav" aria-label="Slide navigation">
        <button type="button" class="pc-deck-btn pc-deck-prev" aria-label="Previous slide">&larr;</button>
        <div class="pc-deck-dots">
          ${sections.map((s, i) => `<button type="button" class="pc-deck-dot${i === 0 ? ' is-active' : ''}" aria-label="Go to slide ${i + 1}: ${escapeHtml(s.name)}"></button>`).join('')}
        </div>
        <span class="pc-deck-counter">1 / ${sections.length}</span>
        <button type="button" class="pc-deck-btn pc-deck-next" aria-label="Next slide">&rarr;</button>
      </nav>
    `
      : '';

  const ambientClass =
    meta.ambientEffect === 'grain'
      ? ' pc-ambient-grain'
      : meta.ambientEffect === 'gradient-drift'
        ? ' pc-ambient-gradient-drift'
        : '';

  const modalPayloadsHtml = modals
    .map(
      (m) =>
        `<template id="modal-data-${m.id}" data-title="${escapeHtml(m.title)}"${m.imageUrl ? ` data-image="${escapeHtml(m.imageUrl)}"` : ''}>${m.bodyHtml}</template>`
    )
    .join('\n');

  const styleTag = options.inlineStyles
    ? `<style>${options.inlineStyles}\n${overrideCss}</style>`
    : `<link rel="stylesheet" href="./styles.css" />${overrideCss ? `\n  <style>${overrideCss}</style>` : ''}`;

  const scriptTag = options.inlineScript
    ? `<script>${escapeInlineScript(options.inlineScript)}</script>`
    : `<script src="./app.js" defer></script>`;

  const embeddedProjectTag = options.embeddedProject
    ? `\n  <script type="application/json" id="pc-project-data">${serializeEmbeddedProject(options.embeddedProject)}</script>`
    : '';

  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>${escapeHtml(meta.title || 'My Page')}</title>
  <meta name="description" content="${escapeHtml(meta.description || '')}" />
  <link rel="icon" href="${faviconSvg}" />
  ${fontLinks}
  ${styleTag}
</head>
<body>
  <div class="pc-page" data-theme="${escapeHtml(meta.themeId)}" data-mode="${escapeHtml(meta.playbackMode)}" data-transition="${escapeHtml(meta.deckTransition)}" data-ambient="${escapeHtml(meta.ambientEffect)}" data-parallax="${meta.enableParallax ? 'true' : 'false'}" data-progress="${meta.showProgressBar ? 'true' : 'false'}">
    ${meta.showProgressBar ? '<div class="pc-progress-bar" aria-hidden="true"></div>' : ''}
    ${meta.ambientEffect !== 'none' ? `<div class="pc-ambient-layer${ambientClass}" aria-hidden="true"></div>` : ''}
    ${revealHtml}
    <main class="pc-sections">
      ${sectionsHtml}
    </main>
    ${deckNavHtml}
    <div class="pc-modal-backdrop" hidden role="dialog" aria-modal="true">
      <div class="pc-modal-card">
        <button type="button" class="pc-modal-close" aria-label="Close modal">&times;</button>
        <img class="pc-modal-image" hidden alt="" />
        <h2 class="pc-modal-title"></h2>
        <div class="pc-modal-body pc-md"></div>
      </div>
    </div>
    ${modalPayloadsHtml}
  </div>
  ${scriptTag}${embeddedProjectTag}
</body>
</html>`;
}
