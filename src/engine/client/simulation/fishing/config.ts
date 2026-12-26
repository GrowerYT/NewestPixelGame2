import {
  DEFAULT_REELER_MATH_CONFIG,
  DEFAULT_REELER_MAX_ANGULAR_SPEED_RAD,
  formatDecimalPrecision,
  roundTo4Decimals,
} from "@client/simulation/fishing/fishingReelerMath.ts";

export { formatDecimalPrecision, roundTo4Decimals };

// ============================================================================
// 1. TUNABLE MINIGAME CONSTANTS (FISHING_MINIGAME_CONFIG)
//    Zero magic numbers inside update loops — all parameters centralized here.
// ============================================================================

export type RodHandlingTier = 'poor' | 'average' | 'good' | 'excellent' | 'master';
export type RodHandlingQualityLevel = 1 | 2 | 3 | 4 | 5;
export type LureStolenTrigger = 'on_bite' | 'on_hook';
export type FishSizeTier = 'tiny' | 'small' | 'medium' | 'large' | 'huge';
export type FishingFishRarity = 'common' | 'uncommon' | 'rare' | 'epic' | 'legendary';
export type FishArchetypeId = 'cruiser' | 'sprinter' | 'tank' | 'trickster' | 'apex';
export type FishSignatureMoveType =
  | 'current_surge'
  | 'jet_dash'
  | 'deep_dive'
  | 'mirage_feint'
  | 'abyssal_shift';

export interface RodInstanceStats {
  /** Overrides rod's Reel Strength (Stamina depletion speed while fish is inside Drag Box) */
  reelStrength?: number;
  /** Overrides rod's Damage Power (base Fish Health damage per full counterclockwise Reeler rotation) */
  damagePower?: number;
  /** Overrides rod's Line Tension Capacity (maximum Line Tension at encounter start) */
  lineTensionCapacity?: number;
}

export const ROD_HANDLING_TIER_ORDER: ReadonlyArray<RodHandlingTier> = [
  'poor',
  'average',
  'good',
  'excellent',
  'master',
];

export const ROD_HANDLING_TIER_LABELS: Record<RodHandlingTier, string> = {
  poor: 'Lv 1 · Poor',
  average: 'Lv 2 · Average',
  good: 'Lv 3 · Good',
  excellent: 'Lv 4 · Excellent',
  master: 'Lv 5 · Master',
};

export function clampRodHandlingQuality(level?: number | null): RodHandlingQualityLevel {
  const n = Math.round(Number(level) || 1);
  if (n <= 1) return 1;
  if (n === 2) return 2;
  if (n === 3) return 3;
  if (n === 4) return 4;
  return 5;
}

export function handlingQualityLevelToTier(level?: number | null): RodHandlingTier {
  const clamped = clampRodHandlingQuality(level);
  return ROD_HANDLING_TIER_ORDER[clamped - 1];
}

export function handlingTierToQualityLevel(tier?: RodHandlingTier | null): RodHandlingQualityLevel {
  const idx = tier ? ROD_HANDLING_TIER_ORDER.indexOf(tier) : 0;
  return clampRodHandlingQuality(idx >= 0 ? idx + 1 : 1);
}

export const FISHING_CAST_MAX_RANGE_TILES = 2;

export interface DepthWaitLimit {
  minSec: number;
  maxSec: number;
}

export type DepthWaitLimitsByDepth = Record<1 | 2 | 3 | 4 | 5 | 6, DepthWaitLimit>;

export const DEFAULT_DEPTH_WAIT_LIMITS_SEC: DepthWaitLimitsByDepth = {
  1: { minSec: 6, maxSec: 12 },
  2: { minSec: 10, maxSec: 18 },
  3: { minSec: 14, maxSec: 25 },
  4: { minSec: 19, maxSec: 33 },
  5: { minSec: 25, maxSec: 42 },
  6: { minSec: 32, maxSec: 54 },
};

