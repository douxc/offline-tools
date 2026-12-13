# Offline Tools UI Upgrade: Dual-Theme Bento & Precision Utility System

Date: 2026-12-13
Status: Draft (Pending Builder Check & User Approval)

## 1. Intent & Why

Users landing on the `offline-tools` home page currently face a cold, zero-radius Midnight dark table (`format-map` in `src/ToolHome.tsx`) with an isolated primary button ("切帧") and six equal-weight text rows. First-time visitors struggle to tell what the site does and which tool to click.

This upgrade replaces the visual temperament and home-page information architecture across the whole app:
- **Home Page (`ToolHome`)**: Replace the 6-row text table and redundant prose blocks with a scannable **6-card Bento directory** where each card embeds a real functional micro-slice (timecode, compression byte bar, ID photo color swatches, A4 grid, watermark tile lines, video compression ratio) so users recognize each tool at a glance.
- **Dual-Theme Design System (`design.md`, `src/tokens.css`, `src/index.css`)**:
  - **Dark Mode (Default, `:root, .dark`)**: *Precision Graphite / Darkroom* (inspired by CleanShot X / Raycast) — deep graphite surfaces, subtle `1px` hardware borders, `10px` card radius, and a restrained signal orange accent.
  - **Light Mode (`.light`)**: *Crisp Studio Grid* (inspired by Vercel / Linear) — high-contrast `#FAFAFA` / `#FFFFFF` surfaces, seamless `1px` hairline grid cells (`0` internal gap or crisp `1px` border), sharp `6px`–`8px` radius, and ink-black / cobalt accents.

## 2. Goals, Non-Goals & Anti-Goals

### Goals
- Eliminate home-page decision paralysis: group/prioritize the 6 tools visually (`视频截帧` & `图片压缩` as featured top-row cards; `视频压缩`, `证件照`, `批量水印`, `A4 排版` as 4 second-row cards) with clear action-oriented micro-slices.
- Unify the entire app shell (`ToolHeader`, `Button`, `Card`, `Popover`/`Select`, `LicenseFooter`) under the new Dark Graphite + Light Studio token system in `oklch(...)`.
- Preserve all existing i18n routes (`/`, `/zh/*`, `/ja/*`), `navigateToTool` SPA navigation, theme toggling (`useTheme`), and existing SSR/token test contracts.

### Non-Goals
- Rewriting the internal workspace layouts, Canvas/FFmpeg/WebWorker logic, or control panels of the 6 individual tool pages (`App.tsx`, `ImageProcessor.tsx`, `IdPhoto.tsx`, `A4ImageLayout.tsx`, `video-compressor.tsx`). Those pages inherit the updated tokens/surfaces automatically.
- Adding a home-page drag-and-drop file router ("drop-first" file forwarding).

### Anti-Goals
- No emoji icons, pastel icon boxes, or decorative SaaS gradients.
- No hard-coded hex/rgb colors in `src/index.css` that break the `oklch(...)` contract in `tests/theme-tokens-embed.test.mjs`.
- No breaking changes to existing SEO/test-asserted strings (`Your files stay on your device.`, `Frame extractor`, `文件留在本机，`, `フレーム抽出`, etc.) or `/zh/<tool>/`, `/ja/<tool>/`, `/<tool>/` `href` attributes.

## 3. Constraints & Existing Contracts

1. **Token Contract (`tests/theme-tokens-embed.test.mjs`)**:
   - `src/index.css` must define `:root,\n.dark { ... }` and `.light { ... }` blocks with identical `SHADCN_TOKENS` (`--background`, `--foreground`, `--card`, `--card-foreground`, `--popover`, `--popover-foreground`, `--primary`, `--primary-foreground`, `--secondary`, `--secondary-foreground`, `--muted`, `--muted-foreground`, `--accent`, `--accent-foreground`, `--destructive`, `--destructive-foreground`, `--border`, `--input`, `--ring`, `--warning`, `--warning-foreground`).
   - `:root` must define `--radius`.
   - Colors in `src/index.css` must use `oklch(...)` (>= 40 occurrences).
