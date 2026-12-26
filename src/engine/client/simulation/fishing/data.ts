import { ITEM_IDS } from "@data/items/index.ts";
import {
  clampRodHandlingQuality,
  DEFAULT_DAZE_RARITY_DURATION_FACTORS,
  DEFAULT_DEPTH_WAIT_LIMITS_SEC,
  DEFAULT_RARITY_LINE_TENSION_MULTIPLIERS,
  DEFAULT_RARITY_MOVEMENT_BURST_MULTIPLIERS,
  DEFAULT_RARITY_MOVEMENT_SPEED_MULTIPLIERS,
  DEFAULT_RARITY_MOVEMENT_UNPREDICTABILITY_MULTIPLIERS,
  DEFAULT_RARITY_STAMINA_MULTIPLIERS,
  DEFAULT_SIZE_LINE_TENSION_MULTIPLIERS,
  DEFAULT_SIZE_STAMINA_MULTIPLIERS,
  FISHING_MINIGAME_CONFIG,
  handlingQualityLevelToTier,
  roundTo4Decimals,
  type DepthWaitLimitsByDepth,
  type FishingFishRarity,
  type FishingMinigameConfig,
  type FishSizeTier,
  type LureStolenTrigger,
  type RodHandlingQualityLevel,
  type RodHandlingTier,
} from "@client/simulation/fishing/config.ts";

/**
 * Normalizes an array of positive species bite percentages so they sum strictly to 100.0%.
 */
export function normalizeSpeciesPercentages(
  species: FishingFishSpecies[]
): FishingFishSpecies[] {
  if (species.length === 0) return [];
  const total = species.reduce((sum, s) => sum + Math.max(0, Number(s.biteChancePct) || 0), 0);
  if (total <= 0) {
    const even = Number((100 / species.length).toFixed(2));
    return species.map((s, idx) => ({
      ...s,
      biteChancePct: idx === species.length - 1 ? Number((100 - even * (species.length - 1)).toFixed(2)) : even,
    }));
  }
  let running = 0;
  return species.map((s, idx) => {
    if (idx === species.length - 1) {
      return { ...s, biteChancePct: Math.max(0, Number((100 - running).toFixed(2))) };
    }
    const pct = Number(((Math.max(0, Number(s.biteChancePct) || 0) / total) * 100).toFixed(2));
    running += pct;
    return { ...s, biteChancePct: pct };
  });
}

// ============================================================================
// 3. RODS (3 CANONICAL WATER TIERS), BAITS/LURES (12), DEPTHS (D1-D3) & 27 FISH
// ============================================================================

export interface FishingRodProfile {
  rodType: 1 | 2 | 3 | 4 | 5 | 6;
  itemId: number;
  name: string;
  maxDepth: 1 | 2 | 3 | 4 | 5 | 6;
  /** Higher Reeler Reflex = smoother, less sharp/quick fish movement (0.2..2.0) */
  reelerReflex: number;
  /** Higher Drag Strength = stronger resistance damping (0.4..2.5) */
  dragStrength: number;
  handlingTier: RodHandlingTier;
  /** Default Reel Strength: stamina depletion speed (stamina/sec) while fish is inside Drag Box */
  reelStrength: number;
  /** Default Damage Power: base Fish Health damage per full 360° counterclockwise Reeler rotation */
  damagePower: number;
  /** Default Line Tension Capacity: maximum Line Tension (capacity only; does not alter depletion rate) */
  lineTensionCapacity: number;
}

export interface FishingBaitProfile {
  itemId: number;
  key: string;
  name: string;
  intendedDepth: 1 | 2 | 3 | 4 | 5 | 6;
  /** 1 = standard tier bait, 2 = upgraded pair bait */
  pairRank: 1 | 2;
  /** Bonus shift toward larger weight percentiles [0..1] */
  bigFishMagnet: number;
  /** Bonus shift toward rarer species within the depth [0..1] */
  exoticFilter: number;
  /** Factor multiplied per depth step away from intendedDepth (default 0.5 = halves per step) */
  depthFalloffFactor: number;
  gemPrice: number;
}

export interface FishingFishSpecies {
  itemId: number;
  key: string;
  name: string;
  depth: 1 | 2 | 3 | 4 | 5 | 6;
  /** Bite probability percentage within its water pool (all species in a pool sum to 100%) */
  biteChancePct: number;
  /** Realistic minimum weight in grams */
  minWeightGrams: number;
  /** Realistic maximum weight in grams */
  maxWeightGrams: number;
  /** Base horizontal fight agility (0.5..2.5) */
  difficulty: number;
  /** Multiplier for Fish Run surge frequency (0.4..2.5) */
  fishRunBias: number;
  /** Species-specific Base Stamina before rarity, size-category, and Depth stamina multipliers */
  baseStamina: number;
  /** Species-specific Base Line Tension Depletion Rate (units/sec) before rarity & size-category modifiers */
  baseLineTensionDepletion: number;
  /** Base gem appraisal value (scales with rolled weight) */
  gemValue: number;
  xpValue: number;
  rarity: FishingFishRarity;
  description: string;
  colorPrimary: string;
  colorSecondary: string;
  colorAccent: string;
}

export interface DepthSizeChances {
  tiny: number;
  small: number;
  medium: number;
  large: number;
  huge: number;
}

export interface FishingDepthConfig {
  depth: 1 | 2 | 3 | 4 | 5 | 6;
  label: string;
  /** Preset size-tier percentages for this water pool (sum to 100) */
  sizeChances: DepthSizeChances;
  /** Depth contribution multiplier to Fish Maximum Stamina (does NOT directly alter stamina depletion rate) */
  staminaMultiplier: number;
  /** Minimum Daze / Reeler duration in seconds for fish in this Depth */
  dazeMinSec: number;
  /** Maximum Daze / Reeler duration in seconds for fish in this Depth */
  dazeMaxSec: number;
  /** Depth Active Tracking movement speed multiplier (combined with Rarity; independent of size) */
  movementSpeedMultiplier: number;
  /** Depth Active Tracking burst intensity/aggressiveness multiplier (combined with Rarity; independent of size) */
  movementBurstMultiplier: number;
  /** Depth Active Tracking movement unpredictability multiplier (combined with Rarity; independent of size) */
  movementUnpredictabilityMultiplier: number;
  /** Species native to this water pool (biteChancePct sums to 100%) */
  species: FishingFishSpecies[];
}

