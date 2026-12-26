import { ITEM_IDS } from '@data/items/ids.ts';
import { TILE_SIZE } from '@data/constants/index.ts';
import type { DungeonCoinDrop, DungeonLootbox, DungeonProjectile } from '@client/simulation/dungeonSimulation.ts';

// ============================================================================
// VOID DUNGEON — Strictly Monochrome Obsidian / Charcoal / Slate / Silver Art
// Zero violet/purple hues. Cold pale-cyan/ice-white accents reserved strictly
// for Voidflame braziers, rune seams, energy barrier bars, and the Exit Portal.
// ============================================================================

function tileHash(tx: number, ty: number, salt = 0): number {
  let n = Math.imul(tx * 374761393 + ty * 668265263 + salt * 2147483647, 1274126177);
  n ^= n >>> 16;
  return (n >>> 0) / 4294967295;
}

function drawObsidianBrickBase(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  s: number,
  tx: number,
  ty: number
): void {
  const h = tileHash(tx, ty, 1);
  // Deep mortar frame
  ctx.fillStyle = '#07080c';
  ctx.fillRect(x, y, s, s);
  // Staggered ashlar blocks
  const rowH = Math.floor(s * 0.5);
  const offset = (ty & 1) === 0 ? 0 : Math.floor(s * 0.5);
  const shades = ['#12151c', '#151922', '#101319', '#181c26'];
  for (let row = 0; row < 2; row++) {
    const ry = y + row * rowH + 1;
    const rh = rowH - 2;
    const split = (offset + row * 12) % s;
    const leftShade = shades[(tx + row + (h > 0.5 ? 1 : 0)) & 3];
    const rightShade = shades[(tx + row + 2 + (h > 0.65 ? 1 : 0)) & 3];
    if (split > 6 && split < s - 6) {
      ctx.fillStyle = leftShade;
      ctx.fillRect(x + 1, ry, split - 2, rh);
      ctx.fillStyle = '#252b38';
      ctx.fillRect(x + 1, ry, split - 2, 2);
      ctx.fillStyle = '#0b0d12';
      ctx.fillRect(x + 1, ry + rh - 2, split - 2, 2);

      ctx.fillStyle = rightShade;
      ctx.fillRect(x + split + 1, ry, s - split - 2, rh);
      ctx.fillStyle = '#252b38';
      ctx.fillRect(x + split + 1, ry, s - split - 2, 2);
      ctx.fillStyle = '#0b0d12';
      ctx.fillRect(x + split + 1, ry + rh - 2, s - split - 2, 2);
    } else {
      ctx.fillStyle = leftShade;
      ctx.fillRect(x + 1, ry, s - 2, rh);
      ctx.fillStyle = '#252b38';
      ctx.fillRect(x + 1, ry, s - 2, 2);
      ctx.fillStyle = '#0b0d12';
      ctx.fillRect(x + 1, ry + rh - 2, s - 2, 2);
    }
  }
  // Subtle micro stone grain speckles
  if (h > 0.35) {
    ctx.fillStyle = '#323a4b';
    ctx.fillRect(x + Math.floor(8 + h * 36), y + Math.floor(10 + tileHash(tx, ty, 2) * 38), 3, 2);
  }
  if (h > 0.6) {
    ctx.fillStyle = '#0a0c10';
    ctx.fillRect(x + Math.floor(12 + tileHash(tx, ty, 3) * 34), y + Math.floor(18 + h * 28), 4, 2);
  }
}

