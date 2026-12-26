import {
  BLOCKGROVE_ART_THEME as THEME,
  deriveColorRamp,
  shadeHex,
} from "@data/visuals/artTheme.ts";
import { CATALOG, type ItemDefinition as ItemDef } from "@data/items/index.ts";
import { getWingSpriteSheetImage } from "@client/assets/character/playerSpriteHD.ts";
import { notifyExternalSpriteReady } from "@client/assets/textureOverrides.ts";
import { drawCrop30Sprite } from "@client/assets/crops/cropArt.ts";
import { drawKnightAuraCatalogIcon30 } from "@client/assets/character/wearableKnightAuraArt.ts";
import { drawSciFiArmorCatalogIcon30 } from "@client/assets/character/wearableSciFiArmorArt.ts";
import { drawModernStructuralTile30 } from "@client/assets/blocks/modernStructuralArt30.ts";
import { drawRedesignedBlock30 } from "@client/assets/blocks/blockTextures30.ts";
import { drawPondItem30 } from "@client/assets/items/pondArt.ts";
import { applyItem25DPolishToCanvas } from "@client/assets/blocks/itemTexture25D.ts";
import {
  CATALOG_TEX30_SIZE,
  bevel30,
  drawDiamond30,
  isFarmableExcluded,
  px,
  rect,
  tex30Cache,
} from "@client/assets/catalogArt30/primitives.ts";
import { drawCoreItem30 } from "@client/assets/catalogArt30/coreItems.ts";
import { drawWearableItem30 } from "@client/assets/catalogArt30/wearablesItems.ts";
import { drawSpecialItem30 } from "@client/assets/catalogArt30/specialItems.ts";

export { CATALOG_TEX30_SIZE };

export function drawCatalogItemRaw30(
  ctx: CanvasRenderingContext2D,
  itemId: number,
  def: ItemDef | undefined = CATALOG[itemId],
  variant = 0,
  seamless = false
): boolean {
  if (itemId === 0 || isFarmableExcluded(itemId)) return false;

  const out = THEME.ink.outline;
  if (drawCrop30Sprite(ctx, itemId, out)) return true;
  if (itemId >= 414 && itemId <= 453 && drawKnightAuraCatalogIcon30(ctx, itemId, out)) {
    return true;
  }
  if (itemId >= 454 && itemId <= 473 && drawSciFiArmorCatalogIcon30(ctx, itemId, out)) {
    return true;
  }
  if (itemId >= 1140 && itemId <= 1169 && drawModernStructuralTile30(ctx, itemId, out, variant, seamless)) {
    return true;
  }
  if (itemId >= 1300 && itemId <= 1329 && drawPondItem30(ctx, itemId)) {
    return true;
  }
  if (drawRedesignedBlock30(ctx, itemId, def, out, variant, seamless)) {
    return true;
  }
  const p = def?.colorPrimary ?? "#64748b";
  const s = def?.colorSecondary ?? "#334155";
  const a = def?.colorAccent ?? "#cbd5e1";

  if (drawCoreItem30(ctx, itemId, def, variant, seamless, p, s, a, out)) return true;
  if (drawWearableItem30(ctx, itemId, def, variant, seamless, p, s, a, out)) return true;
  if (drawSpecialItem30(ctx, itemId, def, variant, seamless, p, s, a, out)) return true;

  // Ornate Alteria Cosmic Aether Relic Core (for any dynamic or custom item ID)
  const ramp = deriveColorRamp(p);
  bevel30(ctx, 0, 0, 30, 30, ramp.base, ramp.highlight, ramp.shadow, ramp.outline);
  bevel30(ctx, 3, 3, 24, 24, shadeHex(ramp.base, -0.22), ramp.shadow, ramp.highlight, ramp.outline);
  for (const [cx, cy] of [
    [2, 2],
    [25, 2],
    [2, 25],
    [25, 25],
  ]) {
    rect(ctx, cx, cy, 3, 3, "#f5b942");
    px(ctx, cx, cy, "#fef08a");
    px(ctx, cx + 2, cy + 2, "#92400e");
  }
  rect(ctx, 14, 5, 2, 20, "#38bdf8");
  rect(ctx, 5, 14, 20, 2, "#38bdf8");
  drawDiamond30(ctx, 15, 15, 7, 7, a, "#ffffff", s, ramp.outline);
  drawDiamond30(ctx, 15, 15, 3, 3, "#e0f2fe", "#ffffff", "#38bdf8", "#0284c7");
  return true;
}

