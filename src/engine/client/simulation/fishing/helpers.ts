import { getItemDef, ITEM_IDS } from "@data/items/index.ts";
import { PLAYER_HEIGHT, PLAYER_WIDTH, TILE_SIZE } from "@data/constants/index.ts";
import type { WorldState } from "@bridge/sharedContracts.ts";
import { ensureFluidArrays } from "@bridge/sharedContracts.ts";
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
  FISHING_CAST_MAX_RANGE_TILES,
  FISHING_MINIGAME_CONFIG,
  handlingQualityLevelToTier,
  roundTo4Decimals,
  type DepthWaitLimit,
  type FishingFishRarity,
  type FishingMinigameConfig,
  type FishingModifiers,
  type FishSizeTier,
  type RodHandlingQualityLevel,
  type RodHandlingTier,
  type RodInstanceStats,
} from "@client/simulation/fishing/config.ts";
import {
  DEFAULT_FISHING_BAITS,
  DEFAULT_FISHING_DEPTHS,
  DEFAULT_FISHING_RODS,
  DEFAULT_FISHING_SYSTEM_CONFIG,
  normalizeSpeciesPercentages,
  type DepthSizeChances,
  type FishingBaitProfile,
  type FishingDepthConfig,
  type FishingFishSpecies,
  type FishingRodProfile,
  type FishingSystemConfig,
} from "@client/simulation/fishing/data.ts";

// ============================================================================
// 4. LOOKUP HELPERS & PURE ECOLOGY / WATER TYPE / WEIGHT MATH
// ============================================================================

export const ALL_FISHING_BAIT_IDS: ReadonlySet<number> = new Set(
  DEFAULT_FISHING_BAITS.map((b) => b.itemId)
);

export const ALL_FISHING_FISH_IDS: ReadonlySet<number> = new Set(
  DEFAULT_FISHING_DEPTHS.flatMap((d) => d.species.map((s) => s.itemId))
);

export const ALL_FISHING_ROD_IDS: ReadonlySet<number> = new Set([
  ...DEFAULT_FISHING_RODS.map((r) => r.itemId),
  ITEM_IDS.COMPETITIVE_FISHING_ROD,
  ITEM_IDS.REINFORCED_STRONGMAN_ROD,
  ITEM_IDS.UNIVERSAL_MASTER_ROD,
]);

export function isFishingBaitItem(itemId: number): boolean {
  return ALL_FISHING_BAIT_IDS.has(itemId);
}

export function isBaitItem(itemId: number): boolean {
  return ALL_FISHING_BAIT_IDS.has(itemId);
}

export function isFishingFishItem(itemId: number): boolean {
  return ALL_FISHING_FISH_IDS.has(itemId);
}

export function isFishItem(itemId: number): boolean {
  return ALL_FISHING_FISH_IDS.has(itemId);
}

export function isFishingRodItem(itemId: number): boolean {
  return ALL_FISHING_ROD_IDS.has(itemId);
}

export function getRodProfile(
  itemId: number,
  config: FishingSystemConfig = DEFAULT_FISHING_SYSTEM_CONFIG
): FishingRodProfile | null {
  const direct = config.rods.find((r) => r.itemId === itemId);
  if (direct) return direct;
  // Map legacy rod IDs (138..140) to the 3 water-tier rods (1..3)
  if (itemId === ITEM_IDS.COMPETITIVE_FISHING_ROD) return config.rods[0] ?? null;
  if (itemId === ITEM_IDS.REINFORCED_STRONGMAN_ROD) return config.rods[1] ?? null;
  if (itemId === ITEM_IDS.UNIVERSAL_MASTER_ROD) return config.rods[2] ?? null;
  return null;
}

export function getBaitProfile(
  itemId: number,
  config: FishingSystemConfig = DEFAULT_FISHING_SYSTEM_CONFIG
): FishingBaitProfile | null {
  return config.baits.find((b) => b.itemId === itemId) ?? null;
}

export function getFishSpeciesProfile(
  itemId: number,
  config: FishingSystemConfig = DEFAULT_FISHING_SYSTEM_CONFIG
): FishingFishSpecies | null {
  for (const d of config.depths) {
    const found = d.species.find((s) => s.itemId === itemId);
    if (found) return found;
  }
  return null;
}

export function getDepthConfig(
  depth: number,
  config: FishingSystemConfig = DEFAULT_FISHING_SYSTEM_CONFIG
): FishingDepthConfig {
  const clamped = Math.max(1, Math.min(3, Math.round(depth || 1)));
  return config.depths.find((d) => d.depth === clamped) ?? config.depths[0];
}

export interface WaterColumnMeasurement {
  isWaterSurface: boolean;
  fluidType: 0 | 1 | 2;
  /** Water tier index (1 = Shallow Water, 2 = Ocean Water, 3 = Darkdepth Water) */
  waterColumnTiles: number;
  /** Water tier pool (1 = Shallow Water, 2 = Ocean Water, 3 = Darkdepth Water) */
  poolDepth: number;
  /** Connected water tile count for bite_wait_rate modulation */
  connectedArea: number;
}

/**
 * Checks whether (tx, ty) is a valid unoccupied liquid surface tile and resolves its Water Type Pool:
 * - Depth is meaningless; the Water Type Block determines the catch pool:
 *   - 1 = Shallow Water (ITEM_IDS.WATER_SOURCE / fluidType 1)
 *   - 2 = Ocean Water (ITEM_IDS.OCEAN_WATER / fluidType 3)
 *   - 3 = Darkdepth Water (ITEM_IDS.DARKDEPTH_WATER / fluidType 4)
 * - Acid (ITEM_IDS.ACID_SOURCE / fluidType 2) returns fluidType: 2 (non-fishable hazard).
 */