export interface FishingSystemConfig {
  rods: FishingRodProfile[];
  baits: FishingBaitProfile[];
  depths: FishingDepthConfig[];
  minigame: FishingMinigameConfig;
}

export const DEFAULT_FISHING_RODS: FishingRodProfile[] = [
  {
    rodType: 1,
    itemId: ITEM_IDS.TOY_OF_A_ROD,
    name: 'Shallow Water Rod',
    maxDepth: 1,
    reelerReflex: 0.65,
    dragStrength: 0.92,
    handlingTier: 'poor',
    reelStrength: 18,
    damagePower: 28,
    lineTensionCapacity: 100,
  },
  {
    rodType: 2,
    itemId: ITEM_IDS.RUSTY_DUSTY_ROD,
    name: 'Ocean Water Rod',
    maxDepth: 2,
    reelerReflex: 1.05,
    dragStrength: 1.28,
    handlingTier: 'poor',
    reelStrength: 28,
    damagePower: 40,
    lineTensionCapacity: 135,
  },
  {
    rodType: 3,
    itemId: ITEM_IDS.HOBBYIST_FISHING_ROD,
    name: 'Darkdepth Water Rod',
    maxDepth: 3,
    reelerReflex: 1.55,
    dragStrength: 1.68,
    handlingTier: 'poor',
    reelStrength: 40,
    damagePower: 54,
    lineTensionCapacity: 175,
  },
];

export const DEFAULT_FISHING_BAITS: FishingBaitProfile[] = [
  // Shallow Water Baits (Tier 1)
  {
    itemId: ITEM_IDS.BAIT_D1_EARTHWORM,
    key: 'bait_d1_earthworm',
    name: 'Earthworm Bait',
    intendedDepth: 1,
    pairRank: 1,
    bigFishMagnet: 0.08,
    exoticFilter: 0.06,
    depthFalloffFactor: 0.5,
    gemPrice: 15,
  },
  {
    itemId: ITEM_IDS.BAIT_D1_GOLDEN_CRICKET,
    key: 'bait_d1_golden_cricket',
    name: 'Golden Cricket Lure',
    intendedDepth: 1,
    pairRank: 2,
    bigFishMagnet: 0.20,
    exoticFilter: 0.16,
    depthFalloffFactor: 0.5,
    gemPrice: 40,
  },
  {
    itemId: ITEM_IDS.BAIT_D2_MINNOW_JIG,
    key: 'bait_d2_minnow_jig',
    name: 'Minnow Jig',
    intendedDepth: 1,
    pairRank: 1,
    bigFishMagnet: 0.14,
    exoticFilter: 0.12,
    depthFalloffFactor: 0.5,
    gemPrice: 30,
  },
  {
    itemId: ITEM_IDS.BAIT_D2_SHIMMER_SPINNER,
    key: 'bait_d2_shimmer_spinner',
    name: 'Shimmer Spinner Lure',
    intendedDepth: 1,
    pairRank: 2,
    bigFishMagnet: 0.28,
    exoticFilter: 0.24,
    depthFalloffFactor: 0.5,
    gemPrice: 75,
  },
  // Ocean Water Baits (Tier 2)
  {
    itemId: ITEM_IDS.BAIT_D3_SAND_SHRIMP,
    key: 'bait_d3_sand_shrimp',
    name: 'Sand Shrimp Bait',
    intendedDepth: 2,
    pairRank: 1,
    bigFishMagnet: 0.16,
    exoticFilter: 0.14,
    depthFalloffFactor: 0.5,
    gemPrice: 55,
  },
  {
    itemId: ITEM_IDS.BAIT_D3_EMERALD_SPOON,
    key: 'bait_d3_emerald_spoon',
    name: 'Emerald Spoon Lure',
    intendedDepth: 2,
    pairRank: 2,
    bigFishMagnet: 0.32,
    exoticFilter: 0.28,
    depthFalloffFactor: 0.5,
    gemPrice: 130,
  },
  {
    itemId: ITEM_IDS.BAIT_D4_SQUID_STRIP,
    key: 'bait_d4_squid_strip',
    name: 'Squid Strip Bait',
    intendedDepth: 2,
    pairRank: 1,
    bigFishMagnet: 0.22,
    exoticFilter: 0.20,
    depthFalloffFactor: 0.5,
    gemPrice: 95,
  },
  {
    itemId: ITEM_IDS.BAIT_D4_LUMINOUS_PLUG,
    key: 'bait_d4_luminous_plug',
    name: 'Luminous Plug Lure',
    intendedDepth: 2,
    pairRank: 2,
    bigFishMagnet: 0.38,
    exoticFilter: 0.34,
    depthFalloffFactor: 0.5,
    gemPrice: 210,
  },
  // Darkdepth Water Baits (Tier 3)
  {
    itemId: ITEM_IDS.BAIT_D5_LANTERN_GRUB,
    key: 'bait_d5_lantern_grub',
    name: 'Lantern Grub Bait',
    intendedDepth: 3,
    pairRank: 1,
    bigFishMagnet: 0.25,
    exoticFilter: 0.22,
    depthFalloffFactor: 0.5,
    gemPrice: 160,
  },
  {
    itemId: ITEM_IDS.BAIT_D5_ABYSSAL_CRANK,
    key: 'bait_d5_abyssal_crank',
    name: 'Abyssal Crank Lure',
    intendedDepth: 3,
    pairRank: 2,
    bigFishMagnet: 0.44,
    exoticFilter: 0.40,
    depthFalloffFactor: 0.5,
    gemPrice: 340,
  },
  {
    itemId: ITEM_IDS.BAIT_D6_VIPERFISH_CHUNK,
    key: 'bait_d6_viperfish_chunk',
    name: 'Viperfish Chunk Bait',
    intendedDepth: 3,
    pairRank: 1,
    bigFishMagnet: 0.30,
    exoticFilter: 0.26,
    depthFalloffFactor: 0.5,
    gemPrice: 260,
  },
  {
    itemId: ITEM_IDS.BAIT_D6_CELESTIAL_LURE,
    key: 'bait_d6_celestial_lure',
    name: 'Celestial Deep-Sea Lure',
    intendedDepth: 3,
    pairRank: 2,
    bigFishMagnet: 0.52,
    exoticFilter: 0.48,
    depthFalloffFactor: 0.5,
    gemPrice: 520,
  },
];

