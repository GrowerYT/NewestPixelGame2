import { CATALOG, ITEM_IDS } from "@data/items/index.ts";
import { TILE_SIZE } from "@data/constants/index.ts";
import { worldHeight, worldWidth, getEntrancePortalAt, isDoorBlock } from "@bridge/sharedContracts.ts";
import { isForegroundSolid } from "@data/items/index.ts";
import {
  getTileJoinGroup,
  getTileJoinMode,
  hasLiveTextureOverride,
  isRecessedBackgroundWall,
} from "@client/assets/textureOverrides.ts";
import {
  getTileSprite,
  getTileSpriteSeamless,
  getTileSpriteVariant,
} from "@client/assets/pixelArt.ts";
import { pickDeterministicTileVariant } from "@client/assets/blocks/blockTextures30.ts";
import { sharedTileAtlas } from "@client/assets/tileAtlas.ts";
import { isEnhancedGeneratorItem } from "@client/assets/items/generatorSprites.ts";
import { drawDungeonTile } from "@client/assets/dungeon/dungeonArt.ts";
import {
  computeBackgroundDepthShadowRects,
  computeForegroundDepthPolishRects,
  drawDepthShadowRects,
  getBiomeVeilRgb,
  getDepthVeilAlpha,
} from "@client/assets/blocks/depthShadowPolish.ts";
import {
  computeWorldOverhang25DRects,
  getCachedBlockOverhangSwatch,
} from "@client/assets/blocks/blockOverhang25D.ts";
import { getBiomeLightingTint, isEmissiveTile } from "@data/visuals/lightCatalog.ts";
import { isHomeworldV2 } from "@bridge/sharedContracts.ts";
import { resolvePlazaLandmarkAnchor } from "@bridge/sharedContracts.ts";
import type { WorldState } from "@bridge/sharedContracts.ts";
import type { VisualSettings } from "@client/rendering/postfx/qualityConfig.ts";

export interface TileRenderHost {
  world: WorldState;
  visualSettings: VisualSettings;
  seamScratchCanvas: HTMLCanvasElement | null;
}

