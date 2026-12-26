import { TILE_SIZE } from '@data/constants/index.ts';
import { ITEM_IDS } from '@data/items/index.ts';
import type { WorldState } from '@bridge/sharedContracts.ts';

export interface FluidOverlayPassParams {
  ctx: CanvasRenderingContext2D;
  world: WorldState;
  ww: number;
  wh: number;
  tx0: number;
  tx1: number;
  ty0: number;
  ty1: number;
  cx: number;
  cy: number;
  nowMs: number;
  fishingMacroZoomMultiplier: number;
}

/**
 * Pass 7a — Front-Layer Passable Translucent Water (Shallow, Ocean, Darkdepth) & Acid Blocks
 * Rendered in front of players with 8-neighbor & 4-corner seamless merging (zero corner gaps),
 * animated internal caustics, and exposed surface meniscus foam.
 */
export function renderFluidOverlayPass(params: FluidOverlayPassParams): void {
  const { ctx, world, ww, wh, tx0, tx1, ty0, ty1, cx, cy, nowMs, fishingMacroZoomMultiplier } = params;

  const getFluidKindAt = (qtx: number, qty: number): 0 | 1 | 2 | 3 | 4 => {
    if (qtx < 0 || qtx >= ww || qty < 0 || qty >= wh) return 0;
    const qIdx = qty * ww + qtx;
    const qFg = world.fg[qIdx];
    if (qFg === ITEM_IDS.WATER_SOURCE) return 1;
    if (qFg === ITEM_IDS.ACID_SOURCE) return 2;
    if (qFg === ITEM_IDS.OCEAN_WATER) return 3;
    if (qFg === ITEM_IDS.DARKDEPTH_WATER) return 4;
    const qTyp = world.fluidType?.[qIdx] ?? 0;
    const qLvl = world.fluidLevel?.[qIdx] ?? 0;
    if (qLvl > 0 && (qTyp === 1 || qTyp === 2 || qTyp === 3 || qTyp === 4)) {
      return qTyp as 1 | 2 | 3 | 4;
    }
    return 0;
  };

  ctx.save();
  for (let ty = ty0; ty <= ty1; ty++) {
    for (let tx = tx0; tx <= tx1; tx++) {
      const fTyp = getFluidKindAt(tx, ty);
      if (fTyp === 0) continue;

      const fx = Math.round(tx * TILE_SIZE - cx);
      const fy = Math.round(ty * TILE_SIZE - cy);
      const isAcid = fTyp === 2;
      const isOcean = fTyp === 3;
      const isDarkdepth = fTyp === 4;

      const joinN = getFluidKindAt(tx, ty - 1) === fTyp;
      const joinS = getFluidKindAt(tx, ty + 1) === fTyp;
      const joinW = getFluidKindAt(tx - 1, ty) === fTyp;
      const joinE = getFluidKindAt(tx + 1, ty) === fTyp;
      const joinNW = getFluidKindAt(tx - 1, ty - 1) === fTyp;
      const joinNE = getFluidKindAt(tx + 1, ty - 1) === fTyp;
      const joinSW = getFluidKindAt(tx - 1, ty + 1) === fTyp;
      const joinSE = getFluidKindAt(tx + 1, ty + 1) === fTyp;

      // Full-tile translucent body fill (zero gap across all 4 edges & all 4 corners when merged)
      ctx.fillStyle = isAcid
        ? 'rgba(34, 154, 48, 0.50)'
        : isDarkdepth
          ? 'rgba(17, 24, 68, 0.64)'
          : isOcean
            ? 'rgba(15, 76, 168, 0.54)'
            : 'rgba(14, 132, 212, 0.48)';
      ctx.fillRect(fx, fy, TILE_SIZE, TILE_SIZE);

      // Subsurface depth tint gradient
      ctx.fillStyle = isAcid
        ? 'rgba(20, 108, 34, 0.20)'
        : isDarkdepth
          ? 'rgba(8, 11, 38, 0.32)'
          : isOcean
            ? 'rgba(10, 46, 112, 0.24)'
            : 'rgba(7, 89, 148, 0.20)';
      ctx.fillRect(fx, fy + (joinN ? 0 : 12), TILE_SIZE, joinN ? TILE_SIZE : TILE_SIZE - 12);

      // Continuous animated internal caustics across merged water volume
      const macroBoost = Math.max(0, Math.min(1, (fishingMacroZoomMultiplier - 1.0) / 1.4));
      const waveA = Math.round(Math.sin(nowMs * 0.0035 + tx * 0.8 + ty * 0.6) * 5);
      const waveB = Math.round(Math.cos(nowMs * 0.003 - tx * 0.65 + ty * 0.9) * 5);
      ctx.fillStyle = isAcid
        ? 'rgba(190, 242, 100, 0.24)'
        : isDarkdepth
          ? `rgba(139, 92, 246, ${(0.26 + 0.14 * macroBoost).toFixed(2)})`
          : isOcean
            ? `rgba(96, 165, 250, ${(0.24 + 0.14 * macroBoost).toFixed(2)})`
            : `rgba(186, 230, 253, ${(0.24 + 0.14 * macroBoost).toFixed(2)})`;
      ctx.fillRect(fx + 8 + waveA, fy + 16, 18, 3);
      ctx.fillRect(fx + 32 + waveB, fy + 38, 16, 3);
      ctx.fillStyle = isAcid
        ? 'rgba(236, 252, 203, 0.16)'
        : isDarkdepth
          ? `rgba(56, 189, 248, ${(0.20 + 0.12 * macroBoost).toFixed(2)})`
          : isOcean
            ? `rgba(191, 219, 254, ${(0.18 + 0.12 * macroBoost).toFixed(2)})`
            : `rgba(224, 242, 254, ${(0.16 + 0.12 * macroBoost).toFixed(2)})`;
      ctx.fillRect(fx + 20 - waveB, fy + 27, 14, 2);
      if (!isAcid && macroBoost > 0.1) {
        ctx.fillStyle = `rgba(125, 211, 252, ${(0.16 * macroBoost).toFixed(2)})`;
        ctx.fillRect(fx + 14 + waveB, fy + 9, 10, 2);
        ctx.fillRect(fx + 26 - waveA, fy + 48, 12, 2);
      }

      const rimThickness = 3;
      const outlineColor = isAcid
        ? 'rgba(20, 83, 45, 0.72)'
        : isDarkdepth
          ? 'rgba(15, 23, 42, 0.82)'
          : isOcean
            ? 'rgba(15, 41, 94, 0.74)'
            : 'rgba(12, 74, 110, 0.68)';
      const highlightColor = isAcid
        ? 'rgba(163, 230, 53, 0.68)'
        : isDarkdepth
          ? 'rgba(129, 140, 248, 0.68)'
          : isOcean
            ? 'rgba(96, 165, 250, 0.68)'
            : 'rgba(125, 211, 252, 0.68)';
      const crestColor = isAcid
        ? 'rgba(217, 249, 157, 0.88)'
        : isDarkdepth
          ? 'rgba(196, 181, 253, 0.88)'
          : isOcean
            ? 'rgba(191, 219, 254, 0.88)'
            : 'rgba(224, 242, 254, 0.88)';

      // Top exposed surface wave & meniscus foam (only when not connected to fluid above)
      if (!joinN) {
        const surfWave = Math.round(Math.sin(nowMs * 0.0055 + tx * 0.95) * 1.5);
        const crestY = Math.max(0, surfWave);
        ctx.fillStyle = crestColor;
        ctx.fillRect(fx, fy + crestY, TILE_SIZE, 3);
        ctx.fillStyle = highlightColor;
        ctx.fillRect(fx, fy + crestY + 3, TILE_SIZE, 3);
      }

      // Bottom exposed rim
      if (!joinS) {
        ctx.fillStyle = outlineColor;
        ctx.fillRect(fx, fy + TILE_SIZE - rimThickness, TILE_SIZE, rimThickness);
        ctx.fillStyle = highlightColor;
        ctx.fillRect(fx, fy + TILE_SIZE - rimThickness - 1, TILE_SIZE, 1);
      }

      // Left exposed rim
      if (!joinW) {
        ctx.fillStyle = outlineColor;
        ctx.fillRect(fx, fy, rimThickness, TILE_SIZE);
        ctx.fillStyle = highlightColor;
        ctx.fillRect(fx + rimThickness, fy, 1, TILE_SIZE);
      }

      // Right exposed rim
      if (!joinE) {
        ctx.fillStyle = outlineColor;
        ctx.fillRect(fx + TILE_SIZE - rimThickness, fy, rimThickness, TILE_SIZE);
        ctx.fillStyle = highlightColor;
        ctx.fillRect(fx + TILE_SIZE - rimThickness - 1, fy, 1, TILE_SIZE);
      }

      // Inner concave corner accents ONLY when 2 cardinal neighbors are fluid but the diagonal is NOT fluid.
      if (joinN && joinW && !joinNW) {
        ctx.fillStyle = outlineColor;
        ctx.fillRect(fx, fy, rimThickness, rimThickness);
        ctx.fillStyle = highlightColor;
        ctx.fillRect(fx + rimThickness, fy + rimThickness, 1, 1);
      }
      if (joinN && joinE && !joinNE) {
        ctx.fillStyle = outlineColor;
        ctx.fillRect(fx + TILE_SIZE - rimThickness, fy, rimThickness, rimThickness);
        ctx.fillStyle = highlightColor;
        ctx.fillRect(fx + TILE_SIZE - rimThickness - 1, fy + rimThickness, 1, 1);
      }
      if (joinS && joinW && !joinSW) {
        ctx.fillStyle = outlineColor;
        ctx.fillRect(fx, fy + TILE_SIZE - rimThickness, rimThickness, rimThickness);
        ctx.fillStyle = highlightColor;
        ctx.fillRect(fx + rimThickness, fy + TILE_SIZE - rimThickness - 1, 1, 1);
      }
      if (joinS && joinE && !joinSE) {
        ctx.fillStyle = outlineColor;
        ctx.fillRect(
          fx + TILE_SIZE - rimThickness,
          fy + TILE_SIZE - rimThickness,
          rimThickness,
          rimThickness
        );
        ctx.fillStyle = highlightColor;
        ctx.fillRect(
          fx + TILE_SIZE - rimThickness - 1,
          fy + TILE_SIZE - rimThickness - 1,
          1,
          1
        );
      }
    }
  }
  ctx.restore();
}
