import {
  BLOCKGROVE_ART_THEME as THEME,
  deriveColorRamp,
  mixHex,
  shadeHex,
} from "@data/visuals/artTheme.ts";
import { hueShiftHex, selectOutlineColor } from "@client/assets/character/characterArtStyle.ts";
import type { ItemDefinition as ItemDef } from "@data/items/index.ts";

export { THEME, deriveColorRamp, mixHex, shadeHex, hueShiftHex, selectOutlineColor };

export const CATALOG_TEX30_SIZE = 30;

export const tex30Cache = new Map<number, HTMLCanvasElement>();

export function isFarmableExcluded(itemId: number): boolean {
  return (itemId >= 900 && itemId <= 939) || (itemId >= 950 && itemId <= 989);
}

export function prng(seed: number): () => number {
  let s = (seed * 2654435761 + 1013904223) >>> 0;
  if (s === 0) s = 0x9e3779b9;
  return () => {
    s ^= s << 13;
    s ^= s >>> 17;
    s ^= s << 5;
    return (s >>> 0) / 4294967296;
  };
}

export function px(ctx: CanvasRenderingContext2D, x: number, y: number, color: string) {
  const ix = Math.round(x);
  const iy = Math.round(y);
  if (ix < 0 || ix >= 30 || iy < 0 || iy >= 30) return;
  ctx.fillStyle = color;
  ctx.fillRect(ix, iy, 1, 1);
}

export function rect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  color: string
) {
  const x0 = Math.max(0, Math.round(x));
  const y0 = Math.max(0, Math.round(y));
  const x1 = Math.min(30, Math.round(x + w));
  const y1 = Math.min(30, Math.round(y + h));
  if (x1 <= x0 || y1 <= y0) return;
  ctx.fillStyle = color;
  ctx.fillRect(x0, y0, x1 - x0, y1 - y0);
}

export function bevel30(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  base: string,
  hi: string,
  sh: string,
  out: string = THEME.ink.outline
) {
  const isDefaultInk = out.toLowerCase() === THEME.ink.outline;
  const outLit = isDefaultInk ? selectOutlineColor(base, true, out) : out;
  const outDark = isDefaultInk ? selectOutlineColor(base, false, out) : out;
  rect(ctx, x, y, w, h, outDark);
  if (w > 2 && h > 2) {
    // Hue-shifted selective lit top-left outer contour
    rect(ctx, x, y, w - 1, 1, outLit);
    rect(ctx, x, y, 1, h - 1, outLit);
  }
  if (w <= 2 || h <= 2) {
    rect(ctx, x + 1, y + 1, Math.max(1, w - 2), Math.max(1, h - 2), base);
    return;
  }
  const deepSh = hueShiftHex(sh, -12, 0.06, -0.09);
  rect(ctx, x + 1, y + 1, w - 2, h - 2, base);
  // Crisp sunlit top-left chamfer
  rect(ctx, x + 1, y + 1, w - 2, 1, hi);
  rect(ctx, x + 1, y + 1, 1, h - 2, hi);
  // Sculpted 2.5D lower-right lip + corner anchor
  rect(ctx, x + 1, y + h - 2, w - 2, 1, sh);
  rect(ctx, x + w - 2, y + 1, 1, h - 2, sh);
  px(ctx, x + w - 2, y + h - 2, deepSh);
  if (w >= 8 && h >= 8) {
    // Secondary subtle inner depth shelf along bottom lip
    rect(ctx, x + 2, y + h - 3, w - 4, 1, mixHex(base, sh, 0.35));
    // Soft upper shoulder highlight
    rect(ctx, x + 2, y + 2, w - 4, 1, mixHex(base, hi, 0.25));
  }
  // Specular glint on top-left inner rim
  const rim = hueShiftHex(hi, 6, -0.06, 0.14);
  rect(ctx, x + 2, y + 1, Math.max(2, Math.floor((w - 4) * 0.45)), 1, rim);
  px(ctx, x + 1, y + 2, rim);
}

