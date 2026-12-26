import { ITEM_IDS } from '@data/items/ids.ts';
import { TILE_SIZE } from '@data/constants/index.ts';
import type { WorldState } from '@authority/generators/StandardWorldGenerator.ts';
import {
  DUNGEON_ENEMY_SPECS,
  scaleEnemyDamage,
  scaleEnemyHp,
  type DungeonEnemyType,
} from '@data/items/dungeon.ts';

// ============================================================================
// VOID DUNGEON — Procedural 6-Room Left-to-Right Horizontal Gauntlet Generator
// Height: 14 tiles (ceilingY = 1, floorY = 12, 10 tiles open interior height)
// Room 1 (Entry Hall, 20w) -> Rooms 2..5 (Shuffled, 18..24w) -> Room 6 (Boss, 26w)
// Fully enclosed monochrome Void masonry with tall vertical VOID_BARRIER gates.
// ============================================================================

export const DUNGEON_ROOM_COUNT = 6;
export const DUNGEON_HEIGHT = 14;
export const DUNGEON_CEILING_Y = 1;
export const DUNGEON_FLOOR_Y = 12;
export const DUNGEON_GATE_HEIGHT = 4;

export interface DungeonRoomMeta {
  roomIndex: number; // 0 = Entry Hall (left), 5 = Boss Sanctum (right)
  templateId: string;
  startX: number; // inclusive interior left tile column
  endX: number; // inclusive interior right tile column
  floorY: number; // solid floor slab row
  ceilingY: number; // solid ceiling slab row
  entryGateTiles: Array<{ tx: number; ty: number }>; // left doorway sealed one-way once player enters
  exitGateTiles: Array<{ tx: number; ty: number }>; // right doorway shattered when room is cleared
  entrySealed: boolean;
  enemyIds: string[];
}

export interface DungeonEnemySpawn {
  id: string;
  type: DungeonEnemyType;
  roomIndex: number;
  x: number;
  y: number;
  hp: number;
  maxHp: number;
  damage: number;
  armorPct: number;
}

export interface DungeonLootboxSpawn {
  id: string;
  roomIndex: number;
  tx: number;
  ty: number;
}

export interface DungeonBrazierSpawn {
  tx: number;
  ty: number;
  seed: number;
}

export interface GeneratedVoidDungeon {
  world: WorldState;
  rooms: DungeonRoomMeta[];
  spawnTile: { tx: number; ty: number };
  exitTile: { tx: number; ty: number };
  initialEnemies: DungeonEnemySpawn[];
  initialLootboxes: DungeonLootboxSpawn[];
  initialBraziers: DungeonBrazierSpawn[];
}

interface HorizontalRoomTemplate {
  id: string;
  width: number;
  platforms: Array<{ dx1: number; dx2: number; dy: number }>;
  lootboxAnchors: Array<{ dx: number; dy: number }>;
  enemySlots: Array<{ dx: number; dy: number; pool: DungeonEnemyType[] }>;
}

