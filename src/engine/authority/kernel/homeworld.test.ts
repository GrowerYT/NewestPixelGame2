import test from 'node:test';
import assert from 'node:assert/strict';
import { BEDROCK_ROWS } from '@data/constants/index.ts';
import { ITEM_IDS } from '@data/items/index.ts';
import {
  ATM_POWER_MILLI_UNITS,
  FERTILITY_LEVELS,
  HOMEWORLD_CORE_X,
  HOMEWORLD_CORE_Y,
  HOMEWORLD_GATEWAY_PANEL_X,
  HOMEWORLD_GATEWAY_PANEL_Y,
  HOMEWORLD_LOOTBOX_X,
  HOMEWORLD_LOOTBOX_Y,
  HOMEWORLD_NOTICE_BOARD_X,
  HOMEWORLD_NOTICE_BOARD_Y,
  HOMEWORLD_PORTAL_X,
  HOMEWORLD_PORTAL_Y,
  HOMEWORLD_PROTECTED_ABOVE_ROWS,
  HOMEWORLD_PROTECTED_MAX_Y,
  HOMEWORLD_PROTECTED_MIN_Y,
  HOMEWORLD_SANCTUARY_MAX_X,
  HOMEWORLD_SANCTUARY_MIN_X,
  HOMEWORLD_SCHEMA_VERSION,
  HOMEWORLD_SURFACE_Y,
  HOMEWORLD_SYSTEM_STRIP_WIDTH,
  POWER_CAPACITY_LEVELS,
  WORLD_SIZE_TIERS,
  countActivePlowedPlots,
  expandHomeworldGrid,
  getEffectiveMatteragenCycleMs,
  getEffectiveMatteragenPowerMilliUnits,
  getFertilityLevelSpec,
  getHomeworldLayoutForWorld,
  getHomeworldPowerSummary,
  getMatteragenTrackUpgradeCost,
  getMatteragenYieldSpec,
  getPowerCapacitySpec,
  getWorldSizeTierSpec,
  isHomeworldPlatformTile,
  isHomeworldProtectedSystemTile,
  isHomeworldReservedSystemArea,
  isHomeworldV2,
  isInHomeworldBuildArea,
  migrateHomeworldToV4,
  rollMatteragenYieldV2,
  shiftHomeworldEntities,
} from '@authority/kernel/HomeworldService.ts';
import { generateWorld, type WorldState } from '@authority/generators/StandardWorldGenerator.ts';
import {
  canBreakTile,
  canPlaceTile,
  canPlaceWorldCoreVaultbox,
  canPlowTile,
  tileIndexIn,
} from '@authority/kernel/WorldRules.ts';
import {
  buildTileRegistryContext,
  detectRegistrySmartContext,
  isRegistrySpecialBlock,
  resolvePlazaLandmarkAnchor,
  shouldInspectOnBlockedBreak,
  shouldSmartInteractOnTap,
} from '@authority/kernel/TileBehaviorRegistry.ts';
import type { GatewayKeySpec } from '@data/items/gateway.ts';
import type { ServerMessage } from '@bridge/Protocol.ts';
import { MemoryOfflineKvStore } from '@authority/persistence/StorageAdapter.ts';
import { LocalVirtualServer } from '@authority/kernel/AuthorityKernel.ts';