export function dither30(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  cA: string,
  cB: string,
  density = 0.5
) {
  for (let py = y; py < y + h; py++) {
    for (let px0 = x; px0 < x + w; px0++) {
      const bayer = ((px0 & 1) * 2 + (py & 1)) / 4;
      px(ctx, px0, py, bayer < density ? cA : cB);
    }
  }
}

export function drawDisc30(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  r: number,
  base: string,
  hi: string,
  sh: string,
  out: string = THEME.ink.outline
) {
  const rOut = r + 0.8;
  for (let y = Math.floor(cy - rOut - 1); y <= Math.ceil(cy + rOut + 1); y++) {
    for (let x = Math.floor(cx - rOut - 1); x <= Math.ceil(cx + rOut + 1); x++) {
      const dx = x - cx;
      const dy = y - cy;
      const d = Math.hypot(dx, dy);
      if (d <= rOut && d > r - 0.25) {
        px(ctx, x, y, out);
      } else if (d <= r - 0.25) {
        if (dx + dy < -r * 0.45) px(ctx, x, y, hi);
        else if (dx + dy > r * 0.55) px(ctx, x, y, sh);
        else px(ctx, x, y, base);
      }
    }
  }
  px(ctx, Math.round(cx - r * 0.35), Math.round(cy - r * 0.35), '#ffffff');
}

export function drawDiamond30(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  rx: number,
  ry: number,
  base: string,
  hi: string,
  sh: string,
  out: string = THEME.ink.outline
) {
  for (let y = Math.floor(cy - ry - 1); y <= Math.ceil(cy + ry + 1); y++) {
    for (let x = Math.floor(cx - rx - 1); x <= Math.ceil(cx + rx + 1); x++) {
      const dx = (x - cx) / rx;
      const dy = (y - cy) / ry;
      const m = Math.abs(dx) + Math.abs(dy);
      if (m <= 1.18 && m > 0.94) {
        px(ctx, x, y, out);
      } else if (m <= 0.94) {
        if (dx + dy < -0.25) px(ctx, x, y, hi);
        else if (dx + dy > 0.3) px(ctx, x, y, sh);
        else px(ctx, x, y, base);
      }
    }
  }
  px(ctx, Math.round(cx - rx * 0.25), Math.round(cy - ry * 0.25), '#ffffff');
}

export function drawLine30(
  ctx: CanvasRenderingContext2D,
  x0: number,
  y0: number,
  x1: number,
  y1: number,
  color: string,
  thickness = 1
) {
  const steps = Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0), 1);
  const r = Math.floor(thickness / 2);
  for (let i = 0; i <= steps; i++) {
    const t = i / steps;
    const cx = Math.round(x0 + (x1 - x0) * t);
    const cy = Math.round(y0 + (y1 - y0) * t);
    rect(ctx, cx - r, cy - r, thickness, thickness, color);
  }
}

