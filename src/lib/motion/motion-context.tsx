import {
  createContext,
  useCallback,
  useContext,
  useMemo,
  useRef,
  useSyncExternalStore,
  type ReactNode,
} from "react";
import {
  playDissolveOnCanvas,
  type DissolveOptions,
} from "./dissolve-core";

export interface MotionContextValue {
  reducedMotion: boolean;
  dissolve: (
    element: HTMLElement | null,
    options?: DissolveOptions,
  ) => Promise<void>;
}

const REDUCED_MOTION_QUERY = "(prefers-reduced-motion: reduce)";

const MotionContext = createContext<MotionContextValue | null>(null);

const fallbackActiveElements = new WeakSet<HTMLElement>();

function getPrefersReducedMotion(): boolean {
  if (
    typeof window === "undefined" ||
    typeof window.matchMedia !== "function"
  ) {
    return true;
  }
  return window.matchMedia(REDUCED_MOTION_QUERY).matches;
}

function subscribeReducedMotion(onStoreChange: () => void): () => void {
  if (
    typeof window === "undefined" ||
    typeof window.matchMedia !== "function"
  ) {
    return () => {};
  }
  const mediaQuery = window.matchMedia(REDUCED_MOTION_QUERY);
  mediaQuery.addEventListener("change", onStoreChange);
  return () => {
    mediaQuery.removeEventListener("change", onStoreChange);
  };
}

function getReducedMotionServerSnapshot(): boolean {
  return true;
}

async function runGuardedDissolve(
  element: HTMLElement | null,
  options: DissolveOptions | undefined,
  reducedMotion: boolean,
  activeSet: WeakSet<HTMLElement>,
): Promise<void> {
  if (reducedMotion || !element) {
    return;
  }
  if (activeSet.has(element)) {
    return;
  }

  activeSet.add(element);
  try {
    await playDissolveOnCanvas(element, options);
  } finally {
    activeSet.delete(element);
  }
}

/**
 * Centralized motion provider that tracks `prefers-reduced-motion: reduce`
 * and prevents concurrent duplicate dissolve bursts on the same element.
 */
export function MotionProvider({ children }: { children: ReactNode }) {
  const reducedMotion = useSyncExternalStore(
    subscribeReducedMotion,
    getPrefersReducedMotion,
    getReducedMotionServerSnapshot,
  );
  const activeElementsRef = useRef<WeakSet<HTMLElement>>(new WeakSet());

  const dissolve = useCallback(
    (element: HTMLElement | null, options?: DissolveOptions) =>
      runGuardedDissolve(
        element,
        options,
        reducedMotion,
        activeElementsRef.current,
      ),
    [reducedMotion],
  );

  const value = useMemo<MotionContextValue>(
    () => ({ reducedMotion, dissolve }),
    [reducedMotion, dissolve],
  );

  return (
    <MotionContext.Provider value={value}>{children}</MotionContext.Provider>
  );
}

/**
 * Returns the centralized `{ reducedMotion, dissolve }` API.
 * Safe to invoke without a mounted `<MotionProvider>` (e.g. in SSR tests).
 */
export function useDissolve(): MotionContextValue {
  const context = useContext(MotionContext);
  const systemReducedMotion = useSyncExternalStore(
    subscribeReducedMotion,
    getPrefersReducedMotion,
    getReducedMotionServerSnapshot,
  );

  const fallbackDissolve = useCallback(
    (element: HTMLElement | null, options?: DissolveOptions) =>
      runGuardedDissolve(
        element,
        options,
        systemReducedMotion,
        fallbackActiveElements,
      ),
    [systemReducedMotion],
  );

  const fallbackValue = useMemo<MotionContextValue>(
    () => ({
      reducedMotion: systemReducedMotion,
      dissolve: fallbackDissolve,
    }),
    [systemReducedMotion, fallbackDissolve],
  );

  return context ?? fallbackValue;
}

/**
 * Exposes the current reduced-motion preference (`{ reducedMotion }`).
 */
export function useMotionPreference(): { reducedMotion: boolean } {
  const context = useContext(MotionContext);
  const systemReducedMotion = useSyncExternalStore(
    subscribeReducedMotion,
    getPrefersReducedMotion,
    getReducedMotionServerSnapshot,
  );
  return {
    reducedMotion: context ? context.reducedMotion : systemReducedMotion,
  };
}
