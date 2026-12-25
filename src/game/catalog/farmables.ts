import { ITEM_IDS, type ItemDefinition, type ItemRarity } from "../catalogIds.ts";

export type FarmableBranch = 'botanical' | 'geomineral' | 'luminescent' | 'arcane' | 'cosmic';

export interface FarmableSpec {
  id: number;
  seedId: number;
  key: string;
  name: string;
  tier: 1 | 2 | 3 | 4 | 5;
  volume: 1 | 2 | 3 | 4 | 5;
  branch: FarmableBranch;
  growthTimeSec: number;
  gemValue: number;
  minGemDrop: number;
  maxGemDrop: number;
  xpValue: number;
  hardness: number;
  minBlocks: number;
  maxBlocks: number;
  seedDropRate: number;
  blockDropRate: number;
  /** Preset determination filter weight percentage within this Tier's 5 volumes (sum = 100%) */
  filterWeightPct: number;
  description: string;
  colorPrimary: string;
  colorSecondary: string;
  colorAccent: string;
}

export interface MatteragenTierFilterConfig {
  tier: 1 | 2 | 3 | 4 | 5;
  branch: FarmableBranch;
  engineItemId: number;
  minUnits: number;
  maxUnits: number;
  /** Weights for Volume 1..5 summing to 100% */
  volumeWeightsPct: [number, number, number, number, number];
}

export const MATTERAGEN_TIER_FILTER_DEFAULTS: Record<1 | 2 | 3 | 4 | 5, MatteragenTierFilterConfig> = {
  1: { tier: 1, branch: 'botanical', engineItemId: ITEM_IDS.MATTERAGEN_BOTANICAL, minUnits: 1, maxUnits: 4, volumeWeightsPct: [40, 28, 17, 10, 5] },
  2: { tier: 2, branch: 'geomineral', engineItemId: ITEM_IDS.MATTERAGEN_GEOMINERAL, minUnits: 1, maxUnits: 4, volumeWeightsPct: [36, 28, 19, 11, 6] },
  3: { tier: 3, branch: 'luminescent', engineItemId: ITEM_IDS.MATTERAGEN_LUMINESCENT, minUnits: 1, maxUnits: 4, volumeWeightsPct: [32, 27, 21, 13, 7] },
  4: { tier: 4, branch: 'arcane', engineItemId: ITEM_IDS.MATTERAGEN_ARCANE, minUnits: 1, maxUnits: 4, volumeWeightsPct: [28, 26, 22, 15, 9] },
  5: { tier: 5, branch: 'cosmic', engineItemId: ITEM_IDS.MATTERAGEN_COSMIC, minUnits: 1, maxUnits: 4, volumeWeightsPct: [24, 25, 23, 17, 11] },
};

const FUEL_CELL_VOLUME_META: ReadonlyArray<{
  volume: 1 | 2 | 3 | 4 | 5;
  label: string;
  fillPct: number;
  keySuffix: string;
}> = [
  { volume: 1, label: 'Gem Cell I (Micro Core)', fillPct: 20, keySuffix: 'v1' },
  { volume: 2, label: 'Gem Cell II (Refined Shard)', fillPct: 40, keySuffix: 'v2' },
  { volume: 3, label: 'Gem Cell III (Charged Column)', fillPct: 60, keySuffix: 'v3' },
  { volume: 4, label: 'Gem Cell IV (Surge Matrix)', fillPct: 80, keySuffix: 'v4' },
  { volume: 5, label: 'Gem Cell V (Apex Sovereign)', fillPct: 100, keySuffix: 'v5' },
];

const FUEL_CELL_TIER_META: ReadonlyArray<{
  tier: 1 | 2 | 3 | 4 | 5;
  branch: FarmableBranch;
  prefix: string;
  baseId: number;
  hardness: number;
  rarity: ItemRarity;
  gemTiers: [number, number, number, number, number];
  xpBase: number;
  blockDropRate: number;
  colorPrimary: string;
  colorSecondary: string;
  colorAccent: string;
}> = [
  {
    tier: 1,
    branch: 'botanical',
    prefix: 'Botanical',
    baseId: ITEM_IDS.FUELCELL_T1_V1,
    hardness: 3,
    rarity: 'common',
    gemTiers: [2, 4, 6, 9, 13],
    xpBase: 3,
    blockDropRate: 0.14,
    colorPrimary: '#10b981',
    colorSecondary: '#14532d',
    colorAccent: '#4ade80',
  },
  {
    tier: 2,
    branch: 'geomineral',
    prefix: 'Geomineral',
    baseId: ITEM_IDS.FUELCELL_T2_V1,
    hardness: 5,
    rarity: 'uncommon',
    gemTiers: [6, 10, 15, 21, 28],
    xpBase: 6,
    blockDropRate: 0.16,
    colorPrimary: '#f59e0b',
    colorSecondary: '#78350f',
    colorAccent: '#fbbf24',
  },
  {
    tier: 3,
    branch: 'luminescent',
    prefix: 'Luminescent',
    baseId: ITEM_IDS.FUELCELL_T3_V1,
    hardness: 7,
    rarity: 'rare',
    gemTiers: [14, 22, 32, 44, 58],
    xpBase: 11,
    blockDropRate: 0.18,
    colorPrimary: '#0ea5e9',
    colorSecondary: '#0c4a6e',
    colorAccent: '#67e8f9',
  },
  {
    tier: 4,
    branch: 'arcane',
    prefix: 'Arcane',
    baseId: ITEM_IDS.FUELCELL_T4_V1,
    hardness: 9,
    rarity: 'epic',
    gemTiers: [28, 42, 60, 82, 108],
    xpBase: 18,
    blockDropRate: 0.20,
    colorPrimary: '#a855f7',
    colorSecondary: '#581c87',
    colorAccent: '#f0abfc',
  },
  {
    tier: 5,
    branch: 'cosmic',
    prefix: 'Cosmic',
    baseId: ITEM_IDS.FUELCELL_T5_V1,
    hardness: 12,
    rarity: 'epic',
    gemTiers: [56, 82, 116, 158, 210],
    xpBase: 28,
    blockDropRate: 0.22,
    colorPrimary: '#facc15',
    colorSecondary: '#312e81',
    colorAccent: '#ffffff',
  },
];