export function drawBricks30(
  ctx: CanvasRenderingContext2D,
  baseHex: string,
  mortarHex: string,
  seed: number,
  opts?: { recessed?: boolean; rows?: number; cracked?: boolean }
) {
  const ramp = deriveColorRamp(baseHex);
  const effectiveBase = opts?.recessed ? shadeHex(ramp.base, -0.18) : ramp.base;
  const outDark = selectOutlineColor(effectiveBase, false, ramp.outline);
  const outLit = selectOutlineColor(effectiveBase, true, ramp.outline);
  const mortarDeep = hueShiftHex(mortarHex, -10, 0.05, -0.08);
  const rows = opts?.rows ?? 5;
  const rowH = Math.floor(28 / rows);
  const rand = prng(seed);

  rect(ctx, 0, 0, 30, 30, outDark);
  if (!opts?.recessed) {
    rect(ctx, 0, 0, 29, 1, outLit);
    rect(ctx, 0, 0, 1, 29, outLit);
  }
  rect(ctx, 1, 1, 28, 28, mortarHex);

  for (let r = 0; r < rows; r++) {
    const by = 1 + r * rowH;
    const bh = r === rows - 1 ? 29 - by - 1 : rowH - 1;
    const offset = r % 2 === 1 ? 5 : 0;
    for (let bx = 1 - offset; bx < 29; bx += 10) {
      const x0 = Math.max(1, bx);
      const x1 = Math.min(29, bx + 9);
      const bw = x1 - x0;
      if (bw <= 1) continue;
      const v = (rand() - 0.5) * 0.14;
      const hueJitter = (rand() - 0.5) * 8;
      const bFill = hueShiftHex(shadeHex(effectiveBase, v), hueJitter, 0.02, 0);
      const bHi = hueShiftHex(bFill, 8, -0.04, 0.14);
      const bRim = hueShiftHex(bFill, 10, -0.06, 0.22);
      const bSh = hueShiftHex(bFill, -14, 0.08, -0.14);
      const bDeep = hueShiftHex(bFill, -18, 0.1, -0.22);
      rect(ctx, x0, by, bw, bh, bFill);
      // 2.5D brick top-left lit face
      rect(ctx, x0, by, bw, 1, bHi);
      rect(ctx, x0, by, 1, bh, bHi);
      // 2.5D brick underside lip & right bevel
      rect(ctx, x0, by + bh - 1, bw, 1, bSh);
      rect(ctx, x0 + bw - 1, by, 1, bh, bSh);
      px(ctx, x0 + bw - 1, by + bh - 1, bDeep);
      // Deep mortar recess shadow immediately below each brick course
      if (by + bh < 29) {
        rect(ctx, x0, by + bh, bw, 1, mortarDeep);
      }
      if (bw >= 4 && bh >= 3) {
        px(ctx, x0 + 1, by, bRim);
        px(ctx, x0 + 1, by + 1, bHi);
        if (opts?.cracked && rand() > 0.62) {
          px(ctx, x0 + Math.floor(bw / 2), by + 1, bDeep);
          px(ctx, x0 + Math.floor(bw / 2) + 1, by + 2, bSh);
        }
      }
    }
  }
}

export function drawWoodPlanks30(
  ctx: CanvasRenderingContext2D,
  baseHex: string,
  seed: number,
  opts?: { recessed?: boolean; vertical?: boolean }
) {
  const ramp = deriveColorRamp(baseHex);
  const base = opts?.recessed ? shadeHex(ramp.base, -0.2) : ramp.base;
  const hi = hueShiftHex(base, 10, -0.04, 0.13);
  const rim = hueShiftHex(base, 12, -0.06, 0.21);
  const sh = hueShiftHex(base, -14, 0.08, -0.13);
  const seam = hueShiftHex(base, -20, 0.1, -0.28);
  const rand = prng(seed);

  bevel30(ctx, 0, 0, 30, 30, base, hi, sh, ramp.outline);

  if (opts?.vertical) {
    for (const pxCol of [7, 15, 22]) {
      rect(ctx, pxCol - 1, 1, 1, 28, sh);
      rect(ctx, pxCol, 1, 1, 28, seam);
      rect(ctx, pxCol + 1, 1, 1, 28, hi);
    }
    for (let y = 2; y < 28; y++) {
      for (let x = 2; x < 28; x++) {
        if (x === 7 || x === 15 || x === 22) continue;
        const wave = Math.sin(y * 0.45 + x * 0.9);
        if (wave > 0.72) px(ctx, x, y, hi);
        else if (wave < -0.72) px(ctx, x, y, sh);
      }
    }
  } else {
    for (const pyRow of [7, 15, 22]) {
      // Sculpted lower bevel on plank above + recessed groove + sunlit upper edge on plank below
      rect(ctx, 1, pyRow - 1, 28, 1, sh);
      rect(ctx, 1, pyRow, 28, 1, seam);
      rect(ctx, 1, pyRow + 1, 28, 1, hi);
      rect(ctx, 2, pyRow + 1, 10, 1, rim);
    }
    for (let y = 2; y < 28; y++) {
      if (y === 7 || y === 15 || y === 22 || y === 6 || y === 14 || y === 21) continue;
      for (let x = 2; x < 28; x++) {
        const wave = Math.sin(x * 0.38 + y * 1.15);
        if (wave > 0.72) px(ctx, x, y, hi);
        else if (wave < -0.72) px(ctx, x, y, sh);
      }
    }
    // Wood knots with top-left lip & recessed dimple
    for (const [kx, ky] of [
      [8, 4],
      [21, 11],
      [12, 19],
      [23, 25],
    ]) {
      px(ctx, kx, ky, seam);
      px(ctx, kx + 1, ky, sh);
      if (rand() > 0.25) px(ctx, kx - 1, ky, rim);
    }
    // Forged iron nail heads with subtle catchlights
    for (const [nx, ny] of [
      [3, 3],
      [26, 3],
      [3, 10],
      [26, 10],
      [3, 18],
      [26, 18],
      [3, 25],
      [26, 25],
    ]) {
      px(ctx, nx, ny, seam);
      if (nx > 2 && ny > 2) px(ctx, nx - 1, ny, hi);
    }
  }
}

