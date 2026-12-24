# PageCraft — Design Document

**Date:** 2026-12-24  
**Status:** Ready for user approval  
**Target Directory:** `C:\Users\b5924\.gemini\antigravity\scratch\pagecraft`

---

## 1. Intent & Why

People often want to express something personal and memorable through a dynamic webpage — a digital resume, a love letter, a mini portfolio, an event invite, or a tribute — without having to code it or repeatedly prompt an AI agent every time they want to create something new or tweak an existing page.

**PageCraft** is a personal expression webpage studio that blends the playful visual freedom of Canva, the slide flow of PowerPoint, and the living motion of a modern website. Users design inside the browser, toggle between a scrolling webpage and an interactive slide deck, and download a single ZIP containing a clean, self-contained, hardcoded static site they can double-click locally or deploy straight to Vercel.

---

## 2. Goals, Non-Goals, and Anti-Goals

### Goals
- **Expressive, non-technical creation:** Anyone can start from a curated template or blank canvas, pick a cohesive visual style preset, add text/photos/cards/stickers/shapes, attach animations & interactive moments, and immediately see the page come alive.
- **Hybrid layout model:** Every section/slide pairs an optional structured layout (so resumes and structured stories look clean and balanced fast) with a freeform layer of draggable, resizable, rotatable elements (so love letters, collages, and notes have real Canva-like freedom).
- **Dual playback modes (toggleable):** The exact same project can be previewed and exported as either a **Scroll Story** (vertical animated webpage) or an **Interactive Slide Deck** (full-screen click/arrow/swipe presentation).
- **Lean, hardcoded static ZIP export:** Export produces clean, readable `index.html`, `styles.css`, `app.js`, `assets/*`, `project.json`, `vercel.json`, and `README.md` with zero framework runtime, working both over `file://` (double-click locally) and when deployed to Vercel.
- **Round-trip re-editing via the ZIP:** Dropping a previously exported `.zip` (or its `project.json`) back into the studio restores the full project and uploaded assets for further editing.

### Non-Goals (v1)
- No backend, user accounts, database, cloud hosting, or one-click Vercel API deployment (users download the ZIP and deploy/open it themselves).
- No browser draft auto-save (`localStorage` / `IndexedDB` persistence was explicitly excluded as overkill).
- No live editing controls inside the exported website itself.
- No real-time multiplayer collaboration, custom plugin marketplace, or third-party CMS/analytics integrations.
- No audio/background music uploads or custom `.woff2` font file uploads in v1.

### Anti-Goals (would make this a failure even if technically working)
- Exported HTML that relies on `fetch()` for local JSON (breaks when double-clicked as `file://`).
- Exported sites with an "Edit" button, studio branding banner, or heavy JS runtime bundle.
- Freeform elements scattering wildly or clipping unreadably when viewed on a narrower screen or laptop.
- Preview looking noticeably different from the exported site (e.g., mismatched theme variables, animations, or positioning).
- Requiring users to install Node or run a build step just to view or deploy their exported page.

---

## 3. Constraints

- **Zero backend:** Studio runs entirely in the browser (can be served statically or deployed directly to Vercel).
- **Browser compatibility:** Works cleanly in modern evergreen desktop browsers for editing, and desktop + mobile browsers for viewing exported pages.
- **Offline-friendly export:** Exported `index.html` renders completely offline from disk (`file://`) using relative paths (`./styles.css`, `./app.js`, `./assets/...`). Google Fonts degrade gracefully to crisp local fallback font stacks if offline.
- **Accessibility & motion safety:** Exported pages respect `prefers-reduced-motion: reduce` by disabling continuous ambient/parallax motion and revealing content cleanly. Interactive modals/reveals support keyboard (`Escape` / `Enter`).

---

## 4. Approaches Considered