export function measureWaterColumnDepth(
  world: WorldState,
  tx: number,
  ty: number,
  maxScan = 320
): WaterColumnMeasurement {
  const w = world.width || 100;
  const h = world.height || 60;
  if (tx < 0 || tx >= w || ty < 0 || ty >= h) {
    return { isWaterSurface: false, fluidType: 0, waterColumnTiles: 0, poolDepth: 0, connectedArea: 0 };
  }

  const { fluidType, fluidLevel } = ensureFluidArrays(world);
  const classifyTile = (x: number, y: number): { kind: 0 | 1 | 2; waterTier: 0 | 1 | 2 | 3 } => {
    if (x < 0 || x >= w || y < 0 || y >= h) return { kind: 0, waterTier: 0 };
    const idx = y * w + x;
    const fg = world.fg[idx];
    const ft = fluidType[idx];
    const fl = fluidLevel[idx];
    if (fg === ITEM_IDS.DARKDEPTH_WATER || (ft === 4 && fl > 0)) {
      return { kind: 1, waterTier: 3 };
    }
    if (fg === ITEM_IDS.OCEAN_WATER || (ft === 3 && fl > 0)) {
      return { kind: 1, waterTier: 2 };
    }
    if (fg === ITEM_IDS.WATER_SOURCE || (ft === 1 && fl > 0)) {
      return { kind: 1, waterTier: 1 };
    }
    if (fg === ITEM_IDS.ACID_SOURCE || (ft === 2 && fl > 0)) {
      return { kind: 2, waterTier: 0 };
    }
    return { kind: 0, waterTier: 0 };
  };

  const target = classifyTile(tx, ty);
  if (target.kind === 0) {
    return { isWaterSurface: false, fluidType: 0, waterColumnTiles: 0, poolDepth: 0, connectedArea: 0 };
  }

  // Surface check: tile directly above must not be liquid and must not be a solid blocking tile
  const above = ty > 0 ? classifyTile(tx, ty - 1) : { kind: 0 as const, waterTier: 0 as const };
  const aboveFgId = ty > 0 ? world.fg[(ty - 1) * w + tx] : 0;
  const aboveSolid = aboveFgId !== 0 && getItemDef(aboveFgId)?.collision === 'solid';
  const isSurface = above.kind === 0 && !aboveSolid;

  // Bounded BFS for connected liquid area of the same water tier
  const startIdx = ty * w + tx;
  const visited = new Set<number>([startIdx]);
  const queue: Array<[number, number]> = [[tx, ty]];
  while (queue.length > 0 && visited.size < maxScan) {
    const [cx, cy] = queue.shift()!;
    const neighbors: Array<[number, number]> = [
      [cx - 1, cy],
      [cx + 1, cy],
      [cx, cy - 1],
      [cx, cy + 1],
    ];
    for (const [nx, ny] of neighbors) {
      if (nx < 0 || nx >= w || ny < 0 || ny >= h) continue;
      const nIdx = ny * w + nx;
      if (visited.has(nIdx)) continue;
      const nCell = classifyTile(nx, ny);
      if (nCell.kind === target.kind && (target.kind === 2 || nCell.waterTier === target.waterTier)) {
        visited.add(nIdx);
        queue.push([nx, ny]);
      }
    }
  }

  const poolDepth = target.kind === 1 ? target.waterTier : 1;
  return {
    isWaterSurface: isSurface,
    fluidType: target.kind,
    waterColumnTiles: poolDepth,
    poolDepth,
    connectedArea: visited.size,
  };
}

/**
 * Resolves the active water tier for a cast.
 * Higher-tier rods can fish in lower-tier water (`rodMaxDepth >= waterTier`),
 * and the catch pool is always determined by the water block type (`waterTier`).
 */
export function computeAutoFloaterDepth(waterColumnTiles: number, rodMaxDepth: number): number {
  const waterTier = Math.max(1, Math.min(3, Math.floor(waterColumnTiles || 1)));
  const rodCap = Math.max(1, Math.min(3, Math.floor(rodMaxDepth || 1)));
  return Math.min(waterTier, rodCap);
}

/**
 * Bait depth attenuation: every depth step away from intendedDepth (both shallower and deeper)
 * reduces bait modifier effectiveness by a factor of falloffFactor (default 0.5 = half per step).
 */
export function computeBaitDepthFalloff(
  effectiveDepth: number,
  intendedDepth: number,
  falloffFactor = 0.5
): number {
  const dist = Math.abs(Math.round(effectiveDepth) - Math.round(intendedDepth));
  const clampedFalloff = Math.max(0.05, Math.min(1, falloffFactor));
  return Math.pow(clampedFalloff, dist);
}

/**
 * Applies the bait's effective Exotic Filter modifier (already depth-attenuated) to a depth's
 * species list, boosting rarer (lower base-chance) species while keeping total strictly 100%.
 */
