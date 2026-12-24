# PageCraft Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Build PageCraft, a zero-backend React + TypeScript hybrid webpage studio (Canva + PowerPoint) that exports lean, hardcoded, dual-mode (Scroll Story / Interactive Slide Deck) static websites as flat-root ZIP files ready for local `file://` opening, Vercel deployment, and round-trip re-editing.

**Architecture:** One JSON-serializable `Project` schema and four framework-agnostic CSS files (`base.css`, `themes.css`, `layouts.css`, `animations.css`, imported via Vite `?raw` for export) power both the React studio canvas and the static HTML/CSS/JS exporter. Uploaded images live in an in-memory `AssetMap`, resize client-side via `<canvas>`, and write out as real files inside `assets/` when `jszip` packs the flat-root ZIP alongside `index.html`, `styles.css`, `app.js`, `project.json`, `vercel.json`, and `README.md`. The full-viewport **Play** preview runs the exact exported HTML/CSS/JS inside `<iframe srcDoc>`.

**Tech Stack:** React 19, TypeScript 5, Vite 6, `jszip`, `lucide-react`, Vitest, React Testing Library, `jsdom`.

**Spec:** [2026-12-24-pagecraft-design.md](../specs/2026-12-24-pagecraft-design.md)

## Global Constraints

- Zero backend, zero accounts, zero `localStorage` / `IndexedDB` auto-save drafts; persistence is strictly via exported `.zip` (`project.json` + `assets/*`) and `beforeunload` unsaved-changes guard.
- Exported ZIP root is flat (`index.html`, `styles.css`, `app.js`, `assets/`, `project.json`, `vercel.json`, `README.md`) with zero outer wrapper directory.
- Exported `index.html` must render offline over `file://` with zero `fetch()` calls, zero edit buttons, zero studio branding, and zero JS framework runtime.
- Logical hybrid frame is `1200 × 675` (`stageHeight: "standard"`) or `1200 × 900` (`stageHeight: "tall"`), scaled via percentages & `cqw` on `>= 640px`, and cleanly stacked into readable mobile flow on `< 640px`.
- Safe Markdown subset only (`**bold**`, `*italic*`, `- bullet`, line breaks, `[label](url)`); headlines stay plain text; raw HTML is never emitted unescaped.
- Allowed URL protocols: `https:`, `http:`, `mailto:`, `tel:`, or `#section-id`. Allowed image MIME types: `image/png`, `image/jpeg`, `image/webp`, `image/gif`, `image/svg+xml` (SVGs rendered via `<img>`, never inlined).
- Exported pages respect `prefers-reduced-motion: reduce` and keyboard navigation (`Escape`, `Enter`, arrows, Space, PageUp/PageDown).
- All source lives inside `C:\Users\b5924\.gemini\antigravity\scratch\pagecraft`.
- Target dependency rule on Windows: run `npm install` in the sandbox (retrying up to twice if transient `EPERM` on `mkdir` occurs).

## Review Focus

1. **Malicious/special text & URLs** (`<script>`, quotes in attributes, `javascript:alert(1)` in button or Markdown links, invalid hex in `themeOverrides`) → escaped or stripped safely in Tasks 1, 2, and 6.
2. **Duplicate or non-ASCII uploaded image filenames** (e.g., two `photo.png` files, `résumé (1).JPG`) → slugified and deduplicated cleanly inside `assets/` without colliding or breaking `./assets/...` references → tested in Tasks 4 and 7.
3. **Unsupported or corrupted uploads** (`.heic` image, non-ZIP renamed `.zip`, malformed `project.json`) → returns a friendly error message without crashing or clobbering the current project → tested in Tasks 4 and 7.
4. **Deleting the last remaining section or targeting a removed section from a `goto-section` button** → editor prevents deleting the final section, and exporter safely turns dangling targets into inert/safe buttons without crashing → tested in Tasks 6 and 8.
5. **Re-importing a bare `project.json` without `assets/*` (and re-exporting)** → loads cleanly with missing-image placeholders and exports without emitting broken `undefined` asset references → tested in Task 7.

---

### Task 1: Project Scaffold, Schema & Security Utilities

**Files:**
- Create: `package.json`, `vite.config.ts`, `tsconfig.json`, `vitest.config.ts`, `index.html`
- Create: `src/shared/schema.ts`
- Create: `src/shared/escape.ts`
- Test: `src/shared/escape.test.ts`

**Interfaces:**
- Produces (`src/shared/schema.ts`):
  - Types: `PlaybackMode`, `DeckTransition`, `AmbientEffect`, `StageHeight`, `ThemeId`, `FontPairId`, `FontRole`, `EntranceAnimation`, `HoverEffect`, `AnimationSpec`, `ThemeOverrides`, `IntroReveal`, `ButtonAction`, `LayoutType`, `HeroSplitSlots`, `HeroCenteredSlots`, `LetterCardSlots`, `TimelineItem`, `TimelineSlots`, `CardGridItem`, `GridCardsSlots`, `GalleryItem`, `GallerySlots`, `QuoteSpotlightSlots`, `BlankSlots`, `SectionLayout`, `FreeformElementBase`, `TextElement`, `ImageElement`, `NoteElement`, `ShapeElement`, `StickerElement`, `ButtonElement`, `FreeformElement`, `Section`, `ProjectMeta`, `Project`, `ProjectValidationResult`.
  - Functions: `createId(prefix?: string): string`, `stageHeightPx(height: StageHeight): number` (`675` | `900`), `validateProject(value: unknown): ProjectValidationResult`.
