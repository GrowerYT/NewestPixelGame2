import type { FishSizeTier } from "@client/simulation/fishing/config.ts";

// ============================================================================
// 8. FISHER SCORE (Fp) LEADERBOARD ENGINE
//    Pure calculation: Rarity Base x Water Depth Modifier x Fish Size Modifier
// ============================================================================

export type FishingScoreRarity = 'common' | 'uncommon' | 'rare' | 'epic' | 'legendary';
export type FishingWaterDepthTier = 1 | 2 | 3;

/** Baseline Fisher Score (Fp) per caught fish rarity at Depth 1 (Shallow) and default size */
export const FISHING_SCORE_RARITY_BASE_FP: Readonly<Record<FishingScoreRarity, number>> = {
  common: 0.2,
  uncommon: 0.35,
  rare: 0.6,
  epic: 0.85,
  legendary: 1.25,
};

/** Water Depth base modifiers: Depth 1 = 1.00x, Depth 2 = +10% (1.10x), Depth 3 = +25% (1.25x) */
export const FISHING_SCORE_DEPTH_MULTIPLIERS: Readonly<Record<FishingWaterDepthTier, number>> = {
  1: 1.0,
  2: 1.1,
  3: 1.25,
};

/** Caught Fish Size modifiers: Tiny/Small/Medium = 1.00x, Large = +10% (1.10x), Huge = +25% (1.25x) */
export const FISHING_SCORE_SIZE_MULTIPLIERS: Readonly<Record<FishSizeTier, number>> = {
  tiny: 1.0,
  small: 1.0,
  medium: 1.0,
  large: 1.1,
  huge: 1.25,
};

export interface FishingLeaderboardRecord {
  uid: string;
  playerName: string;
  fishingScore: number;
  fishCaught: number;
  updatedAt?: number;
}

export function normalizeFishingWaterDepthTier(depth?: number | null): FishingWaterDepthTier {
  const n = Math.round(Number(depth) || 1);
  if (n >= 3) return 3;
  if (n === 2) return 2;
  return 1;
}

export function roundFishingScoreFp(value: number): number {
  const n = Number(value);
  if (!Number.isFinite(n) || n <= 0) return 0;
  return Math.round(n * 1000) / 1000;
}

/**
 * Calculates exact Fisher Score (Fp) earned for a single successfully caught fish.
 * Formula: rarityBase * depthMultiplier * sizeMultiplier, rounded cleanly to 3 decimals.
 */
export function calculateFishingScoreFp(
  rarity?: string | null,
  waterDepthTier?: number | null,
  sizeTier?: FishSizeTier | null
): number {
  const safeRarity: FishingScoreRarity =
    rarity === 'uncommon' || rarity === 'rare' || rarity === 'epic' || rarity === 'legendary'
      ? rarity
      : 'common';
  const safeDepth = normalizeFishingWaterDepthTier(waterDepthTier);
  const safeSize: FishSizeTier =
    sizeTier === 'tiny' ||
    sizeTier === 'small' ||
    sizeTier === 'medium' ||
    sizeTier === 'large' ||
    sizeTier === 'huge'
      ? sizeTier
      : 'medium';

  const base = FISHING_SCORE_RARITY_BASE_FP[safeRarity];
  const depthMult = FISHING_SCORE_DEPTH_MULTIPLIERS[safeDepth];
  const sizeMult = FISHING_SCORE_SIZE_MULTIPLIERS[safeSize];
  return roundFishingScoreFp(base * depthMult * sizeMult);
}

/** Safely accumulates Fisher Score (Fp) without floating-point drift. */
export function addFishingScoreFp(currentScore: number | undefined | null, deltaFp: number): number {
  const cur = Number.isFinite(Number(currentScore)) ? Math.max(0, Number(currentScore)) : 0;
  const delta = Number.isFinite(Number(deltaFp)) ? Math.max(0, Number(deltaFp)) : 0;
  return roundFishingScoreFp(cur + delta);
}

/** Formats a numeric Fisher Score cleanly for tabular alignment (2 to 3 decimal places). */
export function formatFishingScoreNumber(score: number | undefined | null): string {
  const safe = roundFishingScoreFp(Number(score) || 0);
  return safe.toLocaleString('en-US', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 3,
  });
}

/** Ranks leaderboard entries highest-to-lowest by Fishing Score, then fishCaught, then name. */
export function sortFishingLeaderboardEntries<T extends FishingLeaderboardRecord>(entries: T[]): T[] {
  return [...entries].sort((a, b) => {
    const scoreDiff = roundFishingScoreFp(b.fishingScore) - roundFishingScoreFp(a.fishingScore);
    if (Math.abs(scoreDiff) > 0.0001) return scoreDiff;
    const countDiff = (b.fishCaught || 0) - (a.fishCaught || 0);
    if (countDiff !== 0) return countDiff;
    return a.playerName.localeCompare(b.playerName);
  });
}


