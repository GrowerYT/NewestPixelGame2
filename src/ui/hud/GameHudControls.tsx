import React, { useRef, useState } from "react";
import { getItemDef, ITEM_IDS } from "@data/items/index.ts";
import { getItemIconUrl } from "@client/assets/pixelArt.ts";
import { PixelPunchJoystickHousing } from "@ui/hud/movementControlTextures.tsx";

export interface PunchJoystickProps {
  selectedItemId: number;
  isPortrait: boolean;
  onChange: (active: boolean, dx: number, dy: number) => void;
}

export const PunchJoystick: React.FC<PunchJoystickProps> = ({ selectedItemId, isPortrait, onChange }) => {
  const baseRef = useRef<HTMLDivElement | null>(null);
  const knobElRef = useRef<HTMLDivElement | null>(null);
  const pointerIdRef = useRef<number | null>(null);
  const [active, setActive] = useState(false);

  const setKnobTransform = (x: number, y: number) => {
    if (knobElRef.current) {
      knobElRef.current.style.transform = `translate3d(${x.toFixed(1)}px, ${y.toFixed(1)}px, 0)`;
    }
  };

  const updateFromClient = (clientX: number, clientY: number) => {
    const el = baseRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const maxOffset = Math.max(14, Math.round(rect.width * 0.25));
    const cx = rect.left + rect.width * 0.5;
    const cy = rect.top + rect.height * 0.5;
    const rawX = clientX - cx;
    const rawY = clientY - cy;
    const dist = Math.hypot(rawX, rawY);
    const radius = Math.max(18, rect.width * 0.36);
    const clampedDist = Math.min(dist, radius);
    const scale = dist > 0.001 ? clampedDist / dist : 0;
    const normX = (rawX * scale) / radius;
    const normY = (rawY * scale) / radius;
    setKnobTransform(normX * maxOffset, normY * maxOffset);
    onChange(true, normX, normY);
  };

  const resetStick = () => {
    pointerIdRef.current = null;
    setActive(false);
    setKnobTransform(0, 0);
    onChange(false, 0, 0);
  };

  return (
    <div
      ref={baseRef}
      data-testid="punch-joystick"
      role="slider"
      aria-label="Punch Joystick"
      aria-valuetext={active ? 'Active' : 'Idle'}
      onPointerDown={(e) => {
        if (pointerIdRef.current !== null) return;
        pointerIdRef.current = e.pointerId;
        setActive(true);
        try {
          e.currentTarget.setPointerCapture(e.pointerId);
        } catch {
          // Ignore synthetic pointer capture failure
        }
        updateFromClient(e.clientX, e.clientY);
      }}
      onPointerMove={(e) => {
        if (pointerIdRef.current !== e.pointerId) return;
        updateFromClient(e.clientX, e.clientY);
      }}
      onPointerUp={(e) => {
        if (pointerIdRef.current !== e.pointerId) return;
        resetStick();
      }}
      onPointerCancel={(e) => {
        if (pointerIdRef.current !== e.pointerId) return;
        resetStick();
      }}
      className={`relative ${
        isPortrait ? 'w-14 h-14' : 'w-[68px] h-[68px]'
      } flex items-center justify-center touch-none select-none cursor-grab active:cursor-grabbing transition-transform ${
        active ? 'scale-[1.03]' : ''
      }`}
    >
      {/* Custom Pixel-Art Housing Template */}
      <PixelPunchJoystickHousing active={active} />

      {/* Movable thumb knob */}
      <div
        ref={knobElRef}
        className={`pointer-events-none relative z-[1] ${
          isPortrait ? 'w-8 h-8' : 'w-10 h-10'
        } rounded-[6px] border-[1.5px] flex flex-col items-center justify-center will-change-transform transition-colors ${
          active
            ? 'bg-[#0b3559]/85 border-[#bae6fd] shadow-[inset_0_1px_0_rgba(224,242,254,0.45),0_0_14px_rgba(56,189,248,0.65)]'
            : 'bg-[#061022]/65 border-[#38bdf8]/65 shadow-[inset_0_1px_0_rgba(186,230,253,0.22),0_2px_8px_rgba(2,6,18,0.55)]'
        }`}
        style={{
          transform: 'translate3d(0px, 0px, 0)',
        }}
      >
        <img
          src={getItemIconUrl(selectedItemId)}
          alt="Action"
          className={`${isPortrait ? 'w-4 h-4' : 'w-5 h-5'} pixelated`}
          referrerPolicy="no-referrer"
        />
        <span
          className={`${
            isPortrait ? 'text-[7px]' : 'text-[8px]'
          } font-bold uppercase tracking-wider text-[#fff2ec] leading-none mt-0.5`}
        >
          {selectedItemId === ITEM_IDS.FIST
            ? 'Punch'
            : selectedItemId === ITEM_IDS.WRENCH
              ? 'Use'
              : getItemDef(selectedItemId)?.toolKind === 'hoe'
                ? 'Plow'
                : getItemDef(selectedItemId)?.toolKind === 'rod'
                  ? 'Fish'
                  : getItemDef(selectedItemId)?.toolKind === 'pickaxe'
                    ? 'Mine'
                    : getItemDef(selectedItemId)?.category === 'consumable'
                      ? 'Use'
                      : 'Place'}
        </span>
      </div>
    </div>
  );
};

