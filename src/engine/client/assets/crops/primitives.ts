import { BLOCKGROVE_ART_THEME as THEME, mixHex } from '@data/visuals/artTheme.ts';
import type { CropSpec } from '@data/items/index.ts';
import { TILE_SIZE } from '@data/constants/index.ts';

export type CropGrowthStageName = 'planted' | 'sprout' | 'young' | 'developing' | 'mature';

export type SoilBedVariant = 'loam' | 'ridge' | 'mulch' | 'moss' | 'sandy' | 'wide' | 'trellis';

export type SeedMarkerShape =
  | 'round'
  | 'flat'
  | 'bean'
  | 'clove'
  | 'tuber'
  | 'spores'
  | 'cutting'
  | 'corm'
  | 'fine'
  | 'stone'
  | 'pea';

export interface LeafPalette {
  dark: string;
  mid: string;
  bright: string;
  tip: string;
}

export interface CropDrawContext {
  ctx: CanvasRenderingContext2D;
  spec?: CropSpec;
  sx: number;
  sy: number;
  cx: number;
  moundX: number;
  moundY: number;
  moundW: number;
  moundH: number;
  scale: number;
  stage: CropGrowthStageName;
  stageScale: number;
  sway: number;
  bob: number;
  primary: string;
  secondary: string;
  accent: string;
  leaves: LeafPalette;
  isMature: boolean;
  isDev: boolean;
  isYoung: boolean;
  isSprout: boolean;
  isPlanted: boolean;
  fertilizerKind?: 'speed' | 'yield';
  animNowMs: number;
  seedKey: number;
}

export const INK = THEME.ink.outline;

/**
 * Native world texel step: all terrain/blocks are 30x30 drawn onto 60x60 tiles (2px per texel).
 * Snapping every in-world crop stroke to TEX=2 keeps crops locked to the game's chunky pixel-art style.
 */
export const TEX = 2;

function snap(v: number): number {
  return Math.round(v / TEX) * TEX;
}

function snapSize(v: number, minTex = 1): number {
  return Math.max(minTex * TEX, Math.round(v / TEX) * TEX);
}

export function getLeafPalette(spec: CropSpec): LeafPalette {
  switch (spec.keyBase) {
    case 'turnip':
      return { dark: '#14532d', mid: '#16a34a', bright: '#4ade80', tip: '#dcfce7' };
    case 'chive':
      return { dark: '#14532d', mid: '#22c55e', bright: '#86efac', tip: '#dcfce7' };
    case 'pea_pod':
      return { dark: '#365314', mid: '#4d7c0f', bright: '#a3e635', tip: '#ecfccb' };
    case 'beet':
      return { dark: '#14532d', mid: '#15803d', bright: '#4ade80', tip: '#fb7185' };
    case 'spinach':
      return { dark: '#052e16', mid: '#15803d', bright: '#22c55e', tip: '#86efac' };
    case 'shallot':
      return { dark: '#0f766e', mid: '#14b8a6', bright: '#5eead4', tip: '#ccfbf1' };
    case 'green_bean':
      return { dark: '#14532d', mid: '#16a34a', bright: '#84cc16', tip: '#d9f99d' };
    case 'okra':
      return { dark: '#064e3b', mid: '#047857', bright: '#34d399', tip: '#a7f3d0' };
    case 'cayenne':
      return { dark: '#14532d', mid: '#15803d', bright: '#4ade80', tip: '#bef264' };
    case 'gold_spud':
      return { dark: '#1a2e05', mid: '#3f6212', bright: '#84cc16', tip: '#d9f99d' };
    case 'bok_choy':
      return { dark: '#064e3b', mid: '#059669', bright: '#34d399', tip: '#ecfdf5' };
    case 'broccoli':
      return { dark: '#0f4c5c', mid: '#0f766e', bright: '#2dd4bf', tip: '#99f6e4' };
    case 'cantaloupe':
      return { dark: '#1a2e05', mid: '#4d7c0f', bright: '#84cc16', tip: '#d9f99d' };
    case 'leek':
      return { dark: '#065f46', mid: '#10b981', bright: '#6ee7b7', tip: '#dcfce7' };
    case 'ginger':
      return { dark: '#1a2e05', mid: '#3f6212', bright: '#65a30d', tip: '#d9f99d' };
    case 'butternut':
      return { dark: '#14532d', mid: '#3f6212', bright: '#65a30d', tip: '#ecfccb' };
    case 'vanilla':
      return { dark: '#052e16', mid: '#15803d', bright: '#4ade80', tip: '#fef9c3' };
    case 'persimmon':
      return { dark: '#1a2e05', mid: '#3f6212', bright: '#65a30d', tip: '#fde68a' };
    case 'morel':
      return { dark: '#271204', mid: '#5c2d0e', bright: '#92400e', tip: '#fde68a' };
    case 'saffron':
      return { dark: '#115e59', mid: '#0d9488', bright: '#2dd4bf', tip: '#ccfbf1' };
    default:
      return { dark: '#14532d', mid: '#16a34a', bright: '#4ade80', tip: '#bbf7d0' };
  }
}