export interface FishingMinigameConfig {
  /** Tunable: minimum base seconds waiting before a bite triggers (Depth 1 fallback) */
  base_wait_min_sec: number;
  /** Tunable: maximum base seconds waiting before a bite triggers (Depth 1 fallback) */
  base_wait_max_sec: number;
  /** Tunable: per-depth preset [minSec, maxSec] waiting limits — deeper depths wait strictly longer */
  depth_wait_limits_sec: DepthWaitLimitsByDepth;
  /** Tunable: base reaction window seconds during STRIKE_WINDOW */
  base_strike_window_sec: number;
  /** Tunable: base probability [0..1] that the fish steals the lure */
  base_lure_stolen_chance: number;
  /** Tunable: when lure steal is evaluated ("on_bite" or "on_hook") */
  lure_stolen_trigger: LureStolenTrigger;
  /** Tunable: legacy initial catch progress ratio (retained for config compatibility) */
  initial_progress_ratio: number;
  /** Tunable: legacy base fill rate (retained for config compatibility) */
  base_fill_rate_per_sec: number;
  /** Tunable: legacy base drain rate (retained for config compatibility) */
  base_drain_rate_per_sec: number;
  /** Tunable: multiplier applied to off-target drain during an active Fish Run */
  fish_run_drain_multiplier: number;
  /** Tunable: multiplier applied to fish dart speed during an active Fish Run */
  fish_run_speed_multiplier: number;
  /** Tunable: duration in seconds of a Fish Run surge */
  fish_run_duration_sec: number;
  /** Tunable: legacy line snap stress seconds (retained for config compatibility) */
  fish_run_line_snap_stress_sec: number;
  /** Tunable: horizontal acceleration applied to the green target zone (track units / s^2) */
  reticle_accel: number;
  /** Tunable: exponential velocity damping per second when Left/Right released */
  reticle_drag: number;
  /** Tunable: max horizontal speed of the green target zone (track units / s) */
  reticle_max_speed: number;
  /** Tunable: normalized [0..1] width of the green target zone per Rod Handling quality tier (1..5) */
  handling_tier_zone_widths: Record<RodHandlingTier, number>;
  /** Tunable: sideways maneuvering speed multiplier per Rod Handling quality tier (1..5) */
  handling_tier_reticle_speed_multipliers: Record<RodHandlingTier, number>;
  /** Tunable: reeling speed multiplier per Rod Handling quality tier (1..5) */
  handling_tier_reeling_speed_multipliers: Record<RodHandlingTier, number>;
  /** Tunable: consume 1 lure/bait immediately on cast start (true per Alteria rule) */
  consume_lure_on_cast_start: boolean;
  /** Tunable: consume 1 lure if player cancels early during WAITING (when not already consumed on cast) */
  consume_lure_on_early_cancel: boolean;
  /** Tunable: consume 1 lure if STRIKE_WINDOW times out without tapping Hook (when not already consumed on cast) */
  consume_lure_on_missed_strike: boolean;
  /** Tunable: probability [0..1] that a bite yields an instant-catch non-fish item instead of a live fish */
  instant_catch_chance: number;

