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

export async function handleStoreVendorMessage(
  host: VirtualServerHost,
  profile: SoloProfileRecord,
  world: WorldState,
  msg: ClientMessage
): Promise<boolean> {
    if (msg.type === 'buy_gem_store') {
      if (host.isDuplicateTxId(msg.txId)) {
        host.emit({ type: 'world_error', message: 'Duplicate transaction ignored.' });
        host.sendAck(msg, false, 'Duplicate transaction.');
        return true;
      }
      const listing = GEM_STORE_LISTINGS.find((l) => l.id === msg.listingId);
      if (!listing) {
        host.emit({ type: 'world_error', message: 'Store listing not found.' });
        host.sendAck(msg, false, 'Store listing not found.');
        return true;
      }
      const qty = msg.qty === undefined ? 1 : msg.qty;
      if (!Number.isInteger(qty) || qty < 1 || qty > 99) {
        host.emit({ type: 'world_error', message: 'Quantity must be a whole number from 1 to 99.' });
        host.sendAck(msg, false, 'Invalid purchase quantity.');
        return true;
      }
      const totalCost = listing.gemPrice * qty;
      if (profile.gems < totalCost) {
        host.emit({
          type: 'world_error',
          message: `Need ${totalCost.toLocaleString()} Gems.`,
        });
        host.sendAck(msg, false, 'Insufficient Gems.');
        return true;
      }

      const bonusDrops: Array<{ itemId: number; qty: number }> = [];
      if (listing.randomPool && listing.randomPool.entries.length > 0) {
        for (let i = 0; i < qty; i += 1) {
          bonusDrops.push(...rollStoreRandomPool(listing.randomPool));
        }
      }
      const combinedGrants: Array<{ itemId: number; qty: number }> = [
        ...listing.grants.map((g) => ({ itemId: g.itemId, qty: g.qty * qty })),
        ...bonusDrops,
      ];
      const fit = host.canFitInventoryGrants(profile, combinedGrants);
      if (!fit.ok) {
        const reason = fit.reason ?? 'Inventory is full.';
        host.emit({ type: 'world_error', message: reason });
        host.sendAck(msg, false, reason);
        return true;
      }

      // Atomic commit: all validations passed
      host.recordTxId(msg.txId);
      profile.gems -= totalCost;
      profile.stats.storePurchases += qty;
      for (const grant of combinedGrants) {
        host.addInventory(profile, grant.itemId, grant.qty);
      }
      await host.persistProfile();
      const qtyPrefix = qty > 1 ? `${qty}× ` : '';
      host.emitProfile(
        bonusDrops.length > 0
          ? `Purchased ${qtyPrefix}${listing.name} (+${bonusDrops.length} bonus supply rolls)!`
          : `Purchased ${qtyPrefix}${listing.name}!`
      );
      host.sendAck(msg, true);
      return true;
    }

    if (msg.type === 'vendor_action') {
      if (host.isDuplicateTxId(msg.txId)) {
        host.emit({ type: 'world_error', message: 'Duplicate transaction ignored.' });
        host.sendAck(msg, false, 'Duplicate transaction.');
        return true;
      }

      const parseValidatedQty = (maxQty: number): number | null => {
        const q = msg.qty === undefined ? 1 : msg.qty;
        if (!Number.isInteger(q) || q < 1 || q > maxQty) return null;
        return q;
      };

      if (msg.action === 'reclaim_hoe') {
        const hasHoe = profile.inventory.some((s) => s.itemId === ITEM_IDS.FARMING_HOE && s.qty > 0);
        if (hasHoe) {
          host.emitProfile('You already carry a Farming Hoe in your Wardrobe.');
          host.sendAck(msg, true);
          return true;
        }
        const fit = host.canFitInventoryGrants(profile, [{ itemId: ITEM_IDS.FARMING_HOE, qty: 1 }]);
        if (!fit.ok) {
          const reason = fit.reason ?? 'Wardrobe is full.';
          host.emit({ type: 'world_error', message: reason });
          host.sendAck(msg, false, reason);
          return true;
        }
        host.recordTxId(msg.txId);
        host.addInventory(profile, ITEM_IDS.FARMING_HOE, 1);
        await host.persistProfile();
        host.emitProfile('Reclaimed your Farming Hoe!');
        host.sendAck(msg, true);
        return true;
      }

      if (msg.action === 'buy_hoe') {
        const qty = parseValidatedQty(10);
        if (qty === null) {
          host.emit({ type: 'world_error', message: 'Quantity must be a whole number from 1 to 10.' });
          host.sendAck(msg, false, 'Invalid purchase quantity.');
          return true;
        }
        const cost = 50 * qty;
        if (profile.alterbits < cost) {
          host.emit({ type: 'world_error', message: `Need ${cost.toLocaleString()} Digibits for Farming Hoe.` });
          host.sendAck(msg, false, 'Insufficient Digibits.');
          return true;
        }
        const fit = host.canFitInventoryGrants(profile, [{ itemId: ITEM_IDS.FARMING_HOE, qty }]);
        if (!fit.ok) {
          const reason = fit.reason ?? 'Wardrobe is full.';
          host.emit({ type: 'world_error', message: reason });
          host.sendAck(msg, false, reason);
          return true;
        }
        host.recordTxId(msg.txId);
        profile.alterbits -= cost;
        host.addInventory(profile, ITEM_IDS.FARMING_HOE, qty);
        profile.stats.storePurchases += qty;
        await host.persistProfile();
        host.emitProfile(
          qty > 1
            ? `Purchased ${qty}× Farming Hoe for ${cost.toLocaleString()} Digibits!`
            : 'Purchased Farming Hoe!'
        );
        host.sendAck(msg, true);
        return true;
      }

      if (msg.action === 'buy_pond_water') {
        const qty = parseValidatedQty(100);
        if (qty === null) {
          host.emit({ type: 'world_error', message: 'Quantity must be a whole number from 1 to 100.' });
          host.sendAck(msg, false, 'Invalid purchase quantity.');
          return true;
        }
        const cost = POND_WATER_DIGIBITS_PRICE * qty;
        if (profile.alterbits < cost) {
          host.emit({ type: 'world_error', message: `Need ${cost.toLocaleString()} Digibits for Pond Water.` });
          host.sendAck(msg, false, 'Insufficient Digibits.');
          return true;
        }
        const fit = host.canFitInventoryGrants(profile, [{ itemId: ITEM_IDS.POND_WATER, qty }]);
        if (!fit.ok) {
          const reason = fit.reason ?? 'Backpack is full.';
          host.emit({ type: 'world_error', message: reason });
          host.sendAck(msg, false, reason);
          return true;
        }
        host.recordTxId(msg.txId);
        profile.alterbits -= cost;
        host.addInventory(profile, ITEM_IDS.POND_WATER, qty);
        profile.stats.storePurchases += qty;
        await host.persistProfile();
        host.emitProfile(`Purchased ${qty}× Pond Water for ${cost.toLocaleString()} Digibits!`);
        host.sendAck(msg, true);
        return true;
      }

      if ((msg.action as string) === 'buy_fishing_station') {
        const qty = parseValidatedQty(20);
        if (qty === null) {
          host.emit({ type: 'world_error', message: 'Quantity must be a whole number from 1 to 20.' });
          host.sendAck(msg, false, 'Invalid purchase quantity.');
          return true;
        }
        const cost = FISHING_STATION_DIGIBITS_PRICE * qty;
        if (profile.alterbits < cost) {
          host.emit({ type: 'world_error', message: `Need ${cost.toLocaleString()} Digibits for Fishing Station.` });
          host.sendAck(msg, false, 'Insufficient Digibits.');
          return true;
        }
        const fit = host.canFitInventoryGrants(profile, [{ itemId: ITEM_IDS.FISHING_STATION, qty }]);
        if (!fit.ok) {
          const reason = fit.reason ?? 'Backpack is full.';
          host.emit({ type: 'world_error', message: reason });
          host.sendAck(msg, false, reason);
          return true;
        }
        host.recordTxId(msg.txId);
        profile.alterbits -= cost;
        host.addInventory(profile, ITEM_IDS.FISHING_STATION, qty);
        profile.stats.storePurchases += qty;
        await host.persistProfile();
        host.emitProfile(`Purchased ${qty}× Fishing Station for ${cost.toLocaleString()} Digibits!`);
        host.sendAck(msg, true);
        return true;
      }

      if (msg.action === 'buy_seed') {
        const seedId = msg.itemId ?? 0;
        const spec = getCropSpec(seedId);
        if (!spec || !isCropSeed(seedId)) {
          host.emit({ type: 'world_error', message: 'Seed not found in Farmer’s Market.' });
          host.sendAck(msg, false, 'Invalid seed.');
          return true;
        }
        const qty = parseValidatedQty(100);
        if (qty === null) {
          host.emit({ type: 'world_error', message: 'Seed quantity must be a whole number from 1 to 100.' });
          host.sendAck(msg, false, 'Invalid purchase quantity.');
          return true;
        }
        const reqLevel = getCropMasteryRequiredLevel(spec.seedId);
        if (profile.cropMasteryLevel < reqLevel) {
          host.emit({
            type: 'world_error',
            message: `Requires Crop Mastery Lv.${reqLevel} to purchase ${spec.name} seeds.`,
          });
          host.sendAck(msg, false, 'Crop Mastery level too low.');
          return true;
        }
        const totalCost = spec.seedAlterbitPrice * qty;
        if (profile.alterbits < totalCost) {
          host.emit({
            type: 'world_error',
            message: `Need ${totalCost.toLocaleString()} Digibits.`,
          });
          host.sendAck(msg, false, 'Insufficient Digibits.');
          return true;
        }
        const fit = host.canFitInventoryGrants(profile, [{ itemId: spec.seedId, qty }]);
        if (!fit.ok) {
          const reason = fit.reason ?? 'Backpack is full.';
          host.emit({ type: 'world_error', message: reason });
          host.sendAck(msg, false, reason);
          return true;
        }
        host.recordTxId(msg.txId);
        profile.alterbits -= totalCost;
        host.addInventory(profile, spec.seedId, qty);
        profile.stats.storePurchases += 1;
        await host.persistProfile();
        const seedDef = getItemDef(spec.seedId);
        host.emitProfile(
          `Bought ${qty}× ${seedDef?.name ?? spec.name} for ${totalCost.toLocaleString()} Digibits!`
        );
        host.sendAck(msg, true);
        return true;
      }

      if (msg.action === 'buy_fertilizer') {
        const fertId = msg.itemId ?? 0;
        const fertSpec = getFertilizerSpec(fertId);
        if (!fertSpec) {
          host.emit({ type: 'world_error', message: 'Fertilizer not found.' });
          host.sendAck(msg, false, 'Invalid fertilizer.');
          return true;
        }
        const qty = parseValidatedQty(100);
        if (qty === null) {
          host.emit({ type: 'world_error', message: 'Fertilizer quantity must be a whole number from 1 to 100.' });
          host.sendAck(msg, false, 'Invalid purchase quantity.');
          return true;
        }
        const totalCost = fertSpec.cropAlterbitPrice * qty;
        if (profile.alterbits < totalCost) {
          host.emit({
            type: 'world_error',
            message: `Need ${totalCost.toLocaleString()} Digibits.`,
          });
          host.sendAck(msg, false, 'Insufficient Digibits.');
          return true;
        }
        const fit = host.canFitInventoryGrants(profile, [{ itemId: fertSpec.id, qty }]);
        if (!fit.ok) {
          const reason = fit.reason ?? 'Backpack is full.';
          host.emit({ type: 'world_error', message: reason });
          host.sendAck(msg, false, reason);
          return true;
        }
        host.recordTxId(msg.txId);
        profile.alterbits -= totalCost;
        host.addInventory(profile, fertSpec.id, qty);
        profile.stats.storePurchases += 1;
        await host.persistProfile();
        host.emitProfile(
          `Bought ${qty}× ${fertSpec.name} for ${totalCost.toLocaleString()} Digibits!`
        );
        host.sendAck(msg, true);
        return true;
      }

      if (msg.action === 'sell_crop') {
        const itemId = msg.itemId ?? 0;
        const spec = getCropSpec(itemId);
        if (!spec || (!isCropItem(itemId) && !isCropBlock(itemId))) {
          host.emit({ type: 'world_error', message: 'Only harvested crops can be sold here.' });
          host.sendAck(msg, false, 'Not a sellable crop.');
          return true;
        }
        const qty = parseValidatedQty(500);
        if (qty === null) {
          host.emit({ type: 'world_error', message: 'Sell quantity must be a whole number from 1 to 500.' });
          host.sendAck(msg, false, 'Invalid sell quantity.');
          return true;
        }
        const slot = profile.inventory.find((s) => s.itemId === itemId && s.qty > 0);
        if (!slot) {
          host.emit({ type: 'world_error', message: 'You do not have this crop in your bag.' });
          host.sendAck(msg, false, 'Crop not in bag.');
          return true;
        }
        const sellQty = Math.min(slot.qty, qty);
        if (!host.consumeInventory(profile, itemId, sellQty)) {
          host.sendAck(msg, false, 'Failed to sell crop.');
          return true;
        }
        host.recordTxId(msg.txId);
        const earned = sellQty * spec.sellAlterbits;
        profile.alterbits += earned;
        await host.persistProfile();
        host.emitProfile(`Sold ${sellQty}× ${spec.name} for ${earned.toLocaleString()} Digibits!`);
        host.sendAck(msg, true);
        return true;
      }

      if (msg.action === 'sell_all_crops') {
        const sellable = profile.inventory.filter(
          (s) => s.qty > 0 && (isCropItem(s.itemId) || isCropBlock(s.itemId)) && Boolean(getCropSpec(s.itemId))
        );
        if (sellable.length === 0) {
          host.emit({ type: 'world_error', message: 'No harvested crops in bag to sell.' });
          host.sendAck(msg, false, 'No crops to sell.');
          return true;
        }
        host.recordTxId(msg.txId);
        let totalQty = 0;
        let totalEarned = 0;
        for (const s of sellable) {
          const spec = getCropSpec(s.itemId)!;
          const q = s.qty;
          if (host.consumeInventory(profile, s.itemId, q)) {
            totalQty += q;
            totalEarned += q * spec.sellAlterbits;
          }
        }
        profile.alterbits += totalEarned;
        await host.persistProfile();
        host.emitProfile(`Sold ${totalQty} crops for ${totalEarned.toLocaleString()} Digibits!`);
        host.sendAck(msg, true);
        return true;
      }

      host.sendAck(msg, false, 'Unsupported vendor action.');
      return true;
    }

    if (msg.type === 'claim_achievement') {
      const ach = ACHIEVEMENTS.find((a) => a.id === msg.achievementId);
      if (!ach || profile.claimedAchievements.includes(ach.id)) return true;
      profile.claimedAchievements.push(ach.id);
      profile.gems += ach.gemReward ?? 0;
      await host.persistProfile();
      host.emitProfile(`Claimed achievement: ${ach.name}!`);
      return true;
    }

    if (msg.type === 'upgrade_inventory_slots') {
      if (host.isDuplicateTxId(msg.txId)) {
        host.emit({ type: 'world_error', message: 'Duplicate transaction ignored.' });
        host.sendAck(msg, false, 'Duplicate transaction.');
        return true;
      }
      const cost = 250;
      if (profile.maxInventorySlots >= 60) {
        host.emit({
          type: 'world_error',
          message: 'Backpack is already at maximum capacity (60 slots).',
        });
        host.sendAck(msg, false, 'Backpack at maximum capacity.');
        return true;
      }
      if (profile.gems < cost) {
        host.emit({
          type: 'world_error',
          message: `Need ${cost.toLocaleString()} Gems to expand Backpack.`,
        });
        host.sendAck(msg, false, 'Insufficient Gems.');
        return true;
      }
      host.recordTxId(msg.txId);
      profile.gems -= cost;
      profile.maxInventorySlots += 4;
      profile.stats.storePurchases += 1;
      await host.persistProfile();
      host.emitProfile(`Expanded Backpack to ${profile.maxInventorySlots} slots!`);
      host.sendAck(msg, true);
      return true;
    }

    if (!host.inWorld) {
      host.sendAck(msg, false, 'Not in your world.');
      return true;
    }

  return false;
}