export function getRarityTrim(rarity: CropSpec['rarity']): { trim: string; trimHi: string; trimSh: string } {
  switch (rarity) {
    case 'uncommon':
      return { trim: '#10b981', trimHi: '#6ee7b7', trimSh: '#065f46' };
    case 'rare':
      return { trim: '#38bdf8', trimHi: '#bae6fd', trimSh: '#075985' };
    case 'epic':
      return { trim: '#a855f7', trimHi: '#e9d5ff', trimSh: '#581c87' };
    case 'legendary':
      return { trim: '#f59e0b', trimHi: '#fef08a', trimSh: '#92400e' };
    default:
      return { trim: '#84cc16', trimHi: '#d9f99d', trimSh: '#3f6212' };
  }
}

export function getSoilBedVariant(keyBase?: string): SoilBedVariant {
  switch (keyBase) {
    case 'turnip':
    case 'beet':
    case 'shallot':
    case 'gold_spud':
    case 'leek':
      return 'ridge';
    case 'pea_pod':
    case 'green_bean':
    case 'vanilla':
      return 'trellis';
    case 'cantaloupe':
    case 'butternut':
      return 'wide';
    case 'ginger':
      return 'mulch';
    case 'morel':
      return 'moss';
    case 'saffron':
      return 'sandy';
    default:
      return 'loam';
  }
}

// =====================================================================
// 30x30 ICON / SPRITE PIXEL PRIMITIVES (strictly fillRect-based)
// =====================================================================

export function px(ctx: CanvasRenderingContext2D, x: number, y: number, color: string): void {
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
): void {
  const x0 = Math.max(0, Math.round(x));
  const y0 = Math.max(0, Math.round(y));
  const x1 = Math.min(30, Math.round(x + w));
  const y1 = Math.min(30, Math.round(y + h));
  if (x1 <= x0 || y1 <= y0) return;
  ctx.fillStyle = color;
  ctx.fillRect(x0, y0, x1 - x0, y1 - y0);
}

export function bevel(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  base: string,
  hi: string,
  sh: string,
  out: string = INK
): void {
  rect(ctx, x, y, w, h, out);
  if (w <= 2 || h <= 2) {
    rect(ctx, x + 1, y + 1, Math.max(1, w - 2), Math.max(1, h - 2), base);
    return;
  }
  rect(ctx, x + 1, y + 1, w - 2, h - 2, base);
  rect(ctx, x + 1, y + 1, w - 2, 1, hi);
  rect(ctx, x + 1, y + 1, 1, h - 2, hi);
  rect(ctx, x + 1, y + h - 2, w - 2, 1, sh);
  rect(ctx, x + w - 2, y + 1, 1, h - 2, sh);
}

export function disc(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  r: number,
  base: string,
  hi: string,
  sh: string,
  out: string = INK,
  glint = true
): void {
  const rOut = r + 0.85;
  for (let y = Math.floor(cy - rOut - 1); y <= Math.ceil(cy + rOut + 1); y++) {
    for (let x = Math.floor(cx - rOut - 1); x <= Math.ceil(cx + rOut + 1); x++) {
      const dx = x - cx;
      const dy = y - cy;
      const d = Math.hypot(dx, dy);
      if (d <= rOut && d > r - 0.25) {
        px(ctx, x, y, out);
      } else if (d <= r - 0.25) {
        if (dx + dy < -r * 0.45) px(ctx, x, y, hi);
        else if (dx + dy > r * 0.52) px(ctx, x, y, sh);
        else px(ctx, x, y, base);
      }
    }
  }
  if (glint && r >= 2.2) {
    px(ctx, Math.round(cx - r * 0.36), Math.round(cy - r * 0.36), '#ffffff');
  }
}

export function oval(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  rx: number,
  ry: number,
  base: string,
  hi: string,
  sh: string,
  out: string = INK,
  glint = true
): void {
  for (let y = Math.floor(cy - ry - 1.5); y <= Math.ceil(cy + ry + 1.5); y++) {
    for (let x = Math.floor(cx - rx - 1.5); x <= Math.ceil(cx + rx + 1.5); x++) {
      const dx = (x - cx) / rx;
      const dy = (y - cy) / ry;
      const d = Math.hypot(dx, dy);
      if (d <= 1.24 && d > 0.94) {
        px(ctx, x, y, out);
      } else if (d <= 0.94) {
        if (dx + dy < -0.35) px(ctx, x, y, hi);
        else if (dx + dy > 0.42) px(ctx, x, y, sh);
        else px(ctx, x, y, base);
      }
    }
  }
  if (glint && rx >= 2.5 && ry >= 2.5) {
    px(ctx, Math.round(cx - rx * 0.35), Math.round(cy - ry * 0.35), '#ffffff');
  }
}