export function computeAdjustedSpeciesChances(
  species: FishingFishSpecies[],
  effectiveExoticFilter: number
): Array<{ species: FishingFishSpecies; chancePct: number }> {
  const normalized = normalizeSpeciesPercentages(species);
  if (normalized.length <= 1 || effectiveExoticFilter <= 0) {
    return normalized.map((s) => ({ species: s, chancePct: s.biteChancePct }));
  }

  const boost = Math.max(0, Math.min(1.5, effectiveExoticFilter));
  // Sort indices from most common (0) to rarest (n-1)
  const sorted = [...normalized].sort((a, b) => b.biteChancePct - a.biteChancePct);
  const maxPct = sorted[0].biteChancePct;
  const minPct = sorted[sorted.length - 1].biteChancePct;
  const span = Math.max(0.001, maxPct - minPct);

  // Rarer species (closer to minPct) receive higher relative weight multiplier; common species attenuate slightly
  const rawWeights = normalized.map((s) => {
    const rarityRank01 = (maxPct - s.biteChancePct) / span; // 0 for most common, 1 for rarest
    const multiplier = 1 + boost * (rarityRank01 * 1.45 - 0.35);
    return Math.max(0.5, s.biteChancePct * Math.max(0.25, multiplier));
  });

  const weightSum = rawWeights.reduce((acc, w) => acc + w, 0);
  let accPct = 0;
  return normalized.map((s, idx) => {
    if (idx === normalized.length - 1) {
      return { species: s, chancePct: Math.max(0, Number((100 - accPct).toFixed(4))) };
    }
    const pct = Number(((rawWeights[idx] / weightSum) * 100).toFixed(4));
    accPct += pct;
    return { species: s, chancePct: pct };
  });
}

export function rollSpeciesForDepth(
  depthConfig: FishingDepthConfig,
  effectiveExoticFilter: number,
  rng: () => number = Math.random
): FishingFishSpecies {
  const adjusted = computeAdjustedSpeciesChances(depthConfig.species, effectiveExoticFilter);
  const roll = Math.max(0, Math.min(0.9999999, rng())) * 100;
  let cursor = 0;
  for (const entry of adjusted) {
    cursor += entry.chancePct;
    if (roll <= cursor) return entry.species;
  }
  return adjusted[adjusted.length - 1].species;
}

const SIZE_TIER_ORDER: FishSizeTier[] = ['tiny', 'small', 'medium', 'large', 'huge'];

export const FISH_SIZE_LABELS: Record<FishSizeTier, string> = {
  tiny: 'Tiny',
  small: 'Small',
  medium: 'Medium',
  large: 'Large',
  huge: 'Huge',
};

/**
 * 5 visual scale states for fish textures (all fit cleanly inside slot & modal containers).
 */
export const FISH_VISUAL_SIZE_SCALES: Record<FishSizeTier, number> = {
  tiny: 0.56,
  small: 0.68,
  medium: 0.80,
  large: 0.92,
  huge: 1.00,
};

export function getFishVisualScale(sizeTier?: FishSizeTier | null): number {
  if (!sizeTier) return FISH_VISUAL_SIZE_SCALES.medium;
  return FISH_VISUAL_SIZE_SCALES[sizeTier] ?? FISH_VISUAL_SIZE_SCALES.medium;
}

export function getFishSizeLabel(sizeTier?: FishSizeTier | null): string {
  if (!sizeTier) return FISH_SIZE_LABELS.medium;
  return FISH_SIZE_LABELS[sizeTier] ?? FISH_SIZE_LABELS.medium;
}

/**
 * Formats the Successful Catch display title strictly as:
 *   `<Species Name> (<Size Label>) <0.00kg>`
 * e.g. `Bluegill (Large) 0.85kg`
 */
export function formatFishCatchTitle(
  name: string,
  sizeTier?: FishSizeTier | null,
  weightGrams?: number | null
): string {
  const label = getFishSizeLabel(sizeTier);
  const weight = formatFishWeight(weightGrams);
  return `${name} (${label}) ${weight}`;
}

export interface SpeciesWeightRange {
  tier: FishSizeTier;
  label: string;
  minGrams: number;
  maxGrams: number;
}

/**
 * Returns the 5 species-specific gram ranges (`tiny`, `small`, `medium`, `large`, `huge`)
 * partitioning a species' custom `[minWeightGrams, maxWeightGrams]` scale.
 * Heavier trophy species use a slightly steeper top-heavy curve than small panfish.
 */
export function getSpeciesWeightRanges(
  species: FishingFishSpecies
): Record<FishSizeTier, SpeciesWeightRange> {
  const minG = Math.max(1, Math.round(species.minWeightGrams));
  const maxG = Math.max(minG + 4, Math.round(species.maxWeightGrams));
  const span = maxG - minG;
  // Species-specific skew exponent based on weight ratio & depth (1.00 for small panfish -> ~1.22 for giant apex fish)
  const weightRatio = maxG / Math.max(1, minG);
  const skew = Math.max(0.95, Math.min(1.24, 0.94 + Math.log10(Math.max(2, weightRatio)) * 0.14 + (species.depth - 1) * 0.02));
  const cutFracs = [0, 0.20, 0.42, 0.68, 0.88, 1.0].map((f) => Math.pow(f, skew));

  const bounds = cutFracs.map((f, idx) => {
    if (idx === 0) return minG;
    if (idx === cutFracs.length - 1) return maxG;
    return Math.max(minG, Math.min(maxG, Math.round(minG + span * f)));
  });

  // Guarantee strictly monotonic non-overlapping ranges across all 5 tiers
  for (let i = 1; i < bounds.length - 1; i++) {
    if (bounds[i] <= bounds[i - 1]) {
      bounds[i] = Math.min(maxG - (bounds.length - 1 - i), bounds[i - 1] + 1);
    }
  }

  return {
    tiny: { tier: 'tiny', label: 'Tiny', minGrams: bounds[0], maxGrams: bounds[1] },
    small: { tier: 'small', label: 'Small', minGrams: bounds[1] + 1, maxGrams: bounds[2] },
    medium: { tier: 'medium', label: 'Medium', minGrams: bounds[2] + 1, maxGrams: bounds[3] },
    large: { tier: 'large', label: 'Large', minGrams: bounds[3] + 1, maxGrams: bounds[4] },
    huge: { tier: 'huge', label: 'Huge', minGrams: bounds[4] + 1, maxGrams: bounds[5] },
  };
}

