import { PLAYER_HEIGHT, PLAYER_WIDTH, TILE_SIZE } from '@data/constants/index.ts';
import { ITEM_IDS, type ItemDefinition } from '@data/items/index.ts';
import { getTileSprite } from '@client/assets/pixelArt.ts';
import {
  canBreakTile,
  canPlaceTile,
  canPlowTile,
  getEntrancePortalAt,
  inBoundsWorld,
  isWithinReach,
} from '@bridge/sharedContracts.ts';
import { COSMIC_AETHER_CANVAS } from '@data/visuals/uiTheme.ts';
import type { WorldState } from '@bridge/sharedContracts.ts';

export interface BrushTrailEntry {
  tx: number;
  ty: number;
  kind: 'place' | 'break' | 'plow';
  life: number;
  maxLife: number;
}

export interface OverlayContextAction {
  tx: number;
  ty: number;
  tone: 'cyan' | 'gold' | 'emerald';
}

export interface OverlayCrackVisual {
  hits: number;
  maxHits: number;
}

export interface WorldInteractionOverlayParams {
  ctx: CanvasRenderingContext2D;
  world: WorldState;
  cx: number;
  cy: number;
  nowMs: number;
  bodyX: number;
  bodyY: number;
  playerCtx: {
    id: string;
    name?: string;
    x: number;
    y: number;
    adminWorldEdit: boolean;
  };
  reach: number;
  adminWorldEdit: boolean;
  vaultboxPlacementMode: boolean;
  reachRingAlpha: number;
  showGhostPreview: boolean;
  activeItemId: number;
  activeItemDef: ItemDefinition | undefined;
  brushTrails: readonly BrushTrailEntry[];
  currentContextAction: OverlayContextAction | null;
  aimTarget: { tx: number; ty: number } | null;
  cracks: ReadonlyMap<string, OverlayCrackVisual>;
}

/**
 * Renders Alteria's Cosmic Aether world-canvas interaction layer:
 * - Subtle Aether Reach Ring
 * - Fading Drag-Brush tile trails
 * - Smart Interactable Rim Highlight
 * - Ghost Block Placement Preview with Emerald/Coral validity tint
 * - Crisp Cosmic Corner-Bracket Target Reticle + crack progress & micro-reason badge
 */
export function renderWorldInteractionOverlay(params: WorldInteractionOverlayParams): void {
  const {
    ctx,
    world,
    cx,
    cy,
    nowMs,
    bodyX,
    bodyY,
    playerCtx,
    reach,
    adminWorldEdit,
    vaultboxPlacementMode,
    reachRingAlpha,
    showGhostPreview,
    activeItemId,
    activeItemDef,
    brushTrails,
    currentContextAction,
    aimTarget,
    cracks,
  } = params;
  const isPlacementOverlayActive = vaultboxPlacementMode;

  // 1. Subtle Aether Reach Ring centered on player torso
  if (reachRingAlpha > 0.02 && !isPlacementOverlayActive) {
    const ringCx = bodyX + PLAYER_WIDTH * 0.5 - cx;
    const ringCy = bodyY + PLAYER_HEIGHT * 0.5 - cy;
    const ringRadius = reach * TILE_SIZE;
    ctx.save();
    ctx.globalAlpha = reachRingAlpha * (adminWorldEdit ? 0.55 : 0.72);
    ctx.strokeStyle = adminWorldEdit
      ? COSMIC_AETHER_CANVAS.gold
      : COSMIC_AETHER_CANVAS.cyanRing;
    ctx.lineWidth = 1.5;
    ctx.setLineDash([7, 7]);
    ctx.lineDashOffset = -(nowMs * 0.012);
    ctx.beginPath();
    ctx.arc(ringCx, ringCy, ringRadius, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.restore();
  }

  // 2. Fading Aether Drag-Brush Tile Trails
  // 2. Fading Aether Drag-Brush Tile Trails (visual highlight boxes removed for clean canvas)
  void brushTrails;

  // 3. Interactive block highlights are strictly reserved for Wrench mode (handled in engine.ts).
  void currentContextAction;
  void cracks;

  // 4. Subtle Ghost Block Placement Preview (Frameless: no colored boxes, reticles, or bracket frames)
  if (aimTarget && !isPlacementOverlayActive && inBoundsWorld(world, aimTarget.tx, aimTarget.ty)) {
    const rx = aimTarget.tx * TILE_SIZE - cx;
    const ry = aimTarget.ty * TILE_SIZE - cy;
    const isTool =
      activeItemId === ITEM_IDS.FIST ||
      activeItemId === ITEM_IDS.WRENCH ||
      activeItemDef?.category === 'tool' ||
      activeItemDef?.category === 'consumable' ||
      activeItemDef?.category === 'wearable' ||
      activeItemDef?.category === 'material';
    const isPlaceable = Boolean(activeItemDef && !isTool && activeItemId !== ITEM_IDS.AIR);

    if (isPlaceable && showGhostPreview) {
      const placeCheck = canPlaceTile(world, playerCtx, activeItemId, aimTarget.tx, aimTarget.ty, reach);
      if (placeCheck.ok) {
        const breathe = 0.52 + Math.sin(nowMs * 0.008) * 0.08;
        ctx.save();
        ctx.globalAlpha = breathe;
        const spr = getTileSprite(activeItemId);
        ctx.drawImage(spr, rx, ry, TILE_SIZE, TILE_SIZE);
        ctx.restore();
      }
    }
  }
}