export function diamond(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  rx: number,
  ry: number,
  base: string,
  hi: string,
  sh: string,
  out: string = INK
): void {
  for (let y = Math.floor(cy - ry - 1); y <= Math.ceil(cy + ry + 1); y++) {
    for (let x = Math.floor(cx - rx - 1); x <= Math.ceil(cx + rx + 1); x++) {
      const dx = (x - cx) / rx;
      const dy = (y - cy) / ry;
      const m = Math.abs(dx) + Math.abs(dy);
      if (m <= 1.22 && m > 0.94) {
        px(ctx, x, y, out);
      } else if (m <= 0.94) {
        if (dx + dy < -0.25) px(ctx, x, y, hi);
        else if (dx + dy > 0.3) px(ctx, x, y, sh);
        else px(ctx, x, y, base);
      }
    }
  }
}

export function line30(
  ctx: CanvasRenderingContext2D,
  x0: number,
  y0: number,
  x1: number,
  y1: number,
  color: string,
  thickness = 1
): void {
  const steps = Math.max(1, Math.ceil(Math.hypot(x1 - x0, y1 - y0) * 2));
  for (let i = 0; i <= steps; i++) {
    const t = i / steps;
    const x = Math.round(x0 + (x1 - x0) * t);
    const y = Math.round(y0 + (y1 - y0) * t);
    if (thickness <= 1) px(ctx, x, y, color);
    else rect(ctx, x - Math.floor(thickness * 0.5), y - Math.floor(thickness * 0.5), thickness, thickness, color);
  }
}

export function capsule30(
  ctx: CanvasRenderingContext2D,
  x0: number,
  y0: number,
  x1: number,
  y1: number,
  r: number,
  base: string,
  hi: string,
  sh: string,
  out: string = INK
): void {
  const steps = Math.max(2, Math.ceil(Math.hypot(x1 - x0, y1 - y0) * 1.5));
  const coreR = Math.max(0.85, r);
  const outR = coreR + 0.72;
  for (let i = 0; i <= steps; i++) {
    const t = i / steps;
    const x = x0 + (x1 - x0) * t;
    const y = y0 + (y1 - y0) * t;
    for (let dy = -Math.ceil(outR); dy <= Math.ceil(outR); dy++) {
      for (let dx = -Math.ceil(outR); dx <= Math.ceil(outR); dx++) {
        if (Math.hypot(dx, dy) <= outR) {
          px(ctx, x + dx, y + dy, out);
        }
      }
    }
  }
  for (let i = 0; i <= steps; i++) {
    const t = i / steps;
    const x = x0 + (x1 - x0) * t;
    const y = y0 + (y1 - y0) * t;
    const shade = t > 0.72 ? sh : t < 0.25 ? hi : base;
    for (let dy = -Math.ceil(coreR); dy <= Math.ceil(coreR); dy++) {
      for (let dx = -Math.ceil(coreR); dx <= Math.ceil(coreR); dx++) {
        if (Math.hypot(dx, dy) <= coreR) {
          const c = dx + dy < -coreR * 0.3 ? hi : dx + dy > coreR * 0.48 ? sh : shade;
          px(ctx, x + dx, y + dy, c);
        }
      }
    }
  }
}

// =====================================================================
// CHUNKY 2.5D NATIVE 2PX-TEXEL WORLD ENGINE (matches 30x30 game blocks!)
// =====================================================================

export function wRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  color: string
): void {
  const rw = Math.round(w / TEX) * TEX;
  const rh = Math.round(h / TEX) * TEX;
  if (rw <= 0 || rh <= 0) return;
  ctx.fillStyle = color;
  ctx.fillRect(snap(x), snap(y), rw, rh);
}

export function wBox(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  base: string,
  hi: string,
  sh: string,
  out: string = INK
): void {
  const ix = snap(x);
  const iy = snap(y);
  const iw = snapSize(w, 1);
  const ih = snapSize(h, 1);
  ctx.fillStyle = out;
  ctx.fillRect(ix - TEX, iy - TEX, iw + TEX * 2, ih + TEX * 2);
  ctx.fillStyle = base;
  ctx.fillRect(ix, iy, iw, ih);
  if (iw >= TEX * 2 && ih >= TEX * 2) {
    ctx.fillStyle = hi;
    ctx.fillRect(ix, iy, iw - TEX, TEX);
    ctx.fillRect(ix, iy, TEX, ih - TEX);
    ctx.fillStyle = sh;
    ctx.fillRect(ix + TEX, iy + ih - TEX, iw - TEX, TEX);
    ctx.fillRect(ix + iw - TEX, iy + TEX, TEX, ih - TEX);
  }
}

export function wShadow(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  rx: number,
  ry: number,
  alpha = 0.34
): void {
  const irx = snapSize(rx, 1);
  const iry = snapSize(Math.min(ry, TEX * 1.5), 1);
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.fillStyle = '#090b10';
  ctx.fillRect(snap(cx - irx), snap(cy - iry * 0.5), irx * 2, iry);
  ctx.restore();
}

