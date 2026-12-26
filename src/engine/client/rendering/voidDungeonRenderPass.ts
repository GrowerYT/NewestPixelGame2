import { PLAYER_HEIGHT, PLAYER_WIDTH, TILE_SIZE } from '@data/constants/index.ts';
import { ITEM_IDS } from '@data/items/index.ts';
import { COSMIC_CANVAS_FONTS } from '@data/visuals/uiTheme.ts';
import {
  drawDungeonBrazier,
  drawDungeonCoinDrop,
  drawDungeonLootbox,
  drawDungeonMotes,
  drawDungeonTile,
} from '@client/assets/dungeon/dungeonArt.ts';
import { drawModularDungeonEnemy } from '@client/assets/dungeon/dungeonEnemyRig.ts';
import type { DungeonRunState } from '@client/simulation/dungeonSimulation.ts';
import type { WorldState } from '@bridge/sharedContracts.ts';

export interface VoidDungeonRenderPassParams {
  ctx: CanvasRenderingContext2D;
  run: DungeonRunState;
  world: WorldState;
  ww: number;
  tx0: number;
  tx1: number;
  ty0: number;
  ty1: number;
  cx: number;
  cy: number;
  viewW: number;
  viewH: number;
  nowMs: number;
  playerX: number;
  playerY: number;
}

/**
 * Pass 5d-void — Void Dungeon dynamic props, Voidflame braziers, gates, lootboxes,
 * Void Coin drops, and articulated TEX=2 Void creatures.
 */
export function renderVoidDungeonPass(params: VoidDungeonRenderPassParams): void {
  const { ctx, run, world, ww, tx0, tx1, ty0, ty1, cx, cy, viewW, viewH, nowMs, playerX, playerY } =
    params;

  const bossIdx = run.rooms.length - 1;
  const exitUnlocked = Boolean(run.roomsCleared[bossIdx]);

  // Drifting pale ash / silver Void motes inside the enclosed rooms
  drawDungeonMotes(ctx, viewW, viewH, cx, cy, nowMs);

  // Flickering pale-cyan Voidflame wall braziers (behind entities)
  for (const b of run.braziers) {
    const bx = b.tx * TILE_SIZE - cx;
    const by = b.ty * TILE_SIZE - cy;
    if (bx + TILE_SIZE < -80 || bx > viewW + 80 || by + TILE_SIZE < -80 || by > viewH + 80) continue;
    drawDungeonBrazier(ctx, bx, by, nowMs, b.seed);
  }

  // Animated ornate obsidian VOID_BARRIER gates & VOID_EXIT_PORTAL (deferred from chunk cache)
  for (let ty = ty0; ty <= ty1; ty++) {
    for (let tx = tx0; tx <= tx1; tx++) {
      const fgId = world.fg[ty * ww + tx];
      if (fgId !== ITEM_IDS.VOID_BARRIER && fgId !== ITEM_IDS.VOID_EXIT_PORTAL) continue;
      const sx = tx * TILE_SIZE - cx;
      const sy = ty * TILE_SIZE - cy;
      drawDungeonTile(ctx, fgId, sx, sy, nowMs, tx, ty);
      if (fgId === ITEM_IDS.VOID_EXIT_PORTAL) {
        ctx.save();
        ctx.font = COSMIC_CANVAS_FONTS.mono(9, 700);
        ctx.textAlign = 'center';
        const label = exitUnlocked ? 'EXIT [CLICK / E]' : 'LOCKED: WARDEN';
        const tw = Math.ceil(ctx.measureText(label).width) + 10;
        const lx = Math.round(sx + TILE_SIZE * 0.5 - tw * 0.5);
        const ly = Math.round(sy - 18);
        ctx.fillStyle = 'rgba(6, 7, 10, 0.9)';
        ctx.fillRect(lx, ly, tw, 14);
        ctx.fillStyle = exitUnlocked ? '#a5f3fc' : '#facc15';
        ctx.fillText(label, sx + TILE_SIZE * 0.5, ly + 10);
        ctx.restore();
      }
    }
  }

  // Dungeon Lootboxes
  for (const box of run.lootboxes) {
    const bx = box.tx * TILE_SIZE - cx;
    const by = box.ty * TILE_SIZE - cy;
    if (bx + TILE_SIZE < -20 || bx > viewW + 20 || by + TILE_SIZE < -20 || by > viewH + 20) continue;
    drawDungeonLootbox(ctx, box, bx, by, nowMs);
    if (!box.opened) {
      const distBox = Math.hypot(
        box.tx * TILE_SIZE + TILE_SIZE * 0.5 - (playerX + PLAYER_WIDTH * 0.5),
        box.ty * TILE_SIZE + TILE_SIZE * 0.5 - (playerY + PLAYER_HEIGHT * 0.5)
      );
      if (distBox < 120) {
        ctx.save();
        ctx.font = COSMIC_CANVAS_FONTS.mono(8, 700);
        ctx.textAlign = 'center';
        ctx.fillStyle = 'rgba(6, 7, 10, 0.9)';
        ctx.fillRect(bx + 2, by - 12, TILE_SIZE - 4, 12);
        ctx.fillStyle = '#fde047';
        ctx.fillText('HIT TO OPEN', bx + TILE_SIZE * 0.5, by - 3);
        ctx.restore();
      }
    }
  }

  // Void Coin drops
  for (const coin of run.coinDrops) {
    const coinSx = coin.x - cx;
    const coinSy = coin.y - cy;
    if (coinSx < -20 || coinSx > viewW + 20 || coinSy < -20 || coinSy > viewH + 20) continue;
    drawDungeonCoinDrop(ctx, coin, coinSx, coinSy, nowMs);
  }

  // Articulated TEX=2 Creature Enemy NPCs
  for (const enemy of run.enemies) {
    if (enemy.state === 'dead') continue;
    const ex = enemy.x - cx;
    const ey = enemy.y - cy;
    if (ex + enemy.width < -48 || ex > viewW + 48 || ey + enemy.height < -68 || ey > viewH + 48) {
      continue;
    }
    drawModularDungeonEnemy(ctx, enemy, ex, ey, nowMs);
  }
}