export const FARMABLE_SPECS: FarmableSpec[] = FUEL_CELL_TIER_META.flatMap((tm) => {
  const filterWeights = MATTERAGEN_TIER_FILTER_DEFAULTS[tm.tier].volumeWeightsPct;
  return FUEL_CELL_VOLUME_META.map((vm, vIdx) => {
    const id = tm.baseId + vIdx;
    const maxGem = tm.gemTiers[vIdx];
    const minGem = Math.max(1, Math.round(maxGem * 0.65));
    return {
      id,
      seedId: 0,
      key: `fuelcell_t${tm.tier}_${vm.keySuffix}`,
      name: `${tm.prefix} ${vm.label}`,
      tier: tm.tier,
      volume: vm.volume,
      branch: tm.branch,
      growthTimeSec: 0,
      gemValue: maxGem,
      minGemDrop: minGem,
      maxGemDrop: maxGem,
      xpValue: tm.xpBase + vIdx * tm.tier,
      hardness: tm.hardness,
      minBlocks: 1,
      maxBlocks: 4,
      seedDropRate: 0,
      blockDropRate: Number((tm.blockDropRate + vIdx * 0.015).toFixed(4)),
      filterWeightPct: filterWeights[vIdx],
      description: `Tier ${tm.tier} ${tm.prefix} cylindrical containment capsule sealing ${vm.fillPct}% pure materialized Raw Gem Energy. Yields ${minGem}–${maxGem} Gems when harvested.`,
      colorPrimary: tm.colorPrimary,
      colorSecondary: tm.colorSecondary,
      colorAccent: tm.colorAccent,
    };
  });
});

export function getFarmableSpec(idOrSeedId: number): FarmableSpec | undefined {
  return FARMABLE_SPECS.find((s) => s.id === idOrSeedId);
}

export function getFarmablesByBranch(branch: FarmableBranch): FarmableSpec[] {
  return FARMABLE_SPECS.filter((s) => s.branch === branch);
}

export function getFarmablesByTier(tier: 1 | 2 | 3 | 4 | 5): FarmableSpec[] {
  return FARMABLE_SPECS.filter((s) => s.tier === tier);
}

export function isFuelCellFarmablock(itemId: number): boolean {
  return itemId >= ITEM_IDS.FUELCELL_T1_V1 && itemId <= ITEM_IDS.FUELCELL_T5_V5;
}

export function isFarmableMiscItem(_itemId: number): boolean {
  return false;
}

export function isFarmableSeed(_seedId: number): boolean {
  return false;
}

export function registerFarmableCatalogEntries(catalog: Record<number, ItemDefinition>): void {
  for (const spec of FARMABLE_SPECS) {
    const rarity: ItemRarity =
      spec.tier === 1
        ? "common"
        : spec.tier === 2
          ? "uncommon"
          : spec.tier === 3
            ? "rare"
            : "epic";
    catalog[spec.id] = {
      id: spec.id,
      key: spec.key,
      name: spec.name,
      description: spec.description,
      category: "farmable",
      farmableTier: spec.tier,
      fuelCellVolume: spec.volume,
      rarity,
      stackLimit: 500,
      collision: "solid",
      breakable: true,
      hardness: spec.hardness,
      placeable: true,
      tradeable: true,
      gemValue: spec.gemValue,
      xpValue: spec.xpValue,
      drops: [{ itemId: spec.id, chance: spec.blockDropRate, minQty: 1, maxQty: 1 }],
      colorPrimary: spec.colorPrimary,
      colorSecondary: spec.colorSecondary,
      colorAccent: spec.colorAccent,
    };
  }
}
