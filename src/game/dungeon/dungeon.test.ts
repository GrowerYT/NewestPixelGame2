import test from 'node:test';
import assert from 'node:assert/strict';
import { ITEM_IDS } from '../catalog/catalogIds.ts';
import {
  DUNGEON_BASE_PLAYER_STATS,
  DUNGEON_ENEMY_SPECS,
  scaleEnemyDamage,
  scaleEnemyHp,
  voidMasteryXpForNextLevel,
} from './dungeonCatalog.ts';
import {
  DUNGEON_FLOOR_COUNT,
  generateVoidTowerDungeon,
} from './dungeonGenerator.ts';
import {
  createDungeonRunState,
  performPlayerDungeonAttack,
  stepDungeonSimulation,
  tryActivateDungeonExit,
  useDungeonPotionSlot,
} from './dungeonSimulation.ts';

test('generateVoidTowerDungeon builds 6 bottom-up floors with barriers, enemies, and summit exit', () => {
  const gen = generateVoidTowerDungeon(() => 0.42);
  assert.equal(gen.floors.length, DUNGEON_FLOOR_COUNT);
  assert.ok(gen.floors[0].baseY > gen.floors[5].baseY, 'Floor 1 should be below Summit Floor 6');
  assert.equal(gen.floors[0].barrierTiles.length, 3);
  assert.equal(gen.floors[5].barrierTiles.length, 0);
  const exitIdx = gen.exitTile.ty * gen.world.width + gen.exitTile.tx;
  assert.equal(gen.world.fg[exitIdx], ITEM_IDS.VOID_EXIT_PORTAL);
  const warden = gen.initialEnemies.find((e) => e.type === 'void_warden');
  assert.ok(warden, 'Expected Void Warden on Summit floor');
  assert.equal(warden.floorIndex, 5);
});

test('Void enemy scaling and Void Mastery XP curve progress monotonically', () => {
  assert.ok(scaleEnemyHp(40, 2) > scaleEnemyHp(40, 0));
  assert.ok(scaleEnemyDamage(12, 3) > scaleEnemyDamage(12, 0));
  assert.ok(voidMasteryXpForNextLevel(2) > voidMasteryXpForNextLevel(1));
  assert.equal(DUNGEON_BASE_PLAYER_STATS.maxHp, 150);
});

test('clearing a floor shatters Void Ceiling Barriers and awards pooled Void XP', () => {
  const gen = generateVoidTowerDungeon(() => 0.1);
  const state = createDungeonRunState(gen);
  const f0 = state.floors[0];
  for (const e of state.enemies) {
    if (e.floorIndex === 0) e.state = 'dead';
  }
  const barrierIdx = f0.barrierTiles[0].ty * gen.world.width + f0.barrierTiles[0].tx;
  assert.equal(gen.world.fg[barrierIdx], ITEM_IDS.VOID_BARRIER);

  stepDungeonSimulation(
    state,
    gen.world,
    { x: gen.spawnTile.tx * 48, y: gen.spawnTile.ty * 48, w: 40, h: 80 },
    0.05
  );
  assert.equal(state.floorsCleared[0], true);
  assert.equal(gen.world.fg[barrierIdx], 0, 'Barrier tile should shatter after floor clear');
  assert.ok(state.pooledVoidXp > 0);
});

test('temporary 3-slot potions boost stats and Vitality heals +25 HP within maxHp', () => {
  const gen = generateVoidTowerDungeon(() => 0.3);
  const state = createDungeonRunState(gen);
  state.hp = 100;
  state.potions = ['vitality_draught', 'fury_elixir', 'aegis_tonic'];
  assert.equal(useDungeonPotionSlot(state, 0), true);
  assert.equal(state.hp, 125);
  assert.equal(useDungeonPotionSlot(state, 1), true);
  assert.equal(state.damageBonusPct, 0.25);
  assert.equal(useDungeonPotionSlot(state, 2), true);
  assert.equal(state.armorPct, 0.15);
  assert.equal(state.potions[0], null);
  assert.equal(useDungeonPotionSlot(state, 0), false);
});