export const DEFAULT_FISHING_DEPTHS: FishingDepthConfig[] = [
  {
    depth: 1,
    label: 'Shallow Water',
    sizeChances: { tiny: 26, small: 34, medium: 24, large: 12, huge: 4 },
    staminaMultiplier: 1.0,
    dazeMinSec: 3.4,
    dazeMaxSec: 5.6,
    movementSpeedMultiplier: 1.0,
    movementBurstMultiplier: 1.0,
    movementUnpredictabilityMultiplier: 1.0,
    // 11 Species: Common x4 (12.5% each = 50%), Uncommon x3 (10% each = 30%), Rare x2 (7.5% each = 15%), Epic x1 (3.5%), Legendary x1 (1.5%)
    species: [
      {
        itemId: 260,
        key: 'fish_bluegill',
        name: 'Bluegill Sunfish',
        depth: 1,
        biteChancePct: 12.5,
        minWeightGrams: 100,
        maxWeightGrams: 900,
        difficulty: 0.65,
        fishRunBias: 0.45,
        baseStamina: 56,
        baseLineTensionDepletion: 10.5,
        gemValue: 8,
        xpValue: 5,
        rarity: 'common',
        description: 'Bright freshwater panfish common in sunlit shallow pools and reeds.',
        colorPrimary: '#3b82f6',
        colorSecondary: '#1e3a8a',
        colorAccent: '#f97316',
      },
      {
        itemId: 261,
        key: 'fish_yellow_perch',
        name: 'Yellow Perch',
        depth: 1,
        biteChancePct: 12.5,
        minWeightGrams: 150,
        maxWeightGrams: 1400,
        difficulty: 0.72,
        fishRunBias: 0.52,
        baseStamina: 60,
        baseLineTensionDepletion: 11.2,
        gemValue: 10,
        xpValue: 6,
        rarity: 'common',
        description: 'Golden-olive banded perch prized along shallow lake shelves.',
        colorPrimary: '#eab308',
        colorSecondary: '#365314',
        colorAccent: '#ef4444',
      },
      {
        itemId: 262,
        key: 'fish_creek_chub',
        name: 'Creek Chub',
        depth: 1,
        biteChancePct: 12.5,
        minWeightGrams: 120,
        maxWeightGrams: 1100,
        difficulty: 0.70,
        fishRunBias: 0.50,
        baseStamina: 58,
        baseLineTensionDepletion: 11.0,
        gemValue: 9,
        xpValue: 6,
        rarity: 'common',
        description: 'Hardy bronze-backed stream minnow thriving in rippling shallow runs.',
        colorPrimary: '#a3e635',
        colorSecondary: '#3f6212',
        colorAccent: '#fef08a',
      },
      {
        itemId: 263,
        key: 'fish_brook_silverside',
        name: 'Brook Silverside',
        depth: 1,
        biteChancePct: 12.5,
        minWeightGrams: 80,
        maxWeightGrams: 650,
        difficulty: 0.68,
        fishRunBias: 0.48,
        baseStamina: 54,
        baseLineTensionDepletion: 10.2,
        gemValue: 8,
        xpValue: 5,
        rarity: 'common',
        description: 'Translucent silver surface darter flashing across sunlit creek beds.',
        colorPrimary: '#38bdf8',
        colorSecondary: '#0369a1',
        colorAccent: '#e0f2fe',
      },
      {
        itemId: 264,
        key: 'fish_rainbow_trout',
        name: 'Rainbow Trout',
        depth: 1,
        biteChancePct: 10.0,
        minWeightGrams: 400,
        maxWeightGrams: 4500,
        difficulty: 0.92,
        fishRunBias: 0.75,
        baseStamina: 68,
        baseLineTensionDepletion: 13.0,
        gemValue: 22,
        xpValue: 11,
        rarity: 'uncommon',
        description: 'Sleek iridescent trout with a crimson lateral stripe that darts in clear streams.',
        colorPrimary: '#94a3b8',
        colorSecondary: '#334155',
        colorAccent: '#f472b6',
      },
      {
        itemId: 265,
        key: 'fish_spotted_bass',
        name: 'Spotted Bass',
        depth: 1,
        biteChancePct: 10.0,
        minWeightGrams: 500,
        maxWeightGrams: 4800,
        difficulty: 0.96,
        fishRunBias: 0.78,
        baseStamina: 72,
        baseLineTensionDepletion: 13.5,
        gemValue: 24,
        xpValue: 12,
        rarity: 'uncommon',
        description: 'Aggressive olive-green sun-water bass marked with diamond lateral spots.',
        colorPrimary: '#22c55e',
        colorSecondary: '#14532d',
        colorAccent: '#fde047',
      },
      {
        itemId: 266,
        key: 'fish_redear_sunfish',
        name: 'Redear Sunfish',
        depth: 1,
        biteChancePct: 10.0,
        minWeightGrams: 250,
        maxWeightGrams: 2200,
        difficulty: 0.88,
        fishRunBias: 0.70,
        baseStamina: 65,
        baseLineTensionDepletion: 12.6,
        gemValue: 20,
        xpValue: 10,
        rarity: 'uncommon',
        description: 'Deep-bodied shellcracker sunfish sporting a bright scarlet gill crescent.',
        colorPrimary: '#f59e0b',
        colorSecondary: '#78350f',
        colorAccent: '#ef4444',
      },
      {
        itemId: 267,
        key: 'fish_northern_pike',
        name: 'Northern Pike',
        depth: 1,
        biteChancePct: 7.5,
        minWeightGrams: 1500,
        maxWeightGrams: 16000,
        difficulty: 1.18,
        fishRunBias: 1.05,
        baseStamina: 80,
        baseLineTensionDepletion: 15.2,
        gemValue: 48,
        xpValue: 20,
        rarity: 'rare',
        description: 'Torpedo-shaped ambush hunter lurking in shallow weedbeds with razor teeth.',
        colorPrimary: '#65a30d',
        colorSecondary: '#1a2e05',
        colorAccent: '#fef9c3',
      },
      {
        itemId: 268,
        key: 'fish_channel_catfish',
        name: 'Channel Catfish',
        depth: 1,
        biteChancePct: 7.5,
        minWeightGrams: 1800,
        maxWeightGrams: 18500,
        difficulty: 1.22,
        fishRunBias: 1.08,
        baseStamina: 84,
        baseLineTensionDepletion: 15.8,
        gemValue: 52,
        xpValue: 22,
        rarity: 'rare',
        description: 'Whiskered bottom-prowler of warm shallows with dogged diving power.',
        colorPrimary: '#64748b',
        colorSecondary: '#1e293b',
        colorAccent: '#cbd5e1',
      },
      {
        itemId: 269,
        key: 'fish_golden_dorado',
        name: 'Golden Dorado',
        depth: 1,
        biteChancePct: 3.5,
        minWeightGrams: 3500,
        maxWeightGrams: 24000,
        difficulty: 1.48,
        fishRunBias: 1.38,
        baseStamina: 92,
        baseLineTensionDepletion: 17.5,
        gemValue: 115,
        xpValue: 38,
        rarity: 'epic',
        description: 'gleaming river king clad in burnished gold scales that leaps violently when hooked.',
        colorPrimary: '#facc15',
        colorSecondary: '#a16207',
        colorAccent: '#fef08a',
      },
      {
        itemId: 270,
        key: 'fish_arapaima_gigas',
        name: 'Arapaima Gigas',
        depth: 1,
        biteChancePct: 1.5,
        minWeightGrams: 18000,
        maxWeightGrams: 160000,
        difficulty: 1.75,
        fishRunBias: 1.62,
        baseStamina: 102,
        baseLineTensionDepletion: 19.5,
        gemValue: 240,
        xpValue: 65,
        rarity: 'legendary',
        description: 'Colossal armor-plated freshwater leviathan rimmed with glowing crimson tail scales.',
        colorPrimary: '#dc2626',
        colorSecondary: '#1e293b',
        colorAccent: '#fca5a5',
      },
    ],
  },
  {
    depth: 2,
    label: 'Ocean Water',
    sizeChances: { tiny: 18, small: 28, medium: 28, large: 17, huge: 9 },
    staminaMultiplier: 1.18,
    dazeMinSec: 2.7,
    dazeMaxSec: 4.6,
    movementSpeedMultiplier: 1.14,
    movementBurstMultiplier: 1.16,
    movementUnpredictabilityMultiplier: 1.15,
    // 9 Species: Common x4 (12.5% each = 50%), Uncommon x2 (15% each = 30%), Rare x1 (15%), Epic x1 (3.5%), Legendary x1 (1.5%)
    species: [
      {
        itemId: 271,
        key: 'fish_atlantic_mackerel',
        name: 'Atlantic Mackerel',
        depth: 2,
        biteChancePct: 12.5,
        minWeightGrams: 250,
        maxWeightGrams: 1800,
        difficulty: 0.92,
        fishRunBias: 0.80,
        baseStamina: 82,
        baseLineTensionDepletion: 16.0,
        gemValue: 18,
        xpValue: 10,
        rarity: 'common',
        description: 'Fast schooling pelagic swimmer marked with metallic blue-green tiger stripes.',
        colorPrimary: '#0ea5e9',
        colorSecondary: '#1e3a5f',
        colorAccent: '#e2e8f0',
      },
      {
        itemId: 272,
        key: 'fish_silver_herring',
        name: 'Silver Herring',
        depth: 2,
        biteChancePct: 12.5,
        minWeightGrams: 180,
        maxWeightGrams: 1100,
        difficulty: 0.88,
        fishRunBias: 0.74,
        baseStamina: 78,
        baseLineTensionDepletion: 15.2,
        gemValue: 16,
        xpValue: 9,
        rarity: 'common',
        description: 'Mirror-scaled oceanic shoal fish glinting beneath rolling cobalt swells.',
        colorPrimary: '#94a3b8',
        colorSecondary: '#1e293b',
        colorAccent: '#f8fafc',
      },
      {
        itemId: 273,
        key: 'fish_pacific_sardine',
        name: 'Pacific Sardine',
        depth: 2,
        biteChancePct: 12.5,
        minWeightGrams: 120,
        maxWeightGrams: 850,
        difficulty: 0.86,
        fishRunBias: 0.72,
        baseStamina: 76,
        baseLineTensionDepletion: 14.8,
        gemValue: 15,
        xpValue: 9,
        rarity: 'common',
        description: 'Compact blue-backed coastal runner with a row of dark flank spots.',
        colorPrimary: '#38bdf8',
        colorSecondary: '#0c4a6e',
        colorAccent: '#bae6fd',
      },
      {
        itemId: 274,
        key: 'fish_blue_runner_jack',
        name: 'Blue Runner Jack',
        depth: 2,
        biteChancePct: 12.5,
        minWeightGrams: 450,
        maxWeightGrams: 3200,
        difficulty: 0.96,
        fishRunBias: 0.84,
        baseStamina: 86,
        baseLineTensionDepletion: 16.8,
        gemValue: 20,
        xpValue: 11,
        rarity: 'common',
        description: 'Hard-fighting coastal jack with scute-armored tail keels and brassy flanks.',
        colorPrimary: '#2563eb',
        colorSecondary: '#1e3a8a',
        colorAccent: '#fde047',
      },
      {
        itemId: 275,
        key: 'fish_red_snapper',
        name: 'Red Snapper',
        depth: 2,
        biteChancePct: 15.0,
        minWeightGrams: 1200,
        maxWeightGrams: 9500,
        difficulty: 1.14,
        fishRunBias: 0.96,
        baseStamina: 96,
        baseLineTensionDepletion: 18.8,
        gemValue: 38,
        xpValue: 16,
        rarity: 'uncommon',
        description: 'Vibrant scarlet reef snapper known for stubborn headshakes near rocky ledges.',
        colorPrimary: '#ef4444',
        colorSecondary: '#991b1b',
        colorAccent: '#fecaca',
      },
      {
        itemId: 276,
        key: 'fish_mahi_mahi',
        name: 'Mahi-Mahi',
        depth: 2,
        biteChancePct: 15.0,
        minWeightGrams: 3000,
        maxWeightGrams: 18000,
        difficulty: 1.24,
        fishRunBias: 1.15,
        baseStamina: 104,
        baseLineTensionDepletion: 20.2,
        gemValue: 48,
        xpValue: 20,
        rarity: 'uncommon',
        description: 'Blazing emerald-and-gold open-water acrobat capable of sudden directional bursts.',
        colorPrimary: '#10b981',
        colorSecondary: '#047857',
        colorAccent: '#fde047',
      },
      {
        itemId: 277,
        key: 'fish_yellowfin_tuna',
        name: 'Yellowfin Tuna',
        depth: 2,
        biteChancePct: 15.0,
        minWeightGrams: 8000,
        maxWeightGrams: 65000,
        difficulty: 1.44,
        fishRunBias: 1.35,
        baseStamina: 116,
        baseLineTensionDepletion: 22.5,
        gemValue: 82,
        xpValue: 28,
        rarity: 'rare',
        description: 'Torpedo-shaped pelagic powerhouse with bright sickle fins and relentless runs.',
        colorPrimary: '#2563eb',
        colorSecondary: '#0f172a',
        colorAccent: '#facc15',
      },
      {
        itemId: 278,
        key: 'fish_swordfish',
        name: 'Swordfish',
        depth: 2,
        biteChancePct: 3.5,
        minWeightGrams: 25000,
        maxWeightGrams: 180000,
        difficulty: 1.68,
        fishRunBias: 1.56,
        baseStamina: 128,
        baseLineTensionDepletion: 24.8,
        gemValue: 165,
        xpValue: 48,
        rarity: 'epic',
        description: 'Apex oceanic billfish that executes scorching cross-bar dashes.',
        colorPrimary: '#38bdf8',
        colorSecondary: '#1e293b',
        colorAccent: '#e0f2fe',
      },
      {
        itemId: 279,
        key: 'fish_blue_marlin',
        name: 'Blue Marlin',
        depth: 2,
        biteChancePct: 1.5,
        minWeightGrams: 45000,
        maxWeightGrams: 380000,
        difficulty: 1.95,
        fishRunBias: 1.80,
        baseStamina: 142,
        baseLineTensionDepletion: 27.5,
        gemValue: 340,
        xpValue: 88,
        rarity: 'legendary',
        description: 'Sovereign cobalt billfish of the open ocean crowned with an electric-blue dorsal sail.',
        colorPrimary: '#1d4ed8',
        colorSecondary: '#172554',
        colorAccent: '#38bdf8',
      },
    ],
  },
  {
    depth: 3,
    label: 'Darkdepth Water',
    sizeChances: { tiny: 12, small: 22, medium: 30, large: 22, huge: 14 },
    staminaMultiplier: 1.38,
    dazeMinSec: 2.1,
    dazeMaxSec: 3.8,
    movementSpeedMultiplier: 1.28,
    movementBurstMultiplier: 1.34,
    movementUnpredictabilityMultiplier: 1.32,
    // 7 Species: Common x2 (25% each = 50%), Uncommon x2 (15% each = 30%), Rare x1 (15%), Epic x1 (3.5%), Legendary x1 (1.5%)
    species: [
      {
        itemId: 280,
        key: 'fish_sablefish',
        name: 'Sablefish',
        depth: 3,
        biteChancePct: 25.0,
        minWeightGrams: 1500,
        maxWeightGrams: 12000,
        difficulty: 1.32,
        fishRunBias: 1.15,
        baseStamina: 112,
        baseLineTensionDepletion: 22.0,
        gemValue: 42,
        xpValue: 18,
        rarity: 'common',
        description: 'Silky charcoal-black trench dweller prized across midnight-zone fisheries.',
        colorPrimary: '#475569',
        colorSecondary: '#0f172a',
        colorAccent: '#94a3b8',
      },
      {
        itemId: 281,
        key: 'fish_fangtooth',
        name: 'Fangtooth',
        depth: 3,
        biteChancePct: 25.0,
        minWeightGrams: 180,
        maxWeightGrams: 950,
        difficulty: 1.38,
        fishRunBias: 1.22,
        baseStamina: 118,
        baseLineTensionDepletion: 23.2,
        gemValue: 46,
        xpValue: 20,
        rarity: 'common',
        description: 'Armored bathypelagic ambush predator sporting oversized needle-sharp fangs.',
        colorPrimary: '#52525b',
        colorSecondary: '#18181b',
        colorAccent: '#fef08a',
      },
      {
        itemId: 282,
        key: 'fish_black_swallower',
        name: 'Black Swallower',
        depth: 3,
        biteChancePct: 15.0,
        minWeightGrams: 220,
        maxWeightGrams: 1400,
        difficulty: 1.56,
        fishRunBias: 1.42,
        baseStamina: 132,
        baseLineTensionDepletion: 25.8,
        gemValue: 78,
        xpValue: 30,
        rarity: 'uncommon',
        description: 'Eerie obsidian hunter of lightless depths with erratic midnight-zone darts.',
        colorPrimary: '#312e81',
        colorSecondary: '#09090b',
        colorAccent: '#a78bfa',
      },
      {
        itemId: 283,
        key: 'fish_blobfish',
        name: 'Blobfish',
        depth: 3,
        biteChancePct: 15.0,
        minWeightGrams: 600,
        maxWeightGrams: 4200,
        difficulty: 1.52,
        fishRunBias: 1.35,
        baseStamina: 128,
        baseLineTensionDepletion: 25.0,
        gemValue: 82,
        xpValue: 32,
        rarity: 'uncommon',
        description: 'Gelatinous high-pressure deep-trench resident drifting just above the sea floor.',
        colorPrimary: '#f9a8d4',
        colorSecondary: '#9d174d',
        colorAccent: '#fdf2f8',
      },
      {
        itemId: 284,
        key: 'fish_deep_sea_anglerfish',
        name: 'Deep-Sea Anglerfish',
        depth: 3,
        biteChancePct: 15.0,
        minWeightGrams: 1200,
        maxWeightGrams: 18000,
        difficulty: 1.76,
        fishRunBias: 1.62,
        baseStamina: 148,
        baseLineTensionDepletion: 28.5,
        gemValue: 140,
        xpValue: 48,
        rarity: 'rare',
        description: 'Bioluminescent abyssal stalker wielding a glowing esca lure in pitch-black water.',
        colorPrimary: '#4c1d95',
        colorSecondary: '#1e1b4b',
        colorAccent: '#38bdf8',
      },
      {
        itemId: 285,
        key: 'fish_vampire_squid',
        name: 'Vampire Squid',
        depth: 3,
        biteChancePct: 3.5,
        minWeightGrams: 800,
        maxWeightGrams: 4500,
        difficulty: 1.96,
        fishRunBias: 1.82,
        baseStamina: 162,
        baseLineTensionDepletion: 31.5,
        gemValue: 260,
        xpValue: 74,
        rarity: 'epic',
        description: 'Velvet-crimson phylogenetic relic flashing bioluminescent photophores during runs.',
        colorPrimary: '#be123c',
        colorSecondary: '#4c0519',
        colorAccent: '#67e8f9',
      },
      {
        itemId: 286,
        key: 'fish_coelacanth',
        name: 'Coelacanth',
        depth: 3,
        biteChancePct: 1.5,
        minWeightGrams: 28000,
        maxWeightGrams: 95000,
        difficulty: 2.22,
        fishRunBias: 2.05,
        baseStamina: 178,
        baseLineTensionDepletion: 34.8,
        gemValue: 520,
        xpValue: 130,
        rarity: 'legendary',
        description: 'Legendary living fossil plated in sapphire cosmoid scales from the deepest abyssal caves.',
        colorPrimary: '#1d4ed8',
        colorSecondary: '#172554',
        colorAccent: '#93c5fd',
      },
    ],
  },
];