test('Homeworld v4 generation produces centered 34×26 layout with 13-wide plaza, NOTICE_BOARD, GATEWAY_PANEL, and normal terrain below', () => {
  const world = generateWorld('TESTHOME', false, { isPersonalWorld: true, includeStarterLootbox: true });
  assert.equal(isHomeworldV2(world), true);
  assert.equal(world.homeworldSchemaVersion, HOMEWORLD_SCHEMA_VERSION);
  assert.equal(HOMEWORLD_SCHEMA_VERSION, 4);
  assert.equal(HOMEWORLD_SYSTEM_STRIP_WIDTH, 13);
  assert.equal(HOMEWORLD_PROTECTED_ABOVE_ROWS, 2);
  assert.equal(HOMEWORLD_PROTECTED_MIN_Y, 8);
  assert.equal(HOMEWORLD_PROTECTED_MAX_Y, 10);
  assert.equal(world.sizeTier, 1);
  assert.equal(world.buildWidth, 21);
  assert.equal(world.buildHeight, 20);
  assert.equal(world.width, 34); // 21 buildable + 13 centered platform
  assert.equal(world.height, 26); // 20 playable + 6 bedrock
  assert.equal(world.spawnX, HOMEWORLD_PORTAL_X);
  assert.equal(world.spawnY, HOMEWORLD_PORTAL_Y);

  const layout = getHomeworldLayoutForWorld(world);
  assert.equal(layout.leftWing, 10);
  assert.equal(layout.rightWing, 11);
  assert.equal(layout.systemMinX, HOMEWORLD_SANCTUARY_MIN_X); // 10
  assert.equal(layout.systemMaxX, HOMEWORLD_SANCTUARY_MAX_X); // 22
  assert.equal(layout.coreX, HOMEWORLD_CORE_X); // 16 (6 left + core + 6 right)
  assert.equal(layout.noticeBoardX, HOMEWORLD_NOTICE_BOARD_X); // 14
  assert.equal(layout.noticeBoardY, HOMEWORLD_NOTICE_BOARD_Y); // 9
  assert.equal(layout.gatewayPanelX, HOMEWORLD_GATEWAY_PANEL_X); // 17
  assert.equal(layout.gatewayPanelY, HOMEWORLD_GATEWAY_PANEL_Y); // 9
  assert.equal(layout.lootboxX, HOMEWORLD_LOOTBOX_X); // 18
  assert.equal(layout.lootboxY, HOMEWORLD_LOOTBOX_Y); // 9
  assert.equal(layout.coreX - layout.systemMinX, 6);
  assert.equal(layout.systemMaxX - layout.coreX, 6);
  assert.equal(layout.systemMaxX - layout.systemMinX + 1, 13);

  // Sanctuary plaza structures placed at exact coordinates
  assert.equal(world.fg[tileIndexIn(world, HOMEWORLD_PORTAL_X, HOMEWORLD_PORTAL_Y)], ITEM_IDS.ENTRANCE_PORTAL);
  assert.equal(world.fg[tileIndexIn(world, HOMEWORLD_CORE_X, HOMEWORLD_CORE_Y)], ITEM_IDS.WORLD_CORE);
  assert.equal(world.fg[tileIndexIn(world, HOMEWORLD_NOTICE_BOARD_X, HOMEWORLD_NOTICE_BOARD_Y)], ITEM_IDS.NOTICE_BOARD);
  assert.equal(world.fg[tileIndexIn(world, HOMEWORLD_GATEWAY_PANEL_X, HOMEWORLD_GATEWAY_PANEL_Y)], ITEM_IDS.GATEWAY_PANEL);
  assert.equal(world.fg[tileIndexIn(world, HOMEWORLD_LOOTBOX_X, HOMEWORLD_LOOTBOX_Y)], ITEM_IDS.STARTER_LOOTBOX);

  // Centered 13-tile solid platform at y = 10 uses GP_ROCK flanking WORLD_CORE (6 left + Core + 6 right)
  for (let x = layout.systemMinX; x <= layout.systemMaxX; x++) {
    const expected: number = x === layout.coreX ? ITEM_IDS.WORLD_CORE : ITEM_IDS.GP_ROCK;
    assert.equal(world.fg[tileIndexIn(world, x, HOMEWORLD_SURFACE_Y)], expected);
    assert.equal(isHomeworldPlatformTile(world, x, HOMEWORLD_SURFACE_Y), true);
    assert.equal(isHomeworldProtectedSystemTile(world, x, HOMEWORLD_SURFACE_Y), true);

    // Exact 2-row protected reserved system area above platform (y = 8..9)
    assert.equal(isHomeworldReservedSystemArea(world, x, 8), true);
    assert.equal(isHomeworldReservedSystemArea(world, x, 9), true);
    assert.equal(isHomeworldProtectedSystemTile(world, x, 8), true);
    assert.equal(isHomeworldProtectedSystemTile(world, x, 9), true);

    // Sky above (y <= 7) is NOT protected and IS buildable
    assert.equal(isHomeworldProtectedSystemTile(world, x, 7), false);
    assert.equal(isInHomeworldBuildArea(world, x, 7), true);

    // Terrain directly below platform (y > 10) resumes normal terrain generation
    assert.equal(isHomeworldProtectedSystemTile(world, x, 11), false);
    assert.equal(isInHomeworldBuildArea(world, x, 11), true);
    assert.equal(world.fg[tileIndexIn(world, x, 11)], ITEM_IDS.GP_DIRT);
    assert.equal(world.fg[tileIndexIn(world, x, 19)], ITEM_IDS.GP_LAVA);
  }

  // Left & Right outer wings have grass topsoil at y=10, dirt layer below, lava at y=19, bedrock y=20..25
  for (const wingX of [0, 5, layout.systemMinX - 1, layout.systemMaxX + 1, world.width - 1]) {
    assert.equal(world.fg[tileIndexIn(world, wingX, HOMEWORLD_SURFACE_Y)], ITEM_IDS.GP_GRASS);
    assert.equal(world.fg[tileIndexIn(world, wingX, HOMEWORLD_SURFACE_Y - 1)], ITEM_IDS.AIR);
    assert.equal(world.fg[tileIndexIn(world, wingX, HOMEWORLD_SURFACE_Y + 1)], ITEM_IDS.GP_DIRT);
    assert.equal(world.fg[tileIndexIn(world, wingX, 19)], ITEM_IDS.GP_LAVA);
    for (let by = 20; by < 26; by++) {
      assert.equal(world.fg[tileIndexIn(world, wingX, by)], ITEM_IDS.BEDROCK);
    }
  }
});

