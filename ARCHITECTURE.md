# PageCraft — Architecture & Agent Handoff Guide

This document is written so any future developer or AI agent can immediately understand how PageCraft works, where every feature lives, what invariants must never break, and how to extend it cleanly.

---

## 1. Core Mental Model

PageCraft is a **zero-backend React + TypeScript + Vite web app** built around three strict principles:

1. **One `Project` JSON schema** (`src/shared/schema.ts`) drives everything: starter templates, editor state, undo/redo history, live preview, static HTML export, and `.zip` / `.json` round-trip re-import.
2. **One shared CSS design system** (`src/shared/styles/*.css`) styles **both** the React studio canvas and the exported static site. The exporter imports those exact CSS files with Vite `?raw` imports so there is only one copy of every theme, layout, and animation keyframe.
3. **Lean, hardcoded static export**: Exporting produces zero-dependency `index.html` + `styles.css` + `app.js` + real image files in `assets/` + `project.json` + `vercel.json` + `README.md` at the **flat root** of the ZIP. Exported pages run offline via `file://` (no `fetch()` calls, no edit button, no React runtime).

The **Play** preview button (`PreviewModal.tsx`) runs the *exact* exported HTML/CSS/JS inside a sandboxed `<iframe srcDoc>` so preview matches export.

---

## 2. Directory & Module Map

```text
src/
├── main.tsx                          # Loads shared CSS + studio.css, mounts <App />
├── App.tsx                           # Top-level state owner, file pickers, toasts, modals, beforeunload, dynamic Google Fonts
├── test-setup.ts                     # @testing-library/jest-dom/vitest setup
├── review-fixes.test.tsx             # Regression suite locking down security/parity/runtime fixes
│
├── shared/                           # Framework-agnostic core used by BOTH editor and exporter
│   ├── schema.ts                     # All TypeScript types, STAGE_WIDTH=1200, stageHeightPx(), createId(), strict validateProject()
│   ├── escape.ts                     # escapeHtml, sanitizeUrl, sanitizeHexColor, computeContrastInk, slugifyFilename
│   ├── markdown.ts                   # Safe Markdown subset -> HTML (**bold**, *italic*, - bullets, [label](url), line breaks)
│   ├── themes.ts                     # 6 THEME_PRESETS, 6 FONT_PAIRS, resolveThemeOverrideVars(), getGoogleFontsUrls()
│   ├── stickers.ts                   # 10 inline SVG STICKER_CATALOG entries, 7 SHAPE_TYPES, sanitized SVG renderers
│   ├── templates.ts                  # 5 STARTER_TEMPLATES, createDefaultSection(), createTemplateProject()
│   └── styles/                       # Shared CSS (imported directly in main.tsx AND concatenated via ?raw in exporter)
│       ├── themes.css                # [data-theme='...'] CSS custom property sets
│       ├── base.css                  # Stage scaling, freeform layers, buttons, deck nav, reveal cover, modal, <640px mobile flow
│       ├── layouts.css               # All 8 structured layout CSS rules + mobile overrides
│       └── animations.css            # Entrance keyframes, deck transitions, hover effects, ambient particles/grain/drift
│
├── assets/
│   └── assetStore.ts                 # In-memory AssetMap, MIME/HEIC validation, Canvas resize (max 1600px, keeps PNG/WebP/GIF/SVG), unique filenames, referenced-ID collector
│
├── exporter/
│   ├── renderHtml.ts                 # Pure static HTML generator (inline or external CSS/JS mode), allowlists enums/colors/URLs
│   ├── runtimeJs.ts                  # Zero-dep vanilla app.js string generator (reveal, IntersectionObserver, deck nav, parallax, typewriter, ambient, copy, modal)
│   └── exportZip.ts                  # JSZip flat-root bundler + buildPreviewSrcDoc() + estimateExportSize()
│
├── importer/
│   └── importProject.ts              # Restores exported .zip (with assets/* safety checks) or bare project.json (missingAssetIds fallback)
│
└── editor/
    ├── studio.css                    # Dark-chrome editor shell CSS (scoped under .pc-studio / .st-* — never exported)
    ├── editorStore.ts                # useReducer state machine, MAX_HISTORY=50 undo/redo, COMMIT_HISTORY, clampSelection, SWITCH_SECTION_LAYOUT
    ├── hooks/
    │   └── useKeyboardShortcuts.ts   # Ctrl+Z/Shift+Z/Y, Delete/Backspace, Arrow/Shift+Arrow nudge, Escape, modal disabled guard
    └── components/
        ├── TopBar.tsx                # Brand, inline title, Scroll|Deck toggle, Undo/Redo, Templates, Open, Play, Export ZIP
        ├── TemplatePicker.tsx        # Starter template gallery + theme swatches + Open ZIP/JSON CTA
        ├── LeftPanel.tsx             # Section list (move/dup/del/+add layout) + Add Overlay Element dock
        ├── CanvasStage.tsx           # Zoom-to-fit hybrid stage, drag + 6px snap guides, rotation-aware resize, rotate, drop-image upload, Replay Motion
        ├── StructuredView.tsx        # React view of the 8 structured layouts + clickable missing-image placeholders
        ├── FreeformItem.tsx          # React view of the 6 freeform element kinds + corner/rotate handles + inline double-click textarea
        ├── Inspector.tsx             # Context-sensitive right panel (Global Page | Section | Element)
        ├── MarkdownField.tsx         # Textarea with B / I / • / Link markdown wrapping buttons
        ├── PreviewModal.tsx          # Full-viewport sandboxed <iframe srcDoc> preview
        └── ExportModal.tsx           # Summary, size estimate, vercel.json / README.md toggles, Download .zip
```