export function drawStoneMatrix30(
  ctx: CanvasRenderingContext2D,
  baseHex: string,
  secondaryHex: string,
  accentHex: string,
  seed: number,
  style: 'cobble' | 'strata' | 'granular' | 'crystalline' = 'cobble'
) {
  const ramp = deriveColorRamp(baseHex);
  const secRamp = deriveColorRamp(secondaryHex);
  const hi = hueShiftHex(baseHex, 8, -0.04, 0.14);
  const sh = hueShiftHex(baseHex, -14, 0.08, -0.14);
  const deep = hueShiftHex(baseHex, -20, 0.1, -0.24);
  const rand = prng(seed);

  bevel30(ctx, 0, 0, 30, 30, ramp.base, hi, sh, ramp.outline);

  for (let y = 2; y < 28; y++) {
    for (let x = 2; x < 28; x++) {
      const r = rand();
      if (style === 'strata') {
        const bandVal = (y + Math.sin(x * 0.35) * 1.8);
        const band = Math.floor(bandVal / 3) % 3;
        const ridge = Math.floor(bandVal) % 3 === 0;
        if (band === 0) px(ctx, x, y, ridge ? accentHex : (r > 0.3 ? hi : accentHex));
        else if (band === 1) px(ctx, x, y, r > 0.5 ? ramp.base : secRamp.base);
        else px(ctx, x, y, r > 0.35 ? sh : deep);
      } else if (style === 'granular') {
        if (r < 0.2) px(ctx, x, y, hi);
        else if (r < 0.42) px(ctx, x, y, sh);
        else if (r < 0.54) px(ctx, x, y, secRamp.base);
        else if (r < 0.6) px(ctx, x, y, accentHex);
      } else if (style === 'crystalline') {
        const diag = (x + y * 2) % 9;
        if (diag === 0) px(ctx, x, y, accentHex);
        else if (diag === 1) px(ctx, x, y, hi);
        else if (diag === 5) px(ctx, x, y, sh);
        else if (diag === 6) px(ctx, x, y, deep);
        else if (r < 0.15) px(ctx, x, y, secRamp.highlight);
      } else {
        // Cobble fractures with lit upper faces & carved shadow crevices
        const cell = ((x * 5 + y * 7) ^ Math.floor(r * 13)) % 11;
        if (cell === 0) px(ctx, x, y, deep);
        else if (cell === 1) px(ctx, x, y, hi);
        else if (cell === 2) px(ctx, x, y, secRamp.base);
        else if (cell === 3) px(ctx, x, y, sh);
        else if (r < 0.08) px(ctx, x, y, accentHex);
      }
    }
  }

  // Sculpted 2.5D pebble/nodule clusters (paired lit top + shaded underside = tactile relief)
  const noduleCount = style === 'granular' ? 6 : style === 'cobble' ? 5 : 3;
  for (let i = 0; i < noduleCount; i++) {
    const nx = 4 + Math.floor(rand() * 20);
    const ny = 4 + Math.floor(rand() * 19);
    const nw = 2 + Math.floor(rand() * 2);
    rect(ctx, nx, ny, nw, 1, style === 'crystalline' ? accentHex : hi);
    rect(ctx, nx, ny + 1, nw, 1, style === 'granular' ? secRamp.base : ramp.base);
    rect(ctx, nx, ny + 2, nw, 1, deep);
  }
}