- Produces (`src/shared/escape.ts`):
  - `escapeHtml(value: string): string`
  - `sanitizeUrl(url: string): string | null`
  - `sanitizeHexColor(value: string | undefined): string | null`
  - `computeContrastInk(hexBg: string): string` (`"#111111"` or `"#ffffff"`)
  - `slugifyFilename(name: string): string`

- [ ] **Step 1: Initialize `package.json`, Vite, TypeScript, Vitest configs, and `index.html`**
  Configure React 19, Vite 6, TypeScript 5 (`strict: true`), Vitest (`environment: 'jsdom'`, `globals: true`, setup importing `@testing-library/jest-dom`), and dependencies `react`, `react-dom`, `jszip`, `lucide-react` (devDeps: `vite`, `@vitejs/plugin-react`, `typescript`, `@types/react`, `@types/react-dom`, `vitest`, `jsdom`, `@testing-library/react`, `@testing-library/jest-dom`, `@testing-library/user-event`). Scripts: `dev`, `build`, `preview`, `test`, `typecheck`.

- [ ] **Step 2: Install dependencies**
  Run: `npm install` in `C:\Users\b5924\.gemini\antigravity\scratch\pagecraft`
  Expected: exits 0 with `node_modules` created and `package-lock.json` written.

- [ ] **Step 3: Write failing tests in `src/shared/escape.test.ts`**
  Cover:
  - `escapeHtml('<script>"x" & \'y\'</script>')` → `'&lt;script&gt;&quot;x&quot; &amp; &#39;y&#39;&lt;/script&gt;'`
  - `sanitizeUrl` accepts `https://example.com`, `http://a.b`, `mailto:hi@example.com`, `tel:+15551234`, `#sec-1`; rejects `javascript:alert(1)`, `data:text/html,...`, `vbscript:foo`, `ftp://x`, whitespace-obfuscated `  JavaScript:alert(1)`.
  - `sanitizeHexColor` accepts `#fff`, `#F59E0B`, `#0f172a`; rejects `red`, `url(x)`, `#12`, `123456;color:red`.
  - `computeContrastInk('#ffffff')` → `'#111111'`, `computeContrastInk('#0f172a')` → `'#ffffff'`.
  - `slugifyFilename('My Résumé (Final)!.JPG')` → `'my-resume-final.jpg'` (ASCII-safe lowercase with extension preserved).
  - `validateProject` rejects missing `version`/`meta`/`sections` or empty `sections`, and accepts a minimal valid v1.0 project.

- [ ] **Step 4: Run test to verify it fails**
  Run: `npx vitest run src/shared/escape.test.ts`
  Expected: FAIL with missing module `./escape` / `./schema`.

- [ ] **Step 5: Implement `src/shared/schema.ts` and `src/shared/escape.ts`**
  Define all schema types matching spec §6.2, `stageHeightPx`, `createId` (using `crypto.randomUUID` fallback), `validateProject`, and pure functions in `escape.ts` (Unicode NFD diacritic stripping in `slugifyFilename`, WCAG relative luminance in `computeContrastInk`).

- [ ] **Step 6: Run test and typecheck to verify pass**
  Run: `npx vitest run src/shared/escape.test.ts && npm run typecheck`
  Expected: PASS, 0 TypeScript errors.

- [ ] **Step 7: Commit**
  Run: `git init` (if not already a git repo), then `git add . && git commit -m "feat: scaffold project with schema and security utilities"`

---

### Task 2: Safe Lightweight Markdown Parser

**Files:**
- Create: `src/shared/markdown.ts`
- Test: `src/shared/markdown.test.ts`

**Interfaces:**
- Consumes: `escapeHtml`, `sanitizeUrl` from `src/shared/escape.ts`
- Produces: `renderMarkdown(input: string): string` (returns safe HTML string containing only `<p>`, `<br>`, `<ul>`, `<li>`, `<strong>`, `<em>`, `<a target="_blank" rel="noopener noreferrer">`).

- [ ] **Step 1: Write failing tests in `src/shared/markdown.test.ts`**
  Cover:
  - Plain paragraphs & single line breaks (`"Hello\nWorld"` → `"<p>Hello<br>World</p>"`, blank line splits `<p>`).
  - `**bold**` and `*italic*` inside sentences (and combined `**bold *and italic***`).
  - Bullet list blocks starting with `- ` become `<ul><li>...</li></ul>`.
  - `[Docs](https://example.com)` renders `<a href="https://example.com" target="_blank" rel="noopener noreferrer">Docs</a>`; `#section-2` omits `target="_blank"`.
  - `[Bad](javascript:alert(1))` renders plain escaped label `"Bad"` with no `<a>` tag.
  - Raw HTML `<img src=x onerror=alert(1)>` is strictly escaped as text, never rendered as an element.
  - Empty or whitespace-only string returns `""`.

- [ ] **Step 2: Run test to verify it fails**
  Run: `npx vitest run src/shared/markdown.test.ts`
  Expected: FAIL with missing module `./markdown`.

- [ ] **Step 3: Implement `renderMarkdown(input: string): string` in `src/shared/markdown.ts`**
  Escape HTML per line/segment before transforming inline tokens so no injected tag can ever survive; handle paragraph vs bullet-list line grouping cleanly; validate every link URL with `sanitizeUrl`.

