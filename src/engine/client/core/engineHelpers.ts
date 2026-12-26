import { getItemDef, isCropSeed, ITEM_IDS, CATALOG, type WorldSceneryTheme } from "@data/items/index.ts";
import { PLAYER_HEIGHT, PLAYER_WIDTH, TILE_SIZE } from "@data/constants/index.ts";
import { COSMIC_AETHER_CANVAS } from "@data/visuals/uiTheme.ts";
import { measurePondInfo } from "@bridge/sharedContracts.ts";
import { isBaitOrLureItem, getPlantGrowthState, tileIndexIn } from "@bridge/sharedContracts.ts";
import { getPondRodSpec, isPondFishItemId } from "@data/items/pond.ts";
import { getTileSprite } from "@client/assets/pixelArt.ts";
import type { PlayerBody } from "@client/core/physics.ts";
import type { FrameMetrics } from "@client/core/motionSmoothing.ts";
import type { CrackMaterial, CrackTransform } from "@client/assets/blocks/crackTextures.ts";
import type { SmartContextAction } from "@bridge/sharedContracts.ts";
import type { HomeworldReservoirState } from "@bridge/sharedContracts.ts";
import type {
  AreaLockRecord,
  AtmMachineRecord,
  BfgCollectorRecord,
  DisplayBlockRecord,
  DoorLinkRecord,
  FishArchiveRecord,
  FurnaceRecord,
  GuestbookRecord,
  MannequinRecord,
  MatteragenRecord,
  OreCrusherRecord,
  PlantedTree,
  ShareLockRecord,
  VaultboxRecord,
  VendingMachineRecord,
  WorldLockRecord,
  WorldState,
} from "@bridge/sharedContracts.ts";
import { drawPlantedCropStage, drawHarvestReadyAura } from "@client/assets/crops/cropArt.ts";

export type FishingPhase = 'IDLE_READY' | 'WAITING' | 'STRIKE_WINDOW' | 'REELING' | 'DAZE_REELER' | 'LAND_READY';
export type FishSizeTier = 'tiny' | 'small' | 'normal' | 'large' | 'huge' | 'trophy';
export const FISHING_CAST_MAX_RANGE_TILES = 2;
export function computeAutoFloaterDepth(_a: number, _b: number, _c: number): number { return 1; }

export function getRodProfile(itemId: number, _sys?: unknown): { name: string; maxDepth: number; castRangeTiles: number } | null {
  const spec = getPondRodSpec(itemId);
  if (!spec) return null;
  return { name: spec.name, maxDepth: 3, castRangeTiles: spec.castRangeTiles };
}

export function isBaitItem(itemId?: number | null): boolean {
  return isBaitOrLureItem(itemId);
}
export function isFishItem(itemId?: number | null): boolean {
  return isPondFishItemId(itemId ?? 0);
}
export function isWithinFishingCastRange(body: PlayerBody, tx: number, ty: number, range: number): boolean {
  const px = body.x + PLAYER_WIDTH * 0.5;
  const py = body.y + PLAYER_HEIGHT * 0.5;
  const cx = (tx + 0.5) * TILE_SIZE;
  const cy = (ty + 0.5) * TILE_SIZE;
  const maxDist = range * TILE_SIZE;
  const dx = cx - px;
  const dy = cy - py;
  return dx * dx + dy * dy <= maxDist * maxDist;
}
export function measureWaterColumnDepth(world: WorldState, tx: number, ty: number): { isWaterSurface: boolean; fluidType: number; waterColumnTiles: number; poolDepth: number } {
  const w = world.width || 100;
  const h = world.height || 60;
  if (tx < 0 || tx >= w || ty < 0 || ty >= h) {
    return { isWaterSurface: false, fluidType: 0, waterColumnTiles: 0, poolDepth: 0 };
  }
  if (world.fg[ty * w + tx] !== ITEM_IDS.POND_WATER) {
    return { isWaterSurface: false, fluidType: 0, waterColumnTiles: 0, poolDepth: 0 };
  }
  const aboveIsWater = ty > 0 && world.fg[(ty - 1) * w + tx] === ITEM_IDS.POND_WATER;
  if (aboveIsWater) {
    return { isWaterSurface: false, fluidType: 1, waterColumnTiles: 0, poolDepth: 0 };
  }
  const pondInfo = measurePondInfo(world, tx, ty);
  const poolDepth = pondInfo.tier === 'grotto' ? 3 : pondInfo.tier === 'deep' ? 2 : 1;
  return {
    isWaterSurface: true,
    fluidType: 1,
    waterColumnTiles: pondInfo.depth,
    poolDepth,
  };
}

