import { CATALOG, getItemDef, ITEM_IDS } from '@data/items/index.ts';
import {
  getEntrancePortalAt,
  getPlantGrowthState,
  isDoorBlock,
  tileIndexIn,
} from '@authority/kernel/WorldRules.ts';
import type { WorldState } from '@authority/generators/StandardWorldGenerator.ts';
import { getProviderStatus } from '@authority/kernel/HomeworldService.ts';
import { getActiveGatewayState } from '@data/items/gateway.ts';

export interface SmartContextAction {
  tx: number;
  ty: number;
  label: string;
  verb: string;
  tone: 'cyan' | 'emerald' | 'gold';
  actionKind: 'inspect' | 'door' | 'portal' | 'harvest' | 'wrench';
}

export interface InteractiveTileContext {
  world: WorldState;
  tx: number;
  ty: number;
  key: string;
  fgId: number;
  bgId: number;
  selectedItemId: number;
}

export interface InteractiveTileBehavior {
  id: string;
  matches: (ctx: InteractiveTileContext) => boolean;
  /** Whether clicking/wrenching this tile opens its inspect/interaction panel regardless of lock edits. */
  isSpecialBlock?: boolean;
  /** Whether joystick break-ray pass 1 should stop at this tile even when protected. */
  blocksBreakRay?: boolean;
  /** Whether tapping with hand/non-admin break tool prioritizes interaction over breaking. */
  smartInteractOnTap?: (ctx: InteractiveTileContext) => boolean;
  /** Whether a blocked break tap still opens inspect panel. */
  inspectOnBlockedBreak?: boolean;
  /** Smart context action badge when near this tile. */
  getSmartContext?: (ctx: InteractiveTileContext) => SmartContextAction | null;
}

