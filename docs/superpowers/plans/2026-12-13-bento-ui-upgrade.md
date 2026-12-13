# Offline Tools Bento UI & Dual-Theme Upgrade Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Upgrade `offline-tools` to a dual-theme design system (Graphite Dark + Linear Crisp Light, defaulting to system preference) and replace the home page's 6-row text table with a 6-card Bento directory featuring real functional micro-slices.

**Architecture:** We update the pre-paint theme script and `ThemeProvider` to follow `prefers-color-scheme` by default, refresh the `oklch` design tokens in `src/tokens.css` and `src/index.css` (so `ToolHeader`, `Button`, `Card`, and all 6 tool pages inherit the new surfaces), and refactor `src/ToolHome.tsx` into a 2-row asymmetric Bento grid (2 featured + 4 standard cards) without touching the 6 tools' internal Canvas/FFmpeg/Worker logic.

**Tech Stack:** React 19, TypeScript, Tailwind CSS v4 (`@theme` + `oklch`), `next-themes`, Node `--test` SSR & embed contract tests, Vite.

**Spec:** `docs/superpowers/specs/2026-12-13-bento-ui-upgrade-design.md`

## Global Constraints

- All colors in `src/index.css` must be expressed in `oklch(...)` (>= 40 occurrences) and both `:root,\n.dark` and `.light` must define the exact same `SHADCN_TOKENS` set (`tests/theme-tokens-embed.test.mjs`).
- All text/surface pairs in both `.dark` and `.light` must meet WCAG AA `>= 4.5:1` contrast (`tests/contrast-embed.test.mjs`).
- Zero emoji icons anywhere in `ToolHome.tsx`; use crisp inline SVG schematics or monospace data slices only.
- Micro-slices must match actual tool capabilities (`video-compress` -> `MP4 / WebM → WebM`; `id-photo` -> `295×413 · 413×579` crop/scale reticle, no background-color replacement).
- All 6 tool routes (`video-frame`, `video-compress`, `image-compress`, `image-watermark`, `id-photo`, `image-a4-layout`) must render `<a href>` links with proper locale prefix (`/`, `/zh/`, `/ja/`) and preserve `navigateToTool` SPA behavior (`src/ToolHome.test.tsx`).

## Review Focus

- **First-time OS Light Mode visitor**: If `localStorage` is empty, the inline `THEME_SCRIPT` in `entry-html.ts` must resolve `.light` pre-paint so there is no dark-to-light flash before `next-themes` hydrates.
- **Explicit user theme override**: When a user toggles the theme via `ToolHeader`, `localStorage` stores `"light"` or `"dark"` and overrides OS `prefers-color-scheme` on subsequent reloads.
- **Light Mode seamless hairline grid**: In `.light`, the Bento grid uses `1px` hairline gaps (`background: var(--border)`) without collapsing or clipping card focus rings (`:focus-visible`).
- **Narrow mobile & tablet wrapping**: On `< 60rem` and `< 40rem`, the 2+4 Bento grid must wrap cleanly (2-up or 1-up) with no horizontal overflow.
- **Honest capability representation**: `video-compress` and `id-photo` cards must not advertise MP4 output or background-color replacement.

---

### Task 1: System-First Theme Script, `ThemeProvider`, and Metadata

**Files:**
- Modify: `src/lib/theme.tsx`
- Modify: `src/lib/i18n/entry-html.ts`
- Modify: `src/lib/i18n/seo-content.ts` (and `vite.config.ts` if `#02071d` is hardcoded in PWA manifest)
- Test: `tests/theme-script-embed.test.mjs`, `tests/build-output.test.mjs`

**Interfaces:**
- Produces: `ThemeProvider` (`defaultTheme="system"`), `SURFACE_COLOR` (`dark: "oklch(14.5% 0.005 285)"`, `light: "oklch(98.5% 0.002 285)"`), pre-paint `THEME_SCRIPT` matching `prefers-color-scheme: light` when `localStorage` is unset.

- [ ] **Step 1: Update `tests/theme-script-embed.test.mjs` to assert `defaultTheme="system"` and `prefers-color-scheme: light` fallback**

Check `tests/theme-script-embed.test.mjs` lines 53-75 for the exact `defaultTheme="dark"` assertion, and update it to assert `defaultTheme="system"` in `src/lib/theme.tsx` and `prefers-color-scheme: light` handling in the 21 built HTML entries.

