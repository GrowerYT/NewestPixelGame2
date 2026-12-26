export type PresencePhase = 'entering' | 'open' | 'exiting' | 'unmounted';

export interface PresenceInput<T> {
  isOpen: boolean;
  value: T | null | undefined;
}

export interface PresenceSnapshot<T> {
  mounted: boolean;
  phase: PresencePhase;
  renderedValue: T | null;
}

export function resolveEffectiveExitDurationMs(
  exitMs: number,
  reducedMotion: boolean
): number {
  const safeMs = Math.max(0, Math.round(exitMs));
  if (reducedMotion) {
    return Math.min(safeMs, 65);
  }
  return safeMs;
}

export function resolveEffectiveEnterDurationMs(
  enterMs: number,
  reducedMotion: boolean
): number {
  const safeMs = Math.max(0, Math.round(enterMs));
  if (reducedMotion) {
    return Math.min(safeMs, 65);
  }
  return safeMs;
}

export function isPresenceActive<T>(input: T | boolean | null | undefined): boolean {
  if (typeof input === 'boolean') return input;
  return input !== null && input !== undefined;
}

export function createInitialPresenceState<T>(
  active: boolean,
  value: T | null | undefined
): PresenceSnapshot<T> {
  if (active) {
    return {
      mounted: true,
      phase: 'entering',
      renderedValue: value ?? null,
    };
  }
  return {
    mounted: false,
    phase: 'unmounted',
    renderedValue: null,
  };
}

export function reducePresenceTransition<T>(
  prev: PresenceSnapshot<T>,
  nextActive: boolean,
  nextValue: T | null | undefined
): PresenceSnapshot<T> {
  if (nextActive) {
    return {
      mounted: true,
      phase: prev.mounted && prev.phase === 'open' ? 'open' : 'entering',
      renderedValue: nextValue !== undefined ? nextValue : prev.renderedValue,
    };
  }
  if (!prev.mounted || prev.phase === 'unmounted') {
    return {
      mounted: false,
      phase: 'unmounted',
      renderedValue: null,
    };
  }
  return {
    mounted: true,
    phase: 'exiting',
    // Preserve last truthy/non-null payload while exiting so UI doesn't flash empty
    renderedValue: prev.renderedValue,
  };
}

export function settlePresencePhase<T>(
  prev: PresenceSnapshot<T>,
  target: 'open' | 'unmounted'
): PresenceSnapshot<T> {
  if (target === 'open') {
    if (!prev.mounted || prev.phase === 'exiting' || prev.phase === 'unmounted') {
      return prev;
    }
    return {
      ...prev,
      phase: 'open',
    };
  }
  if (prev.phase !== 'exiting') {
    return prev;
  }
  return {
    mounted: false,
    phase: 'unmounted',
    renderedValue: null,
  };
}