1. **React + TypeScript + Vite studio, clean hardcoded HTML/CSS/JS ZIP export *(CHOSEN)***
   - Studio uses React + TypeScript + Vite (client-side only).
   - Shared CSS files define design tokens (themes), section layout classes, freeform element framing, and animation keyframes used by **both** the React editor canvas and the exported ZIP.
   - `jszip` packages generated HTML/CSS/JS, binary image files under `assets/`, `project.json`, `vercel.json`, and `README.md`.
   - *Trade-off:* Exported sites are tiny, fast, and genuinely human-readable hardcoded HTML/CSS/JS with zero framework runtime. Requires keeping markup structure aligned between the React renderer and the HTML string generator, mitigated by sharing CSS verbatim and writing automated parity/export tests.

2. **React + TypeScript + Vite studio, bundled static React viewer inside export**
   - Same editor, but Export ships a compiled `viewer.js` + `viewer.css` alongside embedded `window.__PROJECT__` data in `index.html`.
   - *Trade-off:* Guarantees zero markup drift between editor and export forever, but every exported resume or letter carries a ~150–200 KB React bundle instead of clean, readable HTML/CSS/JS.

3. **Pure vanilla HTML/CSS/JS studio (no framework)**
   - Zero tooling/build step for the studio itself.
   - *Trade-off:* Raw DOM management for drag/resize/rotate handles, selection, undo/redo, rich inline editing, and inspector sync gets brittle quickly. Rejected.

**Why Approach 1 was picked:** The user explicitly chose #1 to match the core goal of producing a genuinely lean, hardcoded static webpage inside the ZIP while keeping a responsive, modern editing studio.

---

## 5. Decisions Confirmed by the User

- **Purpose & audience:** Personal expression studio for the user and anyone communicating via a webpage (resumes, love letters, invites, tributes, portfolios, etc.).
- **Editing model:** Hybrid — structured sections/slides with ready layouts + freeform draggable/resizable elements inside.
- **Playback mode:** Both **Scroll Story** and **Interactive Slide Deck**, toggleable from a single switch in the studio.
- **Style & starter scope:**
  - Starter templates: Digital Resume, Love Letter, Mini Portfolio, Event Invite / Tribute, Blank Canvas.
  - One-click style presets: Warm Editorial, Midnight Keynote, Soft Romantic, Retro Scrapbook, Swiss Minimal, Neo-Brutalist.
  - Motion & atmosphere: entrance animations (fade, rise, blur, typewriter, spring pop), deck transitions (slide, fade, zoom), optional subtle scroll parallax, ambient overlays (sparkles, drifting petals/hearts, soft gradient drift, film grain).
  - Interactive moments: link buttons, copy-to-clipboard button, expandable detail cards/modals, optional "Click to open" envelope/curtain reveal.
- **Theme & font customization:** 6 curated one-click style presets, plus optional overrides for **accent color**, **background color**, and **font pairing**.
- **Rich text formatting:** Lightweight safe Markdown subset (`**bold**`, `*italic*`, `- bullet` lists, `[link](url)`) inside body, paragraph, modal detail, and note/text elements; headlines stay plain text.
- **Stage sizing & mobile viewing:** Every section uses a logical `1200 × 675` stage (with an optional "Tall" `1200 × 900` option for busy Scroll sections and gentle inner scrolling if a Deck slide overflows). On narrow phones (`< 640px`), structured content stacks at readable sizes and freeform photos/notes/buttons tuck neatly underneath instead of shrinking to unreadable text.
- **Persistence:** No browser auto-save/drafts. Re-editing works exclusively by exporting the ZIP (containing `project.json` + `assets/`) and opening that ZIP (or `project.json`) back in the studio.
- **Unsaved changes guard:** *(Designer call)* Standard browser `beforeunload` warning when closing or refreshing a tab after edits have been made since the last export/load.

---

## 6. Architecture & Technical Design