2. **Home Page Contract (`src/ToolHome.test.tsx`)**:
   - Must render `<a>` links with `href` for all 6 tools (`video-frame`, `video-compress`, `image-compress`, `image-watermark`, `id-photo`, `image-a4-layout`) respecting locale prefix.
   - Must preserve existing tested headings/labels across `zh-CN`, `en`, `ja` (or update tests only where copy intentionally changes, keeping core assertions intact).
3. **Privacy / Offline Signal**:
   - Retain `ToolHeader` (including `header.privacyNote`, group nav, `LanguageSwitcher`, theme toggle) and `LicenseFooter`.

## 4. Approaches Considered

1. **Approach 1 (Selected): Full-Site Token Refresh + Home Bento Redesign**
   - Update `design.md`, `src/tokens.css`, `src/index.css`, and `src/ToolHome.tsx` (plus i18n message keys if needed for concise card descriptions/micro-slices).
   - *Tradeoff*: Gives the entire app a cohesive Dark Graphite / Light Linear temperament while keeping all 6 tool engines untouched and low-risk.
2. **Approach 2 (Rejected): Home-Only Restyle**
   - Restyle `ToolHome.tsx` locally while keeping the Midnight zero-radius palette elsewhere.
   - *Tradeoff*: Creates a jarring visual disconnect when clicking from the new home page into any tool page.

## 5. Design Details

### 5.1 Design Decisions (Explicit Calls)
- **Default Theme (User Decision)**: Follow the user's system preference by default:
  - Update `ThemeProvider` in `src/lib/theme.tsx` from `defaultTheme="dark"` to `defaultTheme="system"`, and update `SURFACE_COLOR` to match the new Dark Graphite and Light Studio `--background` values.
  - Update `THEME_SCRIPT` in `src/lib/i18n/entry-html.ts` so first-time visitors (empty `localStorage`) resolve `.light` vs `.dark` via `window.matchMedia("(prefers-color-scheme: light)").matches` pre-paint (preventing a dark-to-light flash), and update `tests/theme-script-embed.test.mjs` to match.
  - Update `SITE_META.themeColor` (`src/lib/i18n/seo-content.ts`) and `manifest.webmanifest` (`tests/build-output.test.mjs`) from `#02071d` to `#0B0B0D` (with `ThemeColorSync` updating `<meta name="theme-color">` dynamically after hydration).
- **6-Card Bento Hierarchy**: Use a 6-column desktop grid (`grid-template-columns: repeat(6, 1fr)`):
  - **Row 1 (Featured, `span 3` each)**: `video-frame` (视频截帧) and `image-compress` (图片压缩).
  - **Row 2 (Standard, `span 2` on tablet/desktop 4-up or `repeat(4, 1fr)` row)**: Actually, to give all 4 remaining tools equal breathing room without awkward 3-column wrapping, use a **2-row Bento**:
    - Top row: 2 columns (`video-frame`, `image-compress`)
    - Bottom row: 4 columns on desktop (`>= 60rem`), 2 columns on tablet (`>= 40rem`), 1 column on narrow mobile (`video-compress`, `id-photo`, `image-watermark`, `image-a4-layout`).
- **Home Page Simplification**:
  - Remove the isolated hero CTA button (`切帧` / `home.heroPrimary`) from `ToolHome.tsx` so the 6 cards are the clear primary entry points.
  - Fold the compression proof figures (`874 KB → 123 KB`, `-86%`) directly into the `image-compress` Bento card's micro-slice, and remove the redundant `home-proof` and `home-notes` sections below the grid so the home page stays compact and focused.

