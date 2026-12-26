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
import {
  type SoloProfileRecord,
  type VirtualServerHost,
} from "@authority/handlers/typesAndHydration.ts";

export async function handleHomeworldUpgrade(
  host: VirtualServerHost,
    profile: SoloProfileRecord,
    world: WorldState,
    track: 'world_size' | 'fertility' | 'power_capacity',
    msg: ClientMessage
  ): Promise<void> {
    const curTokens = world.coreTokens ?? 0;

    if (track === 'world_size') {
      const tier = world.sizeTier ?? 1;
      if (tier >= WORLD_SIZE_TIERS.length) {
        host.emit({ type: 'world_error', message: 'World Size is already at max Tier 25 (80×60).' });
        return;
      }
      const spec = getWorldSizeTierSpec(tier);
      const next = getWorldSizeTierSpec(tier + 1);
      if (profile.alterbits < spec.upgradeDigibits || curTokens < spec.upgradeCoreTokens) {
        host.emit({
          type: 'world_error',
          message: `Need ${spec.upgradeDigibits.toLocaleString()} Digibits and ${spec.upgradeCoreTokens} Core Tokens.`,
        });
        return;
      }
      profile.alterbits -= spec.upgradeDigibits;
      world.coreTokens = curTokens - spec.upgradeCoreTokens;
      const expanded = expandHomeworldGrid(world, next.tier);
      world.width = expanded.width;
      world.height = expanded.height;
      world.buildWidth = expanded.buildWidth;
      world.buildHeight = expanded.buildHeight;
      world.sizeTier = expanded.sizeTier;
      world.fg = expanded.fg;
      world.bg = expanded.bg;
      world.fluidType = expanded.fluidType;
      world.fluidLevel = expanded.fluidLevel;
      if (expanded.deltaX !== 0) {
        shiftHomeworldEntities(world, expanded.deltaX);
        if (host.activePlayerPose) {
          host.activePlayerPose.x += expanded.deltaX * TILE_SIZE;
        }
        for (const drop of host.worldDrops.values()) {
          drop.x += expanded.deltaX * TILE_SIZE;
        }
        const shiftedDamage = new Map<string, number>();
        for (const [k, v] of host.worldDamage.entries()) {
          const [kx, ky] = k.split(',').map(Number);
          if (Number.isFinite(kx) && Number.isFinite(ky)) {
            shiftedDamage.set(`${kx + expanded.deltaX},${ky}`, v);
          }
        }
        host.worldDamage = shiftedDamage;
      }
      world.revision += 1;
      await host.persistWorld();
      await host.persistProfile();
      host.emit({
        type: 'world_resized',
        world: structuredClone(world),
        resizeDeltaX: expanded.deltaX,
        notice: `Expanded Homeworld to Tier ${next.tier} (${next.buildWidth}×${next.buildHeight} building area)!`,
      });
      host.emitProfile();
      host.sendAck(msg, true);
      return;
    }

    if (track === 'fertility') {
      const lv = world.fertilityLevel ?? 1;
      if (lv >= FERTILITY_LEVELS.length) {
        host.emit({ type: 'world_error', message: 'Ground Fertility is already at max Lv.25.' });
        return;
      }
      const spec = getFertilityLevelSpec(lv);
      const next = getFertilityLevelSpec(lv + 1);
      if (profile.alterbits < spec.upgradeDigibits || curTokens < spec.upgradeCoreTokens) {
        host.emit({
          type: 'world_error',
          message: `Need ${spec.upgradeDigibits.toLocaleString()} Digibits and ${spec.upgradeCoreTokens} Core Tokens.`,
        });
        return;
      }
      profile.alterbits -= spec.upgradeDigibits;
      world.coreTokens = curTokens - spec.upgradeCoreTokens;
      world.fertilityLevel = next.level;
      world.revision += 1;
      await host.persistWorld();
      await host.persistProfile();
      host.emitHomeworldState(
        world,
        `Ground Fertility upgraded to Lv.${next.level} (${next.maxPlowedPlots} plots)!`
      );
      host.emitProfile();
      host.sendAck(msg, true);
      return;
    }

    const lv = world.powerCapacityLevel ?? 1;
    if (lv >= POWER_CAPACITY_LEVELS.length) {
      host.emit({
        type: 'world_error',
        message: 'Production Power Capacity is already at max Lv.25.',
      });
      return;
    }
    const spec = getPowerCapacitySpec(lv);
    const next = getPowerCapacitySpec(lv + 1);
    if (profile.alterbits < spec.upgradeDigibits || curTokens < spec.upgradeCoreTokens) {
      host.emit({
        type: 'world_error',
        message: `Need ${spec.upgradeDigibits.toLocaleString()} Digibits and ${spec.upgradeCoreTokens} Core Tokens.`,
      });
      return;
    }
    profile.alterbits -= spec.upgradeDigibits;
    world.coreTokens = curTokens - spec.upgradeCoreTokens;
    world.powerCapacityLevel = next.level;
    world.revision += 1;
    await host.persistWorld();
    await host.persistProfile();
    host.emitHomeworldState(
      world,
      `Production Power Capacity upgraded to Lv.${next.level} (${next.maxPowerUnits} U)!`
    );
    host.emitProfile();
    host.sendAck(msg, true);
  }