/**
 * Classifies an exact gram weight into its species-specific size tier (`tiny` .. `huge`).
 */
export function getFishSizeTierForWeight(
  species: FishingFishSpecies,
  weightGrams: number
): FishSizeTier {
  const ranges = getSpeciesWeightRanges(species);
  const w = Math.round(weightGrams);
  if (w <= ranges.tiny.maxGrams) return 'tiny';
  if (w <= ranges.small.maxGrams) return 'small';
  if (w <= ranges.medium.maxGrams) return 'medium';
  if (w <= ranges.large.maxGrams) return 'large';
  return 'huge';
}

/**
 * Computes species-specific size difficulty multipliers for catching a fish.
 * Larger sizes are strictly harder to catch, and species with higher base difficulty,
 * deeper habitats, or heavier top-end weights escalate more steeply across Tiny -> Huge.
 */
export function computeSpeciesSizeDifficultyMultiplier(
  species: FishingFishSpecies | null | undefined,
  sizeTier?: FishSizeTier | null
): { moveSpeedMult: number; runProbMult: number; dampingPenalty: number } {
  const tierIdx = sizeTier ? SIZE_TIER_ORDER.indexOf(sizeTier) : 2;
  const centeredStep = (tierIdx >= 0 ? tierIdx : 2) - 2; // -2 (tiny), -1 (small), 0 (medium), +1 (large), +2 (huge)
  const spDifficulty = species?.difficulty ?? 1.0;
  const spDepth = species?.depth ?? 1;
  const weightSpanFactor = species
    ? Math.min(1.5, Math.log10(Math.max(10, species.maxWeightGrams)) / 3.2)
    : 0.7;

  // Species-specific sensitivity slope: gentle for small D1 panfish (~0.06/step), steep for D5-D6 apex fish (~0.17/step)
  const speciesSlope = 0.045 + spDifficulty * 0.036 + (spDepth - 1) * 0.011 + weightSpanFactor * 0.018;
  const moveSpeedMult = Math.max(0.72, Math.min(1.55, 1 + centeredStep * speciesSlope));
  const runProbMult = Math.max(0.65, Math.min(1.70, 1 + centeredStep * (speciesSlope * 1.25)));
  const dampingPenalty = Math.max(0.78, Math.min(1.18, 1 - centeredStep * (speciesSlope * 0.45)));

  return {
    moveSpeedMult: Number(moveSpeedMult.toFixed(3)),
    runProbMult: Number(runProbMult.toFixed(3)),
    dampingPenalty: Number(dampingPenalty.toFixed(3)),
  };
}

/**
 * Rolls a fish's size tier and exact gram weight within its species' custom 5-tier weight ranges.
 * effectiveBigFishMagnet shifts probability mass upward from tiny/small into large/huge.
 */
export function rollFishWeightAndTier(
  species: FishingFishSpecies,
  sizeChances: DepthSizeChances,
  effectiveBigFishMagnet: number,
  rng: () => number = Math.random
): { weightGrams: number; sizeTier: FishSizeTier } {
  const boost = Math.max(0, Math.min(1.5, effectiveBigFishMagnet));
  const raw: Record<FishSizeTier, number> = {
    tiny: Math.max(0.5, sizeChances.tiny * Math.max(0.25, 1 - boost * 0.55)),
    small: Math.max(0.5, sizeChances.small * Math.max(0.35, 1 - boost * 0.30)),
    medium: Math.max(0.5, sizeChances.medium * (1 + boost * 0.08)),
    large: Math.max(0.5, sizeChances.large * (1 + boost * 0.75)),
    huge: Math.max(0.5, sizeChances.huge * (1 + boost * 1.35)),
  };
  const total = SIZE_TIER_ORDER.reduce((sum, t) => sum + raw[t], 0);
  const r = Math.max(0, Math.min(0.9999999, rng())) * total;
  let cursor = 0;
  let chosenTier: FishSizeTier = 'medium';
  for (const tier of SIZE_TIER_ORDER) {
    cursor += raw[tier];
    if (r <= cursor) {
      chosenTier = tier;
      break;
    }
  }
  const range = getSpeciesWeightRanges(species)[chosenTier];
  const innerT = Math.max(0, Math.min(1, rng()));
  const weightGrams = Math.max(
    range.minGrams,
    Math.min(range.maxGrams, Math.round(range.minGrams + (range.maxGrams - range.minGrams) * innerT))
  );
  return { weightGrams, sizeTier: chosenTier };
}

/**
 * Validates that (tx, ty) is a surface water tile within <= 2 blocks (Chebyshev grid distance)
 * of the player's standing anchor tile. Shared identically by client targeting and server cast validation.
 */
