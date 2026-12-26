import {
  ATM_MIN_INTERVAL_MS,
  CATALOG,
  GEM_STORE_LISTINGS,
  ITEM_IDS,
  RETIRED_ITEM_IDS,
  getCoreTokenSpawnChance,
  getCropSpec,
  getFertilizerSpec,
  getItemDef,
  isCropBlock,
  isCropItem,
  isCropSeed,
  isFertilizerItem,
  isShifterOrbItem,
  AQUA_BYTE_CONVERSION_RATE,
  FISHING_STATION_DIGIBITS_PRICE,
  HYDRATED_GROWTH_SPEED_MULT,
  HYDRATED_HARVEST_BAIT_DROP_CHANCE,
  MAX_ANGLER_MASTERY_LEVEL,
  MAX_ROD_MK_RANK,
  MAX_ROD_PERSONAL_LEVEL,
  OVERCLOCK_REMAINING_REDUCTION,
  POND_CODEX_MILESTONES,
  POND_STARTER_KIT_GRANTS,
  POND_WATER_DIGIBITS_PRICE,
  ROD_MK_LABELS,
  TACKLE_BOX_POWER_MILLI_UNITS,
  WATERING_CAN_MAX_CHARGES,
  anglerXpForNextLevel,
  computeRodXpGain,
  getPerfectCatchAquabitBonus,
  getPondBaitSpec,
  getPondFishSpec,
  getPondRodSpec,
  getRodMkUpgradeRecipe,
  isPondFishItemId,
  isPondRodItemId,
  isPondWaterItemId,
  isRodUpgradeReady,
  rodXpForNextLevel,
  rollAtmGems,
  rollAtmIntervalMs,
  rollPondFishCatch,
  rollStoreRandomPool,
  rollTackleBoxBaits,
  rollTackleBoxIntervalMs,
  type RodMkRank,
} from '@data/items/index.ts';
import { measurePondInfo, stepFluidFrontier } from '@authority/kernel/FluidSimulation.ts';
import { ACHIEVEMENTS, getSceneryThemeForOrb, type PlayerStatKey } from '@data/items/store.ts';
import {
  DEFAULT_GAME_CONFIG,
  cloneGameConfig,
  sanitizeGameConfig,
  type GameConfig,
} from '@data/config/mechanicsConfig.ts';
import { MAX_UPGRADED_INVENTORY_SLOTS, MAX_WARDROBE_SLOTS, TILE_SIZE } from '@data/constants/index.ts';
import {
  ATM_POWER_MILLI_UNITS,
  FERTILITY_LEVELS,
  HOMEWORLD_LEGACY_V2_SYSTEM_STRIP_WIDTH,
  HOMEWORLD_LEGACY_V3_SYSTEM_STRIP_WIDTH,
  HOMEWORLD_SCHEMA_VERSION,
  MAX_MATTERAGEN_CYCLE_LEVEL,
  MAX_MATTERAGEN_ENERGETIC_LEVEL,
  MAX_MATTERAGEN_YIELD_LEVEL,
  POWER_CAPACITY_LEVELS,
  WORLD_SIZE_TIERS,
  createMatteragenInstanceId,
  expandHomeworldGrid,
  getEffectiveMatteragenCycleMs,
  getEffectiveMatteragenPowerMilliUnits,
  getFertilityLevelSpec,
  getHomeworldLayoutForWorld,
  getHomeworldPowerSummary,
  getMatteragenCycleLevel,
  getMatteragenEnergeticLevel,
  getMatteragenTrackUpgradeCost,
  getMatteragenYieldLevel,
  getPowerCapacitySpec,
  getProviderStatus,
  getWorldSizeTierSpec,
  isHomeworldProtectedSystemTile,
  isHomeworldV2,
  isInHomeworldBuildArea,
  isMatteragenItemId,
  migrateHomeworldToV4,
  normalizeAtmRecord,
  normalizeMatteragenRecord,
  rollMatteragenYieldV2,
  shiftHomeworldEntities,
  type MatteragenUpgradeTrack,
} from '@authority/kernel/HomeworldService.ts';
import {
  GATEWAY_KEY_SPECS,
  formatGatewayDuration,
  getActiveGatewayState,
  getGatewayKeySpec,
  type GatewayKeySpec,
} from '@data/items/gateway.ts';
import type {
  AuthUserProfile,
  ClientMessage,
  ExchangeSnapshot,
  InventorySlot,
  RemotePlayerState,
  ServerMessage,
  UserRole,
  WorldDrop,
  WorldSummary,
} from '@bridge/Protocol.ts';
import type { EquippedWearables } from '@data/items/ids.ts';
import {
  addMasteryXp,
  addXp,
  canPlaceTile,
  canPlaceWorldCoreVaultbox,
  canPlowTile,
  countStandardBackpackSlots,
  countWardrobeSlots,
  getCropMasteryRequiredLevel,
  getEntrancePortalAt,
  getPlantGrowthState,
  getWardrobeSlotForItem,
  hasEditPermission,
  hasPlacementSupport,
  inBoundsWorld,
  isBedrockRowWorld,
  isDoorBlock,
  isIndestructiblePregenTile,
  isStandardBackpackItem,
  isSystemWorld,
  isWardrobeItem,
  tileIndexIn,
  worldXpForNextLevel,
} from '@authority/kernel/WorldRules.ts';
import {
  APP_VERSION,
  createFullAdminPermissions,
  type ServerIdentityInfo,
} from '@data/constants/version.ts';
import {
  VAULTBOX_SLOT_COUNT,
  generateWorld,
  type WorldState,
} from '@authority/generators/StandardWorldGenerator.ts';
import { IndexedDbOfflineStore, type OfflineKvStore } from '@authority/persistence/StorageAdapter.ts';