export const INTERACTIVE_TILE_REGISTRY: readonly InteractiveTileBehavior[] = [
  {
    id: 'world_core',
    matches: (ctx) => ctx.fgId === ITEM_IDS.WORLD_CORE,
    isSpecialBlock: true,
    blocksBreakRay: true,
    smartInteractOnTap: () => false,
    inspectOnBlockedBreak: false,
  },
  {
    id: 'notice_board',
    matches: (ctx) => ctx.fgId === ITEM_IDS.NOTICE_BOARD,
    isSpecialBlock: true,
    blocksBreakRay: true,
    smartInteractOnTap: () => true,
    inspectOnBlockedBreak: true,
    getSmartContext: ({ tx, ty }) => ({
      tx,
      ty,
      label: 'Announcements Board',
      verb: 'Read',
      tone: 'gold',
      actionKind: 'inspect',
    }),
  },
  {
    id: 'gateway_panel',
    matches: (ctx) => ctx.fgId === ITEM_IDS.GATEWAY_PANEL,
    isSpecialBlock: true,
    blocksBreakRay: false,
    smartInteractOnTap: () => false,
    inspectOnBlockedBreak: false,
    getSmartContext: ({ tx, ty, selectedItemId }) =>
      selectedItemId === ITEM_IDS.WRENCH
        ? {
            tx,
            ty,
            label: 'Gateway Panel',
            verb: 'Open',
            tone: 'cyan',
            actionKind: 'inspect',
          }
        : null,
  },
  {
    id: 'atm_machine',
    matches: (ctx) => ctx.fgId === ITEM_IDS.ATM_MACHINE,
    isSpecialBlock: true,
    blocksBreakRay: true,
    getSmartContext: ({ tx, ty }) => ({
      tx,
      ty,
      label: 'Gem ATM',
      verb: 'Use',
      tone: 'gold',
      actionKind: 'inspect',
    }),
  },
  {
    id: 'scenic_modulator',
    matches: (ctx) => ctx.fgId === ITEM_IDS.SCENIC_MODULATOR,
    isSpecialBlock: true,
    getSmartContext: ({ tx, ty }) => ({
      tx,
      ty,
      label: 'Scenic Modulator',
      verb: 'Shift',
      tone: 'cyan',
      actionKind: 'inspect',
    }),
  },
  {
    id: 'display_block',
    matches: (ctx) => ctx.fgId === ITEM_IDS.DISPLAY_BLOCK,
    isSpecialBlock: true,
    smartInteractOnTap: ({ world, key }) => Boolean(world.displayBlocks?.[key]?.item),
    inspectOnBlockedBreak: true,
    getSmartContext: ({ tx, ty }) => ({
      tx,
      ty,
      label: 'Display Block',
      verb: 'Inspect',
      tone: 'cyan',
      actionKind: 'inspect',
    }),
  },
  {
    id: 'vaultbox',
    matches: (ctx) => ctx.fgId === ITEM_IDS.VAULTBOX || ctx.bgId === ITEM_IDS.VAULTBOX,
    isSpecialBlock: true,
    blocksBreakRay: true,
    smartInteractOnTap: ({ fgId, bgId }) =>
      fgId === ITEM_IDS.AIR && bgId === ITEM_IDS.VAULTBOX,
    getSmartContext: ({ tx, ty }) => ({
      tx,
      ty,
      label: 'WorldCore Vaultbox',
      verb: 'Open',
      tone: 'gold',
      actionKind: 'inspect',
    }),
  },
  {
    id: 'mannequin',
    matches: (ctx) => ctx.fgId === ITEM_IDS.MANNEQUIN || ctx.bgId === ITEM_IDS.MANNEQUIN,
    isSpecialBlock: true,
    smartInteractOnTap: ({ world, key }) =>
      Object.values(world.mannequinBlocks?.[key]?.slots ?? {}).some((s) =>
        Boolean(s && s.qty > 0)
      ),
    inspectOnBlockedBreak: true,
    getSmartContext: ({ tx, ty }) => ({
      tx,
      ty,
      label: 'Mannequin',
      verb: 'Dress',
      tone: 'cyan',
      actionKind: 'inspect',
    }),
  },
  {
    id: 'matteragen_engine',
    matches: (ctx) =>
      ctx.fgId >= ITEM_IDS.MATTERAGEN_BOTANICAL && ctx.fgId <= ITEM_IDS.MATTERAGEN_COSMIC,
    isSpecialBlock: true,
    blocksBreakRay: true,
    getSmartContext: ({ world, key, fgId, tx, ty }) => {
      const eng = world.matteragenEngines?.[key];
      const status = getProviderStatus(eng);
      return {
        tx,
        ty,
        label: getItemDef(fgId)?.name ?? 'Matteragen',
        verb: status === 'ready' ? 'Collect' : 'Manage',
        tone: status === 'ready' ? 'emerald' : 'cyan',
        actionKind: status === 'ready' ? 'harvest' : 'inspect',
      };
    },
  },
  {
    id: 'tackle_box',
    matches: (ctx) => ctx.fgId === ITEM_IDS.TACKLE_BOX,
    isSpecialBlock: false,
    blocksBreakRay: false,
    inspectOnBlockedBreak: false,
    smartInteractOnTap: () => false,
    getSmartContext: ({ world, key, tx, ty }) => {
      const tb = world.tackleBoxes?.[key];
      const status = getProviderStatus(tb);
      if (status !== 'ready') return null;
      return {
        tx,
        ty,
        label: 'Tackle Box',
        verb: 'Harvest',
        tone: 'emerald',
        actionKind: 'harvest',
      };
    },
  },
  {
    id: 'bio_infuser',
    matches: (ctx) => ctx.fgId === ITEM_IDS.AQUAMINT_PRESS,
    isSpecialBlock: true,
    blocksBreakRay: true,
    inspectOnBlockedBreak: true,
    smartInteractOnTap: () => true,
    getSmartContext: ({ tx, ty }) => ({
      tx,
      ty,
      label: 'Aquamint Press',
      verb: 'Mint',
      tone: 'cyan',
      actionKind: 'inspect',
    }),
  },
  {
    id: 'fishing_station',
    matches: (ctx) => ctx.fgId === ITEM_IDS.FISHING_STATION,
    isSpecialBlock: true,
    blocksBreakRay: true,
    inspectOnBlockedBreak: true,
    smartInteractOnTap: () => true,
    getSmartContext: ({ tx, ty }) => ({
      tx,
      ty,
      label: 'Fishing Station',
      verb: 'Upgrade',
      tone: 'gold',
      actionKind: 'inspect',
    }),
  },
  {
    id: 'aquarium_tank',
    matches: (ctx) => ctx.fgId === ITEM_IDS.AQUARIUM_TANK,
    isSpecialBlock: true,
    blocksBreakRay: true,
    inspectOnBlockedBreak: true,
    smartInteractOnTap: () => true,
    getSmartContext: ({ tx, ty }) => ({
      tx,
      ty,
      label: 'Aquarium Tank',
      verb: 'Examine',
      tone: 'cyan',
      actionKind: 'inspect',
    }),
  },
] as const;

