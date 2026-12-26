import type { WorldSceneryTheme } from '@data/items/ids.ts';
import {
  drawAuroraHorizonBackdrop,
  drawAutumnValleyBackdrop,
  drawFrozenExpanseBackdrop,
  drawNebulaDriftBackdrop,
  drawSolarFlareBackdrop,
  type SceneryBackdropHelpers,
} from '@client/rendering/sceneryThemeRenderers.ts';
import {
  drawCherryBlossomBackdrop,
  drawIndustrialSkylineBackdrop,
  drawRadiationZoneBackdrop,
  drawRedGiantDysonSphereBackdrop,
} from '@client/rendering/sceneryThemeRenderersPart2.ts';

/**
 * High-Bit Pixel-Art World Backdrop Engine (PX = 2 In-World / PX = 1 UI Preview)
 * ------------------------------------------------------------------------------
 * - 50% Higher Bit-Resolution Quality: Uses `PX = 2` (1 logical texel = 2×2 screen pixels,
 *   matching the exact 30×30 -> 60×60 pixel density of world tiles) and `PX = 1` in compact UI previews.
 * - Zero "Still Frame Cuts": Static sky & deep background layers are cached at high-bit pixel-art
 *   resolution, while all moving & parallax elements (pixel clouds, mountain/crystal/pagoda ridges,
 *   flaming meteors, floating runic obelisks, sky lanterns, sakura petals, cruising starcruisers)
 *   are pre-baked as crisp pixel-art sprites and translated at continuous 60 FPS screen coordinates.
 */

const BAYER_4X4: ReadonlyArray<ReadonlyArray<number>> = [
  [0, 8, 2, 10],
  [12, 4, 14, 6],
  [3, 11, 1, 9],
  [15, 7, 13, 5],
];

interface CachedPixelCanvas {
  key: string;
  pw: number;
  ph: number;
  canvas: HTMLCanvasElement;
}

const staticBackdropCache = new Map<string, CachedPixelCanvas>();
const spriteCache = new Map<string, HTMLCanvasElement>();

function createPixelCanvas(pw: number, ph: number): HTMLCanvasElement | null {
  if (typeof document === 'undefined') return null;
  const c = document.createElement('canvas');
  c.width = Math.max(1, Math.round(pw));
  c.height = Math.max(1, Math.round(ph));
  return c;
}

function getOrBuildStaticLayer(
  cacheSlot: string,
  stateKey: string,
  pw: number,
  ph: number,
  builder: (pCtx: CanvasRenderingContext2D, pw: number, ph: number) => void
): HTMLCanvasElement | null {
  const fullKey = `${cacheSlot}:${stateKey}:${pw}x${ph}`;
  const existing = staticBackdropCache.get(cacheSlot);
  if (existing && existing.key === fullKey && existing.pw === pw && existing.ph === ph) {
    return existing.canvas;
  }
  const canvas = existing?.canvas ?? createPixelCanvas(pw, ph);
  if (!canvas) return null;
  if (canvas.width !== pw || canvas.height !== ph) {
    canvas.width = Math.max(1, pw);
    canvas.height = Math.max(1, ph);
  }
  const pCtx = canvas.getContext('2d');
  if (!pCtx) return null;
  pCtx.imageSmoothingEnabled = false;
  pCtx.clearRect(0, 0, pw, ph);
  builder(pCtx, pw, ph);
  staticBackdropCache.set(cacheSlot, { key: fullKey, pw, ph, canvas });
  return canvas;
}

function getOrBuildPixelSprite(
  key: string,
  sw: number,
  sh: number,
  builder: (sCtx: CanvasRenderingContext2D, sw: number, sh: number) => void
): HTMLCanvasElement | null {
  const fullKey = `${key}:${sw}x${sh}`;
  const existing = spriteCache.get(fullKey);
  if (existing) return existing;
  const canvas = createPixelCanvas(sw, sh);
  if (!canvas) return null;
  const sCtx = canvas.getContext('2d');
  if (!sCtx) return null;
  sCtx.imageSmoothingEnabled = false;
  sCtx.clearRect(0, 0, sw, sh);
  builder(sCtx, sw, sh);
  spriteCache.set(fullKey, canvas);
  return canvas;
}

/**
 * Crisp Native-Grid Pixel Resolution Scale:
 * - Standard & HD viewports (< 1200 minDim): PX = 1 (clean 1px stepped pixel curves, zero 2x2 staircases)
 * - Ultra-high-DPI viewports (>= 1200 minDim): PX = 2 to keep offscreen backdrop caches compact
 * - Paired with `resolveArtScale` (2× on desktop viewports, 1× on compact previews) so silhouette proportions stay bold & cohesive.
 */
function resolveTexelScale(w: number, h: number, overridePx?: number): number {
  if (overridePx && overridePx >= 1) return Math.max(1, Math.round(overridePx > 2 ? 2 : overridePx));
  const minDim = Math.min(w, h);
  if (minDim >= 1200) return 2;
  return 1;
}

function resolveArtScale(w: number, h: number, px: number): number {
  const minDim = Math.min(w, h);
  return px === 1 && minDim > 180 ? 2 : 1;
}

function wrapModFloat(val: number, span: number): number {
  if (span <= 0) return 0;
  return ((val % span) + span) % span;
}

/**
 * Draws a cached pixel-art sprite onto the main screen canvas at smooth 60 FPS coordinates
 * while keeping nearest-neighbor crisp pixel edges.
 */
function drawSpriteSmooth(
  ctx: CanvasRenderingContext2D,
  sprite: HTMLCanvasElement | null,
  screenX: number,
  screenY: number,
  px: number
) {
  if (!sprite) return;
  ctx.drawImage(
    sprite,
    0,
    0,
    sprite.width,
    sprite.height,
    Math.round(screenX),
    Math.round(screenY),
    sprite.width * px,
    sprite.height * px
  );
}

/**
 * Horizontally tiles a cached pixel-art strip across the screen at a smooth 60 FPS parallax offset.
 */
function drawTiledStripSmooth(
  ctx: CanvasRenderingContext2D,
  strip: HTMLCanvasElement | null,
  scrollScreenX: number,
  screenY: number,
  viewportW: number,
  px: number
) {
  if (!strip) return;
  const tileScreenW = strip.width * px;
  const tileScreenH = strip.height * px;
  if (tileScreenW <= 0) return;
  const offset = wrapModFloat(scrollScreenX, tileScreenW);
  const startX = -offset;
  const iy = Math.round(screenY);
  for (let x = startX; x < viewportW; x += tileScreenW) {
    ctx.drawImage(strip, 0, 0, strip.width, strip.height, Math.round(x), iy, tileScreenW, tileScreenH);
  }
}

/**
 * Draws horizontal pixel-art sky bands with ordered 4×4 Bayer pixel dithering between adjacent stops.
 */
function drawDitheredSkyBands(
  pCtx: CanvasRenderingContext2D,
  pw: number,
  ph: number,
  palette: ReadonlyArray<string>,
  ditherRows = 14,
  maxY = ph
) {
  const bands = palette.length;
  if (bands === 0) return;
  const targetH = Math.min(ph, Math.max(1, Math.round(maxY)));
  const bandH = targetH / bands;

  for (let b = 0; b < bands; b++) {
    const y0 = Math.floor(b * bandH);
    const y1 = b === bands - 1 ? targetH : Math.floor((b + 1) * bandH);
    pCtx.fillStyle = palette[b];
    pCtx.fillRect(0, y0, pw, Math.max(1, y1 - y0));
  }

  for (let b = 0; b < bands - 1; b++) {
    const seamY = Math.floor((b + 1) * bandH);
    const halfDither = Math.max(3, Math.floor(ditherRows / 2));
    const nextColor = palette[b + 1];
    pCtx.fillStyle = nextColor;
    for (let dy = -halfDither; dy < halfDither; dy++) {
      const y = seamY + dy;
      if (y < 0 || y >= targetH) continue;
      const frac = (dy + halfDither + 0.5) / (halfDither * 2);
      const threshold = Math.floor(frac * 16);
      const bayerRow = BAYER_4X4[y & 3];
      for (let x = 0; x < pw; x++) {
        if (bayerRow[x & 3] < threshold) {
          pCtx.fillRect(x, y, 1, 1);
        }
      }
    }
  }
}

/**
 * Integer scanline-rasterized stepped pixel circle/disc with optional Bayer dithered rim.
 */
function drawPixelDisc(
  pCtx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  r: number,
  color: string,
  ditherEdge = false
) {
  const icx = Math.round(cx);
  const icy = Math.round(cy);
  const ir = Math.max(1, Math.round(r));
  pCtx.fillStyle = color;
  const r2 = ir * ir;
  const innerR = Math.max(0, ir - 2);
  const innerR2 = innerR * innerR;

  for (let dy = -ir; dy <= ir; dy++) {
    const y = icy + dy;
    const dy2 = dy * dy;
    if (dy2 > r2) continue;
    const maxDx = Math.floor(Math.sqrt(r2 - dy2));
    if (!ditherEdge) {
      pCtx.fillRect(icx - maxDx, y, maxDx * 2 + 1, 1);
    } else {
      const innerDx = dy2 <= innerR2 ? Math.floor(Math.sqrt(innerR2 - dy2)) : -1;
      if (innerDx >= 0) {
        pCtx.fillRect(icx - innerDx, y, innerDx * 2 + 1, 1);
      }
      for (let dx = -maxDx; dx <= maxDx; dx++) {
        if (Math.abs(dx) <= innerDx) continue;
        if (((icx + dx + y) & 1) === 0) {
          pCtx.fillRect(icx + dx, y, 1, 1);
        }
      }
    }
  }
}

/**
 * Stepped integer pixel ring or elliptical arc.
 */
function drawPixelRing(
  pCtx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  rx: number,
  ry: number,
  thickness: number,
  color: string,
  tiltRad = 0,
  startAngle = 0,
  endAngle = Math.PI * 2,
  dither = false
) {
  const icx = Math.round(cx);
  const icy = Math.round(cy);
  const cosT = Math.cos(tiltRad);
  const sinT = Math.sin(tiltRad);
  const maxR = Math.max(rx, ry) + thickness;
  const steps = Math.max(64, Math.ceil(maxR * 9));
  const halfThick = Math.max(0, Math.floor((thickness - 1) / 2));
  const brushSz = Math.max(1, Math.round(thickness));

  pCtx.fillStyle = color;
  let prevPx = -99999;
  let prevPy = -99999;

  for (let s = 0; s <= steps; s++) {
    const a = startAngle + ((endAngle - startAngle) * s) / steps;
    const lx = Math.cos(a) * rx;
    const ly = Math.sin(a) * ry;
    const px = Math.round(icx + lx * cosT - ly * sinT);
    const py = Math.round(icy + lx * sinT + ly * cosT);
    if (px === prevPx && py === prevPy) continue;
    prevPx = px;
    prevPy = py;
    if (dither && ((px + py) & 1) !== 0) continue;
    pCtx.fillRect(px - halfThick, py - halfThick, brushSz, brushSz);
  }
}

/**
 * Bresenham integer pixel line drawer.
 */
function drawPixelLine(
  pCtx: CanvasRenderingContext2D,
  x0: number,
  y0: number,
  x1: number,
  y1: number,
  color: string,
  thickness = 1,
  dither = false
) {
  let ix0 = Math.round(x0);
  let iy0 = Math.round(y0);
  const ix1 = Math.round(x1);
  const iy1 = Math.round(y1);
  const dx = Math.abs(ix1 - ix0);
  const sx = ix0 < ix1 ? 1 : -1;
  const dy = -Math.abs(iy1 - iy0);
  const sy = iy0 < iy1 ? 1 : -1;
  let err = dx + dy;
  const sz = Math.max(1, Math.round(thickness));
  const offset = Math.floor((sz - 1) / 2);

  pCtx.fillStyle = color;
  let guard = 0;
  while (guard++ < 2048) {
    if (!dither || ((ix0 + iy0) & 1) === 0) {
      pCtx.fillRect(ix0 - offset, iy0 - offset, sz, sz);
    }
    if (ix0 === ix1 && iy0 === iy1) break;
    const e2 = 2 * err;
    if (e2 >= dy) {
      err += dy;
      ix0 += sx;
    }
    if (e2 <= dx) {
      err += dx;
      iy0 += sy;
    }
  }
}

/**
 * High-detail organic faceted pixel mountain peak with stepped crag shoulders,
 * jagged ridge spine, checkerboard midtone crease blending, and contoured snow cap.
 */
function drawPixelMountainPeak(
  pCtx: CanvasRenderingContext2D,
  peakX: number,
  peakY: number,
  baseY: number,
  leftSpan: number,
  rightSpan: number,
  litColor: string,
  midColor: string,
  shadowColor: string,
  ridgeHighlightColor?: string,
  snowCapRows = 0,
  seed?: number
) {
  const pX = Math.round(peakX);
  const pY = Math.round(peakY);
  const bY = Math.round(baseY);
  const h = bY - pY;
  if (h <= 0) return;

  const isMacro = h >= 18;
  const s = seed ?? (pX * 0.17 + pY * 0.31);

  for (let row = 0; row < h; row++) {
    const y = pY + row;
    const frac = row / Math.max(1, h);
    const taper = isMacro ? Math.min(1, frac * 3.2) : 0;
    const leftCrag = isMacro
      ? (Math.sin(frac * 8.4 + s) * 2.6 + Math.cos(frac * 19.2 + s * 1.4) * 1.2) * taper
      : 0;
    const rightCrag = isMacro
      ? (Math.sin(frac * 7.8 + s * 2.1 + 1.3) * 2.6 + Math.sin(frac * 17.5 + s) * 1.2) * taper
      : 0;

    const xLeft = pX - Math.max(0, Math.round(frac * leftSpan + leftCrag));
    const xRight = pX + Math.max(0, Math.round(frac * rightSpan + rightCrag));
    const ridgeOffset = isMacro
      ? Math.round((Math.sin(frac * 6.5 + s * 0.8) * 3.2 + Math.cos(frac * 14.3 + s) * 1.4) * Math.min(1, frac * 2.4))
      : Math.round(Math.sin(row * 0.25) * 1.5);
    const ridgeX = Math.max(xLeft, Math.min(xRight, pX + ridgeOffset));

    // Irregular jagged snowline when snowCapRows > 0
    const localSnowCut =
      snowCapRows > 0
        ? snowCapRows + (isMacro ? Math.round(Math.sin(frac * 18 + s) * Math.max(2, snowCapRows * 0.18)) : 0)
        : 0;

    if (row < localSnowCut) {
      const snowLeftW = Math.max(1, ridgeX - xLeft + 1);
      pCtx.fillStyle = ridgeHighlightColor ?? '#f8fafc';
      pCtx.fillRect(xLeft, y, snowLeftW, 1);
      // Shadow-side cool snow tongue near spine
      const shadowSnowW = Math.max(0, Math.round((xRight - ridgeX) * 0.28));
      pCtx.fillStyle = litColor;
      pCtx.fillRect(ridgeX + 1, y, Math.max(0, xRight - ridgeX), 1);
      if (shadowSnowW > 0 && row < snowCapRows * 0.72) {
        pCtx.fillStyle = midColor;
        pCtx.fillRect(ridgeX + 1, y, shadowSnowW, 1);
      }
    } else {
      const leftW = Math.max(1, ridgeX - xLeft + 1);
      pCtx.fillStyle = litColor;
      pCtx.fillRect(xLeft, y, leftW, 1);

      // Midtone transition band near central spine with crisp 1px dither edge
      const midW = Math.max(1, Math.floor(leftW * 0.36));
      pCtx.fillStyle = midColor;
      pCtx.fillRect(ridgeX - midW + 1, y, midW, 1);
      if (isMacro && midW > 3) {
        pCtx.fillStyle = midColor;
        const ditherX = ridgeX - midW;
        if (((ditherX + y) & 1) === 0) pCtx.fillRect(ditherX, y, 1, 1);
        if (((ditherX - 1 + y) & 3) === 0) pCtx.fillRect(ditherX - 1, y, 1, 1);
      }

      // Shadowed eastern slope with subtle midtone crevice highlight on steep flanks
      const rightW = Math.max(0, xRight - ridgeX);
      pCtx.fillStyle = shadowColor;
      pCtx.fillRect(ridgeX + 1, y, rightW, 1);
      if (isMacro && rightW > 8 && ((row + Math.round(s * 5)) % 9) < 3) {
        pCtx.fillStyle = midColor;
        pCtx.fillRect(ridgeX + Math.floor(rightW * 0.45), y, Math.max(2, Math.floor(rightW * 0.16)), 1);
      }

      if (ridgeHighlightColor) {
        pCtx.fillStyle = ridgeHighlightColor;
        pCtx.fillRect(xLeft, y, 1, 1);
        if (row < h * 0.72) {
          pCtx.fillRect(ridgeX, y, 1, 1);
        }
      }
    }
  }
}

