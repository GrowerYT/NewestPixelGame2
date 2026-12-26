import React from 'react';
import {
  resolveShutterAxis,
  type WorldTransitionAccent,
  type WorldTransitionSnapshot,
} from '@client/core/worldTransitionController.ts';
import type { DeviceOrientation } from '@client/core/orientation.ts';

export interface WorldTransitionOverlayProps {
  snapshot: WorldTransitionSnapshot;
  orientation: DeviceOrientation;
}

interface AccentThemePalette {
  primary: string;
  border: string;
  glow: string;
  seamColor: string;
  badgeBg: string;
  badgeText: string;
  barFill: string;
  crestRing: string;
  hullLight: string;
  hullMid: string;
  hullDark: string;
}

const ACCENT_PALETTES: Record<WorldTransitionAccent, AccentThemePalette> = {
  cyan: {
    primary: '#38bdf8',
    border: 'rgba(56, 189, 248, 0.88)',
    glow: 'rgba(56, 189, 248, 0.58)',
    seamColor: '#7dd3fc',
    badgeBg: 'rgba(14, 116, 144, 0.42)',
    badgeText: '#e0f2fe',
    barFill: 'linear-gradient(90deg, #0284c7, #38bdf8, #e0f2fe)',
    crestRing: 'rgba(103, 232, 249, 0.65)',
    hullLight: '#0f254a',
    hullMid: '#07132a',
    hullDark: '#030816',
  },
  gold: {
    primary: '#f5b942',
    border: 'rgba(245, 185, 66, 0.9)',
    glow: 'rgba(245, 185, 66, 0.58)',
    seamColor: '#fef08a',
    badgeBg: 'rgba(146, 64, 14, 0.46)',
    badgeText: '#fef9c3',
    barFill: 'linear-gradient(90deg, #d97706, #f5b942, #fef9c3)',
    crestRing: 'rgba(253, 224, 71, 0.68)',
    hullLight: '#312008',
    hullMid: '#180f05',
    hullDark: '#090502',
  },
  rift: {
    primary: '#c084fc',
    border: 'rgba(192, 132, 252, 0.9)',
    glow: 'rgba(192, 132, 252, 0.62)',
    seamColor: '#f5d0fe',
    badgeBg: 'rgba(107, 33, 168, 0.46)',
    badgeText: '#fae8ff',
    barFill: 'linear-gradient(90deg, #9333ea, #c084fc, #fae8ff)',
    crestRing: 'rgba(232, 121, 249, 0.68)',
    hullLight: '#281144',
    hullMid: '#140826',
    hullDark: '#070312',
  },
  amber: {
    primary: '#fb923c',
    border: 'rgba(251, 146, 60, 0.9)',
    glow: 'rgba(251, 146, 60, 0.58)',
    seamColor: '#fed7aa',
    badgeBg: 'rgba(154, 52, 18, 0.46)',
    badgeText: '#ffedd5',
    barFill: 'linear-gradient(90deg, #ea580c, #fb923c, #fef3c7)',
    crestRing: 'rgba(253, 186, 116, 0.68)',
    hullLight: '#33170b',
    hullMid: '#190b05',
    hullDark: '#090402',
  },
};

/**
 * Stepped pixel blast-door edge teeth SVG so Left/Right or Top/Bottom shutter
 * leaves physically interlock at the glowing center seam.
 */
