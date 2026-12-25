import { ITEM_IDS, type ItemDefinition, type ItemRarity } from "../catalogIds.ts";

export type CropArchetype = 'root' | 'leafy' | 'bush' | 'vine' | 'stalk' | 'ground';

export interface CropSpec {
  tier: number;
  requiredCropLevel: number;
  archetype: CropArchetype;
  seedId: number;
  blockId: number;
  cropItemId: number;
  keyBase: string;
  name: string;
  rarity: ItemRarity;
  growthTimeSec: number;
  seedAlterbitPrice: number;
  seedGemPrice?: number;
  minYield: number;
  maxYield: number;
  sellAlterbits: number;
  xpValue: number;
  worldXpValue: number;
  colorPrimary: string;
  colorSecondary: string;
  colorAccent: string;
}

export interface FertilizerSpec {
  id: number;
  key: string;
  name: string;
  shortTag: string;
  description: string;
  effectKind: 'speed' | 'yield';
  rarity: ItemRarity;
  cropAlterbitPrice: number;
  effectLabel: string;
  colorPrimary: string;
  colorSecondary: string;
  colorAccent: string;
}

export const FERTILIZER_SPECS: FertilizerSpec[] = [
  {
    id: ITEM_IDS.FERTILIZER_RAPID_BLOOM,
    key: 'fertilizer_rapid_bloom',
    name: 'Rapid-Bloom Fertilizer',
    shortTag: '-50% Grow Time',
    description: 'Nutrient-rich emerald blend. Tap a growing planted crop to cut its remaining growth time in half.',
    effectKind: 'speed',
    rarity: 'uncommon',
    cropAlterbitPrice: 45,
    effectLabel: 'Halves remaining crop growth time',
    colorPrimary: '#10b981',
    colorSecondary: '#065f46',
    colorAccent: '#a7f3d0',
  },
  {
    id: ITEM_IDS.FERTILIZER_BOUNTIFUL,
    key: 'fertilizer_bountiful',
    name: 'Bountiful Harvest Fertilizer',
    shortTag: '+50% Crop Yield',
    description: 'Mineral-enriched amber dressing. Tap a growing planted crop to boost its harvest yield by +50% (+1 minimum bonus produce).',
    effectKind: 'yield',
    rarity: 'rare',
    cropAlterbitPrice: 95,
    effectLabel: '+50% produce yield on harvest',
    colorPrimary: '#f59e0b',
    colorSecondary: '#92400e',
    colorAccent: '#fef08a',
  },
];

export function isFertilizerItem(itemId: number): boolean {
  return (
    itemId === ITEM_IDS.FERTILIZER_RAPID_BLOOM ||
    itemId === ITEM_IDS.FERTILIZER_BOUNTIFUL
  );
}

export function getFertilizerSpec(itemId: number): FertilizerSpec | undefined {
  return FERTILIZER_SPECS.find((f) => f.id === itemId);
}

