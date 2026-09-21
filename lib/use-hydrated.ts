"use client";

import { useSyncExternalStore } from "react";

// Never resubscribes — the value flips exactly once, when React hydrates.
const subscribe = () => () => {};
const getSnapshot = () => true;
const getServerSnapshot = () => false;

/**
 * True once the component has hydrated on the client, false during SSR and the
 * first client render.
 *
 * Preferred over the `useState(false)` + `useEffect(() => setMounted(true))`
 * idiom: that pattern schedules a second render pass through an effect, which
 * React flags (react-hooks/set-state-in-effect) because it cascades. This
 * reads the same information as an external store, which is what it is.
 */
export function useHydrated(): boolean {
  return useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);
}