---

## 3. Crucial Invariants & Gotchas (Read Before Editing!)

1. **Nested `.pc-el` vs `.pc-el-anim` wrapper:**
   - Outer `.pc-el` owns `left`, `top`, `width`, `height`, `z-index`, `opacity`, and `transform: rotate(...)` (plus scroll parallax `translateY`).
   - Inner `.pc-el-anim` owns `data-entrance` and `data-hover` animations.
   - **Why:** CSS `animation-fill-mode: both` overrides normal inline `style` declarations. Never put `data-entrance` on `.pc-el` itself or rotation, opacity, and parallax break.

2. **Theme overrides MUST target `.pc-page[data-theme="..."]`, not `:root`:**
   - `themes.css` defines CSS variables on `[data-theme='...']` (on `<div class="pc-page">`).
   - Declaring overrides on `:root` (`<html>`) loses in CSS inheritance to `[data-theme]` on the descendant.

3. **Security & strict input validation:**
   - Every user text string in `renderHtml.ts` goes through `escapeHtml()`.
   - Every Markdown block goes through `renderMarkdown()` (escapes raw HTML first, balanced-paren link parser, `sanitizeUrl()` allowlist: `https:`, `http:`, `mailto:`, `tel:`, `#anchor`).
   - Every CSS color/override goes through `sanitizeHexColor()` (or `'none'`/`'transparent'` for shapes).
   - Enums interpolated into HTML classes/attributes (`stageHeight`, `frameStyle`, `fit`, `tapeStyle`, `fontWeight`, `align`) are strictly validated in `validateProject()` **and** allowlisted in `renderHtml.ts`.
   - `importProjectFile()` validates `assetManifest` is a plain object whose string paths match `/^\.?\/?assets\/[^/\\]+$/`, restricts extensions to supported image MIME types, and caps per-asset size at 25 MB.
   - Never add `allow-same-origin` alongside `allow-scripts` on `PreviewModal`'s sandboxed `<iframe>`.

4. **Hybrid responsive coordinate system:**
   - Logical stage width is always `STAGE_WIDTH = 1200`. Height is `675` (`standard`, 16:9) or `900` (`tall`).
   - Freeform elements store logical px coordinates (`x, y, width, height`) and render as CSS percentages + `cqw` font units inside `.pc-stage` (`container-type: inline-size`).
   - Below `640px` (`@media (max-width: 639px)` in `base.css` and `layouts.css`), structured content stacks in normal readable px sizes, `data-mobile-role="content"` elements (`text`, `image`, `note`, `button`) flow cleanly beneath, and `data-mobile-role="decor"` (`shape`, `sticker`) hide.

5. **Deck overflow scrolling:**
   - `.pc-page[data-mode='deck'] .pc-section` uses `align-items: flex-start` with `.pc-stage { margin: auto }`. Do NOT switch back to `align-items: center` — that clips the top of tall slides unscrollably on shorter laptops.

