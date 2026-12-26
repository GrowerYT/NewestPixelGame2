import React, { useEffect, useRef, useState } from 'react';
import { isEffectiveReducedMotion } from '@client/rendering/postfx/qualityConfig.ts';

interface TapBurst {
  id: number;
  x: number;
  y: number;
  tone: 'cyan' | 'gold';
}

const MAX_ACTIVE_BURSTS = 6;
const BURST_LIFETIME_MS = 420;

export const GlobalTapVfxOverlay: React.FC = () => {
  const [bursts, setBursts] = useState<TapBurst[]>([]);
  const nextIdRef = useRef(1);
  const timersRef = useRef<Map<number, number>>(new Map());

  useEffect(() => {
    const onPointerDown = (ev: PointerEvent) => {
      if (isEffectiveReducedMotion()) return;
      if (ev.button !== 0 && ev.pointerType === 'mouse') return;
      const target = ev.target as HTMLElement | null;
      const isInteractive = Boolean(
        target?.closest('button, a, [role="button"], [role="tab"], input, select, summary')
      );
      const tone: 'cyan' | 'gold' = isInteractive ? 'gold' : 'cyan';
      const id = nextIdRef.current++;
      const burst: TapBurst = {
        id,
        x: ev.clientX,
        y: ev.clientY,
        tone,
      };

      setBursts((prev) => [...prev.slice(-(MAX_ACTIVE_BURSTS - 1)), burst]);

      const tid = window.setTimeout(() => {
        timersRef.current.delete(id);
        setBursts((prev) => prev.filter((item) => item.id !== id));
      }, BURST_LIFETIME_MS);
      timersRef.current.set(id, tid);
    };

    window.addEventListener('pointerdown', onPointerDown, { passive: true, capture: true });
    return () => {
      window.removeEventListener('pointerdown', onPointerDown, true);
      timersRef.current.forEach((tid) => window.clearTimeout(tid));
      timersRef.current.clear();
    };
  }, []);

  if (bursts.length === 0) return null;

  return (
    <div
      aria-hidden="true"
      className="fixed inset-0 z-[94] pointer-events-none overflow-hidden select-none"
    >
      {bursts.map((burst) => {
        const ringColor =
          burst.tone === 'gold' ? 'border-[#fde047]/80' : 'border-[#38bdf8]/75';
        const ringGlow =
          burst.tone === 'gold'
            ? 'shadow-[0_0_16px_rgba(250,204,21,0.55)]'
            : 'shadow-[0_0_16px_rgba(56,189,248,0.5)]';
        const sparkBg =
          burst.tone === 'gold' ? 'bg-[#fef08a]' : 'bg-[#bae6fd]';

        return (
          <div
            key={burst.id}
            style={{
              transform: `translate3d(${burst.x}px, ${burst.y}px, 0)`,
            }}
            className="fixed top-0 left-0 pointer-events-none"
          >
            {/* Outer expanding pixel-crisp ripple halo */}
            <div
              className={`tap-ripple-ring -ml-4 -mt-4 w-8 h-8 rounded-[6px] border-2 ${ringColor} ${ringGlow}`}
            />
            {/* Secondary inner diamond pulse */}
            <div
              className={`tap-ripple-inner -ml-2 -mt-2 w-4 h-4 rotate-45 border ${ringColor}`}
            />
            {/* 4 outward diagonal pixel sparks */}
            <span
              className={`tap-spark-tl absolute -left-0.5 -top-0.5 w-1.5 h-1.5 ${sparkBg}`}
            />
            <span
              className={`tap-spark-tr absolute -left-0.5 -top-0.5 w-1.5 h-1.5 ${sparkBg}`}
            />
            <span
              className={`tap-spark-bl absolute -left-0.5 -top-0.5 w-1.5 h-1.5 ${sparkBg}`}
            />
            <span
              className={`tap-spark-br absolute -left-0.5 -top-0.5 w-1.5 h-1.5 ${sparkBg}`}
            />
          </div>
        );
      })}
    </div>
  );
};