export const FISH_ARCHIVE_PLACEMENT_RADIUS = 5;
export function isSystemWorld(name?: string | null): boolean {
  return Boolean(name && name.trim().toUpperCase() === 'NEXUS');
}
export function canPlaceWorldCoreFishArchive(_w: unknown, _tx: number, _ty: number): { ok: boolean; reason?: string } {
  return { ok: false, reason: 'Fish Archive is disabled in solo mode.' };
}

export const EMISSIVE_FILL_STYLES = new WeakMap<object, string>();

export type ParticleShape = 'shard' | 'spark' | 'ring' | 'dust' | 'plus';

export interface Particle {
  active: boolean;
  shape: ParticleShape;
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  maxLife: number;
  size: number;
  endSize: number;
  gravity: number;
  drag: number;
  rot: number;
  vRot: number;
  color: string;
  accentColor: string;
}

export interface TileAnim {
  kind: 'hit' | 'place';
  startedAt: number;
  durationMs: number;
  dirX: number;
  dirY: number;
  itemId: number;
}

export interface WorldPopup {
  x: number;
  y: number;
  vy: number;
  text: string;
  color: string;
  life: number;
  maxLife: number;
}

export interface TileCrackVisual {
  hits: number;
  maxHits: number;
  expiresAt: number;
  /** Item being damaged (fg, plant seed, or bg) — orientation re-locks if it changes */
  targetId: number;
  material: CrackMaterial;
  /** Orientation locked on the first hit so fractures grow in place */
  transform: CrackTransform;
  /** Sprite whose silhouette clips the crack; null for animated plants (unmasked) */
  maskItemId: number | null;
}

export interface TileInspectInfo {
  tx: number;
  ty: number;
  fgId: number;
  fgName: string;
  bgName: string;
  plantInfo?: string;
  lockInfo?: string;
  worldLock?: WorldLockRecord | null;
  areaLock?: AreaLockRecord | null;
  shareLock?: ShareLockRecord | null;
  isLandlord?: boolean;
  isGreensVendor?: boolean;
  isRiftTerminal?: boolean;
  isWorldCore?: boolean;
  isWaterReservoir?: boolean;
  isHomeworldV2?: boolean;
  reservoir?: HomeworldReservoirState | null;
  vendingMachine?: VendingMachineRecord | null;
  furnace?: FurnaceRecord | null;
  oreCrusher?: OreCrusherRecord | null;
  bfgCollector?: BfgCollectorRecord | null;
  isExchangeTerminal?: boolean;
  isPixobyteDigichange?: boolean;
  isScenicModulator?: boolean;
  sceneryTheme?: WorldSceneryTheme;
  preselectedOrbItemId?: number | null;
  signText?: string | null;
  matteragenEngine?: MatteragenRecord | null;
  atmMachine?: AtmMachineRecord | null;
  vaultbox?: VaultboxRecord | null;
  displayBlock?: DisplayBlockRecord | null;
  guestbook?: GuestbookRecord | null;
  fishArchive?: FishArchiveRecord | null;
  mannequin?: MannequinRecord | null;
  bgId?: number;
  isDoor?: boolean;
  isNexusDoor?: boolean;
  doorMode?: 'use' | 'edit';
  canEditDoor?: boolean;
  canEditSign?: boolean;
  doorLink?: DoorLinkRecord | null;
}

export type { SmartContextAction };

