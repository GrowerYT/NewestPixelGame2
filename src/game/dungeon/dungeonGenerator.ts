import { ITEM_IDS } from '../catalog/catalogIds.ts';
import { TILE_SIZE } from '../constants.ts';
import type { WorldState } from '../worldGen.ts';
import {
  DUNGEON_ENEMY_SPECS,
  scaleEnemyDamage,
  scaleEnemyHp,
  type DungeonEnemyType,
} from './dungeonCatalog.ts';

// ============================================================================
// VOID TOWER DUNGEON — Procedural 6-Floor Bottom-Up Vertical Tower Generator
// Width: 22 tiles | Floor height: 10 tiles | Total height: 64 tiles
// Floor 0 (bottom, F1) -> Floors 1..4 (shuffled templates) -> Floor 5 (Summit)
// ============================================================================

export const DUNGEON_WIDTH = 22;
export const DUNGEON_FLOOR_HEIGHT = 10;
export const DUNGEON_FLOOR_COUNT = 6;
export const DUNGEON_HEIGHT = DUNGEON_FLOOR_COUNT * DUNGEON_FLOOR_HEIGHT + 4;

export interface DungeonFloorMeta {
  floorIndex: number; // 0 = bottom spawn (F1), 5 = top summit (F6)
  templateId: string;
  baseY: number; // walkable floor tile row (solid)
  ceilingY: number; // ceiling row containing the 3-tile VOID_BARRIER (except Summit)
  barrierTiles: Array<{ tx: number; ty: number }>;
  enemyIds: string[];
}

export interface DungeonEnemySpawn {
  id: string;
  type: DungeonEnemyType;
  floorIndex: number;
  x: number;
  y: number;
  hp: number;
  maxHp: number;
  damage: number;
  armorPct: number;
}

export interface DungeonLootboxSpawn {
  id: string;
  floorIndex: number;
  tx: number;
  ty: number;
}

export interface GeneratedVoidTower {
  world: WorldState;
  floors: DungeonFloorMeta[];
  spawnTile: { tx: number; ty: number };
  exitTile: { tx: number; ty: number };
  initialEnemies: DungeonEnemySpawn[];
  initialLootboxes: DungeonLootboxSpawn[];
}

interface RoomTemplate {
  id: string;
  platforms: Array<{ x1: number; x2: number; dy: number }>;
  lootboxAnchors: Array<{ tx: number; dy: number }>;
  enemySlots: Array<{ tx: number; dy: number; pool: DungeonEnemyType[] }>;
}