/**
 * Draws a clean 3-tier Bayer-dithered atmospheric horizon mist band for depth separation.
 */
function drawHorizonMistBand(
  pCtx: CanvasRenderingContext2D,
  sw: number,
  topY: number,
  height: number,
  color: string
) {
  const iy0 = Math.round(topY);
  const ih = Math.max(3, Math.round(height));
  pCtx.fillStyle = color;
  for (let dy = 0; dy < ih; dy++) {
    const y = iy0 + dy;
    const progress = dy / Math.max(1, ih - 1);
    const threshold = Math.round((1 - Math.abs(progress - 0.5) * 1.4) * 11);
    if (threshold <= 0) continue;
    const row = BAYER_4X4[y & 3];
    for (let x = 0; x < sw; x++) {
      if (row[x & 3] < threshold) {
        pCtx.fillRect(x, y, 1, 1);
      }
    }
  }
}

/**
 * Draws a varied pixel-art conifer/pine treeline silhouette strip along a ridge/valley base.
 */
function drawConiferTreelineStrip(
  sCtx: CanvasRenderingContext2D,
  sw: number,
  baseY: number,
  treeHeight: number,
  darkCol: string,
  midCol: string,
  litCol: string,
  seed = 0
) {
  const step = Math.max(4, Math.round(treeHeight * 0.42));
  for (let x = 2; x < sw - 2; x += step) {
    const hash = Math.abs(Math.sin(x * 0.37 + seed * 1.9));
    const h = Math.max(6, Math.round(treeHeight * (0.58 + hash * 0.56)));
    const halfW = Math.max(2, Math.round(h * 0.42));
    const cx = x + Math.round((hash - 0.5) * 2);
    for (let row = 0; row < h; row++) {
      const tierFrac = (row % Math.max(3, Math.round(h * 0.3))) / Math.max(3, Math.round(h * 0.3));
      const overallFrac = row / h;
      const wRow = Math.max(1, Math.round(halfW * (0.35 * overallFrac + 0.65 * Math.min(1, overallFrac * 0.62 + tierFrac * 0.48))));
      const ry = baseY - h + row;
      // Only kiss the upper 45% left-edge needles with litCol so the treeline reads as deep forest
      const leftW = Math.max(1, wRow);
      sCtx.fillStyle = overallFrac < 0.48 ? litCol : midCol;
      sCtx.fillRect(cx - leftW, ry, Math.max(1, Math.ceil(leftW * 0.35)), 1);
      sCtx.fillStyle = midCol;
      sCtx.fillRect(cx - leftW + Math.ceil(leftW * 0.35), ry, Math.max(1, Math.floor(leftW * 0.65)), 1);
      sCtx.fillStyle = darkCol;
      sCtx.fillRect(cx, ry, Math.max(1, wRow), 1);
    }
  }
}

/**
 * Builds a sculpted, flat-bottomed 4-shade pixel-art cumulus cloud sprite for smooth 60 FPS drifting.
 */
function getPixelCloudSprite(
  variant: number,
  topCol: string,
  upperCol: string,
  midCol: string,
  shadowCol: string,
  scale = 1
): HTMLCanvasElement | null {
  const s = Math.max(1, Math.round(scale));
  const baseW = 62 + (variant % 3) * 14;
  const baseH = 19 + (variant % 2) * 3;
  const sw = baseW * s;
  const sh = baseH * s;
  return getOrBuildPixelSprite(
    `cloud_v4_${variant}_${topCol}_${midCol}_${shadowCol}_s${s}`,
    sw,
    sh,
    (sCtx, w, h) => {
      const flatY = h - 3 * s;
      const lobes =
        variant % 3 === 0
          ? [
              { x: 0.16, y: 0.76, r: 0.22 },
              { x: 0.32, y: 0.56, r: 0.32 },
              { x: 0.52, y: 0.44, r: 0.39 },
              { x: 0.72, y: 0.58, r: 0.30 },
              { x: 0.85, y: 0.76, r: 0.20 },
            ]
          : variant % 3 === 1
            ? [
                { x: 0.14, y: 0.74, r: 0.21 },
                { x: 0.30, y: 0.58, r: 0.29 },
                { x: 0.48, y: 0.42, r: 0.40 },
                { x: 0.68, y: 0.52, r: 0.32 },
                { x: 0.84, y: 0.74, r: 0.21 },
              ]
            : [
                { x: 0.16, y: 0.72, r: 0.23 },
                { x: 0.36, y: 0.48, r: 0.36 },
                { x: 0.58, y: 0.54, r: 0.32 },
                { x: 0.76, y: 0.66, r: 0.24 },
                { x: 0.88, y: 0.78, r: 0.17 },
              ];

      // 1. Midtone cumulus silhouette base (no dark under-ring halos)
      for (const l of lobes) {
        drawPixelDisc(sCtx, w * l.x, h * l.y + s, Math.max(2, Math.round(h * l.r)), midCol);
      }
      // 2. Soft sunlit upper body domes
      for (const l of lobes) {
        drawPixelDisc(
          sCtx,
          w * l.x - s * 0.5,
          h * l.y - s * 0.5,
          Math.max(2, Math.round(h * l.r * 0.84)),
          upperCol
        );
      }
      // 3. Bright top specular crests on primary cumulus crowns
      for (let i = 1; i < lobes.length - 1; i++) {
        const l = lobes[i];
        drawPixelDisc(
          sCtx,
          w * l.x - s,
          h * l.y - s * 1.6,
          Math.max(1, Math.round(h * l.r * 0.54)),
          topCol
        );
      }
      // 4. Flat cumulus underside shelf with clean horizontal shadow & wispy tails
      sCtx.clearRect(0, flatY, w, h - flatY);
      sCtx.fillStyle = midCol;
      sCtx.fillRect(Math.round(w * 0.08), flatY - s * 2, Math.round(w * 0.84), s * 2);
      sCtx.fillStyle = shadowCol;
      sCtx.fillRect(Math.round(w * 0.14), flatY - s, Math.round(w * 0.72), s);
      // Tapered wispy side tails
      sCtx.fillStyle = upperCol;
      sCtx.fillRect(Math.round(w * 0.03), flatY - s * 2, Math.round(w * 0.09), s);
      sCtx.fillRect(Math.round(w * 0.88), flatY - s * 2, Math.round(w * 0.09), s);
    }
  );
}

// ============================================================================
// TITLE SCREEN & NEXUS BACKDROPS (HIGH-BIT PIXEL ART + SMOOTH 60 FPS MOTION)
// ============================================================================

export function drawTitleStarryNightBackdrop(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  nowMs: number
) {
  const px = resolveTexelScale(w, h);
  const s = resolveArtScale(w, h, px);
  const pw = Math.max(60, Math.ceil(w / px));
  const ph = Math.max(36, Math.ceil(h / px));
  const t = nowMs * 0.001;

  ctx.save();
  ctx.imageSmoothingEnabled = false;

  const staticLayer = getOrBuildStaticLayer('title_starry_hi', 'v5', pw, ph, (sCtx, sw, sh) => {
    drawDitheredSkyBands(
      sCtx,
      sw,
      sh,
      ['#020410', '#04081a', '#070e29', '#0b163b', '#101f4d', '#15285c', '#101d42', '#070d21'],
      14
    );

    // Subtle diagonal Milky Way cosmic dust corridor
    for (let k = 0; k < 14; k++) {
      const mx = sw * (0.08 + k * 0.065);
      const my = sh * (0.62 - k * 0.036);
      drawPixelDisc(sCtx, mx, my, Math.max(6, Math.round(sh * (0.11 + (k % 3) * 0.03))), '#132458', true);
    }
    drawPixelDisc(sCtx, sw * 0.24, sh * 0.28, Math.round(sw * 0.13), '#172d6e', true);
    drawPixelDisc(sCtx, sw * 0.68, sh * 0.24, Math.round(sw * 0.15), '#251e6b', true);

    // Crisp banded ringed exoplanet + tiny crescent moonlet
    const plX = Math.round(sw * 0.79);
    const plY = Math.round(sh * 0.24);
    const plR = Math.max(12, Math.round(Math.min(sw, sh) * 0.092));
    drawPixelRing(sCtx, plX, plY, plR * 2.05, plR * 0.48, Math.max(2, s + 1), '#3730a3', -0.28, Math.PI, Math.PI * 2, true);
    drawPixelRing(sCtx, plX, plY, plR * 1.72, plR * 0.39, s, '#6366f1', -0.28, Math.PI, Math.PI * 2);

    const bands = ['#172554', '#1e3a8a', '#2563eb', '#3b82f6', '#2563eb', '#1e40af', '#0f172a'];
    const r2 = plR * plR;
    for (let dy = -plR; dy <= plR; dy++) {
      const maxDx = Math.floor(Math.sqrt(r2 - dy * dy));
      const bIdx = Math.min(bands.length - 1, Math.floor(((dy + plR) / (plR * 2)) * bands.length));
      sCtx.fillStyle = bands[bIdx];
      sCtx.fillRect(plX - maxDx, plY + dy, maxDx * 2 + 1, 1);
      const litW = Math.max(1, Math.floor(maxDx * 0.55));
      if (dy < 0) {
        sCtx.fillStyle = '#38bdf8';
        sCtx.fillRect(plX - maxDx, plY + dy, Math.max(1, Math.floor(litW * 0.5)), 1);
      }
      const shadowW = Math.max(1, Math.floor(maxDx * 0.42));
      sCtx.fillStyle = '#090d24';
      sCtx.fillRect(plX + maxDx - shadowW + 1, plY + dy, shadowW, 1);
    }
    drawPixelRing(sCtx, plX, plY, plR * 2.05, plR * 0.48, Math.max(2, s + 1), '#38bdf8', -0.28, 0, Math.PI, true);
    drawPixelRing(sCtx, plX, plY, plR * 1.72, plR * 0.39, s, '#a5f3fc', -0.28, 0, Math.PI);

    // Tiny orbital moonlet
    const mR = Math.max(3, Math.round(plR * 0.22));
    drawPixelDisc(sCtx, plX - Math.round(plR * 1.75), plY + Math.round(plR * 0.65), mR, '#94a3b8');
    drawPixelDisc(sCtx, plX - Math.round(plR * 1.75) - 1, plY + Math.round(plR * 0.65) - 1, Math.max(1, mR - 1), '#e2e8f0');
  });

  if (staticLayer) {
    ctx.drawImage(staticLayer, 0, 0, pw, ph, 0, 0, w, h);
  }

  // Smooth twinkling pixel starfield
  const starSize = px * s;
  for (let i = 0; i < 110; i++) {
    const sx = Math.round(((((i * 197 + 53) % 997) / 997) * w - t * (4 + (i % 3) * 4) + w * 10) % w);
    const sy = Math.round((((i * 313 + 97) % 991) / 991) * (h * 0.82));
    const pulse = 0.5 + 0.5 * Math.sin(t * (1.8 + (i % 4) * 0.4) + i * 1.3);
    if (pulse < 0.22) continue;
    ctx.fillStyle =
      i % 7 === 0 ? '#7dd3fc' : i % 11 === 0 ? '#d8b4fe' : i % 13 === 0 ? '#fef08a' : '#f1f5f9';
    ctx.fillRect(sx, sy, i % 3 === 0 ? starSize : px, i % 3 === 0 ? starSize : px);
    if (i % 14 === 0 && pulse > 0.75) {
      ctx.fillRect(sx - starSize, sy, starSize * 3, px);
      ctx.fillRect(sx, sy - starSize, px, starSize * 3);
    }
  }

  // Detailed floating pixel sky-islands with rocky undersides, crystal monolith & foliage
  const islandSprite = getOrBuildPixelSprite(`title_sky_island_v5_s${s}`, 48 * s, 34 * s, (sCtx, sw) => {
    const cy = 16 * s;
    // Tapered faceted rock keel
    sCtx.fillStyle = '#0a122e';
    sCtx.fillRect(4 * s, cy, sw - 8 * s, 4 * s);
    sCtx.fillRect(8 * s, cy + 4 * s, sw - 16 * s, 4 * s);
    sCtx.fillRect(14 * s, cy + 8 * s, sw - 28 * s, 4 * s);
    sCtx.fillRect(19 * s, cy + 12 * s, sw - 38 * s, 3 * s);
    // Lit stone terrace top & left rock face
    sCtx.fillStyle = '#1e293b';
    sCtx.fillRect(4 * s, cy, 10 * s, 4 * s);
    sCtx.fillStyle = '#38bdf8';
    sCtx.fillRect(5 * s, cy, sw - 10 * s, s);
    sCtx.fillStyle = '#22c55e';
    sCtx.fillRect(7 * s, cy - s, 10 * s, s);
    sCtx.fillRect(29 * s, cy - s, 11 * s, s);
    // Central crystal shrine tower
    sCtx.fillStyle = '#070e24';
    sCtx.fillRect(19 * s, 4 * s, 10 * s, 12 * s);
    sCtx.fillStyle = '#1e293b';
    sCtx.fillRect(19 * s, 4 * s, 3 * s, 12 * s);
    sCtx.fillRect(22 * s, 1 * s, 4 * s, 3 * s);
    sCtx.fillStyle = '#67e8f9';
    sCtx.fillRect(23 * s, 0, 2 * s, 2 * s);
    sCtx.fillStyle = '#c084fc';
    sCtx.fillRect(21 * s, 7 * s, 2 * s, 3 * s);
    sCtx.fillRect(25 * s, 10 * s, 2 * s, 3 * s);
    // Hanging vines
    sCtx.fillStyle = '#0ea5e9';
    sCtx.fillRect(9 * s, cy + 4 * s, s, 5 * s);
    sCtx.fillRect(36 * s, cy + 4 * s, s, 4 * s);
  });

  const span = w + 180;
  for (let i = 0; i < 6; i++) {
    const ix = wrapModFloat(i * (span / 6) - t * 14, span) - 90;
    const iy = h * 0.72 + (i % 2 === 0 ? -14 : 6) + Math.sin(t * 1.1 + i) * 5;
    drawSpriteSmooth(ctx, islandSprite, ix, iy, px);
  }

  ctx.restore();
}