- [ ] **Step 4: Run test to verify it passes**
  Run: `npx vitest run src/shared/markdown.test.ts`
  Expected: PASS.

- [ ] **Step 5: Commit**
  Run: `git add src/shared/markdown.ts src/shared/markdown.test.ts && git commit -m "feat: add safe lightweight markdown renderer"`

---

### Task 3: Shared CSS Design System, Theme Presets & Stickers

**Files:**
- Create: `src/shared/styles/base.css`
- Create: `src/shared/styles/themes.css`
- Create: `src/shared/styles/layouts.css`
- Create: `src/shared/styles/animations.css`
- Create: `src/shared/themes.ts`
- Create: `src/shared/stickers.ts`
- Test: `src/shared/themes.test.ts`

**Interfaces:**
- Consumes: `ThemeId`, `FontPairId`, `ThemeOverrides` from `src/shared/schema.ts`; `sanitizeHexColor`, `computeContrastInk` from `src/shared/escape.ts`.
- Produces (`src/shared/themes.ts`):
  - `THEME_PRESETS: ThemePreset[]` (all 6: `warm-editorial`, `midnight-keynote`, `soft-romantic`, `retro-scrapbook`, `swiss-minimal`, `neo-brutalist`, each with `id`, `name`, `swatchBg`, `swatchAccent`, `googleFontsUrl`).
  - `FONT_PAIRS: FontPair[]` (6 curated display/body/handwriting/mono stacks with Google Fonts URL + system fallbacks).
  - `getThemePreset(id: ThemeId): ThemePreset`
  - `getFontPair(id: FontPairId): FontPair`
  - `resolveThemeOverrideVars(overrides?: ThemeOverrides): Record<string, string>` (only valid hex colors emitted; auto-sets `--pc-accent-ink` and `--pc-ink` when bg/accent overridden).
  - `getGoogleFontsUrls(themeId: ThemeId, overrides?: ThemeOverrides): string[]`
- Produces (`src/shared/stickers.ts`):
  - `STICKER_CATALOG: StickerDef[]` (`sparkle`, `heart`, `stamp`, `arrow`, `tape`, `flower`, `crown`, `pin`, `ribbon`, `check` — crisp inline SVG markup strings parameterized with `currentColor`).
  - `SHAPE_TYPES: ShapeType[]` (`rect`, `circle`, `pill`, `star`, `heart`, `line`, `blob`).
  - `renderStickerSvg(stickerId: string, color: string): string`
  - `renderShapeSvg(shapeType: string, fill: string, stroke: string, strokeWidth: number): string`

- [ ] **Step 1: Write failing tests in `src/shared/themes.test.ts`**
  Cover:
  - `THEME_PRESETS` contains exactly 6 unique IDs matching spec §6.4.
  - `resolveThemeOverrideVars({ accentColor: '#ff0066', bgColor: '#111827' })` emits `--pc-accent`, `--pc-accent-ink`, `--pc-bg`, `--pc-ink` (with `#ffffff` ink for dark bg).
  - `resolveThemeOverrideVars({ accentColor: 'red;background:url(x)', bgColor: 'invalid' })` returns `{}` (drops unsafe values).
  - `renderStickerSvg('heart', '#ec4899')` returns `<svg` markup containing `fill` or `color` safely; custom emoji string falls back gracefully.
  - `renderShapeSvg('star', '#f59e0b', '#111', 2)` returns valid `<svg` markup.

- [ ] **Step 2: Run test to verify it fails**
  Run: `npx vitest run src/shared/themes.test.ts`
  Expected: FAIL with missing modules `./themes` / `./stickers`.

- [ ] **Step 3: Implement `themes.ts`, `stickers.ts`, and the 4 shared CSS files**
  - `themes.css`: all 6 `[data-theme="..."]` custom property sets (`--pc-bg`, `--pc-surface`, `--pc-surface-alt`, `--pc-ink`, `--pc-ink-muted`, `--pc-accent`, `--pc-accent-ink`, `--pc-border`, `--pc-radius`, `--pc-shadow`, `--pc-font-display`, `--pc-font-body`, `--pc-font-handwriting`, `--pc-font-mono`, `--pc-paper-pattern`).
  - `base.css`: resets, `.pc-page`, `.pc-section`, `.pc-stage` (`container-type: inline-size`, aspect ratio `1200/675` or `1200/900`), `.pc-freeform-layer`, `.pc-el`, `.pc-btn`, `.pc-modal-backdrop`, `.pc-reveal-overlay` (envelope flap & curtain), `.pc-deck-nav`, `.pc-progress-bar`, `@media (max-width: 639px)` readable mobile stack (freeform `image`/`note`/`text`/`button` flow neatly below structured content; decorative `shape`/`sticker` tucked/hidden), and `@media (prefers-reduced-motion: reduce)`.
  - `layouts.css`: clean responsive styles for `hero-split`, `hero-centered`, `letter-card`, `timeline`, `grid-cards`, `gallery`, `quote-spotlight`, `blank`.
  - `animations.css`: keyframes for `fade`, `rise`, `blur`, `typewriter`, `spring`, `zoom`; deck transitions (`slide`, `fade`, `zoom`); hover effects (`lift`, `tilt`, `glow`, `wiggle`); ambient overlays (`sparkles`, `petals`, `hearts`, `gradient-drift`, `grain`).

