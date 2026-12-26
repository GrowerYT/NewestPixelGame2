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
  isRetainedItemId,
  type SoloProfileRecord,
  type VirtualServerHost,
} from "@authority/handlers/typesAndHydration.ts";

export async function handleAdminAction(
  host: VirtualServerHost,
    profile: SoloProfileRecord,
    world: WorldState,
    msg: Extract<ClientMessage, { type: 'admin_action' }>
  ): Promise<void> {
    if (msg.action === 'grant_gems') {
      const amount = Math.max(0, Math.min(10_000_000, Math.floor(msg.gems ?? 1000)));
      profile.gems = Math.min(99_999_999, profile.gems + amount);
      await host.persistProfile();
      host.emitProfile(`Admin: Granted +${amount.toLocaleString()} Gems.`);
      host.sendAck(msg, true);
      return;
    }

    if (msg.action === 'modify_player_values') {
      const isSet = msg.valueMode === 'set';
      const changes: string[] = [];

      if (typeof msg.gems === 'number' && Number.isFinite(msg.gems)) {
        const val = Math.floor(msg.gems);
        profile.gems = Math.max(0, Math.min(99_999_999, isSet ? val : profile.gems + val));
        changes.push(`${isSet ? 'Gems=' : `${val >= 0 ? '+' : ''}`}${val.toLocaleString()} Gems`);
      }
      if (typeof msg.alterbits === 'number' && Number.isFinite(msg.alterbits)) {
        const val = Math.floor(msg.alterbits);
        profile.alterbits = Math.max(0, Math.min(99_999_999, isSet ? val : profile.alterbits + val));
        changes.push(`${isSet ? 'Digibits=' : `${val >= 0 ? '+' : ''}`}${val.toLocaleString()} Digibits`);
      }
      if (typeof msg.pixobytes === 'number' && Number.isFinite(msg.pixobytes)) {
        const val = Math.floor(msg.pixobytes);
        profile.pixobytes = Math.max(0, Math.min(99_999_999, isSet ? val : profile.pixobytes + val));
        changes.push(`${isSet ? 'Pixobytes=' : `${val >= 0 ? '+' : ''}`}${val.toLocaleString()} Pixobytes`);
      }
      if (typeof msg.xp === 'number' && Number.isFinite(msg.xp) && msg.xp > 0) {
        const gained = addXp(profile.level, profile.xp, Math.floor(msg.xp));
        profile.level = gained.level;
        profile.xp = gained.xp;
        changes.push(`+${Math.floor(msg.xp).toLocaleString()} XP`);
      }
      if (typeof msg.level === 'number' && Number.isFinite(msg.level)) {
        profile.level = Math.max(1, Math.min(999, isSet ? Math.floor(msg.level) : profile.level + Math.floor(msg.level)));
        changes.push(`Lv.${profile.level}`);
      }
      if (typeof msg.cropMasteryLevel === 'number' && Number.isFinite(msg.cropMasteryLevel)) {
        profile.cropMasteryLevel = Math.max(
          1,
          Math.min(100, isSet ? Math.floor(msg.cropMasteryLevel) : profile.cropMasteryLevel + Math.floor(msg.cropMasteryLevel))
        );
        changes.push(`Crop Mastery Lv.${profile.cropMasteryLevel}`);
      }
      if (typeof msg.farmablockMasteryLevel === 'number' && Number.isFinite(msg.farmablockMasteryLevel)) {
        profile.farmablockMasteryLevel = Math.max(
          1,
          Math.min(100, isSet ? Math.floor(msg.farmablockMasteryLevel) : profile.farmablockMasteryLevel + Math.floor(msg.farmablockMasteryLevel))
        );
        changes.push(`Farmablock Mastery Lv.${profile.farmablockMasteryLevel}`);
      }

      let worldChanged = false;
      if (typeof msg.coreTokens === 'number' && Number.isFinite(msg.coreTokens)) {
        const val = Math.floor(msg.coreTokens);
        world.coreTokens = Math.max(0, Math.min(999_999, isSet ? val : (world.coreTokens ?? 0) + val));
        worldChanged = true;
        changes.push(`${isSet ? 'Core Tokens=' : `${val >= 0 ? '+' : ''}`}${val.toLocaleString()} Core Tokens`);
      }
      if (typeof msg.worldXp === 'number' && Number.isFinite(msg.worldXp) && msg.worldXp > 0) {
        let curLvl = world.worldLevel ?? 1;
        let curXp = (world.worldXp ?? 0) + Math.floor(msg.worldXp);
        while (curXp >= worldXpForNextLevel(curLvl) && curLvl < 100) {
          curXp -= worldXpForNextLevel(curLvl);
          curLvl += 1;
        }
        world.worldLevel = curLvl;
        world.worldXp = curXp;
        worldChanged = true;
        changes.push(`World Lv.${curLvl}`);
      }

      await host.persistProfile();
      if (worldChanged) {
        world.revision += 1;
        await host.persistWorld();
        host.emitHomeworldState(world);
        host.emit({ type: 'worlds_list', worlds: host.listWorldSummaries() });
      }
      host.emitProfile(changes.length > 0 ? `Admin: ${changes.join(' · ')}` : 'Admin values updated.');
      host.sendAck(msg, true);
      return;
    }

    if (msg.action === 'grant_item' && typeof msg.itemId === 'number') {
      if (!isRetainedItemId(msg.itemId)) {
        host.emit({ type: 'world_error', message: 'Item is not available.' });
        host.sendAck(msg, false, 'Unavailable item.');
        return;
      }
      const def = getItemDef(msg.itemId);
      if (!def) {
        host.sendAck(msg, false, 'Unknown item.');
        return;
      }
      const qty = Math.max(1, Math.min(500, Math.floor(msg.qty ?? 1)));
      host.addInventory(profile, msg.itemId, qty);
      let equippedSuffix = '';
      if (msg.equipAfterGrant) {
        const rawSlot = getWardrobeSlotForItem(msg.itemId);
        if (rawSlot) {
          const slot = rawSlot === 'hair' ? 'head' : rawSlot;
          (profile.equipped as Record<string, number | undefined>)[slot] = msg.itemId;
          if (slot === 'head') delete (profile.equipped as Record<string, number | undefined>).hair;
          if (host.activePlayerPose) {
            host.activePlayerPose.equipped = { ...profile.equipped };
          }
          equippedSuffix = ' & equipped';
        }
      }
      await host.persistProfile();
      host.emitProfile(`Admin: Spawned ${qty}× ${def.name}${equippedSuffix}.`);
      host.sendAck(msg, true);
      return;
    }

    if (msg.action === 'grant_items_batch' && Array.isArray(msg.items)) {
      let grantedCount = 0;
      for (const entry of msg.items) {
        if (!entry || typeof entry.itemId !== 'number' || !isRetainedItemId(entry.itemId)) continue;
        const q = Math.max(1, Math.min(500, Math.floor(entry.qty ?? 1)));
        host.addInventory(profile, entry.itemId, q);
        grantedCount += 1;
      }
      await host.persistProfile();
      host.emitProfile(`Admin: Granted ${grantedCount} item stacks.`);
      host.sendAck(msg, true);
      return;
    }

    if (msg.action === 'grow_all_trees') {
      const now = Date.now();
      let grown = 0;
      const updatedCoords: Array<{ tx: number; ty: number }> = [];
      for (const plant of Object.values(world.plants)) {
        if (plant.maturityAt > now) {
          plant.maturityAt = now - 1000;
          grown += 1;
          updatedCoords.push({ tx: plant.x, ty: plant.y });
        }
      }
      if (grown > 0) {
        world.revision += 1;
        await host.persistWorld();
        for (const c of updatedCoords) {
          host.emitTileUpdate(world, c.tx, c.ty);
        }
      }
      host.emitProfile(
        grown > 0 ? `Admin: Instantly matured ${grown} planted crop(s)!` : 'Admin: No growing crops to mature.'
      );
      host.sendAck(msg, true);
      return;
    }

    if (msg.action === 'charge_all_providers') {
      const now = Date.now();
      let charged = 0;
      const updatedCoords: Array<{ tx: number; ty: number }> = [];

      if (world.matteragenEngines) {
        for (const [key, raw] of Object.entries(world.matteragenEngines)) {
          const eng = normalizeMatteragenRecord(raw);
          if (getProviderStatus(eng) !== 'ready') {
            const yieldLv = getMatteragenYieldLevel(eng);
            const drops = rollMatteragenYieldV2(eng.typeId, yieldLv);
            eng.storedDrops = drops;
            eng.status = 'ready';
            eng.isReady = true;
            eng.active = false;
            eng.reservedPowerMilliUnits = 0;
            eng.lastHarvestMs = now;
            world.matteragenEngines[key] = eng;
            charged += 1;
            updatedCoords.push({ tx: eng.x, ty: eng.y });
          }
        }
      }
      if (world.atmMachines) {
        for (const [key, raw] of Object.entries(world.atmMachines)) {
          const atm = normalizeAtmRecord(raw);
          if (getProviderStatus(atm) !== 'ready') {
            atm.storedGems = Math.max(atm.storedGems || 0, rollAtmGems());
            atm.status = 'ready';
            atm.isReady = true;
            atm.active = false;
            atm.reservedPowerMilliUnits = 0;
            world.atmMachines[key] = atm;
            charged += 1;
            updatedCoords.push({ tx: atm.x, ty: atm.y });
          }
        }
      }
      if (world.tackleBoxes) {
        for (const [key, tb] of Object.entries(world.tackleBoxes)) {
          if (getProviderStatus(tb) !== 'ready') {
            tb.storedBaits = tb.storedBaits?.length ? tb.storedBaits : rollTackleBoxBaits();
            tb.status = 'ready';
            tb.isReady = true;
            tb.active = false;
            tb.reservedPowerMilliUnits = 0;
            world.tackleBoxes[key] = tb;
            charged += 1;
            updatedCoords.push({ tx: tb.x, ty: tb.y });
          }
        }
      }

      if (charged > 0) {
        world.revision += 1;
        await host.persistWorld();
        for (const c of updatedCoords) {
          host.emitTileUpdate(world, c.tx, c.ty);
        }
        host.emitHomeworldState(world, `Admin: Charged ${charged} provider(s) to READY!`);
      } else {
        host.emitProfile('Admin: All placed providers are already ready (or none placed).');
      }
      host.sendAck(msg, true);
      return;
    }

    if (msg.action === 'grant_world_upgrade') {
      if (msg.upgradeKind === 'fertility') {
        const cur = world.fertilityLevel ?? 1;
        if (cur < FERTILITY_LEVELS.length) {
          world.fertilityLevel = cur + 1;
          world.revision += 1;
          await host.persistWorld();
          host.emitHomeworldState(world, `Admin: World Fertility upgraded to Lv.${world.fertilityLevel}!`);
        } else {
          host.emitProfile('Admin: World Fertility is already max level.');
        }
        host.sendAck(msg, true);
        return;
      }
      if (msg.upgradeKind === 'power') {
        const cur = world.powerCapacityLevel ?? 1;
        if (cur < POWER_CAPACITY_LEVELS.length) {
          world.powerCapacityLevel = cur + 1;
          world.revision += 1;
          await host.persistWorld();
          host.emitHomeworldState(world, `Admin: World Power Capacity upgraded to Lv.${world.powerCapacityLevel}!`);
        } else {
          host.emitProfile('Admin: World Power Capacity is already max level.');
        }
        host.sendAck(msg, true);
        return;
      }
      if (msg.upgradeKind === 'size') {
        const cur = world.sizeTier ?? 1;
        if (cur < WORLD_SIZE_TIERS.length) {
          const nextSpec = getWorldSizeTierSpec(cur + 1);
          const expanded = expandHomeworldGrid(world, nextSpec.tier);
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
          host.emit({
            type: 'world_resized',
            world: structuredClone(world),
            resizeDeltaX: expanded.deltaX,
            notice: `Admin: Expanded Homeworld to Tier ${nextSpec.tier} (${nextSpec.buildWidth}×${nextSpec.buildHeight})!`,
          });
          host.emit({ type: 'worlds_list', worlds: host.listWorldSummaries() });
        } else {
          host.emitProfile('Admin: Homeworld is already maximum size tier.');
        }
        host.sendAck(msg, true);
        return;
      }
      // Default: bump world level by +1
      world.worldLevel = Math.min(100, (world.worldLevel ?? 1) + 1);
      world.revision += 1;
      await host.persistWorld();
      host.emitHomeworldState(world, `Admin: World Level raised to Lv.${world.worldLevel}!`);
      host.emit({ type: 'worlds_list', worlds: host.listWorldSummaries() });
      host.sendAck(msg, true);
      return;
    }

    if (msg.action === 'unlock_max_backpack') {
      profile.maxInventorySlots = MAX_UPGRADED_INVENTORY_SLOTS;
      await host.persistProfile();
      host.emitProfile(`Admin: Expanded Backpack to maximum (${MAX_UPGRADED_INVENTORY_SLOTS} slots)!`);
      host.sendAck(msg, true);
      return;
    }

    if (msg.action === 'delete_inventory_slot' && typeof msg.itemId === 'number') {
      if (msg.itemId === ITEM_IDS.FIST || msg.itemId === ITEM_IDS.WRENCH) {
        host.sendAck(msg, false, 'Cannot delete core tools.');
        return;
      }
      profile.inventory = profile.inventory.filter((s) => s.itemId !== msg.itemId);
      const eq = profile.equipped as Record<string, number | undefined>;
      for (const [k, v] of Object.entries(eq)) {
        if (v === msg.itemId) delete eq[k];
      }
      await host.persistProfile();
      host.emitProfile('Admin: Removed item slot.');
      host.sendAck(msg, true);
      return;
    }

    if (msg.action === 'clear_inventory') {
      const layer = msg.inventoryLayer ?? 'backpack';
      profile.inventory = profile.inventory.filter((s) => {
        if (s.itemId === ITEM_IDS.FIST || s.itemId === ITEM_IDS.WRENCH) return true;
        if (layer === 'all') return false;
        if (layer === 'wardrobe') return !isWardrobeItem(s.itemId);
        return isWardrobeItem(s.itemId);
      });
      if (layer === 'all' || layer === 'wardrobe') {
        profile.equipped = {};
        if (host.activePlayerPose) host.activePlayerPose.equipped = {};
      }
      await host.persistProfile();
      host.emitProfile(`Admin: Cleared ${layer} inventory.`);
      host.sendAck(msg, true);
      return;
    }

    if (msg.action === 'sys_reset_world') {
      const res = await host.resetWorld();
      if (res.ok && host.inWorld && host.activePlayerPose) {
        host.activePlayerPose.x = res.world.spawnX * TILE_SIZE;
        host.activePlayerPose.y = (res.world.spawnY - 1) * TILE_SIZE;
        host.emit({
          type: 'world_joined',
          world: structuredClone(res.world),
          players: [host.activePlayerPose],
          drops: [],
          chatHistory: [],
        });
      }
      host.sendAck(msg, res.ok);
      return;
    }

    host.sendAck(msg, false, 'Unsupported admin action.');
  }
