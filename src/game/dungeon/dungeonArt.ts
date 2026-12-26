import { ITEM_IDS } from '../catalog/catalogIds.ts';
import { TILE_SIZE } from '../constants.ts';
import type { DungeonCoinDrop, DungeonLootbox, DungeonProjectile } from './dungeonSimulation.ts';

// ============================================================================
// VOID TOWER DUNGEON — Procedural World Rendering Helpers
// ============================================================================

export function drawDungeonTile(
  ctx: CanvasRenderingContext2D,
  itemId: number,
  screenX: number,
  screenY: number,
  nowMs: number
): boolean {
  const x = Math.round(screenX);
  const y = Math.round(screenY);
  const s = TILE_SIZE;

  if (itemId === ITEM_IDS.VOID_STONE_BRICK) {
    ctx.fillStyle = '#0f0c29';
    ctx.fillRect(x, y, s, s);
    ctx.fillStyle = '#1e1b4b';
    ctx.fillRect(x + 2, y + 2, s - 4, s - 4);
    ctx.fillStyle = '#312e81';
    ctx.fillRect(x + 2, y + 2, s - 4, 3);
    ctx.fillStyle = '#09071a';
    ctx.fillRect(x, y + Math.floor(s * 0.5), s, 2);
    ctx.fillRect(x + Math.floor(s * 0.5), y, 2, Math.floor(s * 0.5));
    return true;
  }

  if (itemId === ITEM_IDS.VOID_BARRIER) {
    const pulse = 0.55 + Math.sin(nowMs * 0.008) * 0.25;
    ctx.fillStyle = `rgba(124, 58, 237, ${pulse.toFixed(2)})`;
    ctx.fillRect(x, y, s, s);
    ctx.fillStyle = '#e879f9';
    ctx.fillRect(x + 2, y + 4, s - 4, 3);
    ctx.fillRect(x + 2, y + s - 7, s - 4, 3);
    ctx.fillStyle = '#3b0764';
    ctx.fillRect(x + 6, y + 10, s - 12, s - 20);
    return true;
  }

  if (itemId === ITEM_IDS.VOID_EXIT_PORTAL) {
    const cx = x + s * 0.5;
    const cy = y + s * 0.5;
    const r = s * 0.44 + Math.sin(nowMs * 0.006) * 2;
    ctx.save();
    ctx.fillStyle = 'rgba(56, 189, 248, 0.28)';
    ctx.beginPath();
    ctx.arc(cx, cy, r + 6, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#a855f7';
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#e0f2fe';
    ctx.beginPath();
    ctx.arc(cx, cy, r * 0.45, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
    return true;
  }

  return false;
}

export function drawDungeonLootbox(
  ctx: CanvasRenderingContext2D,
  box: DungeonLootbox,
  screenX: number,
  screenY: number,
  nowMs: number
): void {
  const x = Math.round(screenX + 4);
  const y = Math.round(screenY + (box.opened ? 10 : 6));
  const w = TILE_SIZE - 8;
  const h = box.opened ? TILE_SIZE - 14 : TILE_SIZE - 10;

  ctx.fillStyle = '#090714';
  ctx.fillRect(x - 1, y - 1, w + 2, h + 2);
  ctx.fillStyle = box.opened ? '#27132f' : '#581c87';
  ctx.fillRect(x, y, w, h);
  ctx.fillStyle = box.opened ? '#475569' : '#facc15';
  ctx.fillRect(x, y + 6, w, 3);
  if (!box.opened) {
    const glow = 0.55 + Math.sin(nowMs * 0.007) * 0.3;
    ctx.fillStyle = `rgba(250, 204, 21, ${glow.toFixed(2)})`;
    ctx.fillRect(x + Math.floor(w * 0.5) - 3, y + 5, 6, 6);
  }
}

export function drawDungeonCoinDrop(
  ctx: CanvasRenderingContext2D,
  coin: DungeonCoinDrop,
  screenX: number,
  screenY: number,
  nowMs: number
): void {
  const bob = Math.sin(nowMs * 0.01 + coin.x) * 2;
  const x = Math.round(screenX);
  const y = Math.round(screenY + bob);
  ctx.fillStyle = '#3b0764';
  ctx.fillRect(x - 5, y - 5, 10, 10);
  ctx.fillStyle = '#c084fc';
  ctx.fillRect(x - 4, y - 4, 8, 8);
  ctx.fillStyle = '#fef08a';
  ctx.fillRect(x - 2, y - 2, 4, 4);
}

export function drawDungeonProjectile(
  ctx: CanvasRenderingContext2D,
  proj: DungeonProjectile,
  screenX: number,
  screenY: number
): void {
  ctx.save();
  ctx.fillStyle = proj.colorHex;
  ctx.beginPath();
  ctx.arc(Math.round(screenX), Math.round(screenY), proj.radius, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.arc(Math.round(screenX), Math.round(screenY), proj.radius * 0.45, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}