  // --- Two-State Encounter Expansion (Active Tracking Stamina + Daze/Reeler Health + Line Tension) ---
  /** Tunable: baseline Fish Health pool (uniform across species/size/depth; no hidden fish health resistance) */
  base_fish_health: number;
  /** Tunable: delay (seconds) outside Drag Box before Fish Stamina begins recovering */
  stamina_recovery_delay_sec: number;
  /** Tunable: fixed universal Fish Stamina recovery speed (stamina units / sec, identical for all fish/rods/depths) */
  stamina_recovery_rate_per_sec: number;
  /** Tunable: very short grace period (seconds) outside Drag Box before Line Tension begins depleting (separate from Stamina recovery delay) */
  line_tension_grace_sec: number;
  /** Tunable: Rarity multipliers applied to Fish Maximum Stamina */
  rarity_stamina_multipliers: Record<FishingFishRarity, number>;
  /** Tunable: 5-Size-Category multipliers applied to Fish Maximum Stamina */
  size_stamina_multipliers: Record<FishSizeTier, number>;
  /** Tunable: Rarity multipliers applied to Fish Line Tension depletion rate */
  rarity_line_tension_multipliers: Record<FishingFishRarity, number>;
  /** Tunable: 5-Size-Category multipliers applied to Fish Line Tension depletion rate */
  size_line_tension_multipliers: Record<FishSizeTier, number>;
  /** Tunable: Rarity multipliers applied to Active Tracking movement speed */
  rarity_movement_speed_multipliers: Record<FishingFishRarity, number>;
  /** Tunable: Rarity multipliers applied to Active Tracking burst intensity/aggressiveness */
  rarity_movement_burst_multipliers: Record<FishingFishRarity, number>;
  /** Tunable: Rarity multipliers applied to Active Tracking unpredictability (direction changes/feints) */
  rarity_movement_unpredictability_multipliers: Record<FishingFishRarity, number>;
  /** Tunable: Rarity duration bias inside each Depth's [dazeMinSec, dazeMaxSec] (lower = shorter Daze for rarer fish) */
  daze_rarity_duration_factors: Record<FishingFishRarity, number>;
  /** Tunable: baseline angular velocity (rad/s) where Reeler speed multiplier is 1.0x */
  reeler_base_angular_speed_rad: number;
  /** Tunable: extra Reeler damage multiplier per rad/s above baseline angular speed */
  reeler_speed_bonus_per_rad: number;
  /** Tunable: hard cap on Reeler drag-speed damage multiplier to prevent exploits */
  reeler_speed_multiplier_cap: number;
  /** Tunable: minimum radial fraction inside circular Reeler accepted as valid rail input */
  reeler_min_radius_ratio: number;
  /** Tunable: maximum single-sample counterclockwise angular step (rad) before anti-teleport guard rejects */
  reeler_max_step_rad: number;
  /** Tunable: simulation time scale applied once during REELING active tracking (0.1..1.0) */
  slow_motion_time_scale: number;
  /** Tunable: maximum accepted counterclockwise angular speed (rad/s) during Daze / Reeler */
  reeler_max_angular_speed_rad: number;

  // --- Expanded Active Wait, Archetype Signature Moves & Net-Scoop Climax ---
  /** Tunable: duration (sec) of a bobber nibble tell during WAITING */
  nibble_duration_sec: number;
  /** Tunable: cooldown (sec) between optional Jig taps during WAITING */
  jig_cooldown_sec: number;
  /** Tunable: remaining wait time trimmed per Jig tap (sec) */
  jig_wait_reduction_sec: number;
  /** Tunable: minimum extra wait penalty (sec) when hooking early on a fake nibble */
  spook_penalty_min_sec: number;
  /** Tunable: maximum extra wait penalty (sec) when hooking early on a fake nibble */
  spook_penalty_max_sec: number;
  /** Tunable: remaining strike window ratio threshold for opening Stamina advantage */
  early_hook_bonus_ratio: number;
  /** Tunable: telegraph warning duration (sec) before a signature move activates */
  signature_telegraph_sec: number;
  /** Tunable: minimum cooldown (sec) between archetype signature moves */
  signature_cooldown_min_sec: number;
  /** Tunable: maximum cooldown (sec) between archetype signature moves */
  signature_cooldown_max_sec: number;
  /** Tunable: duration (sec) of the forgiving Net-Scoop landing window */
  land_scoop_duration_sec: number;
  /** Tunable: center [0..1] of the Net-Scoop sweet spot */
  land_scoop_sweet_center: number;
  /** Tunable: width [0..1] of the Net-Scoop sweet spot */
  land_scoop_sweet_width: number;
}

export const DEFAULT_RARITY_STAMINA_MULTIPLIERS: Record<FishingFishRarity, number> = {
  common: 1.0,
  uncommon: 1.15,
  rare: 1.32,
  epic: 1.52,
  legendary: 1.75,
};