### 6.1 Shared Styling Source of Truth (Preview ≈ Export)
All visual presentation lives in pure, framework-agnostic CSS files under `src/shared/styles/`:
- `base.css`: resets, typography primitives, button/card/modal/reveal styling, responsive stage scaling, `prefers-reduced-motion` rules.
- `themes.css`: 6 `[data-theme="..."]` CSS variable sets (`--pc-bg`, `--pc-surface`, `--pc-surface-alt`, `--pc-ink`, `--pc-ink-muted`, `--pc-accent`, `--pc-accent-ink`, `--pc-border`, `--pc-radius`, `--pc-shadow`, `--pc-font-display`, `--pc-font-body`, `--pc-paper-pattern`).
- `layouts.css`: CSS rules for every structured section layout variant (`hero-split`, `hero-centered`, `letter-card`, `timeline`, `grid-cards`, `gallery`, `quote-spotlight`, `blank-canvas`).
- `animations.css`: keyframes & classes for entrance animations, deck transitions, ambient layers (sparkles, petals/hearts, gradient drift, film grain), and reveal curtain/envelope opening.

The studio imports these CSS files directly when rendering the live canvas and Play preview; the exporter bundles those exact CSS files concatenated into `styles.css` inside the ZIP. (Using Vite `?raw` imports so there is literally one copy in the repo.)

### 6.2 Project Data Model (`src/shared/schema.ts`)
A single JSON-serializable `Project` object drives templates, editor state, undo/redo history, preview, export, and re-import:

- `version`: `"1.0"`
- `meta`: `{ title, description, faviconEmoji, themeId, themeOverrides?: { accentColor?: string, bgColor?: string, fontPairId?: string }, playbackMode: "scroll" | "deck", deckTransition: "slide" | "fade" | "zoom", ambientEffect: "none" | "sparkles" | "petals" | "hearts" | "gradient-drift" | "grain", enableParallax: boolean, showProgressBar: boolean }`
- `introReveal`: `{ enabled: boolean, style: "envelope" | "curtain", headline: string, subtext: string, buttonLabel: string }` (optional "Click to open" opener before showing the page)
- `sections`: ordered array of `Section`:
  - `id`, `name`, `stageHeight: "standard" | "tall"` (`675` vs `900` logical px), `backgroundOverride?` (solid/gradient/none)
  - `layout`: `{ type: "hero-split" | "hero-centered" | "letter-card" | "timeline" | "grid-cards" | "gallery" | "quote-spotlight" | "blank", slots: ... }`
    - Structured content blocks are typed cleanly per layout (e.g., eyebrow/heading/body/cta/portraitAssetId for hero; date/salutation/paragraphs/signature for letter; timeline items with expandable `detail` modal text; card grid items with title/subtitle/tags/link/imageAssetId/expandable `detail`; gallery photos with captions).
    - Users can switch a section's layout, edit any slot inline or in the inspector, add/remove/reorder repeating items (timeline rows, cards, gallery items), or use `blank` for a pure Canva slide.
  - `elements`: ordered array of `FreeformElement` (can be layered on top of ANY structured layout or on a `blank` slide):
    - Common: `id`, `kind`, `x`, `y`, `width`, `height`, `rotation` (deg), `zIndex`, `opacity`, `animation: AnimationSpec`, `parallaxSpeed` (-1 to 1, 0 = off)
    - Coordinate system: **normalized design-frame units (`1200 × stageHeight`, where `stageHeight` is `675` standard or `900` tall)**. Stored in logical pixels so placement, resize, and rotation are crisp and deterministic; rendered via CSS percentages (`left`, `top`, `width`, `height` relative to the matching aspect stage wrapper) so the hybrid frame scales proportionally across desktop/tablet screens without elements drifting off-canvas or breaking overlap relationships.
    - Element kinds:
      - `text`: multiline text supporting safe lightweight Markdown (`**bold**`, `*italic*`, `- bullet`, `[label](url)`), `fontRole` (`display` | `body` | `handwriting` | `mono`), `fontSize`, `fontWeight`, `color`, `align`, `bgPill?`, `padding?`
      - `image`: `assetId`, `alt`, `fit` (`cover` | `contain`), `borderRadius`, `frameStyle` (`none` | `polaroid` | `shadow` | `border`)
      - `note`: sticky-note / scrapbook card with Markdown-enabled `text`, `tapeStyle` (`none` | `top` | `corners`), `fill`, `inkColor`
      - `shape`: `shapeType` (`rect` | `circle` | `pill` | `star` | `heart` | `line` | `blob`), `fill`, `stroke`, `strokeWidth`
      - `sticker`: curated inline SVG / crisp vector emoji-badge (`sparkle`, `heart`, `stamp`, `arrow`, `tape`, `flower`, `crown`, `pin`, `ribbon`, `check`) or custom emoji string, `color`, `scale`
      - `button`: `label`, `action` (`link` | `copy` | `modal` | `goto-section`), `value` (URL, clipboard string, modal title+body, or target sectionId), `style` (`solid` | `outline` | `soft`)