export async function handleToggleGeneratorActive(
  host: VirtualServerHost,
    _profile: SoloProfileRecord,
    world: WorldState,
    kind: 'atm' | 'matteragen',
    tx: number,
    ty: number,
    active: boolean,
    msg: ClientMessage
  ): Promise<void> {
    const key = `${tx},${ty}`;
    const now = Date.now();
    const powerSummary = getHomeworldPowerSummary(world);

    if (kind === 'atm') {
      const raw = world.atmMachines?.[key];
      if (!raw) {
        host.emit({ type: 'world_error', message: 'ATM Machine not found.' });
        return;
      }
      const atm = normalizeAtmRecord(raw);
      const status = getProviderStatus(atm);
      if (active) {
        if (status === 'ready') {
          host.emit({
            type: 'world_error',
            message: 'Collect ready Gems before starting a new ATM cycle.',
          });
          return;
        }
        if (status === 'active') return;
        if (powerSummary.availableMilliUnits < ATM_POWER_MILLI_UNITS) {
          host.emit({
            type: 'world_error',
            message: 'Insufficient Homeworld Production Power (ATM requires 1.25 U).',
          });
          return;
        }
        world.atmMachines![key] = {
          ...atm,
          status: 'active',
          active: true,
          isReady: false,
          cycleStartedAtMs: now,
          lastHarvestMs: now,
          reservedPowerMilliUnits: ATM_POWER_MILLI_UNITS,
        };
      } else {
        world.atmMachines![key] = {
          ...atm,
          status: 'idle',
          active: false,
          isReady: false,
          cycleStartedAtMs: undefined,
          reservedPowerMilliUnits: 0,
        };
      }
      world.revision += 1;
      await host.persistWorld();
      host.emitTileUpdate(world, tx, ty);
      host.emitHomeworldState(
        world,
        active ? 'ATM Machine activated (1.25 U reserved).' : 'ATM Machine deactivated.'
      );
      host.sendAck(msg, true);
      return;
    }

    const raw = world.matteragenEngines?.[key];
    if (!raw) {
      host.emit({ type: 'world_error', message: 'Matteragen Engine not found.' });
      return;
    }
    const eng = normalizeMatteragenRecord(raw);
    const status = getProviderStatus(eng);
    const drawMu = getEffectiveMatteragenPowerMilliUnits(eng.typeId, getMatteragenEnergeticLevel(eng));

    if (active) {
      if (status === 'ready') {
        host.emit({
          type: 'world_error',
          message: 'Claim ready drops before starting a new Matteragen cycle.',
        });
        return;
      }
      if (status === 'active') return;
      if (powerSummary.availableMilliUnits < drawMu) {
        host.emit({
          type: 'world_error',
          message: 'Insufficient Homeworld Production Power for this Matteragen.',
        });
        return;
      }
      world.matteragenEngines![key] = {
        ...eng,
        status: 'active',
        active: true,
        isReady: false,
        cycleStartedAtMs: now,
        lastHarvestMs: now,
        reservedPowerMilliUnits: drawMu,
      };
    } else {
      world.matteragenEngines![key] = {
        ...eng,
        status: 'idle',
        active: false,
        isReady: false,
        cycleStartedAtMs: undefined,
        reservedPowerMilliUnits: 0,
      };
    }
    world.revision += 1;
    await host.persistWorld();
    host.emitTileUpdate(world, tx, ty);
    host.emitHomeworldState(
      world,
      active ? 'Matteragen activated.' : 'Matteragen deactivated and power released.'
    );
    host.sendAck(msg, true);
  }