export const DEFAULT_SIZE_STAMINA_MULTIPLIERS: Record<FishSizeTier, number> = {
  tiny: 0.8,
  small: 0.9,
  medium: 1.0,
  large: 1.16,
  huge: 1.35,
};

export const DEFAULT_RARITY_LINE_TENSION_MULTIPLIERS: Record<FishingFishRarity, number> = {
  common: 1.0,
  uncommon: 1.12,
  rare: 1.25,
  epic: 1.4,
  legendary: 1.58,
};

export const DEFAULT_SIZE_LINE_TENSION_MULTIPLIERS: Record<FishSizeTier, number> = {
  tiny: 0.85,
  small: 0.93,
  medium: 1.0,
  large: 1.15,
  huge: 1.32,
};

export const DEFAULT_RARITY_MOVEMENT_SPEED_MULTIPLIERS: Record<FishingFishRarity, number> = {
  common: 0.92,
  uncommon: 1.02,
  rare: 1.14,
  epic: 1.28,
  legendary: 1.44,
};

export const DEFAULT_RARITY_MOVEMENT_BURST_MULTIPLIERS: Record<FishingFishRarity, number> = {
  common: 0.85,
  uncommon: 1.0,
  rare: 1.18,
  epic: 1.38,
  legendary: 1.6,
};

export const DEFAULT_RARITY_MOVEMENT_UNPREDICTABILITY_MULTIPLIERS: Record<FishingFishRarity, number> = {
  common: 0.85,
  uncommon: 1.0,
  rare: 1.18,
  epic: 1.36,
  legendary: 1.55,
};

export const DEFAULT_DAZE_RARITY_DURATION_FACTORS: Record<FishingFishRarity, number> = {
  common: 1.0,
  uncommon: 0.86,
  rare: 0.72,
  epic: 0.56,
  legendary: 0.4,
};

