import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import {
  clampInventoryDrawerHeight,
  cycleInventoryDetentOnTap,
  getInventoryDetentHeights,
  isDragGestureBeyondThreshold,
  resolveInventorySnapDetent,
} from '@ui/hud/inventory/inventorySheetSnap.ts';

describe('Draggable Expandable Inventory Sheet Snap Logic', () => {
  it('computes strictly ordered viewport-safe detent heights for desktop and mobile', () => {
    const desktop = getInventoryDetentHeights(900, false);
    assert.equal(desktop.collapsed, 0);
    assert.ok(desktop.compact >= 210 && desktop.compact <= 320);
    assert.ok(desktop.expanded > desktop.compact && desktop.expanded <= 900 - 64);

    const mobile = getInventoryDetentHeights(844, true);
    assert.equal(mobile.collapsed, 0);
    assert.ok(mobile.compact >= 228 && mobile.compact <= 350);
    assert.ok(mobile.expanded > mobile.compact && mobile.expanded <= 844 - 56);

    const tiny = getInventoryDetentHeights(420, false);
    assert.ok(tiny.compact > 0 && tiny.compact < tiny.expanded);
    assert.ok(tiny.expanded <= 420 - 64);
  });

  it('clamps raw drag heights strictly within [0, expanded]', () => {
    const heights = getInventoryDetentHeights(900, false);
    assert.equal(clampInventoryDrawerHeight(-120, heights), 0);
    assert.equal(clampInventoryDrawerHeight(heights.expanded + 500, heights), heights.expanded);
    assert.equal(clampInventoryDrawerHeight(Number.NaN, heights), 0);
    assert.equal(clampInventoryDrawerHeight(heights.compact + 12.6, heights), heights.compact + 13);
  });

  it('snaps by velocity on fast flicks and by nearest detent on slow release', () => {
    const heights = getInventoryDetentHeights(900, false);

    // Slow release near bottom -> collapsed
    assert.equal(
      resolveInventorySnapDetent({
        heightPx: heights.compact * 0.25,
        heightVelocityPxPerMs: 0.05,
        heights,
        startDetent: 'compact',
      }),
      'collapsed'
    );

    // Slow release in middle -> compact
    assert.equal(
      resolveInventorySnapDetent({
        heightPx: heights.compact + 20,
        heightVelocityPxPerMs: 0.02,
        heights,
        startDetent: 'compact',
      }),
      'compact'
    );

    // Slow release past midpoint -> expanded
    assert.equal(
      resolveInventorySnapDetent({
        heightPx: (heights.compact + heights.expanded) * 0.5 + 15,
        heightVelocityPxPerMs: 0,
        heights,
        startDetent: 'compact',
      }),
      'expanded'
    );

    // Fast upward flick from collapsed partial drag -> compact
    assert.equal(
      resolveInventorySnapDetent({
        heightPx: heights.compact * 0.55,
        heightVelocityPxPerMs: 0.72,
        heights,
        startDetent: 'collapsed',
      }),
      'compact'
    );

    // Fast upward flick from compact -> expanded
    assert.equal(
      resolveInventorySnapDetent({
        heightPx: heights.compact + 12,
        heightVelocityPxPerMs: 0.85,
        heights,
        startDetent: 'compact',
      }),
      'expanded'
    );

    // Fast downward flick from expanded -> compact
    assert.equal(
      resolveInventorySnapDetent({
        heightPx: heights.expanded - 20,
        heightVelocityPxPerMs: -0.9,
        heights,
        startDetent: 'expanded',
      }),
      'compact'
    );

    // Fast downward flick from compact -> collapsed
    assert.equal(
      resolveInventorySnapDetent({
        heightPx: heights.compact - 20,
        heightVelocityPxPerMs: -0.9,
        heights,
        startDetent: 'compact',
      }),
      'collapsed'
    );
  });

  it('distinguishes tap vs drag and cycles detents cleanly on handle tap', () => {
    assert.equal(isDragGestureBeyondThreshold(0), false);
    assert.equal(isDragGestureBeyondThreshold(4), false);
    assert.equal(isDragGestureBeyondThreshold(-6), true);
    assert.equal(isDragGestureBeyondThreshold(14), true);

    assert.equal(cycleInventoryDetentOnTap('collapsed'), 'expanded');
    assert.equal(cycleInventoryDetentOnTap('compact'), 'expanded');
    assert.equal(cycleInventoryDetentOnTap('expanded'), 'compact');
  });
});
