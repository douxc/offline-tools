# Spec: Motion System (`motion-system`)

## ADDED Requirements

### Requirement: Bounded Canvas 2D Particle Dissolve Engine
The system SHALL provide a framework-free Canvas 2D dissolve engine (`src/lib/motion/dissolve-core.ts`) that slices a target element's visual bounds into grains capped at `4000` grains per burst and animates them in a single `requestAnimationFrame` loop.

#### Scenario: Adaptive grain grid respects maximum grain cap
- **WHEN** `computeGrainGrid(width, height, 3, 4000)` is called for a large container (e.g., `1200 x 1200`)
- **THEN** the computed `grainSize` increases automatically so `cols * rows <= 4000`

#### Scenario: SSR / headless safety
- **WHEN** `playDissolveOnCanvas` is called in an environment without `window` or `document` (or with a zero-sized element)
- **THEN** the returned Promise resolves immediately without throwing

### Requirement: Centralized Reduced-Motion Handling
`<MotionProvider>` and `useDissolve()` SHALL centrally honor `prefers-reduced-motion: reduce`.

#### Scenario: Reduced motion skips particle animation
- **WHEN** `prefers-reduced-motion: reduce` is active
- **THEN** `dissolve(element, options)` skips Canvas 2D particle rendering and resolves immediately

### Requirement: Physical Endings for Queue Removals & Clears
`ImageProcessor` and `A4ImageLayout` SHALL use `dust` (`950 ms`) for single-item removal and a single container-level `cascade` (`1100 ms`) for confirmed `clearAll` actions, revoking Blob URLs only after the dissolve completes.

#### Scenario: Single item removal uses dust preset
- **WHEN** the user clicks remove on an individual image item
- **THEN** the item is marked visually hidden while `dissolve(itemEl, { preset: "dust", duration: 950 })` runs, and its Blob URL is revoked and state removed upon completion

#### Scenario: Clear all uses single cascade burst
- **WHEN** the user confirms `clearAll` via `Popconfirm`
- **THEN** a single `dissolve(listEl, { preset: "cascade", duration: 1100 })` runs on the list container instead of per-row bursts

### Requirement: Tactile Micro-Interactions & Quiet Entrances
Shared UI primitives (`Button`, `Popconfirm`) and list items SHALL use `--ease-out` transitions (`120–240 ms`), and list entrances SHALL stagger at most the first 5 items (`40 ms` per step).