export const FISHING_MINIGAME_CONFIG: FishingMinigameConfig = {
  base_wait_min_sec: 6,
  base_wait_max_sec: 12,
  depth_wait_limits_sec: {
    1: { ...DEFAULT_DEPTH_WAIT_LIMITS_SEC[1] },
    2: { ...DEFAULT_DEPTH_WAIT_LIMITS_SEC[2] },
    3: { ...DEFAULT_DEPTH_WAIT_LIMITS_SEC[3] },
    4: { ...DEFAULT_DEPTH_WAIT_LIMITS_SEC[4] },
    5: { ...DEFAULT_DEPTH_WAIT_LIMITS_SEC[5] },
    6: { ...DEFAULT_DEPTH_WAIT_LIMITS_SEC[6] },
  },
  base_strike_window_sec: 2.8,
  base_lure_stolen_chance: 0.02,
  lure_stolen_trigger: 'on_hook',
  initial_progress_ratio: 0.36,
  base_fill_rate_per_sec: 0.34,
  base_drain_rate_per_sec: 0.14,
  fish_run_drain_multiplier: 1.48,
  fish_run_speed_multiplier: 1.48,
  fish_run_duration_sec: 1.65,
  fish_run_line_snap_stress_sec: 3.1,
  reticle_accel: 5.8,
  reticle_drag: 7.6,
  reticle_max_speed: 1.38,
  handling_tier_zone_widths: {
    poor: 0.22,
    average: 0.27,
    good: 0.32,
    excellent: 0.37,
    master: 0.43,
  },
  handling_tier_reticle_speed_multipliers: {
    poor: 0.78,
    average: 0.94,
    good: 1.1,
    excellent: 1.28,
    master: 1.48,
  },
  handling_tier_reeling_speed_multipliers: {
    poor: 0.78,
    average: 0.94,
    good: 1.1,
    excellent: 1.28,
    master: 1.48,
  },
  consume_lure_on_cast_start: true,
  consume_lure_on_early_cancel: false,
  consume_lure_on_missed_strike: false,
  instant_catch_chance: 0.08,

  base_fish_health: 100,
  stamina_recovery_delay_sec: 0.85,
  stamina_recovery_rate_per_sec: 12,
  line_tension_grace_sec: 0.32,
  rarity_stamina_multipliers: { ...DEFAULT_RARITY_STAMINA_MULTIPLIERS },
  size_stamina_multipliers: { ...DEFAULT_SIZE_STAMINA_MULTIPLIERS },
  rarity_line_tension_multipliers: { ...DEFAULT_RARITY_LINE_TENSION_MULTIPLIERS },
  size_line_tension_multipliers: { ...DEFAULT_SIZE_LINE_TENSION_MULTIPLIERS },
  rarity_movement_speed_multipliers: { ...DEFAULT_RARITY_MOVEMENT_SPEED_MULTIPLIERS },
  rarity_movement_burst_multipliers: { ...DEFAULT_RARITY_MOVEMENT_BURST_MULTIPLIERS },
  rarity_movement_unpredictability_multipliers: { ...DEFAULT_RARITY_MOVEMENT_UNPREDICTABILITY_MULTIPLIERS },
  daze_rarity_duration_factors: { ...DEFAULT_DAZE_RARITY_DURATION_FACTORS },
  reeler_base_angular_speed_rad: DEFAULT_REELER_MATH_CONFIG.baseAngularSpeedRad,
  reeler_speed_bonus_per_rad: DEFAULT_REELER_MATH_CONFIG.speedBonusPerRad,
  reeler_speed_multiplier_cap: DEFAULT_REELER_MATH_CONFIG.speedMultiplierCap,
  reeler_min_radius_ratio: DEFAULT_REELER_MATH_CONFIG.minRadiusRatio,
  reeler_max_step_rad: DEFAULT_REELER_MATH_CONFIG.maxStepRad,
  slow_motion_time_scale: 0.62,
  reeler_max_angular_speed_rad: DEFAULT_REELER_MAX_ANGULAR_SPEED_RAD,

  nibble_duration_sec: 0.65,
  jig_cooldown_sec: 1.4,
  jig_wait_reduction_sec: 1.15,
  spook_penalty_min_sec: 2.5,
  spook_penalty_max_sec: 4.0,
  early_hook_bonus_ratio: 0.65,
  signature_telegraph_sec: 0.85,
  signature_cooldown_min_sec: 3.4,
  signature_cooldown_max_sec: 5.2,
  land_scoop_duration_sec: 2.5,
  land_scoop_sweet_center: 0.5,
  land_scoop_sweet_width: 0.24,
};

// ============================================================================
// 2. EXTERNAL MODIFIER HOOKS & AUDIO/VFX CALLBACKS
// ============================================================================

export interface FishingModifiers {
  /** Fraction of horizontal top bar width occupied by Green Target Zone (driven by Rod Handling quality) */
  target_zone_width: number;
  /** Multiplier on player sideways reticle accel & max speed (driven by Rod Handling quality 1..5 & rod power) */
  reticle_speed_multiplier: number;
  /** Dampens fish agility & acceleration bursts (driven by Rod Drag Strength — independent of fish size) */
  fish_resistance_damping: number;
  /** Multiplier on legacy progress fill speed (driven by Rod Handling quality 1..5 & Rod Drag Strength) */
  progress_fill_rate: number;
  /** Multiplier on fish horizontal speed & sharpness (driven by species, Rarity & Depth — NOT fish size) */
  fish_move_speed: number;
  /** Multiplier on Fish Run burst intensity/frequency (driven by species, Rarity & Depth — NOT fish size) */
  fish_run_probability: number;
  /** Multiplier on Active Tracking unpredictability (direction changes/feints — driven by Rarity & Depth, NOT fish size) */
  fish_movement_unpredictability?: number;
  /** Reaction window duration in seconds during STRIKE_WINDOW */
  strike_window_duration: number;
  /** Multiplier on bite arrival speed (driven by connected liquid area & bait/depth match) */
  bite_wait_rate: number;
  /** Sensitivity to smaller bites [0..1] (driven by rod weight class & perks) */
  small_bite_sensitivity: number;
  /** When true, completely disables the Lure Stolen branch */
  prevent_lure_stolen: boolean;