test('Symmetric outward & downward World Size Expansion grows T1 -> T25 preserving entities across deltaX shifts', () => {
  assert.equal(WORLD_SIZE_TIERS.length, 25);
  assert.deepEqual(
    [getWorldSizeTierSpec(1).buildWidth, getWorldSizeTierSpec(1).buildHeight],
    [21, 20]
  );
  assert.deepEqual(
    [getWorldSizeTierSpec(25).buildWidth, getWorldSizeTierSpec(25).buildHeight],
    [80, 60]
  );

  let current = generateWorld('GROW_TEST', false, { isPersonalWorld: true });
  let trackedLeftX = 4; // inside left wing (0..9)
  let trackedRightX = 28; // inside right wing (23..33)
  current.fg[tileIndexIn(current, trackedLeftX, 9)] = ITEM_IDS.GP_WOOD_BLOCK;
  current.fg[tileIndexIn(current, trackedRightX, 9)] = ITEM_IDS.GP_BRICKS;
  current.matteragenEngines = {
    [`${trackedLeftX},8`]: {
      x: trackedLeftX,
      y: 8,
      typeId: ITEM_IDS.MATTERAGEN_BOTANICAL,
      instanceId: 'MG-SYM',
      level: 1,
      placedAtMs: 1,
      lastHarvestMs: 1,
      isReady: false,
    },
  };

  for (let tier = 2; tier <= 25; tier++) {
    const resized = expandHomeworldGrid(current, tier);
    const spec = getWorldSizeTierSpec(tier);
    const nextLayout = getHomeworldLayoutForWorld({
      width: resized.width,
      height: resized.height,
      buildWidth: resized.buildWidth,
      buildHeight: resized.buildHeight,
      sizeTier: tier,
    });

    assert.equal(resized.width, HOMEWORLD_SYSTEM_STRIP_WIDTH + spec.buildWidth);
    assert.equal(resized.height, spec.buildHeight + BEDROCK_ROWS);
    assert.equal(resized.buildWidth, spec.buildWidth);
    assert.equal(resized.buildHeight, spec.buildHeight);

    trackedLeftX += resized.deltaX;
    trackedRightX += resized.deltaX;

    // Preserved sentinel blocks moved strictly with deltaX
    assert.equal(resized.fg[9 * resized.width + trackedLeftX], ITEM_IDS.GP_WOOD_BLOCK);
    assert.equal(resized.fg[9 * resized.width + trackedRightX], ITEM_IDS.GP_BRICKS);

    // Center 13-wide plaza props stayed centered at nextLayout positions
    assert.equal(
      resized.fg[nextLayout.portalY * resized.width + nextLayout.portalX],
      ITEM_IDS.ENTRANCE_PORTAL
    );
    assert.equal(
      resized.fg[nextLayout.coreY * resized.width + nextLayout.coreX],
      ITEM_IDS.WORLD_CORE
    );
    assert.equal(
      resized.fg[nextLayout.noticeBoardY * resized.width + nextLayout.noticeBoardX],
      ITEM_IDS.NOTICE_BOARD
    );
    assert.equal(
      resized.fg[nextLayout.gatewayPanelY * resized.width + nextLayout.gatewayPanelX],
      ITEM_IDS.GATEWAY_PANEL
    );
    assert.equal(nextLayout.coreX - nextLayout.systemMinX, 6);
    assert.equal(nextLayout.systemMaxX - nextLayout.coreX, 6);

    // New bottom BEDROCK_ROWS are solid BEDROCK and bottom playable row carries lava
    assert.equal(resized.fg[(spec.buildHeight - 1) * resized.width + 0], ITEM_IDS.GP_LAVA);
    for (let y = spec.buildHeight; y < resized.height; y++) {
      assert.equal(resized.fg[y * resized.width + (resized.width - 1)], ITEM_IDS.BEDROCK);
    }

    current = {
      ...current,
      ...resized,
      sizeTier: tier,
    };
    shiftHomeworldEntities(current, resized.deltaX);
    assert.ok(current.matteragenEngines?.[`${trackedLeftX},8`]);
  }
  assert.equal(current.width, 93); // 80 build + 13 centered platform
  assert.equal(current.height, 66);
});