export const DEFAULT_FISHING_SYSTEM_CONFIG: FishingSystemConfig = {
  rods: DEFAULT_FISHING_RODS,
  baits: DEFAULT_FISHING_BAITS,
  depths: DEFAULT_FISHING_DEPTHS,
  minigame: {
    ...FISHING_MINIGAME_CONFIG,
    handling_tier_zone_widths: { ...FISHING_MINIGAME_CONFIG.handling_tier_zone_widths },
    handling_tier_reticle_speed_multipliers: { ...FISHING_MINIGAME_CONFIG.handling_tier_reticle_speed_multipliers },
    handling_tier_reeling_speed_multipliers: { ...FISHING_MINIGAME_CONFIG.handling_tier_reeling_speed_multipliers },
    rarity_stamina_multipliers: { ...FISHING_MINIGAME_CONFIG.rarity_stamina_multipliers },
    size_stamina_multipliers: { ...FISHING_MINIGAME_CONFIG.size_stamina_multipliers },
    rarity_line_tension_multipliers: { ...FISHING_MINIGAME_CONFIG.rarity_line_tension_multipliers },
    size_line_tension_multipliers: { ...FISHING_MINIGAME_CONFIG.size_line_tension_multipliers },
    rarity_movement_speed_multipliers: { ...FISHING_MINIGAME_CONFIG.rarity_movement_speed_multipliers },
    rarity_movement_burst_multipliers: { ...FISHING_MINIGAME_CONFIG.rarity_movement_burst_multipliers },
    rarity_movement_unpredictability_multipliers: { ...FISHING_MINIGAME_CONFIG.rarity_movement_unpredictability_multipliers },
    daze_rarity_duration_factors: { ...FISHING_MINIGAME_CONFIG.daze_rarity_duration_factors },
  },
};