  // --- Two-State Encounter Attributes (optional on legacy callers; safely defaulted by controller) ---
  /** Equipped rod Reel Strength (stamina depletion speed while fish is inside Drag Box) */
  rod_reel_strength?: number;
  /** Equipped rod Damage Power (base Fish Health damage per full counterclockwise Reeler rotation) */
  rod_damage_power?: number;
  /** Equipped rod Line Tension Capacity (maximum Line Tension at encounter start; capacity only) */
  rod_line_tension_capacity?: number;
  /** Calculated Fish Maximum Stamina (species Base Stamina x Rarity x Size x Depth Stamina contribution) */
  fish_max_stamina?: number;
  /** Fish Health pool (uniform across species/size/depth; no hidden fish resistance) */
  fish_max_health?: number;
  /** Calculated Fish Line Tension depletion rate per sec (species Base Depletion x Rarity x Size; no universal Depth multiplier) */
  fish_line_tension_depletion_rate?: number;
  /** Fish rarity for Daze duration calculation */
  fish_rarity?: FishingFishRarity;
  /** Configured minimum Daze duration (sec) for the encounter Depth */
  fish_daze_min_sec?: number;
  /** Configured maximum Daze duration (sec) for the encounter Depth */
  fish_daze_max_sec?: number;
  /** Optional combat archetype for signature move behavior */
  fish_archetype?: FishArchetypeId;
  /** Enable Second Wind escalation on rare/epic/legendary/apex fish */
  enable_second_wind?: boolean;
}

export interface FishingBitePayload {
  kind: 'fish' | 'instant_item';
  itemId: number;
  name: string;
  depth: number;
  /** Present when kind === 'fish' */
  weightGrams?: number;
  sizeTier?: FishSizeTier;
  rarity?: FishingFishRarity;
  difficulty?: number;
  fishRunBias?: number;
  isRecord?: boolean;
  /** Present when kind === 'instant_item' */
  qty?: number;
  /** Optional appraised gem value */
  gemValue?: number;
}

export interface FishingAudioHooks {
  onCastStart?: (info: { bobberTx: number; bobberTy: number; depth: number }) => void;
  onWaitLoopStart?: () => void;
  onWaitLoopStop?: () => void;
  onStrikeAppear?: (payload: FishingBitePayload) => void;
  onHookSuccess?: (payload: FishingBitePayload) => void;
  onLureStolen?: () => void;
  onReelStateChange?: (info: {
    overlapping: boolean;
    stress: number;
    fishRunActive: boolean;
    catchProgress: number;
    staminaRatio: number;
    lineTensionRatio: number;
  }) => void;
  onFishRunStart?: () => void;
  onFishRunEnd?: () => void;
  onDazeStart?: (info: { cycle: number; fishHealthRatio: number }) => void;
  onDazeEnd?: (info: { cycle: number; fishHealthRatio: number }) => void;
  onReelerDamage?: (info: {
    damageDealt: number;
    fishHealthRatio: number;
    speedMultiplier: number;
    angularSpeedRad: number;
    acceptedDeltaRad?: number;
  }) => void;
  onReelerOverspeed?: (info: { overSpeedRatio: number; lagDeltaRad: number }) => void;
  onWaterGlide?: (info: { speedRatio: number }) => void;
  onLineSnapOrEscape?: (reason: 'escaped' | 'line_snap') => void;
  onLandReady?: () => void;
  onCatchLanded?: (payload: FishingBitePayload) => void;
  onNibble?: (info: { nibbleCount: number }) => void;
  onJig?: () => void;
  onFishSpooked?: (info: { penaltySec: number }) => void;
  onSignatureTelegraph?: (info: { move: FishSignatureMoveType; archetype: FishArchetypeId }) => void;
  onSignatureActive?: (info: { move: FishSignatureMoveType; archetype: FishArchetypeId }) => void;
  onPerfectNet?: () => void;
}
