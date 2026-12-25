import { ITEM_IDS } from "../catalogIds.ts";
import type { GemStoreRandomPool } from "../catalogStore.ts";
import {
  getFarmablesByTier,
  MATTERAGEN_TIER_FILTER_DEFAULTS,
  type FarmableBranch,
  type FarmableSpec,
  type MatteragenTierFilterConfig,
} from "./farmables.ts";
import { CATALOG } from "./registry.ts";

export function getMatteragenIntervalMs(typeId: number): number {
  switch (typeId) {
    case ITEM_IDS.MATTERAGEN_BOTANICAL:
      return 10 * 60 * 1000; // 10 min
    case ITEM_IDS.MATTERAGEN_GEOMINERAL:
      return 30 * 60 * 1000; // 30 min
    case ITEM_IDS.MATTERAGEN_LUMINESCENT:
      return 60 * 60 * 1000; // 1 hr
    case ITEM_IDS.MATTERAGEN_ARCANE:
      return 120 * 60 * 1000; // 2 hr
    case ITEM_IDS.MATTERAGEN_COSMIC:
      return 300 * 60 * 1000; // 5 hr
    default:
      return 10 * 60 * 1000;
  }
}

/**
 * Matteragen upgrades reduce production cycle duration by 5% per upgrade level (Lv.2: -5% -> Lv.5: -20%).
 */
export function getEffectiveMatteragenIntervalMs(typeId: number, level = 1): number {
  const baseMs = getMatteragenIntervalMs(typeId);
  const upgradesApplied = Math.max(0, Math.min(4, Math.floor(level) - 1));
  return Math.max(60_000, Math.round(baseMs * (1 - upgradesApplied * 0.05)));
}

export function getMatteragenTier(typeId: number): 1 | 2 | 3 | 4 | 5 {
  switch (typeId) {
    case ITEM_IDS.MATTERAGEN_BOTANICAL:
      return 1;
    case ITEM_IDS.MATTERAGEN_GEOMINERAL:
      return 2;
    case ITEM_IDS.MATTERAGEN_LUMINESCENT:
      return 3;
    case ITEM_IDS.MATTERAGEN_ARCANE:
      return 4;
    case ITEM_IDS.MATTERAGEN_COSMIC:
      return 5;
    default:
      return 1;
  }
}

/**
 * Each Matteragen Engine is strictly locked to its own Tier (1..5), returning its 5 Fuel Cell volume blocks.
 */
export function getMatteragenGenerationPool(typeId: number): FarmableSpec[] {
  const tier = getMatteragenTier(typeId);
  return getFarmablesByTier(tier);
}

export function getMatteragenBranch(typeId: number): FarmableBranch {
  switch (typeId) {
    case ITEM_IDS.MATTERAGEN_BOTANICAL:
      return 'botanical';
    case ITEM_IDS.MATTERAGEN_GEOMINERAL:
      return 'geomineral';
    case ITEM_IDS.MATTERAGEN_LUMINESCENT:
      return 'luminescent';
    case ITEM_IDS.MATTERAGEN_ARCANE:
      return 'arcane';
    case ITEM_IDS.MATTERAGEN_COSMIC:
      return 'cosmic';
    default:
      return 'botanical';
  }
}

/**
 * Rolls 1–4 total Fuel Cell units (default system range for all tiers), then passes
 * EVERY SINGLE UNIT independently through that Tier's preset 5-volume determination filter
 * before aggregating identical rolled volumes into stack counts.
 */
export function rollMatteragenYield(
  typeId: number,
  _level = 1,
  customFilter?: Partial<MatteragenTierFilterConfig>,
  rng: () => number = Math.random
): { itemId: number; count: number }[] {
  const tier = getMatteragenTier(typeId);
  const pool = getFarmablesByTier(tier);
  if (pool.length === 0) return [];

  const baseFilter = MATTERAGEN_TIER_FILTER_DEFAULTS[tier];
  const minUnits = Math.max(1, Math.round(customFilter?.minUnits ?? baseFilter.minUnits));
  const maxUnits = Math.max(minUnits, Math.round(customFilter?.maxUnits ?? baseFilter.maxUnits));
  const weights = customFilter?.volumeWeightsPct ?? baseFilter.volumeWeightsPct;
  const totalWeight = weights.reduce((sum, w) => sum + Math.max(0, Number(w) || 0), 0);

  const span = maxUnits - minUnits + 1;
  const totalUnits = minUnits + Math.min(span - 1, Math.floor(Math.max(0, Math.min(0.9999999, rng())) * span));

  const countsByItemId = new Map<number, number>();
  for (let u = 0; u < totalUnits; u++) {
    let chosenIdx = 0;
    if (totalWeight > 0) {
      let cursor = Math.max(0, Math.min(0.9999999, rng())) * totalWeight;
      chosenIdx = pool.length - 1;
      for (let i = 0; i < pool.length; i++) {
        cursor -= Math.max(0, Number(weights[i]) || 0);
        if (cursor <= 0) {
          chosenIdx = i;
          break;
        }
      }
    } else {
      chosenIdx = Math.min(pool.length - 1, Math.floor(rng() * pool.length));
    }
    const picked = pool[chosenIdx];
    countsByItemId.set(picked.id, (countsByItemId.get(picked.id) ?? 0) + 1);
  }

  return Array.from(countsByItemId.entries()).map(([itemId, count]) => ({ itemId, count }));
}