const InterlockingTeethEdge: React.FC<{
  axis: 'horizontal' | 'vertical';
  side: 'lead' | 'trail';
  palette: AccentThemePalette;
  seamOpacity: number;
}> = ({ axis, side, palette, seamOpacity }) => {
  if (axis === 'horizontal') {
    const isLead = side === 'lead';
    return (
      <svg
        aria-hidden="true"
        viewBox="0 0 18 160"
        preserveAspectRatio="none"
        shapeRendering="crispEdges"
        className={`pointer-events-none absolute top-0 bottom-0 w-[18px] h-full ${
          isLead ? '-right-[17px]' : '-left-[17px] scale-x-[-1]'
        }`}
      >
        {/* Stepped interlocking armor teeth */}
        <rect x="0" y="0" width="8" height="22" fill={palette.hullMid} />
        <rect x="8" y="4" width="6" height="14" fill={palette.hullLight} />
        <rect x="0" y="22" width="14" height="24" fill={palette.hullDark} />
        <rect x="14" y="26" width="3" height="16" fill={palette.primary} opacity={seamOpacity} />
        <rect x="0" y="46" width="6" height="26" fill={palette.hullMid} />
        <rect x="6" y="50" width="5" height="18" fill={palette.hullLight} />
        <rect x="0" y="72" width="15" height="16" fill={palette.hullLight} />
        <rect x="15" y="74" width="3" height="12" fill="#ffffff" opacity={seamOpacity} />
        <rect x="0" y="88" width="6" height="26" fill={palette.hullMid} />
        <rect x="6" y="92" width="5" height="18" fill={palette.hullLight} />
        <rect x="0" y="114" width="14" height="24" fill={palette.hullDark} />
        <rect x="14" y="118" width="3" height="16" fill={palette.primary} opacity={seamOpacity} />
        <rect x="0" y="138" width="8" height="22" fill={palette.hullMid} />
        <rect x="8" y="142" width="6" height="14" fill={palette.hullLight} />
        {/* Vertical trim rim */}
        <rect x="0" y="0" width="2" height="160" fill={palette.seamColor} opacity={seamOpacity * 0.9} />
      </svg>
    );
  }

  const isLead = side === 'lead';
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 160 18"
      preserveAspectRatio="none"
      shapeRendering="crispEdges"
      className={`pointer-events-none absolute left-0 right-0 h-[18px] w-full ${
        isLead ? '-bottom-[17px]' : '-top-[17px] scale-y-[-1]'
      }`}
    >
      <rect x="0" y="0" width="22" height="8" fill={palette.hullMid} />
      <rect x="4" y="8" width="14" height="6" fill={palette.hullLight} />
      <rect x="22" y="0" width="24" height="14" fill={palette.hullDark} />
      <rect x="26" y="14" width="16" height="3" fill={palette.primary} opacity={seamOpacity} />
      <rect x="46" y="0" width="26" height="6" fill={palette.hullMid} />
      <rect x="50" y="6" width="18" height="5" fill={palette.hullLight} />
      <rect x="72" y="0" width="16" height="15" fill={palette.hullLight} />
      <rect x="74" y="15" width="12" height="3" fill="#ffffff" opacity={seamOpacity} />
      <rect x="88" y="0" width="26" height="6" fill={palette.hullMid} />
      <rect x="92" y="6" width="18" height="5" fill={palette.hullLight} />
      <rect x="114" y="0" width="24" height="14" fill={palette.hullDark} />
      <rect x="118" y="14" width="16" height="3" fill={palette.primary} opacity={seamOpacity} />
      <rect x="138" y="0" width="22" height="8" fill={palette.hullMid} />
      <rect x="142" y="8" width="14" height="6" fill={palette.hullLight} />
      <rect x="0" y="0" width="160" height="2" fill={palette.seamColor} opacity={seamOpacity * 0.9} />
    </svg>
  );
};