export function isWithinFishingCastRange(
  player: { x: number; y: number; width?: number; height?: number },
  tx: number,
  ty: number,
  maxRangeTiles = FISHING_CAST_MAX_RANGE_TILES
): boolean {
  const pw = player.width ?? PLAYER_WIDTH;
  const ph = player.height ?? PLAYER_HEIGHT;
  const anchorTx = Math.floor((player.x + pw * 0.5) / TILE_SIZE);
  const anchorTy = Math.floor((player.y + ph - 1) / TILE_SIZE);
  return Math.abs(tx - anchorTx) <= maxRangeTiles && Math.abs(ty - anchorTy) <= maxRangeTiles;
}

export type FishSizeCode = 'XS' | 'S' | 'M' | 'L' | 'XL';

export interface FishSizeBadgeSpec {
  code: FishSizeCode;
  tier: FishSizeTier;
  rank: number;
  textColor: string;
  bgColor: string;
  borderColor: string;
  badgeClass: string;
}

const FISH_SIZE_BADGE_MAP: Record<FishSizeTier, FishSizeBadgeSpec> = {
  tiny: {
    code: 'XS',
    tier: 'tiny',
    rank: 1,
    textColor: '#cbd5e1',
    bgColor: '#1e293b',
    borderColor: '#64748b',
    badgeClass: 'bg-[#1e293b]/95 border-[#64748b]/80 text-[#cbd5e1]',
  },
  small: {
    code: 'S',
    tier: 'small',
    rank: 2,
    textColor: '#7dd3fc',
    bgColor: '#0c2748',
    borderColor: '#38bdf8',
    badgeClass: 'bg-[#0c2748]/95 border-[#38bdf8]/80 text-[#7dd3fc]',
  },
  medium: {
    code: 'M',
    tier: 'medium',
    rank: 3,
    textColor: '#6ee7b7',
    bgColor: '#062c22',
    borderColor: '#34d399',
    badgeClass: 'bg-[#062c22]/95 border-[#34d399]/80 text-[#6ee7b7]',
  },
  large: {
    code: 'L',
    tier: 'large',
    rank: 4,
    textColor: '#fde047',
    bgColor: '#3b2506',
    borderColor: '#f5b942',
    badgeClass: 'bg-[#3b2506]/95 border-[#f5b942]/85 text-[#fde047]',
  },
  huge: {
    code: 'XL',
    tier: 'huge',
    rank: 5,
    textColor: '#f9a8d4',
    bgColor: '#3b0724',
    borderColor: '#f472b6',
    badgeClass: 'bg-[#3b0724]/95 border-[#f472b6]/85 text-[#f9a8d4]',
  },
};

export function normalizeFishSizeTier(sizeTier?: FishSizeTier | null): FishSizeTier {
  if (sizeTier === 'tiny' || sizeTier === 'small' || sizeTier === 'medium' || sizeTier === 'large' || sizeTier === 'huge') {
    return sizeTier;
  }
  return 'medium';
}

export function getFishSizeCode(sizeTier?: FishSizeTier | null): FishSizeCode {
  return FISH_SIZE_BADGE_MAP[normalizeFishSizeTier(sizeTier)].code;
}

export function getFishSizeRank(sizeTier?: FishSizeTier | null): number {
  return FISH_SIZE_BADGE_MAP[normalizeFishSizeTier(sizeTier)].rank;
}

export function getFishSizeBadgeSpec(sizeTier?: FishSizeTier | null): FishSizeBadgeSpec {
  return FISH_SIZE_BADGE_MAP[normalizeFishSizeTier(sizeTier)];
}

/**
 * Formats a fish weight strictly in kilograms with 2 decimal places (e.g., 0.42kg, 14.65kg).
 * Never displays grams directly.
 */
export function formatFishWeight(grams: number | undefined | null): string {
  const g = Math.max(1, Math.round(Number(grams) || 0));
  const kg = g / 1000;
  return `${kg.toFixed(2)}kg`;
}

/**
 * Formats a fish weight precisely in kilograms with 3 decimal places (X.xxxkg, e.g., 0.420kg, 14.650kg)
 * for high-precision Catch Card display.
 */
export function formatFishWeightPrecise(grams: number | undefined | null): string {
  const g = Math.max(1, Math.round(Number(grams) || 0));
  const kg = g / 1000;
  return `${kg.toFixed(3)}kg`;
}

/**
 * Appraises a caught fish's gem value based on its species base value and rolled weight percentile.
 */
export function appraiseFishGemValue(species: FishingFishSpecies, weightGrams: number): number {
  const span = Math.max(1, species.maxWeightGrams - species.minWeightGrams);
  const frac = Math.max(0, Math.min(1, (weightGrams - species.minWeightGrams) / span));
  return Math.max(1, Math.round(species.gemValue * (0.75 + frac * 1.15)));
}

/**
 * Resolves an individual caught fish slot's unique Gem catch value from its stored fishGemValue
 * or deterministically from its species and weightGrams.
 */
export function getIndividualFishGemValue(
  itemId: number,
  weightGrams?: number,
  storedGemValue?: number,
  config: FishingSystemConfig = DEFAULT_FISHING_SYSTEM_CONFIG
): number {
  if (typeof storedGemValue === 'number' && Number.isFinite(storedGemValue) && storedGemValue > 0) {
    return Math.round(storedGemValue);
  }
  const species = getFishSpeciesProfile(itemId, config);
  if (!species) return 10;
  const effectiveWeight =
    typeof weightGrams === 'number' && weightGrams > 0
      ? weightGrams
      : Math.round((species.minWeightGrams + species.maxWeightGrams) / 2);
  return appraiseFishGemValue(species, effectiveWeight);
}

/**
 * Resolves the effective 3 canonical rod attributes for a specific rod instance,
 * supporting future per-item-instance stat overrides without sharing upgrades across rods of the same type.
 */