- [ ] **Step 4: Run test to verify it passes**
  Run: `npx vitest run src/shared/themes.test.ts`
  Expected: PASS.

- [ ] **Step 5: Commit**
  Run: `git add src/shared/styles src/shared/themes.ts src/shared/stickers.ts src/shared/themes.test.ts && git commit -m "feat: add shared CSS design system, theme presets, and vector stickers"`

---

### Task 4: In-Memory Asset Store & Client-Side Image Optimizer

**Files:**
- Create: `src/assets/assetStore.ts`
- Test: `src/assets/assetStore.test.ts`

**Interfaces:**
- Consumes: `Project` from `src/shared/schema.ts`; `slugifyFilename` from `src/shared/escape.ts`.
- Produces:
  - `AssetRecord`: `{ id: string; filename: string; mimeType: string; blob: Blob; objectUrl: string; isBuiltin?: boolean }`
  - `AssetMap`: `Map<string, AssetRecord>`
  - `ALLOWED_IMAGE_TYPES`: readonly array of `image/png`, `image/jpeg`, `image/webp`, `image/gif`, `image/svg+xml`
  - `computeScaledDimensions(width: number, height: number, maxDim?: number): { width: number; height: number; scaled: boolean }` (default `maxDim = 1600`)
  - `allocateUniqueFilename(desiredName: string, existingNames: Set<string>): string`
  - `collectReferencedAssetIds(project: Project): Set<string>` (walks all structured layout image slots, gallery items, grid cards, and freeform `image` elements)
  - `validateImageFile(file: { name: string; type: string; size: number }): { ok: true } | { ok: false; error: string }` (friendly error for HEIC / unsupported types / files > 25 MB)
  - `processImageUpload(file: File, existingAssets: AssetMap): Promise<AssetRecord>` (resizes raster > 1600px via Canvas to JPEG/WebP `0.85` preserving PNG alpha; passes animated GIF & SVG verbatim)
  - `revokeAssetUrls(assets: AssetMap): void`

- [ ] **Step 1: Write failing tests in `src/assets/assetStore.test.ts`**
  Cover:
  - `computeScaledDimensions(3200, 1600, 1600)` → `{ width: 1600, height: 800, scaled: true }`; `(800, 600, 1600)` → `{ width: 800, height: 600, scaled: false }`.
  - `allocateUniqueFilename` deduplicates `'photo.png'` → `'photo.png'`, `'photo-2.png'`, `'photo-3.png'` and slugifies `'My Résumé (1).JPG'` → `'my-resume-1.jpg'`.
  - `validateImageFile` rejects `.heic` (`type: 'image/heic'` or `name: 'IMG_01.HEIC'`) with a friendly message mentioning PNG/JPG/WebP/GIF, rejects `application/pdf`, accepts `image/png`, `image/jpeg`, `image/webp`, `image/gif`, `image/svg+xml`.
  - `collectReferencedAssetIds` finds portrait, card images, gallery images, and freeform images, ignoring unused assets.

- [ ] **Step 2: Run test to verify it fails**
  Run: `npx vitest run src/assets/assetStore.test.ts`
  Expected: FAIL with missing module `./assetStore`.

- [ ] **Step 3: Implement `src/assets/assetStore.ts`**
  Use `URL.createObjectURL(blob)` cleanly; skip Canvas re-encode for `image/gif` and `image/svg+xml`; detect PNG output type to keep alpha transparency.

- [ ] **Step 4: Run test to verify it passes**
  Run: `npx vitest run src/assets/assetStore.test.ts`
  Expected: PASS.

- [ ] **Step 5: Commit**
  Run: `git add src/assets/assetStore.ts src/assets/assetStore.test.ts && git commit -m "feat: add in-memory asset store and client-side image optimizer"`

---

### Task 5: Starter Templates (5 Real-Schema Projects)

**Files:**
- Create: `src/shared/templates.ts`
- Test: `src/shared/templates.test.ts`