export const CROP_SPECS: CropSpec[] = [
  {
    tier: 1,
    requiredCropLevel: 1,
    archetype: 'root',
    seedId: ITEM_IDS.CROP_SEED_TURNIP,
    blockId: ITEM_IDS.CROP_BLOCK_TURNIP,
    cropItemId: ITEM_IDS.CROP_TURNIP,
    keyBase: 'turnip',
    name: 'Turnip',
    rarity: 'common',
    growthTimeSec: 45,
    seedAlterbitPrice: 50,
    minYield: 2,
    maxYield: 4,
    sellAlterbits: 20,
    xpValue: 4,
    worldXpValue: 6,
    colorPrimary: '#e879f9',
    colorSecondary: '#7e22ce',
    colorAccent: '#fdf4ff',
  },
  {
    tier: 2,
    requiredCropLevel: 3,
    archetype: 'stalk',
    seedId: ITEM_IDS.CROP_SEED_CHIVE,
    blockId: ITEM_IDS.CROP_BLOCK_CHIVE,
    cropItemId: ITEM_IDS.CROP_CHIVE,
    keyBase: 'chive',
    name: 'Chive',
    rarity: 'common',
    growthTimeSec: 90,
    seedAlterbitPrice: 110,
    minYield: 2,
    maxYield: 4,
    sellAlterbits: 45,
    xpValue: 7,
    worldXpValue: 10,
    colorPrimary: '#4ade80',
    colorSecondary: '#166534',
    colorAccent: '#f0abfc',
  },
  {
    tier: 3,
    requiredCropLevel: 5,
    archetype: 'vine',
    seedId: ITEM_IDS.CROP_SEED_PEA_POD,
    blockId: ITEM_IDS.CROP_BLOCK_PEA_POD,
    cropItemId: ITEM_IDS.CROP_PEA_POD,
    keyBase: 'pea_pod',
    name: 'Pea Pod',
    rarity: 'common',
    growthTimeSec: 150,
    seedAlterbitPrice: 240,
    minYield: 2,
    maxYield: 4,
    sellAlterbits: 99,
    xpValue: 11,
    worldXpValue: 16,
    colorPrimary: '#84cc16',
    colorSecondary: '#3f6212',
    colorAccent: '#ecfccb',
  },
  {
    tier: 4,
    requiredCropLevel: 7,
    archetype: 'root',
    seedId: ITEM_IDS.CROP_SEED_BEET,
    blockId: ITEM_IDS.CROP_BLOCK_BEET,
    cropItemId: ITEM_IDS.CROP_BEET,
    keyBase: 'beet',
    name: 'Red Beet',
    rarity: 'uncommon',
    growthTimeSec: 240,
    seedAlterbitPrice: 500,
    minYield: 3,
    maxYield: 5,
    sellAlterbits: 156,
    xpValue: 15,
    worldXpValue: 22,
    colorPrimary: '#be123c',
    colorSecondary: '#881337',
    colorAccent: '#fda4af',
  },
  {
    tier: 5,
    requiredCropLevel: 9,
    archetype: 'leafy',
    seedId: ITEM_IDS.CROP_SEED_SPINACH,
    blockId: ITEM_IDS.CROP_BLOCK_SPINACH,
    cropItemId: ITEM_IDS.CROP_SPINACH,
    keyBase: 'spinach',
    name: 'Spinach',
    rarity: 'uncommon',
    growthTimeSec: 360,
    seedAlterbitPrice: 1000,
    minYield: 3,
    maxYield: 5,
    sellAlterbits: 315,
    xpValue: 20,
    worldXpValue: 30,
    colorPrimary: '#16a34a',
    colorSecondary: '#14532d',
    colorAccent: '#bbf7d0',
  },
  {
    tier: 6,
    requiredCropLevel: 11,
    archetype: 'root',
    seedId: ITEM_IDS.CROP_SEED_SHALLOT,
    blockId: ITEM_IDS.CROP_BLOCK_SHALLOT,
    cropItemId: ITEM_IDS.CROP_SHALLOT,
    keyBase: 'shallot',
    name: 'Shallot',
    rarity: 'uncommon',
    growthTimeSec: 540,
    seedAlterbitPrice: 2000,
    minYield: 3,
    maxYield: 4,
    sellAlterbits: 730,
    xpValue: 26,
    worldXpValue: 38,
    colorPrimary: '#c084fc',
    colorSecondary: '#6b21a8',
    colorAccent: '#fed7aa',
  },
  {
    tier: 7,
    requiredCropLevel: 12,
    archetype: 'vine',
    seedId: ITEM_IDS.CROP_SEED_GREEN_BEAN,
    blockId: ITEM_IDS.CROP_BLOCK_GREEN_BEAN,
    cropItemId: ITEM_IDS.CROP_GREEN_BEAN,
    keyBase: 'green_bean',
    name: 'Green Bean',
    rarity: 'uncommon',
    growthTimeSec: 750,
    seedAlterbitPrice: 3800,
    minYield: 3,
    maxYield: 5,
    sellAlterbits: 1230,
    xpValue: 33,
    worldXpValue: 48,
    colorPrimary: '#22c55e',
    colorSecondary: '#15803d',
    colorAccent: '#d9f99d',
  },
  {
    tier: 8,
    requiredCropLevel: 14,
    archetype: 'bush',
    seedId: ITEM_IDS.CROP_SEED_OKRA,
    blockId: ITEM_IDS.CROP_BLOCK_OKRA,
    cropItemId: ITEM_IDS.CROP_OKRA,
    keyBase: 'okra',
    name: 'Okra',
    rarity: 'rare',
    growthTimeSec: 1020,
    seedAlterbitPrice: 7200,
    minYield: 2,
    maxYield: 4,
    sellAlterbits: 3140,
    xpValue: 40,
    worldXpValue: 58,
    colorPrimary: '#10b981',
    colorSecondary: '#065f46',
    colorAccent: '#fef08a',
  },
  {
    tier: 9,
    requiredCropLevel: 16,
    archetype: 'bush',
    seedId: ITEM_IDS.CROP_SEED_CAYENNE,
    blockId: ITEM_IDS.CROP_BLOCK_CAYENNE,
    cropItemId: ITEM_IDS.CROP_CAYENNE,
    keyBase: 'cayenne',
    name: 'Cayenne',
    rarity: 'rare',
    growthTimeSec: 1320,
    seedAlterbitPrice: 13000,
    minYield: 3,
    maxYield: 5,
    sellAlterbits: 4300,
    xpValue: 48,
    worldXpValue: 70,
    colorPrimary: '#ef4444',
    colorSecondary: '#991b1b',
    colorAccent: '#fdba74',
  },
  {
    tier: 10,
    requiredCropLevel: 19,
    archetype: 'root',
    seedId: ITEM_IDS.CROP_SEED_GOLD_SPUD,
    blockId: ITEM_IDS.CROP_BLOCK_GOLD_SPUD,
    cropItemId: ITEM_IDS.CROP_GOLD_SPUD,
    keyBase: 'gold_spud',
    name: 'Gold Spud',
    rarity: 'rare',
    growthTimeSec: 1680,
    seedAlterbitPrice: 23000,
    minYield: 2,
    maxYield: 4,
    sellAlterbits: 10250,
    xpValue: 56,
    worldXpValue: 82,
    colorPrimary: '#eab308',
    colorSecondary: '#854d0e',
    colorAccent: '#fef08a',
  },
  {
    tier: 11,
    requiredCropLevel: 22,
    archetype: 'leafy',
    seedId: ITEM_IDS.CROP_SEED_BOK_CHOY,
    blockId: ITEM_IDS.CROP_BLOCK_BOK_CHOY,
    cropItemId: ITEM_IDS.CROP_BOK_CHOY,
    keyBase: 'bok_choy',
    name: 'Bok Choy',
    rarity: 'rare',
    growthTimeSec: 2160,
    seedAlterbitPrice: 40000,
    minYield: 2,
    maxYield: 4,
    sellAlterbits: 18000,
    xpValue: 65,
    worldXpValue: 95,
    colorPrimary: '#34d399',
    colorSecondary: '#047857',
    colorAccent: '#f8fafc',
  },
  {
    tier: 12,
    requiredCropLevel: 24,
    archetype: 'leafy',
    seedId: ITEM_IDS.CROP_SEED_BROCCOLI,
    blockId: ITEM_IDS.CROP_BLOCK_BROCCOLI,
    cropItemId: ITEM_IDS.CROP_BROCCOLI,
    keyBase: 'broccoli',
    name: 'Broccoli',
    rarity: 'epic',
    growthTimeSec: 2700,
    seedAlterbitPrice: 68000,
    minYield: 2,
    maxYield: 4,
    sellAlterbits: 31000,
    xpValue: 75,
    worldXpValue: 110,
    colorPrimary: '#15803d',
    colorSecondary: '#052e16',
    colorAccent: '#a3e635',
  },
  {
    tier: 13,
    requiredCropLevel: 26,
    archetype: 'ground',
    seedId: ITEM_IDS.CROP_SEED_CANTALOUPE,
    blockId: ITEM_IDS.CROP_BLOCK_CANTALOUPE,
    cropItemId: ITEM_IDS.CROP_CANTALOUPE,
    keyBase: 'cantaloupe',
    name: 'Cantaloupe',
    rarity: 'epic',
    growthTimeSec: 3360,
    seedAlterbitPrice: 115000,
    minYield: 3,
    maxYield: 5,
    sellAlterbits: 39700,
    xpValue: 86,
    worldXpValue: 125,
    colorPrimary: '#fb923c',
    colorSecondary: '#c2410c',
    colorAccent: '#fef3c7',
  },
  {
    tier: 14,
    requiredCropLevel: 29,
    archetype: 'stalk',
    seedId: ITEM_IDS.CROP_SEED_LEEK,
    blockId: ITEM_IDS.CROP_BLOCK_LEEK,
    cropItemId: ITEM_IDS.CROP_LEEK,
    keyBase: 'leek',
    name: 'Leek',
    rarity: 'epic',
    growthTimeSec: 4200,
    seedAlterbitPrice: 190000,
    minYield: 2,
    maxYield: 4,
    sellAlterbits: 88500,
    xpValue: 98,
    worldXpValue: 142,
    colorPrimary: '#86efac',
    colorSecondary: '#15803d',
    colorAccent: '#f8fafc',
  },
  {
    tier: 15,
    requiredCropLevel: 31,
    archetype: 'root',
    seedId: ITEM_IDS.CROP_SEED_GINGER,
    blockId: ITEM_IDS.CROP_BLOCK_GINGER,
    cropItemId: ITEM_IDS.CROP_GINGER,
    keyBase: 'ginger',
    name: 'Ginger',
    rarity: 'epic',
    growthTimeSec: 5100,
    seedAlterbitPrice: 310000,
    minYield: 2,
    maxYield: 4,
    sellAlterbits: 146000,
    xpValue: 112,
    worldXpValue: 162,
    colorPrimary: '#d97706',
    colorSecondary: '#78350f',
    colorAccent: '#fde68a',
  },
  {
    tier: 16,
    requiredCropLevel: 33,
    archetype: 'ground',
    seedId: ITEM_IDS.CROP_SEED_BUTTERNUT,
    blockId: ITEM_IDS.CROP_BLOCK_BUTTERNUT,
    cropItemId: ITEM_IDS.CROP_BUTTERNUT,
    keyBase: 'butternut',
    name: 'Butternut',
    rarity: 'epic',
    growthTimeSec: 6300,
    seedAlterbitPrice: 500000,
    minYield: 2,
    maxYield: 3,
    sellAlterbits: 286000,
    xpValue: 128,
    worldXpValue: 185,
    colorPrimary: '#f59e0b',
    colorSecondary: '#b45309',
    colorAccent: '#fef3c7',
  },
  {
    tier: 17,
    requiredCropLevel: 37,
    archetype: 'vine',
    seedId: ITEM_IDS.CROP_SEED_VANILLA,
    blockId: ITEM_IDS.CROP_BLOCK_VANILLA,
    cropItemId: ITEM_IDS.CROP_VANILLA,
    keyBase: 'vanilla',
    name: 'Vanilla',
    rarity: 'legendary',
    growthTimeSec: 7500,
    seedAlterbitPrice: 800000,
    minYield: 2,
    maxYield: 3,
    sellAlterbits: 464000,
    xpValue: 145,
    worldXpValue: 210,
    colorPrimary: '#a16207',
    colorSecondary: '#451a03',
    colorAccent: '#fef9c3',
  },
  {
    tier: 18,
    requiredCropLevel: 40,
    archetype: 'bush',
    seedId: ITEM_IDS.CROP_SEED_PERSIMMON,
    blockId: ITEM_IDS.CROP_BLOCK_PERSIMMON,
    cropItemId: ITEM_IDS.CROP_PERSIMMON,
    keyBase: 'persimmon',
    name: 'Persimmon',
    rarity: 'legendary',
    growthTimeSec: 9000,
    seedAlterbitPrice: 1250000,
    minYield: 2,
    maxYield: 3,
    sellAlterbits: 732000,
    xpValue: 164,
    worldXpValue: 236,
    colorPrimary: '#ea580c',
    colorSecondary: '#9a3412',
    colorAccent: '#fde047',
  },
  {
    tier: 19,
    requiredCropLevel: 42,
    archetype: 'ground',
    seedId: ITEM_IDS.CROP_SEED_MOREL,
    blockId: ITEM_IDS.CROP_BLOCK_MOREL,
    cropItemId: ITEM_IDS.CROP_MOREL,
    keyBase: 'morel',
    name: 'Morel',
    rarity: 'legendary',
    growthTimeSec: 10800,
    seedAlterbitPrice: 1900000,
    minYield: 2,
    maxYield: 4,
    sellAlterbits: 938000,
    xpValue: 185,
    worldXpValue: 265,
    colorPrimary: '#92400e',
    colorSecondary: '#451a03',
    colorAccent: '#fde68a',
  },
  {
    tier: 20,
    requiredCropLevel: 45,
    archetype: 'stalk',
    seedId: ITEM_IDS.CROP_SEED_SAFFRON,
    blockId: ITEM_IDS.CROP_BLOCK_SAFFRON,
    cropItemId: ITEM_IDS.CROP_SAFFRON,
    keyBase: 'saffron',
    name: 'Saffron',
    rarity: 'legendary',
    growthTimeSec: 13500,
    seedAlterbitPrice: 2800000,
    minYield: 1,
    maxYield: 3,
    sellAlterbits: 2100000,
    xpValue: 210,
    worldXpValue: 300,
    colorPrimary: '#a855f7',
    colorSecondary: '#581c87',
    colorAccent: '#f97316',
  },
];

