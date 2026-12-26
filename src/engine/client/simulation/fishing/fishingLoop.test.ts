import test from 'node:test';
import assert from 'node:assert/strict';
import {
  DEFAULT_REELER_MAX_ANGULAR_SPEED_RAD,
} from '@client/simulation/fishing/fishingReelerMath.ts';
import {
  FishingMinigameController,
  type FishingBitePayload,
  type FishingModifiers,
} from '@client/simulation/fishing/index.ts';
import { ITEM_IDS } from '@data/items/index.ts';
import {
  FISH_ARCHETYPE_SPECS,
  POND_BAIT_SPECS,
  POND_FISH_SPECS,
  POND_ITEM_IDS,
  POND_ROD_SPECS,
  POND_STARTER_KIT_GRANTS,
  computeEffectivePondRodStats,
  computePondCombatStats,
  computeRodXpGain,
  getPondFishByTier,
  getRodMkUpgradeRecipe,
  isPondBaitItemId,
  isPondRodItemId,
  isRodUpgradeReady,
  rollPondFishCatch,
  rollPondHookedFish,
} from '@data/items/pond.ts';
import { WORN_HAND_ITEM_SPECS } from '@client/assets/character/wearableHandItemArt.ts';

function makeModifiers(overrides: Partial<FishingModifiers> = {}): FishingModifiers {
  return {
    target_zone_width: 0.45,
    reticle_speed_multiplier: 1.5,
    fish_resistance_damping: 1.2,
    progress_fill_rate: 1.2,
    fish_move_speed: 0.25,
    fish_run_probability: 0.0,
    fish_movement_unpredictability: 0.2,
    strike_window_duration: 2.0,
    bite_wait_rate: 1.0,
    small_bite_sensitivity: 0.8,
    prevent_lure_stolen: true,
    rod_reel_strength: 60,
    rod_damage_power: 60,
    rod_line_tension_capacity: 120,
    fish_max_stamina: 30,
    fish_max_health: 60,
    fish_line_tension_depletion_rate: 30,
    fish_rarity: 'common',
    fish_daze_min_sec: 1.2,
    fish_daze_max_sec: 1.2,
    ...overrides,
  };
}

function makeBite(depth = 1): FishingBitePayload {
  const pool = getPondFishByTier(depth === 3 ? 'grotto' : depth === 2 ? 'deep' : 'shallow');
  const fish = pool[0];
  return {
    kind: 'fish',
    itemId: fish.itemId,
    name: fish.name,
    depth,
    weightGrams: fish.minWeightGrams + 50,
    sizeTier: 'medium',
    rarity: 'common',
    difficulty: fish.difficulty,
    fishRunBias: 0.5,
  };
}

test('full fishing loop: cast -> wait -> strike -> reel -> daze -> catch_landed', () => {
  const ctrl = new FishingMinigameController({ rng: () => 0.5 });

  const cast = ctrl.startCast({
    bobberTx: 10,
    bobberTy: 10,
    effectiveDepth: 1,
    facing: 1,
    waitDurationSec: 0.2,
    bitePayload: makeBite(1),
    modifiers: makeModifiers(),
  });
  assert.equal(cast.snapshot.phase, 'WAITING');

  let snap = cast.snapshot;
  for (let i = 0; i < 10 && snap.phase === 'WAITING'; i++) {
    snap = ctrl.step(0.05).snapshot;
  }
  assert.equal(snap.phase, 'STRIKE_WINDOW');

  const hook = ctrl.pressActionButton();
  assert.equal(hook.snapshot.phase, 'REELING');
  snap = hook.snapshot;

  for (let i = 0; i < 120 && snap.phase === 'REELING'; i++) {
    ctrl.setReticlePullTarget(snap.fishPos);
    snap = ctrl.step(0.05).snapshot;
  }
  assert.equal(snap.phase, 'DAZE_REELER');
  assert.ok(snap.dazeCycleCount >= 1);

  const holdOmega = DEFAULT_REELER_MAX_ANGULAR_SPEED_RAD * 0.65;
  for (let i = 0; i < 200 && snap.phase === 'DAZE_REELER'; i++) {
    snap = ctrl.applyReelerAngle(snap.reelerPinAngleRad + holdOmega * 0.05, 0.05).snapshot;
  }
  assert.equal(snap.phase, 'LAND_READY');

  const landRes = ctrl.pressActionButton();
  assert.equal(landRes.snapshot.phase, 'IDLE_READY');
  assert.equal(landRes.snapshot.lastEvent, 'catch_landed');
  assert.ok(landRes.awardPayload, 'Expected awardPayload on catch_landed');
});