export function drawNexusHyperspaceBackdrop(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  nowMs: number
) {
  const px = resolveTexelScale(w, h);
  const s = resolveArtScale(w, h, px);
  const pw = Math.max(60, Math.ceil(w / px));
  const ph = Math.max(36, Math.ceil(h / px));
  const timeSec = nowMs * 0.001;

  ctx.save();
  ctx.imageSmoothingEnabled = false;

  const staticLayer = getOrBuildStaticLayer('nexus_hyperspace_hi', 'v5', pw, ph, (sCtx, sw, sh) => {
    drawDitheredSkyBands(
      sCtx,
      sw,
      sh,
      ['#04010d', '#080319', '#0f0628', '#170a3b', '#1f0e4f', '#150833', '#090318'],
      14
    );
    const vpX = Math.round(sw * 0.5);
    const vpY = Math.round(sh * 0.42);
    const rBase = Math.round(Math.min(sw, sh) * 0.36);
    drawPixelDisc(sCtx, vpX, vpY, rBase, '#260d4f', true);
    drawPixelDisc(sCtx, vpX, vpY, Math.round(rBase * 0.65), '#3e1273', true);
    drawPixelDisc(sCtx, vpX, vpY, Math.round(rBase * 0.34), '#581c87', true);
    drawPixelRing(sCtx, vpX, vpY, rBase * 0.44, rBase * 0.44, s, '#7e22ce', 0, 0, Math.PI * 2, true);
  });

  if (staticLayer) {
    ctx.drawImage(staticLayer, 0, 0, pw, ph, 0, 0, w, h);
  }

  const vpX = w * 0.5 + Math.sin(nowMs * 0.00025) * 10;
  const vpY = h * 0.42 + Math.cos(nowMs * 0.0002) * 7;
  const minDim = Math.min(w, h);
  const maxSpan = Math.hypot(w, h) * 0.65;
  const baseProj = minDim * 0.085;

  // Tapered crisp hyperspace streaks + core portal shimmer
  for (let i = 0; i < 86; i++) {
    const angle = i * 2.399963229728653;
    const speed = 0.22 + (i % 7) * 0.032;
    const phase = (timeSec * speed + i * 0.61803398875) % 1;
    const zHead = 1.0 - phase * 0.94;
    const zTail = Math.min(1.05, zHead + 0.06 + phase * 0.14);
    const rHead = baseProj / zHead;
    const rTail = baseProj / zTail;
    if (rTail > maxSpan || rHead < minDim * 0.08) continue;

    const cosA = Math.cos(angle);
    const sinA = Math.sin(angle);
    const steps = Math.max(4, Math.min(18, Math.ceil((rHead - rTail) / (px * 1.5))));
    const mod = i % 10;
    const col =
      mod < 5
        ? phase > 0.6
          ? '#7dd3fc'
          : '#0284c7'
        : mod < 9
          ? phase > 0.6
            ? '#f0abfc'
            : '#a21caf'
          : '#ffffff';
    ctx.fillStyle = col;
    for (let st = 0; st <= steps; st++) {
      const r = rTail + ((rHead - rTail) * st) / steps;
      const sx = Math.round((vpX + cosA * r) / px) * px;
      const sy = Math.round((vpY + sinA * r) / px) * px;
      const thick = st > steps * 0.72 ? px * s : px;
      ctx.fillRect(sx, sy, thick, thick);
    }
  }

  ctx.restore();
}

// ============================================================================
// SCENERY 1: BASELINE BIOME PIXEL BACKDROPS (HIGH-BIT PX=2 + SMOOTH PARALLAX)
// ============================================================================

export function drawBaselineBiomeBackdrop(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  nowMs: number,
  family = 'temperate',
  worldKind = 'standard',
  camX = 0,
  camY = 0,
  overridePx?: number
) {
  const px = resolveTexelScale(w, h, overridePx);
  const s = resolveArtScale(w, h, px);
  const pw = Math.max(60, Math.ceil(w / px));
  const ph = Math.max(36, Math.ceil(h / px));
  const t = nowMs * 0.001;

  ctx.save();
  ctx.imageSmoothingEnabled = false;

  const parFarScreenX = camX * 0.04;
  const parMidScreenX = camX * 0.09;
  const parScreenY = Math.max(-28, Math.min(28, camY * 0.045));

  if (worldKind === 'mine_shaft' || family === 'cave_blast') {
    const staticLayer = getOrBuildStaticLayer('baseline_cave_hi', 'v5', pw, ph, (sCtx, sw, sh) => {
      drawDitheredSkyBands(
        sCtx,
        sw,
        sh,
        ['#05070e', '#090d1a', '#0d1324', '#121a30', '#17213b', '#1c1830', '#110f20'],
        14
      );
      drawPixelDisc(sCtx, sw * 0.3, sh * 0.48, Math.round(sh * 0.24), '#162844', true);
      drawPixelDisc(sCtx, sw * 0.72, sh * 0.56, Math.round(sh * 0.22), '#1a2040', true);
    });
    if (staticLayer) ctx.drawImage(staticLayer, 0, 0, pw, ph, 0, 0, w, h);

    // Far shadowy rock stalagmite/cavern ridge
    const farCaveH = Math.max(24, Math.round(ph * 0.55));
    const farCaveStrip = getOrBuildPixelSprite(`cave_far_rock_v5_s${s}`, 240 * s, farCaveH, (sCtx, sw, sh) => {
      drawPixelMountainPeak(sCtx, sw * 0.22, sh * 0.18, sh, sw * 0.24, sw * 0.26, '#141c30', '#0e1424', '#080b16', '#334155', 0, 1);
      drawPixelMountainPeak(sCtx, sw * 0.62, sh * 0.1, sh, sw * 0.28, sw * 0.26, '#162036', '#0f1628', '#090c18', '#475569', 0, 2);
      drawPixelMountainPeak(sCtx, sw * 0.92, sh * 0.22, sh, sw * 0.2, sw * 0.2, '#141c30', '#0e1424', '#080b16', '#334155', 0, 3);
    });
    drawTiledStripSmooth(ctx, farCaveStrip, parFarScreenX * 0.7, h - farCaveH * px - parScreenY * 0.4, w, px);

    // Beveled mine-shaft stone & timber pillars with miner lanterns + crystal veins
    const caveStrip = getOrBuildPixelSprite(`cave_pillars_strip_v5_s${s}`, 200 * s, ph, (sCtx, sw, sh) => {
      const positions = [20 * s, 86 * s, 150 * s];
      for (let i = 0; i < positions.length; i++) {
        const x0 = positions[i];
        const colW = (18 + (i % 2) * 4) * s;
        // Rock pillar body with chiseled bevel
        sCtx.fillStyle = '#0c1222';
        sCtx.fillRect(x0, 0, colW, sh);
        sCtx.fillStyle = '#182238';
        sCtx.fillRect(x0 + s, 0, Math.max(2, Math.round(colW * 0.35)), sh);
        sCtx.fillStyle = '#334155';
        sCtx.fillRect(x0, 0, s, sh);
        // Horizontal mine timber cross-brace
        const braceY = Math.round(sh * (0.28 + i * 0.14));
        sCtx.fillStyle = '#451a03';
        sCtx.fillRect(x0 - 2 * s, braceY, colW + 4 * s, 4 * s);
        sCtx.fillStyle = '#78350f';
        sCtx.fillRect(x0 - 2 * s, braceY, colW + 4 * s, s);
        // Warm hanging miner lantern
        const lx = x0 + Math.round(colW * 0.5);
        sCtx.fillStyle = '#fbbf24';
        sCtx.fillRect(lx - s, braceY + 5 * s, 2 * s, 3 * s);
        sCtx.fillStyle = '#fffbeb';
        sCtx.fillRect(lx, braceY + 6 * s, s, s);
        // Glowing cyan ore/crystal vein embedded in rock pillar
        const cy = Math.round(sh * (0.52 + (i % 2) * 0.18));
        sCtx.fillStyle = '#0891b2';
        sCtx.fillRect(x0 + 4 * s, cy, 4 * s, 10 * s);
        sCtx.fillRect(x0 + 7 * s, cy + 3 * s, 3 * s, 6 * s);
        sCtx.fillStyle = '#67e8f9';
        sCtx.fillRect(x0 + 5 * s, cy + s, 2 * s, 7 * s);
      }
    });
    drawTiledStripSmooth(ctx, caveStrip, parMidScreenX * 0.75, 0, w, px);

    // Subtle floating cavern dust spores
    for (let sp = 0; sp < 14; sp++) {
      const fx = wrapModFloat((((sp * 179 + 31) % 997) / 997) * w + Math.sin(t * 0.9 + sp) * 14 - parMidScreenX * 0.5, w);
      const fy = wrapModFloat((((sp * 241 + 19) % 991) / 991) * h - t * (5 + (sp % 3) * 2), h);
      ctx.fillStyle = sp % 2 === 0 ? '#67e8f9' : '#fcd34d';
      ctx.fillRect(Math.round(fx), Math.round(fy), px * s, px * s);
    }

    ctx.restore();
    return;
  }

  if (family === 'arctic_tundra') {
    const staticLayer = getOrBuildStaticLayer('baseline_arctic_hi', 'v5', pw, ph, (sCtx, sw, sh) => {
      drawDitheredSkyBands(
        sCtx,
        sw,
        sh,
        ['#06101f', '#0a1c33', '#112c4d', '#1b4169', '#295b85', '#4079a3', '#609cc2', '#89c4e3'],
        14
      );
      // Faint polar horizon glow & crisp pale sun disc
      const sunX = Math.round(sw * 0.75);
      const sunY = Math.round(sh * 0.24);
      const sunR = Math.max(8, Math.round(Math.min(sw, sh) * 0.068));
      drawPixelDisc(sCtx, sunX, sunY, sunR + 6 * s, '#629ec2', true);
      drawPixelDisc(sCtx, sunX, sunY, sunR + 2 * s, '#bae6fd', true);
      drawPixelDisc(sCtx, sunX, sunY, sunR, '#f0f9ff');
      drawHorizonMistBand(sCtx, sw, Math.round(sh * 0.62), Math.max(8, Math.round(sh * 0.14)), '#84c1e0');
    });
    if (staticLayer) ctx.drawImage(staticLayer, 0, 0, pw, ph, 0, 0, w, h);

    // Far jagged icy mountain range
    const farH = Math.max(24, Math.round(ph * 0.5));
    const arcticFar = getOrBuildPixelSprite(`arctic_far_v5_s${s}`, 260 * s, farH, (sCtx, sw, sh) => {
      drawPixelMountainPeak(sCtx, sw * 0.18, sh * 0.14, sh, sw * 0.2, sw * 0.22, '#5a8eb8', '#42739c', '#2d5375', '#e0f2fe', Math.round(sh * 0.34), 4);
      drawPixelMountainPeak(sCtx, sw * 0.5, sh * 0.06, sh, sw * 0.24, sw * 0.24, '#6aa0cc', '#4c80ab', '#325b80', '#ffffff', Math.round(sh * 0.38), 5);
      drawPixelMountainPeak(sCtx, sw * 0.82, sh * 0.18, sh, sw * 0.2, sw * 0.19, '#5a8eb8', '#42739c', '#2d5375', '#e0f2fe', Math.round(sh * 0.3), 6);
    });
    drawTiledStripSmooth(ctx, arcticFar, parFarScreenX, h * 0.45 - parScreenY * 0.45, w, px);

    // Mid snow-clad ridges + subtle frosty pine silhouettes
    const midH = Math.max(20, Math.round(ph * 0.4));
    const arcticPeaks = getOrBuildPixelSprite(`arctic_peaks_strip_v5_s${s}`, 240 * s, midH, (sCtx, sw, sh) => {
      drawPixelMountainPeak(sCtx, sw * 0.18, sh * 0.18, sh, sw * 0.2, sw * 0.22, '#3b6b94', '#2d567a', '#1e3d59', '#f0f9ff', Math.round(sh * 0.34), 7);
      drawPixelMountainPeak(sCtx, sw * 0.52, sh * 0.08, sh, sw * 0.24, sw * 0.24, '#477ba6', '#35628a', '#234564', '#ffffff', Math.round(sh * 0.4), 8);
      drawPixelMountainPeak(sCtx, sw * 0.84, sh * 0.22, sh, sw * 0.19, sw * 0.18, '#3b6b94', '#2d567a', '#1e3d59', '#e0f2fe', Math.round(sh * 0.3), 9);
      drawConiferTreelineStrip(sCtx, sw, sh, Math.max(8, Math.round(sh * 0.22)), '#162d47', '#234564', '#609cc2', 11);
    });
    drawTiledStripSmooth(ctx, arcticPeaks, parMidScreenX, h * 0.58 - parScreenY, w, px);

    // Light polar snow drift
    ctx.fillStyle = '#e0f2fe';
    for (let fl = 0; fl < 16; fl++) {
      const fx = wrapModFloat((((fl * 193 + 29) % 997) / 997) * w + t * (9 + (fl % 3) * 3) - parMidScreenX, w);
      const fy = wrapModFloat((((fl * 137 + 17) % 991) / 991) * h + t * (16 + (fl % 3) * 5), h);
      ctx.fillRect(Math.round(fx), Math.round(fy), px * s, px * s);
    }
    ctx.restore();
    return;
  }

  if (family === 'desert_blast') {
    const staticLayer = getOrBuildStaticLayer('baseline_desert_hi', 'v5', pw, ph, (sCtx, sw, sh) => {
      drawDitheredSkyBands(
        sCtx,
        sw,
        sh,
        ['#7c250b', '#9e3110', '#bf4215', '#d95a1e', '#eb782f', '#f49a47', '#f8bc67', '#fde68a'],
        14
      );
      const sunX = Math.round(sw * 0.76);
      const sunY = Math.round(sh * 0.22);
      const sunR = Math.max(10, Math.round(Math.min(sw, sh) * 0.082));
      drawPixelDisc(sCtx, sunX, sunY, sunR + 8 * s, '#fbd38d', true);
      drawPixelDisc(sCtx, sunX, sunY, sunR + 3 * s, '#fef08a', true);
      drawPixelDisc(sCtx, sunX, sunY, sunR, '#fffbeb');
      drawHorizonMistBand(sCtx, sw, Math.round(sh * 0.56), Math.max(8, Math.round(sh * 0.14)), '#fde68a');
    });
    if (staticLayer) ctx.drawImage(staticLayer, 0, 0, pw, ph, 0, 0, w, h);

    // Far hazy canyon buttes & warm wind-carved sand ridges
    const farMesaH = Math.max(20, Math.round(ph * 0.42));
    const farDesert = getOrBuildPixelSprite(`desert_far_buttes_v5_s${s}`, 240 * s, farMesaH, (sCtx, sw, sh) => {
      drawPixelMountainPeak(sCtx, sw * 0.22, sh * 0.2, sh, sw * 0.22, sw * 0.24, '#c05621', '#a3441b', '#873414', '#f6ad55', 0, 12);
      drawPixelMountainPeak(sCtx, sw * 0.65, sh * 0.12, sh, sw * 0.24, sw * 0.24, '#c95e24', '#ab491d', '#8c3716', '#fbd38d', 0, 13);
    });
    drawTiledStripSmooth(ctx, farDesert, parFarScreenX, h * 0.52 - parScreenY * 0.45, w, px);

    // Stratified tapered canyon mesas with talus slopes & saguaro silhouettes
    const midMesaH = Math.max(24, Math.round(ph * 0.42));
    const desertMesas = getOrBuildPixelSprite(`desert_mesa_strip_v5_s${s}`, 240 * s, midMesaH, (sCtx, sw, sh) => {
      const specs = [
        { x: 16 * s, y: Math.round(sh * 0.22), w: 68 * s },
        { x: 102 * s, y: Math.round(sh * 0.08), w: 78 * s },
        { x: 188 * s, y: Math.round(sh * 0.30), w: 46 * s },
      ];
      for (const m of specs) {
        const mh = sh - m.y;
        for (let r = 0; r < mh; r++) {
          const frac = r / Math.max(1, mh);
          // Stepped flat caprock top sloping out into wide talus apron
          const apron = frac < 0.22 ? 0 : Math.round(Math.pow(frac - 0.22, 1.15) * 18 * s);
          const xL = m.x + 6 * s - apron;
          const totalW = m.w - 12 * s + apron * 2;
          const shadowW = Math.round(totalW * 0.32);
          const y = m.y + r;

          const isStrataBand = (r >= 4 * s && r <= 6 * s) || (r >= 13 * s && r <= 15 * s);
          sCtx.fillStyle = r < 2 * s ? '#f6ad55' : isStrataBand ? '#c05621' : '#9c4221';
          sCtx.fillRect(xL, y, totalW - shadowW, 1);
          sCtx.fillStyle = r < 2 * s ? '#dd6b20' : '#7b341e';
          sCtx.fillRect(xL + totalW - shadowW, y, shadowW, 1);
        }
      }
      // Crisp distant saguaro silhouettes along canyon floor
      const cactiX = [8 * s, 92 * s, 182 * s];
      for (const cx of cactiX) {
        const ch = 12 * s;
        sCtx.fillStyle = '#5f2512';
        sCtx.fillRect(cx, sh - ch, 2 * s, ch);
        sCtx.fillRect(cx - 3 * s, sh - Math.round(ch * 0.65), 3 * s, s);
        sCtx.fillRect(cx - 3 * s, sh - Math.round(ch * 0.85), s, Math.round(ch * 0.25));
        sCtx.fillRect(cx + 2 * s, sh - Math.round(ch * 0.52), 3 * s, s);
        sCtx.fillRect(cx + 4 * s, sh - Math.round(ch * 0.72), s, Math.round(ch * 0.24));
      }
    });
    drawTiledStripSmooth(ctx, desertMesas, parMidScreenX, h * 0.58 - parScreenY, w, px);
    ctx.restore();
    return;
  }

  // Default Temperate Baseline High-Bit Pixel Sky
  const staticLayer = getOrBuildStaticLayer('baseline_temperate_hi', 'v5', pw, ph, (sCtx, sw, sh) => {
    drawDitheredSkyBands(
      sCtx,
      sw,
      sh,
      ['#154978', '#1d5b91', '#286eab', '#3682c4', '#4897da', '#5faceb', '#7bc0f5', '#a3dbfc'],
      14
    );
    const sunX = Math.round(sw * 0.78);
    const sunY = Math.round(Math.max(18 * s, sh * 0.2));
    const sunR = Math.max(9, Math.round(Math.min(sw, sh) * 0.068));
    drawPixelDisc(sCtx, sunX, sunY, sunR + 9 * s, '#bae6fd', true);
    drawPixelDisc(sCtx, sunX, sunY, sunR + 4 * s, '#fef08a', true);
    drawPixelDisc(sCtx, sunX, sunY, sunR, '#fffbeb');
    drawHorizonMistBand(sCtx, sw, Math.round(sh * 0.54), Math.max(8, Math.round(sh * 0.14)), '#bae6fd');
  });
  if (staticLayer) ctx.drawImage(staticLayer, 0, 0, pw, ph, 0, 0, w, h);

  // Far parallax organic alpine mountain range strip
  const farH = Math.max(24, Math.round(ph * 0.5));
  const farStrip = getOrBuildPixelSprite(`temperate_far_mountains_v5_s${s}`, 280 * s, farH, (sCtx, sw, sh) => {
    drawPixelMountainPeak(sCtx, sw * 0.18, sh * 0.14, sh, sw * 0.19, sw * 0.21, '#5290bf', '#437eab', '#356a94', '#bae6fd', Math.round(sh * 0.22), 21);
    drawPixelMountainPeak(sCtx, sw * 0.5, sh * 0.05, sh, sw * 0.22, sw * 0.22, '#5c9ac9', '#4884b3', '#38709c', '#e0f2fe', Math.round(sh * 0.26), 22);
    drawPixelMountainPeak(sCtx, sw * 0.82, sh * 0.18, sh, sw * 0.18, sw * 0.18, '#5290bf', '#437eab', '#356a94', '#bae6fd', Math.round(sh * 0.19), 23);
  });
  drawTiledStripSmooth(ctx, farStrip, parFarScreenX, h * 0.5 - parScreenY * 0.5, w, px);

  // Midground forested foothills & pine treeline
  const midH = Math.max(20, Math.round(ph * 0.39));
  const midStrip = getOrBuildPixelSprite(`temperate_mid_mountains_v5_s${s}`, 240 * s, midH, (sCtx, sw, sh) => {
    drawPixelMountainPeak(sCtx, sw * 0.19, sh * 0.18, sh, sw * 0.2, sw * 0.21, '#326a94', '#26567d', '#1b4161', '#63a8db', 0, 24);
    drawPixelMountainPeak(sCtx, sw * 0.52, sh * 0.08, sh, sw * 0.23, sw * 0.22, '#3a75a1', '#2c5e87', '#1f4769', '#7ec5f7', 0, 25);
    drawPixelMountainPeak(sCtx, sw * 0.84, sh * 0.22, sh, sw * 0.18, sw * 0.18, '#326a94', '#26567d', '#1b4161', '#63a8db', 0, 26);
    drawConiferTreelineStrip(sCtx, sw, sh, Math.max(8, Math.round(sh * 0.24)), '#13314a', '#1d4969', '#2f6b8f', 27);
  });
  drawTiledStripSmooth(ctx, midStrip, parMidScreenX, h * 0.62 - parScreenY, w, px);

  // Smooth 60 FPS drifting sculpted pixel-art clouds
  const cloudSpan = w + 180;
  for (let i = 0; i < 6; i++) {
    const sprite = getPixelCloudSprite(i, '#fffbeb', '#ffffff', '#e0f2fe', '#93c5fd', s);
    const cx = wrapModFloat(i * (cloudSpan / 6) + t * (10 + (i % 3) * 3) - parFarScreenX * 0.35, cloudSpan) - 90;
    const cy = h * (0.1 + (i % 3) * 0.095) + Math.sin(t * 0.6 + i) * 2;
    drawSpriteSmooth(ctx, sprite, cx, cy, px);
  }

  ctx.restore();
}