const CROP_SEED_ID_SET = new Set<number>(CROP_SPECS.map((c) => c.seedId));
const CROP_BLOCK_ID_SET = new Set<number>(CROP_SPECS.map((c) => c.blockId));
const CROP_ITEM_ID_SET = new Set<number>(CROP_SPECS.map((c) => c.cropItemId));
const CROP_SPEC_BY_ANY_ID = new Map<number, CropSpec>();
for (const c of CROP_SPECS) {
  CROP_SPEC_BY_ANY_ID.set(c.seedId, c);
  CROP_SPEC_BY_ANY_ID.set(c.blockId, c);
  CROP_SPEC_BY_ANY_ID.set(c.cropItemId, c);
}

export function isCropSeed(itemId: number): boolean {
  return CROP_SEED_ID_SET.has(itemId);
}

export function isCropBlock(itemId: number): boolean {
  return CROP_BLOCK_ID_SET.has(itemId);
}

export function isCropItem(itemId: number): boolean {
  return CROP_ITEM_ID_SET.has(itemId);
}

export function getCropSpec(itemId: number): CropSpec | undefined {
  return CROP_SPEC_BY_ANY_ID.get(itemId);
}

export function getCropTier(itemId: number): number {
  return CROP_SPEC_BY_ANY_ID.get(itemId)?.tier ?? 1;
}

