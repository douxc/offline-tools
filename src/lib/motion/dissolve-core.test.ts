import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { createElement } from "react";
import { renderToString } from "react-dom/server";
import {
  buildCascadeGrains,
  buildDustGrains,
  computeGrainGrid,
  playDissolveOnCanvas,
} from "./dissolve-core";
import {
  MotionProvider,
  useDissolve,
  useMotionPreference,
} from "./motion-context";

describe("computeGrainGrid", () => {
  it("preserves requested grainSize when grain count fits within maxGrains", () => {
    const grid = computeGrainGrid(120, 60, 3, 4000);
    assert.equal(grid.grainSize, 3);
    assert.equal(grid.cols, 40);
    assert.equal(grid.rows, 20);
    assert.ok(grid.cols * grid.rows <= 4000);
  });

  it("adapts grainSize upward for large containers so cols * rows <= maxGrains", () => {
    const grid = computeGrainGrid(1200, 1200, 3, 4000);
    assert.ok(grid.grainSize > 3);
    assert.ok(grid.cols * grid.rows <= 4000);
    assert.ok(grid.cols > 0 && grid.rows > 0);
  });

  it("enforces maxGrains even on awkward aspect ratios where ceil could overshoot", () => {
    for (const [width, height, cap] of [
      [1200, 1200, 4000],
      [1920, 1080, 4000],
      [800, 600, 250],
      [333, 777, 100],
    ]) {
      const grid = computeGrainGrid(width, height, 3, cap);
      assert.ok(
        grid.cols * grid.rows <= cap,
        `expected ${grid.cols} * ${grid.rows} <= ${cap}`,
      );
    }
  });

  it("returns zero grid dimensions for zero or negative sizes", () => {
    assert.deepEqual(computeGrainGrid(0, 100, 3, 4000), {
      grainSize: 3,
      cols: 0,
      rows: 0,
    });
    assert.deepEqual(computeGrainGrid(100, -10, 4, 4000), {
      grainSize: 4,
      cols: 0,
      rows: 0,
    });
  });
});

describe("buildDustGrains", () => {
  it("generates bounded grains with delays in [0, 0.35] and upward drift", () => {
    const grains = buildDustGrains({
      left: 10,
      top: 20,
      width: 300,
      height: 120,
      grainSize: 3,
      maxGrains: 200,
    });

    assert.ok(grains.length > 0);
    assert.ok(grains.length <= 200);

    for (const grain of grains) {
      assert.ok(grain.x >= 10 && grain.x < 310);
      assert.ok(grain.y >= 20 && grain.y < 140);
      assert.ok(grain.size >= 3);
      assert.ok(typeof grain.color === "string" && grain.color.length > 0);
      assert.ok(grain.delay >= 0 && grain.delay <= 0.35);
      assert.ok(grain.life > 0 && grain.delay + grain.life <= 1.000001);
      assert.ok(grain.vy < 0, `expected upward drift vy < 0, got ${grain.vy}`);
    }
  });

  it("returns deterministic output for identical inputs", () => {
    const first = buildDustGrains({
      left: 0,
      top: 0,
      width: 120,
      height: 60,
    });
    const second = buildDustGrains({
      left: 0,
      top: 0,
      width: 120,
      height: 60,
    });
    assert.deepEqual(first, second);
  });

  it("returns empty array for zero-sized bounds", () => {
    assert.deepEqual(
      buildDustGrains({ left: 0, top: 0, width: 0, height: 100 }),
      [],
    );
  });
});

describe("buildCascadeGrains", () => {
  it("generates bounded grains with top-to-bottom delay wave in [0, 0.45]", () => {
    const grains = buildCascadeGrains({
      left: 0,
      top: 0,
      width: 240,
      height: 360,
      grainSize: 6,
      maxGrains: 500,
    });

    assert.ok(grains.length > 0);
    assert.ok(grains.length <= 500);

    let topDelaySum = 0;
    let topCount = 0;
    let bottomDelaySum = 0;
    let bottomCount = 0;

    for (const grain of grains) {
      assert.ok(grain.delay >= 0 && grain.delay <= 0.45);
      assert.ok(grain.life > 0 && grain.delay + grain.life <= 1.000001);
      assert.ok(
        grain.vy > 0,
        `expected downward collapse vy > 0, got ${grain.vy}`,
      );
      if (grain.y < 60) {
        topDelaySum += grain.delay;
        topCount += 1;
      } else if (grain.y > 300) {
        bottomDelaySum += grain.delay;
        bottomCount += 1;
      }
    }

    assert.ok(topCount > 0 && bottomCount > 0);
    assert.ok(
      bottomDelaySum / bottomCount > topDelaySum / topCount,
      "expected bottom grains to have later average delay than top grains",
    );
  });
});