export function wDisc(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  r: number,
  base: string,
  hi: string,
  sh: string,
  _rim?: string,
  out: string = INK,
  glint = false
): void {
  wOval(ctx, cx, cy, r, r, base, hi, sh, undefined, out, glint);
}

/**
 * Chunky retro 2.5D pixel-art ellipsoid locked to the game's 2px texel grid (30x30 tile density).
 * Clean 3-tone shading (top-left lit, flat midtone, bottom-right shade) + crisp 1-texel outline.
 */
export function wOval(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  rx: number,
  ry: number,
  base: string,
  hi: string,
  sh: string,
  _rim?: string,
  out: string = INK,
  glint = false
): void {
  // Convert radii to integer texels on the 30x30 grid
  const tx = Math.max(1, Math.round(rx / TEX));
  const ty = Math.max(1, Math.round(ry / TEX));
  const icx = snap(cx);
  const icy = snap(cy);

  // Pass 1: crisp chunky 1-texel outline (rounded corners, no stray ears)
  ctx.fillStyle = out;
  for (let dy = -ty; dy <= ty; dy++) {
    const ny = dy / (ty + 0.55);
    const hw = Math.round((tx + 0.45) * Math.sqrt(Math.max(0, 1 - ny * ny)));
    if (hw >= 0) {
      const w = (hw * 2 + 1) * TEX;
      ctx.fillRect(icx - hw * TEX - TEX, icy + dy * TEX, w + TEX * 2, TEX);
    }
  }
  const topW = Math.max(1, tx * 2 - 1) * TEX;
  ctx.fillRect(icx - Math.floor(topW * 0.5), icy - (ty + 1) * TEX, topW, TEX);
  ctx.fillRect(icx - Math.floor(topW * 0.5), icy + (ty + 1) * TEX, topW, TEX);

  // Pass 2: clean 3-tone pixel shading (1 texel at a time on 2px grid)
  for (let dy = -ty; dy <= ty; dy++) {
    const ny = dy / (ty + 0.55);
    const hw = Math.round(tx * Math.sqrt(Math.max(0, 1 - ny * ny)));
    for (let dx = -hw; dx <= hw; dx++) {
      const lit = dx / Math.max(1, tx) + dy / Math.max(1, ty);
      let col = base;
      if (lit < -0.45) col = hi;
      else if (lit > 0.5) col = sh;
      ctx.fillStyle = col;
      ctx.fillRect(icx + dx * TEX, icy + dy * TEX, TEX, TEX);
    }
  }

  // Optional single crisp specular texel on larger ripe produce
  if (glint && tx >= 2 && ty >= 2) {
    ctx.fillStyle = '#fffbeb';
    ctx.fillRect(
      icx - Math.max(1, Math.floor(tx * 0.45)) * TEX,
      icy - Math.max(1, Math.floor(ty * 0.45)) * TEX,
      TEX,
      TEX
    );
  }
}

export function wLine(
  ctx: CanvasRenderingContext2D,
  x0: number,
  y0: number,
  x1: number,
  y1: number,
  color: string,
  thickness = TEX
): void {
  const sx0 = snap(x0);
  const sy0 = snap(y0);
  const sx1 = snap(x1);
  const sy1 = snap(y1);
  const steps = Math.max(1, Math.ceil(Math.hypot(sx1 - sx0, sy1 - sy0) / TEX));
  const tTex = snapSize(thickness, 1);
  ctx.fillStyle = color;
  for (let i = 0; i <= steps; i++) {
    const t = i / steps;
    const px0 = snap(sx0 + (sx1 - sx0) * t);
    const py0 = snap(sy0 + (sy1 - sy0) * t);
    ctx.fillRect(px0 - Math.floor(tTex * 0.5 / TEX) * TEX, py0 - Math.floor(tTex * 0.5 / TEX) * TEX, tTex, tTex);
  }
}

/**
 * Chunky 2px-texel stem/stalk with 1-texel outline and crisp lit/mid tone split.
 */
export function wStem(
  ctx: CanvasRenderingContext2D,
  x0: number,
  y0: number,
  x1: number,
  y1: number,
  wStart: number,
  wEnd: number,
  base: string,
  hi: string,
  sh: string,
  curveX = 0,
  curveY = 0,
  out: string = INK
): void {
  const mx = (x0 + x1) * 0.5 + curveX * 0.85;
  const my = (y0 + y1) * 0.5 + curveY * 0.85;
  const steps = Math.max(3, Math.ceil(Math.hypot(x1 - x0, y1 - y0) / (TEX * 0.9)));

  const pt = (t: number) => {
    const inv = 1 - t;
    return {
      x: snap(inv * inv * x0 + 2 * inv * t * mx + t * t * x1),
      y: snap(inv * inv * y0 + 2 * inv * t * my + t * t * y1),
      w: snapSize(wStart + (wEnd - wStart) * t, 1),
    };
  };

  // Pass 1: 1-texel ink outline
  ctx.fillStyle = out;
  for (let i = 0; i <= steps; i++) {
    const p = pt(i / steps);
    const hw = Math.floor(p.w * 0.5 / TEX) * TEX;
    ctx.fillRect(p.x - hw - TEX, p.y - hw - TEX, p.w + TEX * 2, p.w + TEX * 2);
  }
  // Pass 2: chunky base + lit left/top texel
  for (let i = 0; i <= steps; i++) {
    const p = pt(i / steps);
    const hw = Math.floor(p.w * 0.5 / TEX) * TEX;
    ctx.fillStyle = base;
    ctx.fillRect(p.x - hw, p.y - hw, p.w, p.w);
    if (p.w >= TEX * 2) {
      ctx.fillStyle = hi;
      ctx.fillRect(p.x - hw, p.y - hw, TEX, p.w);
      ctx.fillStyle = sh;
      ctx.fillRect(p.x - hw + p.w - TEX, p.y - hw, TEX, p.w);
    }
  }
}

