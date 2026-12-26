import { TILE_SIZE } from '../constants.ts';
import type { WorldState } from '../worldGen.ts';
import {
  computeKnightVoidGearBonuses,
  DUNGEON_BASE_PLAYER_STATS,
  DUNGEON_ENEMY_SPECS,
  DUNGEON_POTION_SPECS,
  DUNGEON_POTION_TYPES,
  scaleEnemyDamage,
  scaleEnemyHp,
  type DungeonEnemyType,
  type DungeonPotionType,
} from './dungeonCatalog.ts';
import type { DungeonFloorMeta, GeneratedVoidTower } from './dungeonGenerator.ts';

// ============================================================================
// VOID TOWER DUNGEON — Pure Real-Time Combat, AI, Lootbox & Potion Simulation
// ============================================================================

export type DungeonEnemyState = 'idle' | 'patrol' | 'windup' | 'attack' | 'recover' | 'dead';

export interface DungeonEnemyEntity {
  id: string;
  type: DungeonEnemyType;
  floorIndex: number;
  x: number;
  y: number;
  vx: number;
  vy: number;
  facing: -1 | 1;
  width: number;
  height: number;
  hp: number;
  maxHp: number;
  damage: number;
  armorPct: number;
  state: DungeonEnemyState;
  stateTimer: number;
  cooldownTimer: number;
  hitFlashSec: number;
  animPhase: number;
  enraged: boolean;
  summonedAdd: boolean;
  attackPattern: number;
  patrolDir: -1 | 1;
}

export interface DungeonProjectile {
  id: string;
  x: number;
  y: number;
  vx: number;
  vy: number;
  damage: number;
  lifeSec: number;
  colorHex: string;
  radius: number;
}

export interface DungeonLootbox {
  id: string;
  floorIndex: number;
  tx: number;
  ty: number;
  opened: boolean;
  rewardText?: string;
}

export interface DungeonCoinDrop {
  id: string;
  x: number;
  y: number;
  vx: number;
  vy: number;
  value: number;
  lifeSec: number;
}

export type DungeonSimEvent =
  | { type: 'barrier_shatter'; floorIndex: number; tiles: Array<{ tx: number; ty: number }> }
  | { type: 'floor_clear'; floorIndex: number }
  | { type: 'enemy_hit'; x: number; y: number; damage: number; killed: boolean; isBoss: boolean }
  | { type: 'player_hit'; damage: number }
  | { type: 'lootbox_open'; x: number; y: number; label: string }
  | { type: 'coin_pickup'; x: number; y: number; value: number }
  | { type: 'boss_enrage'; x: number; y: number }
  | { type: 'exit_unlocked' };

export interface DungeonRunState {
  status: 'active' | 'victory' | 'failed';
  floors: DungeonFloorMeta[];
  floorsCleared: boolean[];
  currentFloorIndex: number;
  exitTile: { tx: number; ty: number };
  // Temporary player combat stats (wiped on exit/death)
  hp: number;
  maxHp: number;
  baseDamage: number;
  damageBonusPct: number;
  armorPct: number;
  gearBonusDamage: number;
  gearBonusArmorPct: number;
  speedBonusPct: number;
  invulnSec: number;
  attackCooldownSec: number;
  slashAnimSec: number;
  slashFacing: -1 | 1;
  // Temporary 3-slot Dungeon Potion Bar
  potions: Array<DungeonPotionType | null>;
  // Entities
  enemies: DungeonEnemyEntity[];
  projectiles: DungeonProjectile[];
  lootboxes: DungeonLootbox[];
  coinDrops: DungeonCoinDrop[];
  // Pooled rewards (awarded ONLY on victory!)
  pooledVoidCoins: number;
  pooledVoidXp: number;
  enemiesDefeated: number;
  lastEventMessage: string | null;
  pendingEvents: DungeonSimEvent[];
  nextSeq: number;
}

