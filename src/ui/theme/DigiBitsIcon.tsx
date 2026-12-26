import React from 'react';
import { DIGIBITS_ICON_SRC } from '@data/visuals/currencyAssets.ts';

export { DIGIBITS_ICON_SRC };

interface DigiBitsIconProps {
  className?: string;
  alt?: string;
}

/**
 * Renders the coin-shape cutout DigiBits currency emblem sized to fit any HUD context.
 */
export const DigiBitsIcon: React.FC<DigiBitsIconProps> = ({
  className = 'w-4 h-4 shrink-0',
  alt = 'DigiBits',
}) => (
  <img
    src={DIGIBITS_ICON_SRC}
    alt={alt}
    aria-hidden="true"
    draggable={false}
    referrerPolicy="no-referrer"
    className={`inline-block object-contain pixelated select-none pointer-events-none ${className}`}
  />
);
