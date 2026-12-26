import {
  beginReelerDrag,
  createReelerDragState,
  DEFAULT_REELER_MATH_CONFIG,
  DEFAULT_REELER_MAX_ANGULAR_SPEED_RAD,
  endReelerDrag,
  evaluateReelerAngleStep,
  normalizeAngle0To2Pi,
  roundTo4Decimals,
  stepReelerDrag,
  stepReelerLagFade,
  type ReelerDragState,
  type ReelerMathConfig,
  type ReelerPointerSample,
  type ReelerStepOutput,
} from "@client/simulation/fishing/fishingReelerMath.ts";
import {
  FISHING_MINIGAME_CONFIG,
  type FishArchetypeId,
  type FishingAudioHooks,
  type FishingBitePayload,
  type FishingFishRarity,
  type FishingMinigameConfig,
  type FishingModifiers,
  type FishSignatureMoveType,
  type FishSizeTier,
  type RodInstanceStats,
} from "@client/simulation/fishing/config.ts";
import {
  DEFAULT_FISHING_DEPTHS,
  DEFAULT_FISHING_RODS,
  DEFAULT_FISHING_SYSTEM_CONFIG,
  type FishingSystemConfig,
} from "@client/simulation/fishing/data.ts";
import {
  buildFishingModifiers,
  computeFishLineTensionDepletionRate,
  computeFishMaxStamina,
  computeSpeciesSizeDifficultyMultiplier,
  getDepthConfig,
  getFishSpeciesProfile,
  normalizeFishSizeTier,
  rollBiteWaitSeconds,
  rollFishDazeDurationSec,
} from "@client/simulation/fishing/helpers.ts";

// ============================================================================
// 5. AUTHORITATIVE TWO-STATE FISHING ENCOUNTER FINITE STATE MACHINE
//    One continuous encounter with alternating gameplay states:
//    - ACTIVE TRACKING (REELING): Fish Stamina drains inside Drag Box, recovers
//      at a fixed universal rate after grace outside, and triggers DAZE_REELER at 0.
//    - DAZE / REELER (DAZE_REELER): Fish freezes & displays dizzy state; hidden
//      randomized Daze timer runs; circular counterclockwise Reeler damages Fish Health.
//      Health persists across Daze cycles; reaching 0 immediately catches the fish.
//    - LINE TENSION: Independent escape resource; pauses in Daze, never regenerates,
//      depletes outside Drag Box past its short independent grace period; 0 = escape.
// ============================================================================

export type FishingPhase =
  | 'IDLE_READY'
  | 'WAITING'
  | 'STRIKE_WINDOW'
  | 'REELING'
  | 'DAZE_REELER'
  | 'LAND_READY';

export interface FishingMinigameSnapshot {
  phase: FishingPhase;
  bobberTx: number;
  bobberTy: number;
  effectiveDepth: number;
  facing: -1 | 1;
  /** Remaining wait timer seconds in WAITING */
  waitRemainingSec: number;
  /** Remaining reaction seconds in STRIKE_WINDOW */
  strikeRemainingSec: number;
  strikeTotalSec: number;
  /** Normalized fish position on Top Bar [0..1] */
  fishPos: number;
  /** Fish horizontal velocity (sign determines sprite facing flip; 0 during DAZE_REELER) */
  fishVel: number;
  fishFacing: -1 | 1;
  /** Normalized green target zone center on Top Bar [0..1] */
  reticlePos: number;
  /** Reticle horizontal velocity */
  reticleVel: number;
  /** Normalized width of green target zone [0..1] */
  targetZoneWidth: number;
  /** True when Fish Icon is inside Green Target Zone */
  overlapping: boolean;
  /** Legacy progress ratio (1 - fishHealthRatio during active encounter) */
  catchProgress: number;

  // --- Independent Resource 1: Fish Stamina (Active Tracking) ---
  fishStamina: number;
  fishMaxStamina: number;
  /** Normalized remaining Fish Stamina [0..1] */
  fishStaminaRatio: number;
  /** True when Fish Stamina is actively recovering outside Drag Box after recovery delay */
  staminaRecovering: boolean;

  // --- Independent Resource 2: Fish Health (Daze / Reeler) ---
  fishHealth: number;
  fishMaxHealth: number;
  /** Normalized remaining Fish Health [0..1] */
  fishHealthRatio: number;

  // --- Independent Resource 3: Line Tension (Escape Resource) ---
  lineTension: number;
  lineTensionMax: number;
  /** Normalized remaining Line Tension [0..1] */
  lineTensionRatio: number;
  /** True when Line Tension is actively depleting outside Drag Box past its grace period */
  lineTensionDepleting: boolean;

  // --- Circular Counterclockwise Reeler State (DAZE_REELER) ---
  /** Pin angle in [0, 2π), where 0 = 12 o'clock and increases counterclockwise */
  reelerPinAngleRad: number;
  /** Cumulative valid counterclockwise angular distance travelled during current Daze phase (rad) */
  reelerCumulativeCcwRad: number;
  /** Fish Health at the start of the current Daze phase (for trailing bar & cycle delta) */
  dazeCycleStartHealth: number;
  /** Smoothly accumulating total damage dealt during the current Daze period (4-decimal precision) */
  dazeCycleAccumulatedDamage: number;
  /** Fractional damage dealt on the most recent Reeler step */
  lastReelerStepDamage: number;
  /** Monotonic sequence counter incremented whenever valid Reeler damage is dealt (triggers UI pulse/impact VFX) */
  reelerDamagePulseSeq: number;
  /** Active accumulated crank lag (radians) between raw pointer target and accepted crank pin */
  reelerLagDeltaRad: number;
  /** Normalized overspeed resistance intensity [0..1] when pointer exceeds mechanical pace cap */
  reelerOverSpeedRatio: number;
  /** Monotonic sequence incremented on cooldown-gated overspeed resistance events */
  reelerSpeedLimitPulseSeq: number;
  /** Normalized pointer pull target along Tracking Bar [0..1] or null */
  reticlePullNormX: number | null;
  /** Number of Daze cycles entered during this encounter */
  dazeCycleCount: number;

  /** Active Fish Run surge state */
  fishRunActive: boolean;
  fishRunRemainingSec: number;
  /** Continuous off-target stress timer during Fish Run (telemetry) */
  fishRunStressSec: number;
  // --- Active Wait / Nibble / Jig / Spook ---
  nibbleActive: boolean;
  nibblePulseSeq: number;
  nibbleCount: number;
  jigCooldownSec: number;
  jigPulseSeq: number;
  spookedMessageSec: number;
  spookedPulseSeq: number;
  hookBonusActive: boolean;
  // --- Archetype Signature Moves & Second Wind ---
  fishArchetype: FishArchetypeId;
  signatureMove: FishSignatureMoveType | null;
  signaturePhase: 'none' | 'telegraph' | 'active';
  signatureRemainingSec: number;
  signatureTotalSec: number;
  decoyFishPos: number | null;
  secondWindActive: boolean;
  // --- Net-Scoop Landing Climax (LAND_READY) ---
  landScoopPos: number;
  landScoopSweetMin: number;
  landScoopSweetMax: number;
  landScoopRemainingSec: number;
  landScoopTotalSec: number;
  landPerfectNet: boolean;
  /** Pending or hooked bite payload */
  bitePayload: FishingBitePayload | null;
  /** Most recent terminal outcome message for UI feedback */
  lastEvent:
    | null
    | 'cast_started'
    | 'early_cancel'
    | 'lure_stolen'
    | 'missed_strike'
    | 'instant_catch'
    | 'fish_lost'
    | 'line_snap'
    | 'catch_landed';
}

export interface FishingStepResult {
  snapshot: FishingMinigameSnapshot;
  /** Signals external inventory layer whether a lure should be consumed on this transition */
  consumeLure: boolean;
  /** Signals external system that an item/fish should be awarded */
  awardPayload?: FishingBitePayload;
}

export class FishingMinigameController {
  private config: FishingMinigameConfig;
  private modifiers: FishingModifiers;
  private hooks: FishingAudioHooks;
  private rng: () => number;

  private phase: FishingPhase = 'IDLE_READY';
  private bobberTx = 0;
  private bobberTy = 0;
  private effectiveDepth = 1;
  private facing: -1 | 1 = 1;

  private waitRemainingSec = 0;
  private strikeRemainingSec = 0;
  private strikeTotalSec = 0;

  private fishPos = 0.5;
  private fishVel = 0;
  private fishFacing: -1 | 1 = 1;
  private fishTargetPos = 0.5;
  private fishAiDecisionTimer = 0;
  private fishPauseTimer = 0;
  private fishThrashPhase = 0;
  private fishFeintTimer = 0;
  private fishBehaviorMode: 'cruise' | 'dash' | 'feint' | 'thrash' = 'cruise';
  private fishDesiredVel = 0;
  private fishAccel = 0;

  private reticlePos = 0.5;
  private reticleVel = 0;
  private reticleAccel = 0;
  private inputLeft = false;
  private inputRight = false;
  private analogAxis: number | null = null;
  private reticlePullTargetNormX: number | null = null;

  // --- Independent Encounter Resources (Single Authoritative Source) ---
  private fishMaxStamina = 60;
  private fishStamina = 60;
  private staminaOutsideElapsedSec = 0;
  private staminaRecovering = false;

  private fishMaxHealth = 100;
  private fishHealth = 100;

  private lineTensionMax = 100;
  private lineTension = 100;
  private lineTensionOutsideElapsedSec = 0;
  private lineTensionDepleting = false;
  /** Grace window after exiting DAZE_REELER during which line tension does not drain */
  private dazeRecoveryGraceSec = 0;

  // Hidden Daze timer (never exposed to HUD)
  private dazeRemainingSec = 0;
  private dazeCycleCount = 0;

  // Reeler state (active only during DAZE_REELER)
  private reelerPinAngleRad = 0;
  private reelerCumulativeCcwRad = 0;
  private dazeCycleStartHealth = 100;
  private dazeCycleAccumulatedDamage = 0;
  private lastReelerStepDamage = 0;
  private reelerDamagePulseSeq = 0;
  private reelerDragState: ReelerDragState = createReelerDragState(0);
  private reelerSpeedLimitPulseSeq = 0;