// ============================================================================
// SCENERY 2: DEEP SPACE OBSERVATIONAL STATION (HIGH-BIT PIXEL ART + SMOOTH 60 FPS)
// ============================================================================

export function drawDeepSpaceStationBackdrop(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  nowMs: number,
  camX = 0,
  camY = 0,
  overridePx?: number
) {
  const px = resolveTexelScale(w, h, overridePx);
  const s = resolveArtScale(w, h, px);
  const pw = Math.max(60, Math.ceil(w / px));
  const ph = Math.max(36, Math.ceil(h / px));
  const t = nowMs * 0.001;

  ctx.save();
  ctx.imageSmoothingEnabled = false;

  // 1. Cached Deep Galactic Sky, Spiral Galaxy & Banded Ringed Gas Giant + Moonlet
  const staticLayer = getOrBuildStaticLayer('scenery_deep_space_hi', 'v5', pw, ph, (sCtx, sw, sh) => {
    drawDitheredSkyBands(
      sCtx,
      sw,
      sh,
      ['#02040d', '#040717', '#060c22', '#08122e', '#0b183b', '#0e204a', '#122759', '#0a1430'],
      14
    );

    const nebR1 = Math.max(20, Math.round(Math.min(sw, sh) * 0.25));
    drawPixelDisc(sCtx, sw * 0.24, sh * 0.34, nebR1, '#0b254a', true);
    drawPixelDisc(sCtx, sw * 0.26, sh * 0.32, Math.round(nebR1 * 0.68), '#0e3f6e', true);
    drawPixelDisc(sCtx, sw * 0.27, sh * 0.3, Math.round(nebR1 * 0.38), '#08608c', true);

    const nebR2 = Math.max(20, Math.round(Math.min(sw, sh) * 0.23));
    drawPixelDisc(sCtx, sw * 0.72, sh * 0.32, nebR2, '#221452', true);
    drawPixelDisc(sCtx, sw * 0.7, sh * 0.3, Math.round(nebR2 * 0.65), '#3b1f7a', true);

    // Tilted Spiral Galaxy (Upper Left-Center)
    const gx = Math.round(sw * 0.32);
    const gy = Math.round(sh * 0.28);
    const gScale = Math.max(22, Math.round(Math.min(sw, sh) * 0.21));

    drawPixelRing(sCtx, gx, gy, gScale * 1.18, gScale * 0.43, Math.max(2, s + 1), '#1e1b4b', -0.32, 0, Math.PI * 2, true);
    drawPixelRing(sCtx, gx, gy, gScale * 0.88, gScale * 0.32, s, '#312e81', -0.32, 0, Math.PI * 2, true);
    drawPixelRing(sCtx, gx, gy, gScale * 0.58, gScale * 0.22, s, '#4338ca', -0.32, 0, Math.PI * 2);

    const cosT = Math.cos(-0.32);
    const sinT = Math.sin(-0.32);
    for (let arm = 0; arm < 2; arm++) {
      const armBase = arm * Math.PI;
      for (let k = 1; k <= 52; k++) {
        const theta = armBase + k * 0.125;
        const rad = (k / 52) * gScale * 1.28;
        const lx = Math.cos(theta) * rad;
        const ly = Math.sin(theta) * rad * 0.4;
        const sx = Math.round(gx + lx * cosT - ly * sinT);
        const sy = Math.round(gy + lx * sinT + ly * cosT);
        sCtx.fillStyle = k < 14 ? '#fef08a' : k % 2 === 0 ? '#67e8f9' : '#c084fc';
        const sz = k < 10 ? Math.max(2, s) : Math.max(1, Math.round(s * 0.75));
        sCtx.fillRect(sx, sy, sz, sz);
      }
    }
    drawPixelDisc(sCtx, gx, gy, Math.max(4, Math.round(gScale * 0.2)), '#fde047', true);
    drawPixelDisc(sCtx, gx, gy, Math.max(2, Math.round(gScale * 0.1)), '#fffbeb');

    // Colossal Banded Ringed Gas Giant Planet + Storm Eye + Moonlet
    const pxPlanet = Math.round(sw * 0.74);
    const pyPlanet = Math.round(sh * 0.36);
    const pr = Math.max(14, Math.round(Math.min(sw, sh) * 0.14));
    const ringTilt = 0.26;

    drawPixelRing(sCtx, pxPlanet, pyPlanet, pr * 2.18, pr * 0.53, Math.max(2, s + 1), '#334155', ringTilt, Math.PI, Math.PI * 2, true);
    drawPixelRing(sCtx, pxPlanet, pyPlanet, pr * 1.86, pr * 0.44, s, '#38bdf8', ringTilt, Math.PI, Math.PI * 2);
    drawPixelRing(sCtx, pxPlanet, pyPlanet, pr * 1.6, pr * 0.37, s, '#bae6fd', ringTilt, Math.PI, Math.PI * 2);

    const bandPalette = ['#1e3a8a', '#2563eb', '#38bdf8', '#7dd3fc', '#3b82f6', '#1d4ed8', '#1e3a8a', '#172554'];
    const pr2 = pr * pr;
    for (let dy = -pr; dy <= pr; dy++) {
      const maxDx = Math.floor(Math.sqrt(pr2 - dy * dy));
      const bandIdx = Math.min(
        bandPalette.length - 1,
        Math.floor(((dy + pr) / (pr * 2)) * bandPalette.length)
      );
      sCtx.fillStyle = bandPalette[bandIdx];
      sCtx.fillRect(pxPlanet - maxDx, pyPlanet + dy, maxDx * 2 + 1, 1);
      const shadowW = Math.max(1, Math.floor(maxDx * 0.42));
      sCtx.fillStyle = '#0f172a';
      sCtx.fillRect(pxPlanet + maxDx - shadowW + 1, pyPlanet + dy, shadowW, 1);
    }
    // Planetary atmospheric storm oval & tiny orbital moonlet
    drawPixelDisc(sCtx, pxPlanet - Math.round(pr * 0.32), pyPlanet + Math.round(pr * 0.22), Math.max(2, Math.round(pr * 0.14)), '#e0f2fe');
    drawPixelDisc(sCtx, pxPlanet - Math.round(pr * 1.5), pyPlanet - Math.round(pr * 0.85), Math.max(3, Math.round(pr * 0.16)), '#94a3b8');

    drawPixelRing(sCtx, pxPlanet, pyPlanet, pr * 2.18, pr * 0.53, Math.max(2, s + 1), '#475569', ringTilt, 0, Math.PI, true);
    drawPixelRing(sCtx, pxPlanet, pyPlanet, pr * 1.86, pr * 0.44, s, '#67e8f9', ringTilt, 0, Math.PI);
    drawPixelRing(sCtx, pxPlanet, pyPlanet, pr * 1.6, pr * 0.37, s, '#e0f2fe', ringTilt, 0, Math.PI);
  });

  if (staticLayer) {
    ctx.drawImage(staticLayer, 0, 0, pw, ph, 0, 0, w, h);
  }

  const parStarX = camX * 0.025;
  const parShipX = camX * 0.055;
  const parDeckX = camX * 0.095;
  const parScreenY = Math.max(-10, Math.min(10, camY * 0.02));

  // 2. Smooth Twinkling Deep-Field Pixel Stars
  for (let i = 0; i < 90; i++) {
    const sx = Math.round(wrapModFloat((((i * 211 + 37) % 1009) / 1009) * w - parStarX, w));
    const sy = Math.round((((i * 389 + 61) % 997) / 997) * (h * 0.8));
    const twinkle = 0.5 + 0.5 * Math.sin(t * (1.4 + (i % 5) * 0.3) + i * 1.3);
    if (twinkle < 0.25) continue;
    ctx.fillStyle = i % 6 === 0 ? '#67e8f9' : i % 5 === 0 ? '#fef08a' : '#f1f5f9';
    ctx.fillRect(sx, sy, px, px);
    if (i % 14 === 0 && twinkle > 0.78) {
      ctx.fillStyle = '#bae6fd';
      ctx.fillRect(sx - px * s, sy, px * s * 3, px);
      ctx.fillRect(sx, sy - px * s, px, px * s * 3);
    }
  }

  // 3. Sleek Pixel-Art Starcruiser Armada Sprites
  const cruiserSprite = getOrBuildPixelSprite(`space_starcruiser_v5_s${s}`, 36 * s, 13 * s, (sCtx) => {
    sCtx.fillStyle = '#1e293b';
    sCtx.fillRect(7 * s, 5 * s, 21 * s, 4 * s);
    sCtx.fillRect(11 * s, 2 * s, 11 * s, 3 * s);
    sCtx.fillRect(28 * s, 6 * s, 6 * s, 2 * s);
    // Dorsal stabilizer fin
    sCtx.fillRect(8 * s, 3 * s, 4 * s, 2 * s);
    sCtx.fillStyle = '#64748b';
    sCtx.fillRect(9 * s, 5 * s, 19 * s, s);
    sCtx.fillStyle = '#94a3b8';
    sCtx.fillRect(12 * s, 2 * s, 9 * s, s);
    sCtx.fillStyle = '#67e8f9';
    sCtx.fillRect(14 * s, 3 * s, 3 * s, s);
    sCtx.fillRect(18 * s, 6 * s, 2 * s, s);
    sCtx.fillRect(23 * s, 6 * s, 2 * s, s);
    sCtx.fillStyle = '#0ea5e9';
    sCtx.fillRect(s, 6 * s, 6 * s, 2 * s);
    sCtx.fillStyle = '#e0f2fe';
    sCtx.fillRect(5 * s, 6 * s, 2 * s, 2 * s);
  });

  const shipSpan = w + 220;
  for (let st = 0; st < 3; st++) {
    const sx = wrapModFloat(st * (shipSpan / 3) + t * (16 + st * 6) - parShipX, shipSpan) - 110;
    const sy = h * (0.22 + st * 0.18) + Math.sin(t * 0.8 + st * 2.1) * 4 - parScreenY * 0.5;
    drawSpriteSmooth(ctx, cruiserSprite, sx, sy, px);
  }

  // 4. Observatory Upper & Lower Bridge Deck Framing
  const topArchH = Math.max(8, Math.round(ph * 0.08));
  const topBridgeStrip = getOrBuildPixelSprite(`space_bridge_top_v5_s${s}`, 180 * s, topArchH, (sCtx, sw, sh) => {
    sCtx.fillStyle = '#090e1c';
    sCtx.fillRect(0, 0, sw, sh - 2 * s);
    sCtx.fillStyle = '#1e293b';
    sCtx.fillRect(0, sh - 3 * s, sw, 2 * s);
    sCtx.fillStyle = '#38bdf8';
    sCtx.fillRect(0, sh - s, sw, s);
    for (let x = 16 * s; x < sw; x += 45 * s) {
      sCtx.fillStyle = '#334155';
      sCtx.fillRect(x, 0, 12 * s, sh - s);
      sCtx.fillStyle = '#67e8f9';
      sCtx.fillRect(x + 4 * s, sh - 3 * s, 4 * s, s);
    }
  });
  drawTiledStripSmooth(ctx, topBridgeStrip, parDeckX * 0.6, 0, w, px);

  const deckH = Math.max(12, Math.round(ph * 0.14));
  const bottomBridgeStrip = getOrBuildPixelSprite(`space_bridge_bottom_v5_s${s}`, 180 * s, deckH, (sCtx, sw, sh) => {
    sCtx.fillStyle = '#080c18';
    sCtx.fillRect(0, 0, sw, sh);
    sCtx.fillStyle = '#1e293b';
    sCtx.fillRect(0, 0, sw, 3 * s);
    sCtx.fillStyle = '#38bdf8';
    sCtx.fillRect(0, 0, sw, s);

    for (let x = 12 * s; x < sw - 30 * s; x += 56 * s) {
      sCtx.fillStyle = '#111827';
      sCtx.fillRect(x, 4 * s, 38 * s, Math.max(6 * s, sh - 5 * s));
      sCtx.fillStyle = '#334155';
      sCtx.fillRect(x, 4 * s, 38 * s, s);
      sCtx.fillStyle = '#042f2e';
      sCtx.fillRect(x + 3 * s, 6 * s, 15 * s, Math.max(4 * s, sh - 8 * s));
      sCtx.fillStyle = '#22d3ee';
      sCtx.fillRect(x + 6 * s, 8 * s, 3 * s, 2 * s);
      sCtx.fillRect(x + 11 * s, 7 * s, 2 * s, s);
      sCtx.fillStyle = '#38bdf8';
      sCtx.fillRect(x + 21 * s, 7 * s, 11 * s, s);
      sCtx.fillStyle = '#a855f7';
      sCtx.fillRect(x + 21 * s, 9 * s, 8 * s, s);
      sCtx.fillStyle = '#22c55e';
      sCtx.fillRect(x + 21 * s, 11 * s, 13 * s, s);
    }
  });
  drawTiledStripSmooth(ctx, bottomBridgeStrip, parDeckX, h - deckH * px - parScreenY * 0.3, w, px);

  ctx.restore();
}