test('Void Warden enrages below 50% HP and summons 1 add; exit unlocks only on Summit clear', () => {
  const gen = generateVoidTowerDungeon(() => 0.5);
  const state = createDungeonRunState(gen);
  assert.equal(tryActivateDungeonExit(state, gen.exitTile.tx, gen.exitTile.ty), false);

  const warden = state.enemies.find((e) => e.type === 'void_warden')!;
  warden.hp = Math.ceil(warden.maxHp * 0.5) + 2;
  const beforeCount = state.enemies.length;
  performPlayerDungeonAttack(
    state,
    warden.x - 10,
    warden.y + warden.height * 0.5,
    1,
    () => 0.2
  );
  assert.equal(warden.enraged, true);
  assert.equal(warden.summonedAdd, true);
  assert.equal(state.enemies.length, beforeCount + 1);
  assert.ok(DUNGEON_ENEMY_SPECS.void_warden.isBoss);

  // Clear all summit enemies -> exit activates victory
  for (const e of state.enemies) {
    if (e.floorIndex === 5) e.state = 'dead';
  }
  stepDungeonSimulation(
    state,
    gen.world,
    { x: gen.exitTile.tx * 48, y: gen.exitTile.ty * 48, w: 40, h: 80 },
    0.05
  );
  assert.equal(tryActivateDungeonExit(state, gen.exitTile.tx, gen.exitTile.ty), true);
  assert.equal(state.status, 'victory');
});

test('Knight-only armor sets and swords grant Void bonuses while capes, auras, and Sci-Fi gear grant 0', async () => {
  const { computeKnightVoidGearBonuses } = await import('./dungeonCatalog.ts');

  // Full Divine Knight set (4x 11% = 44%) + Divine Sword (+24 DMG)
  const divine = computeKnightVoidGearBonuses({
    head: ITEM_IDS.WEAR_DIVINE_CROWNHELM,
    chest: ITEM_IDS.WEAR_DIVINE_AEGIS_PLATE,
    legs: ITEM_IDS.WEAR_DIVINE_GREAVES,
    feet: ITEM_IDS.WEAR_DIVINE_SABATONS,
    hand: ITEM_IDS.WEAR_SWORD_DIVINE,
  });
  assert.equal(divine.bonusArmorPct, 0.44);
  assert.equal(divine.bonusDamage, 24);
  assert.equal(divine.knightPiecesCount, 4);
  assert.equal(divine.hasKnightSword, true);

  // Full Copper Knight set (4x 3% = 12%) + Copper Sword (+4 DMG)
  const copper = computeKnightVoidGearBonuses({
    head: ITEM_IDS.WEAR_COPPER_GREATHELM,
    chest: ITEM_IDS.WEAR_COPPER_HAUBERK,
    legs: ITEM_IDS.WEAR_COPPER_GREAVES,
    feet: ITEM_IDS.WEAR_COPPER_SABATONS,
    hand: ITEM_IDS.WEAR_SWORD_COPPER,
  });
  assert.equal(copper.bonusArmorPct, 0.12);
  assert.equal(copper.bonusDamage, 4);

  // Non-Knight wearables (Biohazard / Marine / Space Helmet) grant 0 bonus
  const nonKnight = computeKnightVoidGearBonuses({
    head: ITEM_IDS.WEAR_SPACE_HELMET,
    chest: ITEM_IDS.WEAR_MARINE_CHESTPLATE,
    legs: ITEM_IDS.WEAR_MARINE_GREAVES,
    feet: ITEM_IDS.WEAR_BIOHAZARD_BOOTS,
    hand: ITEM_IDS.WEAR_SQUIRE_CAPE,
  });
  assert.equal(nonKnight.bonusArmorPct, 0);
  assert.equal(nonKnight.bonusDamage, 0);
  assert.equal(nonKnight.knightPiecesCount, 0);
  assert.equal(nonKnight.hasKnightSword, false);

  // createDungeonRunState applies Knight gear directly into run stats
  const gen = generateVoidTowerDungeon(() => 0.42);
  const state = createDungeonRunState(gen, {
    head: ITEM_IDS.WEAR_IRON_BARBUTE_HELM,
    chest: ITEM_IDS.WEAR_IRON_CUIRASS,
    hand: ITEM_IDS.WEAR_SWORD_IRON,
  });
  assert.equal(state.armorPct, 0.1);
  assert.equal(state.baseDamage, DUNGEON_BASE_PLAYER_STATS.baseDamage + 8);
});
