import { TILE_SIZE, PLAYER_HEIGHT, PLAYER_WIDTH } from "@data/constants/index.ts";
import { ITEM_IDS, isForegroundSolid } from "@data/items/index.ts";
import { getTileLightEmission, getBiomeLightingTint } from "@data/visuals/lightCatalog.ts";
import type { LightingEngine } from "@client/rendering/lighting/lightingEngine.ts";
import type { WebGLPostFxPipeline } from "@client/rendering/postfx/webglPostFx.ts";
import type { VisualSettings } from "@client/rendering/postfx/qualityConfig.ts";
import type { WorldState } from "@bridge/sharedContracts.ts";
import type { PlayerBody } from "@client/core/physics.ts";
import { EMISSIVE_FILL_STYLES } from "@client/core/engineHelpers.ts";
import { inBoundsWorld, tileIndexIn, worldHeight, worldWidth } from "@bridge/sharedContracts.ts";
import { getEntrancePortalAt } from "@bridge/sharedContracts.ts";
import { getActiveGatewayState, hexToRgbTuple } from "@data/items/gateway.ts";
import { getHomeworldLayoutForWorld, isHomeworldV2 } from "@bridge/sharedContracts.ts";

export interface PostFxHost {
  world: WorldState;
  body: PlayerBody;
  canvas: HTMLCanvasElement;
  ctx: CanvasRenderingContext2D;
  cssWidth: number;
  cssHeight: number;
  dpr: number;
  visualSettings: VisualSettings;
  lightingEngine: LightingEngine;
  postFx: WebGLPostFxPipeline | null;
  postFxOverlayCanvas: HTMLCanvasElement | null;
  emissiveCanvas: HTMLCanvasElement | null;
  emissiveCtx: CanvasRenderingContext2D | null;
  lowLightmapCanvas: HTMLCanvasElement | null;
  lowLightmapCtx: CanvasRenderingContext2D | null;
  lowLightmapImg: ImageData | null;
  lowFpsAccumSec: number;
  highFpsAccumSec: number;
  lastRenderPerfMs: number;
  shakeTrauma: number;
  shockActive: boolean;
  shockCenterX: number;
  shockCenterY: number;
  shockProgress: number;
  ensurePostFxOverlay(): void;
}

