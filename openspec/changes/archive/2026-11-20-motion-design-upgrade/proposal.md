# Motion Design Upgrade (`motion-design-upgrade`)

## Why

Current interactions in `offline-tools` rely on instant DOM removal for queue items and minimal CSS transitions. Guided by the motion design philosophy from [dissolve](https://dissolve.rselmi.com/), destructive removals, batch clears, and UI state transitions should feel physically grounded, intentional, and restrained—without adding external runtime dependencies or breaking offline-first guarantees.

## What Changes

1. **Zero-Dependency Canvas 2D Dissolve Engine (`src/lib/motion/dissolve-core.ts`)**:
   - Framework-free Canvas 2D particle system capped at `4000` grains per burst (`grain: 3` px default) with `dust` (single-item removal) and `cascade` (container clear-all) presets.
   - Extracts visual color/thumbnail data directly from the target element (its `<img>` thumbnails and computed CSS surface/border/foreground tokens) so it runs 100% offline in a single `requestAnimationFrame` loop on a `pointer-events: none` overlay canvas.
2. **Centralized Motion Context (`src/lib/motion/motion-context.tsx`)**:
   - Provides `<MotionProvider>` at the app root (`OfflineToolsApp.tsx`) and `useDissolve()` / `useMotionPreference()` hooks.
   - Centralizes `prefers-reduced-motion: reduce`: when reduced motion is active, `dissolve()` skips Canvas 2D animation and resolves immediately so callers never implement ad-hoc fallbacks.
3. **Physical Endings in Image Tools (`ImageProcessor.tsx`, `A4ImageLayout.tsx`)**:
   - Individual item removal triggers a `dust` particle dissolve (`950 ms`) on the item row before revoking its Blob URL and removing it from state.
   - Container "Clear All" (confirmed via `Popconfirm`) triggers a single `cascade` burst (`1100 ms`) across the list container rather than chaining per-row animations.
4. **Restrained Entrances & Tactile Micro-Interactions (`src/index.css`, `button.tsx`, `popconfirm.tsx`)**:
   - Quiet entrance stagger capped at the first 5 visible list items (`40 ms` per step, max `160 ms` delay).
   - Crisp `active:scale-[0.985]` tactile press on `Button`, `tw-animate-css` open/close transitions on `Popconfirm`, and smooth `--ease-out` dropzone drag-over feedback.

## Scope & Risk

- **Risk Level**: Low (UI/Motion layer only; no auth, DB schema, public API, or worker codec changes).
- **Constraints**:
  - Must maintain 100% offline operation and zero new npm dependencies.
  - Must preserve all existing `tests/*-embed.test.mjs` contracts (contrast, a11y, confirmation focus, stable anchors, residual Chinese = 0).
  - Must respect `prefers-reduced-motion: reduce` centrally.