export function resolveEffectiveRodAttributes(
  rod: FishingRodProfile,
  rodStats?: RodInstanceStats | null
): { reelStrength: number; damagePower: number; lineTensionCapacity: number } {
  const reelStrength = Math.max(
    0.0001,
    Number.isFinite(Number(rodStats?.reelStrength)) && Number(rodStats?.reelStrength) > 0
      ? Number(rodStats!.reelStrength)
      : Number(rod.reelStrength) || 18
  );
  const damagePower = Math.max(
    0.0001,
    Number.isFinite(Number(rodStats?.damagePower)) && Number(rodStats?.damagePower) > 0
      ? Number(rodStats!.damagePower)
      : Number(rod.damagePower) || 28
  );
  const lineTensionCapacity = Math.max(
    0.0001,
    Number.isFinite(Number(rodStats?.lineTensionCapacity)) && Number(rodStats?.lineTensionCapacity) > 0
      ? Number(rodStats!.lineTensionCapacity)
      : Number(rod.lineTensionCapacity) || 100
  );
  return {
    reelStrength: roundTo4Decimals(reelStrength),
    damagePower: roundTo4Decimals(damagePower),
    lineTensionCapacity: roundTo4Decimals(lineTensionCapacity),
  };
}

/**
 * Computes Fish Maximum Stamina from species Base Stamina, Rarity modifier,
 * existing 5-category Size modifier, and Depth stamina configuration.
 */
export function computeFishMaxStamina(params: {
  species?: FishingFishSpecies | null;
  rarity?: FishingFishRarity | null;
  sizeTier?: FishSizeTier | null;
  depthConfig?: FishingDepthConfig | null;
  config?: FishingMinigameConfig;
}): number {
  const cfg = params.config ?? FISHING_MINIGAME_CONFIG;
  const baseStamina = Math.max(0.0001, Number(params.species?.baseStamina) || 60);
  const rarity: FishingFishRarity = params.rarity ?? params.species?.rarity ?? 'common';
  const sizeTier: FishSizeTier = normalizeFishSizeTier(params.sizeTier);
  const rarityMult = cfg.rarity_stamina_multipliers?.[rarity] ?? DEFAULT_RARITY_STAMINA_MULTIPLIERS[rarity];
  const sizeMult = cfg.size_stamina_multipliers?.[sizeTier] ?? DEFAULT_SIZE_STAMINA_MULTIPLIERS[sizeTier];
  const depthMult = Math.max(0.0001, Number(params.depthConfig?.staminaMultiplier) || 1.0);
  return roundTo4Decimals(Math.max(0.0001, baseStamina * rarityMult * sizeMult * depthMult));
}

/**
 * Computes Fish Line Tension depletion rate (units/sec) when outside the Drag Box past its grace period.
 * Influenced by species Base Line Tension Depletion Rate (configured per fish for its Depth),
 * Fish Rarity, and existing 5-category Fish Size.
 * Does NOT apply a universal Depth multiplier or Rod Line Tension Capacity resistance.
 */
export function computeFishLineTensionDepletionRate(params: {
  species?: FishingFishSpecies | null;
  rarity?: FishingFishRarity | null;
  sizeTier?: FishSizeTier | null;
  config?: FishingMinigameConfig;
}): number {
  const cfg = params.config ?? FISHING_MINIGAME_CONFIG;
  const baseRate = Math.max(0.0001, Number(params.species?.baseLineTensionDepletion) || 12);
  const rarity: FishingFishRarity = params.rarity ?? params.species?.rarity ?? 'common';
  const sizeTier: FishSizeTier = normalizeFishSizeTier(params.sizeTier);
  const rarityMult =
    cfg.rarity_line_tension_multipliers?.[rarity] ?? DEFAULT_RARITY_LINE_TENSION_MULTIPLIERS[rarity];
  const sizeMult =
    cfg.size_line_tension_multipliers?.[sizeTier] ?? DEFAULT_SIZE_LINE_TENSION_MULTIPLIERS[sizeTier];
  return roundTo4Decimals(Math.max(0.0001, baseRate * rarityMult * sizeMult));
}

/**
 * Rolls a randomized hidden Daze duration strictly within the Depth's [dazeMinSec, dazeMaxSec] range,
 * shortened by Fish Rarity within that range. Fish size category does NOT influence Daze duration.
 */
export function rollFishDazeDurationSec(params: {
  dazeMinSec: number;
  dazeMaxSec: number;
  rarity?: FishingFishRarity | null;
  config?: FishingMinigameConfig;
  rng?: () => number;
}): number {
  const cfg = params.config ?? FISHING_MINIGAME_CONFIG;
  const rng = params.rng ?? Math.random;
  const minSec = Math.max(0.1, Number(params.dazeMinSec) || 2.5);
  const maxSec = Math.max(minSec + 0.0001, Number(params.dazeMaxSec) || minSec + 2.0);
  const rarity: FishingFishRarity = params.rarity ?? 'common';
  const factor = Math.max(
    0.0001,
    Math.min(1.0, cfg.daze_rarity_duration_factors?.[rarity] ?? DEFAULT_DAZE_RARITY_DURATION_FACTORS[rarity])
  );
  const span = maxSec - minSec;
  // Rarer fish shift their randomized band smoothly toward dazeMinSec while always staying strictly within [minSec, maxSec]
  const bandMin = minSec + span * Math.max(0, factor - 0.45) * 0.55;
  const bandMax = minSec + span * Math.max(0.18, factor);
  const lo = Math.max(minSec, Math.min(maxSec, bandMin));
  const hi = Math.max(lo, Math.min(maxSec, bandMax));
  const u = Math.max(0, Math.min(1, rng()));
  const rolled = lo + (hi - lo) * u;
  return roundTo4Decimals(Math.max(minSec, Math.min(maxSec, rolled)));
}