**Interfaces:**
- Consumes: `Project`, `Section`, `LayoutType`, `validateProject` from `src/shared/schema.ts`.
- Produces:
  - `TemplateMeta`: `{ id: string; name: string; tagline: string; themeId: ThemeId; playbackMode: PlaybackMode; create: () => Project }`
  - `STARTER_TEMPLATES: TemplateMeta[]` (5 templates: `digital-resume`, `love-letter`, `mini-portfolio`, `event-invite`, `blank-canvas`)
  - `createDefaultSection(layoutType: LayoutType, name?: string): Section` (used by both templates and the editor's "+ Add Section" button)
  - `createTemplateProject(templateId: string): Project` (deep clone with fresh IDs)

- [ ] **Step 1: Write failing tests in `src/shared/templates.test.ts`**
  Cover:
  - `STARTER_TEMPLATES` has 5 unique entries (`digital-resume`, `love-letter`, `mini-portfolio`, `event-invite`, `blank-canvas`).
  - Every `create()` returns a project passing `validateProject`.
  - Digital Resume uses `warm-editorial` + `scroll`, includes timeline & project cards with `detail` modal text, copy-email button, and at least one freeform element.
  - Love Letter uses `soft-romantic` + `deck`, has `introReveal.enabled === true`, `introReveal.style === 'envelope'`, and `ambientEffect === 'petals'`.
  - Calling `createTemplateProject('digital-resume')` twice yields independent objects with distinct section/element IDs.
  - `createDefaultSection` returns valid sections for all 8 layout types.

- [ ] **Step 2: Run test to verify it fails**
  Run: `npx vitest run src/shared/templates.test.ts`
  Expected: FAIL with missing module `./templates`.

- [ ] **Step 3: Implement `src/shared/templates.ts`**
  Craft genuinely expressive, tasteful starter copy and balanced hybrid compositions (built-in SVG data-URI portraits/artwork avoided or stored cleanly so zero broken external hotlinks appear; use stylish gradient/SVG placeholder artwork generated cleanly on demand or styled CSS placeholder cards).

- [ ] **Step 4: Run test to verify it passes**
  Run: `npx vitest run src/shared/templates.test.ts`
  Expected: PASS.

- [ ] **Step 5: Commit**
  Run: `git add src/shared/templates.ts src/shared/templates.test.ts && git commit -m "feat: add 5 starter templates and default section factory"`

---

### Task 6: Hardcoded Static HTML & Vanilla Runtime Exporter

**Files:**
- Create: `src/exporter/renderHtml.ts`
- Create: `src/exporter/runtimeJs.ts`
- Test: `src/exporter/renderHtml.test.ts`

**Interfaces:**
- Consumes: `Project`, `Section`, `FreeformElement` from `src/shared/schema.ts`; `escapeHtml`, `sanitizeUrl` from `src/shared/escape.ts`; `renderMarkdown` from `src/shared/markdown.ts`; `getThemePreset`, `resolveThemeOverrideVars`, `getGoogleFontsUrls` from `src/shared/themes.ts`; `renderStickerSvg`, `renderShapeSvg` from `src/shared/stickers.ts`.
- Produces (`src/exporter/runtimeJs.ts`):
  - `generateRuntimeJs(): string` (self-contained zero-dep vanilla JS supporting: intro reveal open via click/Enter/Space, Scroll `IntersectionObserver` entrances + stagger, Deck slide navigation via buttons/arrows/Space/PageUp/PageDown/touch swipe/hash sync, edge-aware inner scroll before advancing deck slide, JS typewriter honoring `prefers-reduced-motion`, rAF-throttled scroll parallax, capped ambient particle spawner for `sparkles`/`petals`/`hearts`, copy-to-clipboard with textarea fallback for `file://`, accessible detail modal with `Escape` close, `goto-section` jump).
- Produces (`src/exporter/renderHtml.ts`):
  - `ExportRenderOptions`: `{ assetUrlMap: Record<string, string>; inlineStyles?: string; inlineScript?: string }` (when `inlineStyles`/`inlineScript` omitted, emits `<link rel="stylesheet" href="./styles.css">` and `<script src="./app.js" defer></script>` for ZIP export; when provided, inlines them for `<iframe srcDoc>` preview!)
  - `renderProjectHtml(project: Project, options: ExportRenderOptions): string`
  - `composeSharedCss(): string` (imports `base.css?raw`, `themes.css?raw`, `layouts.css?raw`, `animations.css?raw` concatenated in order).

- [ ] **Step 1: Write failing tests in `src/exporter/renderHtml.test.ts`**
  Cover:
  - Output contains `<!DOCTYPE html>`, `data-theme="..."`, `data-mode="scroll"` or `"deck"`, `./styles.css`, `./app.js`, and **does not** contain `fetch(` or any edit/studio UI text.
  - Strictly escapes `<script>alert(1)</script>` in title, headings, button labels, and modal details.
  - Renders Markdown (`**bold**`, `- bullet`, `[Safe](https://example.com)`) safely while stripping `javascript:` links in both Markdown and button elements.
  - Theme override hex colors appear in `:root` style block; invalid override strings are ignored.
  - Renders all 8 structured layouts and all 6 freeform element kinds (with `data-el-kind`, normalized percentage positions, `cqw` font size, rotation, entrance animation data attributes).
  - Dangling `goto-section` button target does not crash and emits a safe inert button/fallback.
  - `introReveal.enabled === true` renders the `.pc-reveal-overlay` with envelope/curtain markup and accessible open button; when `false`, omits it.
  - `generateRuntimeJs()` contains zero `fetch(` calls, respects `prefers-reduced-motion`, and includes clipboard fallback.
  - Inline mode (`inlineStyles` + `inlineScript`) produces a single self-contained HTML string suitable for `<iframe srcDoc>`.

- [ ] **Step 2: Run test to verify it fails**
  Run: `npx vitest run src/exporter/renderHtml.test.ts`
  Expected: FAIL with missing modules `./renderHtml` / `./runtimeJs`.

- [ ] **Step 3: Implement `src/exporter/runtimeJs.ts` and `src/exporter/renderHtml.ts`**
  Keep markup classes 1:1 with `src/shared/styles/*.css`. Add `data-section-id` on each section and `data-mobile-role="content" | "decor"` on freeform items so `< 640px` mobile CSS stacks meaningful content and tucks/hides decorative shapes/stickers cleanly.

- [ ] **Step 4: Run test to verify it passes**
  Run: `npx vitest run src/exporter/renderHtml.test.ts`
  Expected: PASS.

- [ ] **Step 5: Commit**
  Run: `git add src/exporter/renderHtml.ts src/exporter/runtimeJs.ts src/exporter/renderHtml.test.ts && git commit -m "feat: add hardcoded static HTML and vanilla JS runtime exporter"`

---

### Task 7: ZIP Packager, `srcDoc` Preview Builder & Round-Trip Importer

**Files:**
- Create: `src/exporter/exportZip.ts`
- Create: `src/importer/importProject.ts`
- Test: `src/exporter/exportZip.test.ts`

**Interfaces:**
- Consumes: `Project`, `validateProject` from `src/shared/schema.ts`; `slugifyFilename` from `src/shared/escape.ts`; `AssetMap`, `collectReferencedAssetIds`, `allocateUniqueFilename` from `src/assets/assetStore.ts`; `renderProjectHtml`, `composeSharedCss` from `src/exporter/renderHtml.ts`; `generateRuntimeJs` from `src/exporter/runtimeJs.ts`.
- Produces (`src/exporter/exportZip.ts`):
  - `ExportZipOptions`: `{ includeVercelJson?: boolean; includeReadme?: boolean }` (both default `true`)
  - `buildExportZip(project: Project, assets: AssetMap, options?: ExportZipOptions): Promise<{ blob: Blob; filename: string; fileCount: number; assetCount: number; sizeBytes: number }>`
  - `buildPreviewSrcDoc(project: Project, assets: AssetMap): string`
  - `estimateExportSize(project: Project, assets: AssetMap): { assetCount: number; estimatedBytes: number }`
- Produces (`src/importer/importProject.ts`):
  - `ImportResult`: `{ ok: true; project: Project; assets: AssetMap; missingAssetIds: string[] } | { ok: false; error: string }`
  - `importProjectFile(file: File | Blob, filename: string): Promise<ImportResult>` (supports `.zip` with `project.json` + `assets/*`, and standalone `.json` with missing-asset tracking)

- [ ] **Step 1: Write failing tests in `src/exporter/exportZip.test.ts`**
  Cover:
  - `buildExportZip` writes flat-root files: `index.html`, `styles.css`, `app.js`, `project.json`, `vercel.json`, `README.md`, and referenced `assets/<unique-safe-name>` (skipping orphan unreferenced assets).
  - Two distinct assets both originally named `'photo.png'` export to two distinct files inside `assets/` and `index.html` points to each accurately.
  - Round-trip: feeding the exported ZIP blob into `importProjectFile` restores the exact `Project` structure, every image asset, and `missingAssetIds: []`.
  - Bare `project.json` import (no `assets/`) returns `{ ok: true, missingAssetIds: [...] }` listing referenced asset IDs instead of failing.
  - Re-exporting a project that has a missing asset ID does **not** emit `src="undefined"` or `assets/undefined`.
  - Corrupted/non-ZIP bytes renamed `bad.zip` and malformed JSON return `{ ok: false, error: '...' }` cleanly.
  - `includeVercelJson: false` / `includeReadme: false` omit those optional files.

- [ ] **Step 2: Run test to verify it fails**
  Run: `npx vitest run src/exporter/exportZip.test.ts`
  Expected: FAIL with missing modules.

- [ ] **Step 3: Implement `src/exporter/exportZip.ts` and `src/importer/importProject.ts`**
  Ensure `project.json` inside the ZIP stores an `assetManifest: Record<assetId, "assets/<file>">` map so `importProjectFile` reliably reconnects every asset ID back to its exact extracted binary blob inside `assets/`.

- [ ] **Step 4: Run test to verify it passes**
  Run: `npx vitest run src/exporter/exportZip.test.ts`
  Expected: PASS.

- [ ] **Step 5: Commit**
  Run: `git add src/exporter/exportZip.ts src/importer/importProject.ts src/exporter/exportZip.test.ts && git commit -m "feat: add flat-root ZIP exporter, srcDoc preview builder, and round-trip importer"`

---

### Task 8: Editor State Store & Layout Switcher

**Files:**
- Create: `src/editor/editorStore.ts`
- Test: `src/editor/editorStore.test.ts`

**Interfaces:**
- Consumes: `Project`, `Section`, `FreeformElement`, `LayoutType`, `ProjectMeta`, `IntroReveal`, `StageHeight` from `src/shared/schema.ts`; `createDefaultSection` from `src/shared/templates.ts`.
- Produces:
  - `Selection`: `{ kind: 'page' } | { kind: 'section'; sectionId: string } | { kind: 'element'; sectionId: string; elementId: string }`
  - `EditorState`: `{ project: Project; selected: Selection; historyPast: Project[]; historyFuture: Project[]; isDirty: boolean; missingAssetIds: string[] }`
  - `EditorAction`: discriminated union (`LOAD_PROJECT`, `MARK_SAVED`, `UPDATE_META`, `UPDATE_INTRO_REVEAL`, `SELECT`, `ADD_SECTION`, `DELETE_SECTION`, `DUPLICATE_SECTION`, `MOVE_SECTION`, `UPDATE_SECTION`, `SWITCH_SECTION_LAYOUT`, `ADD_ELEMENT`, `UPDATE_ELEMENT`, `DELETE_ELEMENT`, `DUPLICATE_ELEMENT`, `REORDER_ELEMENT`, `UNDO`, `REDO`, `SET_MISSING_ASSETS`, `CLEAR_MISSING_ASSET`)
  - `MAX_HISTORY = 50`
  - `editorReducer(state: EditorState, action: EditorAction): EditorState`
  - `createInitialEditorState(project: Project): EditorState`

- [ ] **Step 1: Write failing tests in `src/editor/editorStore.test.ts`**
  Cover:
  - `UNDO` / `REDO` restore exact prior/next project state; stack caps at `50` entries; new mutation clears `historyFuture`.
  - `isDirty` turns `true` on edits, resets `false` on `MARK_SAVED` and `LOAD_PROJECT`.
  - `DELETE_SECTION` refuses to delete when `sections.length === 1`.
  - `MOVE_SECTION` reorders sections accurately and clamps at bounds.
  - `SWITCH_SECTION_LAYOUT` preserves common `heading`, `body`/`subtext`, and primary `imageAssetId` when switching between e.g. `hero-split`, `hero-centered`, `quote-spotlight`, and `letter-card`.
  - `REORDER_ELEMENT` (`front` / `back` / `forward` / `backward`) updates `zIndex` cleanly.
  - `DUPLICATE_ELEMENT` offsets `x`/`y` by `+24` and assigns a fresh ID and higher `zIndex`.

- [ ] **Step 2: Run test to verify it fails**
  Run: `npx vitest run src/editor/editorStore.test.ts`
  Expected: FAIL with missing module `./editorStore`.

- [ ] **Step 3: Implement `src/editor/editorStore.ts`**
  Clone project snapshots cleanly (`structuredClone`) for history entries; keep `selection` valid when a section or element is deleted (fall back to `{ kind: 'section' }` or `{ kind: 'page' }`).

- [ ] **Step 4: Run test to verify it passes**
  Run: `npx vitest run src/editor/editorStore.test.ts`
  Expected: PASS.

- [ ] **Step 5: Commit**
  Run: `git add src/editor/editorStore.ts src/editor/editorStore.test.ts && git commit -m "feat: add editor state reducer with undo/redo and layout switcher"`

---

### Task 9: Editor Shell, Template Picker, Left Panel, Inspector & Modals

**Files:**
- Create: `src/editor/studio.css`
- Create: `src/editor/components/TopBar.tsx`
- Create: `src/editor/components/TemplatePicker.tsx`
- Create: `src/editor/components/LeftPanel.tsx`
- Create: `src/editor/components/MarkdownField.tsx`
- Create: `src/editor/components/Inspector.tsx`
- Create: `src/editor/components/PreviewModal.tsx`
- Create: `src/editor/components/ExportModal.tsx`
- Test: `src/editor/components/Inspector.test.tsx`

**Interfaces:**
- Consumes: `EditorState`, `EditorAction`, `Selection` from `src/editor/editorStore.ts`; `STARTER_TEMPLATES` from `src/shared/templates.ts`; `THEME_PRESETS`, `FONT_PAIRS` from `src/shared/themes.ts`; `STICKER_CATALOG`, `SHAPE_TYPES` from `src/shared/stickers.ts`; `AssetMap` from `src/assets/assetStore.ts`; `buildPreviewSrcDoc`, `estimateExportSize` from `src/exporter/exportZip.ts`.
- Produces: Focused, typed React components matching spec §6.5 dark-chrome 3-panel layout.

- [ ] **Step 1: Write failing component tests in `src/editor/components/Inspector.test.tsx`**
  Cover:
  - When `selection` is `{ kind: 'page' }`, Inspector renders all 6 theme presets, accent/bg color override inputs + reset button, font pairing selector, Scroll/Deck mode, ambient effect, parallax, progress bar, and intro reveal controls.
  - Clicking a theme preset dispatches `UPDATE_META` with that `themeId`.
  - When `selection` is `{ kind: 'section' }`, Inspector shows the layout switcher (8 layouts) and Standard/Tall stage height toggle.
  - When `selection` is `{ kind: 'element' }` for a `button`, Inspector displays Action selector (`link`, `copy`, `modal`, `goto-section`) and value inputs.
  - `MarkdownField` helper buttons wrap selected text with `**...**` or `*...*`.

- [ ] **Step 2: Run test to verify it fails**
  Run: `npx vitest run src/editor/components/Inspector.test.tsx`
  Expected: FAIL with missing components.

- [ ] **Step 3: Implement `studio.css` and all 7 UI components**
  - Dark-chrome studio palette (`#0f1116` canvas well, `#151820` side panels, `#181b22` top bar, crisp `#f59e0b` accent) completely scoped under `.pc-studio*` so it never leaks into exported styles.
  - `TopBar.tsx`: brand mark, inline title editor, Undo/Redo, Scroll | Deck toggle, Templates, Open (`.zip`/`.json`), Preview, Export ZIP.
  - `TemplatePicker.tsx`: landing modal with 5 starter templates, theme swatches, and "Open Existing ZIP / Project" button.
  - `LeftPanel.tsx`: section/slide list with reorder/duplicate/delete + `+ Add Section` layout picker, plus Add Elements dock (Text, Photo, Note, Shape, Sticker, Button).
  - `Inspector.tsx`: context-sensitive right panel for Page, Section (including adding/removing/reordering timeline items, card grid items, gallery photos, and replacing images), and Freeform Element (style, transform, layering, entrance animation + Replay trigger, hover effect, parallax, button action).
  - `PreviewModal.tsx`: full-viewport `<iframe srcDoc={srcDoc} sandbox="allow-scripts allow-modals" title="Page preview" />` with Close button (`Escape` closes). Note: keep `allow-same-origin` off or verify clipboard fallback/interactions work smoothly inside sandboxed preview; allow `allow-popups` for external links.
  - `ExportModal.tsx`: checklist summary (title, mode, sections, images, estimated size), toggles for `vercel.json` and `README.md`, and Download `.zip` button.

- [ ] **Step 4: Run test to verify it passes**
  Run: `npx vitest run src/editor/components/Inspector.test.tsx`
  Expected: PASS.

- [ ] **Step 5: Commit**
  Run: `git add src/editor/studio.css src/editor/components && git commit -m "feat: add editor shell, template picker, panels, inspector, and modals"`

---

### Task 10: Hybrid Canvas Stage, Direct Manipulation, App Wiring & End-to-End Verification

**Files:**
- Create: `src/editor/components/StructuredView.tsx`
- Create: `src/editor/components/FreeformItem.tsx`
- Create: `src/editor/components/CanvasStage.tsx`
- Create: `src/editor/hooks/useKeyboardShortcuts.ts`
- Create: `src/App.tsx`
- Create: `src/main.tsx`
- Test: `src/editor/hooks/useKeyboardShortcuts.test.tsx`

**Interfaces:**
- Consumes: shared CSS files (`src/shared/styles/*.css`), `editorStore`, `assetStore`, `renderStickerSvg`, `renderShapeSvg`, `renderMarkdown`, `resolveThemeOverrideVars`, `buildExportZip`, `importProjectFile`, all Task 9 components.
- Produces: Complete runnable PageCraft web application.

- [ ] **Step 1: Write failing tests in `src/editor/hooks/useKeyboardShortcuts.test.tsx`**
  Cover:
  - `Ctrl+Z` dispatches `UNDO`; `Ctrl+Shift+Z` and `Ctrl+Y` dispatch `REDO`.
  - `Delete`/`Backspace` deletes selected element (ignored when focus is inside an `<input>` or `<textarea>` or `[contenteditable]`).
  - Arrow keys nudge selected element by `1px` (`Shift+Arrow` nudges by `10px`).
  - `Escape` clears modal or deselects element to `{ kind: 'page' }`.

- [ ] **Step 2: Run test to verify it fails**
  Run: `npx vitest run src/editor/hooks/useKeyboardShortcuts.test.tsx`
  Expected: FAIL with missing hook.

- [ ] **Step 3: Implement `useKeyboardShortcuts.ts`, `StructuredView.tsx`, `FreeformItem.tsx`, `CanvasStage.tsx`, `App.tsx`, and `main.tsx`**
  - `CanvasStage.tsx`: renders the active section inside the zoom-to-fit logical `1200 × stageHeight` frame with `data-theme` and `resolveThemeOverrideVars` applied. Supports pointer drag-to-move with soft `6px` center/edge snap guides, corner resize handles, top rotation handle, double-click inline text/note/button editing, desktop drag-and-drop image upload directly onto the stage, dashed "Missing image — click to replace" placeholder whenever an asset ID is missing, and a "Replay Motion" button that toggles animation classes to re-run entrances live.
  - `App.tsx`: wires `editorReducer`, `AssetMap` ref/state, `beforeunload` unsaved-changes guard (when `state.isDirty` is `true`), `TemplatePicker` on initial launch, file input handler for `.zip`/`.json` import (showing friendly inline toast errors on failure without losing current project), `PreviewModal`, and `ExportModal` triggering browser download of the generated `.zip` and dispatching `MARK_SAVED`.

- [ ] **Step 4: Run full test suite, TypeScript check, and production build**
  Run: `npx vitest run && npm run typecheck && npm run build`
  Expected: All unit/component tests PASS, 0 TypeScript errors, `dist/` builds cleanly with zero errors.

- [ ] **Step 5: Smoke-test the studio & exported ZIP end-to-end**
  - Verify the studio boots cleanly in a browser, switch templates (Digital Resume & Love Letter), toggle Scroll ↔ Deck, edit text/add an element, open **Play** preview (confirm `<iframe srcDoc>` renders identically), export a `.zip`, unzip to a temp folder, and verify `index.html` opens cleanly with zero console errors in both Scroll and Deck modes (including mobile width `< 640px` stacking).

- [ ] **Step 6: Commit**
  Run: `git add . && git commit -m "feat: wire hybrid canvas stage, direct manipulation, and complete PageCraft app"`

---

## Self-Review Check
- **Spec coverage:** Every section in `2026-12-24-pagecraft-design.md` maps cleanly to Tasks 1–10 (hybrid stage, 8 layouts, 6 element kinds, 6 themes + overrides, 5 templates, Scroll/Deck dual mode, animations/ambient/parallax/intro reveal, safe Markdown, image compression, bare `project.json` fallback, flat-root ZIP export, offline `file://` runtime, `srcDoc` Play preview, `beforeunload` guard, zero browser storage).
- **Type consistency:** `Project`, `Section`, `LayoutType`, `FreeformElement`, `AssetMap`, `Selection`, `EditorAction`, `ThemeOverrides`, and `renderProjectHtml` signatures align across every task's `Interfaces` block.
- **Review Focus coverage:** All 5 high-risk failure modes have explicit tests assigned in Tasks 1, 2, 4, 6, 7, and 8.