export interface DungeonHudSnapshot {
  status: 'active' | 'victory' | 'failed';
  currentFloor: number;
  totalFloors: number;
  floorEnemiesRemaining: number;
  floorCleared: boolean;
  hp: number;
  maxHp: number;
  effectiveDamage: number;
  gearBonusDamage: number;
  gearBonusArmorPct: number;
  damageBonusPct: number;
  armorPct: number;
  speedBonusPct: number;
  potions: Array<DungeonPotionType | null>;
  pooledVoidCoins: number;
  pooledVoidXp: number;
  enemiesDefeated: number;
  floorsClearedCount: number;
  lastEventMessage: string | null;
}

export function createDungeonRunState(
  generated: GeneratedVoidTower,
  equipped?: {
    head?: number | null;
    chest?: number | null;
    legs?: number | null;
    feet?: number | null;
    hand?: number | null;
  } | null
): DungeonRunState {
  const gear = computeKnightVoidGearBonuses(equipped);
  return {
    status: 'active',
    floors: generated.floors,
    floorsCleared: generated.floors.map(() => false),
    currentFloorIndex: 0,
    exitTile: generated.exitTile,
    hp: DUNGEON_BASE_PLAYER_STATS.maxHp,
    maxHp: DUNGEON_BASE_PLAYER_STATS.maxHp,
    baseDamage: DUNGEON_BASE_PLAYER_STATS.baseDamage + gear.bonusDamage,
    damageBonusPct: 0,
    armorPct: gear.bonusArmorPct,
    gearBonusDamage: gear.bonusDamage,
    gearBonusArmorPct: gear.bonusArmorPct,
    speedBonusPct: 0,
    invulnSec: 0,
    attackCooldownSec: 0,
    slashAnimSec: 0,
    slashFacing: 1,
    potions: [null, null, null],
    enemies: generated.initialEnemies.map((e) => {
      const spec = DUNGEON_ENEMY_SPECS[e.type];
      return {
        id: e.id,
        type: e.type,
        floorIndex: e.floorIndex,
        x: e.x,
        y: e.y,
        vx: 0,
        vy: 0,
        facing: -1,
        width: spec.width,
        height: spec.height,
        hp: e.hp,
        maxHp: e.maxHp,
        damage: e.damage,
        armorPct: e.armorPct,
        state: 'patrol',
        stateTimer: 0,
        cooldownTimer: 0.6,
        hitFlashSec: 0,
        animPhase: 0,
        enraged: false,
        summonedAdd: false,
        attackPattern: 0,
        patrolDir: -1,
      };
    }),
    projectiles: [],
    lootboxes: generated.initialLootboxes.map((l) => ({
      id: l.id,
      floorIndex: l.floorIndex,
      tx: l.tx,
      ty: l.ty,
      opened: false,
    })),
    coinDrops: [],
    pooledVoidCoins: 0,
    pooledVoidXp: 0,
    enemiesDefeated: 0,
    lastEventMessage: null,
    pendingEvents: [],
    nextSeq: 1,
  };
}

export function getDungeonHudSnapshot(state: DungeonRunState): DungeonHudSnapshot {
  const floorEnemiesRemaining = state.enemies.filter(
    (e) => e.floorIndex === state.currentFloorIndex && e.state !== 'dead'
  ).length;
  return {
    status: state.status,
    currentFloor: state.currentFloorIndex + 1,
    totalFloors: state.floors.length,
    floorEnemiesRemaining,
    floorCleared: Boolean(state.floorsCleared[state.currentFloorIndex]),
    hp: Math.ceil(state.hp),
    maxHp: state.maxHp,
    effectiveDamage: Math.round(state.baseDamage * (1 + state.damageBonusPct)),
    gearBonusDamage: state.gearBonusDamage,
    gearBonusArmorPct: Math.round(state.gearBonusArmorPct * 100),
    damageBonusPct: Math.round(state.damageBonusPct * 100),
    armorPct: Math.round(state.armorPct * 100),
    speedBonusPct: Math.round(state.speedBonusPct * 100),
    potions: [...state.potions],
    pooledVoidCoins: state.pooledVoidCoins,
    pooledVoidXp: state.pooledVoidXp,
    enemiesDefeated: state.enemiesDefeated,
    floorsClearedCount: state.floorsCleared.filter(Boolean).length,
    lastEventMessage: state.lastEventMessage,
  };
}

