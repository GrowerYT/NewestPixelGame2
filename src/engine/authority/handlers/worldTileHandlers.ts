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
  randomId,
  type SoloProfileRecord,
  type VirtualServerHost,
} from "@authority/handlers/typesAndHydration.ts";
import { handleClaimMatteragen } from "@authority/handlers/homeworldHandlers.ts";

export async function handleWorldTileMessage(
  host: VirtualServerHost,
  profile: SoloProfileRecord,
  world: WorldState,
  msg: ClientMessage
): Promise<boolean> {
    if (msg.type === 'use_consumable') {
      if (isFertilizerItem(msg.itemId)) {
        const fertSpec = getFertilizerSpec(msg.itemId);
        if (!fertSpec || typeof msg.tx !== 'number' || typeof msg.ty !== 'number') {
          host.emit({
            type: 'world_error',
            message: 'Select a fertilizer and tap a growing crop to apply it.',
          });
          host.sendAck(msg, false, 'Select a growing crop tile.');
          return true;
        }
        const { tx, ty } = msg;
        if (
          !inBoundsWorld(world, tx, ty) ||
          isHomeworldProtectedSystemTile(world, tx, ty) ||
          !hasEditPermission(world, profile.id, tx, ty, 'build')
        ) {
          host.emit({ type: 'world_error', message: 'Cannot apply fertilizer here.' });
          host.sendAck(msg, false, 'Cannot fertilize here.');
          return true;
        }
        const key = `${tx},${ty}`;
        const plant = world.plants[key];
        if (!plant || !isCropSeed(plant.seedId)) {
          host.emit({ type: 'world_error', message: 'Fertilizer can only be applied to growing crops.' });
          host.sendAck(msg, false, 'No growing crop on tile.');
          return true;
        }
        const now = Date.now();
        const growth = getPlantGrowthState(plant, now);
        if (growth.stage === 'mature') {
          host.emit({ type: 'world_error', message: 'This crop is already mature and ready to harvest!' });
          host.sendAck(msg, false, 'Crop already mature.');
          return true;
        }
        if (plant.fertilizerKind === fertSpec.effectKind) {
          host.emit({ type: 'world_error', message: `${fertSpec.name} is already active on this crop.` });
          host.sendAck(msg, false, 'Already fertilized.');
          return true;
        }
        if (!host.consumeInventory(profile, msg.itemId, 1)) {
          host.emit({ type: 'world_error', message: 'Fertilizer not in inventory.' });
          host.sendAck(msg, false, 'Missing fertilizer.');
          return true;
        }
        if (fertSpec.effectKind === 'speed') {
          const remaining = Math.max(1000, plant.maturityAt - now);
          plant.maturityAt = now + Math.max(1000, Math.floor(remaining * 0.5));
        }
        plant.fertilizerKind = fertSpec.effectKind;
        world.revision += 1;
        await host.persistWorld();
        await host.persistProfile();
        host.emitTileUpdate(world, tx, ty);
        host.emitProfile(
          fertSpec.effectKind === 'speed'
            ? 'Applied Rapid-Bloom Fertilizer! Remaining growth time halved.'
            : 'Applied Bountiful Harvest Fertilizer! +50% harvest yield boost.'
        );
        host.sendAck(msg, true);
        return true;
      }
      host.sendAck(msg, false, 'Unsupported consumable.');
      return true;
    }

    if (msg.type === 'pickup_drop') {
      const drop = host.worldDrops.get(msg.dropId);
      if (!drop) return true;
      host.worldDrops.delete(msg.dropId);
      if (drop.isGem) {
        profile.gems += drop.qty;
      } else {
        host.addInventory(profile, drop.itemId, drop.qty);
      }
      await host.persistProfile();
      host.emit({ type: 'drop_removed', dropId: drop.id, reason: 'pickup' });
      host.emitProfile();
      return true;
    }

    if (msg.type === 'plow_tile') {
      const isAdminEdit = Boolean(msg.adminEdit && profile.developerModeEnabled && profile.role === 'admin');
      const ctx = {
        id: profile.id,
        x: host.activePlayerPose?.x ?? 0,
        y: host.activePlayerPose?.y ?? 0,
        adminWorldEdit: isAdminEdit,
      };
      const check = canPlowTile(world, ctx, msg.tx, msg.ty, isAdminEdit ? 999 : 6);
      if (!check.ok) {
        host.emit({ type: 'world_error', message: check.reason || 'Cannot plow here.' });
        host.sendAck(msg, false, check.reason);
        return true;
      }
      const idx = tileIndexIn(world, msg.tx, msg.ty);
      world.fg[idx] = ITEM_IDS.PLOWED_DIRT_SOIL;
      world.revision += 1;
      await host.persistWorld();
      host.emitTileUpdate(world, msg.tx, msg.ty);
      host.sendAck(msg, true);
      return true;
    }

    if (msg.type === 'place_tile') {
      if (!isRetainedItemId(msg.itemId)) {
        host.sendAck(msg, false, 'Item is not available.');
        return true;
      }
      const isAdminEdit = Boolean(msg.adminEdit && profile.developerModeEnabled && profile.role === 'admin');
      const ctx = {
        id: profile.id,
        x: host.activePlayerPose?.x ?? 0,
        y: host.activePlayerPose?.y ?? 0,
        adminWorldEdit: isAdminEdit,
      };
      const check = canPlaceTile(world, ctx, msg.itemId, msg.tx, msg.ty, isAdminEdit ? 999 : 6);
      if (!check.ok) {
        host.emit({ type: 'world_error', message: check.reason || 'Cannot place tile here.' });
        host.sendAck(msg, false, check.reason);
        return true;
      }
      if (!isAdminEdit && !host.consumeInventory(profile, msg.itemId, 1)) {
        host.emit({ type: 'world_error', message: 'Item not in inventory.' });
        host.sendAck(msg, false, 'Item not in inventory.');
        return true;
      }
      const idx = tileIndexIn(world, msg.tx, msg.ty);
      const key = `${msg.tx},${msg.ty}`;
      const def = getItemDef(msg.itemId);
      const now = Date.now();

      if (def?.category === 'background') {
        world.bg[idx] = msg.itemId;
      } else if (def?.category === 'seed' || isCropSeed(msg.itemId)) {
        const baseGrowMs = def?.growthTimeMs ?? 30_000;
        const soilKey = `${msg.tx},${msg.ty + 1}`;
        const isSoilHydrated = Boolean(world.hydratedSoil?.[soilKey]);
        const growMs = isSoilHydrated
          ? Math.max(1000, Math.round(baseGrowMs * HYDRATED_GROWTH_SPEED_MULT))
          : baseGrowMs;
        world.plants[key] = {
          x: msg.tx,
          y: msg.ty,
          seedId: msg.itemId,
          plantedAt: now,
          maturityAt: now + growMs,
          ownerId: profile.id,
          ...(isSoilHydrated ? { hydrated: true, hydratedAt: now } : {}),
        };
      } else {
        world.fg[idx] = msg.itemId;
        if (isPondWaterItemId(msg.itemId)) {
          const deltas = stepFluidFrontier(world, new Set([key]), 4);
          if (deltas.length > 0) {
            host.emit({ type: 'fluid_delta', deltas });
          }
        } else if (isMatteragenItemId(msg.itemId)) {
          world.matteragenEngines = world.matteragenEngines ?? {};
          world.matteragenEngines[key] = {
            x: msg.tx,
            y: msg.ty,
            typeId: msg.itemId,
            instanceId: createMatteragenInstanceId(now),
            level: 1,
            cycleEfficiencyLevel: 1,
            energeticEfficiencyLevel: 1,
            resourcefulYieldLevel: 1,
            placedAtMs: now,
            lastHarvestMs: now,
            cycleDurationMs: getEffectiveMatteragenCycleMs(msg.itemId, 1),
            status: 'idle',
            isReady: false,
            active: false,
            reservedPowerMilliUnits: 0,
            storedDrops: [],
          };
        } else if (msg.itemId === ITEM_IDS.ATM_MACHINE) {
          world.atmMachines = world.atmMachines ?? {};
          world.atmMachines[key] = {
            x: msg.tx,
            y: msg.ty,
            ownerId: profile.id,
            placedAtMs: now,
            lastHarvestMs: now,
            intervalMs: rollAtmIntervalMs(),
            status: 'idle',
            isReady: false,
            active: false,
            reservedPowerMilliUnits: 0,
            storedGems: 0,
          };
        } else if (msg.itemId === ITEM_IDS.TACKLE_BOX) {
          world.tackleBoxes = world.tackleBoxes ?? {};
          world.tackleBoxes[key] = {
            x: msg.tx,
            y: msg.ty,
            ownerId: profile.id,
            placedAtMs: now,
            lastHarvestMs: now,
            cycleStartedAtMs: now,
            intervalMs: rollTackleBoxIntervalMs(),
            status: 'active',
            isReady: false,
            active: true,
            reservedPowerMilliUnits: 0,
            storedBaits: [],
          };
        } else if (msg.itemId === ITEM_IDS.BIO_INFUSER) {
          world.bioInfusers = world.bioInfusers ?? {};
          world.bioInfusers[key] = { x: msg.tx, y: msg.ty, ownerId: profile.id };
        } else if (msg.itemId === ITEM_IDS.AQUARIUM_TANK) {
          world.aquariumTanks = world.aquariumTanks ?? {};
          world.aquariumTanks[key] = { x: msg.tx, y: msg.ty, ownerId: profile.id, fishItemId: null };
        }
      }
      profile.stats.blocksPlaced += 1;
      world.revision += 1;
      await host.persistWorld();
      await host.persistProfile();
      host.emitTileUpdate(world, msg.tx, msg.ty);
      if (isHomeworldV2(world)) host.emitHomeworldState(world);
      host.emitProfile();
      host.sendAck(msg, true);
      return true;
    }

    if (msg.type === 'punch_tile') {
      const { tx, ty } = msg;
      if (!inBoundsWorld(world, tx, ty) || isBedrockRowWorld(world, ty)) {
        host.sendAck(msg, false, 'Indestructible.');
        return true;
      }
      if (!hasEditPermission(world, profile.id, tx, ty, 'break')) {
        host.emit({ type: 'world_error', message: 'You cannot break this tile.' });
        host.sendAck(msg, false, 'No permission.');
        return true;
      }
      const idx = tileIndexIn(world, tx, ty);
      const key = `${tx},${ty}`;
      const fg = world.fg[idx];
      const bg = world.bg[idx];
      const plant = world.plants[key];

      if (fg === ITEM_IDS.STARTER_LOOTBOX) {
        world.fg[idx] = ITEM_IDS.AIR;
        if (!profile.hasClaimedStarterLootbox) {
          profile.hasClaimedStarterLootbox = true;
          host.addInventory(profile, ITEM_IDS.FARMING_HOE, 1);
          host.addInventory(profile, ITEM_IDS.GP_DIRT, 25);
          host.addInventory(profile, ITEM_IDS.CROP_SEED_TURNIP, 3);
          profile.alterbits += 150;
          profile.gems += 100;
        }
        if (!world.pondStarterKitClaimed) {
          world.pondStarterKitClaimed = true;
          for (const g of POND_STARTER_KIT_GRANTS) {
            host.addInventory(profile, g.itemId, g.qty);
          }
        }
        world.revision += 1;
        await host.persistWorld();
        await host.persistProfile();
        host.emitTileUpdate(world, tx, ty);
        host.emitHomeworldState(world);
        host.emitProfile(
          'Opened Starter Lootbox! Received Farming Kit, Pond Rod, Watering Can, 6× Pond Water, Aquamint Press, Tackle Box, 150 Digibits & 100 Gems.'
        );
        host.sendAck(msg, true);
        return true;
      }

      const atm = world.atmMachines?.[key];
      if (fg === ITEM_IDS.ATM_MACHINE && atm && getProviderStatus(atm) === 'ready') {
        const gems = atm.storedGems || rollAtmGems();
        host.spawnHarvestDrops(world, profile.id, tx, ty, [{ itemId: 0, qty: gems, isGem: true }]);
        atm.storedGems = 0;
        atm.status = 'idle';
        atm.isReady = false;
        atm.active = false;
        atm.reservedPowerMilliUnits = 0;
        atm.cycleStartedAtMs = undefined;
        atm.lastHarvestMs = Date.now();
        atm.intervalMs = rollAtmIntervalMs();
        world.revision += 1;
        await host.persistWorld();
        host.emitTileUpdate(world, tx, ty);
        host.emitHomeworldState(world, `Dropped ${gems} Gems from ATM Machine!`);
        host.sendAck(msg, true);
        return true;
      }

      const matteragen = world.matteragenEngines?.[key];
      if (isMatteragenItemId(fg) && matteragen && getProviderStatus(matteragen) === 'ready') {
        await handleClaimMatteragen(host, profile, world, tx, ty, msg);
        return true;
      }

      const tackleBox = world.tackleBoxes?.[key];
      if (fg === ITEM_IDS.TACKLE_BOX && tackleBox && getProviderStatus(tackleBox) === 'ready') {
        const baits = tackleBox.storedBaits?.length ? tackleBox.storedBaits : rollTackleBoxBaits();
        const labels: string[] = [];
        for (const b of baits) {
          const spec = getPondBaitSpec(b.itemId);
          labels.push(`${b.count}× ${spec?.name ?? 'Bait'}`);
        }
        host.spawnHarvestDrops(
          world,
          profile.id,
          tx,
          ty,
          baits.map((b) => ({ itemId: b.itemId, qty: b.count }))
        );
        const now = Date.now();
        tackleBox.storedBaits = [];
        tackleBox.status = 'active';
        tackleBox.isReady = false;
        tackleBox.active = true;
        tackleBox.reservedPowerMilliUnits = 0;
        tackleBox.cycleStartedAtMs = now;
        tackleBox.overclockedCycleStartedAtMs = undefined;
        tackleBox.overclockedAtMs = undefined;
        tackleBox.lastHarvestMs = now;
        tackleBox.intervalMs = rollTackleBoxIntervalMs();
        world.revision += 1;
        await host.persistWorld();
        host.emitTileUpdate(world, tx, ty);
        host.emitHomeworldState(world);
        host.emitProfile(`Dropped ${labels.join(', ')}! Tackle Box started its next cycle.`);
        host.sendAck(msg, true);
        return true;
      }

      const isAdminEdit = Boolean(msg.adminEdit && profile.developerModeEnabled && profile.role === 'admin');
      if (!isAdminEdit && (isIndestructiblePregenTile(world, tx, ty) || getEntrancePortalAt(world, tx, ty))) {
        host.emit({
          type: 'world_error',
          message: 'Sanctuary & WorldCore plaza infrastructure is indestructible.',
        });
        host.sendAck(msg, false, 'Indestructible.');
        return true;
      }

      const layer: 'fg' | 'bg' | 'plant' = plant ? 'plant' : fg !== ITEM_IDS.AIR ? 'fg' : 'bg';
      if (layer === 'bg' && bg === ITEM_IDS.BG_SKY) {
        host.sendAck(msg, false);
        return true;
      }

      const plantProductId = plant
        ? (getItemDef(plant.seedId)?.producesTileId ?? plant.seedId)
        : ITEM_IDS.AIR;
      const targetId = layer === 'plant' ? plantProductId : layer === 'fg' ? fg : bg;
      const def = getItemDef(targetId);
      const maxHits = isAdminEdit ? 1 : Math.max(1, def?.hardness ?? 3);

      const hits = (host.worldDamage.get(key) ?? 0) + 1;
      if (hits < maxHits) {
        host.worldDamage.set(key, hits);
        host.emit({ type: 'tile_damaged', tx, ty, hits, maxHits, layer });
        host.sendAck(msg, true);
        return true;
      }

      host.worldDamage.delete(key);
      let customNotice: string | undefined;
      if (layer === 'plant' && plant) {
        const cropSpec = isCropSeed(plant.seedId) ? getCropSpec(plant.seedId) : undefined;
        if (cropSpec) {
          const growth = getPlantGrowthState(plant, Date.now());
          delete world.plants[key];
          if (growth.stage !== 'mature') {
            host.spawnHarvestDrops(world, profile.id, tx, ty, [{ itemId: plant.seedId, qty: 1 }]);
            customNotice = 'Uprooted unripe crop (seed refunded).';
          } else {
            const baseQty =
              cropSpec.minYield +
              Math.floor(Math.random() * (cropSpec.maxYield - cropSpec.minYield + 1));
            const fertPct = getFertilityLevelSpec(world.fertilityLevel ?? 1).bonusHarvestYieldPct;
            const exactScaled = baseQty * (1 + fertPct / 100);
            const extraFert = Math.random() < exactScaled % 1 ? 1 : 0;
            let harvestQty = Math.max(baseQty, Math.floor(exactScaled) + extraFert);
            if (plant.fertilizerKind === 'yield') {
              harvestQty += Math.max(1, Math.round(harvestQty * 0.5));
            }
            const soilKey = `${tx},${ty + 1}`;
            const wasHydrated = Boolean(plant.hydrated || world.hydratedSoil?.[soilKey]);
            if (world.hydratedSoil?.[soilKey]) {
              delete world.hydratedSoil[soilKey];
            }
            let baitBonusText = '';
            const harvestDrops: Array<{ itemId: number; qty: number; isGem?: boolean }> = [
              { itemId: cropSpec.cropItemId, qty: harvestQty },
            ];
            if (wasHydrated && Math.random() < HYDRATED_HARVEST_BAIT_DROP_CHANCE) {
              harvestDrops.push({ itemId: ITEM_IDS.BAIT_WORM_GRUB, qty: 1 });
              baitBonusText = ' (+1 Worm Grub bait)';
            }
            host.spawnHarvestDrops(world, profile.id, tx, ty, harvestDrops);
            profile.stats.treesHarvested += 1;
            const cm = addMasteryXp(
              profile.cropMasteryLevel,
              profile.cropMasteryXp,
              cropSpec.xpValue,
              'crop'
            );
            profile.cropMasteryLevel = cm.level;
            profile.cropMasteryXp = cm.xp;
            if (Math.random() < getCoreTokenSpawnChance({ kind: 'soil_crop', tier: cropSpec.tier })) {
              world.coreTokens = (world.coreTokens ?? 0) + 1;
            }
            host.awardXp(profile, world, cropSpec.worldXpValue);
            customNotice = cm.leveledUp
              ? `Harvested ${harvestQty}× ${cropSpec.name}!${baitBonusText} Crop Mastery reached Lv.${cm.level}!`
              : `Harvested ${harvestQty}× ${cropSpec.name}!${baitBonusText}`;
          }
        } else {
          delete world.plants[key];
          host.spawnHarvestDrops(world, profile.id, tx, ty, [{ itemId: plantProductId, qty: 1 }]);
          profile.stats.treesHarvested += 1;
          host.awardXp(profile, world, 8);
        }
      } else if (layer === 'fg') {
        world.fg[idx] = ITEM_IDS.AIR;
        if (world.matteragenEngines?.[key]) delete world.matteragenEngines[key];
        if (world.atmMachines?.[key]) delete world.atmMachines[key];
        if (world.tackleBoxes?.[key]) delete world.tackleBoxes[key];
        if (world.bioInfusers?.[key]) delete world.bioInfusers[key];
        if (world.aquariumTanks?.[key]) {
          const tank = world.aquariumTanks[key];
          if (tank.fishItemId && isPondFishItemId(tank.fishItemId)) {
            host.spawnHarvestDrops(world, profile.id, tx, ty, [{ itemId: tank.fishItemId, qty: 1 }]);
          }
          delete world.aquariumTanks[key];
        }
        if (world.hydratedSoil?.[key]) delete world.hydratedSoil[key];
        if (world.signs?.[key]) delete world.signs[key];
        if (world.displayBlocks?.[key]) delete world.displayBlocks[key];
        if (world.mannequinBlocks?.[key]) delete world.mannequinBlocks[key];
        const blockCropSpec = isCropBlock(fg) ? getCropSpec(fg) : undefined;
        if (blockCropSpec) {
          const harvestQty =
            blockCropSpec.minYield +
            Math.floor(Math.random() * (blockCropSpec.maxYield - blockCropSpec.minYield + 1));
          host.spawnHarvestDrops(world, profile.id, tx, ty, [{ itemId: blockCropSpec.cropItemId, qty: harvestQty }]);
          customNotice = `Harvested ${harvestQty}× ${blockCropSpec.name}!`;
        } else if (isPondWaterItemId(fg)) {
          host.spawnHarvestDrops(world, profile.id, tx, ty, [{ itemId: fg, qty: 1 }]);
          if (world.fluidType) world.fluidType[idx] = 0;
          if (world.fluidLevel) world.fluidLevel[idx] = 0;
          host.emit({
            type: 'fluid_delta',
            deltas: [{ tx, ty, fluidType: 0, fluidLevel: 0 }],
          });
          customNotice = 'Reclaimed Pond Water.';
        } else {
          host.spawnHarvestDrops(world, profile.id, tx, ty, [
            { itemId: fg, qty: 1 },
            { itemId: 0, qty: 2, isGem: true },
          ]);
        }
        if (!isPondWaterItemId(fg)) {
          profile.stats.blocksBroken += 1;
          host.awardXp(profile, world, 8);
        }
      } else {
        world.bg[idx] = ITEM_IDS.BG_SKY;
        host.spawnHarvestDrops(world, profile.id, tx, ty, [{ itemId: bg, qty: 1 }]);
        profile.stats.blocksBroken += 1;
        host.awardXp(profile, world, 8);
      }

      world.revision += 1;
      await host.persistWorld();
      await host.persistProfile();
      host.emitTileUpdate(world, tx, ty);
      if (isHomeworldV2(world)) host.emitHomeworldState(world);
      host.emitProfile(customNotice);
      host.sendAck(msg, true);
      return true;
    }
    if (msg.type === 'apply_shifter_orb' && isShifterOrbItem(msg.orbItemId)) {
      const theme = getSceneryThemeForOrb(msg.orbItemId);
      if (theme) {
        world.sceneryTheme = theme;
        world.revision += 1;
        await host.persistWorld();
        host.emit({
          type: 'world_scenery_updated',
          worldName: world.name,
          sceneryTheme: theme,
          orbItemId: msg.orbItemId,
          appliedByName: profile.username,
        });
      }
      return true;
    }

    if (msg.type === 'use_door') {
      const link = world.doorLinks?.[`${msg.tx},${msg.ty}`];
      if (link && isDoorBlock(world.bg[tileIndexIn(world, msg.tx, msg.ty)])) {
        host.emit({
          type: 'player_teleported',
          tx: link.targetX,
          ty: link.targetY,
          notice: link.label,
        });
      }
      return true;
    }
  return false;
}
