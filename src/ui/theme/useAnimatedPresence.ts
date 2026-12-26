import { useEffect, useRef, useState } from 'react';
import { isEffectiveReducedMotion } from '@client/rendering/postfx/qualityConfig.ts';
import {
  createInitialPresenceState,
  isPresenceActive,
  reducePresenceTransition,
  resolveEffectiveEnterDurationMs,
  resolveEffectiveExitDurationMs,
  settlePresencePhase,
  type PresencePhase,
  type PresenceSnapshot,
} from '@ui/theme/animatedPresenceCore.ts';

export type { PresencePhase };

export interface UseAnimatedPresenceOptions<T> {
  /** Override boolean open condition while still capturing `value` */
  isOpen?: boolean;
  /** Exit animation duration in ms before unmounting (default 145) */
  exitMs?: number;
  /** Enter settle duration in ms before switching 'entering' -> 'open' (default 180) */
  enterMs?: number;
  /** Explicit reduced motion override (defaults to document/settings flag) */
  reducedMotion?: boolean;
  /** Optional key extractor to replay entering pulse when switching between items */
  keyOf?: (val: T | null | undefined) => string | number | null | undefined;
}

export interface AnimatedPresenceResult<T> {
  mounted: boolean;
  isExiting: boolean;
  isEntering: boolean;
  phase: PresencePhase;
  renderedValue: T | null;
}

export function useAnimatedPresence<T>(
  value: T | null | undefined,
  options?: UseAnimatedPresenceOptions<T>
): AnimatedPresenceResult<T> {
  const active =
    options?.isOpen !== undefined ? options.isOpen : isPresenceActive(value);
  const exitMs = options?.exitMs ?? 145;
  const enterMs = options?.enterMs ?? 180;
  const reducedMotion = options?.reducedMotion ?? isEffectiveReducedMotion();

  const [snapshot, setSnapshot] = useState<PresenceSnapshot<T>>(() =>
    createInitialPresenceState(active, value)
  );
  const timerRef = useRef<number | null>(null);
  const prevActiveRef = useRef<boolean>(active);
  const prevKeyRef = useRef<string | number | null | undefined>(
    options?.keyOf ? options.keyOf(value) : undefined
  );

  useEffect(() => {
    if (timerRef.current !== null) {
      window.clearTimeout(timerRef.current);
      timerRef.current = null;
    }

    const currentKey = options?.keyOf ? options.keyOf(value) : undefined;
    const keyChangedWhileActive =
      active &&
      prevActiveRef.current &&
      options?.keyOf !== undefined &&
      currentKey !== prevKeyRef.current;

    prevActiveRef.current = active;
    prevKeyRef.current = currentKey;

    if (active) {
      setSnapshot((prev) => {
        if (keyChangedWhileActive) {
          return {
            mounted: true,
            phase: 'entering',
            renderedValue: value ?? null,
          };
        }
        return reducePresenceTransition(prev, true, value);
      });

      const effectiveEnter = resolveEffectiveEnterDurationMs(enterMs, reducedMotion);
      timerRef.current = window.setTimeout(() => {
        timerRef.current = null;
        setSnapshot((prev) => settlePresencePhase(prev, 'open'));
      }, effectiveEnter);
    } else {
      setSnapshot((prev) => reducePresenceTransition(prev, false, value));

      const effectiveExit = resolveEffectiveExitDurationMs(exitMs, reducedMotion);
      if (effectiveExit <= 0) {
        setSnapshot((prev) => settlePresencePhase(prev, 'unmounted'));
      } else {
        timerRef.current = window.setTimeout(() => {
          timerRef.current = null;
          setSnapshot((prev) => settlePresencePhase(prev, 'unmounted'));
        }, effectiveExit);
      }
    }

    return () => {
      if (timerRef.current !== null) {
        window.clearTimeout(timerRef.current);
        timerRef.current = null;
      }
    };
  }, [active, value, exitMs, enterMs, reducedMotion, options?.keyOf]);

  // While actively mounted and open, always reflect freshest value synchronously
  const liveValue = active && value !== undefined ? value : snapshot.renderedValue;

  return {
    mounted: snapshot.mounted,
    isExiting: snapshot.phase === 'exiting',
    isEntering: snapshot.phase === 'entering',
    phase: snapshot.phase,
    renderedValue: liveValue ?? null,
  };
}