const ROOM_TEMPLATES: readonly HorizontalRoomTemplate[] = [
  {
    id: 'obsidian_crossing',
    width: 20,
    platforms: [
      { dx1: 4, dx2: 8, dy: 3 },
      { dx1: 11, dx2: 15, dy: 3 },
      { dx1: 8, dx2: 12, dy: 6 },
    ],
    lootboxAnchors: [{ dx: 10, dy: 7 }],
    enemySlots: [
      { dx: 7, dy: 1, pool: ['void_stalker', 'void_golem'] },
      { dx: 13, dy: 1, pool: ['void_leaper', 'void_siphon'] },
      { dx: 10, dy: 7, pool: ['void_wisp'] },
    ],
  },
  {
    id: 'iron_bridge_hall',
    width: 22,
    platforms: [
      { dx1: 5, dx2: 16, dy: 3 },
      { dx1: 2, dx2: 6, dy: 6 },
      { dx1: 15, dx2: 19, dy: 6 },
    ],
    lootboxAnchors: [
      { dx: 4, dy: 7 },
      { dx: 17, dy: 7 },
    ],
    enemySlots: [
      { dx: 8, dy: 4, pool: ['void_stalker', 'void_leaper'] },
      { dx: 14, dy: 4, pool: ['void_siphon', 'void_golem'] },
      { dx: 11, dy: 1, pool: ['void_wisp', 'void_stalker'] },
    ],
  },
  {
    id: 'split_catacomb',
    width: 18,
    platforms: [
      { dx1: 3, dx2: 6, dy: 3 },
      { dx1: 11, dx2: 14, dy: 3 },
      { dx1: 6, dx2: 11, dy: 5 },
    ],
    lootboxAnchors: [{ dx: 9, dy: 6 }],
    enemySlots: [
      { dx: 6, dy: 1, pool: ['void_leaper', 'void_stalker'] },
      { dx: 12, dy: 1, pool: ['void_golem', 'void_siphon'] },
      { dx: 13, dy: 4, pool: ['void_wisp'] },
    ],
  },
  {
    id: 'stepped_vault',
    width: 24,
    platforms: [
      { dx1: 4, dx2: 8, dy: 2 },
      { dx1: 10, dx2: 14, dy: 4 },
      { dx1: 16, dx2: 20, dy: 2 },
      { dx1: 9, dx2: 15, dy: 7 },
    ],
    lootboxAnchors: [{ dx: 12, dy: 8 }],
    enemySlots: [
      { dx: 6, dy: 3, pool: ['void_stalker', 'void_leaper'] },
      { dx: 12, dy: 5, pool: ['void_golem', 'void_siphon'] },
      { dx: 18, dy: 3, pool: ['void_wisp', 'void_stalker'] },
    ],
  },
  {
    id: 'pillar_gallery',
    width: 20,
    platforms: [
      { dx1: 3, dx2: 7, dy: 3 },
      { dx1: 12, dx2: 16, dy: 3 },
      { dx1: 7, dx2: 12, dy: 6 },
    ],
    lootboxAnchors: [
      { dx: 5, dy: 4 },
      { dx: 14, dy: 4 },
    ],
    enemySlots: [
      { dx: 10, dy: 1, pool: ['void_golem', 'void_stalker'] },
      { dx: 15, dy: 1, pool: ['void_leaper', 'void_siphon'] },
      { dx: 9, dy: 7, pool: ['void_wisp'] },
    ],
  },
  {
    id: 'high_catwalk',
    width: 22,
    platforms: [
      { dx1: 3, dx2: 8, dy: 3 },
      { dx1: 13, dx2: 18, dy: 3 },
      { dx1: 6, dx2: 15, dy: 6 },
    ],
    lootboxAnchors: [{ dx: 11, dy: 7 }],
    enemySlots: [
      { dx: 5, dy: 4, pool: ['void_leaper', 'void_stalker'] },
      { dx: 16, dy: 4, pool: ['void_siphon', 'void_wisp'] },
      { dx: 11, dy: 1, pool: ['void_golem'] },
    ],
  },
];

function setFg(world: WorldState, tx: number, ty: number, id: number): void {
  if (tx < 0 || ty < 0 || tx >= world.width || ty >= world.height) return;
  world.fg[ty * world.width + tx] = id;
}

function setBg(world: WorldState, tx: number, ty: number, id: number): void {
  if (tx < 0 || ty < 0 || tx >= world.width || ty >= world.height) return;
  world.bg[ty * world.width + tx] = id;
}