export function drawTileWithSeamlessEdges(
    host: TileRenderHost,
    targetCtx: CanvasRenderingContext2D,
    itemId: number,
    px: number,
    py: number,
    connectTop: boolean,
    connectRight: boolean,
    connectBottom: boolean,
    connectLeft: boolean,
    clearSeamEdges = false,
    variant = 0
  ) {
    if (!connectTop && !connectRight && !connectBottom && !connectLeft) {
      sharedTileAtlas.drawTile(targetCtx, itemId, px, py, TILE_SIZE, getTileSpriteVariant, variant);
      return;
    }

    const useSeamlessSprite = !hasLiveTextureOverride(itemId) && !(itemId >= 1200 && itemId <= 1224);
    if (useSeamlessSprite) {
      const interiorId = itemId === ITEM_IDS.GP_GRASS && connectTop ? ITEM_IDS.GP_DIRT : itemId;
      const edgePx = TILE_SIZE === 60 ? 4 : Math.max(2, Math.round(TILE_SIZE * 0.067));
      let ctx = targetCtx;
      let drawX = px;
      let drawY = py;
      if (clearSeamEdges && typeof document !== 'undefined') {
        if (!host.seamScratchCanvas) {
          host.seamScratchCanvas = document.createElement('canvas');
          host.seamScratchCanvas.width = TILE_SIZE;
          host.seamScratchCanvas.height = TILE_SIZE;
        }
        const sCtx = host.seamScratchCanvas.getContext('2d');
        if (sCtx) {
          sCtx.clearRect(0, 0, TILE_SIZE, TILE_SIZE);
          sCtx.imageSmoothingEnabled = false;
          ctx = sCtx;
          drawX = 0;
          drawY = 0;
        }
      }

      // 1. Paint full borderless interior so connected seams have ZERO outline/bevel/grid lines
      sharedTileAtlas.drawTile(
        ctx,
        interiorId,
        drawX,
        drawY,
        TILE_SIZE,
        getTileSpriteSeamless,
        variant,
        true
      );

      // 2. Stamp crisp outer bevel/outline cap ONLY on exposed (unconnected) edges & exposed corners.
      // Where an exposed edge meets a connected perpendicular edge, sample the adjacent non-corner
      // strip of the framed edge cap so vertical/horizontal corner outlines never stamp dots on seams.
      if (!connectTop || !connectRight || !connectBottom || !connectLeft) {
        const framed = getTileSprite(interiorId);
        const fsw = framed.width;
        const fsh = framed.height;
        const fBorder = fsw === 60 ? 4 : Math.max(2, Math.round(fsw * 0.067));
        const sampleSpan = Math.min(fBorder, Math.max(2, Math.floor((fsw - fBorder * 2) * 0.5)));

        const midDstX = edgePx;
        const midDstW = Math.max(1, TILE_SIZE - edgePx * 2);
        const midSrcX = fBorder;
        const midSrcW = Math.max(1, fsw - fBorder * 2);

        const midDstY = edgePx;
        const midDstH = Math.max(1, TILE_SIZE - edgePx * 2);
        const midSrcY = fBorder;
        const midSrcH = Math.max(1, fsh - fBorder * 2);

        if (!connectTop) {
          ctx.drawImage(framed, midSrcX, 0, midSrcW, fBorder, drawX + midDstX, drawY, midDstW, edgePx);
          if (connectLeft) {
            ctx.drawImage(framed, midSrcX, 0, sampleSpan, fBorder, drawX, drawY, edgePx, edgePx);
          }
          if (connectRight) {
            ctx.drawImage(framed, fsw - fBorder - sampleSpan, 0, sampleSpan, fBorder, drawX + TILE_SIZE - edgePx, drawY, edgePx, edgePx);
          }
        }
        if (!connectBottom) {
          ctx.drawImage(framed, midSrcX, fsh - fBorder, midSrcW, fBorder, drawX + midDstX, drawY + TILE_SIZE - edgePx, midDstW, edgePx);
          if (connectLeft) {
            ctx.drawImage(framed, midSrcX, fsh - fBorder, sampleSpan, fBorder, drawX, drawY + TILE_SIZE - edgePx, edgePx, edgePx);
          }
          if (connectRight) {
            ctx.drawImage(framed, fsw - fBorder - sampleSpan, fsh - fBorder, sampleSpan, fBorder, drawX + TILE_SIZE - edgePx, drawY + TILE_SIZE - edgePx, edgePx, edgePx);
          }
        }
        if (!connectLeft) {
          if (clearSeamEdges) ctx.clearRect(drawX, drawY + midDstY, edgePx, midDstH);
          ctx.drawImage(framed, 0, midSrcY, fBorder, midSrcH, drawX, drawY + midDstY, edgePx, midDstH);
          if (connectTop) {
            ctx.drawImage(framed, 0, midSrcY, fBorder, sampleSpan, drawX, drawY, edgePx, edgePx);
          }
          if (connectBottom) {
            ctx.drawImage(framed, 0, fsh - fBorder - sampleSpan, fBorder, sampleSpan, drawX, drawY + TILE_SIZE - edgePx, edgePx, edgePx);
          }
        }
        if (!connectRight) {
          if (clearSeamEdges) ctx.clearRect(drawX + TILE_SIZE - edgePx, drawY + midDstY, edgePx, midDstH);
          ctx.drawImage(framed, fsw - fBorder, midSrcY, fBorder, midSrcH, drawX + TILE_SIZE - edgePx, drawY + midDstY, edgePx, midDstH);
          if (connectTop) {
            ctx.drawImage(framed, fsw - fBorder, midSrcY, fBorder, sampleSpan, drawX + TILE_SIZE - edgePx, drawY, edgePx, edgePx);
          }
          if (connectBottom) {
            ctx.drawImage(framed, fsw - fBorder, fsh - fBorder - sampleSpan, fBorder, sampleSpan, drawX + TILE_SIZE - edgePx, drawY + TILE_SIZE - edgePx, edgePx, edgePx);
          }
        }

        // Outer corner caps strictly where BOTH adjacent cardinal edges are exposed
        if (!connectTop && !connectLeft) {
          ctx.drawImage(framed, 0, 0, fBorder, fBorder, drawX, drawY, edgePx, edgePx);
        }
        if (!connectTop && !connectRight) {
          ctx.drawImage(framed, fsw - fBorder, 0, fBorder, fBorder, drawX + TILE_SIZE - edgePx, drawY, edgePx, edgePx);
        }
        if (!connectBottom && !connectLeft) {
          ctx.drawImage(framed, 0, fsh - fBorder, fBorder, fBorder, drawX, drawY + TILE_SIZE - edgePx, edgePx, edgePx);
        }
        if (!connectBottom && !connectRight) {
          ctx.drawImage(framed, fsw - fBorder, fsh - fBorder, fBorder, fBorder, drawX + TILE_SIZE - edgePx, drawY + TILE_SIZE - edgePx, edgePx, edgePx);
        }
      }

      if (ctx !== targetCtx && host.seamScratchCanvas) {
        targetCtx.drawImage(host.seamScratchCanvas, px, py, TILE_SIZE, TILE_SIZE);
      }
      return;
    }

    const src = getTileSpriteVariant(itemId, variant);
    const sw = src.width;
    const sh = src.height;
    if (sw < 12 || sh < 12) {
      sharedTileAtlas.drawTile(targetCtx, itemId, px, py, TILE_SIZE, getTileSpriteVariant, variant);
      return;
    }

    // When clearSeamEdges is true (e.g. transparent horizontal platforms), composite on an
    // isolated 60x60 scratch canvas so clearing the 5px seam border NEVER erases the
    // background wall already painted onto targetCtx underneath!
    let ctx = targetCtx;
    let drawX = px;
    let drawY = py;
    if (clearSeamEdges && typeof document !== 'undefined') {
      if (!host.seamScratchCanvas) {
        host.seamScratchCanvas = document.createElement('canvas');
        host.seamScratchCanvas.width = TILE_SIZE;
        host.seamScratchCanvas.height = TILE_SIZE;
      }
      const sCtx = host.seamScratchCanvas.getContext('2d');
      if (sCtx) {
        sCtx.clearRect(0, 0, TILE_SIZE, TILE_SIZE);
        sCtx.imageSmoothingEnabled = false;
        ctx = sCtx;
        drawX = 0;
        drawY = 0;
      }
    }

    sharedTileAtlas.drawTile(ctx, itemId, drawX, drawY, TILE_SIZE, getTileSpriteVariant, variant);

    // Sample the clean interior strip directly adjacent to the tile's outer 2-texel border (4px on 60x60 tiles)
    const borderSrc = sw === 60 ? 4 : Math.max(3, Math.round(sw * 0.085));
    const edgePx = TILE_SIZE === 60 ? 4 : Math.max(3, Math.round(TILE_SIZE * 0.085));
    const padL = connectLeft ? 0 : edgePx;
    const padR = connectRight ? 0 : edgePx;
    const padT = connectTop ? 0 : edgePx;
    const padB = connectBottom ? 0 : edgePx;

    if (connectTop) {
      const srcX = connectLeft ? 0 : borderSrc;
      const srcW = Math.max(1, sw - (connectLeft ? 0 : borderSrc) - (connectRight ? 0 : borderSrc));
      const dstW = Math.max(1, TILE_SIZE - padL - padR);
      if (clearSeamEdges) ctx.clearRect(drawX + padL, drawY, dstW, edgePx);
      ctx.drawImage(src, srcX, borderSrc, srcW, borderSrc, drawX + padL, drawY, dstW, edgePx);
    }
    if (connectBottom) {
      const srcX = connectLeft ? 0 : borderSrc;
      const srcW = Math.max(1, sw - (connectLeft ? 0 : borderSrc) - (connectRight ? 0 : borderSrc));
      const dstW = Math.max(1, TILE_SIZE - padL - padR);
      if (clearSeamEdges) ctx.clearRect(drawX + padL, drawY + TILE_SIZE - edgePx, dstW, edgePx);
      ctx.drawImage(
        src,
        srcX,
        sh - borderSrc * 2,
        srcW,
        borderSrc,
        drawX + padL,
        drawY + TILE_SIZE - edgePx,
        dstW,
        edgePx
      );
    }
    if (connectLeft) {
      const srcY = clearSeamEdges || connectTop ? 0 : borderSrc;
      const srcH = clearSeamEdges
        ? sh
        : Math.max(1, sh - (connectTop ? 0 : borderSrc) - (connectBottom ? 0 : borderSrc));
      const dstY = clearSeamEdges ? drawY : drawY + padT;
      const dstH = clearSeamEdges ? TILE_SIZE : Math.max(1, TILE_SIZE - padT - padB);
      if (clearSeamEdges) ctx.clearRect(drawX, dstY, edgePx, dstH);
      ctx.drawImage(src, borderSrc, srcY, borderSrc, srcH, drawX, dstY, edgePx, dstH);
    }
    if (connectRight) {
      const srcY = clearSeamEdges || connectTop ? 0 : borderSrc;
      const srcH = clearSeamEdges
        ? sh
        : Math.max(1, sh - (connectTop ? 0 : borderSrc) - (connectBottom ? 0 : borderSrc));
      const dstY = clearSeamEdges ? drawY : drawY + padT;
      const dstH = clearSeamEdges ? TILE_SIZE : Math.max(1, TILE_SIZE - padT - padB);
      if (clearSeamEdges) ctx.clearRect(drawX + TILE_SIZE - edgePx, dstY, edgePx, dstH);
      ctx.drawImage(
        src,
        sw - borderSrc * 2,
        srcY,
        borderSrc,
        srcH,
        drawX + TILE_SIZE - edgePx,
        dstY,
        edgePx,
        dstH
      );
    }

    // Fill all 4 shared corners when both adjacent cardinal edges connect so a 4-tile corner intersection never leaves a gap
    if (connectTop && connectLeft) {
      if (clearSeamEdges) ctx.clearRect(drawX, drawY, edgePx, edgePx);
      ctx.drawImage(src, borderSrc, borderSrc, borderSrc, borderSrc, drawX, drawY, edgePx, edgePx);
    }
    if (connectTop && connectRight) {
      if (clearSeamEdges) ctx.clearRect(drawX + TILE_SIZE - edgePx, drawY, edgePx, edgePx);
      ctx.drawImage(
        src,
        sw - borderSrc * 2,
        borderSrc,
        borderSrc,
        borderSrc,
        drawX + TILE_SIZE - edgePx,
        drawY,
        edgePx,
        edgePx
      );
    }
    if (connectBottom && connectLeft) {
      if (clearSeamEdges) ctx.clearRect(drawX, drawY + TILE_SIZE - edgePx, edgePx, edgePx);
      ctx.drawImage(
        src,
        borderSrc,
        sh - borderSrc * 2,
        borderSrc,
        borderSrc,
        drawX,
        drawY + TILE_SIZE - edgePx,
        edgePx,
        edgePx
      );
    }
    if (connectBottom && connectRight) {
      if (clearSeamEdges) ctx.clearRect(drawX + TILE_SIZE - edgePx, drawY + TILE_SIZE - edgePx, edgePx, edgePx);
      ctx.drawImage(
        src,
        sw - borderSrc * 2,
        sh - borderSrc * 2,
        borderSrc,
        borderSrc,
        drawX + TILE_SIZE - edgePx,
        drawY + TILE_SIZE - edgePx,
        edgePx,
        edgePx
      );
    }

    if (ctx !== targetCtx && host.seamScratchCanvas) {
      targetCtx.drawImage(host.seamScratchCanvas, px, py, TILE_SIZE, TILE_SIZE);
    }
  }