export const KEY_SOLO_PROFILE = 'solo_profile_v1';
export const KEY_SOLO_WORLD = 'solo_world_v1';
export const KEY_CONFIG = 'game_config_v1';

// Legacy keys for automatic migration from multi-account offline saves
export const LEGACY_KEY_ACCOUNTS = 'accounts_v1';
export const LEGACY_KEY_WORLD_INDEX = 'world_index_v1';
export const LEGACY_KEY_WORLD_PREFIX = 'world_';
export const LEGACY_KEY_SESSIONS = 'sessions_v1';

export const SOLO_PROFILE_TOKEN = 'solo_local_profile';

export interface SoloProfileRecord {
  id: string;
  username: string;
  role: UserRole;
  developerModeEnabled?: boolean;
  gems: number;
  alterbits: number;
  pixobytes: number;
  xp: number;
  level: number;
  cropMasteryXp: number;
  cropMasteryLevel: number;
  farmablockMasteryXp: number;
  farmablockMasteryLevel: number;
  inventory: InventorySlot[];
  equipped: EquippedWearables;
  stats: Record<PlayerStatKey, number>;
  claimedAchievements: string[];
  unclaimedWl: number;
  hasClaimedStarterLootbox: boolean;
  wateringCanCharges?: number;
  anglerMasteryLevel?: number;
  anglerMasteryXp?: number;
  voidMasteryXp?: number;
  voidMasteryLevel?: number;
  rodProgress?: Record<number, { level: number; xp: number; mkRank: RodMkRank }>;
  maxInventorySlots: number;
  ownedWorldName: string;
  createdAt: number;
  updatedAt: number;
}

export interface AlteriaSoloBackupV1 {
  format: 'alteria-solo-backup-v1';
  appVersion: string;
  exportedAt: number;
  profile: SoloProfileRecord;
  world: WorldState;
  gameConfig: GameConfig;
}

export interface LegacyOfflineAccountRecord {
  id: string;
  username?: string;
  role?: UserRole;
  gems?: number;
  alterbits?: number;
  pixobytes?: number;
  xp?: number;
  level?: number;
  cropMasteryXp?: number;
  cropMasteryLevel?: number;
  farmablockMasteryXp?: number;
  farmablockMasteryLevel?: number;
  inventory?: InventorySlot[];
  equipped?: EquippedWearables;
  stats?: Partial<Record<PlayerStatKey, number>>;
  claimedAchievements?: string[];
  unclaimedWl?: number;
  hasClaimedStarterLootbox?: boolean;
  maxInventorySlots?: number;
  ownedWorldName?: string | null;
  createdAt?: number;
}

export interface LegacyOfflineBackupV1 {
  format: 'alteria-offline-backup-v1';
  exportedAt?: number;
  accounts: LegacyOfflineAccountRecord[];
  worlds: WorldState[];
  gameConfig?: GameConfig;
}