test('Safe v2 (7-wide) -> v4 (13-wide) Homeworld migration widens plaza without losing player blocks, entities, or door links', () => {
  const oldW = 28; // Tier 1 legacy v2: 21 build + 7 center strip (10..16, core at 13)
  const oldH = 26;
  const fg = new Array<number>(oldW * oldH).fill(ITEM_IDS.AIR);
  const bg = new Array<number>(oldW * oldH).fill(ITEM_IDS.BG_SKY);
  for (let x = 10; x <= 16; x++) {
    fg[10 * oldW + x] = x === 13 ? ITEM_IDS.WORLD_CORE : ITEM_IDS.GP_ROCK;
  }
  fg[9 * oldW + 13] = ITEM_IDS.ENTRANCE_PORTAL;

  // Player-built structures on both wings
  fg[9 * oldW + 3] = ITEM_IDS.GP_WOOD_BLOCK; // left wing -> stays at x=3
  fg[9 * oldW + 21] = ITEM_IDS.GP_BRICKS; // right wing -> shifts +6 to x=27

  const legacyWorld: WorldState = {
    name: 'LEGACYV2',
    seed: 1337,
    width: oldW,
    height: oldH,
    buildWidth: 21,
    buildHeight: 20,
    sizeTier: 1,
    fertilityLevel: 2,
    powerCapacityLevel: 3,
    homeworldSchemaVersion: 2,
    isPersonalRealm: true,
    spawnX: 13,
    spawnY: 9,
    fg,
    bg,
    plants: {
      '4,9': {
        x: 4,
        y: 9,
        seedId: ITEM_IDS.CROP_SEED_TURNIP,
        plantedAt: 1000,
        maturityAt: 2000,
        ownerId: 'owner1',
      },
      '22,9': {
        x: 22,
        y: 9,
        seedId: ITEM_IDS.CROP_SEED_TURNIP,
        plantedAt: 1000,
        maturityAt: 2000,
        ownerId: 'owner1',
      },
    },
    signs: {
      '20,9': 'East Wing Sign',
    },
    doorLinks: {
      '5,9': { x: 5, y: 9, targetX: 21, targetY: 9, label: 'East Portal' },
    },
    worldLock: {
      x: 13,
      y: 10,
      lockItemId: ITEM_IDS.WORLD_CORE,
      ownerId: 'owner1',
      ownerName: 'Builder',
      editors: [],
      guests: [],
      publicAccess: false,
    },
    areaLocks: {},
    shareLocks: {},
    matteragenEngines: {
      '19,9': {
        x: 19,
        y: 9,
        typeId: ITEM_IDS.MATTERAGEN_BOTANICAL,
        instanceId: 'MG-LEGACY',
        level: 4,
        placedAtMs: 1,
        lastHarvestMs: 1,
        isReady: false,
      },
    },
    atmMachines: {},
    vaultboxes: {},
    displayBlocks: {},
    mannequinBlocks: {},
    revision: 12,
    worldLevel: 5,
    worldXp: 420,
    coreTokens: 9,
  };

  const migrated = migrateHomeworldToV4(legacyWorld);
  assert.equal(migrated, true);
  assert.equal(legacyWorld.homeworldSchemaVersion, HOMEWORLD_SCHEMA_VERSION);
  assert.equal(legacyWorld.width, 34);
  assert.equal(legacyWorld.height, 26);

  // 13-wide centered platform intact with Core at x=16 and new plaza props placed
  for (let x = 10; x <= 22; x++) {
    assert.equal(
      legacyWorld.fg[10 * 34 + x],
      x === 16 ? ITEM_IDS.WORLD_CORE : ITEM_IDS.GP_ROCK
    );
  }
  assert.equal(legacyWorld.fg[9 * 34 + 16], ITEM_IDS.ENTRANCE_PORTAL);
  assert.equal(legacyWorld.fg[9 * 34 + 14], ITEM_IDS.NOTICE_BOARD);
  assert.equal(legacyWorld.fg[9 * 34 + 17], ITEM_IDS.GATEWAY_PANEL);

  // Left-wing blocks & entities stayed at original X; right-wing shifted +6
  assert.equal(legacyWorld.fg[9 * 34 + 3], ITEM_IDS.GP_WOOD_BLOCK);
  assert.equal(legacyWorld.fg[9 * 34 + 27], ITEM_IDS.GP_BRICKS);
  assert.ok(legacyWorld.plants['4,9']);
  assert.ok(legacyWorld.plants['28,9']);
  assert.equal(legacyWorld.plants['28,9'].x, 28);
  assert.equal(legacyWorld.signs?.['26,9'], 'East Wing Sign');
  assert.equal(legacyWorld.matteragenEngines?.['25,9']?.instanceId, 'MG-LEGACY');
  assert.equal(legacyWorld.matteragenEngines?.['25,9']?.x, 25);
  assert.equal(legacyWorld.doorLinks?.['5,9']?.targetX, 27);
  assert.equal(legacyWorld.worldLock?.x, 16);
  assert.equal(legacyWorld.spawnX, 16);

  // Running migration a second time is a safe idempotent no-op
  assert.equal(migrateHomeworldToV4(legacyWorld), false);
});