export function generateVoidDungeon(rng: () => number = Math.random): GeneratedVoidDungeon {
  const chosenMiddle: HorizontalRoomTemplate[] = [];
  let lastTemplateId = '';
  for (let i = 0; i < DUNGEON_ROOM_COUNT - 2; i++) {
    const candidates = ROOM_TEMPLATES.filter((t) => t.id !== lastTemplateId);
    const chosen = candidates[Math.floor(rng() * candidates.length)] ?? ROOM_TEMPLATES[0];
    lastTemplateId = chosen.id;
    chosenMiddle.push(chosen);
  }

  const roomWidths = [20, ...chosenMiddle.map((t) => t.width), 26];
  // Outer walls + 1-tile dividing walls between adjacent rooms
  const totalWidth = roomWidths.reduce((sum, w) => sum + w, 0) + (DUNGEON_ROOM_COUNT + 1);
  const height = DUNGEON_HEIGHT;
  const totalTiles = totalWidth * height;
  const fg = new Array<number>(totalTiles).fill(0);
  const bg = new Array<number>(totalTiles).fill(0);

  const world: WorldState = {
    name: `VOID_DUNGEON_${Math.floor(rng() * 100000)}`,
    seed: Math.floor(rng() * 1_000_000),
    spawnX: 3,
    spawnY: DUNGEON_FLOOR_Y - 2,
    width: totalWidth,
    height,
    fg,
    bg,
    plants: {},
    worldLock: null,
    revision: 1,
    worldKind: 'rift',
    sceneryTheme: 'baseline',
  };

  // Fill entire interior with enclosed monochrome Void background wall
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < totalWidth; x++) {
      setBg(world, x, y, ITEM_IDS.VOID_BG_WALL);
    }
  }

  // Outer shell roof & floor rows
  for (let x = 0; x < totalWidth; x++) {
    setFg(world, x, 0, ITEM_IDS.VOID_STONE_BRICK);
    setFg(world, x, DUNGEON_CEILING_Y, ITEM_IDS.VOID_ARCH_CAP);
    const floorTile =
      x % 7 === 0
        ? ITEM_IDS.VOID_RUNE_FLOOR
        : x % 5 === 0
          ? ITEM_IDS.VOID_CRACKED_SLAB
          : ITEM_IDS.VOID_FLOOR_CAP;
    setFg(world, x, DUNGEON_FLOOR_Y, floorTile);
    setFg(world, x, height - 1, ITEM_IDS.VOID_STONE_BRICK);
  }
  // Outer left & right vertical shell walls
  for (let y = 0; y < height; y++) {
    setFg(world, 0, y, ITEM_IDS.VOID_STONE_BRICK);
    setFg(world, totalWidth - 1, y, ITEM_IDS.VOID_STONE_BRICK);
  }

  const rooms: DungeonRoomMeta[] = [];
  const initialEnemies: DungeonEnemySpawn[] = [];
  const initialLootboxes: DungeonLootboxSpawn[] = [];
  const initialBraziers: DungeonBrazierSpawn[] = [];
  let enemySeq = 0;
  let lootSeq = 0;
  let brazierSeq = 0;
  let cursorX = 1; // interior start of Room 0

  for (let r = 0; r < DUNGEON_ROOM_COUNT; r++) {
    const rw = roomWidths[r];
    const startX = cursorX;
    const endX = cursorX + rw - 1;
    const entryGateTiles: Array<{ tx: number; ty: number }> = [];
    const exitGateTiles: Array<{ tx: number; ty: number }> = [];
    const enemyIds: string[] = [];

    // Left dividing wall tiles (already built as previous room's right wall)
    if (r > 0) {
      const gateX = startX - 1;
      for (let ty = DUNGEON_FLOOR_Y - DUNGEON_GATE_HEIGHT; ty < DUNGEON_FLOOR_Y; ty++) {
        entryGateTiles.push({ tx: gateX, ty });
      }
    }

    // Right dividing wall + 4-tile-tall vertical VOID_BARRIER gate (except after Boss room)
    if (r < DUNGEON_ROOM_COUNT - 1) {
      const wallX = endX + 1;
      for (let y = DUNGEON_CEILING_Y; y <= DUNGEON_FLOOR_Y; y++) {
        if (y >= DUNGEON_FLOOR_Y - DUNGEON_GATE_HEIGHT && y < DUNGEON_FLOOR_Y) {
          setFg(world, wallX, y, ITEM_IDS.VOID_BARRIER);
          exitGateTiles.push({ tx: wallX, ty: y });
        } else {
          setFg(world, wallX, y, ITEM_IDS.VOID_STONE_BRICK);
        }
      }
    }

    // Uniform interior enclosed architecture: vault ribs, pillars, banners, murals, braziers
    for (let x = startX; x <= endX; x++) {
      setBg(world, x, DUNGEON_CEILING_Y + 1, ITEM_IDS.VOID_BG_VAULT_RIB);
    }
    const pillarCols = [startX + 2, endX - 2];
    for (const px of pillarCols) {
      for (let y = DUNGEON_CEILING_Y + 2; y < DUNGEON_FLOOR_Y; y++) {
        setBg(world, px, y, ITEM_IDS.VOID_BG_PILLAR);
      }
      initialBraziers.push({ tx: px, ty: DUNGEON_FLOOR_Y - 5, seed: ++brazierSeq });
    }
    const midX = Math.floor((startX + endX) * 0.5);
    if (rw >= 20) {
      setBg(world, midX, DUNGEON_CEILING_Y + 3, ITEM_IDS.VOID_BG_RUNE_MURAL);
      setBg(world, startX + 5, DUNGEON_CEILING_Y + 3, ITEM_IDS.VOID_BG_BANNER);
      setBg(world, endX - 5, DUNGEON_CEILING_Y + 3, ITEM_IDS.VOID_BG_BANNER);
      initialBraziers.push({ tx: midX, ty: DUNGEON_FLOOR_Y - 5, seed: ++brazierSeq });
    } else {
      setBg(world, midX, DUNGEON_CEILING_Y + 3, ITEM_IDS.VOID_BG_BANNER);
    }

    // Room contents: Entry Hall (R0), shuffled middle rooms (R1..R4), Boss Sanctum (R5)
    let templateId = 'entry_hall';
    if (r === 0) {
      templateId = 'entry_hall';
      // Safe left spawn buffer (startX..startX+7 clear of enemies) + climbable iron deck
      for (let x = startX + 10; x <= startX + 15; x++) {
        setFg(world, x, DUNGEON_FLOOR_Y - 3, ITEM_IDS.VOID_PLATFORM_BRIDGE);
      }
      const spawnTypes: DungeonEnemyType[] =
        rng() < 0.5 ? ['void_stalker'] : ['void_stalker', 'void_leaper'];
      spawnTypes.forEach((etype, idx) => {
        const spec = DUNGEON_ENEMY_SPECS[etype];
        const eid = `d_enemy_${++enemySeq}`;
        enemyIds.push(eid);
        initialEnemies.push({
          id: eid,
          type: etype,
          roomIndex: r,
          x: (startX + 11 + idx * 4) * TILE_SIZE,
          y: DUNGEON_FLOOR_Y * TILE_SIZE - spec.height,
          hp: scaleEnemyHp(spec.baseHp, r),
          maxHp: scaleEnemyHp(spec.baseHp, r),
          damage: scaleEnemyDamage(spec.baseDamage, r),
          armorPct: spec.armorPct,
        });
      });
      if (rng() < 0.6) {
        initialLootboxes.push({
          id: `d_loot_${++lootSeq}`,
          roomIndex: r,
          tx: startX + 13,
          ty: DUNGEON_FLOOR_Y - 4,
        });
      }
    } else if (r === DUNGEON_ROOM_COUNT - 1) {
      templateId = 'boss_sanctum';
      for (let x = startX + 4; x <= startX + 8; x++) {
        setFg(world, x, DUNGEON_FLOOR_Y - 3, ITEM_IDS.VOID_PLATFORM_BRIDGE);
      }
      for (let x = startX + 14; x <= startX + 18; x++) {
        setFg(world, x, DUNGEON_FLOOR_Y - 3, ITEM_IDS.VOID_PLATFORM_BRIDGE);
      }
      for (let x = startX + 9; x <= startX + 13; x++) {
        setFg(world, x, DUNGEON_FLOOR_Y - 6, ITEM_IDS.VOID_PLATFORM_BRIDGE);
      }

      const wardenSpec = DUNGEON_ENEMY_SPECS.void_warden;
      const eid = `d_enemy_${++enemySeq}`;
      enemyIds.push(eid);
      initialEnemies.push({
        id: eid,
        type: 'void_warden',
        roomIndex: r,
        x: (startX + 16) * TILE_SIZE,
        y: DUNGEON_FLOOR_Y * TILE_SIZE - wardenSpec.height,
        hp: scaleEnemyHp(wardenSpec.baseHp, r),
        maxHp: scaleEnemyHp(wardenSpec.baseHp, r),
        damage: scaleEnemyDamage(wardenSpec.baseDamage, r),
        armorPct: wardenSpec.armorPct,
      });

      // Exit Portal anchored on the far right of the Boss Sanctum
      const exitTx = endX - 3;
      const exitTy = DUNGEON_FLOOR_Y - 2;
      setFg(world, exitTx, exitTy, ITEM_IDS.VOID_EXIT_PORTAL);
    } else {
      const tpl = chosenMiddle[r - 1];
      templateId = tpl.id;
      for (const plat of tpl.platforms) {
        for (let x = startX + plat.dx1; x <= startX + plat.dx2; x++) {
          setFg(world, x, DUNGEON_FLOOR_Y - plat.dy, ITEM_IDS.VOID_PLATFORM_BRIDGE);
        }
      }
      for (const slot of tpl.enemySlots) {
        const etype = slot.pool[Math.floor(rng() * slot.pool.length)] ?? 'void_stalker';
        const spec = DUNGEON_ENEMY_SPECS[etype];
        const eid = `d_enemy_${++enemySeq}`;
        enemyIds.push(eid);
        const rawY = (DUNGEON_FLOOR_Y - slot.dy) * TILE_SIZE - spec.height;
        initialEnemies.push({
          id: eid,
          type: etype,
          roomIndex: r,
          x: (startX + slot.dx) * TILE_SIZE,
          y: Math.max((DUNGEON_CEILING_Y + 1) * TILE_SIZE, rawY),
          hp: scaleEnemyHp(spec.baseHp, r),
          maxHp: scaleEnemyHp(spec.baseHp, r),
          damage: scaleEnemyDamage(spec.baseDamage, r),
          armorPct: spec.armorPct,
        });
      }
      if (tpl.lootboxAnchors.length > 0 && rng() < 0.6) {
        const anchor = tpl.lootboxAnchors[Math.floor(rng() * tpl.lootboxAnchors.length)];
        initialLootboxes.push({
          id: `d_loot_${++lootSeq}`,
          roomIndex: r,
          tx: startX + anchor.dx,
          ty: DUNGEON_FLOOR_Y - anchor.dy,
        });
      }
    }

    rooms.push({
      roomIndex: r,
      templateId,
      startX,
      endX,
      floorY: DUNGEON_FLOOR_Y,
      ceilingY: DUNGEON_CEILING_Y,
      entryGateTiles,
      exitGateTiles,
      entrySealed: r === 0,
      enemyIds,
    });

    cursorX = endX + 2; // skip dividing wall to next room interior
  }

  const bossRoom = rooms[DUNGEON_ROOM_COUNT - 1];
  const spawnTile = { tx: rooms[0].startX + 2, ty: DUNGEON_FLOOR_Y - 2 };
  const exitTile = { tx: bossRoom.endX - 3, ty: DUNGEON_FLOOR_Y - 2 };

  return {
    world,
    rooms,
    spawnTile,
    exitTile,
    initialEnemies,
    initialLootboxes,
    initialBraziers,
  };
}

// Legacy alias kept for minimal diff outside dungeon/
export const generateVoidTowerDungeon = generateVoidDungeon;
export type GeneratedVoidTower = GeneratedVoidDungeon;