export interface BackupPreviewSummary {
  format: 'alteria-solo-backup-v1' | 'alteria-offline-backup-v1';
  explorerName: string;
  worldName: string;
  level: number;
  worldLevel: number;
  exportedAt: number;
}

export function createEmptyStats(): Record<PlayerStatKey, number> {
  return {
    blocksBroken: 0,
    blocksPlaced: 0,
    treesHarvested: 0,
    seedsSpliced: 0,
    storePurchases: 0,
    vendingTrades: 0,
    locksPlaced: 0,
    friendsAdded: 0,
    oresMined: 0,
    fishCaught: 0,
    itemsSmelted: 0,
    exchangeTrades: 0,
  };
}

export function defaultInventory(): InventorySlot[] {
  return [
    { itemId: ITEM_IDS.FIST, qty: 1 },
    { itemId: ITEM_IDS.WRENCH, qty: 1 },
  ];
}

export function randomId(prefix: string): string {
  const rand =
    Math.random().toString(36).slice(2, 10) + Math.random().toString(36).slice(2, 10);
  return `${prefix}_${Date.now().toString(36)}_${rand}`;
}

export function sanitizeExplorerName(raw: string): string {
  return raw
    .trim()
    .replace(/\s+/g, ' ')
    .replace(/[^A-Za-z0-9 _-]/g, '')
    .slice(0, 16)
    .trim();
}

export function sanitizeWorldName(raw: string): string {
  return raw
    .trim()
    .toUpperCase()
    .replace(/[^A-Z0-9_-]/g, '')
    .slice(0, 20);
}

export function isRetainedItemId(itemId: number): boolean {
  if (!Number.isInteger(itemId) || itemId < 0) return false;
  if (RETIRED_ITEM_IDS.has(itemId)) return false;
  return Boolean(CATALOG[itemId]);
}

export function sanitizeInventorySlots(slots: InventorySlot[] | undefined): InventorySlot[] {
  const result: InventorySlot[] = [];
  const hasFist = slots?.some((s) => s.itemId === ITEM_IDS.FIST && s.qty > 0);
  const hasWrench = slots?.some((s) => s.itemId === ITEM_IDS.WRENCH && s.qty > 0);
  if (!hasFist) result.push({ itemId: ITEM_IDS.FIST, qty: 1 });
  if (!hasWrench) result.push({ itemId: ITEM_IDS.WRENCH, qty: 1 });
  if (!Array.isArray(slots)) return result;

  for (const slot of slots) {
    if (!slot || typeof slot.itemId !== 'number' || typeof slot.qty !== 'number') continue;
    if (slot.qty <= 0 || !isRetainedItemId(slot.itemId)) continue;
    if (slot.itemId === ITEM_IDS.FIST || slot.itemId === ITEM_IDS.WRENCH) {
      if (!result.some((s) => s.itemId === slot.itemId)) {
        result.push({ itemId: slot.itemId, qty: 1 });
      }
      continue;
    }
    const existing = result.find((s) => s.itemId === slot.itemId);
    if (existing) {
      existing.qty += Math.floor(slot.qty);
    } else {
      result.push({ itemId: slot.itemId, qty: Math.floor(slot.qty) });
    }
  }
  return result;
}

export function sanitizeEquipped(equipped: EquippedWearables | undefined): EquippedWearables {
  const out: EquippedWearables = {};
  if (!equipped || typeof equipped !== 'object') return out;
  for (const [, itemId] of Object.entries(equipped)) {
    if (typeof itemId === 'number' && isRetainedItemId(itemId)) {
      const rawSlot = getWardrobeSlotForItem(itemId);
      if (rawSlot) {
        const canonicalSlot = rawSlot === 'hair' ? 'head' : rawSlot;
        (out as Record<string, number>)[canonicalSlot] = itemId;
      }
    }
  }
  return out;
}