/**
 * Chunky 2px-texel botanical leaf (clean silhouette, 3-tone shading, NO noisy 1px veins!).
 */
export function wLeaf(
  ctx: CanvasRenderingContext2D,
  x0: number,
  y0: number,
  x1: number,
  y1: number,
  maxWidth: number,
  base: string,
  hi: string,
  sh: string,
  _vein?: string,
  bend = 0,
  out: string = INK
): void {
  const dx = x1 - x0;
  const dy = y1 - y0;
  const len = Math.max(TEX, Math.hypot(dx, dy));
  const nx = -dy / len;
  const ny = dx / len;
  const steps = Math.max(3, Math.ceil(len / TEX));

  const sample = (t: number) => {
    const arch = Math.sin(t * Math.PI) * bend * 0.8;
    const widthCurve = Math.sin(Math.pow(t, 0.72) * Math.PI);
    return {
      cx: snap(x0 + dx * t + nx * arch),
      cy: snap(y0 + dy * t + ny * arch),
      w: snapSize(maxWidth * widthCurve, 1),
    };
  };

  // Pass 1: 1-texel outline
  ctx.fillStyle = out;
  for (let i = 0; i <= steps; i++) {
    const s = sample(i / steps);
    const hw = Math.floor(s.w * 0.5 / TEX) * TEX;
    ctx.fillRect(s.cx - hw - TEX, s.cy - hw - TEX, s.w + TEX * 2, s.w + TEX * 2);
  }
  // Pass 2: shaded body
  ctx.fillStyle = sh;
  for (let i = 0; i <= steps; i++) {
    const s = sample(i / steps);
    const hw = Math.floor(s.w * 0.5 / TEX) * TEX;
    ctx.fillRect(s.cx - hw, s.cy - hw, s.w, s.w);
  }
  // Pass 3: crisp sunlit midtone cap
  ctx.fillStyle = base;
  for (let i = 0; i < steps; i++) {
    const s = sample(i / steps);
    const hw = Math.floor(s.w * 0.5 / TEX) * TEX;
    const cw = Math.max(TEX, s.w - (s.w >= TEX * 3 ? TEX : 0));
    ctx.fillRect(s.cx - hw, s.cy - hw, cw, cw);
  }
  // Pass 4: clean 1-texel highlight strip on upper third
  ctx.fillStyle = hi;
  for (let i = 1; i < Math.max(2, Math.floor(steps * 0.65)); i++) {
    const s = sample(i / steps);
    const hw = Math.floor(s.w * 0.5 / TEX) * TEX;
    ctx.fillRect(s.cx - hw, s.cy - hw, TEX, TEX);
  }
}

/**
 * Chunky 2px-texel pod (pea pod, green bean, okra, cayenne, vanilla) with crisp silhouette & single highlight edge.
 */
export function wPod(
  ctx: CanvasRenderingContext2D,
  x0: number,
  y0: number,
  x1: number,
  y1: number,
  wStart: number,
  wMid: number,
  wEnd: number,
  base: string,
  hi: string,
  sh: string,
  curveX = 0,
  curveY = 0,
  _bumps = 0,
  out: string = INK
): void {
  const mx = (x0 + x1) * 0.5 + curveX * 0.85;
  const my = (y0 + y1) * 0.5 + curveY * 0.85;
  const steps = Math.max(3, Math.ceil(Math.hypot(x1 - x0, y1 - y0) / TEX));

  const sample = (t: number) => {
    const inv = 1 - t;
    const bw = t < 0.5 ? wStart + (wMid - wStart) * (t * 2) : wMid + (wEnd - wMid) * ((t - 0.5) * 2);
    return {
      x: snap(inv * inv * x0 + 2 * inv * t * mx + t * t * x1),
      y: snap(inv * inv * y0 + 2 * inv * t * my + t * t * y1),
      w: snapSize(bw, 1),
    };
  };

  ctx.fillStyle = out;
  for (let i = 0; i <= steps; i++) {
    const p = sample(i / steps);
    const hw = Math.floor(p.w * 0.5 / TEX) * TEX;
    ctx.fillRect(p.x - hw - TEX, p.y - hw - TEX, p.w + TEX * 2, p.w + TEX * 2);
  }
  ctx.fillStyle = sh;
  for (let i = 0; i <= steps; i++) {
    const p = sample(i / steps);
    const hw = Math.floor(p.w * 0.5 / TEX) * TEX;
    ctx.fillRect(p.x - hw, p.y - hw, p.w, p.w);
  }
  ctx.fillStyle = base;
  for (let i = 0; i <= steps; i++) {
    const p = sample(i / steps);
    const hw = Math.floor(p.w * 0.5 / TEX) * TEX;
    const cw = Math.max(TEX, p.w - (p.w >= TEX * 2 ? TEX : 0));
    ctx.fillRect(p.x - hw, p.y - hw, cw, cw);
  }
  // Crisp sunlit ridge texel
  ctx.fillStyle = hi;
  for (let i = 1; i < Math.max(2, Math.floor(steps * 0.55)); i++) {
    const p = sample(i / steps);
    const hw = Math.floor(p.w * 0.5 / TEX) * TEX;
    ctx.fillRect(p.x - hw, p.y - hw, TEX, TEX);
  }
}