6. **Undo/redo & continuous gestures:**
   - Pointer drag/resize/rotate and inline textarea edits pass `skipHistory: true` during live updates, then dispatch `{ type: 'COMMIT_HISTORY', snapshot: preSnapshot }` on `pointerup`/`pointercancel`/`blur`.
   - `UNDO` and `REDO` call `clampSelection()` so `state.selected` never points at a deleted section/element ID.

7. **No browser persistence:**
   - Do not add `localStorage` or `IndexedDB` auto-save unless the user explicitly asks — it was intentionally excluded in the spec.

8. **Vitest `?raw` CSS imports:**
   - `vitest.config.ts` sets `css: true` so `composeSharedCss()` loads real stylesheet text during tests instead of empty stubs.

---

## 4. Common Extension Recipes

### Add a new Theme Preset
1. Add the new ID to `ThemeId` and `VALID_THEME_IDS` in `src/shared/schema.ts`.
2. Add its `[data-theme='new-id'] { --pc-bg: ... }` variable block in `src/shared/styles/themes.css`.
3. Add its metadata entry to `THEME_PRESETS` in `src/shared/themes.ts`.
4. (Optional) Add a matching `FontPair` to `FONT_PAIRS` in `src/shared/themes.ts`.
5. Update the preset count/ID list test in `src/shared/themes.test.ts` and run `npm test`.

### Add a new Starter Template
1. Write a `createMyTemplate(): Project` builder in `src/shared/templates.ts` using `createId()` for every section, item, and element.
2. Register it in `STARTER_TEMPLATES` in `src/shared/templates.ts`.
3. Add/update validation assertions in `src/shared/templates.test.ts` and run `npm test`.

### Add a new Structured Layout
1. Add the layout ID and slot interface to `LayoutType`, `SectionLayout`, and `VALID_LAYOUT_TYPES` in `src/shared/schema.ts` (update `validateProject` if it has array fields).
2. Add default factory branch in `createDefaultSection()` (`src/shared/templates.ts`) and field mapping in `extractCommonFields` / `applyCommonFields` (`src/editor/editorStore.ts`).
3. Add CSS rules (desktop `cqw` + `@media (max-width: 639px)` px rules) in `src/shared/styles/layouts.css`.
4. Render the layout identically in:
   - `src/exporter/renderHtml.ts` (`renderStructuredLayout`)
   - `src/editor/components/StructuredView.tsx`
5. Add editor controls in `src/editor/components/Inspector.tsx` and the layout option in `LeftPanel.tsx`.
6. Add tests in `src/exporter/renderHtml.test.ts` and `src/shared/templates.test.ts`.

### Add a new Freeform Element Kind
1. Add the element interface to `FreeformElement` and `VALID_ELEMENT_KINDS` in `src/shared/schema.ts` (+ validation branch in `validateProject`).
2. Add export rendering in `renderElement()` (`src/exporter/renderHtml.ts`) and React rendering in `src/editor/components/FreeformItem.tsx`.
3. Add Inspector controls in `src/editor/components/Inspector.tsx`, a quick-add tile in `src/editor/components/LeftPanel.tsx`, and creation defaults in `handleAddElement()` (`src/App.tsx`).
4. Update `collectReferencedAssetIds()` (`src/assets/assetStore.ts`) if the element references images.

### Add a new Entrance Animation or Ambient Effect
- **Entrance:** Add ID to `EntranceAnimation` / `VALID_ENTRANCES` (`schema.ts`), add `@keyframes` + `.is-visible [data-entrance='...']` (`animations.css`), add `<option>` in `Inspector.tsx`, and handle JS logic in `runtimeJs.ts` if needed.
- **Ambient:** Add ID to `AmbientEffect` / `VALID_AMBIENT_EFFECTS` (`schema.ts`), add CSS/particle handling in `animations.css` + `renderHtml.ts` + `runtimeJs.ts`, and add `<option>` in `Inspector.tsx`.

---

## 5. Verification Checklist for Any Future Update

```bash
npm test && npm run typecheck && npm run build
```

All tests (including `src/review-fixes.test.tsx`), strict TypeScript checks, and the production `vite build` must pass before merging. When changing `renderHtml.ts` or `runtimeJs.ts`, also export a sample `.zip`, unzip it, and open `index.html` directly over `file://` in both Scroll and Deck modes (desktop + `< 640px` mobile viewport).