export async function handleUpgradeMatteragenTrack(
  host: VirtualServerHost,
    profile: SoloProfileRecord,
    world: WorldState,
    tx: number,
    ty: number,
    track: MatteragenUpgradeTrack,
    msg: ClientMessage
  ): Promise<void> {
    const key = `${tx},${ty}`;
    const raw = world.matteragenEngines?.[key];
    if (!raw) {
      host.emit({ type: 'world_error', message: 'Matteragen Engine not found.' });
      return;
    }
    const eng = normalizeMatteragenRecord(raw);
    const curLv =
      track === 'cycle'
        ? getMatteragenCycleLevel(eng)
        : track === 'energetic'
          ? getMatteragenEnergeticLevel(eng)
          : getMatteragenYieldLevel(eng);
    const maxLv =
      track === 'cycle'
        ? MAX_MATTERAGEN_CYCLE_LEVEL
        : track === 'energetic'
          ? MAX_MATTERAGEN_ENERGETIC_LEVEL
          : MAX_MATTERAGEN_YIELD_LEVEL;
    if (curLv >= maxLv) {
      host.emit({ type: 'world_error', message: 'Upgrade track is already at maximum level.' });
      return;
    }
    const cost = getMatteragenTrackUpgradeCost(track, curLv);
    if (!cost) return;
    const curTokens = world.coreTokens ?? 0;
    if (profile.alterbits < cost.digibits || curTokens < cost.coreTokens) {
      host.emit({
        type: 'world_error',
        message: `Need ${cost.digibits.toLocaleString()} Digibits and ${cost.coreTokens} Core Tokens.`,
      });
      return;
    }
    profile.alterbits -= cost.digibits;
    world.coreTokens = curTokens - cost.coreTokens;
    const nextLv = curLv + 1;
    if (track === 'cycle') {
      eng.cycleEfficiencyLevel = nextLv;
      eng.level = nextLv;
      eng.cycleDurationMs = getEffectiveMatteragenCycleMs(eng.typeId, nextLv);
    } else if (track === 'energetic') {
      eng.energeticEfficiencyLevel = nextLv;
    } else {
      eng.resourcefulYieldLevel = nextLv;
    }
    world.matteragenEngines![key] = eng;
    world.revision += 1;
    await host.persistWorld();
    await host.persistProfile();
    host.emitTileUpdate(world, tx, ty);
    host.emitHomeworldState(world, `Upgraded Matteragen ${track} track to Lv.${nextLv}!`);
    host.emitProfile();
    host.sendAck(msg, true);
  }

export async function handleRelocateMatteragen(
  host: VirtualServerHost,
    world: WorldState,
    tx: number,
    ty: number,
    targetTx: number,
    targetTy: number,
    msg: ClientMessage
  ): Promise<void> {
    const srcKey = `${tx},${ty}`;
    const dstKey = `${targetTx},${targetTy}`;
    const raw = world.matteragenEngines?.[srcKey];
    if (!raw) {
      host.emit({ type: 'world_error', message: 'Source Matteragen not found.' });
      return;
    }
    if (!inBoundsWorld(world, targetTx, targetTy) || isBedrockRowWorld(world, targetTy)) {
      host.emit({ type: 'world_error', message: 'Destination tile is out of bounds.' });
      return;
    }
    if (!isInHomeworldBuildArea(world, targetTx, targetTy)) {
      host.emit({
        type: 'world_error',
        message: 'Destination must be inside the Homeworld building area.',
      });
      return;
    }
    if (
      isIndestructiblePregenTile(world, targetTx, targetTy) ||
      isHomeworldProtectedSystemTile(world, targetTx, targetTy)
    ) {
      host.emit({
        type: 'world_error',
        message: 'Destination tile is reserved for a world structure.',
      });
      return;
    }
    const dstIdx = tileIndexIn(world, targetTx, targetTy);
    if (
      world.fg[dstIdx] !== ITEM_IDS.AIR ||
      world.plants[dstKey] ||
      !hasPlacementSupport(world, targetTx, targetTy)
    ) {
      host.emit({
        type: 'world_error',
        message: 'Destination tile must be empty with block/background support.',
      });
      return;
    }

    const eng = normalizeMatteragenRecord(raw);
    world.fg[tileIndexIn(world, tx, ty)] = ITEM_IDS.AIR;
    world.fg[dstIdx] = eng.typeId;
    delete world.matteragenEngines![srcKey];
    world.matteragenEngines![dstKey] = { ...eng, x: targetTx, y: targetTy };
    world.revision += 1;
    await host.persistWorld();
    host.emitTileUpdate(world, tx, ty);
    host.emitTileUpdate(world, targetTx, targetTy);
    host.emitHomeworldState(
      world,
      `Relocated Matteragen to (${targetTx}, ${targetTy}) with all upgrades preserved!`
    );
    host.sendAck(msg, true);
  }

export async function handleClaimMatteragen(
  host: VirtualServerHost,
    profile: SoloProfileRecord,
    world: WorldState,
    tx: number,
    ty: number,
    msg: ClientMessage
  ): Promise<void> {
    const key = `${tx},${ty}`;
    const raw = world.matteragenEngines?.[key];
    if (!raw || getProviderStatus(raw) !== 'ready') {
      host.emit({ type: 'world_error', message: 'Matteragen is not ready to claim.' });
      return;
    }
    const drops = raw.storedDrops ?? [];
    host.spawnHarvestDrops(
      world,
      profile.id,
      tx,
      ty,
      drops.map((d) => ({ itemId: d.itemId, qty: d.count }))
    );
    raw.storedDrops = [];
    raw.status = 'idle';
    raw.isReady = false;
    raw.active = false;
    raw.reservedPowerMilliUnits = 0;
    raw.cycleStartedAtMs = undefined;
    raw.lastHarvestMs = Date.now();
    world.revision += 1;
    await host.persistWorld();
    host.emitTileUpdate(world, tx, ty);
    host.emitHomeworldState(world, 'Dropped Matteragen synthesis yield! Engine returned to IDLE.');
    host.sendAck(msg, true);
  }