- `AnimationSpec`: `{ entrance: "none" | "fade" | "rise" | "blur" | "typewriter" | "spring" | "zoom", durationMs: number, delayMs: number, hoverEffect: "none" | "lift" | "tilt" | "glow" | "wiggle" }`

*(Designer call — asset storage & client-side compression)*: Uploaded images are held in an in-memory `Map<assetId, { filename, mimeType, blob, objectUrl }>` separate from the JSON document. Undo/redo snapshots only clone the lightweight `Project` JSON, keeping editing snappy. On upload, raster images larger than `1600px` on their longest side are resized client-side via `<canvas>` (JPEG/WebP ~`0.85` quality, preserving PNG alpha; animated GIFs and SVGs pass through untouched). Unsupported formats (such as HEIC) show a clear, friendly error asking for PNG/JPG/WebP/GIF. On Export, each referenced image is written as a real file in `assets/<safe-filename>` (unused orphan assets skipped). On Re-import, `.zip` is the primary format (restoring all `assets/*`); if someone opens a bare `project.json` without `assets/`, the project still loads cleanly and displays dashed "Missing image — click to replace" placeholders so nothing crashes.

### 6.3 Responsive Hybrid Scaling Strategy
- **Desktop / Tablet (`>= 640px`):**
  - Every section renders on its exact logical `1200 × stageHeight` stage (`675` standard 16:9, or `900` tall when toggled on a busy Scroll section) scaled uniformly via CSS percentages and `container-type: inline-size` (`cqw` font units) so structured layouts and freeform overlays stay tightly anchored together across laptop, tablet, and desktop widths.
  - **Slide Deck mode:** Each slide centers inside the full viewport (`100vw × 100vh`) with theme background filling full bleed behind it. If a slide's structured content exceeds the stage height (e.g., a long Scroll section toggled into Deck mode), the slide allows gentle internal vertical scrolling (`overflow-y: auto`), and wheel/swipe gestures only advance to the next/previous slide once scrolled to the edge.
  - **Scroll Story mode:** Sections stack vertically centered inside `max-width: 1200px` with full-bleed theme backgrounds and optional subtle vertical spacing/parallax.
- **Narrow Phones (`< 640px`):**
  - In **both** Scroll Story and Deck modes, instead of shrinking a `1200px` slide down to unreadable ~5px text, the layout switches cleanly to a **readable mobile flow**: structured slots stack vertically at normal readable font sizes, and meaningful freeform elements (`image`, `note`, `text`, `button`) flow neatly beneath in order (while purely decorative `shape`/`sticker` accents hide or tuck subtly) with zero horizontal overflow.

### 6.4 Starter Templates & Style Presets
**6 Style Presets (`src/shared/themes.ts`):**
1. **Warm Editorial** — warm cream paper, charcoal serif display + clean sans body, terracotta accent, subtle paper grain.
2. **Midnight Keynote** — deep slate/navy canvas, crisp white geometric sans, electric sky accent, subtle soft glow.
3. **Soft Romantic** — blush ivory backdrop, expressive serif + cursive note pairing, rose accent, delicate shadows.
4. **Retro Scrapbook** — kraft/off-white dotted grid, typewriter mono + bold display, stamp red/ochre accents, polaroid/tape flair.
5. **Swiss Minimal** — pure gallery white, tight Neo-Grotesque grid, crisp 1px rules, high-contrast black + single cobalt accent.
6. **Neo-Brutalist** — soft yellow/mint canvas, chunky borders, hard offset shadows, bold loud accent pills.