test('Safe v3 (9-wide) -> v4 (13-wide) Homeworld migration preserves builds, shifts right wing +4, and auto-places NOTICE_BOARD & GATEWAY_PANEL', () => {
  const oldW = 30; // Tier 1 legacy v3: 21 build + 9 center strip (10..18, core at 14)
  const oldH = 26;
  const fg = new Array<number>(oldW * oldH).fill(ITEM_IDS.AIR);
  const bg = new Array<number>(oldW * oldH).fill(ITEM_IDS.BG_SKY);
  for (let x = 10; x <= 18; x++) {
    fg[10 * oldW + x] = x === 14 ? ITEM_IDS.WORLD_CORE : ITEM_IDS.GP_ROCK;
  }
  fg[9 * oldW + 14] = ITEM_IDS.ENTRANCE_PORTAL;
  fg[9 * oldW + 16] = ITEM_IDS.STARTER_LOOTBOX;

  // Left wing block stays at x=2; right wing block shifts +4 (22 -> 26)
  fg[9 * oldW + 2] = ITEM_IDS.GP_WOOD_BLOCK;
  fg[9 * oldW + 22] = ITEM_IDS.GP_BRICKS;

  const v3World: WorldState = {
    name: 'LEGACYV3',
    seed: 2026,
    width: oldW,
    height: oldH,
    buildWidth: 21,
    buildHeight: 20,
    sizeTier: 1,
    fertilityLevel: 1,
    powerCapacityLevel: 1,
    homeworldSchemaVersion: 3,
    isPersonalRealm: true,
    spawnX: 14,
    spawnY: 9,
    fg,
    bg,
    plants: {},
    signs: { '23,9': 'V3 East Sign' },
    doorLinks: { '3,9': { x: 3, y: 9, targetX: 22, targetY: 9, label: 'East Door' } },
    worldLock: {
      x: 14,
      y: 10,
      lockItemId: ITEM_IDS.WORLD_CORE,
      ownerId: 'owner1',
      ownerName: 'Builder',
      editors: [],
      guests: [],
      publicAccess: false,
    },
    areaLocks: {},
    shareLocks: {},
    aquariumTanks: {
      '21,9': {
        x: 21,
        y: 9,
        ownerId: 'owner1',
        fishItemId: ITEM_IDS.FISH_BLUEGILL,
        fishWeightGrams: 180,
      },
    },
    revision: 7,
  };

  assert.equal(migrateHomeworldToV4(v3World), true);
  assert.equal(v3World.homeworldSchemaVersion, 4);
  assert.equal(v3World.width, 34);
  assert.equal(v3World.spawnX, 16);
  assert.equal(v3World.worldLock?.x, 16);

  // Core + Portal + Lootbox shifted +2; Notice Board & Gateway Panel placed
  assert.equal(v3World.fg[10 * 34 + 16], ITEM_IDS.WORLD_CORE);
  assert.equal(v3World.fg[9 * 34 + 16], ITEM_IDS.ENTRANCE_PORTAL);
  assert.equal(v3World.fg[9 * 34 + 18], ITEM_IDS.STARTER_LOOTBOX);
  assert.equal(v3World.fg[9 * 34 + 14], ITEM_IDS.NOTICE_BOARD);
  assert.equal(v3World.fg[9 * 34 + 17], ITEM_IDS.GATEWAY_PANEL);

  // Wing blocks & records preserved cleanly
  assert.equal(v3World.fg[9 * 34 + 2], ITEM_IDS.GP_WOOD_BLOCK);
  assert.equal(v3World.fg[9 * 34 + 26], ITEM_IDS.GP_BRICKS);
  assert.equal(v3World.signs?.['27,9'], 'V3 East Sign');
  assert.equal(v3World.doorLinks?.['3,9']?.targetX, 26);
  assert.equal(v3World.aquariumTanks?.['25,9']?.x, 25);

  assert.equal(migrateHomeworldToV4(v3World), false);
});

test('Power Capacity (20 U -> 350 U), ATM 1.25 U allocation, and Matteragen 3-track formulas', () => {
  assert.equal(POWER_CAPACITY_LEVELS.length, 25);
  assert.equal(getPowerCapacitySpec(1).maxPowerUnits, 20);
  assert.equal(getPowerCapacitySpec(25).maxPowerUnits, 350);
  assert.equal(ATM_POWER_MILLI_UNITS, 125);

  assert.equal(getEffectiveMatteragenCycleMs(ITEM_IDS.MATTERAGEN_BOTANICAL, 1), 10 * 60_000);
  assert.equal(getEffectiveMatteragenCycleMs(ITEM_IDS.MATTERAGEN_BOTANICAL, 10), Math.round(10 * 60_000 * 0.55));
  assert.equal(getEffectiveMatteragenPowerMilliUnits(ITEM_IDS.MATTERAGEN_BOTANICAL, 1), 1000);
  assert.equal(getEffectiveMatteragenPowerMilliUnits(ITEM_IDS.MATTERAGEN_BOTANICAL, 6), 750);
  assert.equal(getEffectiveMatteragenPowerMilliUnits(ITEM_IDS.MATTERAGEN_COSMIC, 6), 2250);

  const yield10 = getMatteragenYieldSpec(10);
  assert.deepEqual(yield10, { level: 10, minUnits: 4, maxUnits: 8, bonusCellChancePct: 75 });
  assert.equal(getMatteragenTrackUpgradeCost('cycle', 10), null);
  assert.equal(getMatteragenTrackUpgradeCost('energetic', 6), null);
  assert.equal(getMatteragenTrackUpgradeCost('yield', 10), null);
  assert.deepEqual(getMatteragenTrackUpgradeCost('energetic', 1), { coreTokens: 4, digibits: 500 });

  const drops = rollMatteragenYieldV2(ITEM_IDS.MATTERAGEN_BOTANICAL, 10, undefined, () => 0.0);
  const totalCount = drops.reduce((s, d) => s + d.count, 0);
  assert.equal(totalCount, 5);

  const world = generateWorld('PWR_TEST', false, { isPersonalWorld: true });
  world.matteragenEngines = {
    '5,9': {
      x: 5,
      y: 9,
      typeId: ITEM_IDS.MATTERAGEN_BOTANICAL,
      instanceId: 'MG-1',
      level: 1,
      cycleEfficiencyLevel: 1,
      energeticEfficiencyLevel: 6,
      resourcefulYieldLevel: 1,
      placedAtMs: 1,
      lastHarvestMs: 1,
      status: 'active',
      isReady: false,
      active: true,
      reservedPowerMilliUnits: 750,
    },
  };
  world.atmMachines = {
    '24,9': {
      x: 24,
      y: 9,
      ownerId: 'p1',
      placedAtMs: 1,
      lastHarvestMs: 1,
      intervalMs: 1800_000,
      status: 'active',
      isReady: false,
      active: true,
      reservedPowerMilliUnits: 125,
      storedGems: 0,
    },
    '25,9': {
      x: 25,
      y: 9,
      ownerId: 'p1',
      placedAtMs: 1,
      lastHarvestMs: 1,
      intervalMs: 1800_000,
      status: 'ready',
      isReady: true,
      active: false,
      reservedPowerMilliUnits: 0,
      storedGems: 40,
    },
  };
  const summary = getHomeworldPowerSummary(world);
  assert.equal(summary.maxMilliUnits, 2000);
  assert.equal(summary.allocatedMilliUnits, 875);
  assert.equal(summary.availableMilliUnits, 1125);
  assert.equal(summary.activeCount, 2);
});