export function wPetalBlossom(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  r: number,
  petalBase: string,
  _petalHi: string,
  centerCol: string,
  _petals = 4
): void {
  const icx = snap(cx);
  const icy = snap(cy);
  const off = r >= 4 ? TEX : TEX;
  // Crisp 4-petal cross pixel blossom matching retro 30x30 game art
  ctx.fillStyle = INK;
  ctx.fillRect(icx - off - TEX, icy - off, off * 2 + TEX * 3, TEX);
  ctx.fillRect(icx - off, icy - off - TEX, TEX * 3, off * 2 + TEX * 2);
  ctx.fillStyle = petalBase;
  ctx.fillRect(icx - off, icy, TEX, TEX);
  ctx.fillRect(icx + off, icy, TEX, TEX);
  ctx.fillRect(icx, icy - off, TEX, TEX);
  ctx.fillRect(icx, icy + off, TEX, TEX);
  ctx.fillStyle = centerCol;
  ctx.fillRect(icx, icy, TEX, TEX);
}

export function wStake(
  ctx: CanvasRenderingContext2D,
  cx: number,
  topY: number,
  bottomY: number,
  w: number,
  darkWood = '#4a2611',
  midWood = '#7c4420',
  hiWood = '#b06d3d'
): void {
  const iw = snapSize(w, 2);
  const ix = snap(cx - iw * 0.5);
  const iy = snap(topY);
  const ih = snapSize(bottomY - topY, 2);
  ctx.fillStyle = INK;
  ctx.fillRect(ix - TEX, iy - TEX, iw + TEX * 2, ih + TEX * 2);
  ctx.fillStyle = midWood;
  ctx.fillRect(ix, iy, iw, ih);
  ctx.fillStyle = hiWood;
  ctx.fillRect(ix, iy, TEX, ih);
  ctx.fillStyle = darkWood;
  ctx.fillRect(ix + iw - TEX, iy, TEX, ih);
}

export function wTrellisBar(
  ctx: CanvasRenderingContext2D,
  x0: number,
  x1: number,
  y: number,
  h: number
): void {
  const ix0 = snap(x0);
  const iw = snapSize(x1 - x0, 2);
  const iy = snap(y);
  const ih = snapSize(h, 1);
  ctx.fillStyle = INK;
  ctx.fillRect(ix0 - TEX, iy - TEX, iw + TEX * 2, ih + TEX * 2);
  ctx.fillStyle = '#7c4420';
  ctx.fillRect(ix0, iy, iw, ih);
  ctx.fillStyle = '#b06d3d';
  ctx.fillRect(ix0, iy, iw, TEX);
}

export function wTwine(ctx: CanvasRenderingContext2D, cx: number, cy: number, _size: number): void {
  const ix = snap(cx);
  const iy = snap(cy);
  ctx.fillStyle = '#d97706';
  ctx.fillRect(ix - TEX, iy, TEX * 2, TEX);
  ctx.fillStyle = '#fef3c7';
  ctx.fillRect(ix - TEX, iy, TEX, TEX);
}

export function wCrackLines(ctx: CanvasRenderingContext2D, cx: number, cy: number, span: number): void {
  const ix = snap(cx);
  const iy = snap(cy);
  const half = snapSize(span * 0.35, 2);
  ctx.fillStyle = '#241208';
  ctx.fillRect(ix - half, iy, TEX * 2, TEX);
  ctx.fillRect(ix + half - TEX * 2, iy, TEX * 2, TEX);
}

/**
 * Clean, chunky 2.5D soil bed locked to the exact 2px texel grid matching blockTextures30.ts.
 */