export interface PlazaLandmarkAnchor {
  anchorX: number;
  anchorY: number;
  fgId: number;
}

/**
 * Resolves multi-tile visual hitboxes for Sanctuary plaza landmarks back to their anchor tile:
 * - Elevated 2x1 Announcements Board anchored at (ax, ay) spans right over (ax..ax+1, ay-1..ay).
 * - Pedestal 1x1.5 Gateway Panel anchored at (ax, ay) extends into (ax, ay-1).
 */
export function resolvePlazaLandmarkAnchor(
  world: WorldState,
  tx: number,
  ty: number
): PlazaLandmarkAnchor | null {
  const w = world.width || 100;
  const h = world.height || 60;
  const fgAt = (x: number, y: number): number => {
    if (x < 0 || x >= w || y < 0 || y >= h) return ITEM_IDS.AIR;
    return world.fg[tileIndexIn(world, x, y)] ?? ITEM_IDS.AIR;
  };

  // Direct anchor hit
  const direct = fgAt(tx, ty);
  if (direct === ITEM_IDS.NOTICE_BOARD || direct === ITEM_IDS.GATEWAY_PANEL) {
    return { anchorX: tx, anchorY: ty, fgId: direct };
  }
  if (direct !== ITEM_IDS.AIR) return null;

  // Elevated 2x1 Announcements Board: check (tx, ty+1), (tx-1, ty), (tx-1, ty+1)
  for (const [ax, ay] of [
    [tx, ty + 1],
    [tx - 1, ty],
    [tx - 1, ty + 1],
  ] as const) {
    if (fgAt(ax, ay) === ITEM_IDS.NOTICE_BOARD) {
      return { anchorX: ax, anchorY: ay, fgId: ITEM_IDS.NOTICE_BOARD };
    }
  }

  // Pedestal 1x1.5 Gateway Panel: check anchor directly below at (tx, ty+1)
  if (fgAt(tx, ty + 1) === ITEM_IDS.GATEWAY_PANEL) {
    return { anchorX: tx, anchorY: ty + 1, fgId: ITEM_IDS.GATEWAY_PANEL };
  }

  return null;
}

export function buildTileRegistryContext(
  world: WorldState,
  tx: number,
  ty: number,
  selectedItemId: number = ITEM_IDS.FIST
): InteractiveTileContext {
  const idx = tileIndexIn(world, tx, ty);
  const rawFgId = world.fg[idx] ?? ITEM_IDS.AIR;
  const plazaAnchor = rawFgId === ITEM_IDS.AIR ? resolvePlazaLandmarkAnchor(world, tx, ty) : null;
  const resolvedTx = plazaAnchor ? plazaAnchor.anchorX : tx;
  const resolvedTy = plazaAnchor ? plazaAnchor.anchorY : ty;
  const resolvedFgId = plazaAnchor ? plazaAnchor.fgId : rawFgId;
  return {
    world,
    tx: resolvedTx,
    ty: resolvedTy,
    key: `${resolvedTx},${resolvedTy}`,
    fgId: resolvedFgId,
    bgId: world.bg[idx] ?? ITEM_IDS.AIR,
    selectedItemId,
  };
}