function applyPlayerDamage(state: DungeonRunState, rawDamage: number): void {
  if (state.status !== 'active' || state.invulnSec > 0) return;
  const mitigated = Math.max(1, Math.round(rawDamage * (1 - state.armorPct)));
  state.hp = Math.max(0, state.hp - mitigated);
  state.invulnSec = DUNGEON_BASE_PLAYER_STATS.playerInvulnSec;
  state.pendingEvents.push({ type: 'player_hit', damage: mitigated });
  if (state.hp <= 0) {
    state.status = 'failed';
    state.pooledVoidCoins = 0;
    state.pooledVoidXp = 0;
    state.lastEventMessage = 'Defeated! All dungeon rewards lost.';
  }
}

export function useDungeonPotionSlot(state: DungeonRunState, slotIndex: number): boolean {
  if (state.status !== 'active') return false;
  if (slotIndex < 0 || slotIndex >= state.potions.length) return false;
  const ptype = state.potions[slotIndex];
  if (!ptype) return false;
  applyPotionEffect(state, ptype);
  state.potions[slotIndex] = null;
  return true;
}

function applyPotionEffect(state: DungeonRunState, ptype: DungeonPotionType): void {
  const spec = DUNGEON_POTION_SPECS[ptype];
  if (spec.healHp) {
    state.hp = Math.min(state.maxHp, state.hp + spec.healHp);
  }
  if (spec.damageBonusPct) {
    state.damageBonusPct += spec.damageBonusPct;
  }
  if (spec.armorBonusPct) {
    state.armorPct = Math.min(
      DUNGEON_BASE_PLAYER_STATS.maxArmorPct,
      state.armorPct + spec.armorBonusPct
    );
  }
  if (spec.speedBonusPct) {
    state.speedBonusPct = Math.min(
      DUNGEON_BASE_PLAYER_STATS.maxSpeedBonusPct,
      state.speedBonusPct + spec.speedBonusPct
    );
  }
  state.lastEventMessage = `Used ${spec.label} (${spec.shortLabel})`;
}

export function tryActivateDungeonExit(
  state: DungeonRunState,
  tx: number,
  ty: number
): boolean {
  if (state.status !== 'active') return false;
  const summitIdx = state.floors.length - 1;
  if (!state.floorsCleared[summitIdx]) {
    state.lastEventMessage = 'Defeat the Void Warden to unlock the Exit!';
    return false;
  }
  const dist = Math.hypot(tx - state.exitTile.tx, ty - state.exitTile.ty);
  if (dist > 2.2) return false;
  state.status = 'victory';
  state.lastEventMessage = 'Void Tower Cleared!';
  return true;
}