export function drawPickaxe30(
  ctx: CanvasRenderingContext2D,
  headPrimary: string,
  headSecondary: string,
  headAccent: string,
  shaftColor = '#8b5a2b',
  crystalGlow = false
) {
  const out = THEME.ink.outline;
  const shaftHi = shadeHex(shaftColor, 0.22);
  const shaftSh = shadeHex(shaftColor, -0.25);

  // Diagonal wooden shaft from bottom-left (4,25) to top-right (22,7)
  for (let i = 0; i <= 18; i++) {
    const sx = 4 + i;
    const sy = 25 - i;
    rect(ctx, sx - 1, sy - 1, 4, 4, out);
  }
  for (let i = 0; i <= 18; i++) {
    const sx = 4 + i;
    const sy = 25 - i;
    px(ctx, sx, sy, shaftHi);
    px(ctx, sx + 1, sy, shaftColor);
    px(ctx, sx, sy + 1, shaftColor);
    px(ctx, sx + 1, sy + 1, shaftSh);
  }
  // Pommel cap at bottom-left
  bevel30(ctx, 2, 24, 5, 5, headSecondary, headAccent, shadeHex(headSecondary, -0.25), out);

  // Curved twin-fluke pickaxe head centered at (19, 10)
  // Upper-left prong arching from (8, 4) to (19, 10)
  // Lower-right prong arching from (19, 10) to (26, 21)
  const headPixels: Array<[number, number, 'hi' | 'base' | 'sh' | 'spark']> = [
    // Left fluke
    [8, 5, 'spark'], [9, 4, 'hi'], [10, 4, 'hi'], [11, 4, 'hi'], [12, 5, 'hi'],
    [13, 5, 'hi'], [14, 6, 'hi'], [15, 6, 'hi'], [16, 7, 'hi'], [17, 8, 'hi'],
    [9, 5, 'base'], [10, 5, 'base'], [11, 5, 'base'], [12, 6, 'base'], [13, 6, 'base'],
    [14, 7, 'base'], [15, 7, 'base'], [16, 8, 'base'], [17, 9, 'base'],
    [10, 6, 'sh'], [11, 6, 'sh'], [12, 7, 'sh'], [13, 7, 'sh'], [14, 8, 'sh'],
    [15, 8, 'sh'], [16, 9, 'sh'],
    // Center collar
    [18, 8, 'hi'], [19, 8, 'spark'], [20, 9, 'hi'], [21, 10, 'hi'],
    [18, 9, 'base'], [19, 9, 'base'], [20, 10, 'base'], [19, 10, 'base'], [20, 11, 'sh'],
    // Right fluke
    [21, 11, 'hi'], [22, 12, 'hi'], [23, 13, 'hi'], [24, 14, 'hi'], [25, 15, 'hi'],
    [25, 16, 'hi'], [25, 17, 'hi'], [25, 18, 'hi'], [24, 19, 'spark'],
    [20, 12, 'base'], [21, 12, 'base'], [22, 13, 'base'], [23, 14, 'base'],
    [24, 15, 'base'], [24, 16, 'base'], [24, 17, 'base'], [24, 18, 'base'],
    [20, 13, 'sh'], [21, 13, 'sh'], [22, 14, 'sh'], [23, 15, 'sh'], [23, 16, 'sh'], [23, 17, 'sh'],
  ];

  for (const [hx, hy] of headPixels) {
    rect(ctx, hx - 1, hy - 1, 3, 3, out);
  }
  for (const [hx, hy, tone] of headPixels) {
    const col =
      tone === 'spark'
        ? '#ffffff'
        : tone === 'hi'
          ? headAccent
          : tone === 'base'
            ? headPrimary
            : headSecondary;
    px(ctx, hx, hy, col);
  }
  if (crystalGlow) {
    for (const [gx, gy] of [
      [7, 3],
      [14, 3],
      [26, 12],
      [26, 20],
    ]) {
      px(ctx, gx, gy, headAccent);
      px(ctx, gx + 1, gy, '#ffffff');
    }
  }
}