**5 Starter Templates (`src/shared/templates.ts`):**
Built entirely out of the real `Project` schema (so users can customize, remix, switch theme, or toggle Scroll/Deck immediately):
1. **Digital Resume** (Warm Editorial, Scroll Story): Hero with portrait & copy-email button + floating sticker, Experience Timeline with expandable detail popups, Featured Projects Grid with modal details, Contact/Outro card.
2. **Love Letter** (Soft Romantic, Slide Deck with Envelope Intro Reveal + Petals ambient): Opening letter card, Memory Moments gallery/collage with polaroids & sticky notes, Little Things I Love quote spotlight, Final note slide with heart/confetti button? (keep v1 crisp: reveal/link/copy button + animated hearts).
3. **Mini Portfolio** (Midnight Keynote, Scroll Story): Bold centered hero, 3-card case study grid with expandable detail modals, About split section, Links/Contact section.
4. **Event Invite / Tribute** (Neo-Brutalist or Retro Scrapbook, Slide Deck): Headline poster slide with stickers, Details/Schedule cards, Photo collage slide, RSVP/Location button slide.
5. **Blank Canvas** (Swiss Minimal, Scroll Story or Deck): Single empty hybrid section ready for freeform drops or picking a layout.

*(Designer call)* Starter template placeholder artwork uses crisp built-in inline SVG illustrations/data URLs bundled as real image files in `assets/` on export (or styled gradient frames) so templates look gorgeous out of the box with zero external image hotlink failures!

### 6.5 Studio Editor UX
A clean, dark-chrome 3-panel workspace (so the light or vibrant canvas pops clearly in the center):
- **Landing / Template Picker overlay (on initial load):** Compact gallery showing the 5 starter templates, a theme swatch strip, and a prominent **"Open Existing ZIP / Project"** button. Dismissing picks a template and opens the studio straight away.
- **Top Bar:**
  - Brand mark + editable page title (inline input)
  - Undo / Redo buttons (`Ctrl+Z` / `Ctrl+Shift+Z` or `Ctrl+Y`)
  - Playback mode segmented toggle: **Scroll** | **Deck**
  - Quick actions: **Templates**, **Open** (`.zip` or `project.json`), **Preview** (full-screen interactive live run using the real viewer mode!), **Export ZIP**
- **Left Panel (`240px`):**
  - **Sections / Slides list:** visual mini cards with reorder (up/down buttons + drag reorder), duplicate, delete, `+ Add Section` (picking a structured layout or blank canvas).
  - **Add Elements dock:** quick buttons to drop Text, Photo (opens file picker / drag-and-drop), Sticky Note, Shape, Sticker, or Action Button onto the active section.
- **Center Canvas:**
  - Shows active section inside the logical `1200 × 675` frame (zoom-to-fit with responsive padding; shows vertical neighbors faint or as quick switch).
  - Direct manipulation on freeform elements: click to select, drag to move with soft center/edge snap guides, 8-point/corner resize handles, rotation handle, double-click text/note/button to edit inline, `Delete`/`Backspace` to remove, arrow keys to nudge (`Shift` for 10px), layer order controls.
  - Structured layout slots are directly clickable to select and edit text/image/items in-place or in the right inspector.
  - Drag-and-drop an image file from desktop directly onto the canvas to insert a photo element.
  - Live animation replay button ("Replay Motion") so users can watch entrances immediately without leaving the editor.