  private catchProgress = 0;
  private overlapping = true;
  private fishRunActive = false;
  private fishRunRemainingSec = 0;
  private fishRunCooldownSec = 2.0;
  private fishRunStressSec = 0;

  private bitePayload: FishingBitePayload | null = null;
  private lureConsumedThisCast = false;
  private terminalResolvedThisEncounter = false;
  private lastEvent: FishingMinigameSnapshot['lastEvent'] = null;
  private frameListeners = new Set<(snap: FishingMinigameSnapshot) => void>();

  // --- Active Wait / Nibble / Jig / Spook ---
  private nibbleActive = false;
  private nibbleRemainingSec = 0;
  private nibblePulseSeq = 0;
  private nibbleCount = 0;
  private nibbleScheduleSec: number[] = [];
  private jigCooldownSec = 0;
  private jigPulseSeq = 0;
  private spookedMessageSec = 0;
  private spookedPulseSeq = 0;
  private hookBonusActive = false;

  // --- Archetype Signature Moves & Second Wind ---
  private fishArchetype: FishArchetypeId = 'cruiser';
  private signatureMove: FishSignatureMoveType | null = null;
  private signaturePhase: 'none' | 'telegraph' | 'active' = 'none';
  private signatureRemainingSec = 0;
  private signatureTotalSec = 0;
  private signatureCooldownSec = 3.2;
  private signatureElapsedSec = 0;
  private apexToggle = false;
  private decoyFishPos: number | null = null;
  private secondWindActive = false;

  // --- Net-Scoop Landing Climax (LAND_READY) ---
  private landScoopPos = 0.08;
  private landScoopDir: -1 | 1 = 1;
  private landScoopRemainingSec = 0;
  private landScoopTotalSec = 2.5;
  private landPerfectNet = false;

  constructor(opts?: {
    config?: FishingMinigameConfig;
    modifiers?: FishingModifiers;
    hooks?: FishingAudioHooks;
    rng?: () => number;
  }) {
    this.config = this.cloneMinigameConfig(opts?.config ?? FISHING_MINIGAME_CONFIG);
    this.modifiers = opts?.modifiers
      ? { ...opts.modifiers }
      : {
          target_zone_width: this.config.handling_tier_zone_widths.average,
          reticle_speed_multiplier: 1.0,
          fish_resistance_damping: 1.0,
          progress_fill_rate: 1.0,
          fish_move_speed: 1.0,
          fish_run_probability: 1.0,
          fish_movement_unpredictability: 1.0,
          strike_window_duration: this.config.base_strike_window_sec,
          bite_wait_rate: 1.0,
          small_bite_sensitivity: 0.7,
          prevent_lure_stolen: false,
          rod_reel_strength: DEFAULT_FISHING_RODS[0].reelStrength,
          rod_damage_power: DEFAULT_FISHING_RODS[0].damagePower,
          rod_line_tension_capacity: DEFAULT_FISHING_RODS[0].lineTensionCapacity,
          fish_max_stamina: 60,
          fish_max_health: this.config.base_fish_health,
          fish_line_tension_depletion_rate: 12,
          fish_rarity: 'common',
          fish_daze_min_sec: DEFAULT_FISHING_DEPTHS[0].dazeMinSec,
          fish_daze_max_sec: DEFAULT_FISHING_DEPTHS[0].dazeMaxSec,
        };
    this.hooks = opts?.hooks ?? {};
    this.rng = opts?.rng ?? Math.random;
  }

  private cloneMinigameConfig(cfg: FishingMinigameConfig): FishingMinigameConfig {
    return {
      ...FISHING_MINIGAME_CONFIG,
      ...cfg,
      depth_wait_limits_sec: {
        1: { ...(cfg.depth_wait_limits_sec?.[1] ?? FISHING_MINIGAME_CONFIG.depth_wait_limits_sec[1]) },
        2: { ...(cfg.depth_wait_limits_sec?.[2] ?? FISHING_MINIGAME_CONFIG.depth_wait_limits_sec[2]) },
        3: { ...(cfg.depth_wait_limits_sec?.[3] ?? FISHING_MINIGAME_CONFIG.depth_wait_limits_sec[3]) },
        4: { ...(cfg.depth_wait_limits_sec?.[4] ?? FISHING_MINIGAME_CONFIG.depth_wait_limits_sec[4]) },
        5: { ...(cfg.depth_wait_limits_sec?.[5] ?? FISHING_MINIGAME_CONFIG.depth_wait_limits_sec[5]) },
        6: { ...(cfg.depth_wait_limits_sec?.[6] ?? FISHING_MINIGAME_CONFIG.depth_wait_limits_sec[6]) },
      },
      handling_tier_zone_widths: {
        ...FISHING_MINIGAME_CONFIG.handling_tier_zone_widths,
        ...(cfg.handling_tier_zone_widths ?? {}),
      },
      handling_tier_reticle_speed_multipliers: {
        ...FISHING_MINIGAME_CONFIG.handling_tier_reticle_speed_multipliers,
        ...(cfg.handling_tier_reticle_speed_multipliers ?? {}),
      },
      handling_tier_reeling_speed_multipliers: {
        ...FISHING_MINIGAME_CONFIG.handling_tier_reeling_speed_multipliers,
        ...(cfg.handling_tier_reeling_speed_multipliers ?? {}),
      },
      rarity_stamina_multipliers: {
        ...FISHING_MINIGAME_CONFIG.rarity_stamina_multipliers,
        ...(cfg.rarity_stamina_multipliers ?? {}),
      },
      size_stamina_multipliers: {
        ...FISHING_MINIGAME_CONFIG.size_stamina_multipliers,
        ...(cfg.size_stamina_multipliers ?? {}),
      },
      rarity_line_tension_multipliers: {
        ...FISHING_MINIGAME_CONFIG.rarity_line_tension_multipliers,
        ...(cfg.rarity_line_tension_multipliers ?? {}),
      },
      size_line_tension_multipliers: {
        ...FISHING_MINIGAME_CONFIG.size_line_tension_multipliers,
        ...(cfg.size_line_tension_multipliers ?? {}),
      },
      rarity_movement_speed_multipliers: {
        ...FISHING_MINIGAME_CONFIG.rarity_movement_speed_multipliers,
        ...(cfg.rarity_movement_speed_multipliers ?? {}),
      },
      rarity_movement_burst_multipliers: {
        ...FISHING_MINIGAME_CONFIG.rarity_movement_burst_multipliers,
        ...(cfg.rarity_movement_burst_multipliers ?? {}),
      },
      rarity_movement_unpredictability_multipliers: {
        ...FISHING_MINIGAME_CONFIG.rarity_movement_unpredictability_multipliers,
        ...(cfg.rarity_movement_unpredictability_multipliers ?? {}),
      },
      daze_rarity_duration_factors: {
        ...FISHING_MINIGAME_CONFIG.daze_rarity_duration_factors,
        ...(cfg.daze_rarity_duration_factors ?? {}),
      },
    };
  }

  public subscribeFrame(listener: (snap: FishingMinigameSnapshot) => void): () => void {
    this.frameListeners.add(listener);
    return () => {
      this.frameListeners.delete(listener);
    };
  }

  private notifyFrameListeners(snap: FishingMinigameSnapshot): void {
    for (const listener of this.frameListeners) {
      listener(snap);
    }
  }

  public updateConfig(config: FishingMinigameConfig): void {
    this.config = this.cloneMinigameConfig(config);
  }

  public updateModifiers(modifiers: FishingModifiers): void {
    this.modifiers = { ...modifiers };
  }

  public setHooks(hooks: FishingAudioHooks): void {
    this.hooks = hooks;
  }

  public getPhase(): FishingPhase {
    return this.phase;
  }

  public setTrackInput(left: boolean, right: boolean): void {
    this.inputLeft = left;
    this.inputRight = right;
  }

  public setAnalogInput(axis: number | null): void {
    if (axis === null || !Number.isFinite(axis)) {
      this.analogAxis = null;
      return;
    }
    this.analogAxis = Math.max(-1, Math.min(1, axis));
  }

  public setReticlePullTarget(normX: number | null): void {
    if (normX === null || !Number.isFinite(normX)) {
      this.reticlePullTargetNormX = null;
      return;
    }
    this.reticlePullTargetNormX = Math.max(0, Math.min(1, normX));
  }

  private getEffectiveRodReelStrength(): number {
    return Math.max(1, Number(this.modifiers.rod_reel_strength) || DEFAULT_FISHING_RODS[0].reelStrength);
  }

  private getEffectiveRodDamagePower(): number {
    return Math.max(1, Number(this.modifiers.rod_damage_power) || DEFAULT_FISHING_RODS[0].damagePower);
  }

  private getEffectiveRodLineTensionCapacity(): number {
    return Math.max(
      10,
      Number(this.modifiers.rod_line_tension_capacity) || DEFAULT_FISHING_RODS[0].lineTensionCapacity
    );
  }

  private getEffectiveLineTensionDepletionRate(): number {
    return Math.max(1, Number(this.modifiers.fish_line_tension_depletion_rate) || 12);
  }

  private getReelerMathConfig(): Partial<ReelerMathConfig> {
    return {
      minRadiusRatio: this.config.reeler_min_radius_ratio,
      maxStepRad: this.config.reeler_max_step_rad,
      baseAngularSpeedRad: this.config.reeler_base_angular_speed_rad,
      speedBonusPerRad: this.config.reeler_speed_bonus_per_rad,
      speedMultiplierCap: this.config.reeler_speed_multiplier_cap,
      maxAngularSpeedRad: this.config.reeler_max_angular_speed_rad,
    };
  }