test('active wait: nibbles, jig cooldown/trim, and early-hook spook preserve cast', () => {
  const ctrl = new FishingMinigameController({ rng: () => 0.5 });
  const cast = ctrl.startCast({
    bobberTx: 8,
    bobberTy: 8,
    effectiveDepth: 1,
    facing: 1,
    waitDurationSec: 6.0,
    bitePayload: makeBite(1),
    modifiers: makeModifiers(),
  });
  assert.equal(cast.snapshot.phase, 'WAITING');

  // Jig trims wait time and enters cooldown
  const jig = ctrl.triggerJig();
  assert.ok(jig.snapshot.waitRemainingSec < 6.0);
  assert.ok(jig.snapshot.jigCooldownSec > 0);
  const blockedJig = ctrl.triggerJig();
  assert.equal(blockedJig.snapshot.jigPulseSeq, jig.snapshot.jigPulseSeq);

  // Early hook during WAITING spooks the fish and adds wait time without cancelling
  const beforeSpook = ctrl.getSnapshot().waitRemainingSec;
  const spook = ctrl.pressActionButton();
  assert.equal(spook.snapshot.phase, 'WAITING');
  assert.ok(spook.snapshot.waitRemainingSec > beforeSpook + 2.0);
  assert.ok(spook.snapshot.spookedPulseSeq >= 1);
});

test('LAND_READY auto-completes catch on timeout so defeated fish is never lost', () => {
  const ctrl = new FishingMinigameController({ rng: () => 0.5 });
  let snap = ctrl.startCast({
    bobberTx: 6,
    bobberTy: 6,
    effectiveDepth: 1,
    facing: 1,
    waitDurationSec: 0.05,
    bitePayload: makeBite(1),
    modifiers: makeModifiers({ fish_max_health: 10 }),
  }).snapshot;
  for (let i = 0; i < 10 && snap.phase === 'WAITING'; i++) snap = ctrl.step(0.05).snapshot;
  snap = ctrl.pressActionButton().snapshot;
  for (let i = 0; i < 120 && snap.phase === 'REELING'; i++) {
    ctrl.setReticlePullTarget(snap.fishPos);
    snap = ctrl.step(0.05).snapshot;
  }
  const holdOmega = DEFAULT_REELER_MAX_ANGULAR_SPEED_RAD * 0.65;
  for (let i = 0; i < 80 && snap.phase === 'DAZE_REELER'; i++) {
    snap = ctrl.applyReelerAngle(snap.reelerPinAngleRad + holdOmega * 0.05, 0.05).snapshot;
  }
  assert.equal(snap.phase, 'LAND_READY');

  let caughtPayload: FishingBitePayload | undefined;
  for (let i = 0; i < 80 && snap.phase === 'LAND_READY'; i++) {
    const res = ctrl.step(0.05);
    snap = res.snapshot;
    if (res.awardPayload) caughtPayload = res.awardPayload;
  }
  assert.equal(snap.phase, 'IDLE_READY');
  assert.equal(snap.lastEvent, 'catch_landed');
  assert.equal(snap.landPerfectNet, false);
  assert.ok(caughtPayload, 'Expected awardPayload on timeout auto-land');
});

test('daze recovery grants 1.0s grace buffer before line tension drains', () => {
  const ctrl = new FishingMinigameController({ rng: () => 0.5 });
  let snap = ctrl.startCast({
    bobberTx: 4,
    bobberTy: 4,
    effectiveDepth: 2,
    facing: 1,
    waitDurationSec: 0.05,
    bitePayload: makeBite(2),
    modifiers: makeModifiers({
      fish_max_health: 500,
      fish_daze_min_sec: 0.4,
      fish_daze_max_sec: 0.4,
      target_zone_width: 0.12,
      fish_line_tension_depletion_rate: 45,
      rod_line_tension_capacity: 100,
    }),
  }).snapshot;

  snap = ctrl.step(0.1).snapshot;
  assert.equal(snap.phase, 'STRIKE_WINDOW');
  snap = ctrl.pressActionButton().snapshot;
  assert.equal(snap.phase, 'REELING');

  for (let i = 0; i < 120 && snap.phase === 'REELING'; i++) {
    ctrl.setReticlePullTarget(snap.fishPos);
    snap = ctrl.step(0.05).snapshot;
  }
  assert.equal(snap.phase, 'DAZE_REELER');
  const tensionAtDaze = snap.lineTension;

  for (let i = 0; i < 40 && snap.phase === 'DAZE_REELER'; i++) {
    snap = ctrl.step(0.05).snapshot;
  }
  assert.equal(snap.phase, 'REELING');

  for (let i = 0; i < 16; i++) {
    ctrl.setReticlePullTarget(snap.fishPos > 0.5 ? 0.0 : 1.0);
    snap = ctrl.step(0.05).snapshot;
  }
  assert.equal(snap.lineTension, tensionAtDaze);
  assert.equal(snap.lineTensionDepleting, false);

  for (let i = 0; i < 40; i++) {
    ctrl.setReticlePullTarget(snap.fishPos > 0.5 ? 0.0 : 1.0);
    snap = ctrl.step(0.05).snapshot;
  }
  assert.ok(snap.lineTension < tensionAtDaze);
});

