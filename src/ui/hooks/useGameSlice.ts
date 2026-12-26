import { useRef, useSyncExternalStore } from 'react';
import {
  gameSession,
  shallowEqual,
  type GameBridgeSnapshot,
  type GameStore,
} from '@bridge/index.ts';

/**
 * Subscribes a React component to a single narrow slice of the framework-agnostic
 * `GameStore` via `useSyncExternalStore`. Shallow equality prevents re-renders when
 * unrelated slices (e.g., currencies vs. inventory vs. fishing) mutate.
 */
export function useGameSlice<S>(
  selector: (snapshot: GameBridgeSnapshot) => S,
  store: GameStore = gameSession.store,
  equals: (a: S, b: S) => boolean = shallowEqual
): S {
  const lastRef = useRef<{ initialized: boolean; value: S }>({
    initialized: false,
    value: undefined as unknown as S,
  });

  const getSelectedSnapshot = (): S => {
    const next = selector(store.getSnapshot());
    if (lastRef.current.initialized && equals(lastRef.current.value, next)) {
      return lastRef.current.value;
    }
    lastRef.current = { initialized: true, value: next };
    return next;
  };

  return useSyncExternalStore(store.subscribe, getSelectedSnapshot, getSelectedSnapshot);
}