export function wSoilBed(d: CropDrawContext, variant: SoilBedVariant): void {
  const { ctx, moundX, moundY, moundW, moundH, stage, fertilizerKind } = d;
  const isWide = variant === 'wide';
  const bx = snap(isWide ? moundX - TEX : moundX);
  const bw = snapSize(isWide ? moundW + TEX * 2 : moundW, 12);
  const bh = snapSize(variant === 'ridge' ? moundH + TEX : moundH, 4);
  const by = snap(variant === 'ridge' ? moundY - TEX : moundY);

  let topCol = '#7a4b29';
  let topHi = '#9c663c';
  let faceCol = '#472814';
  let faceSh = '#2c170a';

  if (variant === 'mulch') {
    topCol = '#6f3b1e';
    topHi = '#a15a2a';
    faceCol = '#3f1e0e';
    faceSh = '#241007';
  } else if (variant === 'moss') {
    topCol = '#4a321d';
    topHi = '#65a30d';
    faceCol = '#2d1c0f';
    faceSh = '#1a0f08';
  } else if (variant === 'sandy') {
    topCol = '#9a6b3e';
    topHi = '#c2925d';
    faceCol = '#654020';
    faceSh = '#3f2612';
  } else if (variant === 'ridge') {
    topCol = '#6d4122';
    topHi = '#945f36';
    faceCol = '#422411';
    faceSh = '#281509';
  } else if (variant === 'trellis') {
    topCol = '#61381c';
    topHi = '#84502b';
    faceCol = '#3a2010';
    faceSh = '#221208';
  }

  const fertRim =
    fertilizerKind === 'speed' ? '#10b981' : fertilizerKind === 'yield' ? '#f59e0b' : undefined;

  // Crisp 1-texel rounded bed silhouette
  ctx.fillStyle = INK;
  ctx.fillRect(bx - TEX, by + TEX, bw + TEX * 2, bh - TEX);
  ctx.fillRect(bx + TEX, by - TEX, bw - TEX * 2, bh + TEX * 2);

  // Lower vertical 2.5D face
  const topDepth = snapSize(bh * 0.4, 2);
  ctx.fillStyle = faceSh;
  ctx.fillRect(bx, by + topDepth, bw, bh - topDepth);
  ctx.fillStyle = faceCol;
  ctx.fillRect(bx, by + topDepth, bw, Math.max(TEX, bh - topDepth - TEX));

  // Upper sunlit soil top plateau
  ctx.fillStyle = stage === 'planted' ? mixHex(topCol, topHi, 0.22) : topCol;
  ctx.fillRect(bx + TEX, by, bw - TEX * 2, topDepth);
  ctx.fillStyle = fertRim ?? topHi;
  ctx.fillRect(bx + TEX * 2, by, bw - TEX * 4, TEX);

  // Simple 1-texel variant cue matching blockTextures30 simplicity
  if (variant === 'ridge') {
    const hw = snapSize(bw * 0.65, 8);
    const hx = snap(bx + (bw - hw) * 0.5);
    ctx.fillStyle = INK;
    ctx.fillRect(hx - TEX, by - TEX * 2, hw + TEX * 2, TEX * 2);
    ctx.fillStyle = topCol;
    ctx.fillRect(hx, by - TEX, hw, TEX * 2);
    ctx.fillStyle = fertRim ?? topHi;
    ctx.fillRect(hx + TEX, by - TEX, hw - TEX * 2, TEX);
  } else if (variant === 'moss') {
    ctx.fillStyle = '#65a30d';
    ctx.fillRect(bx + TEX * 2, by, TEX * 4, TEX);
    ctx.fillRect(bx + bw - TEX * 6, by, TEX * 4, TEX);
  } else if (variant === 'trellis') {
    ctx.fillStyle = '#6b3a1b';
    ctx.fillRect(bx, by + bh - TEX * 2, bw, TEX);
  }

  // Two crisp clod texels (no noisy micro-speckling)
  ctx.fillStyle = faceSh;
  ctx.fillRect(bx + TEX * 4, by + bh - TEX * 2, TEX * 2, TEX);
  ctx.fillRect(bx + bw - TEX * 6, by + bh - TEX * 2, TEX * 2, TEX);

  // Fertilizer mineral glint texels
  if (fertilizerKind) {
    ctx.fillStyle = fertilizerKind === 'speed' ? '#6ee7b7' : '#fde047';
    ctx.fillRect(bx + TEX * 4, by, TEX, TEX);
    ctx.fillRect(bx + bw - TEX * 5, by, TEX, TEX);
  }
}

/**
 * Chunky 2px-texel Stage 1 seed/bulb/corm/tuber/spawn markers.
 */