const ROOM_TEMPLATES: readonly RoomTemplate[] = [
  {
    id: 'twin_pillars',
    platforms: [
      { x1: 3, x2: 7, dy: 3 },
      { x1: 14, x2: 18, dy: 3 },
      { x1: 8, x2: 13, dy: 4 },
      { x1: 14, x2: 18, dy: 6 },
      { x1: 8, x2: 13, dy: 7 },
    ],
    lootboxAnchors: [
      { tx: 4, dy: 4 },
      { tx: 17, dy: 7 },
    ],
    enemySlots: [
      { tx: 6, dy: 1, pool: ['void_stalker', 'void_golem'] },
      { tx: 15, dy: 1, pool: ['void_leaper', 'void_siphon'] },
      { tx: 11, dy: 5, pool: ['void_wisp'] },
    ],
  },
  {
    id: 'bridge_gauntlet',
    platforms: [
      { x1: 5, x2: 16, dy: 3 },
      { x1: 2, x2: 6, dy: 6 },
      { x1: 15, x2: 19, dy: 6 },
      { x1: 9, x2: 12, dy: 7 },
    ],
    lootboxAnchors: [
      { tx: 3, dy: 7 },
      { tx: 18, dy: 7 },
    ],
    enemySlots: [
      { tx: 8, dy: 4, pool: ['void_stalker', 'void_leaper'] },
      { tx: 14, dy: 4, pool: ['void_siphon', 'void_golem'] },
      { tx: 10, dy: 1, pool: ['void_stalker', 'void_golem'] },
    ],
  },
  {
    id: 'split_alcoves',
    platforms: [
      { x1: 2, x2: 6, dy: 3 },
      { x1: 15, x2: 19, dy: 3 },
      { x1: 8, x2: 13, dy: 4 },
      { x1: 15, x2: 18, dy: 6 },
      { x1: 8, x2: 13, dy: 7 },
    ],
    lootboxAnchors: [
      { tx: 3, dy: 4 },
      { tx: 17, dy: 7 },
    ],
    enemySlots: [
      { tx: 4, dy: 4, pool: ['void_wisp', 'void_siphon'] },
      { tx: 17, dy: 4, pool: ['void_wisp', 'void_leaper'] },
      { tx: 11, dy: 5, pool: ['void_golem', 'void_stalker'] },
    ],
  },
  {
    id: 'stepped_arena',
    platforms: [
      { x1: 3, x2: 8, dy: 2 },
      { x1: 10, x2: 14, dy: 4 },
      { x1: 15, x2: 19, dy: 6 },
      { x1: 6, x2: 12, dy: 7 },
    ],
    lootboxAnchors: [{ tx: 18, dy: 7 }],
    enemySlots: [
      { tx: 5, dy: 3, pool: ['void_stalker', 'void_leaper'] },
      { tx: 12, dy: 5, pool: ['void_golem', 'void_siphon'] },
      { tx: 16, dy: 1, pool: ['void_wisp', 'void_stalker'] },
    ],
  },
  {
    id: 'pillar_pit',
    platforms: [
      { x1: 3, x2: 7, dy: 3 },
      { x1: 14, x2: 18, dy: 3 },
      { x1: 8, x2: 13, dy: 4 },
      { x1: 2, x2: 6, dy: 6 },
      { x1: 8, x2: 13, dy: 7 },
    ],
    lootboxAnchors: [
      { tx: 5, dy: 4 },
      { tx: 16, dy: 4 },
    ],
    enemySlots: [
      { tx: 11, dy: 1, pool: ['void_golem', 'void_stalker'] },
      { tx: 4, dy: 7, pool: ['void_leaper', 'void_siphon'] },
      { tx: 11, dy: 8, pool: ['void_wisp'] },
    ],
  },
  {
    id: 'high_perch',
    platforms: [
      { x1: 2, x2: 7, dy: 3 },
      { x1: 14, x2: 19, dy: 3 },
      { x1: 6, x2: 15, dy: 5 },
      { x1: 9, x2: 12, dy: 7 },
    ],
    lootboxAnchors: [{ tx: 11, dy: 6 }],
    enemySlots: [
      { tx: 4, dy: 4, pool: ['void_leaper', 'void_stalker'] },
      { tx: 17, dy: 4, pool: ['void_siphon', 'void_wisp'] },
      { tx: 10, dy: 1, pool: ['void_golem'] },
    ],
  },
];

function setTile(world: WorldState, tx: number, ty: number, id: number): void {
  if (tx < 0 || ty < 0 || tx >= world.width || ty >= world.height) return;
  world.fg[ty * world.width + tx] = id;
}