  public getSnapshot(): FishingMinigameSnapshot {
    const staminaRatio = this.fishMaxStamina > 0 ? Math.max(0, Math.min(1, this.fishStamina / this.fishMaxStamina)) : 0;
    const healthRatio = this.fishMaxHealth > 0 ? Math.max(0, Math.min(1, this.fishHealth / this.fishMaxHealth)) : 0;
    const tensionRatio =
      this.lineTensionMax > 0 ? Math.max(0, Math.min(1, this.lineTension / this.lineTensionMax)) : 0;

    return {
      phase: this.phase,
      bobberTx: this.bobberTx,
      bobberTy: this.bobberTy,
      effectiveDepth: this.effectiveDepth,
      facing: this.facing,
      waitRemainingSec: this.waitRemainingSec,
      strikeRemainingSec: this.strikeRemainingSec,
      strikeTotalSec: this.strikeTotalSec,
      fishPos: this.fishPos,
      fishVel: this.fishVel,
      fishFacing: this.fishFacing,
      reticlePos: this.reticlePos,
      reticleVel: this.reticleVel,
      targetZoneWidth: this.modifiers.target_zone_width,
      overlapping: this.overlapping,
      catchProgress: this.catchProgress,
      fishStamina: this.fishStamina,
      fishMaxStamina: this.fishMaxStamina,
      fishStaminaRatio: staminaRatio,
      staminaRecovering: this.staminaRecovering,
      fishHealth: this.fishHealth,
      fishMaxHealth: this.fishMaxHealth,
      fishHealthRatio: healthRatio,
      lineTension: this.lineTension,
      lineTensionMax: this.lineTensionMax,
      lineTensionRatio: tensionRatio,
      lineTensionDepleting: this.lineTensionDepleting,
      reelerPinAngleRad: this.reelerPinAngleRad,
      reelerCumulativeCcwRad: this.reelerCumulativeCcwRad,
      dazeCycleStartHealth: this.dazeCycleStartHealth,
      dazeCycleAccumulatedDamage: this.dazeCycleAccumulatedDamage,
      lastReelerStepDamage: this.lastReelerStepDamage,
      reelerDamagePulseSeq: this.reelerDamagePulseSeq,
      reelerLagDeltaRad: this.reelerDragState.lagDeltaRad,
      reelerOverSpeedRatio: this.reelerDragState.overSpeedRatio,
      reelerSpeedLimitPulseSeq: this.reelerSpeedLimitPulseSeq,
      reticlePullNormX: this.reticlePullTargetNormX,
      dazeCycleCount: this.dazeCycleCount,
      fishRunActive: this.fishRunActive,
      fishRunRemainingSec: this.fishRunRemainingSec,
      fishRunStressSec: this.fishRunStressSec,
      nibbleActive: this.nibbleActive,
      nibblePulseSeq: this.nibblePulseSeq,
      nibbleCount: this.nibbleCount,
      jigCooldownSec: this.jigCooldownSec,
      jigPulseSeq: this.jigPulseSeq,
      spookedMessageSec: this.spookedMessageSec,
      spookedPulseSeq: this.spookedPulseSeq,
      hookBonusActive: this.hookBonusActive,
      fishArchetype: this.fishArchetype,
      signatureMove: this.signatureMove,
      signaturePhase: this.signaturePhase,
      signatureRemainingSec: this.signatureRemainingSec,
      signatureTotalSec: this.signatureTotalSec,
      decoyFishPos: this.decoyFishPos,
      secondWindActive: this.secondWindActive,
      landScoopPos: this.landScoopPos,
      landScoopSweetMin: Math.max(
        0.08,
        (this.config.land_scoop_sweet_center ?? 0.5) - (this.config.land_scoop_sweet_width ?? 0.24) * 0.5
      ),
      landScoopSweetMax: Math.min(
        0.92,
        (this.config.land_scoop_sweet_center ?? 0.5) + (this.config.land_scoop_sweet_width ?? 0.24) * 0.5
      ),
      landScoopRemainingSec: this.landScoopRemainingSec,
      landScoopTotalSec: this.landScoopTotalSec,
      landPerfectNet: this.landPerfectNet,
      bitePayload: this.bitePayload,
      lastEvent: this.lastEvent,
    };
  }

  /**
   * PHASE 1 -> PHASE 2: Start casting at a valid water surface tile.
   */
  public startCast(opts: {
    bobberTx: number;
    bobberTy: number;
    effectiveDepth: number;
    facing: -1 | 1;
    modifiers?: FishingModifiers;
    /** Optional server-provided wait duration override; otherwise rolls from config + bite_wait_rate */
    waitDurationSec?: number;
    /** Optional pre-rolled server bitePayload so client can enter STRIKE_WINDOW with zero network lag */
    bitePayload?: FishingBitePayload | null;
    /** True when server already consumed the lure upon cast_fishing */
    lureAlreadyConsumed?: boolean;
  }): FishingStepResult {
    if (opts.modifiers) {
      this.modifiers = { ...opts.modifiers };
    }
    this.bobberTx = opts.bobberTx;
    this.bobberTy = opts.bobberTy;
    this.effectiveDepth = opts.effectiveDepth;
    this.facing = opts.facing;
    this.bitePayload = opts.bitePayload ?? null;
    this.inputLeft = false;
    this.inputRight = false;
    this.analogAxis = null;
    this.reticlePullTargetNormX = null;
    this.fishRunActive = false;
    this.fishRunRemainingSec = 0;
    this.fishRunStressSec = 0;
    this.catchProgress = 0;
    this.terminalResolvedThisEncounter = false;
    this.dazeRemainingSec = 0;
    this.dazeCycleCount = 0;
    this.reelerPinAngleRad = 0;
    this.reelerCumulativeCcwRad = 0;
    this.reelerDamagePulseSeq = 0;
    this.reelerDragState = createReelerDragState(0);
    this.reelerSpeedLimitPulseSeq = 0;
    this.staminaOutsideElapsedSec = 0;
    this.staminaRecovering = false;
    this.lineTensionOutsideElapsedSec = 0;
    this.lineTensionDepleting = false;
    this.dazeRecoveryGraceSec = 0;

    this.waitRemainingSec =
      typeof opts.waitDurationSec === 'number' && opts.waitDurationSec >= 0
        ? opts.waitDurationSec
        : rollBiteWaitSeconds(this.config, this.modifiers, this.effectiveDepth, this.rng);

    this.nibbleActive = false;
    this.nibbleRemainingSec = 0;
    this.nibblePulseSeq = 0;
    this.nibbleCount = 0;
    this.nibbleScheduleSec = this.scheduleNibblesForWait(this.waitRemainingSec);
    this.jigCooldownSec = 0;
    this.jigPulseSeq = 0;
    this.spookedMessageSec = 0;
    this.spookedPulseSeq = 0;
    this.hookBonusActive = false;
    this.fishArchetype = this.modifiers.fish_archetype ?? 'cruiser';
    this.signatureMove = null;
    this.signaturePhase = 'none';
    this.signatureRemainingSec = 0;
    this.signatureTotalSec = 0;
    this.signatureCooldownSec = 2.6;
    this.signatureElapsedSec = 0;
    this.apexToggle = false;
    this.decoyFishPos = null;
    this.secondWindActive = false;
    this.landScoopPos = 0.08;
    this.landScoopDir = 1;
    this.landScoopRemainingSec = 0;
    this.landScoopTotalSec = this.config.land_scoop_duration_sec ?? 2.5;
    this.landPerfectNet = false;

    this.phase = 'WAITING';
    this.lastEvent = 'cast_started';

    const shouldConsumeNow = !opts.lureAlreadyConsumed && this.config.consume_lure_on_cast_start;
    this.lureConsumedThisCast = Boolean(opts.lureAlreadyConsumed || shouldConsumeNow);

    this.hooks.onCastStart?.({
      bobberTx: this.bobberTx,
      bobberTy: this.bobberTy,
      depth: this.effectiveDepth,
    });
    this.hooks.onWaitLoopStart?.();

    const snap = this.getSnapshot();
    this.notifyFrameListeners(snap);
    return { snapshot: snap, consumeLure: shouldConsumeNow };
  }

  private scheduleNibblesForWait(waitSec: number): number[] {
    if (waitSec < 1.2) return [];
    const maxCount = waitSec >= 6.5 ? 3 : waitSec >= 3.2 ? 2 : 1;
    const count = 1 + Math.floor(this.rng() * maxCount);
    const points: number[] = [];
    const safeMin = 0.85;
    const safeMax = Math.max(safeMin, waitSec - 0.8);
    if (safeMax <= safeMin) return [waitSec * 0.5];
    for (let i = 0; i < count; i++) {
      const frac = (i + 1) / (count + 1);
      const jitter = (this.rng() - 0.5) * 0.14;
      const t = safeMin + (safeMax - safeMin) * Math.max(0.1, Math.min(0.92, frac + jitter));
      points.push(Number(t.toFixed(3)));
    }
    // Sort descending (matches waitRemainingSec counting down to 0)
    points.sort((a, b) => b - a);
    return points;
  }

  /**
   * Optional Jig tap during WAITING: nudges the bobber, trims wait time, and puts Jig on cooldown.
   */
  public triggerJig(): FishingStepResult {
    if (this.phase !== 'WAITING' || this.jigCooldownSec > 0) {
      return { snapshot: this.getSnapshot(), consumeLure: false };
    }
    const trim = Math.max(0.2, this.config.jig_wait_reduction_sec ?? 1.15);
    this.jigCooldownSec = Math.max(0.3, this.config.jig_cooldown_sec ?? 1.4);
    this.jigPulseSeq += 1;
    const prevWait = this.waitRemainingSec;
    this.waitRemainingSec = Math.max(0.35, this.waitRemainingSec - trim);
    const actualTrim = Math.max(0, prevWait - this.waitRemainingSec);
    if (actualTrim > 0 && this.nibbleScheduleSec.length > 0) {
      this.nibbleScheduleSec = this.nibbleScheduleSec
        .map((t) => t - actualTrim)
        .filter((t) => t > 0.35);
    }
    this.hooks.onJig?.();
    const snap = this.getSnapshot();
    this.notifyFrameListeners(snap);
    return { snapshot: snap, consumeLure: false };
  }

  /**
   * Early cancel while WAITING (e.g., player moves away with joystick/keyboard).
   */
  public cancelEarly(): FishingStepResult {
    if (this.phase !== 'WAITING') {
      return { snapshot: this.getSnapshot(), consumeLure: false };
    }
    this.hooks.onWaitLoopStop?.();
    const shouldConsume = !this.lureConsumedThisCast && this.config.consume_lure_on_early_cancel;
    if (shouldConsume) this.lureConsumedThisCast = true;
    this.resetToIdle('early_cancel');
    const snap = this.getSnapshot();
    this.notifyFrameListeners(snap);
    return { snapshot: snap, consumeLure: shouldConsume };
  }

