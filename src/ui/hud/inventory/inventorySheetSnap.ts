export type InventorySheetDetent = 'collapsed' | 'compact' | 'expanded';

export interface InventoryDetentHeights {
  collapsed: 0;
  compact: number;
  expanded: number;
}

export const INVENTORY_FLICK_VELOCITY_THRESHOLD = 0.45; // px/ms
export const INVENTORY_DRAG_TAP_THRESHOLD_PX = 6;

/**
 * Computes responsive snap detent pixel heights for the bottom-anchored expandable
 * inventory tray across both Portrait and Landscape viewports.
 */
export function getInventoryDetentHeights(
  viewportHeight: number,
  isPortrait: boolean
): InventoryDetentHeights {
  const safeVh = Number.isFinite(viewportHeight) && viewportHeight > 0 ? viewportHeight : 768;
  const maxAllowed = Math.max(260, safeVh - (isPortrait ? 56 : 64));

  const compactTarget = isPortrait
    ? Math.round(safeVh * 0.39)
    : Math.round(safeVh * 0.41);
  const compact = Math.min(
    maxAllowed - 90,
    Math.max(isPortrait ? 228 : 210, Math.min(isPortrait ? 350 : 320, compactTarget))
  );

  const expandedTarget = isPortrait
    ? Math.round(safeVh * 0.80)
    : Math.round(safeVh * 0.78);
  const expanded = Math.min(
    maxAllowed,
    Math.max(compact + 110, Math.min(isPortrait ? 760 : 660, expandedTarget))
  );

  return {
    collapsed: 0,
    compact: Math.round(compact),
    expanded: Math.round(expanded),
  };
}

export function clampInventoryDrawerHeight(
  rawHeightPx: number,
  heights: InventoryDetentHeights
): number {
  if (!Number.isFinite(rawHeightPx)) return 0;
  return Math.max(heights.collapsed, Math.min(heights.expanded, Math.round(rawHeightPx)));
}

export function isDragGestureBeyondThreshold(
  deltaYPx: number,
  thresholdPx = INVENTORY_DRAG_TAP_THRESHOLD_PX
): boolean {
  return Math.abs(deltaYPx) >= thresholdPx;
}

/**
 * Resolves which detent the tray should snap to on pointer release.
 * `heightVelocityPxPerMs`: positive = expanding upward, negative = collapsing downward.
 */
export function resolveInventorySnapDetent(params: {
  heightPx: number;
  heightVelocityPxPerMs: number;
  heights: InventoryDetentHeights;
  startDetent?: InventorySheetDetent;
}): InventorySheetDetent {
  const { heightPx, heightVelocityPxPerMs, heights, startDetent = 'compact' } = params;
  const clamped = clampInventoryDrawerHeight(heightPx, heights);

  // Fast directional flicks override distance thresholds
  if (heightVelocityPxPerMs >= INVENTORY_FLICK_VELOCITY_THRESHOLD) {
    if (startDetent === 'collapsed' && clamped < heights.compact * 0.9) return 'compact';
    return 'expanded';
  }
  if (heightVelocityPxPerMs <= -INVENTORY_FLICK_VELOCITY_THRESHOLD) {
    if (startDetent === 'expanded' && clamped > heights.compact * 1.15) return 'compact';
    return 'collapsed';
  }

  // Slow release snaps to nearest detent (slightly biased to keep compact open above 44%)
  const collapseCutoff = heights.compact * 0.44;
  const expandCutoff = (heights.compact + heights.expanded) * 0.5;
  if (clamped < collapseCutoff) return 'collapsed';
  if (clamped >= expandCutoff) return 'expanded';
  return 'compact';
}

/**
 * Simple tap cycle when tapping the drag grip handle without dragging.
 */
export function cycleInventoryDetentOnTap(
  current: InventorySheetDetent
): Exclude<InventorySheetDetent, 'collapsed'> {
  if (current === 'expanded') return 'compact';
  return 'expanded';
}