test('Ground Fertility cap enforcement & 13x3 protected system area vs editable subterranean/sky terrain', () => {
  assert.equal(FERTILITY_LEVELS.length, 25);
  assert.equal(getFertilityLevelSpec(1).maxPlowedPlots, 10);
  assert.equal(getFertilityLevelSpec(25).maxPlowedPlots, 130);
  assert.equal(getFertilityLevelSpec(25).bonusHarvestYieldPct, 48);

  const world = generateWorld('FARM_TEST', false, { isPersonalWorld: true, includeStarterLootbox: true });
  const layout = getHomeworldLayoutForWorld(world);
  world.worldLock = {
    x: layout.coreX,
    y: layout.coreY,
    lockItemId: ITEM_IDS.WORLD_CORE,
    ownerId: 'owner1',
    ownerName: 'Owner',
    editors: [],
    guests: [],
    publicAccess: false,
  };

  // Every cell in the 13x3 protected rectangle (x=10..22, y=8..10) rejects placing, plowing, background edits, and breaking (except owner claiming Starter Lootbox)
  for (let x = layout.systemMinX; x <= layout.systemMaxX; x++) {
    const pNear = { id: 'owner1', x: x * 60, y: 9 * 60 };
    assert.equal(canBreakTile(world, pNear, x, 10).ok, false);
    assert.equal(canPlowTile(world, pNear, x, 10).ok, false);
    assert.equal(canPlaceTile(world, pNear, ITEM_IDS.GP_DIRT, x, 9).ok, false);
    assert.equal(canPlaceTile(world, pNear, ITEM_IDS.GP_DIRT, x, 8).ok, false);
    assert.equal(canPlaceTile(world, pNear, ITEM_IDS.GP_ROCK_BACKGROUND, x, 9).ok, false);
    assert.equal(canPlaceWorldCoreVaultbox(world, x, 9).ok, false);
  }

  // NOTICE_BOARD and GATEWAY_PANEL remain strictly indestructible even for the world owner
  assert.equal(
    canBreakTile(
      world,
      { id: 'owner1', x: layout.noticeBoardX * 60, y: layout.noticeBoardY * 60 },
      layout.noticeBoardX,
      layout.noticeBoardY
    ).ok,
    false
  );
  assert.equal(
    canBreakTile(
      world,
      { id: 'owner1', x: layout.gatewayPanelX * 60, y: layout.gatewayPanelY * 60 },
      layout.gatewayPanelX,
      layout.gatewayPanelY
    ).ok,
    false
  );

  // Starter Lootbox inside the reserved area remains claimable by the World Owner
  assert.equal(
    canBreakTile(
      world,
      { id: 'owner1', x: layout.lootboxX * 60, y: layout.lootboxY * 60 },
      layout.lootboxX,
      layout.lootboxY
    ).ok,
    true
  );

  // Terrain directly underneath the 13-wide platform (y=11) IS breakable and buildable
  assert.equal(
    canBreakTile(world, { id: 'owner1', x: layout.coreX * 60, y: 11 * 60 }, layout.coreX, 11).ok,
    true
  );
  assert.equal(isInHomeworldBuildArea(world, layout.coreX, 11), true);
  assert.equal(isInHomeworldBuildArea(world, layout.coreX, 7), true);

  // Outer wing tiles are buildable and Vaultbox-eligible (right wing starts at x=23 in Tier 1)
  assert.equal(isInHomeworldBuildArea(world, 4, 9), true);
  assert.equal(isInHomeworldBuildArea(world, 25, 9), true);
  assert.equal(isInHomeworldBuildArea(world, layout.coreX, 9), false);
  assert.equal(canPlaceWorldCoreVaultbox(world, 23, 9).ok, true);
  assert.equal(canPlaceWorldCoreVaultbox(world, 22, 9).ok, false);

  // Plow 10 tiles across left wing (0..9) at Fertility Lv.1 -> succeeds, 11th on right wing (x=23) is blocked
  for (let i = 0; i < 10; i++) {
    const tx = i;
    const p = { id: 'owner1', x: tx * 60, y: 9 * 60 };
    assert.equal(canPlowTile(world, p, tx, 10).ok, true);
    world.fg[tileIndexIn(world, tx, 10)] = ITEM_IDS.PLOWED_DIRT_SOIL;
  }
  assert.equal(countActivePlowedPlots(world), 10);
  const blocked = canPlowTile(world, { id: 'owner1', x: 23 * 60, y: 9 * 60 }, 23, 10);
  assert.equal(blocked.ok, false);
  assert.match(blocked.reason ?? '', /Ground Fertility Lv\.1 limit reached/);

  // Upgrading Fertility to Lv.2 unlocks 15 plots
  world.fertilityLevel = 2;
  assert.equal(canPlowTile(world, { id: 'owner1', x: 23 * 60, y: 9 * 60 }, 23, 10).ok, true);
});

