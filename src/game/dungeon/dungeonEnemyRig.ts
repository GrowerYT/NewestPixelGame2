import { drawNeutralContactShadow } from '../characterArtStyle.ts';
import { DUNGEON_ENEMY_SPECS } from './dungeonCatalog.ts';
import type { DungeonEnemyEntity } from './dungeonSimulation.ts';

// ============================================================================
// MODULAR BODY-PARTS ENEMY NPC RIG
// Mirrors Alteria's modular character rig architecture: each enemy archetype
// is assembled from distinct Z-ordered modular parts with pivot offsets and
// procedural state-driven animations (patrol / windup / attack / recover).
// ============================================================================

export interface ModularPartSpec {
  id: string;
  zOrder: number;
  pivotX: number;
  pivotY: number;
  draw: (
    ctx: CanvasRenderingContext2D,
    e: DungeonEnemyEntity,
    t: number,
    flash: boolean
  ) => void;
}

function px(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  fill: string
): void {
  ctx.fillStyle = fill;
  ctx.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h));
}

function outlineBox(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  fill: string,
  outline = '#090714'
): void {
  px(ctx, x - 1, y - 1, w + 2, h + 2, outline);
  px(ctx, x, y, w, h, fill);
}

function partColor(base: string, flash: boolean, enraged: boolean): string {
  if (flash) return '#ffffff';
  if (enraged) return '#facc15';
  return base;
}

function buildStalkerParts(): ModularPartSpec[] {
  const spec = DUNGEON_ENEMY_SPECS.void_stalker;
  return [
    {
      id: 'cloak',
      zOrder: 0,
      pivotX: -4,
      pivotY: 0,
      draw(ctx, e, t, flash) {
        const sway = Math.sin(t * 2) * 3;
        outlineBox(ctx, -11, -18 + sway * 0.2, 10, 26, partColor('#2e1065', flash, e.enraged));
      },
    },
    {
      id: 'backLeg',
      zOrder: 1,
      pivotX: -4,
      pivotY: 14,
      draw(ctx, e, t, flash) {
        const stride = e.state === 'patrol' ? Math.sin(t * 2.2) * 4 : 0;
        outlineBox(ctx, -6 + stride, 10, 7, 14, partColor('#1e1b4b', flash, false));
      },
    },
    {
      id: 'torso',
      zOrder: 2,
      pivotX: 0,
      pivotY: 0,
      draw(ctx, e, _t, flash) {
        outlineBox(ctx, -8, -10, 16, 22, partColor(spec.primaryHex, flash, false));
        px(ctx, -5, -7, 10, 3, partColor(spec.secondaryHex, flash, e.enraged));
      },
    },
    {
      id: 'head',
      zOrder: 3,
      pivotX: 0,
      pivotY: -18,
      draw(ctx, e, t, flash) {
        const bob = Math.sin(t * 1.6) * 1.5;
        outlineBox(ctx, -8, -24 + bob, 16, 14, partColor(spec.secondaryHex, flash, false));
        px(ctx, 2, -19 + bob, 4, 3, e.state === 'windup' ? '#fef08a' : spec.accentHex);
      },
    },
    {
      id: 'frontLeg',
      zOrder: 4,
      pivotX: 4,
      pivotY: 14,
      draw(ctx, e, t, flash) {
        const stride = e.state === 'patrol' ? -Math.sin(t * 2.2) * 4 : 0;
        outlineBox(ctx, 0 + stride, 10, 7, 14, partColor('#2e1065', flash, false));
      },
    },
    {
      id: 'voidBlade',
      zOrder: 5,
      pivotX: 8,
      pivotY: -2,
      draw(ctx, e, _t, flash) {
        const raise = e.state === 'windup' ? -10 : e.state === 'attack' ? 8 : 0;
        outlineBox(ctx, 6, -4 + raise, 14, 5, partColor(spec.accentHex, flash, e.enraged));
      },
    },
  ];
}