- [ ] **Step 2: Run the embed test to verify it fails against current code**

Run: `TSX_TSCONFIG_PATH=tsconfig.app.json node --import tsx --test tests/theme-script-embed.test.mjs`
Expected: FAIL because `src/lib/theme.tsx` still has `defaultTheme="dark"` and `entry-html.ts` defaults to `dark`.

- [ ] **Step 3: Update `src/lib/theme.tsx`, `src/lib/i18n/entry-html.ts`, and `themeColor` metadata**

1. In `src/lib/theme.tsx`: change `defaultTheme="dark"` to `defaultTheme="system"`, and update `SURFACE_COLOR` to `dark: "oklch(14.5% 0.005 285)"`, `light: "oklch(98.5% 0.002 285)"`.
2. In `src/lib/i18n/entry-html.ts`: update `THEME_SCRIPT` so when `localStorage.getItem("offline-tools-theme")` is not `"light"` or `"dark"`, it checks `window.matchMedia("(prefers-color-scheme: light)").matches ? "light" : "dark"` and applies that class to `document.documentElement`.
3. Search for `#02071d` across `src/lib/i18n/seo-content.ts`, `vite.config.ts`, and `tests/build-output.test.mjs`, and update `themeColor` / `theme_color` to `#0B0B0D`.

- [ ] **Step 4: Build and run `tests/theme-script-embed.test.mjs` + `tests/build-output.test.mjs`**

Run: `pnpm build && TSX_TSCONFIG_PATH=tsconfig.app.json node --import tsx --test tests/theme-script-embed.test.mjs tests/build-output.test.mjs`
Expected: PASS

- [ ] **Step 5: Commit**

```bash
git add src/lib/theme.tsx src/lib/i18n/entry-html.ts src/lib/i18n/seo-content.ts vite.config.ts tests/theme-script-embed.test.mjs tests/build-output.test.mjs
git commit -m "feat(theme): follow system preference by default and update theme-color"
```

---

### Task 2: Dual-Theme Design Tokens & Surface System

**Files:**
- Modify: `src/tokens.css`
- Modify: `src/index.css`
- Modify: `tests/contrast-embed.test.mjs`
- Modify: `design.md`
- Test: `tests/theme-tokens-embed.test.mjs`, `tests/contrast-embed.test.mjs`

**Interfaces:**
- Consumes: `SURFACE_COLOR` values from Task 1 (`oklch(14.5% 0.005 285)` dark, `oklch(98.5% 0.002 285)` light).
- Produces: Updated `--color-*`, `--radius-*` tokens in `src/tokens.css` and `:root, .dark` / `.light` semantic variables in `src/index.css`.

- [ ] **Step 1: Update `tests/contrast-embed.test.mjs` to allow per-theme `--primary-foreground` while enforcing `>= 4.5:1` per theme**

Inspect lines 91-125 of `tests/contrast-embed.test.mjs` and remove only the cross-theme equality assertion for `--primary-foreground` (keeping the `PAIRS` WCAG AA `4.5:1` check for both `.dark` and `.light`).

- [ ] **Step 2: Update `src/tokens.css` and `src/index.css` with Graphite Dark (`:root, .dark`) and Crisp Studio Light (`.light`) tokens**

1. In `src/tokens.css`: update `--color-paper` (`oklch(14.5% 0.005 285)`), `--color-paper-2` (`oklch(19% 0.006 285)`), `--color-paper-3` (`oklch(23% 0.007 285)`), `--color-ink` (`oklch(96% 0.004 285)`), `--color-muted` (`oklch(68% 0.01 285)`), `--color-rule` (`oklch(27% 0.008 285)`), `--color-signal` (`oklch(70% 0.19 42)`), `--color-signal-ink` (`oklch(14% 0.01 42)`), and `--radius-card: 10px`, `--radius-sm: 6px`, `--radius-md: 8px`, `--radius-lg: 10px`.
2. In `src/index.css`:
   - Update `:root,\n.dark { ... }` and `.light { ... }` with the new `oklch` palette (keeping all `SHADCN_TOKENS` present in both blocks, and `--radius: 0.5rem` in `:root`).
   - Replace any remaining `--primary-foreground` on `.resolution-badge` / `.timecode-badge` with `--stage-ink`.
3. Update `design.md` to match the new Graphite Dark + Linear Light system.

- [ ] **Step 3: Run token & contrast contract tests**