/**
 * Computes the external FishingModifiers struct connecting Rods (including 5-level Handling Quality
 * and the 3 canonical attributes: Reel Strength, Damage Power, Line Tension Capacity),
 * Baits, Pool Area, Depth configuration, and Species cleanly into FishingMinigameController.
 *
 * Rules enforced:
 * - Active Tracking movement speed, burst intensity, and unpredictability scale with Rarity + Depth (NOT fish size).
 * - Maximum Fish Stamina scales with species Base Stamina + Rarity + Size + Depth.
 * - Line Tension depletion scales with species Base Depletion + Rarity + Size (no universal Depth multiplier, no Rod capacity resistance).
 * - Reeler damage per rotation is solely determined by Rod Damage Power (unaffected by Rarity/Size/Depth).
 */
export function buildFishingModifiers(params: {
  rod: FishingRodProfile;
  rodUpgradeLevel?: 1 | 2 | 3;
  /** Individual rod Handling Quality level (1..5); fresh rods start at 1. */
  rodHandlingQuality?: RodHandlingQualityLevel;
  /** Optional per-item-instance stat overrides (future Station Block module compatibility) */
  rodStats?: RodInstanceStats | null;
  bait: FishingBaitProfile;
  effectiveDepth: number;
  connectedArea: number;
  species?: FishingFishSpecies | null;
  sizeTier?: FishSizeTier;
  depthConfig?: FishingDepthConfig | null;
  config?: FishingMinigameConfig;
  pullingMultiplierByUpgrade?: [number, number, number];
}): FishingModifiers {
  const cfg = params.config ?? FISHING_MINIGAME_CONFIG;
  const upgIdx = Math.max(0, Math.min(2, (params.rodUpgradeLevel ?? 1) - 1));
  const upgMult = params.pullingMultiplierByUpgrade?.[upgIdx] ?? (upgIdx === 0 ? 1 : upgIdx === 1 ? 1.18 : 1.36);

  const effectiveHandlingTier: RodHandlingTier =
    typeof params.rodHandlingQuality === 'number'
      ? handlingQualityLevelToTier(params.rodHandlingQuality)
      : params.rod.handlingTier;

  const resolvedDepthCfg =
    params.depthConfig ??
    DEFAULT_FISHING_DEPTHS.find((d) => d.depth === Math.max(1, Math.min(3, Math.round(params.effectiveDepth || 1)))) ??
    DEFAULT_FISHING_DEPTHS[0];

  const falloff = computeBaitDepthFalloff(
    params.effectiveDepth,
    params.bait.intendedDepth,
    params.bait.depthFalloffFactor
  );
  const areaBonus = Math.min(0.45, Math.sqrt(Math.max(1, params.connectedArea)) * 0.04);
  const baitMatchBonus = falloff * (params.bait.pairRank === 2 ? 0.25 : 0.12);

  // Higher Reeler Reflex = smoother, less erratic fish movement without flattening depth/rarity progression
  const reflexDampen = Math.max(0.62, Math.min(1.25, 1.18 - params.rod.reelerReflex * 0.28));
  const speciesDiff = params.species?.difficulty ?? 1.0;
  const rarity: FishingFishRarity = params.species?.rarity ?? 'common';

  // Active Tracking movement difficulty: driven by Rarity & Depth (Size does NOT influence movement difficulty!)
  const raritySpeedMult =
    cfg.rarity_movement_speed_multipliers?.[rarity] ?? DEFAULT_RARITY_MOVEMENT_SPEED_MULTIPLIERS[rarity];
  const rarityBurstMult =
    cfg.rarity_movement_burst_multipliers?.[rarity] ?? DEFAULT_RARITY_MOVEMENT_BURST_MULTIPLIERS[rarity];
  const rarityUnpredictMult =
    cfg.rarity_movement_unpredictability_multipliers?.[rarity] ??
    DEFAULT_RARITY_MOVEMENT_UNPREDICTABILITY_MULTIPLIERS[rarity];

  const depthSpeedMult = Math.max(0.3, Number(resolvedDepthCfg.movementSpeedMultiplier) || 1.0);
  const depthBurstMult = Math.max(0.3, Number(resolvedDepthCfg.movementBurstMultiplier) || 1.0);
  const depthUnpredictMult = Math.max(0.3, Number(resolvedDepthCfg.movementUnpredictabilityMultiplier) || 1.0);

  // Rod Drag Strength damping (independent of fish size)
  const effectiveDrag = params.rod.dragStrength * (1 + (upgMult - 1) * 0.35);

  // 5-Level Rod Handling Quality directly governs target zone width, sideways maneuvering speed, and reeling speed
  const baseZoneWidth = cfg.handling_tier_zone_widths[effectiveHandlingTier] ?? 0.27;
  const zoneWidth = Math.max(0.16, Math.min(0.54, baseZoneWidth + upgIdx * 0.015));

  const handlingReticleMult =
    cfg.handling_tier_reticle_speed_multipliers?.[effectiveHandlingTier] ?? 1.0;
  const handlingReelingMult =
    cfg.handling_tier_reeling_speed_multipliers?.[effectiveHandlingTier] ?? 1.0;

  const rodPowerFactor = 0.94 + (params.rod.rodType - 1) * 0.03;
  const reticleSpeedMult = Math.max(0.55, Math.min(2.2, handlingReticleMult * rodPowerFactor));
  const progressFillRate = Math.max(
    0.55,
    Math.min(3.2, (0.76 + effectiveDrag * 0.36) * handlingReelingMult)
  );

  const baseFishSpeed = Math.max(0.45, speciesDiff * reflexDampen * raritySpeedMult);
  const baseRunProb = Math.max(
    0.35,
    (params.species?.fishRunBias ?? 1.0) * rarityBurstMult * (1.08 - params.rod.reelerReflex * 0.14)
  );
  const movementUnpredictability = Math.max(
    0.4,
    Math.min(3.0, rarityUnpredictMult * depthUnpredictMult)
  );

  const rodAttrs = resolveEffectiveRodAttributes(params.rod, params.rodStats);
  const fishMaxStamina = computeFishMaxStamina({
    species: params.species,
    rarity,
    sizeTier: params.sizeTier,
    depthConfig: resolvedDepthCfg,
    config: cfg,
  });
  const fishLineTensionDepletion = computeFishLineTensionDepletionRate({
    species: params.species,
    rarity,
    sizeTier: params.sizeTier,
    config: cfg,
  });

  return {
    target_zone_width: Number(zoneWidth.toFixed(4)),
    reticle_speed_multiplier: Number(reticleSpeedMult.toFixed(3)),
    fish_resistance_damping: Number(Math.max(0.55, Math.min(2.6, effectiveDrag)).toFixed(3)),
    progress_fill_rate: Number(progressFillRate.toFixed(3)),
    fish_move_speed: Number(Math.min(2.35, baseFishSpeed * depthSpeedMult).toFixed(3)),
    fish_run_probability: Number(Math.min(3.0, baseRunProb * depthBurstMult).toFixed(3)),
    fish_movement_unpredictability: Number(movementUnpredictability.toFixed(3)),
    strike_window_duration: Number(
      Math.max(1.2, cfg.base_strike_window_sec + (params.rod.reelerReflex - 0.45) * 0.35).toFixed(2)
    ),
    bite_wait_rate: Number(Math.max(0.6, Math.min(3.0, 1 + areaBonus + baitMatchBonus)).toFixed(3)),
    small_bite_sensitivity: Number(Math.max(0.1, Math.min(1.0, 0.5 + params.rod.reelerReflex * 0.25)).toFixed(3)),
    prevent_lure_stolen: params.rod.rodType === 6 && upgIdx >= 2,

    rod_reel_strength: rodAttrs.reelStrength,
    rod_damage_power: rodAttrs.damagePower,
    rod_line_tension_capacity: rodAttrs.lineTensionCapacity,
    fish_max_stamina: fishMaxStamina,
    fish_max_health: roundTo4Decimals(Math.max(0.0001, Number(cfg.base_fish_health) || 100)),
    fish_line_tension_depletion_rate: fishLineTensionDepletion,
    fish_rarity: rarity,
    fish_daze_min_sec: roundTo4Decimals(resolvedDepthCfg.dazeMinSec),
    fish_daze_max_sec: roundTo4Decimals(resolvedDepthCfg.dazeMaxSec),
  };
}

