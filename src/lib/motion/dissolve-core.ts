export type DissolvePreset = "dust" | "cascade";

export interface DissolveOptions {
  preset?: DissolvePreset;
  duration?: number;
  grainSize?: number;
  maxGrains?: number;
}

export interface GrainSample {
  x: number;
  y: number;
  size: number;
  color: string;
  vx: number;
  vy: number;
  delay: number;
  life: number;
}

export interface GrainGrid {
  grainSize: number;
  cols: number;
  rows: number;
}

export interface GrainBuilderInput {
  left?: number;
  top?: number;
  width: number;
  height: number;
  grainSize?: number;
  maxGrains?: number;
  getColor?: (
    col: number,
    row: number,
    cols: number,
    rows: number,
  ) => string | null;
  random?: () => number;
}

const DEFAULT_GRAIN_SIZE = 3;
const DEFAULT_MAX_GRAINS = 4000;
const DEFAULT_DUST_DURATION = 950;
const DEFAULT_CASCADE_DURATION = 1100;
const DEFAULT_FALLBACK_COLOR = "rgba(148, 163, 184, 0.85)";
const OVERLAY_Z_INDEX = "9999";

/**
 * Deterministic Mulberry32 PRNG for reproducible grain distributions.
 */
function createSeededRandom(seed = 0x5f3759df): () => number {
  let state = seed >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/**
 * Computes an adaptive square grain size and grid dimensions so that
 * `cols * rows <= maxGrains` regardless of container dimensions.
 */
export function computeGrainGrid(
  width: number,
  height: number,
  grainSize = DEFAULT_GRAIN_SIZE,
  maxGrains = DEFAULT_MAX_GRAINS,
): GrainGrid {
  const safeBase = Math.max(1, Math.floor(grainSize));
  const cap = Math.max(1, Math.floor(maxGrains));

  if (
    !Number.isFinite(width) ||
    !Number.isFinite(height) ||
    width <= 0 ||
    height <= 0
  ) {
    return { grainSize: safeBase, cols: 0, rows: 0 };
  }

  let size = Math.max(
    safeBase,
    Math.ceil(Math.sqrt((width * height) / cap)),
  );
  let cols = Math.ceil(width / size);
  let rows = Math.ceil(height / size);

  while (cols * rows > cap) {
    size += 1;
    cols = Math.ceil(width / size);
    rows = Math.ceil(height / size);
  }

  return { grainSize: size, cols, rows };
}

function buildGrains(
  input: GrainBuilderInput,
  preset: DissolvePreset,
): GrainSample[] {
  const {
    left = 0,
    top = 0,
    width,
    height,
    grainSize = DEFAULT_GRAIN_SIZE,
    maxGrains = DEFAULT_MAX_GRAINS,
    getColor,
    random = createSeededRandom(),
  } = input;

  const grid = computeGrainGrid(width, height, grainSize, maxGrains);
  if (grid.cols === 0 || grid.rows === 0) {
    return [];
  }

  const grains: GrainSample[] = [];
  const colDenom = Math.max(1, grid.cols - 1);
  const rowDenom = Math.max(1, grid.rows - 1);

  for (let row = 0; row < grid.rows; row += 1) {
    const rowRatio = grid.rows > 1 ? row / rowDenom : 0;

    for (let col = 0; col < grid.cols; col += 1) {
      const color = getColor
        ? getColor(col, row, grid.cols, grid.rows)
        : DEFAULT_FALLBACK_COLOR;

      if (color === null) {
        continue;
      }

      const r1 = random();
      const r2 = random();
      const r3 = random();
      const colRatio = grid.cols > 1 ? col / colDenom : 0;

      let delay: number;
      let vx: number;
      let vy: number;

      if (preset === "cascade") {
        // Top-to-bottom row wave bounded to [0, 0.45]
        delay = Math.min(0.45, Math.max(0, rowRatio * 0.38 + r1 * 0.07));
        vx = (r2 - 0.5) * 36;
        vy = 32 + r3 * 64;
      } else {
        // Gentle lateral/random scatter bounded to [0, 0.35]
        delay = Math.min(0.35, Math.max(0, colRatio * 0.14 + r1 * 0.21));
        vx = (r2 - 0.5) * 56;
        vy = -(12 + r3 * 44);
      }

      const maxLife = Math.max(0.2, 1 - delay);
      const life = Math.max(0.2, Math.min(maxLife, maxLife * (0.78 + r1 * 0.22)));

      grains.push({
        x: left + col * grid.grainSize,
        y: top + row * grid.grainSize,
        size: grid.grainSize,
        color,
        vx,
        vy,
        delay,
        life,
      });
    }
  }

  return grains;
}

/**
 * Generates particle samples for the `dust` preset (light upward drift,
 * normalized stagger delays in [0, 0.35]).
 */
export function buildDustGrains(input: GrainBuilderInput): GrainSample[] {
  return buildGrains(input, "dust");
}

/**
 * Generates particle samples for the `cascade` preset (top-to-bottom wave,
 * normalized stagger delays in [0, 0.45], downward collapse drift).
 */
export function buildCascadeGrains(input: GrainBuilderInput): GrainSample[] {
  return buildGrains(input, "cascade");
}

interface ActiveBurst {
  grains: GrainSample[];
  startTime: number;
  duration: number;
  resolve: () => void;
}

let overlayCanvas: HTMLCanvasElement | null = null;
let overlayCtx: CanvasRenderingContext2D | null = null;
let rafId: number | null = null;
const activeBursts: ActiveBurst[] = [];

function isTransparentColor(color: string | undefined | null): boolean {
  if (!color) return true;
  const normalized = color.trim().toLowerCase();
  return (
    normalized === "" ||
    normalized === "transparent" ||
    normalized === "rgba(0, 0, 0, 0)"
  );
}

function sampleElementPixels(
  element: HTMLElement,
  rect: DOMRect,
  cols: number,
  rows: number,
): Uint8ClampedArray | null {
  if (cols <= 0 || rows <= 0 || rect.width <= 0 || rect.height <= 0) {
    return null;
  }

  const images: HTMLImageElement[] = [];
  if (element.tagName === "IMG") {
    images.push(element as HTMLImageElement);
  }
  if (typeof element.querySelectorAll === "function") {
    const childImages = element.querySelectorAll("img");
    for (let i = 0; i < childImages.length; i += 1) {
      images.push(childImages[i]);
    }
  }

  const loadedImages = images.filter(
    (img) => img.complete && img.naturalWidth > 0 && img.naturalHeight > 0,
  );
  if (loadedImages.length === 0) {
    return null;
  }

  try {
    const offscreen = document.createElement("canvas");
    offscreen.width = cols;
    offscreen.height = rows;
    const ctx = offscreen.getContext("2d");
    if (!ctx) {
      return null;
    }

    const scaleX = cols / rect.width;
    const scaleY = rows / rect.height;

    for (const img of loadedImages) {
      const imgRect = img.getBoundingClientRect();
      if (imgRect.width <= 0 || imgRect.height <= 0) continue;
      const dx = (imgRect.left - rect.left) * scaleX;
      const dy = (imgRect.top - rect.top) * scaleY;
      const dw = imgRect.width * scaleX;
      const dh = imgRect.height * scaleY;
      ctx.drawImage(img, dx, dy, dw, dh);
    }

    return ctx.getImageData(0, 0, cols, rows).data;
  } catch {
    return null;
  }
}

function createElementColorSampler(
  element: HTMLElement,
  rect: DOMRect,
  cols: number,
  rows: number,
): (col: number, row: number, cols: number, rows: number) => string {
  const styles =
    typeof window.getComputedStyle === "function"
      ? window.getComputedStyle(element)
      : null;

  const bgColor =
    styles && !isTransparentColor(styles.backgroundColor)
      ? styles.backgroundColor
      : null;
  const borderColor =
    styles && !isTransparentColor(styles.borderTopColor)
      ? styles.borderTopColor
      : null;
  const textColor =
    styles && !isTransparentColor(styles.color) ? styles.color : null;

  const pixelData = sampleElementPixels(element, rect, cols, rows);

  return (col, row, totalCols, totalRows) => {
    if (pixelData) {
      const idx = (row * totalCols + col) * 4;
      const a = pixelData[idx + 3];
      if (a > 12) {
        const r = pixelData[idx];
        const g = pixelData[idx + 1];
        const b = pixelData[idx + 2];
        return `rgba(${r}, ${g}, ${b}, ${(a / 255).toFixed(3)})`;
      }
    }

    const isEdge =
      col === 0 || row === 0 || col === totalCols - 1 || row === totalRows - 1;
    if (isEdge && borderColor) {
      return borderColor;
    }
    if (bgColor) {
      return bgColor;
    }
    if (textColor) {
      return textColor;
    }
    return DEFAULT_FALLBACK_COLOR;
  };
}

function ensureOverlayCanvas(): {
  canvas: HTMLCanvasElement;
  ctx: CanvasRenderingContext2D;
} | null {
  if (!document.body) {
    return null;
  }

  if (!overlayCanvas) {
    const canvas = document.createElement("canvas");
    canvas.setAttribute("aria-hidden", "true");
    canvas.style.position = "fixed";
    canvas.style.inset = "0";
    canvas.style.width = "100vw";
    canvas.style.height = "100vh";
    canvas.style.pointerEvents = "none";
    canvas.style.zIndex = OVERLAY_Z_INDEX;
    document.body.appendChild(canvas);
    overlayCanvas = canvas;
    overlayCtx = canvas.getContext("2d");
  }

  if (!overlayCtx) {
    teardownOverlayCanvas();
    return null;
  }

  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  const vw = window.innerWidth || document.documentElement?.clientWidth || 1;
  const vh = window.innerHeight || document.documentElement?.clientHeight || 1;
  const targetWidth = Math.max(1, Math.round(vw * dpr));
  const targetHeight = Math.max(1, Math.round(vh * dpr));

  if (
    overlayCanvas.width !== targetWidth ||
    overlayCanvas.height !== targetHeight
  ) {
    overlayCanvas.width = targetWidth;
    overlayCanvas.height = targetHeight;
  }

  overlayCtx.setTransform(dpr, 0, 0, dpr, 0, 0);

  return { canvas: overlayCanvas, ctx: overlayCtx };
}

function teardownOverlayCanvas(): void {
  if (rafId !== null && typeof window !== "undefined") {
    window.cancelAnimationFrame?.(rafId);
  }
  rafId = null;

  if (overlayCanvas && overlayCanvas.parentNode) {
    overlayCanvas.parentNode.removeChild(overlayCanvas);
  }
  overlayCanvas = null;
  overlayCtx = null;
}

function tickBursts(now: number): void {
  if (!overlayCanvas || !overlayCtx) {
    while (activeBursts.length > 0) {
      activeBursts.pop()?.resolve();
    }
    rafId = null;
    return;
  }

  const vw = window.innerWidth || document.documentElement?.clientWidth || 1;
  const vh = window.innerHeight || document.documentElement?.clientHeight || 1;
  overlayCtx.clearRect(0, 0, vw, vh);

  for (let i = activeBursts.length - 1; i >= 0; i -= 1) {
    const burst = activeBursts[i];
    const elapsed = now - burst.startTime;
    const progress = Math.min(1, Math.max(0, elapsed / burst.duration));

    for (let g = 0; g < burst.grains.length; g += 1) {
      const grain = burst.grains[g];

      if (progress < grain.delay) {
        overlayCtx.globalAlpha = 1;
        overlayCtx.fillStyle = grain.color;
        overlayCtx.fillRect(grain.x, grain.y, grain.size, grain.size);
        continue;
      }

      const localProgress = (progress - grain.delay) / grain.life;
      if (localProgress >= 1) {
        continue;
      }

      const drift = localProgress * (1 - 0.3 * localProgress);
      const px = grain.x + grain.vx * drift;
      const py = grain.y + grain.vy * drift;
      const alpha = Math.max(0, 1 - localProgress * localProgress);

      overlayCtx.globalAlpha = alpha;
      overlayCtx.fillStyle = grain.color;
      overlayCtx.fillRect(px, py, grain.size, grain.size);
    }

    if (elapsed >= burst.duration) {
      activeBursts.splice(i, 1);
      burst.resolve();
    }
  }

  overlayCtx.globalAlpha = 1;

  if (activeBursts.length > 0) {
    rafId = window.requestAnimationFrame(tickBursts);
  } else {
    teardownOverlayCanvas();
  }
}

/**
 * Samples visual pixels/styles from `element` and animates a bounded Canvas 2D
 * particle dissolve on a fixed `pointer-events: none` viewport overlay.
 * Resolves immediately in SSR/headless environments or for zero-sized elements.
 */
export function playDissolveOnCanvas(
  element: HTMLElement | null,
  options: DissolveOptions = {},
): Promise<void> {
  if (
    typeof window === "undefined" ||
    typeof document === "undefined" ||
    !element ||
    typeof element.getBoundingClientRect !== "function" ||
    typeof window.requestAnimationFrame !== "function"
  ) {
    return Promise.resolve();
  }

  const rect = element.getBoundingClientRect();
  if (rect.width <= 0 || rect.height <= 0) {
    return Promise.resolve();
  }

  const preset: DissolvePreset = options.preset ?? "dust";
  const defaultDuration =
    preset === "cascade" ? DEFAULT_CASCADE_DURATION : DEFAULT_DUST_DURATION;
  if (options.duration !== undefined && options.duration <= 0) {
    return Promise.resolve();
  }
  const duration = Math.max(1, options.duration ?? defaultDuration);
  const grainSize = options.grainSize ?? DEFAULT_GRAIN_SIZE;
  const maxGrains = options.maxGrains ?? DEFAULT_MAX_GRAINS;

  const grid = computeGrainGrid(rect.width, rect.height, grainSize, maxGrains);
  if (grid.cols === 0 || grid.rows === 0) {
    return Promise.resolve();
  }

  const overlay = ensureOverlayCanvas();
  if (!overlay) {
    return Promise.resolve();
  }

  const getColor = createElementColorSampler(element, rect, grid.cols, grid.rows);
  const seed = Math.floor((performance.now?.() ?? Date.now()) * 1000) >>> 0;
  const random = createSeededRandom(seed);

  const builderInput: GrainBuilderInput = {
    left: rect.left,
    top: rect.top,
    width: rect.width,
    height: rect.height,
    grainSize: grid.grainSize,
    maxGrains,
    getColor,
    random,
  };

  const grains =
    preset === "cascade"
      ? buildCascadeGrains(builderInput)
      : buildDustGrains(builderInput);

  if (grains.length === 0) {
    if (activeBursts.length === 0) {
      teardownOverlayCanvas();
    }
    return Promise.resolve();
  }

  return new Promise<void>((resolve) => {
    const startTime =
      typeof performance !== "undefined" && typeof performance.now === "function"
        ? performance.now()
        : Date.now();

    activeBursts.push({
      grains,
      startTime,
      duration,
      resolve,
    });

    if (rafId === null) {
      rafId = window.requestAnimationFrame(tickBursts);
    }
  });
}