Run: `TSX_TSCONFIG_PATH=tsconfig.app.json node --import tsx --test tests/theme-tokens-embed.test.mjs tests/contrast-embed.test.mjs`
Expected: PASS (all `SHADCN_TOKENS` present, `oklch` count >= 40, all contrast pairs >= 4.5:1 in both themes).

- [ ] **Step 4: Commit**

```bash
git add src/tokens.css src/index.css tests/contrast-embed.test.mjs design.md
git commit -m "feat(ui): refresh design tokens to graphite dark and studio light"
```

---

### Task 3: Home Page Bento Directory (`ToolHome.tsx`) & Responsive Styles

**Files:**
- Modify: `src/ToolHome.tsx`
- Modify: `src/index.css` (add `.bento-grid`, `.bento-card`, `.bento-slice` styles for dark and `.light` hairline grid, and remove unused `.format-map` / `.home-notes` / `.home-proof` rules if no longer referenced)
- Modify: `src/ToolHome.test.tsx` (if needed, add assertions for the 6 Bento cards and honest capability labels; keep all existing locale/href assertions passing)
- Test: `src/ToolHome.test.tsx`, `tests/icp-footer-embed.test.mjs`, full `pnpm test`, `pnpm lint`

**Interfaces:**
- Consumes: `TOOL_ROUTES`, `toolHref`, `navigateToTool`, `toolLabelKey`, `useLocale`, `ToolHeader`, `LicenseFooter`, and the new CSS tokens from Task 2.
- Produces: 6-card Bento `ToolHome` component (`video-frame`, `image-compress` in row 1; `video-compress`, `id-photo`, `image-watermark`, `image-a4-layout` in row 2) with crisp inline SVG schematics and monospace capability slices.

- [ ] **Step 1: Add failing/verifying assertions in `src/ToolHome.test.tsx` for the Bento directory**

Add a test in `src/ToolHome.test.tsx` verifying:
- `ToolHome` renders `bento-grid` with all 6 tool cards and no isolated `home-hero__action` button.
- `video-compress` slice shows `WebM` (not `MP4` output), and `id-photo` shows `295×413` / `413×579`.

- [ ] **Step 2: Run `src/ToolHome.test.tsx` to verify the new test fails**

Run: `TSX_TSCONFIG_PATH=tsconfig.app.json node --import tsx --test src/ToolHome.test.tsx`
Expected: FAIL because `ToolHome.tsx` still renders `format-map` and `home-hero__action`.

- [ ] **Step 3: Refactor `src/ToolHome.tsx` and add `.bento-grid` / `.bento-card` styles in `src/index.css`**

1. In `src/ToolHome.tsx`:
   - Keep `ToolHeader` (`route="home"`), the concise hero heading (`home.titleLine1` + `home.titleLine2`), and `LicenseFooter`.
   - Remove `home-hero__action`, `home-notes`, and `home-proof`.
   - Render `<section id="tools" className="home-bento" aria-label={t("home.mapTitle")}>` containing:
     - Row 1 (`.bento-row--featured`, 2 columns on desktop): `video-frame` (timecode `00:14:08:12` + `24 FPS` + filmstrip SVG) and `image-compress` (`874 KB` -> `123 KB (-86%)` progress bar).
     - Row 2 (`.bento-row--standard`, 4 columns on desktop, 2 on tablet, 1 on mobile): `video-compress` (`MP4 / WebM → WebM`), `id-photo` (`295×413 · 413×579` + crop reticle SVG), `image-watermark` (diagonal hairline SVG), `image-a4-layout` (`210×297mm` 2×3 sheet SVG).
2. In `src/index.css`:
   - Style `.bento-card` in Dark Mode (`background: var(--card)`, `border: 1px solid var(--border)`, `border-radius: 10px`, subtle hover border + focus-visible ring).
   - Style `.light .bento-row` as a seamless `1px` hairline grid (`gap: 1px; background: var(--border); border: 1px solid var(--border); border-radius: 8px; overflow: hidden`) with `border-radius: 0` on `.light .bento-card`.

- [ ] **Step 4: Run full test suite and linter**

Run: `pnpm test && pnpm lint`
Expected: All unit, SSR, build-output, and embed contract tests PASS; `eslint` exits 0.

- [ ] **Step 5: Commit**

```bash
git add src/ToolHome.tsx src/index.css src/ToolHome.test.tsx
git commit -m "feat(home): replace format map with 6-card Bento directory"
```