export function getDepthWaitLimits(
  config: FishingMinigameConfig,
  effectiveDepth = 1
): DepthWaitLimit {
  const depthKey = Math.max(1, Math.min(6, Math.round(effectiveDepth || 1))) as 1 | 2 | 3 | 4 | 5 | 6;
  const preset =
    config.depth_wait_limits_sec?.[depthKey] ?? DEFAULT_DEPTH_WAIT_LIMITS_SEC[depthKey];
  const minSec = Math.max(1, Number(preset?.minSec) || DEFAULT_DEPTH_WAIT_LIMITS_SEC[depthKey].minSec);
  const maxSec = Math.max(minSec + 0.5, Number(preset?.maxSec) || DEFAULT_DEPTH_WAIT_LIMITS_SEC[depthKey].maxSec);
  return { minSec, maxSec };
}

/**
 * Rolls a random bite waiting time strictly within the preset [minSec, maxSec] limits for the cast depth.
 * Deeper depths have strictly longer preset waiting ranges. Bait match & pool size gently bias the roll
 * inside the preset interval without ever breaking below minSec or above maxSec.
 */
export function rollBiteWaitSeconds(
  config: FishingMinigameConfig,
  modifiers: FishingModifiers,
  effectiveDepth = 1,
  rng: () => number = Math.random
): number {
  const { minSec, maxSec } = getDepthWaitLimits(config, effectiveDepth);
  const rate = Math.max(0.7, Math.min(2.2, modifiers.bite_wait_rate || 1));
  const sens = Math.max(0, Math.min(1, modifiers.small_bite_sensitivity || 0.5));
  // Exponent > 1 slightly favors the lower half of [minSec, maxSec] when bait/pool rate is strong, while remaining 100% random inside [minSec, maxSec]
  const skewExp = Math.max(0.8, Math.min(1.85, 0.92 + (rate - 1) * 0.45 + sens * 0.12));
  const rawU = Math.max(0, Math.min(0.999999, rng()));
  const biasedU = Math.pow(rawU, skewExp);
  const rolled = minSec + (maxSec - minSec) * biasedU;
  return Number(Math.max(minSec, Math.min(maxSec, rolled)).toFixed(2));
}
