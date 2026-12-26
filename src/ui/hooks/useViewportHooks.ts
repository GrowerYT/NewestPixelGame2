import { useEffect, useState } from 'react';
import {
  computeKeyboardInsetPx,
  detectVirtualKeyboardOpen,
  isEditableElement,
  readCurrentOrientation,
  type DeviceOrientation,
  type VirtualKeyboardState,
} from '@client/core/orientation.ts';

/**
 * Constant background orientation tracker listening to device orientation,
 * matchMedia, resize, visualViewport, and focus changes while shielding
 * active text inputs in portrait mode from virtual-keyboard landscape flips.
 */
export function useViewportOrientation(): DeviceOrientation {
  const [orientation, setOrientation] = useState<DeviceOrientation>(() => readCurrentOrientation());

  useEffect(() => {
    let lastOrientation = readCurrentOrientation();
    let lastWidth = typeof window !== 'undefined' ? window.innerWidth : 0;

    const sync = () => {
      const next = readCurrentOrientation(lastOrientation, lastWidth);
      lastOrientation = next;
      if (typeof window !== 'undefined' && window.innerWidth > 0) {
        lastWidth = window.innerWidth;
      }
      setOrientation((prev) => (prev === next ? prev : next));
    };

    sync();

    const mql =
      typeof window.matchMedia === 'function'
        ? window.matchMedia('(orientation: portrait)')
        : null;
    const screenOri = window.screen?.orientation;

    window.addEventListener('resize', sync);
    window.addEventListener('orientationchange', sync);
    document.addEventListener('visibilitychange', sync);
    document.addEventListener('focusin', sync);
    document.addEventListener('focusout', sync);

    if (mql) {
      if (typeof mql.addEventListener === 'function') {
        mql.addEventListener('change', sync);
      } else if (typeof mql.addListener === 'function') {
        mql.addListener(sync);
      }
    }
    if (screenOri && typeof screenOri.addEventListener === 'function') {
      screenOri.addEventListener('change', sync);
    }

    const vv = window.visualViewport;
    if (vv && typeof vv.addEventListener === 'function') {
      vv.addEventListener('resize', sync);
    }

    return () => {
      if (vv && typeof vv.removeEventListener === 'function') {
        vv.removeEventListener('resize', sync);
      }
      window.removeEventListener('resize', sync);
      window.removeEventListener('orientationchange', sync);
      document.removeEventListener('visibilitychange', sync);
      document.removeEventListener('focusin', sync);
      document.removeEventListener('focusout', sync);
      if (mql) {
        if (typeof mql.removeEventListener === 'function') {
          mql.removeEventListener('change', sync);
        } else if (typeof mql.removeListener === 'function') {
          mql.removeListener(sync);
        }
      }
      if (screenOri && typeof screenOri.removeEventListener === 'function') {
        screenOri.removeEventListener('change', sync);
      }
    };
  }, []);

  useEffect(() => {
    if (typeof document !== 'undefined') {
      document.body.dataset.orientation = orientation;
    }
  }, [orientation]);

  return orientation;
}

/**
 * Tracks mobile virtual keyboard open state and visualViewport inset,
 * coalescing CSS variable updates (`--alteria-kb-inset`, `--alteria-vvtop`)
 * in a single animation frame without firing React re-renders on intermediate resize ticks.
 */
export function useVirtualKeyboardState(active: boolean = true): VirtualKeyboardState {
  const [state, setState] = useState<VirtualKeyboardState>({
    keyboardOpen: false,
    editableFocused: false,
  });

  useEffect(() => {
    if (!active || typeof window === 'undefined' || typeof document === 'undefined') {
      return;
    }

    let baselineHeight = Math.max(window.innerHeight, window.visualViewport?.height ?? 0);
    let baselineWidth = window.innerWidth;
    let blurTimer: number | null = null;
    let rafId: number | null = null;
    let lastInset = -1;
    let lastTop = -1;

    const clearRootVars = () => {
      document.documentElement.style.removeProperty('--alteria-kb-inset');
      document.documentElement.style.removeProperty('--alteria-vvtop');
      lastInset = -1;
      lastTop = -1;
    };

    const syncNow = () => {
      const vv = window.visualViewport;
      const innerW = window.innerWidth;
      const innerH = window.innerHeight;
      const visH = vv?.height && vv.height > 0 ? Math.round(vv.height) : innerH;
      const visTop = vv?.offsetTop && vv.offsetTop > 0 ? Math.round(vv.offsetTop) : 0;

      if (Math.abs(innerW - baselineWidth) > 30) {
        baselineWidth = innerW;
        baselineHeight = Math.max(innerH, visH);
      } else {
        baselineHeight = Math.max(baselineHeight, innerH, visH);
      }

      const editableFocused = isEditableElement(document.activeElement);
      const keyboardOpen = detectVirtualKeyboardOpen({
        innerHeight: innerH,
        visualHeight: visH,
        baselineHeight,
        editableFocused,
      });

      const { bottomInsetPx, topOffsetPx } = computeKeyboardInsetPx({
        innerHeight: innerH,
        visualHeight: visH,
        visualOffsetTop: visTop,
      });

      if (bottomInsetPx !== lastInset) {
        lastInset = bottomInsetPx;
        if (bottomInsetPx > 0) {
          document.documentElement.style.setProperty('--alteria-kb-inset', `${bottomInsetPx}px`);
        } else {
          document.documentElement.style.removeProperty('--alteria-kb-inset');
        }
      }
      if (topOffsetPx !== lastTop) {
        lastTop = topOffsetPx;
        if (topOffsetPx > 0) {
          document.documentElement.style.setProperty('--alteria-vvtop', `${topOffsetPx}px`);
        } else {
          document.documentElement.style.removeProperty('--alteria-vvtop');
        }
      }

      setState((prev) => {
        if (prev.keyboardOpen === keyboardOpen && prev.editableFocused === editableFocused) {
          return prev;
        }
        return { keyboardOpen, editableFocused };
      });
    };

    const scheduleSync = () => {
      if (rafId !== null) return;
      rafId = window.requestAnimationFrame(() => {
        rafId = null;
        syncNow();
      });
    };

    const handleFocusIn = () => {
      if (blurTimer !== null) {
        window.clearTimeout(blurTimer);
        blurTimer = null;
      }
      syncNow();
    };

    const handleFocusOut = () => {
      if (blurTimer !== null) window.clearTimeout(blurTimer);
      blurTimer = window.setTimeout(() => {
        blurTimer = null;
        syncNow();
      }, 90);
    };

    syncNow();

    const vv = window.visualViewport;
    window.addEventListener('resize', scheduleSync);
    document.addEventListener('focusin', handleFocusIn);
    document.addEventListener('focusout', handleFocusOut);
    vv?.addEventListener('resize', scheduleSync);
    vv?.addEventListener('scroll', scheduleSync);

    return () => {
      if (blurTimer !== null) window.clearTimeout(blurTimer);
      if (rafId !== null) window.cancelAnimationFrame(rafId);
      window.removeEventListener('resize', scheduleSync);
      document.removeEventListener('focusin', handleFocusIn);
      document.removeEventListener('focusout', handleFocusOut);
      vv?.removeEventListener('resize', scheduleSync);
      vv?.removeEventListener('scroll', scheduleSync);
      clearRootVars();
    };
  }, [active]);

  return state;
}