export function hydrateAndSanitizeWorld(world: WorldState, profile: SoloProfileRecord): WorldState {
  world.name = sanitizeWorldName(world.name) || profile.ownedWorldName || 'SANCTUARY';
  world.plants = world.plants ?? {};
  world.areaLocks = {};
  world.shareLocks = {};
  world.vendingMachines = {};
  world.furnaces = {};
  world.oreCrushers = {};
  world.bfgCollectors = {};
  world.seedPots = world.seedPots ?? {};
  world.matteragenEngines = world.matteragenEngines ?? {};
  world.atmMachines = world.atmMachines ?? {};
  world.vaultboxes = world.vaultboxes ?? {};
  world.displayBlocks = world.displayBlocks ?? {};
  world.mannequinBlocks = world.mannequinBlocks ?? {};
  world.guestbooks = {};
  world.fishArchives = {};
  world.signs = world.signs ?? {};
  world.doorLinks = world.doorLinks ?? {};

  // Replace any retired or removed foreground/background tiles safely
  for (let i = 0; i < world.fg.length; i++) {
    const id = world.fg[i];
    if (id !== ITEM_IDS.AIR && !isRetainedItemId(id)) {
      world.fg[i] = ITEM_IDS.AIR;
    }
  }
  for (let i = 0; i < world.bg.length; i++) {
    const id = world.bg[i];
    if (id !== ITEM_IDS.AIR && id !== ITEM_IDS.BG_SKY && !isRetainedItemId(id)) {
      world.bg[i] = ITEM_IDS.BG_SKY;
    }
  }
  for (const [key, plant] of Object.entries(world.plants)) {
    if (!plant || !isRetainedItemId(plant.seedId)) {
      delete world.plants[key];
    }
  }
  for (const [key, eng] of Object.entries(world.matteragenEngines)) {
    if (!eng || !isRetainedItemId(eng.typeId)) {
      delete world.matteragenEngines[key];
      continue;
    }
    if (Array.isArray(eng.storedDrops)) {
      eng.storedDrops = eng.storedDrops.filter((d) => isRetainedItemId(d.itemId));
    }
  }
  for (const vault of Object.values(world.vaultboxes)) {
    if (Array.isArray(vault.slots)) {
      vault.slots = vault.slots.map((s) => (s && isRetainedItemId(s.itemId) ? s : null));
    }
  }
  for (const [key, disp] of Object.entries(world.displayBlocks)) {
    if (disp?.item && !isRetainedItemId(disp.item.itemId)) {
      disp.item = null;
    }
  }

  world.isPersonalRealm = true;
  if ((world.homeworldSchemaVersion ?? 1) >= 2 && (world.homeworldSchemaVersion ?? 1) < HOMEWORLD_SCHEMA_VERSION) {
    migrateHomeworldToV4(world);
  } else if (
    typeof world.homeworldSchemaVersion !== 'number' &&
    typeof world.buildWidth === 'number' &&
    (world.width === world.buildWidth + HOMEWORLD_LEGACY_V2_SYSTEM_STRIP_WIDTH ||
      world.width === world.buildWidth + HOMEWORLD_LEGACY_V3_SYSTEM_STRIP_WIDTH)
  ) {
    world.homeworldSchemaVersion =
      world.width === world.buildWidth + HOMEWORLD_LEGACY_V2_SYSTEM_STRIP_WIDTH ? 2 : 3;
    migrateHomeworldToV4(world);
  } else if (typeof world.homeworldSchemaVersion === 'number' && world.homeworldSchemaVersion >= 2) {
    world.homeworldSchemaVersion = HOMEWORLD_SCHEMA_VERSION;
  }
  if (typeof world.revision !== 'number') world.revision = 1;
  if (typeof world.worldLevel !== 'number') world.worldLevel = 1;
  if (typeof world.worldXp !== 'number') world.worldXp = 0;
  if (typeof world.coreTokens !== 'number') world.coreTokens = 0;
  delete world.reservoir;

  const layout = getHomeworldLayoutForWorld(world);
  let coreX = layout.coreX;
  let coreY = layout.coreY;
  const scannedCoreIdx = world.fg.indexOf(ITEM_IDS.WORLD_CORE);
  if (scannedCoreIdx >= 0) {
    coreX = scannedCoreIdx % world.width;
    coreY = Math.floor(scannedCoreIdx / world.width);
  } else if (inBoundsWorld(world, layout.coreX, layout.coreY)) {
    world.fg[tileIndexIn(world, layout.coreX, layout.coreY)] = ITEM_IDS.WORLD_CORE;
  }
  if (inBoundsWorld(world, layout.noticeBoardX, layout.noticeBoardY)) {
    world.fg[tileIndexIn(world, layout.noticeBoardX, layout.noticeBoardY)] = ITEM_IDS.NOTICE_BOARD;
  }
  if (inBoundsWorld(world, layout.gatewayPanelX, layout.gatewayPanelY)) {
    world.fg[tileIndexIn(world, layout.gatewayPanelX, layout.gatewayPanelY)] = ITEM_IDS.GATEWAY_PANEL;
  }
  if (world.activeGateway && !getActiveGatewayState(world, Date.now())) {
    world.activeGateway = null;
  }

  if (!world.worldLock) {
    world.worldLock = {
      x: coreX,
      y: coreY,
      lockItemId: ITEM_IDS.WORLD_CORE,
      ownerId: profile.id,
      ownerName: profile.username,
      editors: [],
      editorNames: {},
      guests: [],
      guestNames: {},
      publicAccess: false,
    };
  } else {
    world.worldLock.x = coreX;
    world.worldLock.y = coreY;
    world.worldLock.lockItemId = ITEM_IDS.WORLD_CORE;
    world.worldLock.ownerId = profile.id;
    world.worldLock.ownerName = profile.username;
    world.worldLock.editors = [];
    world.worldLock.editorNames = {};
    world.worldLock.guests = [];
    world.worldLock.guestNames = {};
    world.worldLock.publicAccess = false;
  }

  world.tackleBoxes = world.tackleBoxes ?? {};
  for (const tb of Object.values(world.tackleBoxes)) {
    if (getProviderStatus(tb) === 'idle') {
      const now = Date.now();
      tb.status = 'active';
      tb.active = true;
      tb.isReady = false;
      tb.reservedPowerMilliUnits = 0;
      tb.cycleStartedAtMs = now;
      tb.intervalMs = tb.intervalMs || rollTackleBoxIntervalMs();
    } else if (getProviderStatus(tb) === 'active') {
      tb.reservedPowerMilliUnits = 0;
    }
  }
  world.bioInfusers = world.bioInfusers ?? {};
  world.aquariumTanks = world.aquariumTanks ?? {};
  world.hydratedSoil = world.hydratedSoil ?? {};
  world.pondCodex = world.pondCodex ?? {};
  world.pondMilestonesClaimed = Array.isArray(world.pondMilestonesClaimed)
    ? world.pondMilestonesClaimed
    : [];

  // Keep fluidType/fluidLevel synced for any placed POND_WATER tiles on load
  const pondFrontier = new Set<string>();
  for (let i = 0; i < world.fg.length; i++) {
    if (world.fg[i] === ITEM_IDS.POND_WATER) {
      const tx = i % world.width;
      const ty = Math.floor(i / world.width);
      pondFrontier.add(`${tx},${ty}`);
    }
  }
  if (pondFrontier.size > 0) {
    stepFluidFrontier(world, pondFrontier, pondFrontier.size + 10);
  }
  return world;
}