export function performPlayerDungeonAttack(
  state: DungeonRunState,
  playerCx: number,
  playerCy: number,
  facing: -1 | 1,
  rng: () => number = Math.random
): boolean {
  if (state.status !== 'active' || state.attackCooldownSec > 0) return false;
  const speedMult = 1 + state.speedBonusPct;
  state.attackCooldownSec = DUNGEON_BASE_PLAYER_STATS.playerAttackCooldownSec / speedMult;
  state.slashAnimSec = 0.16;
  state.slashFacing = facing;

  const range = DUNGEON_BASE_PLAYER_STATS.playerAttackRangePx;
  const rawDmg = state.baseDamage * (1 + state.damageBonusPct);
  let hitAnything = false;

  for (const enemy of state.enemies) {
    if (enemy.state === 'dead') continue;
    const ex = enemy.x + enemy.width * 0.5;
    const ey = enemy.y + enemy.height * 0.5;
    const dx = ex - playerCx;
    const dy = ey - playerCy;
    if (Math.abs(dy) > 64) continue;
    if (Math.abs(dx) > range) continue;
    if (facing === 1 && dx < -18) continue;
    if (facing === -1 && dx > 18) continue;

    hitAnything = true;
    const dmg = Math.max(1, Math.round(rawDmg * (1 - enemy.armorPct)));
    enemy.hp = Math.max(0, enemy.hp - dmg);
    enemy.hitFlashSec = 0.14;
    enemy.vx = facing * (enemy.type === 'void_golem' || enemy.type === 'void_warden' ? 95 : 170);
    const enemyKilled = enemy.hp <= 0;
    state.pendingEvents.push({
      type: 'enemy_hit',
      x: ex,
      y: enemy.y + 8,
      damage: dmg,
      killed: enemyKilled,
      isBoss: DUNGEON_ENEMY_SPECS[enemy.type].isBoss,
    });

    // Warden enrages below 50% HP and summons 1 add once
    if (enemy.type === 'void_warden' && !enemy.enraged && enemy.hp > 0 && enemy.hp <= enemy.maxHp * 0.5) {
      enemy.enraged = true;
      state.lastEventMessage = 'Void Warden Enraged!';
      state.pendingEvents.push({ type: 'boss_enrage', x: ex, y: ey });
      if (!enemy.summonedAdd) {
        enemy.summonedAdd = true;
        const addType: DungeonEnemyType = rng() < 0.5 ? 'void_wisp' : 'void_stalker';
        const addSpec = DUNGEON_ENEMY_SPECS[addType];
        state.enemies.push({
          id: `d_add_${++state.nextSeq}`,
          type: addType,
          floorIndex: enemy.floorIndex,
          x: enemy.x + (facing === 1 ? -48 : 48),
          y: enemy.y - 24,
          vx: 0,
          vy: 0,
          facing: enemy.facing,
          width: addSpec.width,
          height: addSpec.height,
          hp: scaleEnemyHp(addSpec.baseHp, enemy.floorIndex),
          maxHp: scaleEnemyHp(addSpec.baseHp, enemy.floorIndex),
          damage: scaleEnemyDamage(addSpec.baseDamage, enemy.floorIndex),
          armorPct: addSpec.armorPct,
          state: 'patrol',
          stateTimer: 0,
          cooldownTimer: 0.9,
          hitFlashSec: 0,
          animPhase: 0,
          enraged: false,
          summonedAdd: false,
          attackPattern: 0,
          patrolDir: 1,
        });
      }
    }

    if (enemyKilled) {
      enemy.state = 'dead';
      state.enemiesDefeated += 1;
      const spec = DUNGEON_ENEMY_SPECS[enemy.type];
      state.pooledVoidXp += spec.xpReward;
      const coins =
        spec.coinMin + Math.floor(rng() * (spec.coinMax - spec.coinMin + 1));
      for (let c = 0; c < coins; c++) {
        state.coinDrops.push({
          id: `d_coin_${++state.nextSeq}`,
          x: ex,
          y: ey,
          vx: (rng() - 0.5) * 140,
          vy: -120 - rng() * 90,
          value: 1,
          lifeSec: 12,
        });
      }
    }
  }

  // Crack nearby Lootboxes
  for (const box of state.lootboxes) {
    if (box.opened) continue;
    const bx = box.tx * TILE_SIZE + TILE_SIZE * 0.5;
    const by = box.ty * TILE_SIZE + TILE_SIZE * 0.5;
    if (Math.abs(bx - playerCx) <= range && Math.abs(by - playerCy) <= 64) {
      box.opened = true;
      hitAnything = true;
      if (rng() < 0.5) {
        const coinQty = 4 + Math.floor(rng() * 5);
        box.rewardText = `+${coinQty} Void Coins`;
        for (let c = 0; c < coinQty; c++) {
          state.coinDrops.push({
            id: `d_coin_${++state.nextSeq}`,
            x: bx,
            y: by,
            vx: (rng() - 0.5) * 150,
            vy: -130 - rng() * 80,
            value: 1,
            lifeSec: 12,
          });
        }
        state.lastEventMessage = `Lootbox: ${box.rewardText}`;
      } else {
        const ptype =
          DUNGEON_POTION_TYPES[Math.floor(rng() * DUNGEON_POTION_TYPES.length)] ??
          'vitality_draught';
        const emptyIdx = state.potions.findIndex((p) => p === null);
        if (emptyIdx >= 0) {
          state.potions[emptyIdx] = ptype;
          box.rewardText = DUNGEON_POTION_SPECS[ptype].label;
          state.lastEventMessage = `Lootbox: ${box.rewardText} (Slot ${emptyIdx + 1})`;
        } else {
          applyPotionEffect(state, ptype);
          box.rewardText = `${DUNGEON_POTION_SPECS[ptype].label} (Used)`;
        }
      }
      state.pendingEvents.push({
        type: 'lootbox_open',
        x: bx,
        y: by,
        label: box.rewardText ?? 'Loot!',
      });
    }
  }

  return hitAnything;
}