export function wSeed(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  shape: SeedMarkerShape,
  base: string,
  hi: string,
  sh: string,
  _scale: number
): void {
  const icx = snap(cx);
  const icy = snap(cy);
  switch (shape) {
    case 'round':
    case 'pea':
      ctx.fillStyle = INK;
      ctx.fillRect(icx - TEX * 2, icy - TEX, TEX * 3, TEX * 3);
      ctx.fillStyle = shape === 'pea' ? '#a3e635' : base;
      ctx.fillRect(icx - TEX, icy, TEX * 2, TEX * 2);
      ctx.fillStyle = shape === 'pea' ? '#ecfccb' : hi;
      ctx.fillRect(icx - TEX, icy, TEX, TEX);
      break;
    case 'flat':
    case 'bean':
    case 'stone':
      ctx.fillStyle = INK;
      ctx.fillRect(icx - TEX * 2, icy - TEX, TEX * 4, TEX * 3);
      ctx.fillStyle = base;
      ctx.fillRect(icx - TEX, icy, TEX * 2, TEX);
      ctx.fillStyle = hi;
      ctx.fillRect(icx - TEX, icy, TEX, TEX);
      break;
    case 'clove':
    case 'corm':
      ctx.fillStyle = INK;
      ctx.fillRect(icx - TEX * 2, icy - TEX * 2, TEX * 4, TEX * 4);
      ctx.fillStyle = base;
      ctx.fillRect(icx - TEX, icy - TEX, TEX * 2, TEX * 2);
      ctx.fillStyle = hi;
      ctx.fillRect(icx - TEX, icy - TEX, TEX, TEX);
      ctx.fillStyle = shape === 'clove' ? '#84cc16' : '#fef3c7';
      ctx.fillRect(icx, icy - TEX * 2, TEX, TEX);
      break;
    case 'tuber':
      ctx.fillStyle = INK;
      ctx.fillRect(icx - TEX * 2, icy - TEX, TEX * 5, TEX * 3);
      ctx.fillStyle = base;
      ctx.fillRect(icx - TEX, icy, TEX * 3, TEX);
      ctx.fillStyle = hi;
      ctx.fillRect(icx - TEX, icy, TEX, TEX);
      ctx.fillStyle = '#a3e635';
      ctx.fillRect(icx + TEX, icy - TEX, TEX, TEX);
      break;
    case 'spores':
      ctx.fillStyle = '#f5f5f4';
      ctx.fillRect(icx - TEX * 2, icy, TEX, TEX);
      ctx.fillRect(icx, icy - TEX, TEX, TEX);
      ctx.fillRect(icx + TEX, icy, TEX, TEX);
      break;
    case 'cutting':
      wStem(ctx, icx, icy, icx, icy - TEX * 3, TEX, TEX, '#16a34a', '#4ade80', '#052e16');
      ctx.fillStyle = '#4ade80';
      ctx.fillRect(icx + TEX, icy - TEX * 2, TEX * 2, TEX);
      break;
    case 'fine':
    default:
      ctx.fillStyle = INK;
      ctx.fillRect(icx - TEX, icy - TEX, TEX * 3, TEX * 3);
      ctx.fillStyle = sh;
      ctx.fillRect(icx, icy, TEX, TEX);
      ctx.fillStyle = hi;
      ctx.fillRect(icx, icy - TEX, TEX, TEX);
      break;
  }
}

export function createCropDrawContext(
  ctx: CanvasRenderingContext2D,
  spec: CropSpec | undefined,
  sx: number,
  sy: number,
  stage: CropGrowthStageName,
  stageScale: number,
  sway: number,
  bob: number,
  animNowMs: number,
  seedKey: number,
  fertilizerKind?: 'speed' | 'yield'
): CropDrawContext {
  const scale = TILE_SIZE / 48;
  const primary = spec?.colorPrimary ?? '#22c55e';
  const secondary = spec?.colorSecondary ?? '#15803d';
  const accent = spec?.colorAccent ?? '#bbf7d0';
  const baseLeaves = spec
    ? getLeafPalette(spec)
    : { dark: '#14532d', mid: '#16a34a', bright: '#4ade80', tip: '#bbf7d0' };
  const leaves: LeafPalette = fertilizerKind
    ? {
        dark: baseLeaves.dark,
        mid: baseLeaves.mid,
        bright: mixHex(baseLeaves.bright, fertilizerKind === 'speed' ? '#6ee7b7' : '#fde047', 0.16),
        tip: mixHex(baseLeaves.tip, '#fef9c3', 0.18),
      }
    : baseLeaves;

  const moundW = snapSize(44 * scale, 16);
  const moundH = snapSize(10 * scale, 4);
  const moundX = snap(sx + (TILE_SIZE - moundW) / 2);
  const moundY = snap(sy + TILE_SIZE - moundH - TEX);
  const cx = snap(sx + TILE_SIZE * 0.5);

  return {
    ctx,
    spec,
    sx,
    sy,
    cx,
    moundX,
    moundY,
    moundW,
    moundH,
    scale,
    stage,
    stageScale,
    sway: snap(sway),
    bob: snap(bob),
    primary,
    secondary,
    accent,
    leaves,
    isMature: stage === 'mature',
    isDev: stage === 'developing',
    isYoung: stage === 'young',
    isSprout: stage === 'sprout',
    isPlanted: stage === 'planted',
    fertilizerKind,
    animNowMs,
    seedKey,
  };
}