test('1.5x fish baseHealth scales smoothly by size (0.75x Tiny -> 1.65x Huge)', () => {
  assert.equal(POND_FISH_SPECS.length, 10);
  for (const fish of POND_FISH_SPECS) {
    assert.ok(FISH_ARCHETYPE_SPECS[fish.archetype]);
    assert.ok(fish.baseHealth >= 98 && fish.baseHealth <= 353);
    const tiny = computePondCombatStats({ fish, weightGrams: fish.minWeightGrams, rodItemId: POND_ITEM_IDS.POND_ROD_BAMBOO });
    const huge = computePondCombatStats({ fish, weightGrams: fish.maxWeightGrams, rodItemId: POND_ITEM_IDS.POND_ROD_BAMBOO });
    assert.equal(tiny.fishMaxHealth, Math.round(fish.baseHealth * 0.75));
    assert.equal(huge.fishMaxHealth, Math.round(fish.baseHealth * 1.65));
    assert.ok(huge.fishMaxStamina > tiny.fishMaxStamina);
    assert.ok(huge.fishLineTensionDepletionRate > tiny.fishLineTensionDepletionRate);
  }
});

test('hooked fish species & weight are preserved verbatim with zero post-fight weight change', () => {
  const hooked = rollPondHookedFish({
    pondTier: 'grotto',
    rodItemId: POND_ITEM_IDS.POND_ROD_PRISMATIC,
    rodLevel: 5,
    mkRank: 3,
    rng: () => 0.4,
  });
  const landed = rollPondFishCatch({
    pondTier: 'grotto',
    rodItemId: POND_ITEM_IDS.POND_ROD_PRISMATIC,
    qualityScore: 0.95,
    isPerfect: true,
    hookedFishItemId: hooked.fish.itemId,
    hookedWeightGrams: hooked.weightGrams,
    rng: () => 0.1,
  });
  assert.equal(landed.fish.itemId, hooked.fish.itemId);
  assert.equal(landed.weightGrams, hooked.weightGrams);
  assert.equal(landed.bonusCatalyst, true);
});

test('Personal Rod XP, Mk upgrades, and held Pond Rod specs work end to end', () => {
  const base = computeEffectivePondRodStats(POND_ITEM_IDS.POND_ROD_BAMBOO, 1, 1);
  const master = computeEffectivePondRodStats(POND_ITEM_IDS.POND_ROD_BAMBOO, 10, 5);
  assert.equal(master.castRangeTiles, base.castRangeTiles + 1);
  assert.ok(master.reelerDamagePower > base.reelerDamagePower);
  assert.ok(master.reelStaminaDrain > base.reelStaminaDrain);
  assert.ok(master.lineTensionCapacity > base.lineTensionCapacity);

  assert.equal(isRodUpgradeReady(2, 1), false);
  assert.equal(isRodUpgradeReady(3, 1), true);
  assert.equal(isRodUpgradeReady(10, 5), false);

  const mk2 = getRodMkUpgradeRecipe(POND_ITEM_IDS.POND_ROD_BAMBOO, 2);
  assert.equal(mk2.aquabits, 25);
  assert.equal(mk2.aquaBytes, 0);

  const mk4 = getRodMkUpgradeRecipe(POND_ITEM_IDS.POND_ROD_BAMBOO, 4);
  assert.equal(mk4.aquabits, 25);
  assert.equal(mk4.aquaBytes, 1);

  const mk5 = getRodMkUpgradeRecipe(POND_ITEM_IDS.POND_ROD_BAMBOO, 5);
  assert.equal(mk5.requiredRodLevel, 10);
  assert.equal(mk5.aquabits, 0);
  assert.equal(mk5.aquaBytes, 3);
  assert.equal(mk5.signatureFishItemId, POND_ITEM_IDS.FISH_DEWDROP_DACE);

  const fish = POND_FISH_SPECS[0];
  assert.ok(computeRodXpGain({ fish, sizeTier: 'huge', isPerfect: true }) > computeRodXpGain({ fish, sizeTier: 'tiny', isPerfect: false }));

  assert.equal(POND_STARTER_KIT_GRANTS.some((g) => g.itemId === POND_ITEM_IDS.FISHING_STATION), false);
  for (const rod of POND_ROD_SPECS) {
    assert.equal(isPondRodItemId(rod.itemId), true);
    assert.ok(WORN_HAND_ITEM_SPECS[rod.itemId], `Expected worn hand spec for rod ${rod.itemId}`);
  }
  assert.equal(isPondRodItemId(ITEM_IDS.POND_ROD_BAMBOO), true);
  assert.equal(POND_BAIT_SPECS.length, 6);
  for (const bait of POND_BAIT_SPECS) {
    assert.equal(isPondBaitItemId(bait.itemId), true);
    assert.ok(bait.combatPerkLabel.length > 0);
  }
});