/**
 * Compatibility helper that draws the 30-bit item texture onto a 48x48 or arbitrary canvas context.
 */
export function drawCatalogItemRaw48(
  ctx: CanvasRenderingContext2D,
  itemId: number,
  def: ItemDef | undefined = CATALOG[itemId]
): boolean {
  if (itemId === 0 || isFarmableExcluded(itemId)) return false;
  return drawCatalogItemRaw30(ctx, itemId, def);
}

/**
 * Returns a cached native 30x30 (30-bit) HTMLCanvasElement for the given non-farmable itemId.
 */
export function getCatalogItemTexture30(
  itemId: number,
  def: ItemDef | undefined = CATALOG[itemId],
  variant = 0,
  seamless = false
): HTMLCanvasElement | null {
  if (itemId === 0 || isFarmableExcluded(itemId)) return null;
  const v = ((variant % 4) + 4) % 4;
  const cacheKey = itemId * 8 + v + (seamless ? 1_000_000 : 0);
  const cached = tex30Cache.get(cacheKey);
  if (cached) return cached;

  if (typeof document === 'undefined') return null;

  const c30 = document.createElement('canvas');
  c30.width = CATALOG_TEX30_SIZE;
  c30.height = CATALOG_TEX30_SIZE;
  const ctx30 = c30.getContext('2d')!;
  ctx30.imageSmoothingEnabled = false;

  if (!drawCatalogItemRaw30(ctx30, itemId, def, v, seamless)) return null;
  applyItem25DPolishToCanvas(ctx30, CATALOG_TEX30_SIZE, CATALOG_TEX30_SIZE, itemId, def, seamless);

  if (itemId === 410 || itemId === 411 || itemId === 412 || itemId === 413) {
    const imgAsset = getWingSpriteSheetImage(itemId);
    if (imgAsset && (!imgAsset.complete || imgAsset.naturalWidth === 0)) {
      imgAsset.addEventListener(
        'load',
        () => {
          tex30Cache.delete(cacheKey);
          notifyExternalSpriteReady([itemId]);
        },
        { once: true }
      );
      return c30;
    }
  }

  tex30Cache.set(cacheKey, c30);
  return c30;
}

/**
 * Renders the 30-bit (30x30) item texture onto a target canvas context (e.g. 60x60 tile or 48x48 icon)
 * using crisp nearest-neighbor scaling.
 */
export function drawCatalogItem30(
  ctx: CanvasRenderingContext2D,
  itemId: number,
  def: ItemDef | undefined = CATALOG[itemId],
  targetWidth = 60,
  targetHeight = 60,
  variant = 0,
  seamless = false
): boolean {
  if (itemId === 0 || isFarmableExcluded(itemId)) return false;
  const tex30 = getCatalogItemTexture30(itemId, def, variant, seamless);
  if (!tex30) {
    // Headless Node test environment fallback
    return drawCatalogItemRaw30(ctx, itemId, def, variant, seamless);
  }
  const prevSmooth = ctx.imageSmoothingEnabled;
  ctx.imageSmoothingEnabled = false;
  ctx.drawImage(tex30, 0, 0, CATALOG_TEX30_SIZE, CATALOG_TEX30_SIZE, 0, 0, targetWidth, targetHeight);
  ctx.imageSmoothingEnabled = prevSmooth;
  return true;
}