- **Right Inspector (`280px`, context-sensitive):**
  - When **nothing** is selected (Page/Global tab): Style Presets (one-click 6 themes), optional custom overrides (**accent color**, **background color**, **font pairing** with quick reset to preset), Page Mode (Scroll/Deck), Deck Transition, Ambient Effect, Parallax toggle, Progress Bar toggle, Intro Reveal (Envelope/Curtain toggle & copy), Favicon emoji & SEO title/description.
  - When a **Section** is selected: Layout switcher (swap between the 8 layouts while keeping common fields like heading/body where possible!), stage height toggle (**Standard 16:9** / **Tall**), background override, add/remove/reorder repeating items (timeline rows, cards, gallery photos), edit structured slot text/images/modals (with lightweight Markdown helper buttons on body/detail fields).
  - When a **Freeform Element** is selected: Content/source editor, style controls (font role, size, weight, color, fill, border radius, frame style, tape style), transform/layering (opacity, rotation, bring forward/send back, duplicate, delete), Entrance Animation (type, duration, delay, replay), Hover Effect, Parallax Speed, and Action config (for buttons: Link URL, Copy Text, Open Detail Modal, Jump to Section).
- **Live Preview (`Play`):** Full-viewport overlay running the *real* exported experience (including intro reveal, Scroll/Deck mode, ambient particles, parallax, modals, copy button) — *(builder call)* generated by rendering the exact exported HTML inside a sandboxed `<iframe srcDoc>` (with temporary blob/data URLs for images) OR mounting the shared preview! Actually, using the generated HTML/CSS/JS inside an `<iframe srcDoc>` (with in-memory image URLs mapped in) guarantees **that clicking "Play" previews the exact exported code**, catching any parity drift immediately before the user even downloads the ZIP!
- **Export Modal:** Shows a summary checklist (page title, mode, section count, image count, estimated ZIP size), toggles for optional `vercel.json` / `README.md` (default ON), and **Download `.zip`**.

### 6.6 Exported ZIP Structure & Runtime (`src/exporter/`)
Every exported ZIP contains:
```text
<slugified-title>/   (or flat root so Vercel deploys cleanly without choosing a root subdir!)
├── index.html       # Complete semantic, hardcoded HTML (no fetch required!)
├── styles.css       # Shared base + selected theme + layouts + animations CSS
├── app.js           # Tiny (~5–8 KB) zero-dependency vanilla JS runtime
├── assets/          # Actual uploaded image files (e.g. portrait-a1b2.jpg)
├── project.json     # Full editable Project schema referencing assets/<file>
├── vercel.json      # Clean static header/cache config for instant Vercel deploy
└── README.md        # 5-line guide: double-click locally, drop on Vercel, or re-open in PageCraft
```
*(Important call)*: Putting files **at the root of the ZIP** (not nested inside an extra folder) means dragging/uploading the unzipped folder directly to Vercel or GitHub Pages works immediately with zero configuration!

**Security & correctness in the HTML generator & Markdown parser:**
- Every user-entered string is strictly HTML-escaped (text nodes & attributes); raw HTML is never passed through.
- Lightweight Markdown parser (`src/shared/markdown.ts`, shared between React preview and HTML export) supports only `**bold**`, `*italic*`, `- bullet` lists, line breaks, and `[label](url)` links — running strict escaping first and validating every link URL.
- Link URLs are validated against an allowlist (`https:`, `http:`, `mailto:`, `tel:`, or `#section-id`); unsafe schemes like `javascript:` are blocked/sanitized.
- Theme override CSS values (`accentColor`, `bgColor`) are validated against strict hex color patterns before being injected as `:root` CSS custom properties, with automatic contrast-safe `--pc-accent-ink` calculation.
- Image MIME types are validated (`image/png`, `image/jpeg`, `image/webp`, `image/gif`, `image/svg+xml` — note SVG uploads rendered safely via `<img>` tag, never inlined as raw SVG markup).
- Filenames inside `assets/` are slugified and deduplicated.