  /**
   * External trigger (e.g., authoritative server bite packet) OR local wait expiration
   * advancing PHASE 2 (WAITING) -> PHASE 3 (STRIKE_WINDOW).
   */
  public triggerBite(payload: FishingBitePayload): FishingStepResult {
    if (this.phase !== 'WAITING') {
      if (
        this.phase === 'STRIKE_WINDOW' ||
        this.phase === 'REELING' ||
        this.phase === 'DAZE_REELER' ||
        this.phase === 'LAND_READY'
      ) {
        this.bitePayload = payload;
      }
      const snap = this.getSnapshot();
      this.notifyFrameListeners(snap);
      return { snapshot: snap, consumeLure: false };
    }
    this.hooks.onWaitLoopStop?.();
    this.bitePayload = payload;

    // Branch A (if trigger === "on_bite"): Lure Stolen check
    if (
      this.config.lure_stolen_trigger === 'on_bite' &&
      !this.modifiers.prevent_lure_stolen &&
      this.rng() < this.config.base_lure_stolen_chance
    ) {
      const consume = !this.lureConsumedThisCast;
      this.lureConsumedThisCast = true;
      this.hooks.onLureStolen?.();
      this.resetToIdle('lure_stolen');
      const snap = this.getSnapshot();
      this.notifyFrameListeners(snap);
      return { snapshot: snap, consumeLure: consume };
    }

    const windowSec = Math.max(
      0.5,
      this.modifiers.strike_window_duration || this.config.base_strike_window_sec
    );
    this.strikeTotalSec = windowSec;
    this.strikeRemainingSec = windowSec;
    this.phase = 'STRIKE_WINDOW';
    this.hooks.onStrikeAppear?.(payload);
    const snap = this.getSnapshot();
    this.notifyFrameListeners(snap);
    return { snapshot: snap, consumeLure: false };
  }

  private initializeEncounterResources(payload: FishingBitePayload): void {
    const species = getFishSpeciesProfile(payload.itemId);
    const depthCfg = getDepthConfig(payload.depth || this.effectiveDepth);
    const rarity: FishingFishRarity =
      this.modifiers.fish_rarity ?? payload.rarity ?? species?.rarity ?? 'common';
    const sizeTier: FishSizeTier = normalizeFishSizeTier(payload.sizeTier);

    this.fishMaxStamina =
      typeof this.modifiers.fish_max_stamina === 'number' && this.modifiers.fish_max_stamina > 0
        ? this.modifiers.fish_max_stamina
        : computeFishMaxStamina({
            species,
            rarity,
            sizeTier,
            depthConfig: depthCfg,
            config: this.config,
          });
    this.fishStamina = this.fishMaxStamina;
    this.staminaOutsideElapsedSec = 0;
    this.staminaRecovering = false;

    this.fishMaxHealth =
      typeof this.modifiers.fish_max_health === 'number' && this.modifiers.fish_max_health > 0
        ? this.modifiers.fish_max_health
        : Math.max(10, Number(this.config.base_fish_health) || 100);
    this.fishHealth = this.fishMaxHealth;

    this.lineTensionMax = this.getEffectiveRodLineTensionCapacity();
    this.lineTension = this.lineTensionMax;
    this.lineTensionOutsideElapsedSec = 0;
    this.lineTensionDepleting = false;
    this.dazeRecoveryGraceSec = 0;

    if (typeof this.modifiers.fish_line_tension_depletion_rate !== 'number') {
      this.modifiers.fish_line_tension_depletion_rate = computeFishLineTensionDepletionRate({
        species,
        rarity,
        sizeTier,
        config: this.config,
      });
    }
    if (!this.modifiers.fish_rarity) {
      this.modifiers.fish_rarity = rarity;
    }
    if (typeof this.modifiers.fish_daze_min_sec !== 'number') {
      this.modifiers.fish_daze_min_sec = depthCfg.dazeMinSec;
    }
    if (typeof this.modifiers.fish_daze_max_sec !== 'number') {
      this.modifiers.fish_daze_max_sec = depthCfg.dazeMaxSec;
    }

    this.dazeRemainingSec = 0;
    this.dazeCycleCount = 0;
    this.reelerPinAngleRad = 0;
    this.reelerCumulativeCcwRad = 0;
    this.dazeCycleStartHealth = this.fishHealth;
    this.dazeCycleAccumulatedDamage = 0;
    this.lastReelerStepDamage = 0;
    this.reelerDamagePulseSeq = 0;
    this.reelerDragState = createReelerDragState(0);
    this.reelerSpeedLimitPulseSeq = 0;
    this.catchProgress = 0;
    this.terminalResolvedThisEncounter = false;
  }

  private enterDazeReelerPhase(): void {
    if (this.terminalResolvedThisEncounter || this.phase === 'DAZE_REELER') return;
    this.fishStamina = 0;
    this.staminaOutsideElapsedSec = 0;
    this.staminaRecovering = false;
    this.lineTensionOutsideElapsedSec = 0;
    this.lineTensionDepleting = false;

    // Immediately freeze fish movement and clear active runs/steering input
    this.fishVel = 0;
    this.fishDesiredVel = 0;
    this.fishAccel = 0;
    this.fishRunActive = false;
    this.fishRunRemainingSec = 0;
    this.fishRunStressSec = 0;
    this.reticleVel = 0;
    this.reticleAccel = 0;
    this.inputLeft = false;
    this.inputRight = false;
    this.analogAxis = null;
    this.reticlePullTargetNormX = null;

    // Pin always resets to 12 o'clock (0 rad) at the start of every Daze/Reeler phase
    this.reelerPinAngleRad = 0;
    this.reelerCumulativeCcwRad = 0;
    this.dazeCycleStartHealth = this.fishHealth;
    this.dazeCycleAccumulatedDamage = 0;
    this.lastReelerStepDamage = 0;
    this.reelerDragState = createReelerDragState(0);
    this.dazeCycleCount += 1;

    const depthCfg = getDepthConfig(this.effectiveDepth);
    const dazeMin =
      typeof this.modifiers.fish_daze_min_sec === 'number'
        ? this.modifiers.fish_daze_min_sec
        : depthCfg.dazeMinSec;
    const dazeMax =
      typeof this.modifiers.fish_daze_max_sec === 'number'
        ? this.modifiers.fish_daze_max_sec
        : depthCfg.dazeMaxSec;
    const rarity: FishingFishRarity =
      this.modifiers.fish_rarity ??
      this.bitePayload?.rarity ??
      getFishSpeciesProfile(this.bitePayload?.itemId ?? 0)?.rarity ??
      'common';

    this.dazeRemainingSec = rollFishDazeDurationSec({
      dazeMinSec: dazeMin,
      dazeMaxSec: dazeMax,
      rarity,
      config: this.config,
      rng: this.rng,
    });

    this.phase = 'DAZE_REELER';
    const healthRatio = this.fishMaxHealth > 0 ? this.fishHealth / this.fishMaxHealth : 0;
    this.hooks.onDazeStart?.({ cycle: this.dazeCycleCount, fishHealthRatio: healthRatio });
  }

  private exitDazeBackToActiveTracking(): void {
    if (this.terminalResolvedThisEncounter || this.phase !== 'DAZE_REELER') return;
    // Restore Fish Stamina to maximum; Fish Health and Line Tension persist unchanged (never regenerate)
    this.fishStamina = this.fishMaxStamina;
    this.staminaOutsideElapsedSec = 0;
    this.staminaRecovering = false;
    this.lineTensionOutsideElapsedSec = 0;
    this.lineTensionDepleting = false;
    this.dazeRecoveryGraceSec = 1.0;
    this.dazeRemainingSec = 0;
    this.reelerPinAngleRad = 0;
    this.reelerCumulativeCcwRad = 0;
    this.reelerDragState = createReelerDragState(0);
    this.reticlePullTargetNormX = null;

    // Wake fish smoothly from its stationary dazed spot
    const depthStep = Math.max(0, Math.min(5, (this.effectiveDepth || 1) - 1));
    const wakeDir = this.rng() < 0.5 ? -1 : 1;
    this.fishFacing = wakeDir;
    this.fishVel = wakeDir * 0.14;
    this.fishDesiredVel = this.fishVel;
    this.fishAccel = 0;
    this.fishTargetPos = Math.max(0.1, Math.min(0.9, this.fishPos + wakeDir * 0.25));
    this.fishAiDecisionTimer = Math.max(0.32, 0.52 - depthStep * 0.04);
    this.fishPauseTimer = 0;
    this.fishFeintTimer = 0;
    this.fishBehaviorMode = 'cruise';
    this.fishRunActive = false;
    this.fishRunRemainingSec = 0;
    this.fishRunCooldownSec = Math.max(1.1, 2.0 - depthStep * 0.18 + this.rng() * 0.9);
    // Keep Drag Box centered near the fish on wake to avoid an unfair frame-1 penalty
    const halfZone = Math.max(0.04, Math.min(0.45, this.modifiers.target_zone_width * 0.5));
    this.reticlePos = Math.max(halfZone, Math.min(1 - halfZone, this.fishPos));
    this.reticleVel = 0;
    this.reticleAccel = 0;
    this.overlapping = Math.abs(this.fishPos - this.reticlePos) <= halfZone + 0.018;

    this.phase = 'REELING';
    const healthRatio = this.fishMaxHealth > 0 ? this.fishHealth / this.fishMaxHealth : 0;
    this.signatureMove = null;
    this.signaturePhase = 'none';
    this.signatureRemainingSec = 0;
    this.decoyFishPos = null;
    if (
      !this.secondWindActive &&
      (this.modifiers.enable_second_wind || this.fishArchetype === 'apex') &&
      healthRatio <= 0.38
    ) {
      this.secondWindActive = true;
    }
    this.signatureCooldownSec = this.secondWindActive ? 2.1 : 3.0;
    this.hooks.onDazeEnd?.({ cycle: this.dazeCycleCount, fishHealthRatio: healthRatio });
  }

  private enterLandReady(): FishingStepResult {
    this.fishHealth = 0;
    this.catchProgress = 1.0;
    this.dazeRemainingSec = 0;
    this.signatureMove = null;
    this.signaturePhase = 'none';
    this.decoyFishPos = null;
    this.landScoopTotalSec = Math.max(1.2, this.config.land_scoop_duration_sec ?? 2.5);
    this.landScoopRemainingSec = this.landScoopTotalSec;
    this.landScoopPos = 0.08;
    this.landScoopDir = 1;
    this.landPerfectNet = false;
    this.phase = 'LAND_READY';
    this.hooks.onLandReady?.();
    const snap = this.getSnapshot();
    this.notifyFrameListeners(snap);
    return { snapshot: snap, consumeLure: false };
  }