export function paintTileToContext(
    host: TileRenderHost,
    targetCtx: CanvasRenderingContext2D,
    tx: number,
    ty: number,
    px: number,
    py: number
  ) {
    const w = worldWidth(host.world);
    const h = worldHeight(host.world);
    if (tx < 0 || ty < 0 || tx >= w || ty >= h) return;
    const idx = ty * w + tx;
    const bgId = host.world.bg[idx];
    const fgId = host.world.fg[idx];
    if (fgId === ITEM_IDS.VOID_STONE_BRICK || fgId === ITEM_IDS.VOID_BARRIER || fgId === ITEM_IDS.VOID_EXIT_PORTAL) {
      drawDungeonTile(targetCtx, fgId, px, py, performance.now());
      return;
    }
    const fgDef = CATALOG[fgId];

    const aboveFg = ty > 0 ? host.world.fg[(ty - 1) * w + tx] : ITEM_IDS.AIR;
    const belowFg = ty + 1 < h ? host.world.fg[(ty + 1) * w + tx] : ITEM_IDS.BEDROCK;
    const leftFg = tx > 0 ? host.world.fg[ty * w + (tx - 1)] : ITEM_IDS.AIR;
    const rightFg = tx + 1 < w ? host.world.fg[ty * w + (tx + 1)] : ITEM_IDS.AIR;

    const aboveSolid = aboveFg !== ITEM_IDS.AIR && CATALOG[aboveFg]?.collision === 'solid';
    const belowSolid = belowFg !== ITEM_IDS.AIR && CATALOG[belowFg]?.collision === 'solid';
    const leftSolid = leftFg !== ITEM_IDS.AIR && CATALOG[leftFg]?.collision === 'solid';
    const rightSolid = rightFg !== ITEM_IDS.AIR && CATALOG[rightFg]?.collision === 'solid';
    const nwFg = ty > 0 && tx > 0 ? host.world.fg[(ty - 1) * w + (tx - 1)] : ITEM_IDS.AIR;
    const neFg = ty > 0 && tx + 1 < w ? host.world.fg[(ty - 1) * w + (tx + 1)] : ITEM_IDS.AIR;
    const swFg = ty + 1 < h && tx > 0 ? host.world.fg[(ty + 1) * w + (tx - 1)] : ITEM_IDS.BEDROCK;
    const seFg = ty + 1 < h && tx + 1 < w ? host.world.fg[(ty + 1) * w + (tx + 1)] : ITEM_IDS.BEDROCK;
    const solidMask8 = {
      n: aboveSolid,
      s: belowSolid,
      w: leftSolid,
      e: rightSolid,
      nw: nwFg !== ITEM_IDS.AIR && CATALOG[nwFg]?.collision === 'solid',
      ne: neFg !== ITEM_IDS.AIR && CATALOG[neFg]?.collision === 'solid',
      sw: swFg !== ITEM_IDS.AIR && CATALOG[swFg]?.collision === 'solid',
      se: seFg !== ITEM_IDS.AIR && CATALOG[seFg]?.collision === 'solid',
    };
    const biomeTint = getBiomeLightingTint(
      host.world.name,
      host.world.sceneryTheme ?? 'baseline',
      host.world.worldFamily ?? 'temperate'
    );
    const dynamicLightingActive = host.visualSettings.quality !== 'off';
    const veilRgb = getBiomeVeilRgb(biomeTint);
    const veilAlpha = getDepthVeilAlpha(dynamicLightingActive);

    // Always paint the full 60x60 background wall tile whenever bgId !== BG_SKY so
    // non-fully-covering decorative, interactive, or rounded foreground blocks never expose sky gaps or shrink the wall.
    if (
      bgId === ITEM_IDS.VOID_BG_WALL ||
      bgId === ITEM_IDS.VOID_BG_PILLAR ||
      bgId === ITEM_IDS.VOID_BG_RUNE_MURAL ||
      bgId === ITEM_IDS.VOID_BG_BANNER ||
      bgId === ITEM_IDS.VOID_BG_VAULT_RIB
    ) {
      drawDungeonTile(targetCtx, bgId, px, py, 0, tx, ty);
    } else if (bgId !== ITEM_IDS.BG_SKY) {
      if (bgId === ITEM_IDS.PIXOBYTE_DIGICHANGE) {
        targetCtx.save();
        targetCtx.globalAlpha = 0.74;
        sharedTileAtlas.drawTile(targetCtx, ITEM_IDS.SCIFI_BULKHEAD_BG, px, py, TILE_SIZE, getTileSprite);
        targetCtx.restore();
        targetCtx.fillStyle = `rgba(${veilRgb[0]},${veilRgb[1]},${veilRgb[2]},${veilAlpha.toFixed(3)})`;
        targetCtx.fillRect(px, py, TILE_SIZE, TILE_SIZE);
      } else if (isDoorBlock(bgId) || bgId === ITEM_IDS.STONE_FURNACE) {
        targetCtx.save();
        targetCtx.globalAlpha = 0.74;
        sharedTileAtlas.drawTile(targetCtx, ITEM_IDS.GP_ROCK_BACKGROUND, px, py, TILE_SIZE, getTileSprite);
        targetCtx.restore();
        targetCtx.fillStyle = `rgba(${veilRgb[0]},${veilRgb[1]},${veilRgb[2]},${veilAlpha.toFixed(3)})`;
        targetCtx.fillRect(px, py, TILE_SIZE, TILE_SIZE);
        // Interactive door / furnace renders crisp & full opacity in front of recessed backing
        sharedTileAtlas.drawTile(targetCtx, bgId, px, py, TILE_SIZE, getTileSprite);
      } else if (bgId === ITEM_IDS.VAULTBOX || bgId === ITEM_IDS.FISH_ARCHIVE) {
        sharedTileAtlas.drawTile(targetCtx, bgId, px, py, TILE_SIZE, getTileSprite);
        targetCtx.fillStyle = `rgba(${veilRgb[0]},${veilRgb[1]},${veilRgb[2]},0.12)`;
        targetCtx.fillRect(px, py, TILE_SIZE, TILE_SIZE);
      } else if (bgId === ITEM_IDS.GUESTBOOK) {
        sharedTileAtlas.drawTile(targetCtx, ITEM_IDS.GUESTBOOK, px, py, TILE_SIZE, getTileSprite);
      } else if (bgId === ITEM_IDS.MANNEQUIN) {
        // Rendered in live entity/block pass as a full-scale static grey Player Statue on a pedestal
      } else if (isRecessedBackgroundWall(bgId)) {
        // Non-interactive background walls: universal recessed opacity + deterministic tile variation + seamless neighbor joining
        const bgGroup = getTileJoinGroup(bgId, 'bg');
        const bgVariant = pickDeterministicTileVariant(bgId, tx, ty);
        const aboveBg = ty > 0 ? host.world.bg[(ty - 1) * w + tx] : ITEM_IDS.BG_SKY;
        const belowBg = ty + 1 < h ? host.world.bg[(ty + 1) * w + tx] : ITEM_IDS.BG_SKY;
        const leftBg = tx > 0 ? host.world.bg[ty * w + (tx - 1)] : ITEM_IDS.BG_SKY;
        const rightBg = tx + 1 < w ? host.world.bg[ty * w + (tx + 1)] : ITEM_IDS.BG_SKY;

        targetCtx.save();
        targetCtx.globalAlpha = 0.74;
        if (bgGroup) {
          drawTileWithSeamlessEdges(host, 
            targetCtx,
            bgId,
            px,
            py,
            getTileJoinGroup(aboveBg, 'bg') === bgGroup,
            getTileJoinGroup(rightBg, 'bg') === bgGroup,
            getTileJoinGroup(belowBg, 'bg') === bgGroup,
            getTileJoinGroup(leftBg, 'bg') === bgGroup,
            false,
            bgVariant
          );
        } else {
          sharedTileAtlas.drawTile(targetCtx, bgId, px, py, TILE_SIZE, getTileSpriteVariant, bgVariant);
        }
        targetCtx.restore();

        // Biome-tinted atmospheric depth veil + stepped angled drop shadows + 8-neighbor corner AO
        drawDepthShadowRects(
          targetCtx,
          computeBackgroundDepthShadowRects(
            px,
            py,
            TILE_SIZE,
            solidMask8,
            biomeTint,
            dynamicLightingActive
          )
        );
      } else {
        sharedTileAtlas.drawTile(targetCtx, bgId, px, py, TILE_SIZE, getTileSprite);
        targetCtx.fillStyle = `rgba(${veilRgb[0]},${veilRgb[1]},${veilRgb[2]},${(veilAlpha * 0.82).toFixed(3)})`;
        targetCtx.fillRect(px, py, TILE_SIZE, TILE_SIZE);
      }
    }

    // World-rendered 2.5D exposed-edge overhangs (underside thickness skirts, right extruded flanks,
    // corner miters, sunlit top-cap shelves, and overhanging grass tufts) baked strictly within cell bounds
    const cellCoveredByOpaqueSolid =
      fgId !== ITEM_IDS.AIR &&
      fgDef?.collision === 'solid' &&
      !fgDef.transparent &&
      fgId !== ITEM_IDS.WATER_SOURCE &&
      fgId !== ITEM_IDS.OCEAN_WATER &&
      fgId !== ITEM_IDS.DARKDEPTH_WATER &&
      fgId !== ITEM_IDS.ACID_SOURCE &&
      fgId !== ITEM_IDS.ENTRANCE_PORTAL &&
      fgId !== ITEM_IDS.LANDLORD_NPC &&
      fgId !== ITEM_IDS.GREENS_VENDOR_NPC &&
      fgId !== ITEM_IDS.RIFT_TERMINAL_NPC &&
      fgId !== ITEM_IDS.MANNEQUIN &&
      !isEnhancedGeneratorItem(fgId) &&
      !(fgId >= 1200 && fgId <= 1224);

    if (!cellCoveredByOpaqueSolid) {
      const hasInteractiveBg =
        isDoorBlock(bgId) ||
        bgId === ITEM_IDS.STONE_FURNACE ||
        bgId === ITEM_IDS.VAULTBOX ||
        bgId === ITEM_IDS.FISH_ARCHIVE ||
        bgId === ITEM_IDS.GUESTBOOK;
      const overhangRects = computeWorldOverhang25DRects(
        px,
        py,
        TILE_SIZE,
        tx,
        ty,
        {
          aboveFg,
          belowFg: hasInteractiveBg ? ITEM_IDS.AIR : belowFg,
          leftFg,
          rightFg,
          nwFg,
          neFg,
          swFg,
          seFg,
        },
        biomeTint,
        (id) => getCachedBlockOverhangSwatch(id, getTileSprite),
        bgId !== ITEM_IDS.BG_SKY
      );
      if (overhangRects.length > 0) {
        drawDepthShadowRects(targetCtx, overhangRects);
      }
    }

    if (
      fgId !== ITEM_IDS.AIR &&
      fgId !== ITEM_IDS.WATER_SOURCE &&
      fgId !== ITEM_IDS.OCEAN_WATER &&
      fgId !== ITEM_IDS.DARKDEPTH_WATER &&
      fgId !== ITEM_IDS.ACID_SOURCE &&
      fgId !== ITEM_IDS.ENTRANCE_PORTAL &&
      fgId !== ITEM_IDS.LANDLORD_NPC &&
      fgId !== ITEM_IDS.GREENS_VENDOR_NPC &&
      fgId !== ITEM_IDS.RIFT_TERMINAL_NPC &&
      fgId !== ITEM_IDS.MANNEQUIN &&
      fgId !== ITEM_IDS.TACKLE_BOX &&
      fgId !== ITEM_IDS.NOTICE_BOARD &&
      fgId !== ITEM_IDS.GATEWAY_PANEL &&
      fgId !== ITEM_IDS.VOID_BARRIER &&
      fgId !== ITEM_IDS.VOID_EXIT_PORTAL &&
      !isEnhancedGeneratorItem(fgId)
    ) {
      if (
        fgId === ITEM_IDS.VOID_STONE_BRICK ||
        fgId === ITEM_IDS.VOID_FLOOR_CAP ||
        fgId === ITEM_IDS.VOID_CRACKED_SLAB ||
        fgId === ITEM_IDS.VOID_PLATFORM_BRIDGE ||
        fgId === ITEM_IDS.VOID_ARCH_CAP ||
        fgId === ITEM_IDS.VOID_RUNE_FLOOR
      ) {
        drawDungeonTile(targetCtx, fgId, px, py, 0, tx, ty);
        return;
      }
      const fgGroup = getTileJoinGroup(fgId, 'fg');
      const fgJoinMode = getTileJoinMode(fgId, 'fg');
      const fgVariant = pickDeterministicTileVariant(fgId, tx, ty);
      if (fgGroup && fgJoinMode !== 'none') {
        const isHorizontalOnly = fgJoinMode === 'horizontal';
        const joinTop = isHorizontalOnly ? false : getTileJoinGroup(aboveFg, 'fg') === fgGroup;
        const joinRight = getTileJoinGroup(rightFg, 'fg') === fgGroup;
        const joinBottom = isHorizontalOnly ? false : getTileJoinGroup(belowFg, 'fg') === fgGroup;
        const joinLeft = getTileJoinGroup(leftFg, 'fg') === fgGroup;
        drawTileWithSeamlessEdges(host, 
          targetCtx,
          fgId,
          px,
          py,
          joinTop,
          joinRight,
          joinBottom,
          joinLeft,
          Boolean(fgDef?.transparent),
          fgVariant
        );
      } else {
        sharedTileAtlas.drawTile(targetCtx, fgId, px, py, TILE_SIZE, getTileSpriteVariant, fgVariant);
      }

      // Skip foreground darkening/AO for transparent or emissive tiles so lights stay crisp & bright
      if (fgDef?.collision === 'solid' && !fgDef.transparent && !isEmissiveTile(fgId)) {
        drawDepthShadowRects(
          targetCtx,
          computeForegroundDepthPolishRects(px, py, TILE_SIZE, solidMask8, biomeTint)
        );
      }
    }
  }