export function drawFishingRod30(
  ctx: CanvasRenderingContext2D,
  rodPrimary: string,
  rodSecondary: string,
  rodAccent: string,
  tier: number
) {
  const out = THEME.ink.outline;
  // Diagonal rod blank from bottom-left (3, 26) to top-right (23, 4)
  for (let i = 0; i <= 20; i++) {
    const rx = 3 + i;
    const ry = 26 - Math.round(i * 1.1);
    const w = i < 6 ? 3 : 2;
    rect(ctx, rx - 1, ry - 1, w + 1, w + 1, out);
  }
  for (let i = 0; i <= 20; i++) {
    const rx = 3 + i;
    const ry = 26 - Math.round(i * 1.1);
    if (i < 6) {
      // Cork/wrapped grip
      px(ctx, rx, ry, i % 2 === 0 ? '#d97706' : '#f59e0b');
      px(ctx, rx + 1, ry, rodSecondary);
    } else {
      px(ctx, rx, ry, i % 3 === 0 ? rodAccent : rodPrimary);
      if (i < 14) px(ctx, rx + 1, ry, rodSecondary);
    }
  }

  // Spinning Reel mounted near (9, 20)
  drawDisc30(ctx, 10, 20, 3.2, rodSecondary, rodAccent, shadeHex(rodSecondary, -0.3), out);
  px(ctx, 10, 20, '#ffffff');

  // Fishing line dropping from tip (23, 4) down to bobber/lure at (24, 21)
  for (let ly = 5; ly <= 17; ly++) {
    px(ctx, 24, ly, tier >= 4 ? rodAccent : '#cbd5e1');
  }

  // Tiered Lure / Bobber at (24, 20)
  drawDisc30(
    ctx,
    24,
    20,
    tier >= 4 ? 3.5 : 2.8,
    tier >= 5 ? rodAccent : '#ef4444',
    '#ffffff',
    rodSecondary,
    out
  );
  // Hook below bobber
  px(ctx, 24, 24, out);
  px(ctx, 24, 25, '#e2e8f0');
  px(ctx, 23, 26, '#e2e8f0');
  px(ctx, 22, 25, '#ffffff');

  if (tier >= 3) {
    // Aura sparkles for higher-tier rods
    for (let s = 0; s < tier - 1; s++) {
      const sx = 6 + ((s * 7) % 14);
      const sy = 4 + ((s * 5) % 10);
      px(ctx, sx, sy, rodAccent);
      px(ctx, sx + 1, sy, '#ffffff');
    }
  }
}

export function drawOreVeinTile30(
  ctx: CanvasRenderingContext2D,
  orePrimary: string,
  oreSecondary: string,
  oreAccent: string,
  rockBase: string,
  seed: number
) {
  drawStoneMatrix30(ctx, rockBase, shadeHex(rockBase, -0.18), shadeHex(rockBase, 0.14), seed, 'cobble');
  const out = THEME.ink.outline;
  const clusters: Array<[number, number, number, number]> = [
    [6, 6, 4, 3],
    [19, 7, 5, 4],
    [12, 14, 6, 4],
    [6, 21, 5, 4],
    [20, 20, 5, 4],
  ];
  for (const [cx, cy, rx, ry] of clusters) {
    drawDiamond30(ctx, cx, cy, rx * 0.7, ry * 0.7, orePrimary, oreAccent, oreSecondary, out);
  }
}

