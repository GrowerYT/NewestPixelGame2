import test from 'node:test';
import assert from 'node:assert/strict';
import { ITEM_IDS } from '@data/items/ids.ts';
import { TILE_SIZE } from '@data/constants/index.ts';
import {
  computeKnightVoidGearBonuses,
  DUNGEON_BASE_PLAYER_STATS,
  DUNGEON_ENEMY_SPECS,
  isDungeonOnlyItemId,
  scaleEnemyDamage,
  scaleEnemyHp,
  VOID_DUNGEON_ITEMS,
  voidMasteryXpForNextLevel,
} from '@data/items/dungeon.ts';
import {
  DUNGEON_GATE_HEIGHT,
  DUNGEON_ROOM_COUNT,
  generateVoidDungeon,
} from '@authority/generators/VoidDungeonGenerator.ts';
import {
  createDungeonRunState,
  performPlayerDungeonAttack,
  stepDungeonSimulation,
  tryActivateDungeonExit,
  useDungeonPotionSlot,
} from '@client/simulation/dungeonSimulation.ts';
import { getEnemyHeadTopY } from '@client/assets/dungeon/dungeonEnemyRig.ts';

test('generateVoidDungeon builds 6 left-to-right non-overlapping enclosed rooms with vertical gates and Boss Exit', () => {
  const gen = generateVoidDungeon(() => 0.42);
  assert.equal(gen.rooms.length, DUNGEON_ROOM_COUNT);
  assert.equal(gen.world.sceneryTheme, 'baseline');
  assert.ok(gen.rooms[0].startX < gen.rooms[5].startX, 'Rooms should progress left-to-right');
  assert.equal(gen.rooms[0].endX - gen.rooms[0].startX + 1, 20, 'Room 1 width should be 20');
  assert.equal(gen.rooms[5].endX - gen.rooms[5].startX + 1, 26, 'Boss Sanctum width should be 26');
  assert.equal(gen.rooms[0].exitGateTiles.length, DUNGEON_GATE_HEIGHT);
  assert.equal(gen.rooms[0].entryGateTiles.length, 0);
  assert.equal(gen.rooms[5].exitGateTiles.length, 0);
  assert.ok(gen.initialBraziers.length >= DUNGEON_ROOM_COUNT * 2);

  for (let i = 0; i < gen.rooms.length - 1; i++) {
    assert.ok(gen.rooms[i].endX < gen.rooms[i + 1].startX, 'Rooms must not overlap');
  }

  // Interior is fully enclosed by Void background tiles
  for (let x = 0; x < gen.world.width; x++) {
    assert.ok(isDungeonOnlyItemId(gen.world.bg[3 * gen.world.width + x]));
  }

  // Room 1 safe left spawn buffer: enemies stay well right of spawnTile
  for (const e of gen.initialEnemies.filter((en) => en.roomIndex === 0)) {
    assert.ok(e.x >= (gen.spawnTile.tx + 7) * TILE_SIZE);
  }

  const exitIdx = gen.exitTile.ty * gen.world.width + gen.exitTile.tx;
  assert.equal(gen.world.fg[exitIdx], ITEM_IDS.VOID_EXIT_PORTAL);
  const warden = gen.initialEnemies.find((e) => e.type === 'void_warden');
  assert.ok(warden, 'Expected Gilded Warden in Boss Sanctum');
  assert.equal(warden.roomIndex, 5);
});

test('Void-only architectural tiles are strictly hidden, non-placeable, non-tradeable, and contain no violet hues', () => {
  const dungeonOnly = VOID_DUNGEON_ITEMS.filter((item) => isDungeonOnlyItemId(item.id));
  assert.equal(dungeonOnly.length, 13);
  for (const item of dungeonOnly) {
    assert.equal(item.placeable, false);
    assert.equal(item.tradeable, false);
    assert.equal(item.breakable, false);
    assert.deepEqual(item.drops, []);
    // Sanity check: none of the monochrome Void colors are purple/violet
    for (const hex of [item.colorPrimary, item.colorSecondary, item.colorAccent]) {
      const r = parseInt(hex.slice(1, 3), 16);
      const g = parseInt(hex.slice(3, 5), 16);
      const b = parseInt(hex.slice(5, 7), 16);
      assert.ok(!(r > g + 12 && b > g + 12), `Expected zero violet hue in ${item.key} (${hex})`);
    }
  }
});

test('all 6 renamed creatures have distinct palettes, player-proportioned sizes, and head-top offsets', () => {
  const specs = Object.values(DUNGEON_ENEMY_SPECS);
  const labels = new Set(specs.map((s) => s.label));
  const secondaries = new Set(specs.map((s) => s.secondaryHex));
  assert.equal(labels.size, 6);
  assert.equal(secondaries.size, 6);
  assert.ok(DUNGEON_ENEMY_SPECS.void_warden.height >= 115);
  for (const s of specs) {
    assert.ok(s.height >= 58, `${s.label} should be scaled near player proportions`);
  }
  assert.equal(DUNGEON_ENEMY_SPECS.void_stalker.label, 'Crimson Stalker');
  assert.equal(DUNGEON_ENEMY_SPECS.void_wisp.label, 'Venom Oculus');
  assert.equal(DUNGEON_ENEMY_SPECS.void_golem.label, 'Magma Golem');
  assert.equal(DUNGEON_ENEMY_SPECS.void_leaper.label, 'Feral Leaper');
  assert.equal(DUNGEON_ENEMY_SPECS.void_siphon.label, 'Frost Siphon');
  assert.equal(DUNGEON_ENEMY_SPECS.void_warden.label, 'Gilded Warden');

  const gen = generateVoidDungeon(() => 0.42);
  const state = createDungeonRunState(gen);
  assert.ok(getEnemyHeadTopY(state.enemies[0]) < state.enemies[0].y);
});