**`app.js` runtime responsibilities (vanilla JS, zero deps):**
- Intro Reveal handler (envelope/curtain animation on click or Enter/Space).
- Entrance animations:
  - In **Scroll mode**, `IntersectionObserver` triggers entrance classes as sections/elements scroll into view (with stagger support).
  - In **Deck mode**, activates entrances on the currently visible slide and replays/resets cleanly on slide change.
  - Typewriter effect implemented cleanly via JS interval/rAF (respecting `prefers-reduced-motion`).
- **Deck navigation:** Next/Prev buttons, keyboard arrows / Space / PageUp / PageDown, touch swipe left/right, slide indicator dots, and optional `#slide-N` hash sync.
- **Scroll parallax:** lightweight `requestAnimationFrame`-throttled scroll listener shifting elements with non-zero `parallaxSpeed`.
- **Ambient atmosphere:** lightweight CSS/DOM particle spawner for `sparkles`, `petals`, `hearts` (capped count, respects `prefers-reduced-motion`), pure CSS for `gradient-drift` and `grain`.
- **Interactive moments:**
  - `copy` buttons copy text via `navigator.clipboard` (with hidden textarea fallback for `file://`) and show brief "Copied!" feedback.
  - `modal` triggers open an accessible modal overlay displaying the card/timeline/button detail text & optional image/link.
  - `goto-section` smoothly scrolls (Scroll mode) or jumps to slide index (Deck mode).

---

## 7. Builder Calls & Minor Defaults Made Here
*(User can override any of these while reviewing)*
- **Project name:** Working title **PageCraft** (can be renamed easily later).
- **ZIP root layout:** Flat at ZIP root (no extra outer wrapper folder) for frictionless Vercel deployment.
- **Logical hybrid frame:** `1200 × 675` (16:9) standard / `1200 × 900` tall design coordinate system, scaled via percentages & `cqw` on desktop/tablet and cleanly stacked for readability on narrow phones (`< 640px`).
- **Client-side image optimization:** Resize raster uploads over `1600px` wide/tall via `<canvas>` (JPEG/WebP ~`0.85` quality, preserving PNG transparency and passing animated GIFs/SVGs through verbatim; friendly error for unsupported formats like HEIC).
- **Bare `project.json` import fallback:** `.zip` is the primary re-import format; dropping a standalone `project.json` still loads cleanly and shows dashed "Missing image — click to replace" placeholders.
- **Live Play Preview via `<iframe srcDoc>`:** Runs the exact exported HTML/CSS/JS before download so preview === export with zero surprises.
- **Unsaved changes warning:** Simple `beforeunload` browser prompt if the user edited anything since last load/export.
- **No external runtime dependencies in exported ZIP:** Pure HTML, CSS, vanilla JS; Google Fonts linked with clean system fallback stacks for offline viewing.
- **Testing & verification stack:** Vitest + React Testing Library for schema, importer/exporter round-trip, escaping/security, and core editor state/undo-redo tests; Playwright (or manual browser check + build) to confirm both the studio and an unzipped exported page work cleanly in both Scroll and Deck modes.
- **Suggested project location:** `C:\Users\b5924\.gemini\antigravity\scratch\pagecraft` (recommend setting this as the active workspace once approved).

---

## 8. What's Left to the Builder
- Exact folder/file breakdown inside `src/editor/`, `src/shared/`, `src/exporter/`, and `src/importer/`.
- Exact icon set (e.g., `lucide-react` for studio UI icons) and crisp inline SVG designs for built-in stickers & template placeholder art.
- Undo/redo stack depth (e.g. 50 snapshots), snap threshold tolerance (e.g. 6 logical px), drag-and-drop library choice or clean custom pointer-event handlers (custom pointer events give zero bloat and tight control over zoom-scaled drag/resize/rotate).
- Exact visual polish of the 6 theme presets, 5 starter templates, and micro-interactions (envelope flap SVG animation, hover lift/tilt, button toast feedback).
- Keyboard shortcuts mapping beyond Undo/Redo, Delete, Arrow nudge, and Preview toggle (`Escape` to deselect/close modal).