  private resolveTerminalCatch(): FishingStepResult {
    if (this.terminalResolvedThisEncounter || !this.bitePayload) {
      return { snapshot: this.getSnapshot(), consumeLure: false };
    }
    this.terminalResolvedThisEncounter = true;
    this.fishHealth = 0;
    this.catchProgress = 1.0;
    this.dazeRemainingSec = 0;
    const landed = this.bitePayload;
    const consume = !this.lureConsumedThisCast;
    this.lureConsumedThisCast = true;
    this.hooks.onCatchLanded?.(landed);
    this.resetToIdle('catch_landed');
    const snap = this.getSnapshot();
    this.notifyFrameListeners(snap);
    return {
      snapshot: snap,
      consumeLure: consume,
      awardPayload: landed,
    };
  }

  private resolveTerminalEscape(): FishingStepResult {
    if (this.terminalResolvedThisEncounter) {
      return { snapshot: this.getSnapshot(), consumeLure: false };
    }
    this.terminalResolvedThisEncounter = true;
    this.lineTension = 0;
    this.dazeRemainingSec = 0;
    const consume = !this.lureConsumedThisCast;
    this.lureConsumedThisCast = true;
    this.hooks.onLineSnapOrEscape?.('escaped');
    this.resetToIdle('fish_lost');
    const snap = this.getSnapshot();
    this.notifyFrameListeners(snap);
    return { snapshot: snap, consumeLure: consume };
  }

  /**
   * Bottom-Right Contextual Action Button tap:
   * - In STRIKE_WINDOW: attempts to Hook (Branch A lure stolen, Branch C instant-catch, Branch D live fish encounter)
   * - In REELING / DAZE_REELER: safely ignored! (Catch triggers automatically when Fish Health reaches 0 during Reeler.)
   */
  public pressActionButton(): FishingStepResult {
    if (this.phase === 'WAITING') {
      const minPen = Math.max(0.5, this.config.spook_penalty_min_sec ?? 2.5);
      const maxPen = Math.max(minPen, this.config.spook_penalty_max_sec ?? 4.0);
      const penaltySec = minPen + this.rng() * (maxPen - minPen);
      this.waitRemainingSec += penaltySec;
      this.nibbleActive = false;
      this.nibbleRemainingSec = 0;
      this.nibbleScheduleSec = this.scheduleNibblesForWait(this.waitRemainingSec);
      this.spookedMessageSec = 1.6;
      this.spookedPulseSeq += 1;
      this.hooks.onFishSpooked?.({ penaltySec });
      const snap = this.getSnapshot();
      this.notifyFrameListeners(snap);
      return { snapshot: snap, consumeLure: false };
    }

    if (this.phase === 'LAND_READY') {
      const center = this.config.land_scoop_sweet_center ?? 0.5;
      const halfW = (this.config.land_scoop_sweet_width ?? 0.24) * 0.5;
      const isPerfect =
        this.landScoopPos >= center - halfW && this.landScoopPos <= center + halfW;
      this.landPerfectNet = isPerfect;
      if (isPerfect) {
        this.hooks.onPerfectNet?.();
      }
      return this.resolveTerminalCatch();
    }

    if (this.phase === 'STRIKE_WINDOW' && this.bitePayload) {
      const payload = this.bitePayload;

      // Branch A (if trigger === "on_hook"): Lure Stolen check
      if (
        this.config.lure_stolen_trigger === 'on_hook' &&
        !this.modifiers.prevent_lure_stolen &&
        this.rng() < this.config.base_lure_stolen_chance
      ) {
        const consume = !this.lureConsumedThisCast;
        this.lureConsumedThisCast = true;
        this.hooks.onLureStolen?.();
        this.resetToIdle('lure_stolen');
        const snap = this.getSnapshot();
        this.notifyFrameListeners(snap);
        return { snapshot: snap, consumeLure: consume };
      }

      // Branch C: Instant-Catch Non-Fish Item (bypasses encounter completely!)
      if (payload.kind === 'instant_item') {
        const consume = !this.lureConsumedThisCast;
        this.lureConsumedThisCast = true;
        this.hooks.onHookSuccess?.(payload);
        this.resetToIdle('instant_catch');
        const snap = this.getSnapshot();
        this.notifyFrameListeners(snap);
        return {
          snapshot: snap,
          consumeLure: consume,
          awardPayload: payload,
        };
      }

      // Branch D: Live Fish Hooked -> Enter ACTIVE TRACKING (REELING)
      this.hooks.onHookSuccess?.(payload);
      this.initializeEncounterResources(payload);
      this.phase = 'REELING';
      this.fishPos = 0.5;
      const hookDepthStep = Math.max(0, Math.min(5, (this.effectiveDepth || 1) - 1));
      this.fishVel = (this.rng() < 0.5 ? -1 : 1) * (0.28 + hookDepthStep * 0.06);
      this.fishDesiredVel = this.fishVel;
      this.fishAccel = 0;
      this.fishFacing = this.fishVel >= 0 ? 1 : -1;
      this.fishTargetPos = Math.max(
        0.12,
        Math.min(0.88, this.fishPos + this.fishFacing * (0.24 + hookDepthStep * 0.04))
      );
      this.fishAiDecisionTimer = Math.max(0.28, 0.5 - hookDepthStep * 0.04);
      this.fishPauseTimer = 0;
      this.fishThrashPhase = this.rng() * Math.PI * 2;
      this.fishFeintTimer = 0;
      this.fishBehaviorMode = hookDepthStep >= 2 ? 'dash' : 'cruise';
      this.reticlePos = 0.5;
      this.reticleVel = 0;
      this.reticleAccel = 0;
      this.overlapping = true;
      this.fishRunActive = false;
      this.fishRunRemainingSec = 0;
      this.fishRunCooldownSec = Math.max(1.0, 2.2 - hookDepthStep * 0.22 + this.rng() * 1.1);
      this.fishRunStressSec = 0;
      const snap = this.getSnapshot();
      this.notifyFrameListeners(snap);
      return { snapshot: snap, consumeLure: false };
    }

    // Active Tracking & Daze/Reeler ignore premature button taps safely
    const snap = this.getSnapshot();
    this.notifyFrameListeners(snap);
    return { snapshot: snap, consumeLure: false };
  }

  /**
   * Begins a continuous pointer drag on the circular Reeler control during DAZE_REELER.
   * Establishes pointer baseline with zero rotation and zero damage.
   */
  public beginReelerDrag(sample: Pick<ReelerPointerSample, 'dx' | 'dy' | 'radius'>): void {
    if (this.phase !== 'DAZE_REELER' || this.terminalResolvedThisEncounter) return;
    this.reelerDragState = beginReelerDrag(
      this.reelerDragState,
      sample,
      this.getReelerMathConfig()
    );
    this.notifyFrameListeners(this.getSnapshot());
  }

  /**
   * Ends the active Reeler pointer drag without advancing the crank pin or awarding extra damage.
   */
  public endReelerDrag(): void {
    if (!this.reelerDragState.active && !this.reelerDragState.hasBaseline) return;
    this.reelerDragState = endReelerDrag(this.reelerDragState);
    this.notifyFrameListeners(this.getSnapshot());
  }

  /**
   * Processes a live pointer drag sample on the circular Reeler control during DAZE_REELER.
   * Uses the lag-behind mechanical speed limiter so overspeed input lags the pin with zero excess damage.
   */
  public moveReelerDrag(
    sample: ReelerPointerSample
  ): FishingStepResult & { reelerStep: ReelerStepOutput } {
    return this.applyReelerPointerSample(sample);
  }

  /**
   * Processes a live pointer drag sample on the circular Reeler control during DAZE_REELER.
   * Only valid counterclockwise angular distance accepted by the pace limiter advances the pin and damages Fish Health.
   */
  public applyReelerPointerSample(
    sample: ReelerPointerSample
  ): FishingStepResult & { reelerStep: ReelerStepOutput } {
    if (this.phase !== 'DAZE_REELER' || this.terminalResolvedThisEncounter) {
      return {
        snapshot: this.getSnapshot(),
        consumeLure: false,
        reelerStep: {
          accepted: false,
          nextPinAngleRad: this.reelerPinAngleRad,
          deltaCcwRad: 0,
          rotationFraction: 0,
          damageDealt: 0,
          speedMultiplier: 1,
          angularSpeedRad: 0,
          rejectedReason: 'clockwise_or_zero',
        },
      };
    }

    const dragRes = stepReelerDrag(
      this.reelerDragState,
      sample,
      this.getEffectiveRodDamagePower(),
      this.getReelerMathConfig()
    );
    this.reelerDragState = dragRes.state;
    if (dragRes.emitOverspeedPulse) {
      this.reelerSpeedLimitPulseSeq += 1;
      this.hooks.onReelerOverspeed?.({
        overSpeedRatio: dragRes.overSpeedRatio ?? 0,
        lagDeltaRad: dragRes.lagDeltaRad ?? 0,
      });
    }
    const committed = this.commitReelerStep(dragRes);
    if (!dragRes.accepted || dragRes.damageDealt <= 0) {
      // Keep lag/overspeed UI state updated even on baseline resets or rejected samples
      this.notifyFrameListeners(committed.snapshot);
    }
    return committed;
  }

  /**
   * Applies a target counterclockwise angle directly on the circular Reeler rail (useful for deterministic testing & keyboard/assistive fallback).
   */
  public applyReelerAngle(
    targetCcwAngleRad: number,
    dtSec: number
  ): FishingStepResult & { reelerStep: ReelerStepOutput } {
    if (this.phase !== 'DAZE_REELER' || this.terminalResolvedThisEncounter) {
      return {
        snapshot: this.getSnapshot(),
        consumeLure: false,
        reelerStep: {
          accepted: false,
          nextPinAngleRad: this.reelerPinAngleRad,
          deltaCcwRad: 0,
          rotationFraction: 0,
          damageDealt: 0,
          speedMultiplier: 1,
          angularSpeedRad: 0,
          rejectedReason: 'clockwise_or_zero',
        },
      };
    }

    const stepOut = evaluateReelerAngleStep(
      this.reelerPinAngleRad,
      targetCcwAngleRad,
      dtSec,
      this.getEffectiveRodDamagePower(),
      this.getReelerMathConfig()
    );
    const committed = this.commitReelerStep(stepOut);
    if (stepOut.accepted && this.phase === 'DAZE_REELER') {
      this.reelerDragState = {
        ...this.reelerDragState,
        acceptedUnwrappedAngle: this.reelerPinAngleRad,
        requestedUnwrappedAngle: this.reelerPinAngleRad,
        reelerPinAngleRad: this.reelerPinAngleRad,
        previousPointerCcw: this.reelerPinAngleRad,
      };
    }
    return committed;
  }