// ============================================================================
// SCENERY 3: APOCALYPTIC ASTEROID RAIN (HIGH-BIT PIXEL ART + SMOOTH 60 FPS)
// ============================================================================

function getFlamingAsteroidSprite(tier: number, scale = 1): HTMLCanvasElement | null {
  const s = Math.max(1, Math.round(scale));
  const sw = (tier === 2 ? 32 : tier === 1 ? 22 : 14) * s;
  const sh = (tier === 2 ? 42 : tier === 1 ? 28 : 18) * s;
  return getOrBuildPixelSprite(`asteroid_sprite_v5_t${tier}_s${s}`, sw, sh, (sCtx, w, h) => {
    const headX = Math.round(w * 0.68);
    const headY = Math.round(h * 0.76);
    const tailX = Math.round(w * 0.14);
    const tailY = Math.round(h * 0.08);
    const midX = Math.round((headX + tailX) * 0.52);
    const midY = Math.round((headY + tailY) * 0.52);

    drawPixelLine(sCtx, tailX, tailY, midX, midY, '#991b1b', (tier + 1) * s, true);
    drawPixelLine(sCtx, midX, midY, headX, headY, '#ea580c', (tier * 2 + 2) * s);
    drawPixelLine(
      sCtx,
      Math.round(headX - (headX - tailX) * 0.55),
      Math.round(headY - (headY - tailY) * 0.55),
      headX,
      headY,
      '#f97316',
      (tier + 2) * s
    );
    drawPixelLine(
      sCtx,
      Math.round(headX - (headX - tailX) * 0.32),
      Math.round(headY - (headY - tailY) * 0.32),
      headX,
      headY,
      '#fde047',
      Math.max(1, tier * s)
    );

    const rockR = (tier === 2 ? 5 : tier === 1 ? 3 : 2) * s;
    drawPixelDisc(sCtx, headX, headY, rockR + 2 * s, '#f97316', true);
    drawPixelDisc(sCtx, headX - s, headY - s, rockR, '#451a03');
    drawPixelDisc(sCtx, headX - s, headY - s, Math.max(1, rockR - s), '#78350f');
    drawPixelDisc(sCtx, headX + s, headY + s, Math.max(1, Math.round(rockR * 0.65)), '#fef08a');
    sCtx.fillStyle = '#ffffff';
    sCtx.fillRect(headX + s, headY + s, Math.max(1, tier * s), Math.max(1, tier * s));
  });
}

export function drawApocalypticAsteroidRainBackdrop(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  nowMs: number,
  camX = 0,
  camY = 0,
  overridePx?: number
) {
  const px = resolveTexelScale(w, h, overridePx);
  const s = resolveArtScale(w, h, px);
  const pw = Math.max(60, Math.ceil(w / px));
  const ph = Math.max(36, Math.ceil(h / px));
  const t = nowMs * 0.001;

  ctx.save();
  ctx.imageSmoothingEnabled = false;

  const staticLayer = getOrBuildStaticLayer('scenery_asteroid_rain_hi', 'v5', pw, ph, (sCtx, sw, sh) => {
    drawDitheredSkyBands(
      sCtx,
      sw,
      sh,
      ['#0c0205', '#1a0508', '#2e080b', '#4c0d0e', '#731411', '#9e2113', '#c73b14', '#ea580c', '#f59e0b'],
      14
    );
    drawHorizonMistBand(sCtx, sw, Math.round(sh * 0.54), Math.max(8, Math.round(sh * 0.14)), '#ea580c');
  });

  if (staticLayer) {
    ctx.drawImage(staticLayer, 0, 0, pw, ph, 0, 0, w, h);
  }

  const parFarScreenX = camX * 0.035;
  const parMidScreenX = camX * 0.075;
  const parScreenY = Math.max(-12, Math.min(12, camY * 0.02));

  // 2. Sculpted Volcanic Ash Cloud Sprites
  const ashSpan = w + 180;
  for (let c = 0; c < 6; c++) {
    const ashSprite = getPixelCloudSprite(c, '#7f1d1d', '#450a0a', '#230608', '#110204', s);
    const cx = wrapModFloat(c * (ashSpan / 6) + t * (16 + (c % 3) * 4) - parFarScreenX * 0.5, ashSpan) - 90;
    const cy = h * (0.08 + (c % 3) * 0.095);
    drawSpriteSmooth(ctx, ashSprite, cx, cy, px);
  }

  // 3. Far Parallax Volcanic Caldera Mountain Strip
  const farH = Math.max(22, Math.round(ph * 0.44));
  const farVolcanoStrip = getOrBuildPixelSprite(`volcano_far_strip_v5_s${s}`, 240 * s, farH, (sCtx, sw, sh) => {
    drawPixelMountainPeak(sCtx, sw * 0.2, sh * 0.12, sh, sw * 0.22, sw * 0.22, '#450a0a', '#310707', '#1f0404', '#dc2626', 0, 31);
    drawPixelMountainPeak(sCtx, sw * 0.55, sh * 0.05, sh, sw * 0.24, sw * 0.24, '#520c0c', '#380808', '#220505', '#ef4444', 0, 32);
    drawPixelMountainPeak(sCtx, sw * 0.86, sh * 0.18, sh, sw * 0.18, sw * 0.18, '#450a0a', '#310707', '#1f0404', '#dc2626', 0, 33);
    sCtx.fillStyle = '#f97316';
    sCtx.fillRect(Math.round(sw * 0.2) - 3 * s, Math.round(sh * 0.12), 6 * s, 3 * s);
    sCtx.fillRect(Math.round(sw * 0.55) - 4 * s, Math.round(sh * 0.05), 8 * s, 3 * s);
    sCtx.fillStyle = '#fef08a';
    sCtx.fillRect(Math.round(sw * 0.2) - s, Math.round(sh * 0.12), 3 * s, 2 * s);
    sCtx.fillRect(Math.round(sw * 0.55) - 2 * s, Math.round(sh * 0.05), 4 * s, 2 * s);
  });
  drawTiledStripSmooth(ctx, farVolcanoStrip, parFarScreenX, h * 0.57 - parScreenY * 0.5, w, px);

  // 4. Flaming Asteroid Shower
  const spanW = w + h * 0.8;
  const spanH = h + 160;
  for (let m = 0; m < 15; m++) {
    const tier = m % 3;
    const speed = 0.2 + tier * 0.1 + (m % 4) * 0.03;
    const phase = (t * speed + ((m * 0.371) % 1)) % 1;
    const startX = (((m * 173 + 41) % 997) / 997) * spanW - h * 0.25;
    const mx = startX + phase * (h * 0.55);
    const my = -100 + phase * spanH;
    const sprite = getFlamingAsteroidSprite(tier, s);
    drawSpriteSmooth(ctx, sprite, mx, my, px);
  }

  // 5. Midground Jagged Basalt & Magma Fissure Ridge Strip
  const midH = Math.max(18, Math.round(ph * 0.32));
  const midVolcanoStrip = getOrBuildPixelSprite(`volcano_mid_strip_v5_s${s}`, 220 * s, midH, (sCtx, sw, sh) => {
    const peaks = [sw * 0.17, sw * 0.5, sw * 0.84];
    for (let i = 0; i < peaks.length; i++) {
      const px0 = peaks[i];
      const py0 = Math.round(sh * (0.08 + (i % 2) * 0.1));
      drawPixelMountainPeak(sCtx, px0, py0, sh, sw * 0.2, sw * 0.2, '#240606', '#180404', '#0f0202', '#ea580c', 0, 34 + i);
      for (let cy = py0 + 3 * s; cy < sh; cy += 2 * s) {
        const offset = Math.round(Math.sin(cy * 0.32 + i) * 3 * s);
        sCtx.fillStyle = cy % (4 * s) === 0 ? '#fde047' : '#ea580c';
        sCtx.fillRect(Math.round(px0 + offset), cy, 2 * s, 2 * s);
      }
    }
  });
  drawTiledStripSmooth(ctx, midVolcanoStrip, parMidScreenX, h * 0.69 - parScreenY, w, px);

  // 6. Rising Fire Embers
  for (let e = 0; e < 32; e++) {
    const ep = (t * (0.18 + (e % 5) * 0.045) + e * 0.19) % 1;
    const ex = wrapModFloat(
      (((e * 197 + 29) % 991) / 991) * w + Math.sin(t * 2.2 + e) * 14 - parMidScreenX,
      w
    );
    const ey = h - ep * (h * 0.62);
    ctx.fillStyle = e % 3 === 0 ? '#fef08a' : e % 2 === 0 ? '#f97316' : '#ef4444';
    ctx.fillRect(Math.round(ex), Math.round(ey), px * (e % 4 === 0 ? s : 1), px * (e % 4 === 0 ? s : 1));
  }

  ctx.restore();
}

// ============================================================================
// SCENERY 4: EVENT HORIZON — SUPERMASSIVE BLACK HOLE (HIGH-BIT PIXEL ART)
// ============================================================================

export function drawEventHorizonBackdrop(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  nowMs: number,
  camX = 0,
  camY = 0,
  overridePx?: number
) {
  const px = resolveTexelScale(w, h, overridePx);
  const s = resolveArtScale(w, h, px);
  const pw = Math.max(60, Math.ceil(w / px));
  const ph = Math.max(36, Math.ceil(h / px));
  const t = nowMs * 0.001;

  ctx.save();
  ctx.imageSmoothingEnabled = false;

  const staticLayer = getOrBuildStaticLayer('scenery_event_horizon_hi', 'v5', pw, ph, (sCtx, sw, sh) => {
    drawDitheredSkyBands(
      sCtx,
      sw,
      sh,
      ['#020107', '#04010d', '#070216', '#0c0421', '#12062e', '#170838', '#0e0424', '#050110'],
      14
    );
    drawPixelDisc(sCtx, sw * 0.2, sh * 0.26, Math.round(sh * 0.22), '#17083b', true);
    drawPixelDisc(sCtx, sw * 0.82, sh * 0.68, Math.round(sh * 0.24), '#1a0936', true);
  });

  if (staticLayer) {
    ctx.drawImage(staticLayer, 0, 0, pw, ph, 0, 0, w, h);
  }

  const parStarX = camX * 0.025;
  const parBhX = Math.max(-28, Math.min(28, camX * 0.045));
  const parScreenY = Math.max(-10, Math.min(10, camY * 0.02));

  const bhScreenX = w * 0.53 - parBhX;
  const bhScreenY = h * 0.42 + Math.sin(t * 0.55) * 4 - parScreenY * 0.5;
  const bhR = Math.max(16, Math.round(Math.min(pw, ph) * 0.15));

  const bhSpriteW = Math.round(bhR * 7.4);
  const bhSpriteH = Math.round(bhR * 3.5);
  const bhSprite = getOrBuildPixelSprite(`event_horizon_bh_v5_${bhR}_s${s}`, bhSpriteW, bhSpriteH, (sCtx, sw, sh) => {
    const cx = Math.round(sw * 0.5);
    const cy = Math.round(sh * 0.5);
    const diskTilt = -0.19;

    drawPixelDisc(sCtx, cx, cy, Math.round(bhR * 1.72), '#2e1065', true);
    drawPixelDisc(sCtx, cx, cy, Math.round(bhR * 1.42), '#4c1d95', true);

    // Upper Einstein gravitational lensing arch (brighter on approaching left limb)
    drawPixelRing(sCtx, cx, cy - Math.round(bhR * 0.08), bhR * 1.46, bhR * 1.24, Math.max(2, s + 1), '#9333ea', diskTilt, Math.PI, Math.PI * 2, true);
    drawPixelRing(sCtx, cx, cy - Math.round(bhR * 0.06), bhR * 1.3, bhR * 1.14, Math.max(2, s + 1), '#ea580c', diskTilt, Math.PI, Math.PI * 2);
    drawPixelRing(sCtx, cx, cy - Math.round(bhR * 0.04), bhR * 1.16, bhR * 1.06, Math.max(1, s), '#fef08a', diskTilt, Math.PI, Math.PI * 2);

    // Lower mirror lensed arch
    drawPixelRing(sCtx, cx, cy + Math.round(bhR * 0.08), bhR * 1.36, bhR * 1.16, s + 1, '#7e22ce', diskTilt, 0, Math.PI, true);
    drawPixelRing(sCtx, cx, cy + Math.round(bhR * 0.06), bhR * 1.22, bhR * 1.08, s + 1, '#f97316', diskTilt, 0, Math.PI);
    drawPixelRing(sCtx, cx, cy + Math.round(bhR * 0.04), bhR * 1.11, bhR * 1.03, s, '#fde047', diskTilt, 0, Math.PI);

    // Rear accretion disk half
    drawPixelRing(sCtx, cx, cy, bhR * 3.25, bhR * 0.46, s + 1, '#9a3412', diskTilt, Math.PI, Math.PI * 2, true);
    drawPixelRing(sCtx, cx, cy, bhR * 2.8, bhR * 0.37, s, '#fb923c', diskTilt, Math.PI, Math.PI * 2);

    // Singularity & crisp photon sphere ring
    drawPixelDisc(sCtx, cx, cy, bhR, '#000000');
    drawPixelRing(sCtx, cx, cy, bhR + s, bhR + s, s, '#fef9c3', 0, 0, Math.PI * 2);

    // Foreground Doppler-brightened accretion disk
    drawPixelRing(sCtx, cx, cy, bhR * 3.45, bhR * 0.49, s + 2, '#7e22ce', diskTilt, 0, Math.PI, true);
    drawPixelRing(sCtx, cx, cy, bhR * 3.12, bhR * 0.42, s + 2, '#ea580c', diskTilt, 0, Math.PI);
    drawPixelRing(sCtx, cx, cy, bhR * 2.82, bhR * 0.37, s + 1, '#fb923c', diskTilt, Math.PI * 0.25, Math.PI * 0.98);
    drawPixelRing(sCtx, cx, cy, bhR * 2.5, bhR * 0.31, s, '#fef08a', diskTilt, 0.04, Math.PI - 0.04);
    drawPixelRing(sCtx, cx, cy, bhR * 2.28, bhR * 0.28, s, '#ffffff', diskTilt, Math.PI * 0.45, Math.PI * 0.95);
  });

  // Lensed background stars
  const bhScreenR = bhR * px;
  for (let i = 0; i < 96; i++) {
    const sx = Math.round(wrapModFloat((((i * 233 + 17) % 1009) / 1009) * w - parStarX, w));
    const sy = Math.round((((i * 397 + 53) % 997) / 997) * h);
    const dx = sx - bhScreenX;
    const dy = sy - bhScreenY;
    const dist = Math.hypot(dx, dy);
    if (dist < bhScreenR * 1.18) continue;

    if (dist < bhScreenR * 2.45) {
      const angle = Math.atan2(dy, dx);
      const tx = Math.round(-Math.sin(angle) * s) * px;
      const ty = Math.round(Math.cos(angle) * s) * px;
      ctx.fillStyle = i % 2 === 0 ? '#fde047' : '#d8b4fe';
      ctx.fillRect(sx, sy, px, px);
      ctx.fillRect(sx + tx, sy + ty, px, px);
    } else if (Math.sin(t * 1.8 + i) > -0.45) {
      ctx.fillStyle = i % 5 === 0 ? '#d8b4fe' : '#e2e8f0';
      ctx.fillRect(sx, sy, px, px);
    }
  }

  drawSpriteSmooth(
    ctx,
    bhSprite,
    bhScreenX - (bhSpriteW * px) * 0.5,
    bhScreenY - (bhSpriteH * px) * 0.5,
    px
  );

  // Orbiting plasma knots
  const diskTilt = -0.19;
  const cosT = Math.cos(diskTilt);
  const sinT = Math.sin(diskTilt);
  for (let k = 0; k < 16; k++) {
    const orbitPhase = (t * (0.35 + (k % 3) * 0.08) + k * 0.41) % Math.PI;
    const rx = bhScreenR * (1.55 + (k % 4) * 0.4);
    const ry = rx * 0.135;
    const lx = Math.cos(orbitPhase) * rx;
    const ly = Math.sin(orbitPhase) * ry;
    const kx = Math.round(bhScreenX + lx * cosT - ly * sinT);
    const ky = Math.round(bhScreenY + lx * sinT + ly * cosT);
    ctx.fillStyle = orbitPhase > Math.PI * 0.5 ? '#fffbeb' : '#fb923c';
    ctx.fillRect(kx, ky, px * 2 * s, px * s);
  }

  ctx.restore();
}