export function cloneFishingSystemConfig(cfg: FishingSystemConfig): FishingSystemConfig {
  return JSON.parse(JSON.stringify(cfg)) as FishingSystemConfig;
}

export function cloneDefaultFishingSystem(): FishingSystemConfig {
  return cloneFishingSystemConfig(DEFAULT_FISHING_SYSTEM_CONFIG);
}

function sanitizeRarityMap(
  raw: Partial<Record<FishingFishRarity, number>> | undefined,
  fallback: Record<FishingFishRarity, number>,
  minVal: number,
  maxVal: number
): Record<FishingFishRarity, number> {
  const keys: FishingFishRarity[] = ['common', 'uncommon', 'rare', 'epic', 'legendary'];
  const out = { ...fallback };
  for (const k of keys) {
    const v = Number(raw?.[k]);
    out[k] = Number.isFinite(v) ? Math.max(minVal, Math.min(maxVal, v)) : fallback[k];
  }
  return out;
}

function sanitizeSizeMap(
  raw: Partial<Record<FishSizeTier, number>> | undefined,
  fallback: Record<FishSizeTier, number>,
  minVal: number,
  maxVal: number
): Record<FishSizeTier, number> {
  const keys: FishSizeTier[] = ['tiny', 'small', 'medium', 'large', 'huge'];
  const out = { ...fallback };
  for (const k of keys) {
    const v = Number(raw?.[k]);
    out[k] = Number.isFinite(v) ? roundTo4Decimals(Math.max(minVal, Math.min(maxVal, v))) : fallback[k];
  }
  return out;
}