export function registerCropCatalogEntries(catalog: Record<number, ItemDefinition>): void {
  for (const fert of FERTILIZER_SPECS) {
    catalog[fert.id] = {
      id: fert.id,
      key: fert.key,
      name: fert.name,
      description: fert.description,
      category: 'consumable',
      rarity: fert.rarity,
      stackLimit: 500,
      collision: 'none',
      breakable: false,
      hardness: 0,
      placeable: false,
      tradeable: true,
      gemValue: 0,
      xpValue: 0,
      cropAlterbitPrice: fert.cropAlterbitPrice,
      colorPrimary: fert.colorPrimary,
      colorSecondary: fert.colorSecondary,
      colorAccent: fert.colorAccent,
    };
  }
  for (const c of CROP_SPECS) {
  catalog[c.seedId] = {
    id: c.seedId,
    key: `crop_seed_${c.keyBase}`,
    name: `${c.name} Seed`,
    description: `Botanical crop seed from the Farmer's Market. Sow above Plowed Dirt Soil (tilled with Farming Hoe). Harvests ${c.minYield}–${c.maxYield}× ${c.name}.`,
    category: 'seed',
    rarity: c.rarity,
    stackLimit: 200,
    collision: 'none',
    breakable: true,
    hardness: 1,
    placeable: true,
    tradeable: true,
    gemValue: 0,
    xpValue: c.xpValue,
    worldXpValue: c.worldXpValue,
    seedMedium: 'plowed_soil',
    producesTileId: c.blockId,
    growthTimeMs: c.growthTimeSec * 1000,
    cropAlterbitPrice: c.seedAlterbitPrice,
    cropGemPrice: c.seedGemPrice,
    colorPrimary: c.colorPrimary,
    colorSecondary: c.colorSecondary,
    colorAccent: c.colorAccent,
  };

  catalog[c.blockId] = {
    id: c.blockId,
    key: `crop_block_${c.keyBase}`,
    name: `${c.name} Bed`,
    description: `Ripe ${c.name} crop bed yielding ${c.minYield}–${c.maxYield}× ${c.name} produce when harvested.`,
    category: 'foreground',
    rarity: c.rarity,
    stackLimit: 200,
    collision: 'none',
    transparent: true,
    breakable: true,
    hardness: 2,
    placeable: false,
    tradeable: false,
    gemValue: 0,
    xpValue: c.xpValue,
    worldXpValue: c.worldXpValue,
    drops: [{ itemId: c.cropItemId, chance: 1, minQty: c.minYield, maxQty: c.maxYield }],
    colorPrimary: c.colorPrimary,
    colorSecondary: c.colorSecondary,
    colorAccent: c.colorAccent,
  };

  catalog[c.cropItemId] = {
    id: c.cropItemId,
    key: `crop_${c.keyBase}`,
    name: c.name,
    description: `Freshly harvested ${c.name}. Sell at the Farmer's Market in the Hub Marketplace for ${c.sellAlterbits.toLocaleString()} Digibits each.`,
    category: 'material',
    rarity: c.rarity,
    stackLimit: 500,
    collision: 'none',
    breakable: false,
    hardness: 0,
    placeable: false,
    tradeable: true,
    gemValue: 0,
    xpValue: 0,
    cropSellAlterbits: c.sellAlterbits,
    colorPrimary: c.colorPrimary,
    colorSecondary: c.colorSecondary,
    colorAccent: c.colorAccent,
  };
}
}