export function buildFreshHomeworld(profile: SoloProfileRecord, worldName: string): WorldState {
  const cleanName = sanitizeWorldName(worldName) || 'SANCTUARY';
  const world = generateWorld(cleanName, false, {
    isPersonalWorld: true,
    includeStarterLootbox: !profile.hasClaimedStarterLootbox,
  });
  return hydrateAndSanitizeWorld(world, profile);
}

export function buildEmptyExchange(): ExchangeSnapshot {
  return {
    listings: [],
    priceStats: {},
    totalWlBurned: 0,
    totalGemsCleared: 0,
  };
}

export function normalizeSoloProfileFromLegacy(
  acc: LegacyOfflineAccountRecord,
  fallbackWorldName: string
): SoloProfileRecord {
  const now = Date.now();
  const safeName = sanitizeExplorerName(acc.username ?? '') || 'Explorer';
  const baseStats = createEmptyStats();
  if (acc.stats && typeof acc.stats === 'object') {
    for (const [k, v] of Object.entries(acc.stats)) {
      if (k in baseStats && typeof v === 'number' && Number.isFinite(v)) {
        baseStats[k as PlayerStatKey] = Math.max(0, Math.floor(v));
      }
    }
  }
  const claimed = Array.isArray(acc.claimedAchievements)
    ? acc.claimedAchievements.filter((id) => ACHIEVEMENTS.some((a) => a.id === id))
    : [];
  return {
    id: typeof acc.id === 'string' && acc.id ? acc.id : randomId('solo'),
    username: safeName,
    role: 'player',
    gems: Math.max(0, Math.floor(acc.gems ?? 0)),
    alterbits: Math.max(0, Math.floor(acc.alterbits ?? 0)),
    pixobytes: Math.max(0, Math.floor(acc.pixobytes ?? 0)),
    xp: Math.max(0, Math.floor(acc.xp ?? 0)),
    level: Math.max(1, Math.floor(acc.level ?? 1)),
    cropMasteryXp: Math.max(0, Math.floor(acc.cropMasteryXp ?? 0)),
    cropMasteryLevel: Math.max(1, Math.floor(acc.cropMasteryLevel ?? 1)),
    farmablockMasteryXp: Math.max(0, Math.floor(acc.farmablockMasteryXp ?? 0)),
    farmablockMasteryLevel: Math.max(1, Math.floor(acc.farmablockMasteryLevel ?? 1)),
    inventory: sanitizeInventorySlots(acc.inventory),
    equipped: sanitizeEquipped(acc.equipped),
    stats: baseStats,
    claimedAchievements: claimed,
    unclaimedWl: Math.max(0, Math.floor(acc.unclaimedWl ?? 0)),
    hasClaimedStarterLootbox: Boolean(acc.hasClaimedStarterLootbox),
    maxInventorySlots: Math.max(24, Math.min(60, Math.floor(acc.maxInventorySlots ?? 24))),
    ownedWorldName: sanitizeWorldName(fallbackWorldName) || 'SANCTUARY',
    createdAt: typeof acc.createdAt === 'number' ? acc.createdAt : now,
    updatedAt: now,
  };
}

