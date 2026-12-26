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
  sanitizeEquipped,
  type SoloProfileRecord,
  type VirtualServerHost,
} from "@authority/handlers/typesAndHydration.ts";
import {
  handleClaimMatteragen,
  handleHomeworldUpgrade,
  handleRelocateMatteragen,
  handleToggleGeneratorActive,
  handleUpgradeMatteragenTrack,
} from "@authority/handlers/homeworldHandlers.ts";

export async function handleTileActionMessage(
  host: VirtualServerHost,
  profile: SoloProfileRecord,
  world: WorldState,
  msg: ClientMessage
): Promise<boolean> {
    if (msg.type === 'tile_action') {
      const { kind, tx, ty, payload } = msg;
      const key = `${tx},${ty}`;
      if (kind === 'homeworld_upgrade') {
        await handleHomeworldUpgrade(host, 
          profile,
          world,
          (payload as { track: 'world_size' | 'fertility' | 'power_capacity' }).track,
          msg
        );
        return true;
      }
      if (kind === 'toggle_generator') {
        const p = payload as { generatorKind: 'atm' | 'matteragen'; active: boolean };
        await handleToggleGeneratorActive(host, 
          profile,
          world,
          p.generatorKind,
          tx,
          ty,
          p.active,
          msg
        );
        return true;
      }
      if (kind === 'matteragen_upgrade_track') {
        await handleUpgradeMatteragenTrack(host, 
          profile,
          world,
          tx,
          ty,
          (payload as { track: MatteragenUpgradeTrack }).track,
          msg
        );
        return true;
      }
      if (kind === 'matteragen_relocate') {
        const p = payload as { targetTx: number; targetTy: number };
        await handleRelocateMatteragen(host, world, tx, ty, p.targetTx, p.targetTy, msg);
        return true;
      }
      if (kind === 'claim_matteragen') {
        await handleClaimMatteragen(host, profile, world, tx, ty, msg);
        return true;
      }
      if (kind === 'sign') {
        if (!inBoundsWorld(world, tx, ty) || isHomeworldProtectedSystemTile(world, tx, ty)) {
          host.emit({ type: 'world_error', message: 'Cannot modify tiles inside the protected WorldCore system area.' });
          host.sendAck(msg, false, 'Protected system area.');
          return true;
        }
        world.signs = world.signs ?? {};
        world.signs[key] = String((payload as { text?: string }).text ?? '').slice(0, 120);
        world.revision += 1;
        await host.persistWorld();
        host.emitTileUpdate(world, tx, ty);
        host.sendAck(msg, true);
        return true;
      }
      if (kind === 'configure_door') {
        if (!inBoundsWorld(world, tx, ty) || isHomeworldProtectedSystemTile(world, tx, ty)) {
          host.emit({ type: 'world_error', message: 'Cannot modify tiles inside the protected WorldCore system area.' });
          host.sendAck(msg, false, 'Protected system area.');
          return true;
        }
        const p = payload as { targetX?: number; targetY?: number; label?: string };
        world.doorLinks = world.doorLinks ?? {};
        world.doorLinks[key] = {
          x: tx,
          y: ty,
          targetX: Math.max(0, Math.min(world.width - 1, Math.floor(p.targetX ?? tx))),
          targetY: Math.max(0, Math.min(world.height - 1, Math.floor(p.targetY ?? ty))),
          ...(p.label ? { label: String(p.label).slice(0, 32) } : {}),
        };
        world.revision += 1;
        await host.persistWorld();
        host.emitTileUpdate(world, tx, ty);
        host.sendAck(msg, true);
        return true;
      }
      if (kind === 'unlock_worldcore_vaultbox') {
        const check = canPlaceWorldCoreVaultbox(world, tx, ty);
        if (!check.ok) {
          host.emit({ type: 'world_error', message: check.reason || 'Invalid Vaultbox tile.' });
          return true;
        }
        world.bg[tileIndexIn(world, tx, ty)] = ITEM_IDS.VAULTBOX;
        world.vaultboxes = world.vaultboxes ?? {};
        world.vaultboxes[key] = {
          x: tx,
          y: ty,
          ownerId: profile.id,
          ownerName: profile.username,
          slots: Array.from({ length: VAULTBOX_SLOT_COUNT }, () => null),
        };
        world.hasVaultboxExpansion = true;
        world.revision += 1;
        await host.persistWorld();
        host.emitTileUpdate(world, tx, ty);
        host.sendAck(msg, true);
        return true;
      }
      if (kind === 'vaultbox') {
        const vault = world.vaultboxes?.[key];
        if (!vault) {
          host.sendAck(msg, false, 'Vaultbox not found.');
          return true;
        }
        const p = payload as {
          action: 'deposit' | 'withdraw';
          itemId?: number;
          qty?: number;
          slotIndex?: number;
        };
        if (p.action === 'deposit' && typeof p.itemId === 'number' && typeof p.qty === 'number') {
          const qty = Math.max(1, Math.floor(p.qty));
          const slotIdx =
            typeof p.slotIndex === 'number'
              ? p.slotIndex
              : vault.slots.findIndex((s) => s === null);
          if (slotIdx < 0 || slotIdx >= vault.slots.length) {
            host.emit({ type: 'world_error', message: 'Vaultbox is full.' });
            return true;
          }
          if (!host.consumeInventory(profile, p.itemId, qty)) {
            host.emit({ type: 'world_error', message: 'Not enough items in bag.' });
            return true;
          }
          vault.slots[slotIdx] = { itemId: p.itemId, qty };
        } else if (p.action === 'withdraw' && typeof p.slotIndex === 'number') {
          const slot = vault.slots[p.slotIndex];
          if (!slot) return true;
          const qty = Math.min(slot.qty, Math.max(1, Math.floor(p.qty ?? slot.qty)));
          if (!host.addInventory(profile, slot.itemId, qty)) {
            host.emit({ type: 'world_error', message: 'Inventory is full.' });
            return true;
          }
          slot.qty -= qty;
          if (slot.qty <= 0) vault.slots[p.slotIndex] = null;
        }
        world.revision += 1;
        await host.persistWorld();
        await host.persistProfile();
        host.emitTileUpdate(world, tx, ty);
        host.emitProfile();
        host.sendAck(msg, true);
        return true;
      }
      if (kind === 'display_block') {
        if (!inBoundsWorld(world, tx, ty) || isHomeworldProtectedSystemTile(world, tx, ty)) {
          host.emit({ type: 'world_error', message: 'Cannot modify tiles inside the protected WorldCore system area.' });
          host.sendAck(msg, false, 'Protected system area.');
          return true;
        }
        const p = payload as { action: 'store' | 'withdraw'; itemId?: number };
        world.displayBlocks = world.displayBlocks ?? {};
        if (p.action === 'store' && typeof p.itemId === 'number' && isRetainedItemId(p.itemId)) {
          const existing = world.displayBlocks[key];
          if (existing?.item) {
            host.addInventory(profile, existing.item.itemId, Math.max(1, existing.item.qty));
          }
          if (!host.consumeInventory(profile, p.itemId, 1)) {
            host.emit({ type: 'world_error', message: 'Item not in inventory.' });
            return true;
          }
          world.displayBlocks[key] = {
            x: tx,
            y: ty,
            ownerId: profile.id,
            ownerName: profile.username,
            item: { itemId: p.itemId, qty: 1 },
          };
        } else if (p.action === 'withdraw') {
          const existing = world.displayBlocks[key];
          if (existing?.item) {
            host.addInventory(profile, existing.item.itemId, Math.max(1, existing.item.qty));
            world.displayBlocks[key] = {
              x: tx,
              y: ty,
              ownerId: profile.id,
              ownerName: profile.username,
              item: null,
            };
          }
        }
        world.revision += 1;
        await host.persistWorld();
        await host.persistProfile();
        host.emitTileUpdate(world, tx, ty);
        host.emitProfile();
        host.sendAck(msg, true);
        return true;
      }
      if (kind === 'mannequin') {
        if (!inBoundsWorld(world, tx, ty) || isHomeworldProtectedSystemTile(world, tx, ty)) {
          host.emit({ type: 'world_error', message: 'Cannot modify tiles inside the protected WorldCore system area.' });
          host.sendAck(msg, false, 'Protected system area.');
          return true;
        }
        world.mannequinBlocks = world.mannequinBlocks ?? {};
        const cur = world.mannequinBlocks[key] ?? {
          x: tx,
          y: ty,
          ownerId: profile.id,
          ownerName: profile.username,
          slots: {},
        };
        const p = payload as { equipped?: EquippedWearables };
        if (p.equipped) {
          const clean = sanitizeEquipped(p.equipped);
          const nextSlots: typeof cur.slots = {};
          for (const [slotKey, itemId] of Object.entries(clean)) {
            if (typeof itemId === 'number' && isRetainedItemId(itemId)) {
              (nextSlots as Record<string, { itemId: number; qty: number }>)[slotKey] = {
                itemId,
                qty: 1,
              };
            }
          }
          cur.slots = nextSlots;
        }
        world.mannequinBlocks[key] = cur;
        world.revision += 1;
        await host.persistWorld();
        host.emitTileUpdate(world, tx, ty);
        host.sendAck(msg, true);
        return true;
      }
      if (kind === 'shifter_orb') {
        const orbId = (payload as { orbItemId?: number }).orbItemId;
        if (typeof orbId === 'number' && isShifterOrbItem(orbId)) {
          const theme = getSceneryThemeForOrb(orbId);
          if (theme) {
            world.sceneryTheme = theme;
            world.revision += 1;
            await host.persistWorld();
            host.emit({
              type: 'world_scenery_updated',
              worldName: world.name,
              sceneryTheme: theme,
              orbItemId: orbId,
              appliedByName: profile.username,
            });
          }
        }
        host.sendAck(msg, true);
        return true;
      }

      if (kind === 'claim_pond_starter_kit') {
        if (world.pondStarterKitClaimed) {
          host.sendAck(msg, false, 'Starter Pond Kit already claimed.');
          return true;
        }
        world.pondStarterKitClaimed = true;
        for (const g of POND_STARTER_KIT_GRANTS) {
          host.addInventory(profile, g.itemId, g.qty);
        }
        world.revision += 1;
        await host.persistWorld();
        await host.persistProfile();
        host.emitHomeworldState(world);
        host.emitProfile(
          'Claimed Starter Pond Kit! Received Bamboo Rod, Watering Can, 6× Pond Water, Aquamint Press & Tackle Box.'
        );
        host.sendAck(msg, true);
        return true;
      }

      if (kind === 'claim_pond_milestone') {
        const milestoneId = (payload as { milestoneId?: string }).milestoneId;
        const spec = POND_CODEX_MILESTONES.find((m) => m.id === milestoneId);
        if (!spec) {
          host.sendAck(msg, false, 'Unknown pond milestone.');
          return true;
        }
        world.pondMilestonesClaimed = world.pondMilestonesClaimed ?? [];
        if (world.pondMilestonesClaimed.includes(spec.id)) {
          host.sendAck(msg, false, 'Milestone already claimed.');
          return true;
        }
        const discoveredCount = Object.keys(world.pondCodex ?? {}).length;
        if (discoveredCount < spec.requiredSpecies) {
          host.sendAck(msg, false, `Discover ${spec.requiredSpecies} species first.`);
          return true;
        }
        world.pondMilestonesClaimed.push(spec.id);
        for (const g of spec.grants) {
          host.addInventory(profile, g.itemId, g.qty);
        }
        world.revision += 1;
        await host.persistWorld();
        await host.persistProfile();
        host.emitHomeworldState(world);
        host.emitProfile(`Claimed Pond Codex Milestone: ${spec.title}!`);
        host.sendAck(msg, true);
        return true;
      }

      if (kind === 'fill_watering_can') {
        if (!inBoundsWorld(world, tx, ty) || world.fg[tileIndexIn(world, tx, ty)] !== ITEM_IDS.POND_WATER) {
          host.sendAck(msg, false, 'Tap a Pond Water tile to fill your Watering Can.');
          return true;
        }
        const hasCan = profile.inventory.some((s) => s.itemId === ITEM_IDS.POND_WATERING_CAN && s.qty > 0);
        if (!hasCan) {
          host.sendAck(msg, false, 'You need a Pond Watering Can.');
          return true;
        }
        profile.wateringCanCharges = WATERING_CAN_MAX_CHARGES;
        await host.persistProfile();
        host.emitProfile(`Watering Can filled (${WATERING_CAN_MAX_CHARGES}/${WATERING_CAN_MAX_CHARGES}).`);
        host.sendAck(msg, true);
        return true;
      }

      if (kind === 'water_plowed_soil') {
        if (!inBoundsWorld(world, tx, ty)) {
          host.sendAck(msg, false, 'Out of bounds.');
          return true;
        }
        const hasCan = profile.inventory.some((s) => s.itemId === ITEM_IDS.POND_WATERING_CAN && s.qty > 0);
        if (!hasCan) {
          host.sendAck(msg, false, 'You need a Pond Watering Can.');
          return true;
        }
        const charges = profile.wateringCanCharges ?? 0;
        if (charges <= 0) {
          host.emit({ type: 'world_error', message: 'Watering Can is empty! Dip it in Pond Water first.' });
          host.sendAck(msg, false, 'Watering Can is empty.');
          return true;
        }
        // Allow tapping either the plowed soil tile or the planted crop directly above it
        let soilTx = tx;
        let soilTy = ty;
        if (world.fg[tileIndexIn(world, tx, ty)] !== ITEM_IDS.PLOWED_DIRT_SOIL) {
          if (inBoundsWorld(world, tx, ty + 1) && world.fg[tileIndexIn(world, tx, ty + 1)] === ITEM_IDS.PLOWED_DIRT_SOIL) {
            soilTy = ty + 1;
          } else {
            host.sendAck(msg, false, 'Tap plowed soil or a planted crop to water it.');
            return true;
          }
        }
        const now = Date.now();
        const soilKey = `${soilTx},${soilTy}`;
        const plantKey = `${soilTx},${soilTy - 1}`;
        const plant = world.plants[plantKey];
        if (world.hydratedSoil?.[soilKey] && (!plant || plant.hydrated)) {
          host.sendAck(msg, false, 'This plot is already hydrated.');
          return true;
        }
        profile.wateringCanCharges = charges - 1;
        world.hydratedSoil = world.hydratedSoil ?? {};
        world.hydratedSoil[soilKey] = now;
        if (plant && !plant.hydrated && now < plant.maturityAt) {
          const remaining = Math.max(0, plant.maturityAt - now);
          plant.maturityAt = now + Math.max(1000, Math.round(remaining * HYDRATED_GROWTH_SPEED_MULT));
          plant.hydrated = true;
          plant.hydratedAt = now;
        }
        world.revision += 1;
        await host.persistWorld();
        await host.persistProfile();
        host.emitTileUpdate(world, soilTx, soilTy);
        if (plant) host.emitTileUpdate(world, soilTx, soilTy - 1);
        host.emitProfile(`Hydrated soil! (${profile.wateringCanCharges}/${WATERING_CAN_MAX_CHARGES} charges left)`);
        host.sendAck(msg, true);
        return true;
      }

      if (kind === 'pond_cast_consume_bait') {
        const p = payload as { baitItemId?: number | null };
        const pondInfo = measurePondInfo(world, tx, ty);
        if (!pondInfo.isPond) {
          host.sendAck(msg, false, 'Cast into a Pond Water tile.');
          return true;
        }
        if (typeof p.baitItemId === 'number' && getPondBaitSpec(p.baitItemId)) {
          if (host.consumeInventory(profile, p.baitItemId, 1)) {
            const remaining = profile.inventory.find((s) => s.itemId === p.baitItemId)?.qty ?? 0;
            if (remaining <= 0 && profile.equipped.bait === p.baitItemId) {
              delete profile.equipped.bait;
              if (host.activePlayerPose) {
                host.activePlayerPose.equipped = { ...profile.equipped };
              }
            }
            await host.persistProfile();
            host.emitProfile();
            host.sendAck(msg, true);
            return true;
          }
          host.sendAck(msg, false, 'You do not have that bait.');
          return true;
        }
        host.sendAck(msg, true);
        return true;
      }

      if (kind === 'pond_fish_catch') {
        const p = payload as {
          rodItemId?: number;
          baitItemId?: number | null;
          baitAlreadyConsumed?: boolean;
          inHotspot?: boolean;
          qualityScore?: number;
          isPerfect?: boolean;
          hookedFishItemId?: number;
          hookedWeightGrams?: number;
        };
        const pondInfo = measurePondInfo(world, tx, ty);
        if (!pondInfo.isPond) {
          host.sendAck(msg, false, 'Cast into a Pond Water tile.');
          return true;
        }
        const rodItemId = typeof p.rodItemId === 'number' && isPondRodItemId(p.rodItemId)
          ? p.rodItemId
          : ITEM_IDS.POND_ROD_BAMBOO;
        const rodSlot = profile.inventory.find((s) => s.itemId === rodItemId && s.qty > 0);
        if (!rodSlot) {
          host.sendAck(msg, false, 'You do not own that fishing rod.');
          return true;
        }
        let usedBaitId: number | null = null;
        if (typeof p.baitItemId === 'number' && getPondBaitSpec(p.baitItemId)) {
          if (p.baitAlreadyConsumed) {
            usedBaitId = p.baitItemId;
          } else if (host.consumeInventory(profile, p.baitItemId, 1)) {
            usedBaitId = p.baitItemId;
            const remaining = profile.inventory.find((s) => s.itemId === p.baitItemId)?.qty ?? 0;
            if (remaining <= 0 && profile.equipped.bait === p.baitItemId) {
              delete profile.equipped.bait;
              if (host.activePlayerPose) {
                host.activePlayerPose.equipped = { ...profile.equipped };
              }
            }
          }
        }
        profile.rodProgress = profile.rodProgress ?? {};
        const prevRodProg = profile.rodProgress[rodItemId] ?? {
          level: Math.max(1, Math.min(MAX_ROD_PERSONAL_LEVEL, rodSlot.rodLevel ?? 1)),
          xp: Math.max(0, rodSlot.rodXp ?? 0),
          mkRank: Math.max(1, Math.min(MAX_ROD_MK_RANK, rodSlot.rodUpgradeRank ?? 1)) as RodMkRank,
        };
        const qualityScore = Math.max(0, Math.min(1, Number(p.qualityScore ?? 0.5)));
        const isPerfect = Boolean(p.isPerfect);
        const result = rollPondFishCatch({
          pondTier: pondInfo.tier,
          rodItemId,
          rodLevel: prevRodProg.level,
          mkRank: prevRodProg.mkRank,
          baitItemId: usedBaitId,
          inHotspot: Boolean(p.inHotspot),
          qualityScore,
          isPerfect,
          hookedFishItemId: p.hookedFishItemId,
          hookedWeightGrams: p.hookedWeightGrams,
        });
        host.addInventory(profile, result.fish.itemId, 1);
        let bonusCatalystGranted = false;
        let bonusAquabitCount = 0;
        if (result.bonusCatalyst) {
          bonusAquabitCount = getPerfectCatchAquabitBonus(result.fish.tier);
          host.addInventory(profile, ITEM_IDS.AQUABIT, bonusAquabitCount);
          bonusCatalystGranted = true;
        }
        // Update Angler Mastery
        let curLv = Math.max(1, Math.min(MAX_ANGLER_MASTERY_LEVEL, profile.anglerMasteryLevel ?? 1));
        let curXp = Math.max(0, (profile.anglerMasteryXp ?? 0) + result.anglerXp);
        while (curLv < MAX_ANGLER_MASTERY_LEVEL && curXp >= anglerXpForNextLevel(curLv)) {
          curXp -= anglerXpForNextLevel(curLv);
          curLv += 1;
        }
        profile.anglerMasteryLevel = curLv;
        profile.anglerMasteryXp = curXp;

        // Update Personal Rod XP (Lv. 1 -> 10)
        const rodXpGained = computeRodXpGain({
          fish: result.fish,
          sizeTier: result.sizeTier,
          isPerfect,
        });
        const rodPrevLevel = prevRodProg.level;
        let nextRodLv = prevRodProg.level;
        let nextRodXp = prevRodProg.xp + rodXpGained;
        while (nextRodLv < MAX_ROD_PERSONAL_LEVEL && nextRodXp >= rodXpForNextLevel(nextRodLv)) {
          nextRodXp -= rodXpForNextLevel(nextRodLv);
          nextRodLv += 1;
        }
        if (nextRodLv >= MAX_ROD_PERSONAL_LEVEL) nextRodXp = 0;
        const nextProg = { level: nextRodLv, xp: nextRodXp, mkRank: prevRodProg.mkRank };
        profile.rodProgress[rodItemId] = nextProg;
        rodSlot.rodLevel = nextRodLv;
        rodSlot.rodXp = nextRodXp;
        rodSlot.rodUpgradeRank = nextProg.mkRank;
        const rodUpgradeReady = isRodUpgradeReady(nextRodLv, nextProg.mkRank);

        // Update World Pond Codex
        world.pondCodex = world.pondCodex ?? {};
        const prev = world.pondCodex[result.fish.itemId];
        const isNewSpecies = !prev;
        const isNewRecord = !prev || result.weightGrams > prev.bestWeightGrams;
        world.pondCodex[result.fish.itemId] = {
          catches: (prev?.catches ?? 0) + 1,
          bestWeightGrams: isNewRecord ? result.weightGrams : prev.bestWeightGrams,
          bestSizeTier: isNewRecord ? result.sizeTier : prev.bestSizeTier,
          firstCaughtAt: prev?.firstCaughtAt ?? Date.now(),
        };

        world.revision += 1;
        await host.persistWorld();
        await host.persistProfile();
        host.emitHomeworldState(world);
        host.emit({
          type: 'pond_catch_result',
          tx,
          ty,
          fishItemId: result.fish.itemId,
          fishName: result.fish.name,
          weightGrams: result.weightGrams,
          sizeTier: result.sizeTier,
          anglerXpGained: result.anglerXp,
          anglerMasteryLevel: curLv,
          anglerMasteryXp: curXp,
          isNewSpecies,
          isNewRecord,
          isPerfect,
          bonusCatalyst: result.bonusCatalyst,
          bonusCatalystGranted,
          archetype: result.fish.archetype,
          rodItemId,
          rodXpGained,
          rodLevel: nextRodLv,
          rodPrevLevel,
          rodXp: nextRodXp,
          rodNextLevelXp: rodXpForNextLevel(nextRodLv),
          rodMkRank: nextProg.mkRank,
          rodUpgradeReady,
        });
        host.emitProfile(
          `Caught ${result.fish.name} (${result.weightGrams}g${isPerfect ? ', PERFECT!' : ''})${bonusCatalystGranted ? ` +${bonusAquabitCount} Aquabit${bonusAquabitCount > 1 ? 's' : ''}!` : ''}`
        );
        host.sendAck(msg, true);
        return true;
      }

      if (kind === 'bio_infuser_refine') {
        const p = payload as {
          mode?: 'catalyst' | 'refine_all' | 'condense' | 'decompress';
          fishItemId?: number;
          count?: number;
        };
        if (world.fg[tileIndexIn(world, tx, ty)] !== ITEM_IDS.AQUAMINT_PRESS) {
          host.sendAck(msg, false, 'Target is not an Aquamint Press.');
          return true;
        }
        if (p.mode === 'condense') {
          const batchCount = Math.max(1, Math.floor(Number(p.count ?? 1) || 1));
          const neededAquabits = batchCount * AQUA_BYTE_CONVERSION_RATE;
          if (!host.consumeInventory(profile, ITEM_IDS.AQUABIT, neededAquabits)) {
            host.sendAck(msg, false, `Need ${neededAquabits.toLocaleString()}× Aquabits to mint ${batchCount}× Aqua Byte.`);
            return true;
          }
          host.addInventory(profile, ITEM_IDS.AQUA_BYTE, batchCount);
          await host.persistProfile();
          host.emitProfile(
            `Density Forge condensed ${neededAquabits.toLocaleString()}× Aquabits into ${batchCount}× Aqua Byte${batchCount > 1 ? 's' : ''}!`
          );
          host.sendAck(msg, true);
          return true;
        }
        if (p.mode === 'decompress') {
          const batchCount = Math.max(1, Math.floor(Number(p.count ?? 1) || 1));
          if (!host.consumeInventory(profile, ITEM_IDS.AQUA_BYTE, batchCount)) {
            host.sendAck(msg, false, `Need ${batchCount}× Aqua Byte${batchCount > 1 ? 's' : ''} to split.`);
            return true;
          }
          const gainedAquabits = batchCount * AQUA_BYTE_CONVERSION_RATE;
          host.addInventory(profile, ITEM_IDS.AQUABIT, gainedAquabits);
          await host.persistProfile();
          host.emitProfile(
            `Split ${batchCount}× Aqua Byte${batchCount > 1 ? 's' : ''} into ${gainedAquabits.toLocaleString()}× Aquabits!`
          );
          host.sendAck(msg, true);
          return true;
        }
        const fishId = Number(p.fishItemId);
        const fishSpec = getPondFishSpec(fishId);
        if (!fishSpec) {
          host.sendAck(msg, false, 'Select a valid pond fish.');
          return true;
        }
        const ownedQty = profile.inventory.find((s) => s.itemId === fishId)?.qty ?? 0;
        const refineQty = p.mode === 'refine_all' ? ownedQty : 1;
        if (refineQty < 1 || !host.consumeInventory(profile, fishId, refineQty)) {
          host.sendAck(msg, false, 'Fish not in inventory.');
          return true;
        }
        const mintedAquabits = fishSpec.catalystYield * refineQty;
        host.addInventory(profile, ITEM_IDS.AQUABIT, mintedAquabits);
        await host.persistProfile();
        host.emitProfile(
          refineQty > 1
            ? `Pressed ${refineQty}× ${fishSpec.name} into ${mintedAquabits.toLocaleString()}× Aquabits!`
            : `Pressed ${fishSpec.name} into ${mintedAquabits}× Aquabit${mintedAquabits > 1 ? 's' : ''}!`
        );
        host.sendAck(msg, true);
        return true;
      }

      if (kind === 'fishing_station_upgrade') {
        const p = payload as { rodItemId?: number };
        if (world.fg[tileIndexIn(world, tx, ty)] !== ITEM_IDS.FISHING_STATION) {
          host.sendAck(msg, false, 'Target is not a Fishing Station.');
          return true;
        }
        const rodItemId = Number(p.rodItemId);
        if (!isPondRodItemId(rodItemId)) {
          host.sendAck(msg, false, 'Select a valid Pond Rod.');
          return true;
        }
        const rodSlot = profile.inventory.find((s) => s.itemId === rodItemId && s.qty > 0);
        if (!rodSlot) {
          host.sendAck(msg, false, 'You do not own that fishing rod.');
          return true;
        }
        profile.rodProgress = profile.rodProgress ?? {};
        const prog = profile.rodProgress[rodItemId] ?? {
          level: Math.max(1, Math.min(MAX_ROD_PERSONAL_LEVEL, rodSlot.rodLevel ?? 1)),
          xp: Math.max(0, rodSlot.rodXp ?? 0),
          mkRank: Math.max(1, Math.min(MAX_ROD_MK_RANK, rodSlot.rodUpgradeRank ?? 1)) as RodMkRank,
        };
        if (prog.mkRank >= MAX_ROD_MK_RANK) {
          host.sendAck(msg, false, 'Rod is already Mk V Masterwork.');
          return true;
        }
        const nextMk = (prog.mkRank + 1) as 2 | 3 | 4 | 5;
        const recipe = getRodMkUpgradeRecipe(rodItemId, nextMk);
        if (prog.level < recipe.requiredRodLevel) {
          host.sendAck(msg, false, `Requires Rod Lv.${recipe.requiredRodLevel}.`);
          return true;
        }
        const aquabitQty = profile.inventory.find((s) => s.itemId === ITEM_IDS.AQUABIT)?.qty ?? 0;
        if (recipe.aquabits > 0 && aquabitQty < recipe.aquabits) {
          host.sendAck(msg, false, `Need ${recipe.aquabits}× Aquabits.`);
          return true;
        }
        const aquaByteQty = profile.inventory.find((s) => s.itemId === ITEM_IDS.AQUA_BYTE)?.qty ?? 0;
        if (recipe.aquaBytes > 0 && aquaByteQty < recipe.aquaBytes) {
          host.sendAck(msg, false, `Need ${recipe.aquaBytes}× Aqua Byte${recipe.aquaBytes > 1 ? 's' : ''}.`);
          return true;
        }
        if (profile.alterbits < recipe.digibits) {
          host.sendAck(msg, false, `Need ${recipe.digibits.toLocaleString()} Digibits.`);
          return true;
        }
        if (recipe.signatureFishItemId) {
          const fishQty = profile.inventory.find((s) => s.itemId === recipe.signatureFishItemId)?.qty ?? 0;
          if (fishQty < 1) {
            const fishName = getPondFishSpec(recipe.signatureFishItemId)?.name ?? 'signature fish';
            host.sendAck(msg, false, `Need 1× ${fishName} for Masterwork!`);
            return true;
          }
          host.consumeInventory(profile, recipe.signatureFishItemId, 1);
        }
        if (recipe.aquabits > 0) {
          host.consumeInventory(profile, ITEM_IDS.AQUABIT, recipe.aquabits);
        }
        if (recipe.aquaBytes > 0) {
          host.consumeInventory(profile, ITEM_IDS.AQUA_BYTE, recipe.aquaBytes);
        }
        profile.alterbits -= recipe.digibits;
        prog.mkRank = nextMk;
        profile.rodProgress[rodItemId] = prog;
        rodSlot.rodLevel = prog.level;
        rodSlot.rodXp = prog.xp;
        rodSlot.rodUpgradeRank = nextMk;
        await host.persistProfile();
        const rodName = getPondRodSpec(rodItemId)?.name ?? 'Pond Rod';
        host.emitProfile(`Upgraded ${rodName} to ${ROD_MK_LABELS[nextMk]}!`);
        host.sendAck(msg, true);
        return true;
      }

      if (kind === 'overclock_provider') {
        const now = Date.now();
        const atm = world.atmMachines?.[key];
        const eng = world.matteragenEngines?.[key];
        const tb = world.tackleBoxes?.[key];
        const target = eng ?? atm ?? tb;
        if (!target || getProviderStatus(target) !== 'active') {
          host.sendAck(msg, false, 'Provider must be actively running to overclock.');
          return true;
        }
        const startedAt = target.cycleStartedAtMs || target.lastHarvestMs || target.placedAtMs || now;
        if (target.overclockedCycleStartedAtMs === startedAt) {
          host.sendAck(msg, false, 'Already overclocked for this cycle.');
          return true;
        }
        if (!host.consumeInventory(profile, ITEM_IDS.AQUABIT, 1)) {
          host.sendAck(msg, false, 'Need 1× Aquabit to overclock.');
          return true;
        }
        const interval = eng
          ? getEffectiveMatteragenCycleMs(eng.typeId, getMatteragenCycleLevel(eng))
          : (target as { intervalMs?: number }).intervalMs || ATM_MIN_INTERVAL_MS;
        const remaining = Math.max(0, interval - (now - startedAt));
        const shavedMs = Math.round(remaining * OVERCLOCK_REMAINING_REDUCTION);
        const nextStartedAt = startedAt - shavedMs;
        target.cycleStartedAtMs = nextStartedAt;
        target.overclockedCycleStartedAtMs = nextStartedAt;
        target.overclockedAtMs = now;
        world.revision += 1;
        await host.persistWorld();
        await host.persistProfile();
        host.emitTileUpdate(world, tx, ty);
        host.emitHomeworldState(world);
        host.emitProfile(`Aquaponic Overclock! Shaved ${Math.max(1, Math.round(shavedMs / 60000))}m off active cycle.`);
        host.sendAck(msg, true);
        return true;
      }

      if (kind === 'aquarium_tank') {
        const p = payload as { action?: 'store' | 'withdraw'; fishItemId?: number };
        if (world.fg[tileIndexIn(world, tx, ty)] !== ITEM_IDS.AQUARIUM_TANK) {
          host.sendAck(msg, false, 'Target is not an Aquarium Tank.');
          return true;
        }
        world.aquariumTanks = world.aquariumTanks ?? {};
        const tank = world.aquariumTanks[key] ?? { x: tx, y: ty, ownerId: profile.id, fishItemId: null };
        if (p.action === 'withdraw') {
          if (!tank.fishItemId) {
            host.sendAck(msg, false, 'Tank is already empty.');
            return true;
          }
          host.addInventory(profile, tank.fishItemId, 1);
          tank.fishItemId = null;
          tank.fishWeightGrams = undefined;
          tank.fishSizeTier = undefined;
        } else {
          const fishId = Number(p.fishItemId);
          if (!isPondFishItemId(fishId)) {
            host.sendAck(msg, false, 'Only Pond Fish can swim in an Aquarium Tank.');
            return true;
          }
          if (!host.consumeInventory(profile, fishId, 1)) {
            host.sendAck(msg, false, 'Fish not in inventory.');
            return true;
          }
          if (tank.fishItemId) {
            host.addInventory(profile, tank.fishItemId, 1);
          }
          const codex = world.pondCodex?.[fishId];
          tank.fishItemId = fishId;
          tank.fishWeightGrams = codex?.bestWeightGrams;
          tank.fishSizeTier = codex?.bestSizeTier;
        }
        world.aquariumTanks[key] = tank;
        world.revision += 1;
        await host.persistWorld();
        await host.persistProfile();
        host.emitTileUpdate(world, tx, ty);
        host.emitProfile(tank.fishItemId ? 'Fish placed inside Aquarium Tank!' : 'Retrieved fish from Aquarium Tank.');
        host.sendAck(msg, true);
        return true;
      }

      if (kind === 'tackle_box_activate') {
        const tb = world.tackleBoxes?.[key];
        if (!tb || world.fg[tileIndexIn(world, tx, ty)] !== ITEM_IDS.TACKLE_BOX) {
          host.sendAck(msg, false, 'Tackle Box not found.');
          return true;
        }
        if (getProviderStatus(tb) === 'ready') {
          host.sendAck(msg, false, 'Tackle Box is ready to harvest.');
          return true;
        }
        if (getProviderStatus(tb) === 'idle') {
          const now = Date.now();
          tb.status = 'active';
          tb.active = true;
          tb.isReady = false;
          tb.cycleStartedAtMs = now;
          tb.reservedPowerMilliUnits = TACKLE_BOX_POWER_MILLI_UNITS;
          tb.intervalMs = rollTackleBoxIntervalMs();
          tb.overclockedCycleStartedAtMs = undefined;
          tb.overclockedAtMs = undefined;
          world.revision += 1;
          await host.persistWorld();
          host.emitTileUpdate(world, tx, ty);
          host.emitHomeworldState(world);
        }
        host.sendAck(msg, true);
        return true;
      }

      if (kind === 'tackle_box_collect') {
        const tb = world.tackleBoxes?.[key];
        if (!tb || world.fg[tileIndexIn(world, tx, ty)] !== ITEM_IDS.TACKLE_BOX) {
          host.sendAck(msg, false, 'Tackle Box not found.');
          return true;
        }
        if (getProviderStatus(tb) !== 'ready') {
          host.sendAck(msg, false, 'Tackle Box is not ready to collect.');
          return true;
        }
        const baits = tb.storedBaits?.length ? tb.storedBaits : rollTackleBoxBaits();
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
        tb.storedBaits = [];
        tb.status = 'active';
        tb.isReady = false;
        tb.active = true;
        tb.reservedPowerMilliUnits = 0;
        tb.cycleStartedAtMs = now;
        tb.overclockedCycleStartedAtMs = undefined;
        tb.overclockedAtMs = undefined;
        tb.lastHarvestMs = now;
        tb.intervalMs = rollTackleBoxIntervalMs();
        world.revision += 1;
        await host.persistWorld();
        host.emitTileUpdate(world, tx, ty);
        host.emitHomeworldState(world);
        host.emitProfile(`Dropped ${labels.join(', ') || 'Bait'} from Tackle Box! Next cycle started.`);
        host.sendAck(msg, true);
        return true;
      }

      if (kind === 'gateway_activate') {
        if (!inBoundsWorld(world, tx, ty) || world.fg[tileIndexIn(world, tx, ty)] !== ITEM_IDS.GATEWAY_PANEL) {
          host.sendAck(msg, false, 'Gateway Panel not found.');
          return true;
        }
        const keyItemId = Number((payload as { keyItemId?: number }).keyItemId);
        const spec = getGatewayKeySpec(keyItemId, host.gatewayKeySpecs);
        if (!spec) {
          host.emit({ type: 'world_error', message: 'This item is not a registered Gateway key.' });
          host.sendAck(msg, false, 'Unregistered gateway key.');
          return true;
        }
        if (!host.consumeInventory(profile, keyItemId, 1)) {
          host.emit({ type: 'world_error', message: `You do not own a ${spec.label}.` });
          host.sendAck(msg, false, 'Missing gateway key.');
          return true;
        }
        const now = Date.now();
        world.activeGateway = {
          keyItemId: spec.itemId,
          label: spec.label,
          themeHex: spec.themeHex,
          secondaryHex: spec.secondaryHex,
          destinationId: spec.destinationId,
          destinationName: spec.destinationName,
          activatedAtMs: now,
          expiresAtMs: now + Math.max(1000, spec.durationMs),
        };
        world.revision += 1;
        await host.persistWorld();
        await host.persistProfile();
        host.emitTileUpdate(world, tx, ty);
        const notice = `Gateway attuned to ${spec.destinationName} (${formatGatewayDuration(spec.durationMs)})!`;
        host.emitHomeworldState(world, notice);
        host.emitProfile(notice);
        host.sendAck(msg, true);
        return true;
      }

      if (kind === 'dungeon_enter_gateway') {
        const active = getActiveGatewayState(world, Date.now());
        if (!active || active.destinationId !== 'void_tower') {
          host.sendAck(msg, false, 'No active Void Tower gateway.');
          return true;
        }
        world.activeGateway = null;
        world.revision += 1;
        await host.persistWorld();
        host.emitHomeworldState(world, 'Entered Void Tower Dungeon!');
        host.sendAck(msg, true);
        return true;
      }

      if (kind === 'dungeon_complete') {
        const { victory, voidCoins, voidXp } = payload as {
          victory?: boolean;
          voidCoins?: number;
          voidXp?: number;
        };
        if (victory === true) {
          const coinQty = Math.max(0, Math.floor(Number(voidCoins) || 0));
          const xpQty = Math.max(0, Math.floor(Number(voidXp) || 0));
          if (coinQty > 0) {
            host.addInventory(profile, ITEM_IDS.VOID_COIN, coinQty);
          }
          let levelsGained = 0;
          if (xpQty > 0) {
            profile.voidMasteryLevel = Math.max(1, Math.floor(profile.voidMasteryLevel ?? 1));
            profile.voidMasteryXp = Math.max(0, Math.floor(profile.voidMasteryXp ?? 0)) + xpQty;
            let needed = Math.round(120 + (profile.voidMasteryLevel - 1) * 75);
            while (profile.voidMasteryXp >= needed) {
              profile.voidMasteryXp -= needed;
              profile.voidMasteryLevel += 1;
              levelsGained += 1;
              needed = Math.round(120 + (profile.voidMasteryLevel - 1) * 75);
            }
          }
          await host.persistProfile();
          const parts: string[] = [];
          if (coinQty > 0) parts.push(`${coinQty} Void Coins`);
          if (xpQty > 0) parts.push(`${xpQty} Void XP`);
          const summary = parts.length > 0 ? ` Earned ${parts.join(' & ')}.` : '';
          const lvSuffix = levelsGained > 0 ? ` Void Mastery Lv.${profile.voidMasteryLevel}!` : '';
          host.emitProfile(`Void Dungeon Cleared!${summary}${lvSuffix}`);
        }
        host.sendAck(msg, true);
        return true;
      }

      host.sendAck(msg, true);
      return true;
    }
  return false;
}