export function generateVoidTowerDungeon(rng: () => number = Math.random): GeneratedVoidTower {
  const width = DUNGEON_WIDTH;
  const height = DUNGEON_HEIGHT;
  const totalTiles = width * height;
  const fg = new Array<number>(totalTiles).fill(0);
  const bg = new Array<number>(totalTiles).fill(0);

  const world: WorldState = {
    name: `VOID_TOWER_${Math.floor(rng() * 100000)}`,
    seed: Math.floor(rng() * 1_000_000),
    spawnX: 4,
    spawnY: height - 4,
    width,
    height,
    fg,
    bg,
    plants: {},
    worldLock: null,
    revision: 1,
    worldKind: 'rift',
    sceneryTheme: 'nebula_drift',
  };

  // Build outer walls & roof
  for (let y = 0; y < height; y++) {
    setTile(world, 0, y, ITEM_IDS.VOID_STONE_BRICK);
    setTile(world, width - 1, y, ITEM_IDS.VOID_STONE_BRICK);
  }
  for (let x = 0; x < width; x++) {
    setTile(world, x, 0, ITEM_IDS.VOID_STONE_BRICK);
    setTile(world, x, height - 1, ITEM_IDS.VOID_STONE_BRICK);
  }

  const floors: DungeonFloorMeta[] = [];
  const initialEnemies: DungeonEnemySpawn[] = [];
  const initialLootboxes: DungeonLootboxSpawn[] = [];
  let enemySeq = 0;
  let lootSeq = 0;
  let lastTemplateId = '';

  const pickMiddleTemplate = (): RoomTemplate => {
    const candidates = ROOM_TEMPLATES.filter((t) => t.id !== lastTemplateId);
    const chosen = candidates[Math.floor(rng() * candidates.length)] ?? ROOM_TEMPLATES[0];
    lastTemplateId = chosen.id;
    return chosen;
  };

  for (let f = 0; f < DUNGEON_FLOOR_COUNT; f++) {
    // Bottom-up floor coordinates: F0 sits near bottom, F5 near top
    const baseY = height - 2 - f * DUNGEON_FLOOR_HEIGHT;
    const ceilingY = baseY - DUNGEON_FLOOR_HEIGHT;
    const barrierTiles: Array<{ tx: number; ty: number }> = [];
    const enemyIds: string[] = [];

    // Floor slab (except F0 which sits on outer bedrock floor, we still fill solidly)
    for (let x = 1; x < width - 1; x++) {
      // Leave a centered 3-tile shaft opening matching previous floor's barrier
      if (f > 0 && x >= 9 && x <= 11) {
        continue;
      }
      setTile(world, x, baseY, ITEM_IDS.VOID_STONE_BRICK);
    }

    // Ceiling barrier for floors F0..F4 (shatters when floor is cleared)
    if (f < DUNGEON_FLOOR_COUNT - 1) {
      for (let x = 9; x <= 11; x++) {
        setTile(world, x, ceilingY, ITEM_IDS.VOID_BARRIER);
        barrierTiles.push({ tx: x, ty: ceilingY });
      }
    }

    let templateId = 'spawn_base';
    if (f === 0) {
      // Floor 1 (Spawn Base): reachable <=3-tile climb up to the x=9..11 ceiling shaft + starter enemies
      templateId = 'spawn_base';
      for (let x = 2; x <= 6; x++) setTile(world, x, baseY - 3, ITEM_IDS.VOID_STONE_BRICK);
      for (let x = 14; x <= 19; x++) setTile(world, x, baseY - 3, ITEM_IDS.VOID_STONE_BRICK);
      for (let x = 8; x <= 12; x++) setTile(world, x, baseY - 4, ITEM_IDS.VOID_STONE_BRICK);
      for (let x = 14; x <= 18; x++) setTile(world, x, baseY - 6, ITEM_IDS.VOID_STONE_BRICK);
      for (let x = 8; x <= 12; x++) setTile(world, x, baseY - 7, ITEM_IDS.VOID_STONE_BRICK);

      const spawnTypes: DungeonEnemyType[] = rng() < 0.5 ? ['void_stalker'] : ['void_stalker', 'void_leaper'];
      spawnTypes.forEach((etype, idx) => {
        const spec = DUNGEON_ENEMY_SPECS[etype];
        const eid = `d_enemy_${++enemySeq}`;
        enemyIds.push(eid);
        initialEnemies.push({
          id: eid,
          type: etype,
          floorIndex: f,
          x: (14 + idx * 3) * TILE_SIZE,
          y: (baseY - 2) * TILE_SIZE,
          hp: scaleEnemyHp(spec.baseHp, f),
          maxHp: scaleEnemyHp(spec.baseHp, f),
          damage: scaleEnemyDamage(spec.baseDamage, f),
          armorPct: spec.armorPct,
        });
      });

      if (rng() < 0.55) {
        initialLootboxes.push({
          id: `d_loot_${++lootSeq}`,
          floorIndex: f,
          tx: 17,
          ty: baseY - 4,
        });
      }
    } else if (f === DUNGEON_FLOOR_COUNT - 1) {
      // Floor 6 (Summit Sanctum): Boss Arena + Void Exit Portal
      templateId = 'summit_sanctum';
      for (let x = 3; x <= 7; x++) setTile(world, x, baseY - 3, ITEM_IDS.VOID_STONE_BRICK);
      for (let x = 14; x <= 18; x++) setTile(world, x, baseY - 3, ITEM_IDS.VOID_STONE_BRICK);
      for (let x = 9; x <= 12; x++) setTile(world, x, baseY - 6, ITEM_IDS.VOID_STONE_BRICK);

      const wardenSpec = DUNGEON_ENEMY_SPECS.void_warden;
      const eid = `d_enemy_${++enemySeq}`;
      enemyIds.push(eid);
      initialEnemies.push({
        id: eid,
        type: 'void_warden',
        floorIndex: f,
        x: 11 * TILE_SIZE,
        y: (baseY - 3) * TILE_SIZE,
        hp: scaleEnemyHp(wardenSpec.baseHp, f),
        maxHp: scaleEnemyHp(wardenSpec.baseHp, f),
        damage: scaleEnemyDamage(wardenSpec.baseDamage, f),
        armorPct: wardenSpec.armorPct,
      });

      setTile(world, 10, baseY - 7, ITEM_IDS.VOID_EXIT_PORTAL);
    } else {
      // Floors 2..5: shuffled handcrafted templates
      const tpl = pickMiddleTemplate();
      templateId = tpl.id;
      for (const plat of tpl.platforms) {
        for (let x = plat.x1; x <= plat.x2; x++) {
          setTile(world, x, baseY - plat.dy, ITEM_IDS.VOID_STONE_BRICK);
        }
      }
      for (const slot of tpl.enemySlots) {
        const etype = slot.pool[Math.floor(rng() * slot.pool.length)] ?? 'void_stalker';
        const spec = DUNGEON_ENEMY_SPECS[etype];
        const eid = `d_enemy_${++enemySeq}`;
        enemyIds.push(eid);
        initialEnemies.push({
          id: eid,
          type: etype,
          floorIndex: f,
          x: slot.tx * TILE_SIZE,
          y: (baseY - slot.dy - 1) * TILE_SIZE,
          hp: scaleEnemyHp(spec.baseHp, f),
          maxHp: scaleEnemyHp(spec.baseHp, f),
          damage: scaleEnemyDamage(spec.baseDamage, f),
          armorPct: spec.armorPct,
        });
      }
      // ~55% chance per floor to spawn a Lootbox
      if (tpl.lootboxAnchors.length > 0 && rng() < 0.55) {
        const anchor = tpl.lootboxAnchors[Math.floor(rng() * tpl.lootboxAnchors.length)];
        initialLootboxes.push({
          id: `d_loot_${++lootSeq}`,
          floorIndex: f,
          tx: anchor.tx,
          ty: baseY - anchor.dy,
        });
      }
    }

    floors.push({
      floorIndex: f,
      templateId,
      baseY,
      ceilingY,
      barrierTiles,
      enemyIds,
    });
  }

  const spawnTile = { tx: 4, ty: floors[0].baseY - 2 };
  const exitTile = { tx: 10, ty: floors[DUNGEON_FLOOR_COUNT - 1].baseY - 7 };

  return {
    world,
    floors,
    spawnTile,
    exitTile,
    initialEnemies,
    initialLootboxes,
  };
}