// ============================================================================
// SCENERY 5 (Replaced): AMETHYST CRYSTAL GEODE CAVERN (HIGH-BIT PIXEL ART)
// ============================================================================

/**
 * Helper to draw a faceted multi-tone pixel-art hexagonal crystal spire onto a sprite/strip canvas.
 */
function drawPixelCrystalSpire(
  sCtx: CanvasRenderingContext2D,
  baseX: number,
  baseY: number,
  width: number,
  height: number,
  slantDx: number,
  pal: { dark: string; mid: string; bright: string; rim: string }
) {
  const tipH = Math.max(4, Math.round(height * 0.28));
  const halfW = Math.max(2, Math.round(width * 0.5));

  for (let r = 0; r < height; r++) {
    const y = baseY - height + r;
    const progress = r / Math.max(1, height);
    const cx = Math.round(baseX + (1 - progress) * slantDx);
    const curHalfW =
      r < tipH
        ? Math.max(1, Math.round((r / tipH) * halfW))
        : halfW;
    const xLeft = cx - curHalfW;
    const xRight = cx + curHalfW;
    const totalW = Math.max(1, xRight - xLeft + 1);
    const f1 = xLeft + Math.max(1, Math.round(totalW * 0.36));
    const f2 = xLeft + Math.max(1, Math.round(totalW * 0.72));

    // Left sunlit crystal facet
    sCtx.fillStyle = pal.bright;
    sCtx.fillRect(xLeft, y, Math.max(1, f1 - xLeft), 1);
    // Center core crystal facet
    sCtx.fillStyle = pal.mid;
    sCtx.fillRect(f1, y, Math.max(1, f2 - f1), 1);
    // Right shaded crystal facet
    sCtx.fillStyle = pal.dark;
    sCtx.fillRect(f2, y, Math.max(1, xRight - f2 + 1), 1);
    // Specular 1-texel crystal ridge highlight
    sCtx.fillStyle = pal.rim;
    sCtx.fillRect(xLeft, y, 1, 1);
    if (r >= tipH && (r & 1) === 0) {
      sCtx.fillRect(f1, y, 1, 1);
    }
  }
}

export function drawAbyssalTrenchBackdrop(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  nowMs: number,
  camX = 0,
  camY = 0,
  overridePx?: number
) {
  const px = resolveTexelScale(w, h, overridePx);
  const s = resolveArtScale(w, h, px);
  const pw = Math.max(60, Math.ceil(w / px));
  const ph = Math.max(36, Math.ceil(h / px));
  const t = nowMs * 0.001;

  ctx.save();
  ctx.imageSmoothingEnabled = false;

  const lakeY = Math.round(ph * 0.8);

  const staticLayer = getOrBuildStaticLayer('scenery_crystal_geode_hi', 'v5', pw, ph, (sCtx, sw, sh) => {
    const sLakeY = Math.round(sh * 0.8);
    drawDitheredSkyBands(
      sCtx,
      sw,
      sh,
      ['#080314', '#110626', '#1b0b3b', '#281154', '#381770', '#4c1d8f', '#6222a8', '#7928bd'],
      14,
      sLakeY
    );

    drawPixelDisc(sCtx, sw * 0.25, sh * 0.42, Math.round(Math.min(sw, sh) * 0.24), '#4c1d95', true);
    drawPixelDisc(sCtx, sw * 0.72, sh * 0.38, Math.round(Math.min(sw, sh) * 0.26), '#701a75', true);
    drawHorizonMistBand(sCtx, sw, Math.max(0, sLakeY - Math.round(sh * 0.08)), Math.round(sh * 0.08), '#9333ea');

    sCtx.fillStyle = '#190836';
    sCtx.fillRect(0, sLakeY, sw, sh - sLakeY);
    sCtx.fillStyle = '#e879f9';
    sCtx.fillRect(0, sLakeY, sw, s);
    sCtx.fillStyle = '#67e8f9';
    for (let x = 0; x < sw; x += 4 * s) {
      sCtx.fillRect(x, sLakeY + s, 2 * s, s);
    }
  });

  if (staticLayer) {
    ctx.drawImage(staticLayer, 0, 0, pw, ph, 0, 0, w, h);
  }

  const parFarScreenX = camX * 0.035;
  const parMidScreenX = camX * 0.075;
  const parCeilingScreenX = camX * 0.055;
  const parScreenY = Math.max(-10, Math.min(10, camY * 0.02));

  // 2. Far Parallax Cavern Rock Walls & Distant Amethyst Crystal Clusters
  const farH = Math.max(22, Math.round(ph * 0.48));
  const farGeodeStrip = getOrBuildPixelSprite(`geode_far_strip_v5_s${s}`, 260 * s, farH, (sCtx, sw, sh) => {
    drawPixelMountainPeak(sCtx, sw * 0.18, sh * 0.16, sh, sw * 0.2, sw * 0.2, '#2e1065', '#220b4d', '#150633', '#7e22ce', 0, 41);
    drawPixelMountainPeak(sCtx, sw * 0.52, sh * 0.08, sh, sw * 0.23, sw * 0.23, '#3b0764', '#290547', '#19032e', '#9333ea', 0, 42);
    drawPixelMountainPeak(sCtx, sw * 0.84, sh * 0.18, sh, sw * 0.18, sw * 0.18, '#2e1065', '#220b4d', '#150633', '#7e22ce', 0, 43);

    const farAmethyst = { dark: '#581c87', mid: '#7e22ce', bright: '#a855f7', rim: '#e9d5ff' };
    drawPixelCrystalSpire(sCtx, Math.round(sw * 0.32), sh, 10 * s, Math.round(sh * 0.72), -5 * s, farAmethyst);
    drawPixelCrystalSpire(sCtx, Math.round(sw * 0.36), sh, 8 * s, Math.round(sh * 0.55), 4 * s, farAmethyst);
    drawPixelCrystalSpire(sCtx, Math.round(sw * 0.68), sh, 11 * s, Math.round(sh * 0.76), 6 * s, farAmethyst);
  });
  drawTiledStripSmooth(ctx, farGeodeStrip, parFarScreenX, lakeY * px - farH * px - parScreenY * 0.4, w, px);

  // 3. Midground Colossal Geode Spires & Basal Crystal Shards
  const midH = Math.max(26, Math.round(ph * 0.54));
  const midGeodeStrip = getOrBuildPixelSprite(`geode_mid_strip_v5_s${s}`, 270 * s, midH, (sCtx, sw, sh) => {
    const amethystPal = { dark: '#6b21a8', mid: '#a21caf', bright: '#d946ef', rim: '#fae8ff' };
    const rosePal = { dark: '#9f1239', mid: '#e11d48', bright: '#fb7185', rim: '#ffe4e6' };
    const berylPal = { dark: '#155e75', mid: '#0891b2', bright: '#22d3ee', rim: '#ecfeff' };

    drawPixelMountainPeak(sCtx, sw * 0.18, sh * 0.56, sh, sw * 0.16, sw * 0.16, '#1e0b38', '#150729', '#0c031a', undefined, 0, 44);
    drawPixelMountainPeak(sCtx, sw * 0.51, sh * 0.5, sh, sw * 0.18, sw * 0.18, '#1e0b38', '#150729', '#0c031a', undefined, 0, 45);
    drawPixelMountainPeak(sCtx, sw * 0.84, sh * 0.54, sh, sw * 0.16, sw * 0.16, '#1e0b38', '#150729', '#0c031a', undefined, 0, 46);

    drawPixelCrystalSpire(sCtx, Math.round(sw * 0.14), sh, 10 * s, Math.round(sh * 0.64), -8 * s, amethystPal);
    drawPixelCrystalSpire(sCtx, Math.round(sw * 0.18), sh, 14 * s, Math.round(sh * 0.92), -2 * s, amethystPal);
    drawPixelCrystalSpire(sCtx, Math.round(sw * 0.22), sh, 9 * s, Math.round(sh * 0.58), 7 * s, amethystPal);
    drawPixelCrystalSpire(sCtx, Math.round(sw * 0.25), sh, 6 * s, Math.round(sh * 0.34), 5 * s, rosePal);

    drawPixelCrystalSpire(sCtx, Math.round(sw * 0.47), sh, 11 * s, Math.round(sh * 0.74), -7 * s, berylPal);
    drawPixelCrystalSpire(sCtx, Math.round(sw * 0.51), sh, 15 * s, Math.round(sh * 0.95), 3 * s, rosePal);
    drawPixelCrystalSpire(sCtx, Math.round(sw * 0.56), sh, 10 * s, Math.round(sh * 0.62), 9 * s, berylPal);
    drawPixelCrystalSpire(sCtx, Math.round(sw * 0.42), sh, 6 * s, Math.round(sh * 0.32), -4 * s, amethystPal);

    drawPixelCrystalSpire(sCtx, Math.round(sw * 0.8), sh, 13 * s, Math.round(sh * 0.84), -5 * s, amethystPal);
    drawPixelCrystalSpire(sCtx, Math.round(sw * 0.85), sh, 10 * s, Math.round(sh * 0.66), 6 * s, rosePal);
  });
  drawTiledStripSmooth(ctx, midGeodeStrip, parMidScreenX, lakeY * px - midH * px - parScreenY * 0.7, w, px);

  // 4. Organic Craggy Cavern Ceiling Stalactites & Hanging Crystals
  const ceilH = Math.max(14, Math.round(ph * 0.21));
  const ceilingStrip = getOrBuildPixelSprite(`geode_ceiling_strip_v5_s${s}`, 220 * s, ceilH, (sCtx, sw, sh) => {
    sCtx.fillStyle = '#080212';
    sCtx.fillRect(0, 0, sw, Math.max(4, 3 * s));
    const stalactites = [
      { x: sw * 0.12, w: 14 * s, h: Math.round(sh * 0.92), col: '#c026d3', hi: '#f0abfc' },
      { x: sw * 0.28, w: 9 * s, h: Math.round(sh * 0.58), col: '#31105e', hi: '#7e22ce' },
      { x: sw * 0.42, w: 11 * s, h: Math.round(sh * 0.72), col: '#0891b2', hi: '#67e8f9' },
      { x: sw * 0.62, w: 16 * s, h: Math.round(sh * 0.96), col: '#9333ea', hi: '#e879f9' },
      { x: sw * 0.79, w: 10 * s, h: Math.round(sh * 0.62), col: '#31105e', hi: '#7e22ce' },
      { x: sw * 0.91, w: 12 * s, h: Math.round(sh * 0.8), col: '#e11d48', hi: '#fda4af' },
    ];
    for (const st of stalactites) {
      for (let r = 0; r < st.h; r++) {
        const crag = Math.sin(r * 0.45) * s * 0.6;
        const curW = Math.max(1, Math.round((1 - r / st.h) * st.w + crag));
        const x0 = Math.round(st.x - curW * 0.5);
        sCtx.fillStyle = r < 4 * s ? '#150729' : st.col;
        sCtx.fillRect(x0, r, curW, 1);
        if (r >= 4 * s) {
          sCtx.fillStyle = st.hi;
          sCtx.fillRect(x0, r, Math.max(1, Math.round(s * 0.8)), 1);
        }
      }
    }
  });
  drawTiledStripSmooth(ctx, ceilingStrip, parCeilingScreenX, 0, w, px);

  // 5. Shimmering Reflections on Subterranean Mirror Lake
  const lakeScreenY = lakeY * px;
  const lakeScreenH = h - lakeScreenY;
  if (lakeScreenH > 0) {
    for (let r = 1; r < 11; r++) {
      const ry = lakeScreenY + Math.round((r / 11) * lakeScreenH);
      const waveShift = Math.sin(t * 2.2 + r * 0.9) * 10;
      const barW = Math.max(px * 4 * s, Math.round((22 - r * 1.4) * px * s));
      for (let c = 0; c < 6; c++) {
        const rx = wrapModFloat(c * (w / 5) + waveShift - parMidScreenX, w + barW) - barW * 0.5;
        ctx.fillStyle = c % 3 === 0 ? '#d946ef' : c % 3 === 1 ? '#38bdf8' : '#fb7185';
        ctx.fillRect(Math.round(rx), ry, barW, px * s);
      }
    }
  }

  // 6. Drifting Crystal Firefly Wisps
  const wispSpritePink = getOrBuildPixelSprite(`crystal_wisp_pink_v5_s${s}`, 5 * s, 5 * s, (sCtx) => {
    sCtx.fillStyle = '#d946ef';
    sCtx.fillRect(s, 0, 3 * s, 5 * s);
    sCtx.fillRect(0, s, 5 * s, 3 * s);
    sCtx.fillStyle = '#ffffff';
    sCtx.fillRect(2 * s, 2 * s, s, s);
  });
  const wispSpriteCyan = getOrBuildPixelSprite(`crystal_wisp_cyan_v5_s${s}`, 5 * s, 5 * s, (sCtx) => {
    sCtx.fillStyle = '#22d3ee';
    sCtx.fillRect(s, 0, 3 * s, 5 * s);
    sCtx.fillRect(0, s, 5 * s, 3 * s);
    sCtx.fillStyle = '#ffffff';
    sCtx.fillRect(2 * s, 2 * s, s, s);
  });

  for (let f = 0; f < 24; f++) {
    const fp = (t * (0.08 + (f % 4) * 0.025) + f * 0.21) % 1;
    const fx = wrapModFloat(
      (((f * 181 + 31) % 997) / 997) * w + Math.sin(t * 1.6 + f * 1.3) * 18 - parMidScreenX * 0.6,
      w
    );
    const fy = lakeScreenY - fp * (lakeScreenY * 0.85);
    if (f % 3 === 0) {
      drawSpriteSmooth(ctx, f % 2 === 0 ? wispSpritePink : wispSpriteCyan, fx, fy, px);
    } else {
      ctx.fillStyle = f % 2 === 0 ? '#f0abfc' : '#67e8f9';
      ctx.fillRect(Math.round(fx), Math.round(fy), px * s, px * s);
    }
  }

  ctx.restore();
}

// ============================================================================
// SCENERY 6 (Replaced): CRIMSON BLOOD-MOON ECLIPSE (HIGH-BIT PIXEL ART)
// ============================================================================