test('Void enemy scaling and Void Mastery XP curve progress monotonically', () => {
  assert.ok(scaleEnemyHp(40, 2) > scaleEnemyHp(40, 0));
  assert.ok(scaleEnemyDamage(12, 3) > scaleEnemyDamage(12, 0));
  assert.ok(voidMasteryXpForNextLevel(2) > voidMasteryXpForNextLevel(1));
  assert.equal(DUNGEON_BASE_PLAYER_STATS.maxHp, 150);
});

test('clearing a room shatters its right gate and advancing 2 tiles into the next room seals the rear gate one-way', () => {
  const gen = generateVoidDungeon(() => 0.1);
  const state = createDungeonRunState(gen);
  const r0 = state.rooms[0];
  const r1 = state.rooms[1];
  const gateIdx = r0.exitGateTiles[0].ty * gen.world.width + r0.exitGateTiles[0].tx;
  assert.equal(gen.world.fg[gateIdx], ITEM_IDS.VOID_BARRIER);

  for (const e of state.enemies) {
    if (e.roomIndex === 0) e.state = 'dead';
  }
  stepDungeonSimulation(
    state,
    gen.world,
    { x: gen.spawnTile.tx * TILE_SIZE, y: gen.spawnTile.ty * TILE_SIZE, w: 55, h: 119 },
    0.05
  );
  assert.equal(state.roomsCleared[0], true);
  assert.equal(gen.world.fg[gateIdx], 0, 'Right exit gate should shatter after Room 1 clear');
  assert.ok(state.pendingEvents.some((ev) => ev.type === 'barrier_shatter' && ev.roomIndex === 0));
  assert.ok(state.pendingEvents.some((ev) => ev.type === 'room_clear' && ev.roomIndex === 0));

  // Walk >= 2 tiles inside Room 2 -> rear entry gate seals behind player (one-way progression)
  state.pendingEvents = [];
  assert.equal(r1.entrySealed, false);
  stepDungeonSimulation(
    state,
    gen.world,
    { x: (r1.startX + 3) * TILE_SIZE, y: (r1.floorY - 2) * TILE_SIZE, w: 55, h: 119 },
    0.016
  );
  assert.equal(state.currentRoomIndex, 1);
  assert.equal(r1.entrySealed, true);
  assert.equal(gen.world.fg[gateIdx], ITEM_IDS.VOID_BARRIER, 'Rear gate should seal one-way after entering Room 2');
  assert.ok(state.pendingEvents.some((ev) => ev.type === 'gate_sealed' && ev.roomIndex === 1));
});

test('grounded enemies land on solid iron platforms and stay clamped to their own room', () => {
  const gen = generateVoidDungeon(() => 0.1);
  const state = createDungeonRunState(gen);
  const r0 = state.rooms[0];
  const enemy = state.enemies[0];
  enemy.x = (r0.startX + 12) * TILE_SIZE;
  enemy.y = (r0.floorY - 3) * TILE_SIZE - enemy.height - 6;
  enemy.vy = 200;
  enemy.state = 'recover';
  enemy.stateTimer = 2;

  stepDungeonSimulation(
    state,
    gen.world,
    { x: gen.spawnTile.tx * TILE_SIZE, y: gen.spawnTile.ty * TILE_SIZE, w: 55, h: 119 },
    0.05
  );
  assert.equal(
    enemy.y,
    (r0.floorY - 3) * TILE_SIZE - enemy.height,
    'Grounded enemy should land on solid platform deck'
  );
  assert.ok(enemy.x >= r0.startX * TILE_SIZE && enemy.x <= (r0.endX + 1) * TILE_SIZE - enemy.width);
});

test('temporary 3-slot potions boost stats and Vitality heals +25 HP within maxHp', () => {
  const gen = generateVoidDungeon(() => 0.3);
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

test('Gilded Warden enrages below 50% HP and summons 1 add; exit unlocks only on Room 6 clear', () => {
  const gen = generateVoidDungeon(() => 0.5);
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

  for (const e of state.enemies) {
    if (e.roomIndex === 5) e.state = 'dead';
  }
  stepDungeonSimulation(
    state,
    gen.world,
    { x: gen.exitTile.tx * TILE_SIZE, y: gen.exitTile.ty * TILE_SIZE, w: 55, h: 119 },
    0.05
  );
  assert.equal(tryActivateDungeonExit(state, gen.exitTile.tx, gen.exitTile.ty), true);
  assert.equal(state.status, 'victory');
});

test('Knight-only armor sets and swords grant Void bonuses while capes, auras, and Sci-Fi gear grant 0', () => {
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

  const gen = generateVoidDungeon(() => 0.42);
  const state = createDungeonRunState(gen, {
    head: ITEM_IDS.WEAR_IRON_BARBUTE_HELM,
    chest: ITEM_IDS.WEAR_IRON_CUIRASS,
    hand: ITEM_IDS.WEAR_SWORD_IRON,
  });
  assert.equal(state.armorPct, 0.1);
  assert.equal(state.baseDamage, DUNGEON_BASE_PLAYER_STATS.baseDamage + 8);
});