  private commitReelerStep(
    stepOut: ReelerStepOutput
  ): FishingStepResult & { reelerStep: ReelerStepOutput } {
    if (!stepOut.accepted || stepOut.damageDealt <= 0) {
      return { snapshot: this.getSnapshot(), consumeLure: false, reelerStep: stepOut };
    }

    this.reelerPinAngleRad = normalizeAngle0To2Pi(stepOut.nextPinAngleRad);
    this.reelerCumulativeCcwRad += stepOut.deltaCcwRad;
    const appliedDamage = Math.min(this.fishHealth, stepOut.damageDealt);
    this.lastReelerStepDamage = appliedDamage;
    this.dazeCycleAccumulatedDamage = Math.min(
      this.dazeCycleStartHealth,
      this.dazeCycleAccumulatedDamage + appliedDamage
    );
    this.fishHealth = Math.max(0, this.fishHealth - appliedDamage);
    this.catchProgress =
      this.fishMaxHealth > 0 ? Math.max(0, Math.min(1, 1 - this.fishHealth / this.fishMaxHealth)) : 1;
    this.reelerDamagePulseSeq += 1;

    const healthRatio = this.fishMaxHealth > 0 ? Math.max(0, this.fishHealth / this.fishMaxHealth) : 0;
    this.hooks.onReelerDamage?.({
      damageDealt: appliedDamage,
      fishHealthRatio: healthRatio,
      speedMultiplier: stepOut.speedMultiplier,
      angularSpeedRad: stepOut.angularSpeedRad,
      acceptedDeltaRad: stepOut.deltaCcwRad,
    });

    if (this.fishHealth <= 1e-7) {
      this.fishHealth = 0;
      const landRes = this.enterLandReady();
      return { ...landRes, reelerStep: stepOut };
    }

    const snap = this.getSnapshot();
    this.notifyFrameListeners(snap);
    return { snapshot: snap, consumeLure: false, reelerStep: stepOut };
  }