export function stepDungeonSimulation(
  state: DungeonRunState,
  world: WorldState,
  playerRect: { x: number; y: number; w: number; h: number },
  rawDt: number,
  rng: () => number = Math.random
): void {
  if (state.status !== 'active') return;
  const dt = Math.max(0, Math.min(0.05, rawDt));
  const playerCx = playerRect.x + playerRect.w * 0.5;
  const playerCy = playerRect.y + playerRect.h * 0.5;

  if (state.invulnSec > 0) state.invulnSec = Math.max(0, state.invulnSec - dt);
  if (state.attackCooldownSec > 0) state.attackCooldownSec = Math.max(0, state.attackCooldownSec - dt);
  if (state.slashAnimSec > 0) state.slashAnimSec = Math.max(0, state.slashAnimSec - dt);

  // Determine current floor from player vertical center (shared ceiling/floor row belongs to the upper floor)
  const playerTileY = Math.floor(playerCy / TILE_SIZE);
  let bestFloor = state.currentFloorIndex;
  for (let i = state.floors.length - 1; i >= 0; i--) {
    const f = state.floors[i];
    if (playerTileY <= f.baseY && playerTileY > f.ceilingY) {
      bestFloor = f.floorIndex;
      break;
    }
  }
  state.currentFloorIndex = bestFloor;

  // Step enemies (active on player's current floor)
  for (const enemy of state.enemies) {
    if (enemy.state === 'dead') continue;
    enemy.animPhase += dt * 5.2;
    if (enemy.hitFlashSec > 0) enemy.hitFlashSec = Math.max(0, enemy.hitFlashSec - dt);
    if (enemy.floorIndex !== state.currentFloorIndex) continue;

    const spec = DUNGEON_ENEMY_SPECS[enemy.type];
    const ex = enemy.x + enemy.width * 0.5;
    const ey = enemy.y + enemy.height * 0.5;
    const dx = playerCx - ex;
    const dy = playerCy - ey;
    const dist = Math.hypot(dx, dy);
    const speedScale = enemy.enraged ? 1.25 : 1.0;

    enemy.cooldownTimer = Math.max(0, enemy.cooldownTimer - dt);

    if (enemy.state === 'patrol') {
      enemy.facing = dx >= 0 ? 1 : -1;
      const moveDir = Math.abs(dx) > 20 ? (dx >= 0 ? 1 : -1) : enemy.patrolDir;
      enemy.vx += (moveDir * spec.speedPxPerSec * speedScale - enemy.vx) * Math.min(1, dt * 8);
      if (spec.isFlying) {
        const hoverTargetY = playerCy - 36 + Math.sin(enemy.animPhase * 0.7) * 18;
        enemy.vy = Math.max(-70, Math.min(70, (hoverTargetY - ey) * 2.0));
      }
      if (dist <= spec.attackRangePx && enemy.cooldownTimer <= 0) {
        enemy.state = 'windup';
        enemy.stateTimer = enemy.enraged ? spec.windupSec * 0.78 : spec.windupSec;
        enemy.vx = 0;
      }
    } else if (enemy.state === 'windup') {
      enemy.vx *= Math.max(0, 1 - dt * 10);
      enemy.stateTimer -= dt;
      if (enemy.stateTimer <= 0) {
        enemy.state = 'attack';
        enemy.stateTimer = 0.28;
        enemy.attackPattern = (enemy.attackPattern + 1) % 3;

        if (enemy.type === 'void_wisp') {
          const norm = Math.max(1, dist);
          state.projectiles.push({
            id: `d_proj_${++state.nextSeq}`,
            x: ex,
            y: ey,
            vx: (dx / norm) * 210,
            vy: (dy / norm) * 210,
            damage: enemy.damage,
            lifeSec: 2.6,
            colorHex: spec.accentHex,
            radius: 6,
          });
        } else if (enemy.type === 'void_siphon') {
          // Spread of 3 void bolts
          const baseAngle = Math.atan2(dy, dx);
          for (const offset of [-0.28, 0, 0.28]) {
            state.projectiles.push({
              id: `d_proj_${++state.nextSeq}`,
              x: ex,
              y: ey,
              vx: Math.cos(baseAngle + offset) * 185,
              vy: Math.sin(baseAngle + offset) * 185,
              damage: enemy.damage,
              lifeSec: 2.4,
              colorHex: spec.accentHex,
              radius: 5,
            });
          }
        } else if (enemy.type === 'void_warden' && enemy.attackPattern === 1) {
          const baseAngle = Math.atan2(dy, dx);
          for (const offset of [-0.32, 0, 0.32]) {
            state.projectiles.push({
              id: `d_proj_${++state.nextSeq}`,
              x: ex,
              y: ey,
              vx: Math.cos(baseAngle + offset) * 235,
              vy: Math.sin(baseAngle + offset) * 235,
              damage: enemy.damage,
              lifeSec: 2.8,
              colorHex: enemy.enraged ? '#facc15' : '#c084fc',
              radius: 7,
            });
          }
        } else {
          // Melee lunge / slam / leap
          enemy.vx = enemy.facing * (enemy.type === 'void_leaper' ? 280 : 230);
          if (enemy.type === 'void_leaper' || enemy.type === 'void_warden') {
            enemy.vy = -180;
          }
          if (dist <= spec.attackRangePx * 0.92 && Math.abs(dy) < 64) {
            applyPlayerDamage(state, enemy.damage);
          }
        }
      }
    } else if (enemy.state === 'attack') {
      enemy.stateTimer -= dt;
      if (enemy.stateTimer <= 0) {
        enemy.state = 'recover';
        enemy.stateTimer = 0.24;
      }
    } else if (enemy.state === 'recover') {
      enemy.vx *= Math.max(0, 1 - dt * 8);
      enemy.stateTimer -= dt;
      if (enemy.stateTimer <= 0) {
        enemy.state = 'patrol';
        enemy.cooldownTimer = enemy.enraged
          ? spec.attackCooldownSec * 0.72
          : spec.attackCooldownSec;
      }
    }

    // Clamp horizontally inside dungeon walls
    enemy.x = Math.max(TILE_SIZE, Math.min((world.width - 1) * TILE_SIZE - enemy.width, enemy.x + enemy.vx * dt));
    const floorMeta = state.floors[enemy.floorIndex];
    if (floorMeta) {
      const floorTopY = floorMeta.baseY * TILE_SIZE - enemy.height;
      const ceilBotY = (floorMeta.ceilingY + 1) * TILE_SIZE;
      const prevBottom = enemy.y + enemy.height;
      if (!spec.isFlying) {
        enemy.vy = Math.min(480, enemy.vy + 520 * dt);
      }
      let nextY = Math.max(ceilBotY, Math.min(floorTopY, enemy.y + enemy.vy * dt));
      if (!spec.isFlying && enemy.vy >= 0) {
        const nextBottom = nextY + enemy.height;
        const footRow = Math.floor(nextBottom / TILE_SIZE);
        const prevRow = Math.floor((prevBottom - 1) / TILE_SIZE);
        if (footRow > prevRow && footRow >= 0 && footRow < world.height) {
          const txLeft = Math.max(0, Math.floor((enemy.x + 4) / TILE_SIZE));
          const txRight = Math.min(world.width - 1, Math.floor((enemy.x + enemy.width - 4) / TILE_SIZE));
          for (let tx = txLeft; tx <= txRight; tx++) {
            if (world.fg[footRow * world.width + tx] !== 0) {
              nextY = footRow * TILE_SIZE - enemy.height;
              enemy.vy = 0;
              break;
            }
          }
        }
      }
      enemy.y = nextY;
      if (enemy.y >= floorTopY) enemy.vy = 0;
    }
  }

  // Step projectiles
  for (let i = state.projectiles.length - 1; i >= 0; i--) {
    const p = state.projectiles[i];
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    p.lifeSec -= dt;
    const hitPlayer =
      Math.abs(p.x - playerCx) < playerRect.w * 0.48 + p.radius &&
      Math.abs(p.y - playerCy) < playerRect.h * 0.48 + p.radius;
    if (hitPlayer) {
      applyPlayerDamage(state, p.damage);
      state.projectiles.splice(i, 1);
      continue;
    }
    if (
      p.lifeSec <= 0 ||
      p.x < TILE_SIZE ||
      p.x > (world.width - 1) * TILE_SIZE
    ) {
      state.projectiles.splice(i, 1);
    }
  }

  // Step magnetized Void Coin drops (rest on solid floors/platforms until collected)
  for (let i = state.coinDrops.length - 1; i >= 0; i--) {
    const coin = state.coinDrops[i];
    coin.lifeSec -= dt;
    const dx = playerCx - coin.x;
    const dy = playerCy - coin.y;
    const dist = Math.hypot(dx, dy);
    if (dist < 170) {
      const pull = 360 * dt;
      coin.x += (dx / Math.max(1, dist)) * pull;
      coin.y += (dy / Math.max(1, dist)) * pull;
    } else {
      const prevY = coin.y;
      coin.vy = Math.min(340, coin.vy + 420 * dt);
      coin.x = Math.max(TILE_SIZE + 8, Math.min((world.width - 1) * TILE_SIZE - 8, coin.x + coin.vx * dt));
      coin.y += coin.vy * dt;
      coin.vx *= Math.max(0, 1 - dt * 3);
      if (coin.vy >= 0) {
        const tx = Math.max(0, Math.min(world.width - 1, Math.floor(coin.x / TILE_SIZE)));
        const nextRow = Math.floor((coin.y + 6) / TILE_SIZE);
        const prevRow = Math.floor((prevY + 5) / TILE_SIZE);
        if (nextRow > prevRow && nextRow >= 0 && nextRow < world.height && world.fg[nextRow * world.width + tx] !== 0) {
          coin.y = nextRow * TILE_SIZE - 6;
          coin.vy = 0;
          coin.vx *= 0.4;
        }
      }
    }
    if (dist < 28 || coin.lifeSec <= 0) {
      if (dist < 28) {
        state.pooledVoidCoins += coin.value;
        state.pendingEvents.push({
          type: 'coin_pickup',
          x: coin.x,
          y: coin.y,
          value: coin.value,
        });
      }
      state.coinDrops.splice(i, 1);
    }
  }

  // Check floor clears & shatter VOID_BARRIER tiles
  for (const floor of state.floors) {
    if (state.floorsCleared[floor.floorIndex]) continue;
    const aliveOnFloor = state.enemies.some(
      (e) => e.floorIndex === floor.floorIndex && e.state !== 'dead'
    );
    if (!aliveOnFloor) {
      state.floorsCleared[floor.floorIndex] = true;
      state.pooledVoidXp += 25 + floor.floorIndex * 10;
      const shatteredTiles: Array<{ tx: number; ty: number }> = [];
      for (const tile of floor.barrierTiles) {
        world.fg[tile.ty * world.width + tile.tx] = 0;
        shatteredTiles.push(tile);
      }
      if (shatteredTiles.length > 0) {
        state.pendingEvents.push({
          type: 'barrier_shatter',
          floorIndex: floor.floorIndex,
          tiles: shatteredTiles,
        });
      }
      state.pendingEvents.push({
        type: 'floor_clear',
        floorIndex: floor.floorIndex,
      });
      if (floor.floorIndex === state.floors.length - 1) {
        state.pendingEvents.push({ type: 'exit_unlocked' });
        state.lastEventMessage = 'Void Warden defeated! Exit Portal unlocked!';
      } else {
        state.lastEventMessage = `Floor ${floor.floorIndex + 1} cleared! Barrier shattered!`;
      }
    }
  }
}