test('WorldCore, NOTICE_BOARD, and GATEWAY_PANEL tileRegistry interaction contracts', () => {
  const world = generateWorld('WRENCH_TEST', false, { isPersonalWorld: true });
  const layout = getHomeworldLayoutForWorld(world);

  // WorldCore: wrench-only, no proximity banner
  for (const toolId of [ITEM_IDS.FIST, ITEM_IDS.FARMING_HOE, ITEM_IDS.GP_DIRT, ITEM_IDS.WRENCH]) {
    const ctx = buildTileRegistryContext(world, layout.coreX, layout.coreY, toolId);
    assert.equal(detectRegistrySmartContext(ctx), null);
    assert.equal(shouldSmartInteractOnTap(ctx), false);
    assert.equal(shouldInspectOnBlockedBreak(ctx), false);
    assert.equal(isRegistrySpecialBlock(ctx), true);
  }

  // NOTICE_BOARD: direct tap opens modal with Read smart context
  const noticeFistCtx = buildTileRegistryContext(
    world,
    layout.noticeBoardX,
    layout.noticeBoardY,
    ITEM_IDS.FIST
  );
  assert.equal(isRegistrySpecialBlock(noticeFistCtx), true);
  assert.equal(shouldSmartInteractOnTap(noticeFistCtx), true);
  assert.equal(shouldInspectOnBlockedBreak(noticeFistCtx), true);
  assert.equal(detectRegistrySmartContext(noticeFistCtx)?.verb, 'Read');

  // GATEWAY_PANEL: wrench-only (smart interact false, smart context only with wrench)
  const gatewayFistCtx = buildTileRegistryContext(
    world,
    layout.gatewayPanelX,
    layout.gatewayPanelY,
    ITEM_IDS.FIST
  );
  assert.equal(isRegistrySpecialBlock(gatewayFistCtx), true);
  assert.equal(shouldSmartInteractOnTap(gatewayFistCtx), false);
  assert.equal(detectRegistrySmartContext(gatewayFistCtx), null);

  const gatewayWrenchCtx = buildTileRegistryContext(
    world,
    layout.gatewayPanelX,
    layout.gatewayPanelY,
    ITEM_IDS.WRENCH
  );
  assert.equal(detectRegistrySmartContext(gatewayWrenchCtx)?.verb, 'Open');
});