export function drawCyberSynthGridBackdrop(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  nowMs: number,
  camX = 0,
  camY = 0,
  overridePx?: number
) {
  const px = resolveTexelScale(w, h, overridePx);
  const s = resolveArtScale(w, h, px);
  const pw = Math.max(60, Math.ceil(w / px));
  const ph = Math.max(36, Math.ceil(h / px));
  const t = nowMs * 0.001;

  ctx.save();
  ctx.imageSmoothingEnabled = false;

  const staticLayer = getOrBuildStaticLayer('scenery_crimson_eclipse_hi', 'v5', pw, ph, (sCtx, sw, sh) => {
    drawDitheredSkyBands(
      sCtx,
      sw,
      sh,
      ['#070104', '#120208', '#1f040e', '#330715', '#4c0a1d', '#6b0f26', '#8f1430', '#b81d3d', '#e11d48'],
      14
    );
    drawHorizonMistBand(sCtx, sw, Math.round(sh * 0.54), Math.max(8, Math.round(sh * 0.14)), '#be123c');
  });

  if (staticLayer) {
    ctx.drawImage(staticLayer, 0, 0, pw, ph, 0, 0, w, h);
  }

  const parMoonX = Math.max(-24, Math.min(24, camX * 0.03));
  const parFarScreenX = camX * 0.045;
  const parObeliskScreenX = camX * 0.065;
  const parMidScreenX = camX * 0.09;
  const parScreenY = Math.max(-10, Math.min(10, camY * 0.02));

  // 2. High-Bit Colossal Eclipsed Blood Moon Sprite
  const moonR = Math.max(18, Math.round(Math.min(pw, ph) * 0.175));
  const moonSpriteSz = Math.round(moonR * 3.2);
  const bloodMoonSprite = getOrBuildPixelSprite(`blood_moon_eclipse_v5_${moonR}_s${s}`, moonSpriteSz, moonSpriteSz, (sCtx, sw, sh) => {
    const cx = Math.round(sw * 0.5);
    const cy = Math.round(sh * 0.5);

    drawPixelDisc(sCtx, cx, cy, Math.round(moonR * 1.48), '#881337', true);
    drawPixelDisc(sCtx, cx, cy, Math.round(moonR * 1.26), '#be123c', true);
    drawPixelDisc(sCtx, cx, cy, Math.round(moonR * 1.12), '#f43f5e', true);

    drawPixelDisc(sCtx, cx, cy, moonR, '#9f1239');
    drawPixelDisc(sCtx, cx - 2 * s, cy - 2 * s, Math.round(moonR * 0.88), '#e11d48');
    drawPixelDisc(sCtx, cx - Math.round(moonR * 0.35), cy - Math.round(moonR * 0.2), Math.max(3, Math.round(moonR * 0.22)), '#881337', true);
    drawPixelDisc(sCtx, cx - Math.round(moonR * 0.15), cy + Math.round(moonR * 0.32), Math.max(2, Math.round(moonR * 0.16)), '#881337', true);

    const shadowX = cx + Math.round(moonR * 0.14);
    const shadowY = cy - Math.round(moonR * 0.08);
    drawPixelDisc(sCtx, shadowX, shadowY, Math.round(moonR * 0.86), '#090104');

    drawPixelRing(sCtx, cx, cy, moonR + s, moonR + s, Math.max(2, s + 1), '#fda4af', 0, 0, Math.PI * 2);
    drawPixelRing(sCtx, cx, cy, moonR, moonR, s, '#fff1f2', 0, Math.PI * 0.55, Math.PI * 1.25);

    const flareX = cx - Math.round(moonR * 0.72);
    const flareY = cy + Math.round(moonR * 0.68);
    drawPixelDisc(sCtx, flareX, flareY, 4 * s, '#fecdd3', true);
    sCtx.fillStyle = '#ffffff';
    sCtx.fillRect(flareX - 5 * s, flareY, 11 * s, s);
    sCtx.fillRect(flareX, flareY - 5 * s, s, 11 * s);
    sCtx.fillRect(flareX - s, flareY - s, 3 * s, 3 * s);
  });

  const moonScreenX = w * 0.52 - parMoonX;
  const moonScreenY = h * 0.31 - parScreenY * 0.4;
  const moonScreenR = moonR * px;
  for (let p = 0; p < 16; p++) {
    const angle = (p * Math.PI * 2) / 16 + t * 0.08;
    const reach = moonScreenR * (1.14 + 0.16 * (0.5 + 0.5 * Math.sin(t * 2.4 + p * 1.7)));
    const fx = Math.round(moonScreenX + Math.cos(angle) * reach);
    const fy = Math.round(moonScreenY + Math.sin(angle) * reach);
    ctx.fillStyle = p % 2 === 0 ? '#fb7185' : '#fda4af';
    ctx.fillRect(fx, fy, px * 2 * s, px * 2 * s);
  }

  drawSpriteSmooth(
    ctx,
    bloodMoonSprite,
    moonScreenX - (moonSpriteSz * px) * 0.5,
    moonScreenY - (moonSpriteSz * px) * 0.5,
    px
  );

  // 3. Far Parallax Jagged Gothic Ridges
  const farH = Math.max(20, Math.round(ph * 0.45));
  const farMonolithStrip = getOrBuildPixelSprite(`eclipse_far_monoliths_v5_s${s}`, 250 * s, farH, (sCtx, sw, sh) => {
    drawPixelMountainPeak(sCtx, sw * 0.18, sh * 0.16, sh, sw * 0.2, sw * 0.2, '#2b0610', '#1c030a', '#110206', '#9f1239', 0, 51);
    drawPixelMountainPeak(sCtx, sw * 0.53, sh * 0.07, sh, sw * 0.22, sw * 0.22, '#330713', '#21040c', '#120206', '#be123c', 0, 52);
    drawPixelMountainPeak(sCtx, sw * 0.85, sh * 0.2, sh, sw * 0.17, sw * 0.17, '#2b0610', '#1c030a', '#110206', '#9f1239', 0, 53);
  });
  drawTiledStripSmooth(ctx, farMonolithStrip, parFarScreenX, h * 0.56 - parScreenY * 0.5, w, px);

  // 4. Floating Runic Obelisk Sprites
  const obeliskSprite = getOrBuildPixelSprite(`eclipse_floating_obelisk_v5_s${s}`, 18 * s, 38 * s, (sCtx) => {
    drawPixelMountainPeak(sCtx, 9 * s, 0, 7 * s, 5 * s, 5 * s, '#27272a', '#18181b', '#09090b', '#fb7185', 0);
    sCtx.fillStyle = '#18181b';
    sCtx.fillRect(4 * s, 7 * s, 10 * s, 18 * s);
    sCtx.fillStyle = '#27272a';
    sCtx.fillRect(4 * s, 7 * s, 3 * s, 18 * s);
    sCtx.fillStyle = '#f43f5e';
    sCtx.fillRect(4 * s, 7 * s, s, 18 * s);
    sCtx.fillStyle = '#18181b';
    sCtx.fillRect(5 * s, 25 * s, 8 * s, 3 * s);
    sCtx.fillRect(7 * s, 28 * s, 4 * s, 3 * s);
    sCtx.fillRect(6 * s, 33 * s, 2 * s, 2 * s);
    sCtx.fillRect(10 * s, 35 * s, 2 * s, 2 * s);
    sCtx.fillStyle = '#fb7185';
    sCtx.fillRect(8 * s, 10 * s, 2 * s, 3 * s);
    sCtx.fillRect(7 * s, 15 * s, 4 * s, s);
    sCtx.fillRect(8 * s, 16 * s, 2 * s, 3 * s);
    sCtx.fillRect(8 * s, 21 * s, 2 * s, 2 * s);
    sCtx.fillStyle = '#fff1f2';
    sCtx.fillRect(8 * s, 11 * s, s, s);
    sCtx.fillRect(8 * s, 17 * s, s, s);
  });

  const obeliskSpan = w + 180;
  for (let b = 0; b < 5; b++) {
    const ox = wrapModFloat(b * (obeliskSpan / 5) - parObeliskScreenX, obeliskSpan) - 90;
    const oy = h * (0.28 + (b % 3) * 0.11) + Math.sin(t * 1.35 + b * 1.6) * 8 - parScreenY * 0.6;
    drawSpriteSmooth(ctx, obeliskSprite, ox, oy, px);
  }

  // 5. Midground Ruined Gothic Sanctum Arches & Spires
  const midH = Math.max(22, Math.round(ph * 0.36));
  const midSanctumStrip = getOrBuildPixelSprite(`eclipse_mid_sanctum_v5_s${s}`, 240 * s, midH, (sCtx, sw, sh) => {
    drawPixelMountainPeak(sCtx, sw * 0.17, sh * 0.44, sh, sw * 0.19, sw * 0.19, '#170308', '#0f0205', '#080103', '#e11d48', 0, 54);
    drawPixelMountainPeak(sCtx, sw * 0.53, sh * 0.4, sh, sw * 0.22, sw * 0.22, '#170308', '#0f0205', '#080103', '#e11d48', 0, 55);
    drawPixelMountainPeak(sCtx, sw * 0.87, sh * 0.46, sh, sw * 0.17, sw * 0.17, '#170308', '#0f0205', '#080103', '#e11d48', 0, 56);

    const spires = [26 * s, 56 * s, 114 * s, 144 * s, 200 * s];
    for (let i = 0; i < spires.length; i++) {
      const sx0 = spires[i];
      const topY = (2 + (i % 2) * 5) * s;
      sCtx.fillStyle = '#090204';
      sCtx.fillRect(sx0, topY + 5 * s, 7 * s, sh - topY - 5 * s);
      drawPixelMountainPeak(sCtx, sx0 + Math.round(3.5 * s), topY, topY + 6 * s, 4 * s, 4 * s, '#18181b', '#090204', '#090204', '#f43f5e', 0);
      sCtx.fillStyle = '#e11d48';
      sCtx.fillRect(sx0, topY + 5 * s, s, sh - topY - 5 * s);
      sCtx.fillStyle = '#fb7185';
      sCtx.fillRect(sx0 + 3 * s, topY + 9 * s, s, 5 * s);
    }
    sCtx.fillStyle = '#090204';
    sCtx.fillRect(121 * s, 12 * s, 23 * s, 4 * s);
    sCtx.fillStyle = '#f43f5e';
    sCtx.fillRect(121 * s, 12 * s, 23 * s, s);
  });
  drawTiledStripSmooth(ctx, midSanctumStrip, parMidScreenX, h * 0.65 - parScreenY, w, px);

  // 6. Sculpted Scarlet Mist Banks & Rising Embers
  const mistSpan = w + 180;
  for (let m = 0; m < 5; m++) {
    const mistSprite = getPixelCloudSprite(m, '#fda4af', '#e11d48', '#881337', '#4c0519', s);
    const mx = wrapModFloat(m * (mistSpan / 5) + t * (12 + (m % 2) * 4) - parMidScreenX * 0.7, mistSpan) - 90;
    const my = h * (0.75 + (m % 2) * 0.07);
    drawSpriteSmooth(ctx, mistSprite, mx, my, px);
  }

  for (let e = 0; e < 24; e++) {
    const ep = (t * (0.14 + (e % 4) * 0.04) + e * 0.23) % 1;
    const ex = wrapModFloat(
      (((e * 193 + 57) % 997) / 997) * w + Math.sin(t * 1.9 + e) * 14 - parMidScreenX,
      w
    );
    const ey = h - ep * (h * 0.78);
    ctx.fillStyle = e % 3 === 0 ? '#fff1f2' : '#fb7185';
    ctx.fillRect(Math.round(ex), Math.round(ey), px * s, px * s);
  }

  ctx.restore();
}

// ============================================================================
// SCENERY 7: SPIRIT BLOSSOM TWILIGHT VALLEY (CRISP PIXEL ART)
// ============================================================================

function drawPixelPagoda(
  sCtx: CanvasRenderingContext2D,
  centerX: number,
  baseY: number,
  tiers = 3,
  s = 1
) {
  let curY = baseY;
  for (let tier = 0; tier < tiers; tier++) {
    const bodyW = (14 - tier * 3) * s;
    const bodyH = 5 * s;
    const roofW = bodyW + 8 * s;
    const bx = centerX - Math.floor(bodyW * 0.5);
    const rx = centerX - Math.floor(roofW * 0.5);

    sCtx.fillStyle = '#0f172a';
    sCtx.fillRect(bx, curY - bodyH, bodyW, bodyH);
    sCtx.fillStyle = '#fbbf24';
    sCtx.fillRect(centerX - 2 * s, curY - bodyH + s, 2 * s, 3 * s);
    sCtx.fillRect(centerX + s, curY - bodyH + s, 2 * s, 3 * s);
    sCtx.fillStyle = '#fef08a';
    sCtx.fillRect(centerX - s, curY - bodyH + 2 * s, s, s);

    const roofY = curY - bodyH - 2 * s;
    sCtx.fillStyle = '#1e1b4b';
    sCtx.fillRect(rx + s, roofY + s, roofW - 2 * s, 2 * s);
    sCtx.fillRect(rx + 3 * s, roofY, roofW - 6 * s, s);
    sCtx.fillStyle = '#f472b6';
    sCtx.fillRect(rx, roofY, 2 * s, s);
    sCtx.fillRect(rx + roofW - 2 * s, roofY, 2 * s, s);
    sCtx.fillRect(rx + 3 * s, roofY, roofW - 6 * s, s);
    sCtx.fillStyle = '#fb923c';
    sCtx.fillRect(rx + s, roofY + 2 * s, s, 2 * s);
    sCtx.fillRect(rx + roofW - 2 * s, roofY + 2 * s, s, 2 * s);

    curY = roofY;
  }
  sCtx.fillStyle = '#fde047';
  sCtx.fillRect(centerX, curY - 5 * s, s, 5 * s);
  sCtx.fillRect(centerX - s, curY - 3 * s, 3 * s, s);
}

function drawPixelSakuraTree(
  sCtx: CanvasRenderingContext2D,
  trunkX: number,
  baseY: number,
  scale = 1
) {
  const th = Math.round(14 * scale);
  const tw = Math.max(2, Math.round(4 * scale * 0.65));
  sCtx.fillStyle = '#2e1018';
  sCtx.fillRect(trunkX - Math.floor(tw * 0.5), baseY - th, tw, th);
  sCtx.fillStyle = '#4c1d28';
  sCtx.fillRect(trunkX - Math.floor(tw * 0.5), baseY - th, Math.max(1, Math.round(scale)), th);
  drawPixelLine(sCtx, trunkX, baseY - Math.round(th * 0.65), trunkX - Math.round(10 * scale), baseY - th - Math.round(2 * scale), '#2e1018', Math.max(1, Math.round(1.6 * scale)));
  drawPixelLine(sCtx, trunkX, baseY - Math.round(th * 0.75), trunkX + Math.round(10 * scale), baseY - th - Math.round(3 * scale), '#2e1018', Math.max(1, Math.round(1.6 * scale)));

  const blobs = [
    { dx: 0, dy: -th - Math.round(6 * scale), r: Math.round(10 * scale) },
    { dx: -Math.round(10 * scale), dy: -th - Math.round(2 * scale), r: Math.round(8 * scale) },
    { dx: Math.round(10 * scale), dy: -th - Math.round(3 * scale), r: Math.round(8 * scale) },
    { dx: -Math.round(5 * scale), dy: -th - Math.round(10 * scale), r: Math.round(7 * scale) },
    { dx: Math.round(6 * scale), dy: -th - Math.round(9 * scale), r: Math.round(7 * scale) },
  ];
  for (const b of blobs) {
    drawPixelDisc(sCtx, trunkX + b.dx, baseY + b.dy + Math.round(2 * scale), b.r, '#be185d', true);
  }
  for (const b of blobs) {
    drawPixelDisc(sCtx, trunkX + b.dx, baseY + b.dy, b.r, '#ec4899', true);
  }
  for (const b of blobs) {
    drawPixelDisc(sCtx, trunkX + b.dx - Math.round(scale), baseY + b.dy - Math.round(scale), Math.max(2, Math.round(b.r * 0.72)), '#f472b6', true);
  }
  for (const b of blobs) {
    drawPixelDisc(sCtx, trunkX + b.dx - Math.round(scale), baseY + b.dy - Math.round(2 * scale), Math.max(1, Math.round(b.r * 0.42)), '#fce7f3');
  }
}