export function isRegistrySpecialBlock(ctx: InteractiveTileContext): boolean {
  return INTERACTIVE_TILE_REGISTRY.some(
    (entry) => entry.isSpecialBlock && entry.matches(ctx)
  );
}

export function blocksJoystickBreakRay(ctx: InteractiveTileContext): boolean {
  if (
    CATALOG[ctx.fgId]?.collision === 'solid' ||
    Boolean(CATALOG[ctx.fgId]?.key.includes('sign')) ||
    ctx.fgId === ITEM_IDS.SEED_POT
  ) {
    return true;
  }
  return INTERACTIVE_TILE_REGISTRY.some(
    (entry) => entry.blocksBreakRay && entry.matches(ctx)
  );
}

export function shouldSmartInteractOnTap(ctx: InteractiveTileContext): boolean {
  const hasDoor = isDoorBlock(ctx.fgId) || isDoorBlock(ctx.bgId);
  if (
    Boolean(getEntrancePortalAt(ctx.world, ctx.tx, ctx.ty)) &&
    ctx.world.name !== 'NEXUS' &&
    ctx.selectedItemId === ITEM_IDS.FIST
  ) {
    return true;
  }
  if (
    hasDoor &&
    (ctx.world.name === 'NEXUS' ||
      (Boolean(ctx.world.doorLinks?.[ctx.key]) && ctx.selectedItemId === ITEM_IDS.FIST))
  ) {
    return true;
  }
  return INTERACTIVE_TILE_REGISTRY.some(
    (entry) =>
      Boolean(entry.smartInteractOnTap) &&
      entry.matches(ctx) &&
      Boolean(entry.smartInteractOnTap?.(ctx))
  );
}

export function shouldInspectOnBlockedBreak(ctx: InteractiveTileContext): boolean {
  return INTERACTIVE_TILE_REGISTRY.some(
    (entry) => entry.inspectOnBlockedBreak && entry.matches(ctx)
  );
}

export function detectRegistrySmartContext(
  ctx: InteractiveTileContext,
  nowMs = Date.now()
): SmartContextAction | null {
  const plant = ctx.world.plants[ctx.key];
  if (plant && getPlantGrowthState(plant, nowMs).stage === 'mature') {
    const seedName = getItemDef(plant.seedId)?.name?.replace(/\s*Seed$/i, '') ?? 'Crop';
    return {
      tx: ctx.tx,
      ty: ctx.ty,
      label: seedName,
      verb: 'Harvest',
      tone: 'emerald',
      actionKind: 'harvest',
    };
  }

  const portal = getEntrancePortalAt(ctx.world, ctx.tx, ctx.ty);
  if (portal && ctx.world.name !== 'NEXUS') {
    const activeGw = getActiveGatewayState(ctx.world, nowMs);
    return {
      tx: portal.anchorX,
      ty: portal.topY + 1,
      label: activeGw ? activeGw.destinationName : 'Entrance Portal',
      verb: activeGw ? 'Enter' : 'Leave World',
      tone: 'cyan',
      actionKind: 'portal',
    };
  }

  if (isDoorBlock(ctx.fgId) || isDoorBlock(ctx.bgId)) {
    const link = ctx.world.doorLinks?.[ctx.key];
    if (link) {
      return {
        tx: ctx.tx,
        ty: ctx.ty,
        label: link.label || 'Linked Door',
        verb: 'Warp',
        tone: 'cyan',
        actionKind: 'door',
      };
    }
  }

  for (const entry of INTERACTIVE_TILE_REGISTRY) {
    if (entry.getSmartContext && entry.matches(ctx)) {
      const action = entry.getSmartContext(ctx);
      if (action) return action;
    }
  }

  return null;
}