export interface EngineCallbacks {
  onMoveSync?: (state: {
    x: number;
    y: number;
    vx: number;
    vy: number;
    facing: 1 | -1;
    grounded: boolean;
    punching: boolean;
    placing?: boolean;
  }) => void;
  onPunchTile?: (tx: number, ty: number, toolItemId?: number, adminEdit?: boolean) => void;
  onPlaceTile?: (tx: number, ty: number, itemId: number, adminEdit?: boolean) => void;
  onPlowTile?: (tx: number, ty: number, adminEdit?: boolean) => void;
  onPickupDrop?: (dropId: string, x?: number, y?: number) => void;
  onInspectTile?: (info: TileInspectInfo | null) => void;
  onCoordsChange?: (tx: number, ty: number) => void;
  onCastFishing?: (tx: number, ty: number, rodItemId: number, baitItemId: number | null, inHotspot?: boolean) => void;
  onFishingEarlyCancel?: () => void;
  onFishingActionPress?: () => void;
  onUseConsumable?: (itemId: number, tx?: number, ty?: number) => void;
  onApplyShifterOrb?: (tx: number, ty: number, orbItemId: number) => void;
  onHazardHit?: (hazard: 'acid' | 'spikes') => void;
  onUseDoor?: (tx: number, ty: number) => void;
  onUseEntrancePortal?: () => void;
  onPlaceWorldCoreVaultbox?: (tx: number, ty: number) => void;
  onPlaceWorldCoreFishArchive?: (tx: number, ty: number) => void;
  onRelocateMatteragen?: (srcTx: number, srcTy: number, dstTx: number, dstTy: number) => void;
  onInspectPlayer?: (playerId: string) => void;
  onSystemNotice?: (text: string, tone: 'info' | 'gold' | 'emerald' | 'ruby') => void;
  onContextActionChange?: (action: SmartContextAction | null) => void;
  onFrameMetrics?: (metrics: FrameMetrics) => void;
}

export const MAX_PARTICLES = 280;
export const MAX_POPUPS = 24;
export const PUNCH_ANIM_DURATION = 0.28;
export const PLACE_ANIM_DURATION = 0.24;
export const PLACE_COOLDOWN = 0.24;