export function sanitizeFishingSystemConfig(raw?: Partial<FishingSystemConfig> | null): FishingSystemConfig {
  const base = cloneDefaultFishingSystem();
  if (!raw || typeof raw !== 'object') return base;

  const rods = Array.isArray(raw.rods) && raw.rods.length >= 3
    ? base.rods.map((def, i) => {
        const src = raw.rods!.find((r) => r && r.itemId === def.itemId) ?? raw.rods![i];
        if (!src || typeof src !== 'object') return def;
        const handling: RodHandlingTier =
          src.handlingTier === 'poor' ||
          src.handlingTier === 'average' ||
          src.handlingTier === 'good' ||
          src.handlingTier === 'excellent' ||
          src.handlingTier === 'master'
            ? src.handlingTier
            : def.handlingTier;
        return {
          ...def,
          maxDepth: Math.max(1, Math.min(3, Math.round(Number(src.maxDepth) || def.maxDepth))) as 1 | 2 | 3,
          reelerReflex: roundTo4Decimals(Math.max(0.0001, Math.min(10, Number(src.reelerReflex) || def.reelerReflex))),
          dragStrength: roundTo4Decimals(Math.max(0.0001, Math.min(10, Number(src.dragStrength) || def.dragStrength))),
          handlingTier: handling,
          reelStrength: roundTo4Decimals(Math.max(0.0001, Math.min(1000, Number(src.reelStrength) || def.reelStrength))),
          damagePower: roundTo4Decimals(Math.max(0.0001, Math.min(1000, Number(src.damagePower) || def.damagePower))),
          lineTensionCapacity: roundTo4Decimals(
            Math.max(0.0001, Math.min(5000, Number(src.lineTensionCapacity) || def.lineTensionCapacity))
          ),
        };
      })
    : base.rods;

  const baits = Array.isArray(raw.baits) && raw.baits.length === 12
    ? base.baits.map((def, i) => {
        const src = raw.baits!.find((b) => b && b.itemId === def.itemId) ?? raw.baits![i];
        if (!src || typeof src !== 'object') return def;
        return {
          ...def,
          intendedDepth: Math.max(1, Math.min(3, Math.round(Number(src.intendedDepth) || def.intendedDepth))) as 1 | 2 | 3,
          bigFishMagnet: roundTo4Decimals(Math.max(0, Math.min(2, Number(src.bigFishMagnet ?? def.bigFishMagnet)))),
          exoticFilter: roundTo4Decimals(Math.max(0, Math.min(2, Number(src.exoticFilter ?? def.exoticFilter)))),
          depthFalloffFactor: roundTo4Decimals(
            Math.max(0.0001, Math.min(1, Number(src.depthFalloffFactor) || def.depthFalloffFactor))
          ),
          gemPrice: Math.max(1, Math.round(Number(src.gemPrice) || def.gemPrice)),
        };
      })
    : base.baits;

  const depths = Array.isArray(raw.depths) && raw.depths.length === 3
    ? base.depths.map((defDepth) => {
        const srcDepth = raw.depths!.find((d) => d && d.depth === defDepth.depth);
        if (!srcDepth || typeof srcDepth !== 'object') return defDepth;
        const sc = srcDepth.sizeChances ?? defDepth.sizeChances;
        const mergedSpecies = defDepth.species.map((defSp) => {
          const srcSp = Array.isArray(srcDepth.species)
            ? srcDepth.species.find((s) => s && s.itemId === defSp.itemId)
            : undefined;
          if (!srcSp || typeof srcSp !== 'object') return defSp;
          const minW = Math.max(10, Math.round(Number(srcSp.minWeightGrams) || defSp.minWeightGrams));
          const maxW = Math.max(minW, Math.round(Number(srcSp.maxWeightGrams) || defSp.maxWeightGrams));
          return {
            ...defSp,
            biteChancePct: roundTo4Decimals(Math.max(0, Number(srcSp.biteChancePct ?? defSp.biteChancePct))),
            minWeightGrams: minW,
            maxWeightGrams: maxW,
            difficulty: roundTo4Decimals(Math.max(0.0001, Math.min(10, Number(srcSp.difficulty) || defSp.difficulty))),
            fishRunBias: roundTo4Decimals(Math.max(0.0001, Math.min(10, Number(srcSp.fishRunBias) || defSp.fishRunBias))),
            baseStamina: roundTo4Decimals(Math.max(0.0001, Math.min(5000, Number(srcSp.baseStamina) || defSp.baseStamina))),
            baseLineTensionDepletion: roundTo4Decimals(
              Math.max(
                0.0001,
                Math.min(1000, Number(srcSp.baseLineTensionDepletion) || defSp.baseLineTensionDepletion)
              )
            ),
            gemValue: Math.max(1, Math.round(Number(srcSp.gemValue) || defSp.gemValue)),
          };
        });
        const dazeMin = roundTo4Decimals(Math.max(0.1, Math.min(60, Number(srcDepth.dazeMinSec) || defDepth.dazeMinSec)));
        const dazeMax = roundTo4Decimals(
          Math.max(dazeMin + 0.0001, Math.min(90, Number(srcDepth.dazeMaxSec) || defDepth.dazeMaxSec))
        );
        return {
          ...defDepth,
          sizeChances: {
            tiny: roundTo4Decimals(Math.max(0, Number(sc.tiny ?? defDepth.sizeChances.tiny))),
            small: roundTo4Decimals(Math.max(0, Number(sc.small ?? defDepth.sizeChances.small))),
            medium: roundTo4Decimals(Math.max(0, Number(sc.medium ?? defDepth.sizeChances.medium))),
            large: roundTo4Decimals(Math.max(0, Number(sc.large ?? defDepth.sizeChances.large))),
            huge: roundTo4Decimals(Math.max(0, Number(sc.huge ?? defDepth.sizeChances.huge))),
          },
          staminaMultiplier: roundTo4Decimals(
            Math.max(0.0001, Math.min(10, Number(srcDepth.staminaMultiplier) || defDepth.staminaMultiplier))
          ),
          dazeMinSec: dazeMin,
          dazeMaxSec: dazeMax,
          movementSpeedMultiplier: roundTo4Decimals(
            Math.max(
              0.0001,
              Math.min(10, Number(srcDepth.movementSpeedMultiplier) || defDepth.movementSpeedMultiplier)
            )
          ),
          movementBurstMultiplier: roundTo4Decimals(
            Math.max(
              0.0001,
              Math.min(10, Number(srcDepth.movementBurstMultiplier) || defDepth.movementBurstMultiplier)
            )
          ),
          movementUnpredictabilityMultiplier: roundTo4Decimals(
            Math.max(
              0.0001,
              Math.min(10, Number(srcDepth.movementUnpredictabilityMultiplier) || defDepth.movementUnpredictabilityMultiplier)
            )
          ),
          species: normalizeSpeciesPercentages(mergedSpecies),
        };
      })
    : base.depths;

  const mg = raw.minigame && typeof raw.minigame === 'object' ? raw.minigame : base.minigame;
  const hw = mg.handling_tier_zone_widths ?? base.minigame.handling_tier_zone_widths;
  const hrs =
    mg.handling_tier_reticle_speed_multipliers ??
    base.minigame.handling_tier_reticle_speed_multipliers;
  const hrl =
    mg.handling_tier_reeling_speed_multipliers ??
    base.minigame.handling_tier_reeling_speed_multipliers;
  const rawDepthWaits = mg.depth_wait_limits_sec ?? base.minigame.depth_wait_limits_sec;
  const depthWaits = {} as DepthWaitLimitsByDepth;
  for (const d of [1, 2, 3, 4, 5, 6] as const) {
    const defLim = base.minigame.depth_wait_limits_sec[d];
    const srcLim = rawDepthWaits?.[d];
    const minSec = roundTo4Decimals(Math.max(0.1, Math.min(120, Number(srcLim?.minSec) || defLim.minSec)));
    const maxSec = roundTo4Decimals(Math.max(minSec + 0.0001, Math.min(180, Number(srcLim?.maxSec) || defLim.maxSec)));
    depthWaits[d] = { minSec, maxSec };
  }

  return {
    rods,
    baits,
    depths,
    minigame: {
      ...base.minigame,
      ...mg,
      depth_wait_limits_sec: depthWaits,
      handling_tier_zone_widths: {
        poor: roundTo4Decimals(Math.max(0.05, Math.min(0.9, Number(hw.poor) || base.minigame.handling_tier_zone_widths.poor))),
        average: roundTo4Decimals(Math.max(0.05, Math.min(0.9, Number(hw.average) || base.minigame.handling_tier_zone_widths.average))),
        good: roundTo4Decimals(Math.max(0.05, Math.min(0.9, Number(hw.good) || base.minigame.handling_tier_zone_widths.good))),
        excellent: roundTo4Decimals(Math.max(0.05, Math.min(0.9, Number(hw.excellent) || base.minigame.handling_tier_zone_widths.excellent))),
        master: roundTo4Decimals(Math.max(0.05, Math.min(0.9, Number(hw.master) || base.minigame.handling_tier_zone_widths.master))),
      },
      handling_tier_reticle_speed_multipliers: {
        poor: roundTo4Decimals(Math.max(0.1, Math.min(5, Number(hrs.poor) || base.minigame.handling_tier_reticle_speed_multipliers.poor))),
        average: roundTo4Decimals(Math.max(0.1, Math.min(5, Number(hrs.average) || base.minigame.handling_tier_reticle_speed_multipliers.average))),
        good: roundTo4Decimals(Math.max(0.1, Math.min(5, Number(hrs.good) || base.minigame.handling_tier_reticle_speed_multipliers.good))),
        excellent: roundTo4Decimals(Math.max(0.1, Math.min(5, Number(hrs.excellent) || base.minigame.handling_tier_reticle_speed_multipliers.excellent))),
        master: roundTo4Decimals(Math.max(0.1, Math.min(5, Number(hrs.master) || base.minigame.handling_tier_reticle_speed_multipliers.master))),
      },
      handling_tier_reeling_speed_multipliers: {
        poor: roundTo4Decimals(Math.max(0.1, Math.min(5, Number(hrl.poor) || base.minigame.handling_tier_reeling_speed_multipliers.poor))),
        average: roundTo4Decimals(Math.max(0.1, Math.min(5, Number(hrl.average) || base.minigame.handling_tier_reeling_speed_multipliers.average))),
        good: roundTo4Decimals(Math.max(0.1, Math.min(5, Number(hrl.good) || base.minigame.handling_tier_reeling_speed_multipliers.good))),
        excellent: roundTo4Decimals(Math.max(0.1, Math.min(5, Number(hrl.excellent) || base.minigame.handling_tier_reeling_speed_multipliers.excellent))),
        master: roundTo4Decimals(Math.max(0.1, Math.min(5, Number(hrl.master) || base.minigame.handling_tier_reeling_speed_multipliers.master))),
      },
      base_fish_health: roundTo4Decimals(
        Math.max(0.0001, Math.min(10000, Number(mg.base_fish_health) || base.minigame.base_fish_health))
      ),
      stamina_recovery_delay_sec: roundTo4Decimals(
        Math.max(
          0.0001,
          Math.min(30, Number(mg.stamina_recovery_delay_sec ?? base.minigame.stamina_recovery_delay_sec))
        )
      ),
      stamina_recovery_rate_per_sec: roundTo4Decimals(
        Math.max(
          0.0001,
          Math.min(1000, Number(mg.stamina_recovery_rate_per_sec ?? base.minigame.stamina_recovery_rate_per_sec))
        )
      ),
      line_tension_grace_sec: roundTo4Decimals(
        Math.max(
          0.0001,
          Math.min(30, Number(mg.line_tension_grace_sec ?? base.minigame.line_tension_grace_sec))
        )
      ),
      rarity_stamina_multipliers: sanitizeRarityMap(
        mg.rarity_stamina_multipliers,
        base.minigame.rarity_stamina_multipliers,
        0.0001,
        10
      ),
      size_stamina_multipliers: sanitizeSizeMap(
        mg.size_stamina_multipliers,
        base.minigame.size_stamina_multipliers,
        0.0001,
        10
      ),
      rarity_line_tension_multipliers: sanitizeRarityMap(
        mg.rarity_line_tension_multipliers,
        base.minigame.rarity_line_tension_multipliers,
        0.0001,
        10
      ),
      size_line_tension_multipliers: sanitizeSizeMap(
        mg.size_line_tension_multipliers,
        base.minigame.size_line_tension_multipliers,
        0.0001,
        10
      ),
      rarity_movement_speed_multipliers: sanitizeRarityMap(
        mg.rarity_movement_speed_multipliers,
        base.minigame.rarity_movement_speed_multipliers,
        0.0001,
        10
      ),
      rarity_movement_burst_multipliers: sanitizeRarityMap(
        mg.rarity_movement_burst_multipliers,
        base.minigame.rarity_movement_burst_multipliers,
        0.0001,
        10
      ),
      rarity_movement_unpredictability_multipliers: sanitizeRarityMap(
        mg.rarity_movement_unpredictability_multipliers,
        base.minigame.rarity_movement_unpredictability_multipliers,
        0.0001,
        10
      ),
      daze_rarity_duration_factors: sanitizeRarityMap(
        mg.daze_rarity_duration_factors,
        base.minigame.daze_rarity_duration_factors,
        0.0001,
        1.0
      ),
      reeler_base_angular_speed_rad: roundTo4Decimals(
        Math.max(
          0.0001,
          Math.min(50, Number(mg.reeler_base_angular_speed_rad) || base.minigame.reeler_base_angular_speed_rad)
        )
      ),
      reeler_speed_bonus_per_rad: roundTo4Decimals(
        Math.max(
          0,
          Math.min(5, Number(mg.reeler_speed_bonus_per_rad ?? base.minigame.reeler_speed_bonus_per_rad))
        )
      ),
      reeler_speed_multiplier_cap: roundTo4Decimals(
        Math.max(
          1,
          Math.min(10, Number(mg.reeler_speed_multiplier_cap) || base.minigame.reeler_speed_multiplier_cap)
        )
      ),
      reeler_min_radius_ratio: roundTo4Decimals(
        Math.max(
          0.01,
          Math.min(0.85, Number(mg.reeler_min_radius_ratio) || base.minigame.reeler_min_radius_ratio)
        )
      ),
      reeler_max_step_rad: roundTo4Decimals(
        Math.max(
          0.1,
          Math.min(Math.PI * 0.98, Number(mg.reeler_max_step_rad) || base.minigame.reeler_max_step_rad)
        )
      ),
      slow_motion_time_scale: roundTo4Decimals(
        Math.max(
          0.1,
          Math.min(1.0, Number(mg.slow_motion_time_scale ?? base.minigame.slow_motion_time_scale))
        )
      ),
      reeler_max_angular_speed_rad: roundTo4Decimals(
        Math.max(
          1.0,
          Math.min(50.0, Number(mg.reeler_max_angular_speed_rad ?? base.minigame.reeler_max_angular_speed_rad))
        )
      ),
    },
  };
}