  /**
   * Advances the fishing FSM by dt seconds.
   * When waitResolveBite is supplied, local WAITING expiry automatically calls triggerBite(waitResolveBite()).
   */
  public step(
    rawDt: number,
    waitResolveBite?: () => FishingBitePayload
  ): FishingStepResult {
    const dt = Math.max(0, Math.min(0.1, rawDt));
    if (dt === 0 || this.phase === 'IDLE_READY' || this.terminalResolvedThisEncounter) {
      return { snapshot: this.getSnapshot(), consumeLure: false };
    }

    // PHASE 2: WAITING (Active Wait: nibbles, jig cooldown, spook message)
    if (this.phase === 'WAITING') {
      if (this.jigCooldownSec > 0) {
        this.jigCooldownSec = Math.max(0, this.jigCooldownSec - dt);
      }
      if (this.spookedMessageSec > 0) {
        this.spookedMessageSec = Math.max(0, this.spookedMessageSec - dt);
      }
      if (this.nibbleActive) {
        this.nibbleRemainingSec = Math.max(0, this.nibbleRemainingSec - dt);
        if (this.nibbleRemainingSec <= 0) {
          this.nibbleActive = false;
        }
      }
      this.waitRemainingSec = Math.max(0, this.waitRemainingSec - dt);
      if (
        this.nibbleScheduleSec.length > 0 &&
        this.waitRemainingSec <= this.nibbleScheduleSec[0] &&
        this.waitRemainingSec > 0.2
      ) {
        this.nibbleScheduleSec.shift();
        this.nibbleActive = true;
        this.nibbleRemainingSec = Math.max(0.25, this.config.nibble_duration_sec ?? 0.65);
        this.nibblePulseSeq += 1;
        this.nibbleCount += 1;
        this.hooks.onNibble?.({ nibbleCount: this.nibbleCount });
      }
      if (this.waitRemainingSec <= 0) {
        this.nibbleActive = false;
        const resolved = waitResolveBite ? waitResolveBite() : this.bitePayload;
        if (resolved) {
          return this.triggerBite(resolved);
        }
      }
      const snap = this.getSnapshot();
      this.notifyFrameListeners(snap);
      return { snapshot: snap, consumeLure: false };
    }

    // PHASE 3: STRIKE_WINDOW countdown
    if (this.phase === 'STRIKE_WINDOW') {
      this.strikeRemainingSec = Math.max(0, this.strikeRemainingSec - dt);
      if (this.strikeRemainingSec <= 0) {
        const consume = !this.lureConsumedThisCast && this.config.consume_lure_on_missed_strike;
        if (consume) this.lureConsumedThisCast = true;
        this.resetToIdle('missed_strike');
        const snap = this.getSnapshot();
        this.notifyFrameListeners(snap);
        return { snapshot: snap, consumeLure: consume };
      }
      const snap = this.getSnapshot();
      this.notifyFrameListeners(snap);
      return { snapshot: snap, consumeLure: false };
    }

    // PHASE 6: LAND_READY — forgiving timed Net-Scoop climax (never loses a defeated fish)
    if (this.phase === 'LAND_READY') {
      const scoopSpeed = 0.95;
      this.landScoopPos += this.landScoopDir * scoopSpeed * dt;
      if (this.landScoopPos >= 0.96) {
        this.landScoopPos = 0.96;
        this.landScoopDir = -1;
      } else if (this.landScoopPos <= 0.04) {
        this.landScoopPos = 0.04;
        this.landScoopDir = 1;
      }
      this.landScoopRemainingSec = Math.max(0, this.landScoopRemainingSec - dt);
      if (this.landScoopRemainingSec <= 0) {
        this.landPerfectNet = false;
        return this.resolveTerminalCatch();
      }
      const snap = this.getSnapshot();
      this.notifyFrameListeners(snap);
      return { snapshot: snap, consumeLure: false };
    }

    // STATE B: DAZE / REELER — fish stays completely stationary, Stamina & Line Tension pause, hidden Daze timer ticks on realDt
    if (this.phase === 'DAZE_REELER') {
      this.fishVel = 0;
      this.fishDesiredVel = 0;
      this.fishAccel = 0;
      this.staminaRecovering = false;
      this.lineTensionDepleting = false;
      this.reelerDragState = stepReelerLagFade(this.reelerDragState, dt);

      this.dazeRemainingSec = Math.max(0, this.dazeRemainingSec - dt);
      if (this.dazeRemainingSec <= 0) {
        if (this.fishHealth <= 0) {
          return this.enterLandReady();
        }
        this.exitDazeBackToActiveTracking();
      }
      const snap = this.getSnapshot();
      this.notifyFrameListeners(snap);
      return { snapshot: snap, consumeLure: false };
    }

    // STATE A: ACTIVE TRACKING (REELING) — apply slow_motion_time_scale ONCE at the simulation-step boundary
    if (this.phase === 'REELING') {
      const slowScale = Math.max(
        0.1,
        Math.min(1.0, Number(this.config.slow_motion_time_scale ?? 0.62) || 0.62)
      );
      const simDt = dt * slowScale;
      this.stepSignatureMove(simDt);

      const depthStep = Math.max(0, Math.min(5, (this.effectiveDepth || 1) - 1));
      const unpredict = Math.max(0.4, Math.min(3.0, this.modifiers.fish_movement_unpredictability ?? 1.0));
      const depthDecisionScale = Math.max(0.62, 1.08 / Math.pow(unpredict, 0.42));

      // 1. Update Fish Run bursts (scaled by Rarity + Depth via fish_run_probability — independent of fish size)
      if (this.fishRunActive) {
        this.fishRunRemainingSec -= simDt;
        if (this.fishRunRemainingSec <= 0) {
          this.fishRunActive = false;
          this.fishRunRemainingSec = 0;
          this.fishRunStressSec = 0;
          this.fishRunCooldownSec = Math.max(1.2, 2.4 / Math.pow(unpredict, 0.25) + this.rng() * 1.25);
          this.hooks.onFishRunEnd?.();
        }
      } else {
        this.fishRunCooldownSec -= simDt;
        if (this.fishRunCooldownSec <= 0) {
          const runChance = Math.min(
            0.86,
            0.28 * Math.max(0.25, this.modifiers.fish_run_probability)
          );
          if (this.rng() < runChance) {
            this.fishRunActive = true;
            this.fishRunRemainingSec = Math.max(
              0.95,
              this.config.fish_run_duration_sec * (1 + depthStep * 0.06)
            );
            this.fishRunStressSec = 0;
            this.fishBehaviorMode = 'dash';
            const fleeRight = this.reticlePos <= 0.5 ? this.rng() < 0.72 : this.rng() < 0.28;
            this.fishTargetPos = fleeRight
              ? 0.76 + this.rng() * 0.16
              : 0.08 + this.rng() * 0.16;
            this.fishPauseTimer = 0;
            this.fishFeintTimer =
              unpredict >= 1.25 && this.rng() < Math.min(0.45, 0.18 * unpredict)
                ? Math.max(0.52, this.fishRunRemainingSec * 0.56)
                : 0;
            this.fishAiDecisionTimer = Math.max(0.56, this.fishRunRemainingSec * 0.65);
            this.hooks.onFishRunStart?.();
          } else {
            this.fishRunCooldownSec = Math.max(0.95, 1.45 - depthStep * 0.08 + this.rng() * 0.8);
          }
        }
      }

      // 2. Choose smooth AI steering targets (unpredictability scaled by Rarity + Depth)
      if (this.fishPauseTimer > 0 && !this.fishRunActive) {
        this.fishPauseTimer -= simDt;
      } else {
        if (this.fishFeintTimer > 0) {
          this.fishFeintTimer -= simDt;
          if (this.fishFeintTimer <= 0) {
            const reverseSpan = 0.22 + depthStep * 0.03 + this.rng() * 0.18;
            const revDir = this.fishVel >= 0 ? -1 : 1;
            this.fishTargetPos = Math.max(
              0.08,
              Math.min(0.92, this.fishPos + revDir * reverseSpan)
            );
            this.fishBehaviorMode = 'dash';
          }
        }

        this.fishAiDecisionTimer -= simDt;
        const distToTarget = this.fishTargetPos - this.fishPos;
        if (this.fishAiDecisionTimer <= 0 || Math.abs(distToTarget) < 0.045) {
          const roll = this.rng();
          const pauseChance = Math.max(0.05, 0.19 / Math.pow(unpredict, 0.55));
          const feintChance = Math.min(0.32, 0.09 * unpredict);
          const thrashChance = Math.min(0.38, 0.15 * unpredict);

          if (!this.fishRunActive && roll < pauseChance) {
            this.fishPauseTimer = (0.24 + this.rng() * 0.24) * depthDecisionScale;
            this.fishBehaviorMode = 'cruise';
            this.fishAiDecisionTimer = this.fishPauseTimer + 0.45 * depthDecisionScale;
          } else if (roll < pauseChance + feintChance) {
            this.fishBehaviorMode = 'feint';
            const goRight = this.fishPos < 0.5 ? this.rng() < 0.72 : this.rng() < 0.28;
            this.fishTargetPos = goRight ? 0.66 + this.rng() * 0.25 : 0.09 + this.rng() * 0.25;
            const dur = (0.74 + this.rng() * 0.40) * depthDecisionScale;
            this.fishFeintTimer = Math.max(0.42, dur * 0.54);
            this.fishAiDecisionTimer = dur;
          } else if (roll < pauseChance + feintChance + thrashChance) {
            this.fishBehaviorMode = 'thrash';
            const awayFromReticle = this.fishPos >= this.reticlePos ? 1 : -1;
            const span = 0.24 + this.rng() * 0.28;
            this.fishTargetPos = Math.max(
              0.08,
              Math.min(0.92, this.fishPos + awayFromReticle * span)
            );
            this.fishAiDecisionTimer = (0.66 + this.rng() * 0.46) * depthDecisionScale;
          } else {
            this.fishBehaviorMode = 'dash';
            this.fishTargetPos =
              this.fishPos < 0.5 ? 0.58 + this.rng() * 0.32 : 0.10 + this.rng() * 0.32;
            this.fishAiDecisionTimer = (0.70 + this.rng() * 0.48) * depthDecisionScale;
          }
        }
      }

      // 3. Sub-stepped Second-Order Inertia & Momentum Physics (ice-sliding Capture Box + smooth U-turns)
      const damping = Math.max(0.5, this.modifiers.fish_resistance_damping);
      const baseSpeed =
        (0.39 * Math.max(0.36, Math.min(2.45, this.modifiers.fish_move_speed))) /
        Math.pow(damping, 0.3);
      const runBoost = Math.max(
        1.12,
        Math.min(1.48, this.config.fish_run_speed_multiplier * 0.88 + depthStep * 0.03)
      );
      const speedMult = this.fishRunActive
        ? runBoost
        : this.fishBehaviorMode === 'dash'
          ? 1.08
          : this.fishBehaviorMode === 'thrash'
            ? 1.04
            : 0.96;
      const maxFishSpeedCap = this.fishRunActive ? 0.98 : 0.8;
      const maxFishSpeed = Math.max(0.24, Math.min(maxFishSpeedCap, baseSpeed * speedMult));

      const reticleSpeedMult = Math.max(0.35, this.modifiers.reticle_speed_multiplier ?? 1.0);
      const effectiveAccel = this.config.reticle_accel * reticleSpeedMult;
      const maxR = Math.max(0.1, this.config.reticle_max_speed * reticleSpeedMult);
      const halfZone = Math.max(0.04, Math.min(0.45, this.modifiers.target_zone_width * 0.5));
      const keyboardDir = (this.inputRight ? 1 : 0) - (this.inputLeft ? 1 : 0);

      const subSteps = Math.max(1, Math.min(8, Math.ceil(simDt / 0.0125)));
      const subDt = simDt / subSteps;

      const fishInertiaMass = Math.max(1.05, (1.28 + depthStep * 0.05) * Math.pow(damping, 0.38));
      const fishSteeringStiffness = Math.min(
        4.2,
        ((this.fishRunActive ? 3.5 : 2.7) *
          (1 + depthStep * 0.05) *
          Math.min(1.75, Math.max(0.65, this.modifiers.fish_move_speed * 0.75))) /
          fishInertiaMass
      );
      const intentSlewRate = (this.fishRunActive ? 3.3 : 2.35) + depthStep * 0.16;
      const waveFreq = 1.65 + depthStep * 0.24;

      for (let s = 0; s < subSteps; s++) {
        // --- 3A. Fish fluid momentum integration ---
        this.fishThrashPhase += subDt * waveFreq;

        let targetDesiredVel = 0;
        if (this.fishPauseTimer > 0 && !this.fishRunActive) {
          targetDesiredVel = 0;
        } else {
          const steerError = this.fishTargetPos - this.fishPos;
          const smoothSteer = Math.tanh(steerError * (2.6 + depthStep * 0.22));
          targetDesiredVel = smoothSteer * maxFishSpeed;

          const waveWeight =
            this.fishBehaviorMode === 'thrash'
              ? 0.12
              : this.fishRunActive && depthStep >= 2
                ? 0.09
                : 0.05;
          const swimWave =
            (Math.sin(this.fishThrashPhase) + 0.4 * Math.sin(this.fishThrashPhase * 1.618)) * 0.65;
          targetDesiredVel += swimWave * waveWeight * maxFishSpeed;

          if (this.fishPos < 0.15) {
            const wallProx = (0.15 - this.fishPos) / 0.12;
            targetDesiredVel += wallProx * wallProx * maxFishSpeed * 1.05;
            if (this.fishVel < 0) {
              this.fishVel *= Math.exp(-12.0 * wallProx * subDt);
            }
          } else if (this.fishPos > 0.85) {
            const wallProx = (this.fishPos - 0.85) / 0.12;
            targetDesiredVel -= wallProx * wallProx * maxFishSpeed * 1.05;
            if (this.fishVel > 0) {
              this.fishVel *= Math.exp(-12.0 * wallProx * subDt);
            }
          }

          const velCap = maxFishSpeed * 1.06;
          targetDesiredVel = Math.max(-velCap, Math.min(velCap, targetDesiredVel));
        }

        this.fishDesiredVel +=
          (targetDesiredVel - this.fishDesiredVel) * (1 - Math.exp(-intentSlewRate * subDt));
        const rawFishForce = (this.fishDesiredVel - this.fishVel) * fishSteeringStiffness;
        this.fishAccel += (rawFishForce - this.fishAccel) * (1 - Math.exp(-7.5 * subDt));
        this.fishVel += this.fishAccel * subDt;
        this.fishVel *= Math.exp(-0.55 * subDt);
        this.fishPos += this.fishVel * subDt;

        if (this.fishPos <= 0.03) {
          this.fishPos = 0.03;
          if (this.fishVel < 0) {
            this.fishVel = 0;
            this.fishAccel = Math.max(0, this.fishAccel * 0.4);
          }
          if (this.fishTargetPos < 0.25) {
            this.fishTargetPos = 0.34 + this.rng() * 0.52;
          }
        } else if (this.fishPos >= 0.97) {
          this.fishPos = 0.97;
          if (this.fishVel > 0) {
            this.fishVel = 0;
            this.fishAccel = Math.min(0, this.fishAccel * 0.4);
          }
          if (this.fishTargetPos > 0.75) {
            this.fishTargetPos = 0.14 + this.rng() * 0.52;
          }
        }

        // --- 3B. Drag Box ice-sliding momentum integration ---
        let dir = 0;
        if (this.reticlePullTargetNormX !== null) {
          const clampedTarget = Math.max(halfZone, Math.min(1 - halfZone, this.reticlePullTargetNormX));
          const err = clampedTarget - this.reticlePos;
          const targetDeadband = 0.008;
          const arrivalRampSpan = 0.085;
          if (Math.abs(err) > targetDeadband) {
            const ramp = Math.min(1, (Math.abs(err) - targetDeadband) / arrivalRampSpan);
            dir = Math.sign(err) * Math.max(0.18, ramp);
          }
        } else if (this.analogAxis !== null) {
          dir = Math.max(-1, Math.min(1, this.analogAxis));
        } else {
          dir = keyboardDir;
        }

        const isSteering = Math.abs(dir) > 0.001;
        if (isSteering) {
          const opposing = dir * this.reticleVel < 0;
          const speedRatio = Math.min(1, Math.abs(this.reticleVel) / maxR);
          const counterTorque = opposing ? 1.48 + speedRatio * 0.44 : 1.0;
          const targetReticleAccel = dir * effectiveAccel * counterTorque;
          this.reticleAccel +=
            (targetReticleAccel - this.reticleAccel) * (1 - Math.exp(-24 * subDt));
          this.reticleVel += this.reticleAccel * subDt;
        } else {
          this.reticleAccel = 0;
        }

        const dragRate = isSteering
          ? this.config.reticle_drag * (0.22 + (1 - Math.abs(dir)) * 0.45)
          : this.config.reticle_drag;
        this.reticleVel *= Math.exp(-dragRate * subDt);
        if (!isSteering && Math.abs(this.reticleVel) < 0.0004) {
          this.reticleVel = 0;
        }
        this.reticleVel = Math.max(-maxR, Math.min(maxR, this.reticleVel));
        this.reticlePos += this.reticleVel * subDt;

        // Clean edge clamping: remove outward velocity only (zero artificial rebound)
        if (this.reticlePos <= halfZone) {
          this.reticlePos = halfZone;
          if (this.reticleVel < 0) {
            this.reticleVel = 0;
            this.reticleAccel = Math.max(0, this.reticleAccel);
          }
        } else if (this.reticlePos >= 1 - halfZone) {
          this.reticlePos = 1 - halfZone;
          if (this.reticleVel > 0) {
            this.reticleVel = 0;
            this.reticleAccel = Math.min(0, this.reticleAccel);
          }
        }
      }

      if (Math.abs(this.fishVel) > 0.015) {
        this.fishFacing = this.fishVel >= 0 ? 1 : -1;
      }

      const reticleSpeedRatio = maxR > 0 ? Math.min(1, Math.abs(this.reticleVel) / maxR) : 0;
      if (reticleSpeedRatio > 0.14) {
        this.hooks.onWaterGlide?.({ speedRatio: reticleSpeedRatio });
      }

      // 4. Overlap check & Independent Resource Updates (Fish Stamina + Line Tension on simDt)
      const dist = Math.abs(this.fishPos - this.reticlePos);
      this.overlapping = dist <= halfZone + 0.018;

      const inDazeRecoveryGrace = this.dazeRecoveryGraceSec > 0;
      if (inDazeRecoveryGrace) {
        this.dazeRecoveryGraceSec = Math.max(0, this.dazeRecoveryGraceSec - simDt);
      }

      if (this.overlapping) {
        this.staminaOutsideElapsedSec = 0;
        this.staminaRecovering = false;
        this.lineTensionOutsideElapsedSec = 0;
        this.lineTensionDepleting = false;
        this.fishRunStressSec = Math.max(0, this.fishRunStressSec - simDt * 1.8);

        const reelStrength = this.getEffectiveRodReelStrength();
        this.fishStamina = Math.max(0, this.fishStamina - reelStrength * simDt);
      } else {
        const staminaDelay = Math.max(0.05, Number(this.config.stamina_recovery_delay_sec) || 0.85);
        const prevStaminaOutside = this.staminaOutsideElapsedSec;
        this.staminaOutsideElapsedSec += simDt;
        if (this.staminaOutsideElapsedSec > staminaDelay) {
          const prevOver = Math.max(0, prevStaminaOutside - staminaDelay);
          const currOver = this.staminaOutsideElapsedSec - staminaDelay;
          const recoverDt = Math.max(0, currOver - prevOver);
          const fixedRecoveryRate = Math.max(0.1, Number(this.config.stamina_recovery_rate_per_sec) || 12);
          this.fishStamina = Math.min(this.fishMaxStamina, this.fishStamina + fixedRecoveryRate * recoverDt);
          this.staminaRecovering = this.fishStamina < this.fishMaxStamina;
        } else {
          this.staminaRecovering = false;
        }

        if (inDazeRecoveryGrace) {
          this.lineTensionOutsideElapsedSec = 0;
          this.lineTensionDepleting = false;
        } else {
          const tensionGrace = Math.max(0.01, Number(this.config.line_tension_grace_sec) || 0.32);
          const prevTensionOutside = this.lineTensionOutsideElapsedSec;
          this.lineTensionOutsideElapsedSec += simDt;
          if (this.lineTensionOutsideElapsedSec > tensionGrace) {
            const prevOver = Math.max(0, prevTensionOutside - tensionGrace);
            const currOver = this.lineTensionOutsideElapsedSec - tensionGrace;
            const depleteDt = Math.max(0, currOver - prevOver);
            const depletionRate = this.getEffectiveLineTensionDepletionRate();
            this.lineTension = Math.max(0, this.lineTension - depletionRate * depleteDt);
            this.lineTensionDepleting = true;
          } else {
            this.lineTensionDepleting = false;
          }
        }

        if (this.fishRunActive) {
          this.fishRunStressSec += simDt;
        }
      }

      const staminaRatio = this.fishMaxStamina > 0 ? this.fishStamina / this.fishMaxStamina : 0;
      const tensionRatio = this.lineTensionMax > 0 ? this.lineTension / this.lineTensionMax : 0;
      const stress = this.overlapping ? 0 : Math.min(1, 0.35 + (1 - tensionRatio) * 0.65);

      this.hooks.onReelStateChange?.({
        overlapping: this.overlapping,
        stress,
        fishRunActive: this.fishRunActive,
        catchProgress: this.catchProgress,
        staminaRatio,
        lineTensionRatio: tensionRatio,
      });

      // 5. Authoritative State Transitions:
      //    - Line Tension reaching 0 immediately triggers Escape regardless of Stamina or Health
      //    - Fish Stamina reaching 0 immediately triggers Daze / Reeler
      if (this.lineTension <= 0) {
        return this.resolveTerminalEscape();
      }

      if (this.fishStamina <= 0) {
        this.enterDazeReelerPhase();
      }
    }

    const snap = this.getSnapshot();
    this.notifyFrameListeners(snap);
    return { snapshot: snap, consumeLure: false };
  }