export function drawRawOreChunk30(
  ctx: CanvasRenderingContext2D,
  def: ItemDef,
  tierIndex: number
) {
  const out = THEME.ink.outline;
  const p = def.colorPrimary;
  const s = def.colorSecondary;
  const a = def.colorAccent;

  // Dark matrix pedestal base at bottom
  bevel30(ctx, 5, 19, 20, 7, '#334155', '#64748b', '#1e293b', out);

  // Multi-spired crystalline / metallic raw ore cluster rising from matrix
  const spires: Array<[number, number, number, number]> = [
    [15, 13, 6, 9],
    [9, 15, 4.5, 6.5],
    [21, 15, 4.5, 6.5],
  ];
  if (tierIndex >= 5) {
    spires.push([12, 10, 4, 7], [18, 10, 4, 7]);
  }
  for (const [cx, cy, rx, ry] of spires) {
    drawDiamond30(ctx, cx, cy, rx, ry, p, a, s, out);
  }
  // Extra specular facet lines & sparkles for high-tier ores
  drawLine30(ctx, 15, 6, 15, 18, a, 1);
  px(ctx, 14, 7, '#ffffff');
  px(ctx, 15, 7, '#ffffff');
  if (tierIndex >= 4) {
    for (const [gx, gy] of [
      [5, 6],
      [24, 6],
      [4, 13],
      [25, 13],
    ]) {
      px(ctx, gx, gy, a);
      px(ctx, gx + 1, gy, '#ffffff');
    }
  }
}

export function drawFragment30(
  ctx: CanvasRenderingContext2D,
  p: string,
  s: string,
  a: string,
  itemId = 201
) {
  const out = THEME.ink.outline;
  const deep = shadeHex(s, -0.32);
  // Dark mineral shadow cradle underneath shards
  rect(ctx, 6, 23, 18, 2, out);
  rect(ctx, 8, 22, 14, 2, deep);

  // Back-left & back-right secondary crushed shards
  drawDiamond30(ctx, 8.5, 17.5, 4.2, 5.5, s, p, deep, out);
  drawDiamond30(ctx, 21, 17, 4.8, 5.8, p, a, s, out);

  // Dominant center fractured crystal / ore fragment
  drawDiamond30(ctx, 14.5, 13.5, 6.2, 8.2, p, a, s, out);
  drawLine30(ctx, 14, 7, 13, 18, a, 1);
  px(ctx, 13, 8, '#ffffff');
  px(ctx, 14, 9, '#ffffff');
  px(ctx, 20, 14, '#ffffff');

  // Tier-distinctive surface accents for Silver..Divinium
  if (itemId === 206) {
    // Diamond Fragment prism gleam
    px(ctx, 16, 12, '#ffffff');
    px(ctx, 15, 13, '#e0f2fe');
    px(ctx, 9, 15, '#ffffff');
  } else if (itemId === 207 || itemId === 205) {
    // Silver & Platinum mirror glint
    drawLine30(ctx, 11, 11, 16, 11, '#ffffff', 1);
  } else if (itemId === 208) {
    // Cosmonite astral flecks
    px(ctx, 7, 9, '#f0abfc');
    px(ctx, 22, 10, '#67e8f9');
    px(ctx, 16, 16, '#fef08a');
  } else if (itemId === 209) {
    // Divinium solar halo specks
    px(ctx, 7, 8, '#fef08a');
    px(ctx, 22, 8, '#ffffff');
    px(ctx, 15, 4, '#fef08a');
  }
}

export function drawIngot30(
  ctx: CanvasRenderingContext2D,
  p: string,
  s: string,
  a: string,
  itemId = 210
) {
  const out = THEME.ink.outline;
  const deep = shadeHex(s, -0.34);
  // Bottom foundry bullion bar
  bevel30(ctx, 3, 16, 24, 9, s, p, deep, out);
  rect(ctx, 5, 18, 20, 2, p);
  // Top stacked chamfered bullion bar
  bevel30(ctx, 6, 8, 18, 10, p, a, s, out);
  // Top reflective crown plate
  rect(ctx, 9, 10, 12, 4, mixHex(p, a, 0.55));
  rect(ctx, 9, 10, 7, 1, '#ffffff');
  px(ctx, 16, 10, '#ffffff');
  // Foundry hallmark stamp
  rect(ctx, 13, 12, 4, 2, s);
  px(ctx, 14, 12, deep);

  if (itemId === 215 || itemId === 216) {
    // Diamond & Platinum razor sheen
    drawLine30(ctx, 20, 9, 22, 12, '#ffffff', 1);
  } else if (itemId === 217) {
    // Cosmonite stellar core dots
    px(ctx, 7, 6, '#e879f9');
    px(ctx, 22, 6, '#67e8f9');
    px(ctx, 15, 11, '#fef08a');
  } else if (itemId === 218) {
    // Divinium royal brilliance
    px(ctx, 14, 5, '#fef08a');
    px(ctx, 15, 5, '#ffffff');
    px(ctx, 7, 7, '#fef08a');
    px(ctx, 22, 7, '#fef08a');
  }
}