export const WorldTransitionOverlay: React.FC<WorldTransitionOverlayProps> = ({
  snapshot,
  orientation,
}) => {
  if (!snapshot.isActive) return null;

  const axis = resolveShutterAxis(orientation);
  const palette = ACCENT_PALETTES[snapshot.theme.accent];
  // Extra 6% offscreen travel ensures interlocking teeth fully clear viewport edges at closure01 === 0
  const openOffsetPct = (1 - snapshot.shutterClosure01) * 108;
  const seamOpacity = Math.max(0.28, Math.min(1, 0.35 + snapshot.seamPulse01 * 0.65));
  const crestOpacity = Math.max(0, Math.min(1, (snapshot.shutterClosure01 - 0.32) / 0.42));
  const crestScale = 0.86 + crestOpacity * 0.14;
  const starShiftPx = Math.round((snapshot.totalElapsedMs * 0.045) % 48);
  const outerSpinDeg = snapshot.reducedMotion ? 0 : (snapshot.totalElapsedMs * 0.09) % 360;
  const innerSpinDeg = snapshot.reducedMotion ? 45 : (-snapshot.totalElapsedMs * 0.14 + 45) % 360;

  // Shockwave pulse when shutters slam shut (holding) and burst open (finishing_open)
  const shockProgress =
    snapshot.phase === 'holding'
      ? Math.min(1, snapshot.phaseElapsedMs / 360)
      : snapshot.phase === 'finishing_open'
        ? Math.min(1, snapshot.phaseElapsedMs / 320)
        : 0;
  const shockActive =
    !snapshot.reducedMotion &&
    (snapshot.phase === 'holding' || snapshot.phase === 'finishing_open') &&
    shockProgress < 1;
  const shockScale = 0.45 + shockProgress * 1.95;
  const shockOpacity = Math.max(0, (1 - shockProgress) * 0.85);

  const leadTransform =
    axis === 'horizontal'
      ? `translate3d(${-openOffsetPct}%, 0, 0)`
      : `translate3d(0, ${-openOffsetPct}%, 0)`;
  const trailTransform =
    axis === 'horizontal'
      ? `translate3d(${openOffsetPct}%, 0, 0)`
      : `translate3d(0, ${openOffsetPct}%, 0)`;

  const cosmicPattern =
    "url(\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='48' height='48' shape-rendering='crispEdges'%3E%3Crect x='4' y='6' width='2' height='2' fill='%23bae6fd' fill-opacity='0.22'/%3E%3Crect x='24' y='18' width='1' height='1' fill='%2338bdf8' fill-opacity='0.25'/%3E%3Crect x='38' y='9' width='2' height='2' fill='%23e0f2fe' fill-opacity='0.18'/%3E%3Crect x='14' y='34' width='2' height='2' fill='%23fde68a' fill-opacity='0.16'/%3E%3Crect x='41' y='39' width='1' height='1' fill='%2393c5fd' fill-opacity='0.22'/%3E%3C/svg%3E\")";

  const armorStripeBg =
    'repeating-linear-gradient(135deg, rgba(255,255,255,0.03) 0px, rgba(255,255,255,0.03) 10px, transparent 10px, transparent 22px)';

  return (
    <div
      data-testid="world-transition-overlay"
      data-phase={snapshot.phase}
      data-axis={axis}
      className="fixed inset-0 z-[95] overflow-hidden pointer-events-auto select-none"
      aria-live="polite"
      aria-label={snapshot.theme.title}
    >
      {/* Ambient edge vignette while shutters sweep */}
      <div
        aria-hidden="true"
        className="absolute inset-0 pointer-events-none"
        style={{
          opacity: snapshot.shutterClosure01 * 0.65,
          background: `radial-gradient(circle at 50% 50%, transparent 25%, ${palette.hullDark} 95%)`,
        }}
      />

      {/* Lead Shutter Leaf (Left in landscape, Top in portrait) */}
      <div
        className={`absolute ${
          axis === 'horizontal'
            ? 'left-0 top-0 bottom-0 w-[50.5%]'
            : 'left-0 right-0 top-0 h-[50.5%]'
        }`}
        style={{
          transform: leadTransform,
          willChange: 'transform',
          backgroundColor: palette.hullDark,
          backgroundImage: `${cosmicPattern}, ${armorStripeBg}, linear-gradient(155deg, ${palette.hullLight} 0%, ${palette.hullMid} 56%, ${palette.hullDark} 100%)`,
          backgroundPosition: `${starShiftPx}px ${starShiftPx}px, 0 0, 0 0`,
          boxShadow:
            axis === 'horizontal'
              ? `inset -3px 0 0 ${palette.border}, 0 0 36px ${palette.glow}`
              : `inset 0 -3px 0 ${palette.border}, 0 0 36px ${palette.glow}`,
        }}
      >
        {/* Recessed mechanical armor frame */}
        <div
          className="absolute inset-3 sm:inset-5 pointer-events-none border-2"
          style={{
            borderColor: 'rgba(186, 230, 253, 0.14)',
            borderRadius: '6px',
            boxShadow: 'inset 0 0 28px rgba(0, 0, 0, 0.45)',
          }}
        />
        {/* Glowing power conduit rail feeding the center seam */}
        <div
          aria-hidden="true"
          className={`pointer-events-none absolute ${
            axis === 'horizontal'
              ? 'top-1/2 -translate-y-1/2 left-6 right-2 h-[3px]'
              : 'left-1/2 -translate-x-1/2 top-6 bottom-2 w-[3px]'
          }`}
          style={{
            opacity: 0.35 + snapshot.seamPulse01 * 0.65,
            background:
              axis === 'horizontal'
                ? `linear-gradient(90deg, transparent 0%, ${palette.primary} 55%, #ffffff 100%)`
                : `linear-gradient(180deg, transparent 0%, ${palette.primary} 55%, #ffffff 100%)`,
            boxShadow: `0 0 14px ${palette.glow}`,
          }}
        />
        {/* Leading glowing trim + interlocking armor teeth */}
        <div
          className={`absolute ${
            axis === 'horizontal'
              ? 'right-0 top-0 bottom-0 w-[4px]'
              : 'bottom-0 left-0 right-0 h-[4px]'
          }`}
          style={{
            backgroundColor: palette.seamColor,
            opacity: seamOpacity,
            boxShadow: `0 0 22px 2px ${palette.glow}`,
          }}
        />
        <InterlockingTeethEdge
          axis={axis}
          side="lead"
          palette={palette}
          seamOpacity={seamOpacity}
        />
      </div>

      {/* Trail Shutter Leaf (Right in landscape, Bottom in portrait) */}
      <div
        className={`absolute ${
          axis === 'horizontal'
            ? 'right-0 top-0 bottom-0 w-[50.5%]'
            : 'left-0 right-0 bottom-0 h-[50.5%]'
        }`}
        style={{
          transform: trailTransform,
          willChange: 'transform',
          backgroundColor: palette.hullDark,
          backgroundImage: `${cosmicPattern}, ${armorStripeBg}, linear-gradient(335deg, ${palette.hullLight} 0%, ${palette.hullMid} 56%, ${palette.hullDark} 100%)`,
          backgroundPosition: `${-starShiftPx}px ${-starShiftPx}px, 0 0, 0 0`,
          boxShadow:
            axis === 'horizontal'
              ? `inset 3px 0 0 ${palette.border}, 0 0 36px ${palette.glow}`
              : `inset 0 3px 0 ${palette.border}, 0 0 36px ${palette.glow}`,
        }}
      >
        <div
          className="absolute inset-3 sm:inset-5 pointer-events-none border-2"
          style={{
            borderColor: 'rgba(186, 230, 253, 0.14)',
            borderRadius: '6px',
            boxShadow: 'inset 0 0 28px rgba(0, 0, 0, 0.45)',
          }}
        />
        <div
          aria-hidden="true"
          className={`pointer-events-none absolute ${
            axis === 'horizontal'
              ? 'top-1/2 -translate-y-1/2 right-6 left-2 h-[3px]'
              : 'left-1/2 -translate-x-1/2 bottom-6 top-2 w-[3px]'
          }`}
          style={{
            opacity: 0.35 + snapshot.seamPulse01 * 0.65,
            background:
              axis === 'horizontal'
                ? `linear-gradient(270deg, transparent 0%, ${palette.primary} 55%, #ffffff 100%)`
                : `linear-gradient(0deg, transparent 0%, ${palette.primary} 55%, #ffffff 100%)`,
            boxShadow: `0 0 14px ${palette.glow}`,
          }}
        />
        <div
          className={`absolute ${
            axis === 'horizontal'
              ? 'left-0 top-0 bottom-0 w-[4px]'
              : 'top-0 left-0 right-0 h-[4px]'
          }`}
          style={{
            backgroundColor: palette.seamColor,
            opacity: seamOpacity,
            boxShadow: `0 0 22px 2px ${palette.glow}`,
          }}
        />
        <InterlockingTeethEdge
          axis={axis}
          side="trail"
          palette={palette}
          seamOpacity={seamOpacity}
        />
      </div>

      {/* Glowing Center Seam Plasma Beam + Halo */}
      {snapshot.seamPulse01 > 0.03 && (
        <>
          <div
            aria-hidden="true"
            className={`pointer-events-none absolute ${
              axis === 'horizontal'
                ? 'top-0 bottom-0 left-1/2 -translate-x-1/2 w-[56px]'
                : 'left-0 right-0 top-1/2 -translate-y-1/2 h-[56px]'
            }`}
            style={{
              opacity: snapshot.seamPulse01 * 0.55,
              background:
                axis === 'horizontal'
                  ? `linear-gradient(90deg, transparent 0%, ${palette.glow} 50%, transparent 100%)`
                  : `linear-gradient(180deg, transparent 0%, ${palette.glow} 50%, transparent 100%)`,
            }}
          />
          <div
            aria-hidden="true"
            className={`pointer-events-none absolute ${
              axis === 'horizontal'
                ? 'top-0 bottom-0 left-1/2 -translate-x-1/2 w-[4px]'
                : 'left-0 right-0 top-1/2 -translate-y-1/2 h-[4px]'
            }`}
            style={{
              backgroundColor: '#ffffff',
              opacity: Math.min(1, snapshot.seamPulse01 * 0.95),
              boxShadow: `0 0 24px 4px ${palette.glow}, 0 0 54px 10px ${palette.crestRing}`,
            }}
          />
        </>
      )}

      {/* Expanding Cosmic Portal Shockwave Diamond on Lock & Parting Burst */}
      {shockActive && (
        <div
          aria-hidden="true"
          className="pointer-events-none fixed inset-0 flex items-center justify-center"
        >
          <div
            className="w-52 h-52 sm:w-64 sm:h-64 border-2 rotate-45"
            style={{
              opacity: shockOpacity,
              transform: `rotate(45deg) scale(${shockScale})`,
              borderColor: palette.seamColor,
              boxShadow: `0 0 32px ${palette.glow}, inset 0 0 20px ${palette.crestRing}`,
            }}
          />
        </div>
      )}

      {/* Center Cosmic Portal Crest & Preload Telemetry */}
      {crestOpacity > 0.02 && (
        <div className="absolute inset-0 flex items-center justify-center p-4 pointer-events-none">
          {/* Concentric Rotating Geometric Portal Mandala Rings behind Crest */}
          <div
            aria-hidden="true"
            className="absolute flex items-center justify-center"
            style={{
              opacity: crestOpacity * 0.78,
              transform: `scale(${crestScale})`,
            }}
          >
            <svg
              viewBox="0 0 240 240"
              className="w-[270px] h-[270px] sm:w-[340px] sm:h-[340px]"
              style={{ transform: `rotate(${outerSpinDeg}deg)` }}
            >
              <polygon
                points="120,10 198,42 230,120 198,198 120,230 42,198 10,120 42,42"
                fill="none"
                stroke={palette.crestRing}
                strokeWidth="2"
                strokeDasharray="10 6"
              />
              <circle cx="120" cy="10" r="4" fill="#ffffff" />
              <circle cx="230" cy="120" r="4" fill={palette.seamColor} />
              <circle cx="120" cy="230" r="4" fill="#ffffff" />
              <circle cx="10" cy="120" r="4" fill={palette.seamColor} />
            </svg>
            <svg
              viewBox="0 0 180 180"
              className="absolute w-[205px] h-[205px] sm:w-[258px] sm:h-[258px]"
              style={{ transform: `rotate(${innerSpinDeg}deg)` }}
            >
              <rect
                x="26"
                y="26"
                width="128"
                height="128"
                fill="none"
                stroke={palette.border}
                strokeWidth="2"
                strokeDasharray="8 5"
              />
              <rect x="23" y="23" width="6" height="6" fill={palette.seamColor} />
              <rect x="151" y="23" width="6" height="6" fill={palette.seamColor} />
              <rect x="23" y="151" width="6" height="6" fill={palette.seamColor} />
              <rect x="151" y="151" width="6" height="6" fill={palette.seamColor} />
            </svg>
          </div>

          {/* Crisp Framed World Destination Plaque */}
          <div
            className="relative flex flex-col items-center gap-2 rounded-[12px] border-2 px-6 py-4.5 text-center max-w-[360px] w-full"
            style={{
              opacity: crestOpacity,
              transform: `scale(${crestScale})`,
              background: `radial-gradient(circle at 50% 0%, ${palette.badgeBg} 0%, transparent 65%), linear-gradient(180deg, rgba(10, 22, 46, 0.96) 0%, rgba(4, 9, 20, 0.98) 100%)`,
              borderColor: palette.border,
              boxShadow: `0 0 42px ${palette.glow}, inset 0 1px 0 rgba(255, 255, 255, 0.35), inset 0 -2px 0 rgba(0, 0, 0, 0.7)`,
            }}
          >
            {/* Corner pixel studs */}
            <span
              className="absolute top-1.5 left-1.5 w-1.5 h-1.5"
              style={{ backgroundColor: palette.seamColor }}
            />
            <span
              className="absolute top-1.5 right-1.5 w-1.5 h-1.5"
              style={{ backgroundColor: palette.seamColor }}
            />
            <span
              className="absolute bottom-1.5 left-1.5 w-1.5 h-1.5"
              style={{ backgroundColor: palette.primary }}
            />
            <span
              className="absolute bottom-1.5 right-1.5 w-1.5 h-1.5"
              style={{ backgroundColor: palette.primary }}
            />

            <span
              className="rounded-[5px] border px-3 py-0.5 font-pixel text-[10px] uppercase tracking-[0.16em]"
              style={{
                backgroundColor: palette.badgeBg,
                borderColor: palette.crestRing,
                color: palette.badgeText,
                boxShadow: `0 0 12px ${palette.glow}`,
              }}
            >
              {snapshot.theme.badgeLabel}
            </span>

            <h2 className="alteria-type-heading text-lg sm:text-xl tracking-wider text-white ui-text-glow">
              {snapshot.theme.title}
            </h2>

            {snapshot.theme.ownerSubtitle && (
              <p className="text-[11px] text-slate-200/90 tracking-wide">
                {snapshot.theme.ownerSubtitle}
              </p>
            )}

            <div className="mt-1.5 w-full flex flex-col gap-1.5">
              <div className="h-2 w-full overflow-hidden rounded-[4px] bg-slate-950/95 border border-white/15">
                <div
                  className="h-full origin-left transition-transform duration-150 ease-out"
                  style={{
                    background: palette.barFill,
                    transform: `scaleX(${Math.max(0.08, snapshot.theme.stageProgress01)})`,
                    boxShadow: `0 0 12px ${palette.glow}`,
                  }}
                />
              </div>
              <span className="font-pixel text-[10px] uppercase tracking-[0.14em] text-slate-200">
                {snapshot.theme.stageLabel}
              </span>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