  public forceReset(): void {
    if (this.phase === 'WAITING') {
      this.hooks.onWaitLoopStop?.();
    }
    this.resetToIdle(null);
    this.notifyFrameListeners(this.getSnapshot());
  }

  private resolveMoveForArchetype(): FishSignatureMoveType {
    switch (this.fishArchetype) {
      case 'sprinter':
        return 'jet_dash';
      case 'tank':
        return 'deep_dive';
      case 'trickster':
        return 'mirage_feint';
      case 'apex':
        this.apexToggle = !this.apexToggle;
        return this.apexToggle ? 'jet_dash' : 'deep_dive';
      case 'cruiser':
      default:
        return 'current_surge';
    }
  }

  private stepSignatureMove(simDt: number): void {
    const minCd = Math.max(1.5, this.config.signature_cooldown_min_sec ?? 3.4);
    const maxCd = Math.max(minCd, this.config.signature_cooldown_max_sec ?? 5.2);
    const telegraphSec = Math.max(0.4, this.config.signature_telegraph_sec ?? 0.85);

    if (this.signaturePhase === 'none') {
      this.decoyFishPos = null;
      this.signatureCooldownSec -= simDt;
      if (this.signatureCooldownSec <= 0) {
        const move = this.resolveMoveForArchetype();
        this.signatureMove = move;
        this.signaturePhase = 'telegraph';
        this.signatureTotalSec = telegraphSec;
        this.signatureRemainingSec = telegraphSec;
        this.signatureElapsedSec = 0;
        this.hooks.onSignatureTelegraph?.({ move, archetype: this.fishArchetype });
      }
      return;
    }

    this.signatureRemainingSec -= simDt;
    this.signatureElapsedSec += simDt;

    if (this.signaturePhase === 'telegraph') {
      if (this.signatureRemainingSec <= 0) {
        this.signaturePhase = 'active';
        this.signatureElapsedSec = 0;
        const activeDur =
          this.signatureMove === 'jet_dash'
            ? 1.25
            : this.signatureMove === 'mirage_feint'
              ? 1.4
              : this.signatureMove === 'deep_dive'
                ? 1.8
                : 1.65;
        this.signatureTotalSec = activeDur;
        this.signatureRemainingSec = activeDur;
        if (this.signatureMove === 'jet_dash') {
          this.fishTargetPos = this.fishPos < 0.5 ? 0.88 : 0.12;
          this.fishBehaviorMode = 'dash';
          this.fishRunActive = true;
          this.fishRunRemainingSec = Math.max(this.fishRunRemainingSec, 0.9);
        } else if (this.signatureMove === 'mirage_feint') {
          this.decoyFishPos = Math.max(0.08, Math.min(0.92, 1.0 - this.fishPos));
        }
        if (this.signatureMove) {
          this.hooks.onSignatureActive?.({ move: this.signatureMove, archetype: this.fishArchetype });
        }
      }
      return;
    }

    // Active phase effects (gentle, readable, uses existing Left/Right/Slider controls)
    if (this.signatureMove === 'current_surge') {
      const drift = Math.sin(this.signatureElapsedSec * 3.8) * 0.08 * simDt;
      this.fishPos = Math.max(0.06, Math.min(0.94, this.fishPos + drift));
      this.reticlePos = Math.max(0.08, Math.min(0.92, this.reticlePos + drift * 0.85));
    } else if (this.signatureMove === 'deep_dive') {
      // Heavier steering feel during Tank Deep Dive
      this.reticleVel *= Math.max(0, 1 - 1.85 * simDt);
    } else if (this.signatureMove === 'mirage_feint') {
      this.decoyFishPos = Math.max(0.08, Math.min(0.92, 1.0 - this.fishPos));
    }

    if (this.signatureRemainingSec <= 0) {
      this.signaturePhase = 'none';
      this.signatureMove = null;
      this.signatureRemainingSec = 0;
      this.signatureTotalSec = 0;
      this.decoyFishPos = null;
      const cdBase = minCd + this.rng() * (maxCd - minCd);
      this.signatureCooldownSec = this.secondWindActive ? cdBase * 0.78 : cdBase;
    }
  }

  private resetToIdle(event: FishingMinigameSnapshot['lastEvent']): void {
    this.phase = 'IDLE_READY';
    this.waitRemainingSec = 0;
    this.strikeRemainingSec = 0;
    this.strikeTotalSec = 0;
    this.fishRunActive = false;
    this.fishRunRemainingSec = 0;
    this.fishRunStressSec = 0;
    this.inputLeft = false;
    this.inputRight = false;
    this.analogAxis = null;
    this.reticlePullTargetNormX = null;
    this.fishDesiredVel = 0;
    this.fishAccel = 0;
    this.reticleVel = 0;
    this.reticleAccel = 0;
    this.dazeRemainingSec = 0;
    this.staminaOutsideElapsedSec = 0;
    this.staminaRecovering = false;
    this.lineTensionOutsideElapsedSec = 0;
    this.lineTensionDepleting = false;
    this.reelerPinAngleRad = 0;
    this.reelerCumulativeCcwRad = 0;
    this.reelerDragState = createReelerDragState(0);
    this.reelerSpeedLimitPulseSeq = 0;
    this.nibbleActive = false;
    this.nibbleRemainingSec = 0;
    this.nibbleScheduleSec = [];
    this.jigCooldownSec = 0;
    this.spookedMessageSec = 0;
    this.hookBonusActive = false;
    this.signatureMove = null;
    this.signaturePhase = 'none';
    this.signatureRemainingSec = 0;
    this.signatureTotalSec = 0;
    this.decoyFishPos = null;
    this.secondWindActive = false;
    this.landScoopPos = 0.08;
    this.landScoopDir = 1;
    this.landScoopRemainingSec = 0;
    this.catchProgress = 0;
    this.bitePayload = null;
    this.lureConsumedThisCast = false;
    this.lastEvent = event;
  }
}
