# Design: Motion Design Upgrade

## Design Philosophy (Extracted from `dissolve.rselmi.com`)

1. **Physical Endings & Spatial Meaning**:
   - Removals and clears get a tangible physical ending matched to user intent: `dust` for light/reversible single-item removal, `cascade` for clearing an entire list container.
2. **Restraint & User Intent**:
   - One effect per user action, triggered strictly by user intent—never on scroll or on a timer.
   - Never chain simultaneous exits across rows; use a single `cascade` burst on the container.
   - Quiet entrances: stagger at most the first 5 visible items (`index * 40 ms`, capped at `160 ms`).
3. **Timing Sweet Spot**:
   - Particle exits run `950–1100 ms` (slightly faster than entrances, within the `0.9–1.8 s` sweet spot).
   - Micro-interactions (button press, popconfirm open/close, dropzone drag-over) run `120–220 ms` using `--ease-out: cubic-bezier(0.16, 1, 0.3, 1)`.
4. **Centralized Reduced Motion**:
   - `<MotionProvider>` tracks `window.matchMedia("(prefers-reduced-motion: reduce)")`. When reduced motion is enabled, `dissolve()` resolves immediately on the next microtask without spawning particles.

## Architecture

### 1. `src/lib/motion/dissolve-core.ts` (Pure TypeScript + Canvas 2D)
- **Exports**:
  - `DissolvePreset = "dust" | "cascade"`
  - `DissolveOptions`: `{ preset?: DissolvePreset; duration?: number; grainSize?: number; maxGrains?: number }`
  - `GrainSample`: `{ x: number; y: number; size: number; color: string; vx: number; vy: number; delay: number; life: number }`
  - `computeGrainGrid(width, height, grainSize, maxGrains)`: Pure function computing adaptive grain size (`Math.max(grainSize, Math.ceil(Math.sqrt((width * height) / maxGrains)))`) and grid dimensions so total grains never exceed `maxGrains` (default `4000`).
  - `buildDustGrains(...)` / `buildCascadeGrains(...)`: Pure functions generating initial grain positions, velocities, and stagger delays (`0` to `0.35` normalized time for `dust`, top-to-bottom row wave `0` to `0.45` for `cascade`).
  - `playDissolveOnCanvas(element: HTMLElement, options?: DissolveOptions): Promise<void>`:
    - Measures `element.getBoundingClientRect()`. If zero-sized or `document` is unavailable (SSR/test), resolves immediately.
    - Creates/reuses a fixed full-viewport `<canvas>` overlay (`pointer-events: none`, `z-index: 9999`) scaled by `window.devicePixelRatio`.
    - Samples colors from `element` (drawing any loaded `<img>` children onto a small offscreen canvas to sample pixel colors, falling back to computed `backgroundColor` / `borderColor` / `color`).
    - Runs a single `requestAnimationFrame` loop advancing each grain with subtle drag/drift and alpha fade until `elapsed >= duration`, then cleans up the overlay if no other burst is active.

### 2. `src/lib/motion/motion-context.tsx` (React Context & Hook)
- `<MotionProvider>`:
  - Subscribes to `matchMedia("(prefers-reduced-motion: reduce)")`.
  - Provides `{ reducedMotion: boolean, dissolve: (el: HTMLElement | null, opts?: DissolveOptions) => Promise<void> }`.
- `useDissolve()`:
  - Safe to call even without `<MotionProvider>` (e.g., in isolated SSR component tests) — defaults to `reducedMotion: true` when `window` is undefined, or falls back to `playDissolveOnCanvas` when `window` exists and reduced motion is false.
  - Prevents double-triggering on the same element via a `WeakSet<HTMLElement>` guard.

### 3. Integration Points
- `src/OfflineToolsApp.tsx`: Wrap root output in `<MotionProvider>`.
- `src/tools/image-processor/ImageProcessor.tsx`:
  - Add `listRef` on `.image-list` and per-item refs (or `Map<string, HTMLElement>`) on `.image-list-item`.
  - Track `dissolvingIds: Set<string>` and `isClearing: boolean` so items hide cleanly (`opacity: 0; pointer-events: none`) while their Canvas 2D snapshot dissolves, then revoke Blob URLs and remove from state after `await dissolve(...)`.
- `src/tools/image-a4-layout/A4ImageLayout.tsx`:
  - Same pattern for `removeItem` (`dust`) and `clearAll` (`cascade`) on the `.a4-queue-list` container.
- `src/components/ui/button.tsx` & `src/components/ui/popconfirm.tsx` & `src/index.css`:
  - `Button`: `active:scale-[0.985]` tactile press.
  - `Popconfirm`: `tw-animate-css` open/close animations (`animate-in fade-in-0 zoom-in-95` / `animate-out fade-out-0 zoom-out-95`).
  - `src/index.css`: `.motion-item-enter` (staggered by `min(index, 4) * 40ms`, `240ms`, `--ease-out`), `.dropzone-active` smooth border/background transition, and `.dissolving-target` (`opacity: 0; pointer-events: none;`).

## Verification Strategy
- Unit tests (`src/lib/motion/dissolve-core.test.ts`) verifying:
  - `computeGrainGrid` never exceeds `maxGrains` (4000) and adapts grain size for large containers.
  - `buildDustGrains` and `buildCascadeGrains` produce deterministic, bounded grain counts, delays, and velocities.
  - `playDissolveOnCanvas` resolves cleanly in SSR/Node environments without DOM/canvas.
- Existing test suite (`./node_modules/.bin/tsc -b --noEmit`, `./node_modules/.bin/eslint . --ignore-pattern dist`, unit tests, and contract tests).