export function drawFish30(
  ctx: CanvasRenderingContext2D,
  bodyPrimary: string,
  bodySecondary: string,
  finAccent: string,
  variant: 'minnow' | 'carp' | 'trout' | 'slimefin'
) {
  const out = THEME.ink.outline;
  const bodyRx = variant === 'carp' ? 9 : variant === 'minnow' ? 7.5 : 8.5;
  const bodyRy = variant === 'carp' ? 6.5 : variant === 'minnow' ? 4.2 : 5.2;

  // Forked caudal tail fin at right (21..27, 9..21)
  for (let ty = 9; ty <= 21; ty++) {
    const dist = Math.abs(ty - 15);
    const txStart = 20 + Math.floor(dist * 0.4);
    const txEnd = 25 + Math.floor(dist * 0.35);
    rect(ctx, txStart - 1, ty - 1, txEnd - txStart + 3, 3, out);
  }
  for (let ty = 9; ty <= 21; ty++) {
    const dist = Math.abs(ty - 15);
    const txStart = 20 + Math.floor(dist * 0.4);
    const txEnd = 25 + Math.floor(dist * 0.35);
    rect(ctx, txStart, ty, Math.max(1, txEnd - txStart + 1), 1, dist % 2 === 0 ? finAccent : bodySecondary);
  }

  // Dorsal fin on top (11..18, 6..10) & ventral fin on bottom
  bevel30(ctx, 11, 6, 7, 5, bodySecondary, finAccent, shadeHex(bodySecondary, -0.25), out);
  bevel30(ctx, 12, 19, 6, 4, bodySecondary, finAccent, shadeHex(bodySecondary, -0.25), out);

  // Elliptical fish body centered at (13, 15)
  for (let y = 7; y <= 23; y++) {
    for (let x = 3; x <= 22; x++) {
      const dx = (x - 13) / bodyRx;
      const dy = (y - 15) / bodyRy;
      const d = Math.hypot(dx, dy);
      if (d <= 1.14 && d > 0.94) {
        px(ctx, x, y, out);
      } else if (d <= 0.94) {
        if (dy < -0.3) px(ctx, x, y, bodySecondary);
        else if (dy > 0.35) px(ctx, x, y, finAccent);
        else {
          // Scale pattern
          const scale = (x + y) % 3 === 0;
          px(ctx, x, y, scale ? mixHex(bodyPrimary, finAccent, 0.35) : bodyPrimary);
        }
      }
    }
  }

  // Gill arch & eye at left (7..9, 13..16)
  px(ctx, 10, 13, out);
  px(ctx, 10, 14, out);
  px(ctx, 10, 15, out);
  px(ctx, 10, 16, out);
  rect(ctx, 6, 13, 3, 3, '#ffffff');
  rect(ctx, 6, 14, 2, 2, out);
  px(ctx, 7, 13, '#ffffff');

  if (variant === 'slimefin') {
    // Glowing toxic slime droplets & dorsal spines
    for (const [gx, gy] of [
      [8, 6],
      [15, 4],
      [10, 24],
      [18, 24],
    ]) {
      px(ctx, gx, gy, '#a3e635');
      px(ctx, gx, gy + 1, '#4ade80');
    }
  } else if (variant === 'trout') {
    // Rainbow lateral stripe & ice sparkles
    rect(ctx, 8, 15, 11, 1, '#f472b6');
    px(ctx, 7, 8, '#ffffff');
    px(ctx, 19, 7, '#bae6fd');
  }
}