test('LocalVirtualServer gateway_activate consumes 1x registered key, sets and replaces activeGateway, and rejects invalid/missing keys', async () => {
  const kv = new MemoryOfflineKvStore();
  const srv = new LocalVirtualServer(kv);
  const created = await srv.createInitialProfileAndWorld('Nova', 'SANCTUARY');
  assert.equal(created.ok, true);
  if (!created.ok) return;

  const mockSpecs: Record<number, GatewayKeySpec> = {
    [ITEM_IDS.GP_DIRT]: {
      itemId: ITEM_IDS.GP_DIRT,
      label: 'Ember Spire Key',
      destinationId: 'ember_spire',
      destinationName: 'Ember Spire',
      themeHex: '#f97316',
      secondaryHex: '#fde047',
      durationMs: 10 * 60_000,
      description: 'Opens an Ember Spire stasis window.',
    },
    [ITEM_IDS.GP_GRASS]: {
      itemId: ITEM_IDS.GP_GRASS,
      label: 'Frost Vault Key',
      destinationId: 'frost_vault',
      destinationName: 'Frost Vault',
      themeHex: '#38bdf8',
      secondaryHex: '#a5f3fc',
      durationMs: 5 * 60_000,
      description: 'Opens a Frost Vault stasis window.',
    },
  };
  srv.setGatewayKeySpecs(mockSpecs);

  const messages: ServerMessage[] = [];
  const sockSrv = srv.connectSocket((msg) => messages.push(msg));
  await srv.handleClientMessage({ type: 'hello', token: 'solo_local_profile' });
  await srv.handleClientMessage({ type: 'join_world', worldName: 'SANCTUARY' });

  const layout = getHomeworldLayoutForWorld(created.world);

  // Attempting to activate a key not owned in inventory fails cleanly
  await srv.handleClientMessage({
    type: 'tile_action',
    kind: 'gateway_activate',
    tx: layout.gatewayPanelX,
    ty: layout.gatewayPanelY,
    payload: { keyItemId: ITEM_IDS.GP_DIRT },
  });
  assert.equal((await srv.getSnapshot()).world?.activeGateway ?? null, null);

  // Grant 2× Ember Spire Key & 1× Frost Vault Key directly into persisted profile & reload
  sockSrv.close();
  await new Promise((r) => setTimeout(r, 10));
  const seeded = await srv.getSnapshot();
  assert.ok(seeded.profile);
  seeded.profile.inventory.push(
    { itemId: ITEM_IDS.GP_DIRT, qty: 2 },
    { itemId: ITEM_IDS.GP_GRASS, qty: 1 }
  );
  await kv.set('solo_profile_v1', seeded.profile);

  const live = new LocalVirtualServer(kv);
  live.setGatewayKeySpecs(mockSpecs);
  messages.length = 0;
  const sockLive = live.connectSocket((msg) => messages.push(msg));
  await live.handleClientMessage({ type: 'hello', token: 'solo_local_profile' });
  await live.handleClientMessage({ type: 'join_world', worldName: 'SANCTUARY' });

  // Unregistered key item is rejected
  await live.handleClientMessage({
    type: 'tile_action',
    kind: 'gateway_activate',
    tx: layout.gatewayPanelX,
    ty: layout.gatewayPanelY,
    payload: { keyItemId: ITEM_IDS.GP_ROCK },
  });
  assert.equal((await live.getSnapshot()).world?.activeGateway ?? null, null);

  // Activate Ember Spire Key -> consumes 1× (leaving 1) and sets activeGateway
  messages.length = 0;
  await live.handleClientMessage({
    type: 'tile_action',
    kind: 'gateway_activate',
    tx: layout.gatewayPanelX,
    ty: layout.gatewayPanelY,
    payload: { keyItemId: ITEM_IDS.GP_DIRT },
  });
  const afterFirst = await live.getSnapshot();
  assert.equal(afterFirst.world?.activeGateway?.destinationId, 'ember_spire');
  assert.equal(afterFirst.world?.activeGateway?.themeHex, '#f97316');
  const remainingDirt = afterFirst.profile?.inventory.find((s) => s.itemId === ITEM_IDS.GP_DIRT)?.qty ?? 0;
  assert.equal(remainingDirt, 1);
  assert.ok(
    messages.some(
      (m) => m.type === 'homeworld_state_updated' && m.activeGateway?.destinationId === 'ember_spire'
    )
  );

  // Activate Frost Vault Key -> replaces active gateway cleanly
  await live.handleClientMessage({
    type: 'tile_action',
    kind: 'gateway_activate',
    tx: layout.gatewayPanelX,
    ty: layout.gatewayPanelY,
    payload: { keyItemId: ITEM_IDS.GP_GRASS },
  });
  const afterSecond = await live.getSnapshot();
  assert.equal(afterSecond.world?.activeGateway?.destinationId, 'frost_vault');
  assert.equal(afterSecond.world?.activeGateway?.themeHex, '#38bdf8');
  const remainingGrass = afterSecond.profile?.inventory.find((s) => s.itemId === ITEM_IDS.GP_GRASS)?.qty ?? 0;
  assert.equal(remainingGrass, 0);

  sockLive.close();
});

test('Multi-tile plaza landmarks resolve elevated 2x1 Notice Board and 1x1.5 Gateway Panel hit tiles to their anchors', () => {
  const world = generateWorld('PLAZA_HIT', false, { isPersonalWorld: true, includeStarterLootbox: true });
  const layout = getHomeworldLayoutForWorld(world);

  // Announcements Board elevated 2x1 canopy over (14..15, 8..9) resolves to (14, 9)
  for (const [tx, ty] of [
    [layout.noticeBoardX, layout.noticeBoardY],
    [layout.noticeBoardX + 1, layout.noticeBoardY],
    [layout.noticeBoardX, layout.noticeBoardY - 1],
    [layout.noticeBoardX + 1, layout.noticeBoardY - 1],
  ]) {
    const resolved = resolvePlazaLandmarkAnchor(world, tx, ty);
    assert.deepEqual(resolved, {
      anchorX: layout.noticeBoardX,
      anchorY: layout.noticeBoardY,
      fgId: ITEM_IDS.NOTICE_BOARD,
    });
    const ctx = buildTileRegistryContext(world, tx, ty, ITEM_IDS.FIST);
    assert.equal(ctx.fgId, ITEM_IDS.NOTICE_BOARD);
    assert.equal(shouldSmartInteractOnTap(ctx), true);
  }

  // Gateway Panel 1x1.5 pedestal spanning (17, 8..9) resolves to (17, 9)
  for (const [tx, ty] of [
    [layout.gatewayPanelX, layout.gatewayPanelY],
    [layout.gatewayPanelX, layout.gatewayPanelY - 1],
  ]) {
    const resolved = resolvePlazaLandmarkAnchor(world, tx, ty);
    assert.deepEqual(resolved, {
      anchorX: layout.gatewayPanelX,
      anchorY: layout.gatewayPanelY,
      fgId: ITEM_IDS.GATEWAY_PANEL,
    });
    const ctx = buildTileRegistryContext(world, tx, ty, ITEM_IDS.WRENCH);
    assert.equal(ctx.fgId, ITEM_IDS.GATEWAY_PANEL);
    assert.equal(isRegistrySpecialBlock(ctx), true);
  }
});