export function drawDungeonTile(
  ctx: CanvasRenderingContext2D,
  itemId: number,
  screenX: number,
  screenY: number,
  nowMs: number,
  tx = 0,
  ty = 0
): boolean {
  const x = Math.round(screenX);
  const y = Math.round(screenY);
  const s = TILE_SIZE;

  // --- Foreground Structural Void Blocks ---
  if (itemId === ITEM_IDS.VOID_STONE_BRICK) {
    drawObsidianBrickBase(ctx, x, y, s, tx, ty);
    return true;
  }

  if (itemId === ITEM_IDS.VOID_FLOOR_CAP) {
    drawObsidianBrickBase(ctx, x, y, s, tx, ty);
    // Crisp chiseled top flagstone cap
    ctx.fillStyle = '#07080c';
    ctx.fillRect(x, y, s, 12);
    ctx.fillStyle = '#2b3240';
    ctx.fillRect(x + 1, y + 1, s - 2, 9);
    ctx.fillStyle = '#535e73';
    ctx.fillRect(x + 1, y + 1, s - 2, 3);
    ctx.fillStyle = '#8b97ad';
    ctx.fillRect(x + 3, y + 1, s - 6, 1);
    // Slab seam ticks
    const seamX = x + Math.floor(s * (0.28 + tileHash(tx, ty, 4) * 0.44));
    ctx.fillStyle = '#0d1016';
    ctx.fillRect(seamX, y, 2, 11);
    return true;
  }

  if (itemId === ITEM_IDS.VOID_CRACKED_SLAB) {
    drawObsidianBrickBase(ctx, x, y, s, tx, ty);
    // Top trim
    ctx.fillStyle = '#252b38';
    ctx.fillRect(x + 1, y + 1, s - 2, 7);
    ctx.fillStyle = '#687387';
    ctx.fillRect(x + 2, y + 1, s - 4, 2);
    // Jagged silver-ash fracture fissures
    ctx.fillStyle = '#06070a';
    const fx = x + Math.floor(14 + tileHash(tx, ty, 5) * 26);
    ctx.fillRect(fx, y + 2, 3, 14);
    ctx.fillRect(fx + 2, y + 14, 3, 12);
    ctx.fillRect(fx - 2, y + 24, 3, 16);
    ctx.fillRect(fx + 4, y + 18, 12, 2);
    ctx.fillStyle = '#737f94';
    ctx.fillRect(fx - 1, y + 3, 1, 10);
    ctx.fillRect(fx + 5, y + 17, 9, 1);
    return true;
  }

  if (itemId === ITEM_IDS.VOID_RUNE_FLOOR) {
    drawObsidianBrickBase(ctx, x, y, s, tx, ty);
    // Polished obsidian cap with recessed pale-cyan rune seam
    ctx.fillStyle = '#262d3b';
    ctx.fillRect(x + 1, y + 1, s - 2, 10);
    ctx.fillStyle = '#707d94';
    ctx.fillRect(x + 2, y + 1, s - 4, 2);
    // Geometric floor rune inlay
    ctx.fillStyle = '#07090d';
    ctx.fillRect(x + 10, y + 20, s - 20, 18);
    ctx.fillStyle = '#2d3748';
    ctx.fillRect(x + 12, y + 22, s - 24, 14);
    ctx.fillStyle = '#67e8f9';
    ctx.fillRect(x + 16, y + 28, s - 32, 2);
    ctx.fillRect(x + Math.floor(s * 0.5) - 1, y + 23, 2, 12);
    ctx.fillStyle = '#ecfeff';
    ctx.fillRect(x + Math.floor(s * 0.5) - 2, y + 27, 4, 4);
    // Faint top-edge glyph
    ctx.fillStyle = 'rgba(165, 243, 252, 0.55)';
    ctx.fillRect(x + 12, y + 5, s - 24, 2);
    return true;
  }

  if (itemId === ITEM_IDS.VOID_PLATFORM_BRIDGE) {
    // Iron-banded obsidian deck (only top 24px solid visually, open brackets below)
    ctx.fillStyle = '#050608';
    ctx.fillRect(x, y, s, 22);
    ctx.fillStyle = '#1f2430';
    ctx.fillRect(x + 1, y + 2, s - 2, 16);
    // Bright top bevel so platforms clearly read as climbable
    ctx.fillStyle = '#566175';
    ctx.fillRect(x + 1, y + 2, s - 2, 4);
    ctx.fillStyle = '#9aa6b8';
    ctx.fillRect(x + 2, y + 2, s - 4, 1);
    // Iron rivet straps
    for (const rx of [x + 8, x + s - 14]) {
      ctx.fillStyle = '#11141a';
      ctx.fillRect(rx, y + 1, 6, 20);
      ctx.fillStyle = '#7c879b';
      ctx.fillRect(rx + 2, y + 6, 2, 2);
      ctx.fillRect(rx + 2, y + 14, 2, 2);
    }
    // Hanging underside truss struts
    ctx.fillStyle = '#0c0f14';
    ctx.fillRect(x + 6, y + 22, 4, 10);
    ctx.fillRect(x + s - 10, y + 22, 4, 10);
    ctx.fillStyle = '#2c3342';
    ctx.fillRect(x + 10, y + 22, s - 20, 3);
    ctx.fillStyle = '#1a1f29';
    ctx.fillRect(x + 14, y + 25, 4, 6);
    ctx.fillRect(x + s - 18, y + 25, 4, 6);
    return true;
  }

  if (itemId === ITEM_IDS.VOID_ARCH_CAP) {
    drawObsidianBrickBase(ctx, x, y, s, tx, ty);
    // Heavy corbeled lower lip for ceiling weight
    ctx.fillStyle = '#06070a';
    ctx.fillRect(x, y + s - 12, s, 12);
    ctx.fillStyle = '#232936';
    ctx.fillRect(x + 2, y + s - 11, s - 4, 7);
    ctx.fillStyle = '#475266';
    ctx.fillRect(x + 4, y + s - 11, s - 8, 2);
    // Downward stone teeth
    if ((tx & 1) === 0) {
      ctx.fillStyle = '#0a0c10';
      ctx.fillRect(x + Math.floor(s * 0.5) - 6, y + s - 4, 12, 4);
      ctx.fillStyle = '#1f2531';
      ctx.fillRect(x + Math.floor(s * 0.5) - 4, y + s - 4, 8, 3);
    }
    return true;
  }

  // --- Recessed Enclosed Interior Background Walls ---
  if (itemId === ITEM_IDS.VOID_BG_WALL) {
    ctx.fillStyle = '#090b10';
    ctx.fillRect(x, y, s, s);
    const alt = (tx + ty) % 2 === 0;
    ctx.fillStyle = alt ? '#0e1117' : '#0c0f15';
    ctx.fillRect(x + 1, y + 1, s - 2, Math.floor(s * 0.5) - 2);
    ctx.fillStyle = alt ? '#0c0f15' : '#0f1219';
    ctx.fillRect(x + 1, y + Math.floor(s * 0.5) + 1, s - 2, Math.floor(s * 0.5) - 2);
    // Subtle recessed top edge line
    ctx.fillStyle = '#161b24';
    ctx.fillRect(x + 2, y + 1, s - 4, 1);
    ctx.fillRect(x + 2, y + Math.floor(s * 0.5) + 1, s - 4, 1);
    // Faint vertical block split
    const split = (ty & 1) === 0 ? x + 28 : x + 12;
    ctx.fillStyle = '#06080b';
    ctx.fillRect(split, y + 1, 2, Math.floor(s * 0.5) - 1);
    return true;
  }

  if (itemId === ITEM_IDS.VOID_BG_PILLAR) {
    // Base enclosed wall
    ctx.fillStyle = '#090b10';
    ctx.fillRect(x, y, s, s);
    // Centered fluted obsidian column
    const px = x + 12;
    const pw = s - 24;
    ctx.fillStyle = '#050608';
    ctx.fillRect(px - 2, y, pw + 4, s);
    ctx.fillStyle = '#151923';
    ctx.fillRect(px, y, pw, s);
    // Fluted ridges catching faint cold light
    ctx.fillStyle = '#252c3b';
    ctx.fillRect(px + 4, y, 5, s);
    ctx.fillRect(px + 15, y, 6, s);
    ctx.fillRect(px + 27, y, 4, s);
    ctx.fillStyle = '#363f52';
    ctx.fillRect(px + 5, y, 2, s);
    ctx.fillRect(px + 16, y, 2, s);
    // Subtle horizontal collar ring near mid-rows
    if (ty === 3 || ty === 11) {
      ctx.fillStyle = '#0b0e14';
      ctx.fillRect(px - 4, y + 20, pw + 8, 12);
      ctx.fillStyle = '#3b4457';
      ctx.fillRect(px - 3, y + 22, pw + 6, 4);
    }
    return true;
  }

  if (itemId === ITEM_IDS.VOID_BG_RUNE_MURAL) {
    ctx.fillStyle = '#090b10';
    ctx.fillRect(x, y, s, s);
    // Recessed carved monolith frame
    ctx.fillStyle = '#11151d';
    ctx.fillRect(x + 6, y + 4, s - 12, s - 8);
    ctx.fillStyle = '#242b38';
    ctx.fillRect(x + 8, y + 6, s - 16, 2);
    ctx.fillRect(x + 8, y + s - 8, s - 16, 2);
    // Stark pale-silver geometric Void sigil
    const cx = x + Math.floor(s * 0.5);
    const cy = y + Math.floor(s * 0.5);
    ctx.fillStyle = '#475569';
    ctx.fillRect(cx - 12, cy - 1, 24, 2);
    ctx.fillRect(cx - 1, cy - 16, 2, 32);
    ctx.fillStyle = '#94a3b8';
    ctx.fillRect(cx - 6, cy - 6, 12, 12);
    ctx.fillStyle = '#0f131a';
    ctx.fillRect(cx - 4, cy - 4, 8, 8);
    ctx.fillStyle = '#a5f3fc';
    ctx.fillRect(cx - 2, cy - 2, 4, 4);
    return true;
  }

  if (itemId === ITEM_IDS.VOID_BG_BANNER) {
    ctx.fillStyle = '#090b10';
    ctx.fillRect(x, y, s, s);
    // Iron crossbar rod at top
    ctx.fillStyle = '#050608';
    ctx.fillRect(x + 8, y + 4, s - 16, 6);
    ctx.fillStyle = '#475569';
    ctx.fillRect(x + 9, y + 5, s - 18, 2);
    // Tattered ash-grey & silver hanging cloth
    ctx.fillStyle = '#1f2530';
    ctx.fillRect(x + 14, y + 10, s - 28, s - 20);
    ctx.fillStyle = '#2e3646';
    ctx.fillRect(x + 16, y + 10, s - 32, s - 24);
    // Silver geometric emblem
    ctx.fillStyle = '#94a3b8';
    ctx.fillRect(x + 28, y + 16, 4, 22);
    ctx.fillRect(x + 22, y + 22, 16, 4);
    ctx.fillStyle = '#cbd5e1';
    ctx.fillRect(x + 28, y + 22, 4, 4);
    // Tattered lower notches
    ctx.fillStyle = '#090b10';
    ctx.fillRect(x + 18, y + s - 16, 6, 8);
    ctx.fillRect(x + 30, y + s - 14, 5, 6);
    ctx.fillRect(x + 40, y + s - 18, 4, 10);
    return true;
  }

  if (itemId === ITEM_IDS.VOID_BG_VAULT_RIB) {
    ctx.fillStyle = '#090b10';
    ctx.fillRect(x, y, s, s);
    // Curved ceiling vault rib
    ctx.fillStyle = '#171c26';
    ctx.fillRect(x, y, s, 18);
    ctx.fillStyle = '#262d3d';
    ctx.fillRect(x, y + 2, s, 8);
    ctx.fillStyle = '#3b4457';
    ctx.fillRect(x, y + 10, s, 2);
    // Keyed arch bracket
    ctx.fillStyle = '#11151d';
    ctx.fillRect(x + 22, y + 12, 16, 18);
    ctx.fillStyle = '#2c3445';
    ctx.fillRect(x + 24, y + 14, 12, 12);
    return true;
  }

  // --- Animated Ornate Obsidian Energy Gate Barrier (Zero Violet) ---
  if (itemId === ITEM_IDS.VOID_BARRIER) {
    const pulse = 0.62 + Math.sin(nowMs * 0.009 + ty * 0.6) * 0.28;
    // Obsidian arch frame columns on left & right edges
    ctx.fillStyle = '#06070a';
    ctx.fillRect(x + 4, y, s - 8, s);
    ctx.fillStyle = '#181c24';
    ctx.fillRect(x + 6, y, 10, s);
    ctx.fillRect(x + s - 16, y, 10, s);
    ctx.fillStyle = '#475569';
    ctx.fillRect(x + 8, y, 2, s);
    ctx.fillRect(x + s - 10, y, 2, s);
    // Pulsing vertical crystalline pale-cyan energy bars
    ctx.fillStyle = `rgba(103, 232, 249, ${(pulse * 0.24).toFixed(2)})`;
    ctx.fillRect(x + 16, y, s - 32, s);
    const barPositions = [x + 21, x + 29, x + 37];
    for (let i = 0; i < barPositions.length; i++) {
      const bx = barPositions[i];
      const barAlpha = 0.55 + Math.sin(nowMs * 0.012 + i * 1.4 + ty * 0.5) * 0.35;
      ctx.fillStyle = `rgba(165, 243, 252, ${barAlpha.toFixed(2)})`;
      ctx.fillRect(bx, y, 3, s);
      ctx.fillStyle = '#ecfeff';
      ctx.fillRect(bx + 1, y, 1, s);
    }
    // Horizontal iron lock bands
    ctx.fillStyle = '#0d1016';
    ctx.fillRect(x + 6, y + 6, s - 12, 4);
    ctx.fillRect(x + 6, y + s - 10, s - 12, 4);
    ctx.fillStyle = '#94a3b8';
    ctx.fillRect(x + 10, y + 7, s - 20, 1);
    return true;
  }

  // --- Animated Monochrome-Silver & Pale-Cyan Exit Portal (Zero Violet) ---
  if (itemId === ITEM_IDS.VOID_EXIT_PORTAL) {
    const cx = x + s * 0.5;
    const cy = y + s * 0.5;
    const pulse = Math.sin(nowMs * 0.005);
    const r = s * 0.44 + pulse * 2.5;
    ctx.save();
    // Outer obsidian stone ring frame
    ctx.fillStyle = '#06070a';
    ctx.beginPath();
    ctx.arc(cx, cy, r + 10, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#334155';
    ctx.beginPath();
    ctx.arc(cx, cy, r + 7, 0, Math.PI * 2);
    ctx.fill();
    // Cold pale-cyan rift halo
    ctx.fillStyle = `rgba(165, 243, 252, ${(0.22 + pulse * 0.08).toFixed(2)})`;
    ctx.beginPath();
    ctx.arc(cx, cy, r + 4, 0, Math.PI * 2);
    ctx.fill();
    // Swirling dark mirror interior
    ctx.fillStyle = '#0f172a';
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#67e8f9';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(cx, cy, r - 4, nowMs * 0.004, nowMs * 0.004 + Math.PI * 1.4);
    ctx.stroke();
    // Brilliant white-silver core
    ctx.fillStyle = '#ecfeff';
    ctx.beginPath();
    ctx.arc(cx, cy, r * 0.38 + pulse, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
    return true;
  }

  return false;
}

export function drawDungeonBrazier(
  ctx: CanvasRenderingContext2D,
  screenX: number,
  screenY: number,
  nowMs: number,
  seed = 0
): void {
  const cx = Math.round(screenX + TILE_SIZE * 0.5);
  const by = Math.round(screenY + TILE_SIZE - 8);
  const flick = Math.sin(nowMs * 0.014 + seed * 3.1);
  const flick2 = Math.cos(nowMs * 0.021 + seed * 1.7);

  ctx.save();
  // Soft cold pale-cyan light halo behind the flame
  const grad = ctx.createRadialGradient(cx, by - 22, 4, cx, by - 22, 76 + flick * 6);
  grad.addColorStop(0, 'rgba(165, 243, 252, 0.22)');
  grad.addColorStop(0.45, 'rgba(103, 232, 249, 0.08)');
  grad.addColorStop(1, 'rgba(103, 232, 249, 0)');
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.arc(cx, by - 22, 76 + flick * 6, 0, Math.PI * 2);
  ctx.fill();

  // Iron wall sconce mount & bowl
  ctx.fillStyle = '#06070a';
  ctx.fillRect(cx - 10, by - 14, 20, 14);
  ctx.fillStyle = '#2c3444';
  ctx.fillRect(cx - 8, by - 12, 16, 10);
  ctx.fillStyle = '#64748b';
  ctx.fillRect(cx - 11, by - 15, 22, 4);
  ctx.fillRect(cx - 3, by - 2, 6, 10);

  // Flickering cold pale-cyan / ice-white Voidflame
  const fh = 18 + Math.round(flick * 4);
  ctx.fillStyle = '#0e7490';
  ctx.fillRect(cx - 6, by - 15 - fh, 12, fh);
  ctx.fillStyle = '#67e8f9';
  ctx.fillRect(cx - 4 + Math.round(flick2), by - 15 - fh + 3, 8, fh - 3);
  ctx.fillStyle = '#ecfeff';
  ctx.fillRect(cx - 2, by - 15 - Math.floor(fh * 0.6), 4, Math.floor(fh * 0.6));
  // Tiny rising spark
  const sy = by - 26 - ((nowMs * 0.03 + seed * 17) % 24);
  ctx.fillStyle = '#cffafe';
  ctx.fillRect(cx + Math.round(flick2 * 4), Math.round(sy), 2, 2);
  ctx.restore();
}

export function drawDungeonMotes(
  ctx: CanvasRenderingContext2D,
  viewW: number,
  viewH: number,
  camX: number,
  camY: number,
  nowMs: number
): void {
  ctx.save();
  for (let i = 0; i < 24; i++) {
    const speedX = 7 + (i % 4) * 3;
    const speedY = 9 + (i % 5) * 4;
    const wx = ((i * 197 + nowMs * 0.001 * speedX) % (viewW + 80)) - 40;
    const wy = ((i * 131 - nowMs * 0.001 * speedY) % (viewH + 80) + viewH + 80) % (viewH + 80) - 40;
    const sx = (wx - (camX * 0.12) % viewW + viewW) % viewW;
    const sy = (wy - (camY * 0.08) % viewH + viewH) % viewH;
    const alpha = 0.14 + Math.sin(nowMs * 0.003 + i * 2.1) * 0.1;
    ctx.fillStyle = i % 3 === 0 ? `rgba(165, 243, 252, ${alpha.toFixed(2)})` : `rgba(203, 213, 225, ${alpha.toFixed(2)})`;
    const sz = i % 4 === 0 ? 3 : 2;
    ctx.fillRect(Math.round(sx), Math.round(sy), sz, sz);
  }
  ctx.restore();
}

export function drawDungeonLootbox(
  ctx: CanvasRenderingContext2D,
  box: DungeonLootbox,
  screenX: number,
  screenY: number,
  nowMs: number
): void {
  const x = Math.round(screenX + 5);
  const y = Math.round(screenY + (box.opened ? 18 : 10));
  const w = TILE_SIZE - 10;
  const h = box.opened ? TILE_SIZE - 22 : TILE_SIZE - 14;

  // Heavy dark ink outline
  ctx.fillStyle = '#050608';
  ctx.fillRect(x - 2, y - 2, w + 4, h + 4);
  // Iron-bound obsidian chest body
  ctx.fillStyle = box.opened ? '#11151d' : '#1e2430';
  ctx.fillRect(x, y, w, h);
  // Beveled steel trim bands
  ctx.fillStyle = box.opened ? '#334155' : '#64748b';
  ctx.fillRect(x, y, w, 5);
  ctx.fillRect(x + 6, y, 5, h);
  ctx.fillRect(x + w - 11, y, 5, h);
  // Gold lock clasp for instant visual pop against dark Void rooms
  if (!box.opened) {
    const glow = 0.65 + Math.sin(nowMs * 0.007) * 0.3;
    ctx.fillStyle = '#78350f';
    ctx.fillRect(x + Math.floor(w * 0.5) - 6, y + 8, 12, 12);
    ctx.fillStyle = `rgba(250, 204, 21, ${glow.toFixed(2)})`;
    ctx.fillRect(x + Math.floor(w * 0.5) - 4, y + 10, 8, 8);
    ctx.fillStyle = '#fef9c3';
    ctx.fillRect(x + Math.floor(w * 0.5) - 2, y + 11, 3, 3);
  } else {
    ctx.fillStyle = '#090b10';
    ctx.fillRect(x + 2, y + 4, w - 4, 8);
  }
}

export function drawDungeonCoinDrop(
  ctx: CanvasRenderingContext2D,
  coin: DungeonCoinDrop,
  screenX: number,
  screenY: number,
  nowMs: number
): void {
  const bob = Math.sin(nowMs * 0.01 + coin.x) * 2.5;
  const x = Math.round(screenX);
  const y = Math.round(screenY + bob);
  // Obsidian rim + bright pale-cyan/silver crystal coin
  ctx.fillStyle = '#06070a';
  ctx.fillRect(x - 6, y - 6, 12, 12);
  ctx.fillStyle = '#94a3b8';
  ctx.fillRect(x - 4, y - 4, 8, 8);
  ctx.fillStyle = '#a5f3fc';
  ctx.fillRect(x - 3, y - 3, 6, 6);
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(x - 1, y - 2, 2, 3);
}

export function drawDungeonProjectile(
  ctx: CanvasRenderingContext2D,
  proj: DungeonProjectile,
  screenX: number,
  screenY: number
): void {
  const x = Math.round(screenX);
  const y = Math.round(screenY);
  ctx.save();
  // Dark ink outer ring for instant readability over any wall
  ctx.fillStyle = '#07080c';
  ctx.beginPath();
  ctx.arc(x, y, proj.radius + 2, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = proj.colorHex;
  ctx.beginPath();
  ctx.arc(x, y, proj.radius, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.arc(x - 1, y - 1, proj.radius * 0.45, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}
