import React, { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { soundEngine } from '@client/audio/soundEngine.ts';

export interface SlidingTabItem<T extends string = string> {
  id: T;
  label: React.ReactNode;
  icon?: React.ReactNode;
  badge?: React.ReactNode;
  testId?: string;
  disabled?: boolean;
  accentClass?: string;
}

export interface SlidingTabBarProps<T extends string = string> {
  tabs: ReadonlyArray<SlidingTabItem<T>>;
  activeId: T;
  onSelect: (id: T, direction: 1 | -1 | 0) => void;
  className?: string;
  tabClassName?: string;
  activeTabClassName?: string;
  inactiveTabClassName?: string;
  indicatorClassName?: string;
  variant?: 'pill' | 'underline';
  playAudio?: boolean;
  ariaLabel?: string;
}

interface IndicatorRect {
  left: number;
  width: number;
  ready: boolean;
}

export function SlidingTabBar<T extends string = string>({
  tabs,
  activeId,
  onSelect,
  className = '',
  tabClassName = '',
  activeTabClassName = 'text-white',
  inactiveTabClassName = 'text-slate-300/80 hover:text-white',
  indicatorClassName = '',
  variant = 'pill',
  playAudio = true,
  ariaLabel,
}: SlidingTabBarProps<T>) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const buttonRefs = useRef<Record<string, HTMLButtonElement | null>>({});
  const [indicator, setIndicator] = useState<IndicatorRect>({
    left: 0,
    width: 0,
    ready: false,
  });

  const measureIndicator = () => {
    const activeBtn = buttonRefs.current[activeId];
    const container = containerRef.current;
    if (!activeBtn || !container) return;
    const nextLeft = activeBtn.offsetLeft;
    const nextWidth = activeBtn.offsetWidth;
    setIndicator((prev) => {
      if (prev.ready && prev.left === nextLeft && prev.width === nextWidth) {
        return prev;
      }
      return { left: nextLeft, width: nextWidth, ready: true };
    });
  };

  useLayoutEffect(() => {
    measureIndicator();
  }, [activeId, tabs.length]);

  useEffect(() => {
    const container = containerRef.current;
    if (!container || typeof ResizeObserver === 'undefined') return;
    const ro = new ResizeObserver(() => measureIndicator());
    ro.observe(container);
    return () => ro.disconnect();
  }, [activeId, tabs.length]);

  const handleSelect = (nextId: T) => {
    if (nextId === activeId) return;
    const oldIdx = tabs.findIndex((t) => t.id === activeId);
    const newIdx = tabs.findIndex((t) => t.id === nextId);
    const direction: 1 | -1 | 0 = oldIdx >= 0 && newIdx >= 0 ? (newIdx > oldIdx ? 1 : -1) : 0;
    if (playAudio) {
      soundEngine.uiTabSlide(direction);
    }
    onSelect(nextId, direction);
  };

  const defaultIndicator =
    variant === 'underline'
      ? 'bottom-0 h-[2.5px] rounded-full bg-sky-400 shadow-[0_0_8px_rgba(56,189,248,0.65)]'
      : 'top-1 bottom-1 rounded-[7px] bg-sky-500/28 border border-sky-300/45 shadow-[0_2px_10px_rgba(56,189,248,0.22)]';

  return (
    <div
      ref={containerRef}
      role="tablist"
      aria-label={ariaLabel}
      className={`relative flex items-center ${className}`}
    >
      {indicator.ready && indicator.width > 0 && (
        <span
          aria-hidden="true"
          className={`pointer-events-none absolute left-0 alteria-sliding-tab-indicator ${
            indicatorClassName || defaultIndicator
          }`}
          style={{
            width: `${indicator.width}px`,
            transform: `translate3d(${indicator.left}px, 0, 0)`,
          }}
        />
      )}
      {tabs.map((tab) => {
        const active = tab.id === activeId;
        return (
          <button
            key={tab.id}
            ref={(el) => {
              buttonRefs.current[tab.id] = el;
            }}
            type="button"
            role="tab"
            aria-selected={active}
            disabled={tab.disabled}
            data-testid={tab.testId}
            onClick={() => handleSelect(tab.id)}
            className={`relative z-[1] flex items-center justify-center gap-1.5 transition-colors duration-150 ${tabClassName} ${
              active ? tab.accentClass || activeTabClassName : inactiveTabClassName
            }`}
          >
            {tab.icon}
            <span>{tab.label}</span>
            {tab.badge}
          </button>
        );
      })}
    </div>
  );
}

export interface AnimatedAccordionProps {
  open: boolean;
  className?: string;
  innerClassName?: string;
  children: React.ReactNode;
}

export const AnimatedAccordion: React.FC<AnimatedAccordionProps> = ({
  open,
  className = '',
  innerClassName = '',
  children,
}) => (
  <div
    className={`alteria-accordion ${open ? 'alteria-accordion--open' : ''} ${className}`}
    aria-hidden={!open}
  >
    <div className={`alteria-accordion-inner ${innerClassName}`}>{children}</div>
  </div>
);

export function staggerStyle(index: number, stepMs = 30, maxMs = 260): React.CSSProperties {
  const delay = Math.min(Math.max(0, index) * stepMs, maxMs);
  return { '--alteria-stagger-delay': `${delay}ms` } as React.CSSProperties;
}
