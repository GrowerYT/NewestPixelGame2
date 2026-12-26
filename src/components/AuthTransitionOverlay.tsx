import React, { useEffect, useRef } from 'react';
import {
  computeSquarePixelGrid,
  type AuthTransitionController,
  type AuthTransitionSnapshot,
} from '../game/core/authTransitionController.ts';

export interface AuthTransitionOverlayProps {
  controller: AuthTransitionController;
  snapshot: AuthTransitionSnapshot;
}

interface WarpStar {
  angle: number;
  dist: number;
  speed: number;
  size: 1 | 2;
  color: string;
}

const STAR_PALETTE = ['#ffffff', '#e0f2fe', '#7dd3fc', '#38bdf8', '#c084fc', '#fde68a'];

export const AuthTransitionOverlay: React.FC<AuthTransitionOverlayProps> = ({
  controller,
  snapshot,
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const starsRef = useRef<WarpStar[]>([]);

  useEffect(() => {
    if (starsRef.current.length === 0) {
      const list: WarpStar[] = [];
      for (let i = 0; i < 160; i++) {
        list.push({
          angle: (i * 2.399963) % (Math.PI * 2),
          dist: 0.05 + ((i * 19) % 97) / 100,
          speed: 0.55 + ((i * 13) % 65) / 55,
          size: i % 5 === 0 ? 2 : 1,
          color: STAR_PALETTE[i % STAR_PALETTE.length]!,
        });
      }
      starsRef.current = list;
    }
  }, []);

  useEffect(() => {
    if (!snapshot.isActive) return;
    const canvas = canvasRef.current;
    if (!canvas) return;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const snap = controller.getSnapshot();
    const spec = computeSquarePixelGrid(window.innerWidth, window.innerHeight, 240);
    if (canvas.width !== spec.gridW || canvas.height !== spec.gridH) {
      canvas.width = spec.gridW;
      canvas.height = spec.gridH;
    }

    ctx.clearRect(0, 0, spec.gridW, spec.gridH);

    // Determine backdrop opacity, warp intensity, and concentric tunnel rings by phase
    let backdropAlpha = 0.88;
    let warpSpeed = 0.25;
    let streakLen = 2;
    let apertureRadiusRatio = 0;
    let coreGlowStrength = 0.25;

    switch (snap.phase) {
      case 'launching':
        backdropAlpha = 0.4 + snap.phaseProgress * 0.5;
        warpSpeed = 0.28 + snap.phaseProgress * 0.7;
        streakLen = 2 + Math.floor(snap.phaseProgress * 6);
        coreGlowStrength = 0.25 + snap.phaseProgress * 0.35;
        break;
      case 'accelerating':
        backdropAlpha = 0.9 + snap.phaseProgress * 0.09;
        warpSpeed = 0.98 + snap.phaseProgress * 2.1;
        streakLen = 8 + Math.floor(snap.phaseProgress * 18);
        coreGlowStrength = 0.55 + snap.phaseProgress * 0.4;
        break;
      case 'high_speed_hold':
        backdropAlpha = 0.99;
        warpSpeed = 3.1;
        streakLen = 24;
        coreGlowStrength = 0.95;
        break;
      case 'decelerating':
        backdropAlpha = 0.99;
        warpSpeed = 3.1 * (1 - snap.phaseProgress * 0.82);
        streakLen = Math.max(3, Math.floor(24 * (1 - snap.phaseProgress * 0.82)));
        coreGlowStrength = 0.85 * (1 - snap.phaseProgress * 0.4);
        break;
      case 'mounting_hub':
        backdropAlpha = 1;
        warpSpeed = 0.16;
        streakLen = 2;
        coreGlowStrength = 0.5;
        break;
      case 'second_shift':
        backdropAlpha = 1;
        warpSpeed = 0.12;
        streakLen = 2;
        apertureRadiusRatio = snap.phaseProgress * 0.92;
        coreGlowStrength = 0.8;
        break;
      case 'stabilising':
        backdropAlpha = Math.max(0, 1 - snap.phaseProgress);
        warpSpeed = 0.05;
        streakLen = 1;
        apertureRadiusRatio = 0.92 + snap.phaseProgress * 0.75;
        coreGlowStrength = Math.max(0, 0.5 * (1 - snap.phaseProgress));
        break;
      case 'aborting':
        backdropAlpha = Math.max(0, (1 - snap.phaseProgress) * 0.92);
        warpSpeed = -(1 - snap.phaseProgress) * 1.1;
        streakLen = 4;
        coreGlowStrength = 0.2;
        break;
      default:
        backdropAlpha = 0;
        break;
    }

    const dtSec = Math.max(0.004, snap.visualDtMs / 1000);
    const stars = starsRef.current;
    const maxRadius = Math.hypot(spec.centerX, spec.centerY);

    // Draw rich deep cosmic background
    ctx.fillStyle = `rgba(3, 8, 22, ${backdropAlpha.toFixed(3)})`;
    ctx.fillRect(0, 0, spec.gridW, spec.gridH);

    // Chromatic radial nebula & central warp core bloom
    const grad = ctx.createRadialGradient(
      spec.centerX,
      spec.centerY,
      2,
      spec.centerX,
      spec.centerY,
      maxRadius * 0.85
    );
    grad.addColorStop(
      0,
      `rgba(125, 211, 252, ${Math.min(0.65, backdropAlpha * coreGlowStrength * 0.52).toFixed(3)})`
    );
    grad.addColorStop(
      0.38,
      `rgba(56, 189, 248, ${(backdropAlpha * 0.22).toFixed(3)})`
    );
    grad.addColorStop(
      0.68,
      `rgba(99, 102, 241, ${(backdropAlpha * 0.16).toFixed(3)})`
    );
    grad.addColorStop(1, 'rgba(3, 8, 22, 0)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, spec.gridW, spec.gridH);

    if (!snap.reducedMotion) {
      // Expanding diamond warp tunnel rings for depth perception
      const ringPhase = (snap.totalElapsedMs * 0.0022 * Math.max(0.25, warpSpeed * 0.5)) % 1;
      for (let ringIdx = 0; ringIdx < 3; ringIdx++) {
        const rNorm = (ringPhase + ringIdx / 3) % 1;
        const rPx = Math.round(rNorm * maxRadius * 0.92);
        const rAlpha = Math.sin(rNorm * Math.PI) * 0.28 * backdropAlpha;
        if (rAlpha > 0.02 && rPx > 3) {
          ctx.save();
          ctx.strokeStyle = ringIdx % 2 === 0 ? '#38bdf8' : '#a78bfa';
          ctx.globalAlpha = rAlpha;
          ctx.lineWidth = 1;
          ctx.beginPath();
          ctx.moveTo(spec.centerX, spec.centerY - rPx / Math.max(0.5, spec.pixelAspectRatio));
          ctx.lineTo(spec.centerX + rPx, spec.centerY);
          ctx.lineTo(spec.centerX, spec.centerY + rPx / Math.max(0.5, spec.pixelAspectRatio));
          ctx.lineTo(spec.centerX - rPx, spec.centerY);
          ctx.closePath();
          ctx.stroke();
          ctx.restore();
        }
      }

      // 160 High-speed star streaks
      for (let i = 0; i < stars.length; i++) {
        const st = stars[i]!;
        st.dist += warpSpeed * st.speed * dtSec;
        if (st.dist > 1.06) {
          st.dist = 0.03 + (st.dist % 0.14);
        } else if (st.dist < 0.03) {
          st.dist = 0.96;
        }
        const r = st.dist * maxRadius;
        const x = Math.round(spec.centerX + Math.cos(st.angle) * r);
        const y = Math.round(
          spec.centerY + (Math.sin(st.angle) * r) / Math.max(0.5, spec.pixelAspectRatio)
        );
        const prevR = Math.max(0, r - streakLen * st.dist);
        const px = Math.round(spec.centerX + Math.cos(st.angle) * prevR);
        const py = Math.round(
          spec.centerY + (Math.sin(st.angle) * prevR) / Math.max(0.5, spec.pixelAspectRatio)
        );

        ctx.strokeStyle = st.color;
        ctx.globalAlpha = Math.min(1, backdropAlpha * (0.45 + st.dist * 0.55));
        ctx.lineWidth = st.size;
        ctx.beginPath();
        ctx.moveTo(px + 0.5, py + 0.5);
        ctx.lineTo(x + 0.5, y + 0.5);
        ctx.stroke();
      }
      ctx.globalAlpha = 1;
    }

    // Bright diamond portal aperture opening into the Sanctuary Hub
    if (apertureRadiusRatio > 0.01) {
      const clearRad = Math.round(maxRadius * apertureRadiusRatio);
      ctx.save();
      ctx.globalCompositeOperation = 'destination-out';
      ctx.beginPath();
      ctx.moveTo(spec.centerX, spec.centerY - clearRad);
      ctx.lineTo(spec.centerX + clearRad, spec.centerY);
      ctx.lineTo(spec.centerX, spec.centerY + clearRad);
      ctx.lineTo(spec.centerX - clearRad, spec.centerY);
      ctx.closePath();
      ctx.fill();
      ctx.restore();

      ctx.save();
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 3;
      ctx.globalAlpha = Math.max(0, 1 - Math.max(0, apertureRadiusRatio - 0.5));
      ctx.beginPath();
      ctx.moveTo(spec.centerX, spec.centerY - clearRad);
      ctx.lineTo(spec.centerX + clearRad, spec.centerY);
      ctx.lineTo(spec.centerX, spec.centerY + clearRad);
      ctx.lineTo(spec.centerX - clearRad, spec.centerY);
      ctx.closePath();
      ctx.stroke();

      ctx.strokeStyle = '#38bdf8';
      ctx.lineWidth = 5;
      ctx.globalAlpha = Math.max(0, 0.55 * (1 - Math.max(0, apertureRadiusRatio - 0.45)));
      ctx.stroke();
      ctx.restore();
    }
  }, [controller, snapshot]);

  if (!snapshot.isActive) return null;

  const showCrest =
    snapshot.phase === 'accelerating' ||
    snapshot.phase === 'high_speed_hold' ||
    snapshot.phase === 'decelerating' ||
    snapshot.phase === 'mounting_hub';

  const statusText =
    snapshot.phase === 'mounting_hub'
      ? 'Opening Sanctuary Hub...'
      : snapshot.phase === 'decelerating'
        ? 'Stabilising Star Beacon...'
        : snapshot.source === 'login'
          ? 'Restoring Sanctuary...'
          : 'Forging New Sanctuary...';

  const spinDeg = snapshot.reducedMotion ? 0 : (snapshot.totalElapsedMs * 0.1) % 360;

  return (
    <div
      data-testid="auth-transition-overlay"
      data-phase={snapshot.phase}
      className="fixed inset-0 z-[96] pointer-events-auto select-none"
      aria-live="polite"
    >
      <canvas
        ref={canvasRef}
        className="w-full h-full block pixelated"
        aria-hidden="true"
      />
      {showCrest && (
        <div className="absolute inset-0 flex items-center justify-center pointer-events-none p-4">
          {/* Rotating geometric warp portal frame */}
          <div
            aria-hidden="true"
            className="absolute w-52 h-52 sm:w-64 sm:h-64 border border-sky-400/35"
            style={{ transform: `rotate(${spinDeg}deg)` }}
          />
          <div
            aria-hidden="true"
            className="absolute w-40 h-40 sm:w-48 sm:h-48 border border-indigo-400/40"
            style={{ transform: `rotate(${-spinDeg * 1.3 + 45}deg)` }}
          />
          <div className="hud-pill-enter relative rounded-[12px] border-2 border-sky-400/75 bg-[#061124]/95 px-6 py-4 text-center shadow-[0_0_40px_rgba(56,189,248,0.45),inset_0_1px_0_rgba(224,242,254,0.3)] flex flex-col items-center gap-2 min-w-[240px]">
            <p className="font-pixel text-xs uppercase tracking-[0.16em] text-sky-100 ui-text-glow">
              {statusText}
            </p>
            <div className="h-1.5 w-full overflow-hidden rounded-[4px] bg-slate-950 border border-sky-400/25">
              <div className="loading-shimmer-bar" />
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