describe("playDissolveOnCanvas", () => {
  it("resolves immediately in SSR / Node without window or document", async () => {
    await playDissolveOnCanvas(null);
    await playDissolveOnCanvas({} as HTMLElement, {
      preset: "dust",
      duration: 950,
    });
  });

  it("resolves immediately for zero-sized elements even when window/document exist", async () => {
    const originalWindow = globalThis.window;
    const originalDocument = globalThis.document;
    let canvasCreated = false;

    try {
      Object.defineProperty(globalThis, "window", {
        configurable: true,
        value: {
          devicePixelRatio: 1,
          getComputedStyle: () => ({
            backgroundColor: "rgb(15, 23, 42)",
            borderTopColor: "rgb(51, 65, 85)",
            color: "rgb(248, 250, 252)",
          }),
        },
      });
      Object.defineProperty(globalThis, "document", {
        configurable: true,
        value: {
          createElement: () => {
            canvasCreated = true;
            return {};
          },
        },
      });

      const zeroElement = {
        getBoundingClientRect: () => ({
          left: 0,
          top: 0,
          width: 0,
          height: 0,
          right: 0,
          bottom: 0,
        }),
      } as unknown as HTMLElement;

      await playDissolveOnCanvas(zeroElement, { preset: "cascade" });
      assert.equal(canvasCreated, false);
    } finally {
      Object.defineProperty(globalThis, "window", {
        configurable: true,
        value: originalWindow,
      });
      Object.defineProperty(globalThis, "document", {
        configurable: true,
        value: originalDocument,
      });
    }
  });

  it("mounts a fixed pointer-events:none overlay canvas, animates via rAF, and cleans up", async () => {
    const originalWindow = globalThis.window;
    const originalDocument = globalThis.document;
    const originalPerformance = globalThis.performance;

    let nowMs = 1000;
    const rafQueue: Array<(time: number) => void> = [];
    const appended: unknown[] = [];
    let removed = false;
    let fillRectCount = 0;

    const fakeCanvas = {
      width: 0,
      height: 0,
      style: {} as Record<string, string>,
      parentNode: null as { removeChild: (node: unknown) => void } | null,
      setAttribute: () => {},
      getContext: () => ({
        setTransform: () => {},
        clearRect: () => {},
        fillRect: () => {
          fillRectCount += 1;
        },
        globalAlpha: 1,
        fillStyle: "",
      }),
    };

    const fakeBody = {
      appendChild: (node: typeof fakeCanvas) => {
        node.parentNode = fakeBody;
        appended.push(node);
      },
      removeChild: () => {
        fakeCanvas.parentNode = null;
        removed = true;
      },
    };

    try {
      Object.defineProperty(globalThis, "performance", {
        configurable: true,
        value: { now: () => nowMs },
      });
      Object.defineProperty(globalThis, "window", {
        configurable: true,
        value: {
          devicePixelRatio: 2,
          innerWidth: 800,
          innerHeight: 600,
          getComputedStyle: () => ({
            backgroundColor: "rgb(30, 41, 59)",
            borderTopColor: "rgb(71, 85, 105)",
            color: "rgb(248, 250, 252)",
          }),
          requestAnimationFrame: (cb: (time: number) => void) => {
            rafQueue.push(cb);
            return rafQueue.length;
          },
          cancelAnimationFrame: () => {},
        },
      });
      Object.defineProperty(globalThis, "document", {
        configurable: true,
        value: {
          body: fakeBody,
          documentElement: { clientWidth: 800, clientHeight: 600 },
          createElement: () => fakeCanvas,
        },
      });

      const targetElement = {
        tagName: "DIV",
        getBoundingClientRect: () => ({
          left: 20,
          top: 30,
          width: 60,
          height: 30,
          right: 80,
          bottom: 60,
        }),
        querySelectorAll: () => [],
      } as unknown as HTMLElement;

      const promise = playDissolveOnCanvas(targetElement, {
        preset: "dust",
        duration: 100,
        grainSize: 6,
      });

      assert.equal(appended.length, 1);
      assert.equal(fakeCanvas.style.position, "fixed");
      assert.equal(fakeCanvas.style.pointerEvents, "none");
      assert.equal(rafQueue.length, 1);

      // Step halfway through the animation
      nowMs = 1050;
      rafQueue.shift()?.(nowMs);
      assert.ok(fillRectCount > 0);
      assert.equal(removed, false);
      assert.equal(rafQueue.length, 1);

      // Complete the animation
      nowMs = 1120;
      rafQueue.shift()?.(nowMs);
      await promise;
      assert.equal(removed, true);
      assert.equal(rafQueue.length, 0);
    } finally {
      Object.defineProperty(globalThis, "performance", {
        configurable: true,
        value: originalPerformance,
      });
      Object.defineProperty(globalThis, "window", {
        configurable: true,
        value: originalWindow,
      });
      Object.defineProperty(globalThis, "document", {
        configurable: true,
        value: originalDocument,
      });
    }
  });
});

describe("MotionProvider & hooks in SSR", () => {
  function Probe() {
    const { reducedMotion, dissolve } = useDissolve();
    const pref = useMotionPreference();
    return createElement(
      "div",
      {
        "data-reduced": String(reducedMotion),
        "data-pref": String(pref.reducedMotion),
        "data-has-dissolve": String(typeof dissolve === "function"),
      },
      "probe",
    );
  }

  it("works safely without MotionProvider and defaults reducedMotion to true in SSR", () => {
    const html = renderToString(createElement(Probe));
    assert.match(html, /data-reduced="true"/);
    assert.match(html, /data-pref="true"/);
    assert.match(html, /data-has-dissolve="true"/);
  });

  it("renders children inside MotionProvider cleanly in SSR", () => {
    const html = renderToString(
      createElement(MotionProvider, null, createElement(Probe)),
    );
    assert.match(html, /data-reduced="true"/);
    assert.match(html, /data-pref="true"/);
    assert.match(html, /probe/);
  });
});