export function drawWrenchBadge(ctx: CanvasRenderingContext2D, x: number, y: number, size: number) {
    ctx.save();
    ctx.fillStyle = COSMIC_AETHER_CANVAS.hullTop;
    ctx.strokeStyle = COSMIC_AETHER_CANVAS.cyan;
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.arc(x + size / 2, y + size / 2, size / 2 - 1, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Crisp compact wrench icon
    const s = size * 0.28;
    const cx = x + size / 2;
    const cy = y + size / 2;
    ctx.strokeStyle = COSMIC_AETHER_CANVAS.textPrimary;
    ctx.lineWidth = Math.max(2, size * 0.14);
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(cx - s, cy + s);
    ctx.lineTo(cx + s * 0.55, cy - s * 0.55);
    ctx.stroke();
    ctx.fillStyle = COSMIC_AETHER_CANVAS.cyan;
    ctx.fillRect(Math.round(cx + s * 0.25), Math.round(cy - s * 0.95), Math.max(3, Math.round(s * 0.8)), Math.max(3, Math.round(s * 0.8)));
    ctx.restore();
  }

export function drawPlantedTree(
    world: WorldState,
    ctx: CanvasRenderingContext2D,
    plant: PlantedTree,
    sx: number,
    sy: number,
    animNowMs: number,
    wallNowMs = Date.now()
  ) {
    const def = getItemDef(plant.seedId);
    const { stage } = getPlantGrowthState(plant, wallNowMs);
    const leafColor = def?.colorPrimary ?? '#4ea84e';
    const shadeLeaf = def?.colorSecondary ?? '#286b35';
    const highlight = def?.colorAccent ?? '#b8f58c';

    const scale = TILE_SIZE / 48;
    const sway = stage === 'mature' ? Math.round(Math.sin(animNowMs * 0.0025 + plant.x * 0.7) * 1.8) : 0;
    const growthScale = stage === 'planted' ? 0.08 : stage === 'sprout' ? 0.28 : stage === 'young' ? 0.52 : stage === 'developing' ? 0.78 : 1;

    // Soil-sown Crop Seeds grow as distinct archetype-aware multi-stage vegetable/fruit crop beds
    if (isCropSeed(plant.seedId)) {
      drawPlantedCropStage(ctx, plant, sx, sy, animNowMs, wallNowMs, getTileSprite);
      return;
    }

    const canopyW = Math.round((14 + growthScale * 26) * scale);
    const canopyH = Math.round((8 + growthScale * 20) * scale);
    const canopyX = sx + Math.round((TILE_SIZE - canopyW) / 2) + sway;
    const canopyY = sy + Math.round(38 * scale) - canopyH - Math.round(growthScale * 10 * scale);
    const potKey = `${plant.x},${plant.y}`;
    const pIdx = tileIndexIn(world, plant.x, plant.y);
    if (world.seedPots?.[potKey] || world.fg[pIdx] === ITEM_IDS.SEED_POT) {
      ctx.drawImage(getTileSprite(ITEM_IDS.SEED_POT), sx, sy, TILE_SIZE, TILE_SIZE);
    }

    if (stage === 'planted') {
      if (!world.seedPots?.[potKey] && world.fg[pIdx] !== ITEM_IDS.SEED_POT) {
        ctx.fillStyle = '#151b26'; ctx.fillRect(sx + Math.round(14 * scale), sy + Math.round(36 * scale), Math.round(20 * scale), Math.round(12 * scale));
        ctx.fillStyle = '#6b4222'; ctx.fillRect(sx + Math.round(16 * scale), sy + Math.round(38 * scale), Math.round(16 * scale), Math.round(8 * scale));
      }
      const seedSize = Math.round(16 * scale);
      ctx.drawImage(
        getTileSprite(plant.seedId),
        Math.round(sx + (TILE_SIZE - seedSize) * 0.5),
        sy + Math.round(26 * scale),
        seedSize,
        seedSize
      );
      return;
    }

    if (stage === 'sprout') {
      const cxStem = sx + Math.round(24 * scale) + sway;
      ctx.fillStyle = '#151b26';
      ctx.fillRect(cxStem - 2, sy + Math.round(22 * scale), Math.round(4 * scale), Math.round(16 * scale));
      ctx.fillStyle = '#7c4e2a';
      ctx.fillRect(cxStem - 1, sy + Math.round(23 * scale), Math.round(2 * scale), Math.round(14 * scale));
      ctx.fillStyle = shadeLeaf;
      ctx.fillRect(cxStem - Math.round(8 * scale), sy + Math.round(19 * scale), Math.round(16 * scale), Math.round(7 * scale));
      ctx.fillStyle = leafColor;
      ctx.fillRect(cxStem - Math.round(6 * scale), sy + Math.round(18 * scale), Math.round(12 * scale), Math.round(6 * scale));
      ctx.fillStyle = highlight;
      ctx.fillRect(cxStem - Math.round(4 * scale), sy + Math.round(19 * scale), Math.round(4 * scale), Math.round(3 * scale));
      return;
    }

    const trunkH = Math.round((9 + growthScale * 25) * scale);
    const trunkW = Math.round((3 + growthScale * 7) * scale);
    ctx.fillStyle = '#151b26'; ctx.fillRect(sx + Math.round(24 * scale) - Math.floor(trunkW / 2), sy + TILE_SIZE - trunkH, trunkW + Math.round(2 * scale), trunkH);
    ctx.fillStyle = '#6b4222'; ctx.fillRect(sx + Math.round(24 * scale) - Math.floor(trunkW / 2) + 1, sy + TILE_SIZE - trunkH + 1, trunkW, trunkH - 1);
    ctx.fillStyle = '#a36836'; ctx.fillRect(sx + Math.round(24 * scale) - Math.floor(trunkW / 2) + 1, sy + TILE_SIZE - trunkH + 2, Math.round(2 * scale), trunkH - 3);
    // Seed IDs select a stable species silhouette while each species keeps its own palette.
    const species = Math.abs(plant.seedId) % 3;
    const layers = species === 0
      ? [
          { inset: 7, y: 0, h: Math.max(3, Math.floor(canopyH * 0.38)) },
          { inset: 3, y: Math.floor(canopyH * 0.25), h: Math.max(4, Math.floor(canopyH * 0.48)) },
          { inset: 0, y: Math.floor(canopyH * 0.58), h: Math.max(3, Math.floor(canopyH * 0.42)) },
        ]
      : species === 1
        ? [
            { inset: Math.floor(canopyW * 0.34), y: 0, h: Math.max(3, Math.floor(canopyH * 0.34)) },
            { inset: Math.floor(canopyW * 0.2), y: Math.floor(canopyH * 0.25), h: Math.max(4, Math.floor(canopyH * 0.38)) },
            { inset: Math.floor(canopyW * 0.05), y: Math.floor(canopyH * 0.55), h: Math.max(3, Math.floor(canopyH * 0.45)) },
          ]
        : [
            { inset: Math.floor(canopyW * 0.24), y: 0, h: Math.max(3, Math.floor(canopyH * 0.3)) },
            { inset: Math.floor(canopyW * 0.1), y: Math.floor(canopyH * 0.22), h: Math.max(4, Math.floor(canopyH * 0.36)) },
            { inset: 0, y: Math.floor(canopyH * 0.5), h: Math.max(3, Math.floor(canopyH * 0.5)) },
          ];
    for (const layer of layers) {
      const layerW = Math.max(4, canopyW - layer.inset * 2);
      const layerX = canopyX + layer.inset;
      const layerY = canopyY + layer.y;
      ctx.fillStyle = '#151b26';
      ctx.fillRect(layerX - 2, layerY - 1, layerW + 4, layer.h + 2);
      ctx.fillStyle = shadeLeaf;
      ctx.fillRect(layerX, layerY, layerW, layer.h);
      ctx.fillStyle = leafColor;
      ctx.fillRect(layerX + 1, layerY + 1, Math.max(2, layerW - 2), Math.max(2, layer.h - 2));
    }
    ctx.fillStyle = highlight;
    ctx.fillRect(canopyX + Math.max(2, Math.floor(canopyW * 0.24)), canopyY + 2,
      Math.max(3, Math.floor(canopyW * 0.25)), Math.max(2, Math.floor(canopyH * 0.2)));
    if (stage === 'developing') {
      // Developing unripe blossom/bud dots
      ctx.fillStyle = highlight;
      ctx.fillRect(canopyX + 4, canopyY + Math.floor(canopyH * 0.5), 4, 4);
      ctx.fillRect(canopyX + canopyW - 8, canopyY + Math.floor(canopyH * 0.42), 4, 4);
    }
    if (stage === 'mature') {
      const seedKey = plant.x * 0.73 + plant.y * 0.31;
      const bob = Math.round(Math.sin(animNowMs * 0.0044 + seedKey * 1.3) * 0.9);
      drawHarvestReadyAura(
        ctx,
        sx + Math.round(TILE_SIZE * 0.5) + Math.round(sway * 0.5),
        sy + TILE_SIZE - Math.round(2 * scale),
        canopyY,
        canopyW,
        animNowMs,
        seedKey,
        highlight,
        def?.rarity === 'legendary',
        scale
      );
      // 3 plump outlined fruit/crystal clusters with 2-tone shading, specular shine, and subtle bob
      const clusterSize = Math.max(5, Math.round(6 * scale));
      const clusters: [number, number][] = [
        [canopyX + Math.round(canopyW * 0.14), canopyY + Math.round(canopyH * 0.44) + bob],
        [canopyX + Math.round(canopyW * 0.45), canopyY + Math.round(canopyH * 0.22) - bob],
        [canopyX + Math.round(canopyW * 0.68), canopyY + Math.round(canopyH * 0.48) + bob],
      ];
      for (const [fx, fy] of clusters) {
        ctx.fillStyle = '#121822';
        ctx.fillRect(fx - 1, fy, clusterSize + 2, clusterSize);
        ctx.fillRect(fx, fy - 1, clusterSize, clusterSize + 2);
        ctx.fillStyle = shadeLeaf;
        ctx.fillRect(fx, fy, clusterSize, clusterSize);
        ctx.fillStyle = highlight;
        ctx.fillRect(fx, fy, clusterSize - 1, clusterSize - 1);
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(fx + 1, fy + 1, Math.max(1, Math.floor(clusterSize * 0.34)), Math.max(1, Math.floor(clusterSize * 0.34)));
      }
    }
  }