export const PixelArrowIcon: React.FC<{
  direction: 'left' | 'right' | 'up';
  className?: string;
}> = ({ direction, className = 'w-8 h-8' }) => {
  if (direction === 'up') {
    return (
      <svg viewBox="0 0 16 16" className={className} shapeRendering="crispEdges" aria-hidden="true">
        {/* Dark pixel outline */}
        <rect x="6" y="1" width="4" height="2" fill="#060d1b" />
        <rect x="4" y="3" width="8" height="2" fill="#060d1b" />
        <rect x="2" y="5" width="12" height="2" fill="#060d1b" />
        <rect x="1" y="7" width="14" height="4" fill="#060d1b" />
        <rect x="5" y="11" width="6" height="4" fill="#060d1b" />
        {/* Beveled Aether cyan body & bright top highlight */}
        <rect x="7" y="2" width="2" height="2" fill="#e0f2fe" />
        <rect x="5" y="4" width="6" height="2" fill="#7dd3fc" />
        <rect x="3" y="6" width="10" height="2" fill="#38bdf8" />
        <rect x="2" y="8" width="12" height="2" fill="#0ea5e9" />
        <rect x="6" y="10" width="4" height="4" fill="#0284c7" />
        <rect x="7" y="6" width="2" height="6" fill="#bae6fd" />
      </svg>
    );
  }
  if (direction === 'left') {
    return (
      <svg viewBox="0 0 16 16" className={className} shapeRendering="crispEdges" aria-hidden="true">
        <rect x="1" y="6" width="2" height="4" fill="#060d1b" />
        <rect x="3" y="4" width="2" height="8" fill="#060d1b" />
        <rect x="5" y="2" width="2" height="12" fill="#060d1b" />
        <rect x="7" y="1" width="4" height="14" fill="#060d1b" />
        <rect x="11" y="5" width="4" height="6" fill="#060d1b" />
        <rect x="2" y="7" width="2" height="2" fill="#e0f2fe" />
        <rect x="4" y="5" width="2" height="6" fill="#7dd3fc" />
        <rect x="6" y="3" width="2" height="10" fill="#38bdf8" />
        <rect x="8" y="2" width="2" height="12" fill="#0ea5e9" />
        <rect x="10" y="6" width="4" height="4" fill="#0284c7" />
        <rect x="6" y="7" width="6" height="2" fill="#bae6fd" />
      </svg>
    );
  }
  return (
    <svg viewBox="0 0 16 16" className={className} shapeRendering="crispEdges" aria-hidden="true">
      <rect x="13" y="6" width="2" height="4" fill="#060d1b" />
      <rect x="11" y="4" width="2" height="8" fill="#060d1b" />
      <rect x="9" y="2" width="2" height="12" fill="#060d1b" />
      <rect x="5" y="1" width="4" height="14" fill="#060d1b" />
      <rect x="1" y="5" width="4" height="6" fill="#060d1b" />
      <rect x="12" y="7" width="2" height="2" fill="#e0f2fe" />
      <rect x="10" y="5" width="2" height="6" fill="#7dd3fc" />
      <rect x="8" y="3" width="2" height="10" fill="#38bdf8" />
      <rect x="6" y="2" width="2" height="12" fill="#0ea5e9" />
      <rect x="2" y="6" width="4" height="4" fill="#0284c7" />
      <rect x="4" y="7" width="6" height="2" fill="#bae6fd" />
    </svg>
  );
};

export const PRIMARY_HOLD_RADIAL_SEGMENTS: ReadonlyArray<{ x: number; y: number; w: number; h: number }> = [
  { x: 11, y: 1, w: 3, h: 2 },
  { x: 16, y: 1, w: 3, h: 2 },
  { x: 21, y: 4, w: 2, h: 3 },
  { x: 21, y: 10, w: 2, h: 4 },
  { x: 21, y: 17, w: 2, h: 3 },
  { x: 16, y: 21, w: 3, h: 2 },
  { x: 11, y: 21, w: 3, h: 2 },
  { x: 5, y: 21, w: 3, h: 2 },
  { x: 1, y: 17, w: 2, h: 3 },
  { x: 1, y: 10, w: 2, h: 4 },
  { x: 1, y: 4, w: 2, h: 3 },
  { x: 5, y: 1, w: 3, h: 2 },
];