export function renderDynamicLightingAndPostFx(
    host: PostFxHost,
    cx: number,
    cy: number,
    viewW: number,
    viewH: number,
    nowMs: number
  ): void {
    const q = host.visualSettings.quality;
    if (q === 'off') {
      if (host.postFxOverlayCanvas) host.postFxOverlayCanvas.style.display = 'none';
      return;
    }

    const dtSec =
      host.lastRenderPerfMs > 0
        ? Math.max(0.001, Math.min(0.1, (nowMs - host.lastRenderPerfMs) * 0.001))
        : 1 / 60;
    host.lastRenderPerfMs = nowMs;

    // Advance shockwave timer
    if (host.shockActive) {
      host.shockProgress += dtSec * 3.2;
      if (host.shockProgress >= 1.0) {
        host.shockActive = false;
        host.shockProgress = 0;
      }
    }

    // Smart silent FPS-drop protection (scales internal bloom resolution without changing user's tier)
    if (q === 'medium' || q === 'high' || q === 'ultra') {
      const instFps = 1 / dtSec;
      if (instFps < 45) {
        host.lowFpsAccumSec += dtSec;
        host.highFpsAccumSec = 0;
        if (host.lowFpsAccumSec > 2.0 && host.postFx) {
          host.postFx.setResolutionScale(Math.max(0.5, host.postFx.getResolutionScale() - 0.15));
          host.lowFpsAccumSec = 0;
        }
      } else if (instFps > 55) {
        host.highFpsAccumSec += dtSec;
        host.lowFpsAccumSec = 0;
        if (host.highFpsAccumSec > 4.0 && host.postFx && host.postFx.getResolutionScale() < 1.0) {
          host.postFx.setResolutionScale(Math.min(1.0, host.postFx.getResolutionScale() + 0.1));
          host.highFpsAccumSec = 0;
        }
      }
    }

    const ww = worldWidth(host.world);
    const wh = worldHeight(host.world);
    const originTileX = Math.floor(cx / TILE_SIZE);
    const originTileY = Math.floor(cy / TILE_SIZE);
    const visibleCols = Math.ceil(viewW / TILE_SIZE) + 2;
    const visibleRows = Math.ceil(viewH / TILE_SIZE) + 2;
    const surfaceTileY = Math.floor(wh * 0.42);
    const playerTileX = host.body ? Math.floor((host.body.x + PLAYER_WIDTH * 0.5) / TILE_SIZE) : originTileX + (visibleCols >> 1);
    const playerTileY = host.body ? Math.floor((host.body.y + PLAYER_HEIGHT * 0.5) / TILE_SIZE) : originTileY + (visibleRows >> 1);
    const family = host.world.worldFamily ?? 'temperate';
    const customScenery = host.world.sceneryTheme ?? 'baseline';

    const lightmap = host.lightingEngine.solve({
      originTileX,
      originTileY,
      visibleCols,
      visibleRows,
      worldWidth: ww,
      worldHeight: wh,
      surfaceTileY,
      getFgTile: (tx, ty) => host.world.fg[tileIndexIn(host.world, tx, ty)],
      getBgTile: (tx, ty) => host.world.bg[tileIndexIn(host.world, tx, ty)],
      isSkyOccluder: (fgId) => isForegroundSolid(fgId),
      playerTileX,
      playerTileY,
      nowMs,
      worldName: host.world.name,
      sceneryTheme: customScenery,
      worldFamily: family,
    });

    const biomeTint = getBiomeLightingTint(host.world.name, customScenery, family);
    const worldSpanX = viewW / TILE_SIZE;
    const worldSpanY = viewH / TILE_SIZE;
    const lightUvOffsetX = (cx / TILE_SIZE - lightmap.originTileX) / lightmap.cols;
    const lightUvOffsetY = (cy / TILE_SIZE - lightmap.originTileY) / lightmap.rows;
    const lightUvScaleX = worldSpanX / lightmap.cols;
    const lightUvScaleY = worldSpanY / lightmap.rows;

    // Low tier: pure 2D Canvas multiply lightmap (no WebGL2 overhead)
    if (q === 'low') {
      if (host.postFxOverlayCanvas) host.postFxOverlayCanvas.style.display = 'none';
      if (!host.lowLightmapCanvas && typeof document !== 'undefined') {
        host.lowLightmapCanvas = document.createElement('canvas');
        host.lowLightmapCtx = host.lowLightmapCanvas.getContext('2d');
      }
      const lc = host.lowLightmapCanvas;
      const lctx = host.lowLightmapCtx;
      if (!lc || !lctx) return;
      if (lc.width !== lightmap.cols || lc.height !== lightmap.rows) {
        lc.width = lightmap.cols;
        lc.height = lightmap.rows;
        host.lowLightmapImg = lctx.createImageData(lightmap.cols, lightmap.rows);
      }
      if (host.lowLightmapImg) {
        host.lowLightmapImg.data.set(lightmap.rgba);
        lctx.putImageData(host.lowLightmapImg, 0, 0);
      }
      const ctx = host.ctx;
      ctx.save();
      ctx.setTransform(host.dpr, 0, 0, host.dpr, 0, 0);
      ctx.globalCompositeOperation = 'multiply';
      ctx.globalAlpha = 0.72;
      ctx.imageSmoothingEnabled = true;
      const sx = Math.max(0, lightUvOffsetX * lightmap.cols);
      const sy = Math.max(0, lightUvOffsetY * lightmap.rows);
      const sw = Math.min(lightmap.cols - sx, lightUvScaleX * lightmap.cols);
      const sh = Math.min(lightmap.rows - sy, lightUvScaleY * lightmap.rows);
      ctx.drawImage(lc, sx, sy, sw, sh, 0, 0, host.cssWidth, host.cssHeight);
      ctx.restore();
      return;
    }

    // Medium / High / Ultra: WebGL2 Post-Processing Pipeline
    host.ensurePostFxOverlay();
    const postFx = host.postFx;
    if (!postFx || !postFx.isAvailable()) {
      if (host.postFxOverlayCanvas) host.postFxOverlayCanvas.style.display = 'none';
      return;
    }

    // Render lightweight half-res emissive mask for selective bloom
    if (host.emissiveCanvas && host.emissiveCtx) {
      const emCtx = host.emissiveCtx;
      const emW = host.emissiveCanvas.width;
      const emH = host.emissiveCanvas.height;
      emCtx.clearRect(0, 0, emW, emH);
      const scaleX = emW / viewW;
      const scaleY = emH / viewH;

      const x0 = Math.max(0, originTileX);
      const x1 = Math.min(ww - 1, originTileX + visibleCols);
      const y0 = Math.max(0, originTileY);
      const y1 = Math.min(wh - 1, originTileY + visibleRows);

      for (let ty = y0; ty <= y1; ty++) {
        for (let tx = x0; tx <= x1; tx++) {
          const idx = tileIndexIn(host.world, tx, ty);
          const emit = getTileLightEmission(host.world.fg[idx], host.world.bg[idx]);
          if (!emit) continue;
          let fillStyle = EMISSIVE_FILL_STYLES.get(emit);
          if (!fillStyle) {
            fillStyle = `rgba(${emit.r},${emit.g},${emit.b},0.65)`;
            EMISSIVE_FILL_STYLES.set(emit, fillStyle);
          }
          const px = (tx * TILE_SIZE - cx) * scaleX;
          const py = (ty * TILE_SIZE - cy) * scaleY;
          const szW = TILE_SIZE * scaleX;
          const szH = TILE_SIZE * scaleY;
          emCtx.fillStyle = fillStyle;
          emCtx.fillRect(px, py, szW, szH);
        }
      }
    }

    // Check if player head is submerged in any water/acid fluid for gentle ripple shader
    let underwater = 0;
    if (host.body && inBoundsWorld(host.world, playerTileX, playerTileY)) {
      const fgAtPlayer = host.world.fg[tileIndexIn(host.world, playerTileX, playerTileY)];
      if (
        fgAtPlayer === ITEM_IDS.WATER_SOURCE ||
        fgAtPlayer === ITEM_IDS.POND_WATER ||
        fgAtPlayer === ITEM_IDS.OCEAN_WATER ||
        fgAtPlayer === ITEM_IDS.DARKDEPTH_WATER ||
        fgAtPlayer === ITEM_IDS.ACID_SOURCE
      ) {
        underwater = 0.7;
      }
    }

    if (host.postFxOverlayCanvas) {
      host.postFxOverlayCanvas.style.display = 'block';
    }

    postFx.render({
      sceneCanvas: host.canvas,
      emissiveCanvas: host.emissiveCanvas,
      lightmap,
      lightUvOffsetX,
      lightUvOffsetY,
      lightUvScaleX,
      lightUvScaleY,
      biomeTint,
      timeSec: nowMs * 0.001,
      trauma: host.shakeTrauma,
      shockCenterX: host.shockCenterX,
      shockCenterY: host.shockCenterY,
      shockProgress: host.shockActive ? host.shockProgress : 0,
      underwater,
      retroCrt: host.visualSettings.retroCrt,
      reducedMotion: host.visualSettings.reducedMotion,
    });
  }