export function pickPrimaryLegacyAccount(
  accounts: LegacyOfflineAccountRecord[]
): LegacyOfflineAccountRecord | null {
  if (!Array.isArray(accounts) || accounts.length === 0) return null;
  return accounts.find((a) => a?.role === 'admin') ?? accounts.find((a) => Boolean(a?.id)) ?? null;
}

export function pickLegacyWorld(
  worlds: WorldState[],
  preferredName: string | null | undefined
): WorldState | null {
  const valid = worlds.filter(
    (w) => w && typeof w.name === 'string' && !isSystemWorld(w.name.toUpperCase())
  );
  if (preferredName) {
    const clean = sanitizeWorldName(preferredName);
    const match = valid.find((w) => sanitizeWorldName(w.name) === clean);
    if (match) return match;
  }
  return valid[0] ?? null;
}

export interface VirtualServerHost {
  world: WorldState | null;
  profile: SoloProfileRecord | null;
  inWorld: boolean;
  activePlayerPose: RemotePlayerState | null;
  worldDamage: Map<string, number>;
  worldDrops: Map<string, WorldDrop>;
  gameConfig: GameConfig;
  gatewayKeySpecs: Readonly<Record<number, GatewayKeySpec>>;
  persistProfile(): Promise<void>;
  persistWorld(): Promise<void>;
  emit(msg: ServerMessage): void;
  emitProfile(notice?: string): void;
  emitHomeworldState(world: WorldState, notice?: string): void;
  emitTileUpdate(world: WorldState, tx: number, ty: number): void;
  listWorldSummaries(): WorldSummary[];
  spawnHarvestDrops(
    world: WorldState,
    profileId: string,
    tx: number,
    ty: number,
    entries: ReadonlyArray<{ itemId: number; qty: number; isGem?: boolean }>
  ): WorldDrop[];
  isDuplicateTxId(txId?: string): boolean;
  recordTxId(txId?: string): void;
  canFitInventoryGrants(
    profile: SoloProfileRecord,
    grants: ReadonlyArray<{ itemId: number; qty: number }>
  ): { ok: boolean; reason?: string };
  addInventory(profile: SoloProfileRecord, itemId: number, qty: number): boolean;
  consumeInventory(profile: SoloProfileRecord, itemId: number, qty: number): boolean;
  awardXp(profile: SoloProfileRecord, world: WorldState, amount: number): void;
  sendAck(msg: ClientMessage, ok: boolean, errorMessage?: string): void;
  resetWorld(): Promise<{ ok: true; world: WorldState } | { ok: false; error: string }>;
}