### 5.2 Color & Surface Tokens (`oklch`)
- **Dark Mode (`:root, .dark`) — Precision Graphite**:
  - `--color-paper`: `oklch(14.5% 0.005 285)` (~`#0B0B0D`)
  - `--color-paper-2`: `oklch(19% 0.006 285)` (~`#141417`)
  - `--color-paper-3`: `oklch(23% 0.007 285)` (~`#1C1C20`)
  - `--color-ink`: `oklch(96% 0.004 285)` (~`#F4F4F5`)
  - `--color-muted`: `oklch(68% 0.01 285)`
  - `--color-rule`: `oklch(27% 0.008 285)` (~`#26262B`)
  - `--color-signal`: `oklch(70% 0.19 42)` (~`#F97316` precision orange)
  - `--color-signal-ink`: `oklch(14% 0.01 42)` (dark ink on orange `--primary`)
  - Card radius: `10px` (`--radius-card: 10px`, `--radius: 0.5rem`).
- **Light Mode (`.light`) — Linear Crisp Studio**:
  - Background: `oklch(98.5% 0.002 285)` (`#FAFAFA`)
  - Card surface: `oklch(100% 0 0)` (`#FFFFFF`)
  - Ink: `oklch(15% 0.01 285)` (`#111113`)
  - Border / Grid hairline: `oklch(91% 0.004 285)` (`#E4E4E7`)
  - `--primary` (solid CTA buttons): `oklch(20% 0.005 285)` (`#18181B` ink) with `--primary-foreground`: `oklch(98.5% 0 0)` (crisp white); cobalt `oklch(54% 0.21 260)` (`#2563EB`) is used for `--ring` / focus / active highlights.
  - **Per-Theme `--primary-foreground` Contract (Builder-Check Resolution)**: Update any remaining fixed dark-stage badges (`.resolution-badge`, `.timecode-badge` in `src/index.css`) to use `--stage-ink` instead of `--primary-foreground`, and update `tests/contrast-embed.test.mjs` to enforce `>= 4.5:1` contrast per theme without requiring `--primary-foreground` to be identical across `.dark` and `.light`.
  - In `.light`, the Bento grid uses a `1px` hairline gap (`gap: 1px; background: var(--border); border: 1px solid var(--border); border-radius: 8px; overflow: hidden`) with `border-radius: 0` on inner cells, matching the Linear/Vercel grid aesthetic.

### 5.3 Bento Card Anatomy & Micro-Slices
Each of the 6 `<a className="bento-card">` items contains:
1. **Header**: Tool title (`t(toolLabelKey(route))`) + subtle monospace group tag (`VIDEO` / `IMAGE`).
2. **Concise 1-line description**: `t(mapKey("home.mapLine", route))` (or updated concise action copy).
3. **Functional Micro-Slice** (CSS + crisp inline SVG / monospace data, zero emojis, strictly matching real tool capabilities):
   - `video-frame`: Timecode `00:14:08:12` + `24 FPS` badge.
   - `image-compress`: `874 KB` + progress bar (`18%` fill) + `123 KB (-86%)`.
   - `video-compress`: `MP4 / WebM → WebM` (matching `video-compressor.tsx` actual output).
   - `id-photo`: `295×413 · 413×579` + crisp crop-reticle SVG (matching `IdPhoto.tsx` actual crop/scale capabilities; no background-color swatches).
   - `image-watermark`: Diagonal repeating hairline SVG preview + batch label.
   - `image-a4-layout`: Mini `210×297mm` 2×3 sheet grid SVG + `A4`.

## 6. Left to the Builder

- Exact CSS class naming and responsive breakpoints in `src/index.css` (ensuring existing tool pages' `.btn`, `.card`, `.tool-nav`, `.tool-tabs` remain clean and accessible with WCAG AA contrast).
- Updating `src/ToolHome.test.tsx`, `tests/icp-footer-embed.test.mjs`, and any i18n message tests if existing assertions reference removed home sections (`home-proof`, `home-notes`, or `home.heroPrimary`).
- Verifying `pnpm test`, `pnpm typecheck` / `pnpm build`, and visual inspection in both Dark and Light modes.