// World-relative Core Token upgrade costs for Matteragen Engines (Levels 1->5)
export const MATTERAGEN_UPGRADE_COSTS: Record<number, number> = {
  1: 3,  // Lv.1 -> Lv.2 (3 Core Tokens)
  2: 6,  // Lv.2 -> Lv.3 (6 Core Tokens)
  3: 10, // Lv.3 -> Lv.4 (10 Core Tokens)
  4: 15, // Lv.4 -> Lv.5 (15 Core Tokens)
};

export type CoreTokenSource =
  | { kind: 'block_break' }
  | { kind: 'plow_soil' }
  | { kind: 'soil_crop'; tier: number }
  | { kind: 'farmable_harvest'; tier: 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 }
  | { kind: 'matteragen_harvest'; branchTier: 1 | 2 | 3 | 4 | 5; level: number }
  | { kind: 'atm_harvest' }
  | { kind: 'furnace_smelt' };

export const CORE_TOKEN_MIN_CHANCE = 0.0085; // 0.85% floor
export const CORE_TOKEN_MAX_CHANCE = 0.10;   // 10.0% ceiling

/**
 * Returns the exact Core Token spawn probability in [0.0085, 0.10] for a world-owner action.
 * Whenever triggered, exactly 1 Core Token is awarded to the World's WorldCore storage.
 */
export function getCoreTokenSpawnChance(source: CoreTokenSource): number {
  let raw = CORE_TOKEN_MIN_CHANCE;
  switch (source.kind) {
    case 'block_break':
    case 'plow_soil':
      raw = 0.0085; // 0.85%
      break;
    case 'soil_crop': {
      // Tier 1 (Turnip): 1.25% -> Tier 20 (Saffron): 6.00%
      const t = Math.max(1, Math.min(20, source.tier));
      raw = 0.0125 + ((t - 1) / 19) * 0.0475;
      break;
    }
    case 'farmable_harvest': {
      // Tier 1: 1.40% -> Tier 8: 8.00%
      const t = Math.max(1, Math.min(8, source.tier));
      raw = 0.014 + ((t - 1) / 7) * 0.066;
      break;
    }
    case 'matteragen_harvest': {
      // Branch Tier 1 Lv.1: 4.00% -> Branch Tier 5 Lv.5: 10.00%
      const bt = Math.max(1, Math.min(5, source.branchTier));
      const lv = Math.max(1, Math.min(5, source.level));
      raw = 0.04 + (bt - 1) * 0.01 + (lv - 1) * 0.005;
      break;
    }
    case 'atm_harvest':
    case 'furnace_smelt':
      raw = 0.025; // 2.50%
      break;
  }
  return Number(Math.max(CORE_TOKEN_MIN_CHANCE, Math.min(CORE_TOKEN_MAX_CHANCE, raw)).toFixed(4));
}

export const ATM_MIN_INTERVAL_MS = 30 * 60 * 1000; // 30 minutes
export const ATM_MAX_INTERVAL_MS = 90 * 60 * 1000; // 1.5 hours
export const ATM_MIN_GEMS = 5;
export const ATM_MAX_GEMS = 125;

export function rollAtmIntervalMs(rng: () => number = Math.random): number {
  const span = ATM_MAX_INTERVAL_MS - ATM_MIN_INTERVAL_MS;
  return ATM_MIN_INTERVAL_MS + Math.round(rng() * span);
}

export function rollAtmGems(rng: () => number = Math.random): number {
  const span = ATM_MAX_GEMS - ATM_MIN_GEMS + 1;
  return ATM_MIN_GEMS + Math.floor(rng() * span);
}


/**
 * Performs weighted sampling without replacement from a GemStoreRandomPool so each
 * pack purchase awards distinct variety items with rolled integer quantities.
 */
export function rollStoreRandomPool(
  pool: GemStoreRandomPool | undefined,
  rng: () => number = Math.random
): { itemId: number; qty: number }[] {
  if (!pool || !Array.isArray(pool.entries) || pool.entries.length === 0) return [];
  const validEntries = pool.entries.filter((e) => Boolean(CATALOG[e.itemId]));
  if (validEntries.length === 0) return [];

  const targetRolls = Math.max(1, Math.min(validEntries.length, Math.round(pool.rolls || 1)));
  const remaining = validEntries.map((e) => ({
    ...e,
    weight: Math.max(0.01, Number(e.weight ?? 1)),
  }));
  const picked: { itemId: number; qty: number }[] = [];

  for (let r = 0; r < targetRolls && remaining.length > 0; r++) {
    let totalWeight = 0;
    for (const item of remaining) totalWeight += item.weight;
    let cursor = Math.max(0, Math.min(0.9999999, rng())) * totalWeight;
    let chosenIdx = remaining.length - 1;
    for (let i = 0; i < remaining.length; i++) {
      cursor -= remaining[i].weight;
      if (cursor <= 0) {
        chosenIdx = i;
        break;
      }
    }
    const [chosen] = remaining.splice(chosenIdx, 1);
    const minQ = Math.max(1, Math.round(chosen.minQty || 1));
    const maxQ = Math.max(minQ, Math.round(chosen.maxQty || minQ));
    const span = maxQ - minQ + 1;
    const qty = minQ + Math.min(span - 1, Math.floor(Math.max(0, Math.min(0.9999999, rng())) * span));
    picked.push({ itemId: chosen.itemId, qty });
  }

  return picked;
}