export function drawCelestialSanctuaryBackdrop(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  nowMs: number,
  camX = 0,
  camY = 0,
  overridePx?: number
) {
  const px = resolveTexelScale(w, h, overridePx);
  const s = resolveArtScale(w, h, px);
  const pw = Math.max(60, Math.ceil(w / px));
  const ph = Math.max(36, Math.ceil(h / px));
  const t = nowMs * 0.001;

  ctx.save();
  ctx.imageSmoothingEnabled = false;

  const staticLayer = getOrBuildStaticLayer('scenery_spirit_blossom_hi', 'v5', pw, ph, (sCtx, sw, sh) => {
    drawDitheredSkyBands(
      sCtx,
      sw,
      sh,
      ['#0c0a24', '#17143b', '#261e57', '#3d2970', '#5c3482', '#82408c', '#ad5191', '#d66d8e', '#f4978e', '#fbcfe8'],
      14
    );

    const mx = Math.round(sw * 0.76);
    const my = Math.round(sh * 0.22);
    const mr = Math.max(11, Math.round(Math.min(sw, sh) * 0.095));
    drawPixelDisc(sCtx, mx, my, mr + 5 * s, '#701a75', true);
    drawPixelDisc(sCtx, mx, my, mr, '#fef9c3');
    drawPixelDisc(sCtx, mx - s, my - s, Math.max(2, mr - 2 * s), '#ffffff');
    drawPixelDisc(sCtx, mx - Math.round(mr * 0.38), my - Math.round(mr * 0.22), Math.round(mr * 0.85), '#261e57');
    drawHorizonMistBand(sCtx, sw, Math.round(sh * 0.52), Math.max(8, Math.round(sh * 0.14)), '#f4978e');
  });

  if (staticLayer) {
    ctx.drawImage(staticLayer, 0, 0, pw, ph, 0, 0, w, h);
  }

  const parStarX = camX * 0.02;
  const parFarScreenX = camX * 0.04;
  const parMidScreenX = camX * 0.085;
  const parScreenY = Math.max(-12, Math.min(12, camY * 0.02));

  // 2. Twinkling Constellations
  for (let st = 0; st < 62; st++) {
    const sx = Math.round(wrapModFloat((((st * 211 + 19) % 1009) / 1009) * w - parStarX, w));
    const sy = Math.round((((st * 331 + 29) % 997) / 997) * (h * 0.55));
    const pulse = 0.5 + 0.5 * Math.sin(t * 2.1 + st * 1.4);
    if (pulse < 0.3) continue;
    ctx.fillStyle = st % 3 === 0 ? '#fbcfe8' : st % 2 === 0 ? '#fef08a' : '#ffffff';
    ctx.fillRect(sx, sy, px, px);
  }

  // 3. Far Misty Karst Mountain Spires
  const farH = Math.max(22, Math.round(ph * 0.52));
  const farKarstStrip = getOrBuildPixelSprite(`spirit_far_karsts_v5_s${s}`, 260 * s, farH, (sCtx, sw, sh) => {
    drawPixelMountainPeak(sCtx, sw * 0.18, sh * 0.14, sh, sw * 0.15, sw * 0.16, '#3b2d66', '#2e2252', '#21183d', '#c084fc', 0, 61);
    drawPixelMountainPeak(sCtx, sw * 0.49, sh * 0.06, sh, sw * 0.17, sw * 0.18, '#433273', '#34265c', '#251a45', '#f472b6', 0, 62);
    drawPixelMountainPeak(sCtx, sw * 0.8, sh * 0.16, sh, sw * 0.16, sw * 0.15, '#3b2d66', '#2e2252', '#21183d', '#c084fc', 0, 63);
    drawPixelPagoda(sCtx, Math.round(sw * 0.49), Math.round(sh * 0.12), 2, s);
  });
  drawTiledStripSmooth(ctx, farKarstStrip, parFarScreenX, h * 0.5 - parScreenY * 0.4, w, px);

  // 4. Midground Mountain Crags with Pagodas & Spirit Sakura Trees
  const midH = Math.max(28, Math.round(ph * 0.55));
  const midValleyStrip = getOrBuildPixelSprite(`spirit_mid_valley_v5_s${s}`, 280 * s, midH, (sCtx, sw, sh) => {
    drawPixelMountainPeak(sCtx, sw * 0.19, sh * 0.48, sh, sw * 0.19, sw * 0.18, '#251c47', '#1a1336', '#100b24', '#ec4899', 0, 64);
    drawPixelMountainPeak(sCtx, sw * 0.54, sh * 0.42, sh, sw * 0.2, sw * 0.2, '#2a1f4f', '#1d153b', '#120c29', '#f472b6', 0, 65);
    drawPixelMountainPeak(sCtx, sw * 0.86, sh * 0.5, sh, sw * 0.16, sw * 0.16, '#251c47', '#1a1336', '#100b24', '#ec4899', 0, 66);

    drawPixelSakuraTree(sCtx, Math.round(sw * 0.135), Math.round(sh * 0.54), 1.15 * s);
    drawPixelPagoda(sCtx, Math.round(sw * 0.235), Math.round(sh * 0.54), 3, s);

    drawPixelPagoda(sCtx, Math.round(sw * 0.514), Math.round(sh * 0.46), 3, s);
    drawPixelSakuraTree(sCtx, Math.round(sw * 0.6), Math.round(sh * 0.5), 1.25 * s);

    drawPixelSakuraTree(sCtx, Math.round(sw * 0.84), Math.round(sh * 0.54), 1.0 * s);
  });
  drawTiledStripSmooth(ctx, midValleyStrip, parMidScreenX, h * 0.48 - parScreenY * 0.8, w, px);

  // 5. Ascending Sky-Lanterns
  const lanternSprite = getOrBuildPixelSprite(`spirit_sky_lantern_v5_s${s}`, 9 * s, 12 * s, (sCtx) => {
    drawPixelDisc(sCtx, 4 * s, 5 * s, 4 * s, '#be185d', true);
    sCtx.fillStyle = '#ea580c';
    sCtx.fillRect(2 * s, 2 * s, 5 * s, 6 * s);
    sCtx.fillStyle = '#fbbf24';
    sCtx.fillRect(3 * s, 3 * s, 3 * s, 4 * s);
    sCtx.fillStyle = '#fffbeb';
    sCtx.fillRect(4 * s, 4 * s, s, 2 * s);
    sCtx.fillStyle = '#451a03';
    sCtx.fillRect(3 * s, s, 3 * s, s);
    sCtx.fillRect(3 * s, 8 * s, 3 * s, s);
    sCtx.fillStyle = '#f43f5e';
    sCtx.fillRect(4 * s, 9 * s, s, 2 * s);
  });

  const lanternSpan = w + 120;
  for (let l = 0; l < 11; l++) {
    const lp = (t * (0.045 + (l % 4) * 0.015) + l * 0.19) % 1;
    const lx = wrapModFloat(
      (((l * 179 + 43) % 997) / 997) * lanternSpan + Math.sin(t * 0.9 + l * 1.5) * 16 - parMidScreenX * 0.55,
      lanternSpan
    ) - 60;
    const ly = h * 0.88 - lp * (h * 0.78);
    drawSpriteSmooth(ctx, lanternSprite, lx, ly, px);
  }

  // 6. Swirling Sakura Petals
  const petalSprite1 = getOrBuildPixelSprite(`sakura_petal_1_v5_s${s}`, 3 * s, 2 * s, (sCtx) => {
    sCtx.fillStyle = '#fbcfe8';
    sCtx.fillRect(0, 0, 2 * s, s);
    sCtx.fillStyle = '#f472b6';
    sCtx.fillRect(s, s, 2 * s, s);
  });
  const petalSprite2 = getOrBuildPixelSprite(`sakura_petal_2_v5_s${s}`, 2 * s, 3 * s, (sCtx) => {
    sCtx.fillStyle = '#ffffff';
    sCtx.fillRect(0, 0, s, 2 * s);
    sCtx.fillStyle = '#f472b6';
    sCtx.fillRect(s, s, s, 2 * s);
  });

  const petalSpanW = w + 100;
  const petalSpanH = h + 60;
  for (let p = 0; p < 34; p++) {
    const phase = (t * (0.06 + (p % 5) * 0.018) + p * 0.137) % 1;
    const pxPos = wrapModFloat(
      (((p * 223 + 61) % 997) / 997) * petalSpanW + t * (18 + (p % 3) * 7) + Math.sin(t * 2.1 + p) * 14 - parMidScreenX * 0.8,
      petalSpanW
    ) - 50;
    const pyPos = -30 + phase * petalSpanH + Math.cos(t * 1.7 + p) * 8;
    const flutter = Math.sin(t * 4.2 + p * 1.9) > 0 ? petalSprite1 : petalSprite2;
    drawSpriteSmooth(ctx, flutter, pxPos, pyPos, px);
  }

  ctx.restore();
}

const SCENERY_BACKDROP_HELPERS: SceneryBackdropHelpers = {
  resolveTexelScale,
  resolveArtScale,
  getOrBuildStaticLayer,
  getOrBuildPixelSprite,
  drawDitheredSkyBands,
  drawPixelDisc,
  drawPixelRing,
  drawPixelLine,
  drawPixelMountainPeak,
  drawHorizonMistBand,
  drawConiferTreelineStrip,
  getPixelCloudSprite,
  drawSpriteSmooth,
  drawTiledStripSmooth,
  wrapModFloat,
};

/**
 * Unified dispatcher used by both the World Canvas and the Scenic Modulator Live Pixel-Art Preview.
 */
export function drawSceneryThemeBackdrop(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  nowMs: number,
  theme: WorldSceneryTheme,
  camX = 0,
  camY = 0,
  overridePx?: number
) {
  if (theme === 'aurora_horizon') {
    drawAuroraHorizonBackdrop(ctx, w, h, nowMs, camX, camY, overridePx, SCENERY_BACKDROP_HELPERS);
  } else if (theme === 'solar_flare') {
    drawSolarFlareBackdrop(ctx, w, h, nowMs, camX, camY, overridePx, SCENERY_BACKDROP_HELPERS);
  } else if (theme === 'nebula_drift') {
    drawNebulaDriftBackdrop(ctx, w, h, nowMs, camX, camY, overridePx, SCENERY_BACKDROP_HELPERS);
  } else if (theme === 'frozen_expanse') {
    drawFrozenExpanseBackdrop(ctx, w, h, nowMs, camX, camY, overridePx, SCENERY_BACKDROP_HELPERS);
  } else if (theme === 'autumn_valley') {
    drawAutumnValleyBackdrop(ctx, w, h, nowMs, camX, camY, overridePx, SCENERY_BACKDROP_HELPERS);
  } else if (theme === 'cherry_blossom') {
    drawCherryBlossomBackdrop(ctx, w, h, nowMs, camX, camY, overridePx, SCENERY_BACKDROP_HELPERS);
  } else if (theme === 'industrial_skyline') {
    drawIndustrialSkylineBackdrop(ctx, w, h, nowMs, camX, camY, overridePx, SCENERY_BACKDROP_HELPERS);
  } else if (theme === 'radiation_zone') {
    drawRadiationZoneBackdrop(ctx, w, h, nowMs, camX, camY, overridePx, SCENERY_BACKDROP_HELPERS);
  } else if (theme === 'red_giant_dyson_sphere') {
    drawRedGiantDysonSphereBackdrop(ctx, w, h, nowMs, camX, camY, overridePx, SCENERY_BACKDROP_HELPERS);
  } else if (theme === 'deep_space_station') {
    drawDeepSpaceStationBackdrop(ctx, w, h, nowMs, camX, camY, overridePx);
  } else if (theme === 'apocalyptic_asteroid_rain') {
    drawApocalypticAsteroidRainBackdrop(ctx, w, h, nowMs, camX, camY, overridePx);
  } else if (theme === 'event_horizon') {
    drawEventHorizonBackdrop(ctx, w, h, nowMs, camX, camY, overridePx);
  } else if (theme === 'abyssal_bioluminescent_trench') {
    drawAbyssalTrenchBackdrop(ctx, w, h, nowMs, camX, camY, overridePx);
  } else if (theme === 'cyber_synth_grid') {
    drawCyberSynthGridBackdrop(ctx, w, h, nowMs, camX, camY, overridePx);
  } else if (theme === 'celestial_divinium_sanctuary') {
    drawCelestialSanctuaryBackdrop(ctx, w, h, nowMs, camX, camY, overridePx);
  } else {
    drawBaselineBiomeBackdrop(ctx, w, h, nowMs, 'temperate', 'standard', camX, camY, overridePx);
  }
}

/**
 * Lush In-Depth World Atmospheric Layers & Multi-Layer Parallax Particle System
 * Adds volumetric sunbeams, 3-depth parallax drifting aether dust, glowing stardust sparkles,
 * wind breeze simulation, and smooth atmospheric vignette.
 */
export function drawLushWorldAtmosphereAndParticles(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  nowMs: number,
  camX: number,
  camY: number,
  theme: WorldSceneryTheme
) {
  ctx.save();
  const t = nowMs * 0.001;
  const px = resolveTexelScale(w, h);

  // 1. Volumetric Light Rays / Sunbeams
  ctx.save();
  ctx.globalCompositeOperation = 'screen';
  const beamCount = 4;
  for (let b = 0; b < beamCount; b++) {
    const beamAngle = 0.22 + Math.sin(t * 0.25 + b * 1.5) * 0.07;
    const beamX = (b * (w / beamCount) + Math.sin(t * 0.18 + b) * 140) % (w + 220) - 110;
    const grad = ctx.createLinearGradient(beamX, 0, beamX + Math.tan(beamAngle) * h, h);
    grad.addColorStop(0, 'rgba(165, 243, 252, 0.14)');
    grad.addColorStop(0.5, 'rgba(56, 189, 248, 0.07)');
    grad.addColorStop(1, 'rgba(14, 116, 144, 0.0)');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.moveTo(beamX, 0);
    ctx.lineTo(beamX + 150, 0);
    ctx.lineTo(beamX + Math.tan(beamAngle) * h + 240, h);
    ctx.lineTo(beamX + Math.tan(beamAngle) * h - 50, h);
    ctx.closePath();
    ctx.fill();
  }
  ctx.restore();

  // 2. Multi-Layer Parallax Drifting Dust & Sparkles with Wind Breeze
  const windX = Math.sin(t * 0.55) * 20 + Math.cos(t * 0.22) * 10;
  const windY = Math.cos(t * 0.35) * 5;

  const dustSprite1 = getOrBuildPixelSprite('lush_dust_1', 2, 2, (sCtx) => {
    sCtx.fillStyle = 'rgba(224, 242, 254, 0.9)';
    sCtx.fillRect(0, 0, 2, 2);
  });
  const dustSprite2 = getOrBuildPixelSprite('lush_sparkle_2', 3, 3, (sCtx) => {
    sCtx.fillStyle = '#ffffff';
    sCtx.fillRect(1, 0, 1, 3);
    sCtx.fillRect(0, 1, 3, 1);
    sCtx.fillStyle = '#7dd3fc';
    sCtx.fillRect(1, 1, 1, 1);
  });

  const particleCount = 56;
  const spanW = w + 140;
  const spanH = h + 100;

  for (let i = 0; i < particleCount; i++) {
    const depth = (i % 3) + 1; // 1: far background, 2: midground, 3: foreground
    const speedFactor = depth * 0.42;
    const pSeed = i * 137.5;
    
    const xPos = wrapModFloat(
      (((pSeed * 93.1 + 17) % 997) / 997) * spanW + t * (14 * speedFactor + windX * depth * 0.22) - (camX * 0.15 * depth),
      spanW
    ) - 70;
    const yPos = wrapModFloat(
      (((pSeed * 53.7 + 41) % 883) / 883) * spanH + Math.sin(t * 0.75 + pSeed) * 16 + windY * depth - (camY * 0.1 * depth),
      spanH
    ) - 50;

    const isSparkle = i % 4 === 0;
    const spriteToDraw = isSparkle ? dustSprite2 : dustSprite1;
    const alpha = 0.28 + (Math.sin(t * 3.2 + pSeed) * 0.5 + 0.5) * 0.65;

    ctx.save();
    ctx.globalAlpha = alpha * (depth === 3 ? 0.95 : depth === 2 ? 0.7 : 0.45);
    if (isSparkle) {
      ctx.imageSmoothingEnabled = true;
      ctx.imageSmoothingQuality = 'high';
    }
    drawSpriteSmooth(ctx, spriteToDraw, xPos, yPos, px);
    ctx.restore();
  }

  // 3. Atmospheric Edge Vignette & Specular Rim Beams
  const vignette = ctx.createRadialGradient(w * 0.5, h * 0.5, h * 0.25, w * 0.5, h * 0.5, h * 0.9);
  vignette.addColorStop(0, 'rgba(14, 116, 144, 0.0)');
  vignette.addColorStop(0.68, 'rgba(8, 47, 73, 0.18)');
  vignette.addColorStop(1, 'rgba(2, 6, 23, 0.5)');
  ctx.fillStyle = vignette;
  ctx.fillRect(0, 0, w, h);

  ctx.restore();
}