function buildWispParts(): ModularPartSpec[] {
  const spec = DUNGEON_ENEMY_SPECS.void_wisp;
  return [
    {
      id: 'outerRing',
      zOrder: 0,
      pivotX: 0,
      pivotY: 0,
      draw(ctx, e, t, flash) {
        ctx.save();
        ctx.strokeStyle = flash ? '#ffffff' : e.state === 'windup' ? '#fef08a' : spec.secondaryHex;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(0, Math.sin(t) * 3, 16, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      },
    },
    {
      id: 'tendrilL',
      zOrder: 1,
      pivotX: -8,
      pivotY: 10,
      draw(ctx, _e, t, flash) {
        px(ctx, -10, 8 + Math.sin(t * 2) * 3, 4, 9, partColor(spec.secondaryHex, flash, false));
      },
    },
    {
      id: 'tendrilR',
      zOrder: 1,
      pivotX: 8,
      pivotY: 10,
      draw(ctx, _e, t, flash) {
        px(ctx, 6, 8 + Math.cos(t * 2) * 3, 4, 9, partColor(spec.secondaryHex, flash, false));
      },
    },
    {
      id: 'coreOrb',
      zOrder: 2,
      pivotX: 0,
      pivotY: 0,
      draw(ctx, _e, t, flash) {
        const bob = Math.sin(t) * 3;
        outlineBox(ctx, -9, -9 + bob, 18, 18, partColor(spec.primaryHex, flash, false));
        px(ctx, -4, -4 + bob, 8, 8, partColor(spec.accentHex, flash, false));
      },
    },
    {
      id: 'eyeIris',
      zOrder: 3,
      pivotX: 3,
      pivotY: 0,
      draw(ctx, e, t, flash) {
        const bob = Math.sin(t) * 3;
        px(ctx, 1, -2 + bob, 4, 4, flash || e.state === 'windup' ? '#fef08a' : '#ffffff');
      },
    },
  ];
}

function buildGolemParts(): ModularPartSpec[] {
  const spec = DUNGEON_ENEMY_SPECS.void_golem;
  return [
    {
      id: 'backArm',
      zOrder: 0,
      pivotX: -14,
      pivotY: -8,
      draw(ctx, e, _t, flash) {
        const slam = e.state === 'windup' ? -12 : e.state === 'attack' ? 10 : 0;
        outlineBox(ctx, -22, -10 + slam, 10, 26, partColor('#334155', flash, false));
      },
    },
    {
      id: 'backLeg',
      zOrder: 1,
      pivotX: -8,
      pivotY: 16,
      draw(ctx, _e, t, flash) {
        outlineBox(ctx, -12 + Math.sin(t * 1.4) * 2, 12, 10, 18, partColor('#1e293b', flash, false));
      },
    },
    {
      id: 'stoneTorso',
      zOrder: 2,
      pivotX: 0,
      pivotY: 0,
      draw(ctx, e, _t, flash) {
        outlineBox(ctx, -15, -16, 30, 30, partColor(spec.primaryHex, flash, false));
        px(ctx, -6, -6, 12, 10, partColor(spec.accentHex, flash, e.state === 'windup'));
      },
    },
    {
      id: 'pauldrons',
      zOrder: 3,
      pivotX: 0,
      pivotY: -14,
      draw(ctx, _e, _t, flash) {
        outlineBox(ctx, -20, -20, 12, 10, partColor(spec.secondaryHex, flash, false));
        outlineBox(ctx, 8, -20, 12, 10, partColor(spec.secondaryHex, flash, false));
      },
    },
    {
      id: 'headPlate',
      zOrder: 4,
      pivotX: 0,
      pivotY: -22,
      draw(ctx, e, _t, flash) {
        outlineBox(ctx, -9, -28, 18, 12, partColor(spec.secondaryHex, flash, false));
        px(ctx, -3, -24, 9, 3, e.state === 'windup' ? '#fef08a' : spec.accentHex);
      },
    },
    {
      id: 'frontLeg',
      zOrder: 5,
      pivotX: 8,
      pivotY: 16,
      draw(ctx, _e, t, flash) {
        outlineBox(ctx, 2 - Math.sin(t * 1.4) * 2, 12, 10, 18, partColor('#334155', flash, false));
      },
    },
    {
      id: 'frontArm',
      zOrder: 6,
      pivotX: 16,
      pivotY: -8,
      draw(ctx, e, _t, flash) {
        const slam = e.state === 'windup' ? -14 : e.state === 'attack' ? 12 : 0;
        outlineBox(ctx, 13, -10 + slam, 12, 28, partColor(spec.secondaryHex, flash, false));
      },
    },
  ];
}

function buildLeaperParts(): ModularPartSpec[] {
  const spec = DUNGEON_ENEMY_SPECS.void_leaper;
  return [
    {
      id: 'hindLegBack',
      zOrder: 0,
      pivotX: -8,
      pivotY: 10,
      draw(ctx, e, _t, flash) {
        const crouch = e.state === 'windup' ? 4 : -2;
        outlineBox(ctx, -12, 6 + crouch, 9, 14, partColor('#3b0764', flash, false));
      },
    },
    {
      id: 'torso',
      zOrder: 1,
      pivotX: 0,
      pivotY: 0,
      draw(ctx, e, _t, flash) {
        const crouch = e.state === 'windup' ? 5 : 0;
        outlineBox(ctx, -9, -8 + crouch, 18, 16, partColor(spec.primaryHex, flash, false));
      },
    },
    {
      id: 'head',
      zOrder: 2,
      pivotX: 2,
      pivotY: -14,
      draw(ctx, e, _t, flash) {
        const crouch = e.state === 'windup' ? 5 : 0;
        outlineBox(ctx, -6, -18 + crouch, 14, 12, partColor(spec.secondaryHex, flash, false));
        px(ctx, 2, -14 + crouch, 4, 3, e.state === 'windup' ? '#fef08a' : spec.accentHex);
      },
    },
    {
      id: 'hindLegFront',
      zOrder: 3,
      pivotX: 6,
      pivotY: 10,
      draw(ctx, e, _t, flash) {
        const crouch = e.state === 'windup' ? 4 : 0;
        outlineBox(ctx, 2, 6 + crouch, 9, 14, partColor(spec.secondaryHex, flash, false));
      },
    },
    {
      id: 'clawFront',
      zOrder: 4,
      pivotX: 10,
      pivotY: 2,
      draw(ctx, e, _t, flash) {
        const swipe = e.state === 'attack' ? 8 : 0;
        px(ctx, 8 + swipe, -2, 8, 4, partColor(spec.accentHex, flash, false));
      },
    },
  ];
}

function buildSiphonParts(): ModularPartSpec[] {
  const spec = DUNGEON_ENEMY_SPECS.void_siphon;
  return [
    {
      id: 'robeSkirt',
      zOrder: 0,
      pivotX: 0,
      pivotY: 12,
      draw(ctx, _e, t, flash) {
        outlineBox(ctx, -11, 4, 22, 20, partColor('#1e1b4b', flash, false));
        px(ctx, -4, 10 + Math.sin(t) * 2, 8, 12, partColor(spec.secondaryHex, flash, false));
      },
    },
    {
      id: 'orbLeft',
      zOrder: 1,
      pivotX: -14,
      pivotY: -6,
      draw(ctx, _e, t, flash) {
        px(ctx, -18, -10 + Math.sin(t * 1.8) * 5, 6, 6, partColor(spec.accentHex, flash, false));
      },
    },
    {
      id: 'orbRight',
      zOrder: 1,
      pivotX: 14,
      pivotY: -6,
      draw(ctx, _e, t, flash) {
        px(ctx, 12, -10 + Math.cos(t * 1.8) * 5, 6, 6, partColor(spec.accentHex, flash, false));
      },
    },
    {
      id: 'torso',
      zOrder: 2,
      pivotX: 0,
      pivotY: -2,
      draw(ctx, _e, _t, flash) {
        outlineBox(ctx, -9, -12, 18, 18, partColor(spec.primaryHex, flash, false));
      },
    },
    {
      id: 'hoodedHead',
      zOrder: 3,
      pivotX: 0,
      pivotY: -18,
      draw(ctx, e, _t, flash) {
        outlineBox(ctx, -8, -26, 16, 14, partColor(spec.secondaryHex, flash, false));
        px(ctx, 0, -21, 5, 3, e.state === 'windup' ? '#fef08a' : spec.accentHex);
      },
    },
  ];
}

function buildWardenParts(): ModularPartSpec[] {
  const spec = DUNGEON_ENEMY_SPECS.void_warden;
  return [
    {
      id: 'enrageHalo',
      zOrder: -1,
      pivotX: 0,
      pivotY: -10,
      draw(ctx, e, t) {
        if (!e.enraged) return;
        ctx.save();
        ctx.strokeStyle = `rgba(250, 204, 21, ${(0.55 + Math.sin(t * 4) * 0.25).toFixed(2)})`;
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.arc(0, -10, 32, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      },
    },
    {
      id: 'spectralCape',
      zOrder: 0,
      pivotX: -8,
      pivotY: 0,
      draw(ctx, e, t, flash) {
        const sway = Math.sin(t * 1.8) * 4;
        outlineBox(ctx, -20, -24 + sway * 0.2, 14, 52, partColor('#3b0764', flash, false));
      },
    },
    {
      id: 'backLeg',
      zOrder: 1,
      pivotX: -8,
      pivotY: 22,
      draw(ctx, _e, t, flash) {
        outlineBox(ctx, -12 + Math.sin(t * 1.8) * 3, 14, 11, 22, partColor('#0f172a', flash, false));
      },
    },
    {
      id: 'armoredTorso',
      zOrder: 2,
      pivotX: 0,
      pivotY: -2,
      draw(ctx, e, _t, flash) {
        outlineBox(ctx, -16, -20, 32, 36, partColor(spec.primaryHex, flash, false));
        px(ctx, -8, -10, 16, 12, partColor(spec.secondaryHex, flash, e.enraged));
        px(ctx, -4, -6, 8, 5, e.enraged ? '#facc15' : '#38bdf8');
      },
    },
    {
      id: 'crownedHelm',
      zOrder: 3,
      pivotX: 0,
      pivotY: -28,
      draw(ctx, e, _t, flash) {
        outlineBox(ctx, -11, -36, 22, 16, partColor(spec.secondaryHex, flash, false));
        // Crown spikes
        px(ctx, -9, -42, 4, 6, partColor(spec.accentHex, flash, e.enraged));
        px(ctx, -2, -45, 4, 9, partColor(spec.accentHex, flash, e.enraged));
        px(ctx, 5, -42, 4, 6, partColor(spec.accentHex, flash, e.enraged));
        px(ctx, 0, -29, 7, 3, e.state === 'windup' ? '#fef08a' : '#38bdf8');
      },
    },
    {
      id: 'frontLeg',
      zOrder: 4,
      pivotX: 8,
      pivotY: 22,
      draw(ctx, _e, t, flash) {
        outlineBox(ctx, 2 - Math.sin(t * 1.8) * 3, 14, 11, 22, partColor('#1e293b', flash, false));
      },
    },
    {
      id: 'greatblade',
      zOrder: 5,
      pivotX: 16,
      pivotY: -6,
      draw(ctx, e, _t, flash) {
        const swing = e.state === 'windup' ? -18 : e.state === 'attack' ? 14 : 0;
        outlineBox(ctx, 14, -18 + swing, 10, 42, partColor(e.enraged ? '#facc15' : '#c084fc', flash, false));
        px(ctx, 12, -16 + swing, 14, 4, '#fef08a');
      },
    },
  ];
}

const RIG_BUILDERS: Readonly<Record<DungeonEnemyEntity['type'], ModularPartSpec[]>> = {
  void_stalker: buildStalkerParts().sort((a, b) => a.zOrder - b.zOrder),
  void_wisp: buildWispParts().sort((a, b) => a.zOrder - b.zOrder),
  void_golem: buildGolemParts().sort((a, b) => a.zOrder - b.zOrder),
  void_leaper: buildLeaperParts().sort((a, b) => a.zOrder - b.zOrder),
  void_siphon: buildSiphonParts().sort((a, b) => a.zOrder - b.zOrder),
  void_warden: buildWardenParts().sort((a, b) => a.zOrder - b.zOrder),
};

export function drawModularDungeonEnemy(
  ctx: CanvasRenderingContext2D,
  enemy: DungeonEnemyEntity,
  screenX: number,
  screenY: number,
  nowMs: number
): void {
  if (enemy.state === 'dead') return;
  const spec = DUNGEON_ENEMY_SPECS[enemy.type];
  const cx = screenX + enemy.width * 0.5;
  const cy = screenY + enemy.height * 0.5;
  const isWindupBlink =
    enemy.state === 'windup' && Math.floor(nowMs / 90) % 2 === 0;
  const flash = enemy.hitFlashSec > 0 || isWindupBlink;

  ctx.save();
  if (!spec.isFlying) {
    ctx.fillStyle = 'rgba(5, 8, 20, 0.34)';
    ctx.beginPath();
    ctx.ellipse(cx, screenY + enemy.height - 2, enemy.width * 0.45, 5, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.translate(Math.round(cx), Math.round(cy));
  ctx.scale(enemy.facing, 1);

  const parts = RIG_BUILDERS[enemy.type];
  for (const part of parts) {
    part.draw(ctx, enemy, enemy.animPhase, flash);
  }
  ctx.restore();

  // Minimalist pixel HP bar above enemy when damaged or boss
  if (enemy.hp < enemy.maxHp || spec.isBoss) {
    const bw = spec.isBoss ? 54 : 36;
    const bh = spec.isBoss ? 6 : 4;
    const bx = Math.round(cx - bw * 0.5);
    const by = Math.round(screenY - (spec.isBoss ? 14 : 10));
    const ratio = Math.max(0, Math.min(1, enemy.hp / Math.max(1, enemy.maxHp)));
    px(ctx, bx - 1, by - 1, bw + 2, bh + 2, '#050814');
    px(ctx, bx, by, bw, bh, '#27132f');
    px(ctx, bx, by, bw * ratio, bh, spec.isBoss && enemy.enraged ? '#facc15' : '#c084fc');
  }
}
