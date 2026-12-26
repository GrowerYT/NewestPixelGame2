import { getCropSpec } from '@data/items/index.ts';
import { TILE_SIZE } from '@data/constants/index.ts';
import { getPlantGrowthState } from '@bridge/sharedContracts.ts';
import { COSMIC_CANVAS_FONTS } from '@data/visuals/uiTheme.ts';
import type { PlantedTree } from '@bridge/sharedContracts.ts';
import {
  type CropDrawContext,
  type CropGrowthStageName,
  createCropDrawContext,
  getSoilBedVariant,
  wSoilBed,
} from '@client/assets/crops/primitives.ts';
import { drawCrop30Sprite } from '@client/assets/crops/produceArt30.ts';
import { STAGE_RENDERERS_A } from '@client/assets/crops/stageRenderersA.ts';
import { STAGE_RENDERERS_B } from '@client/assets/crops/stageRenderersB.ts';

export type { CropGrowthStageName };
export { drawCrop30Sprite };

const SPECIES_RENDERERS: Record<string, (d: CropDrawContext) => number> = {
  ...STAGE_RENDERERS_A,
  ...STAGE_RENDERERS_B,
};

/**
 * Continuous micro-growth interpolation between the 5 crop stages.
 * Growing stages remain strictly static (sway = 0, bob = 0); only mature harvest-ready plants animate.
 */
export function computeContinuousCropScale(
  stage: CropGrowthStageName,
  progress: number,
  animNowMs = 0,
  seedKey = 0
): { stageScale: number; sway: number; bob: number } {
  const p = Math.max(0, Math.min(1, progress));
  let stageScale: number;
  if (stage === 'planted') {
    stageScale = 0.08 + (p / 0.1) * 0.1;
  } else if (stage === 'sprout') {
    const local = Math.max(0, Math.min(1, (p - 0.1) / 0.2));
    stageScale = 0.22 + local * 0.18;
  } else if (stage === 'young') {
    const local = Math.max(0, Math.min(1, (p - 0.3) / 0.3));
    stageScale = 0.44 + local * 0.24;
  } else if (stage === 'developing') {
    const local = Math.max(0, Math.min(1, (p - 0.6) / 0.4));
    stageScale = 0.72 + local * 0.24;
  } else {
    stageScale = 1.0;
  }

  if (stage !== 'mature') {
    return { stageScale: Math.min(1, stageScale), sway: 0, bob: 0 };
  }
  const sway = Math.round(Math.sin(animNowMs * 0.0026 + seedKey) * 1.8);
  const bob = Math.round(Math.sin(animNowMs * 0.0044 + seedKey * 1.3) * 0.9);
  return { stageScale: 1.0, sway, bob };
}

/**
 * Shared Harvest-Ready aura for both mature soil-sown crops and mature planted trees/plants:
 * soft ground-level glow, warm rim shimmer pixels, and staggered rising sparkle motes.
 */
export function drawHarvestReadyAura(
  ctx: CanvasRenderingContext2D,
  cx: number,
  baseY: number,
  canopyTopY: number,
  width: number,
  animNowMs: number,
  seedKey: number,
  accentColor: string,
  isLegendary: boolean,
  scale: number
): void {
  const pulse = (Math.sin(animNowMs * 0.0045 + seedKey) + 1) * 0.5;
  const glowColor = isLegendary ? '#fbbf24' : accentColor;
  const r = Math.max(10, Math.round(width * 0.55));

  ctx.save();
  // Soft warm ground-level glow
  ctx.globalAlpha = 0.14 + pulse * 0.1;
  ctx.fillStyle = glowColor;
  const gw = Math.round(width * 0.92);
  const gh = Math.max(4, Math.round(7 * scale));
  ctx.fillRect(Math.round(cx - gw * 0.5), Math.round(baseY - gh * 0.5), gw, gh);
  ctx.globalAlpha = 0.08 + pulse * 0.06;
  ctx.fillRect(
    Math.round(cx - gw * 0.62),
    Math.round(baseY - gh * 0.3),
    Math.round(gw * 1.24),
    Math.max(3, Math.round(gh * 0.6))
  );

  // Warm rim shimmer dots hugging upper crown
  const shimmer = (Math.sin(animNowMs * 0.0065 + seedKey * 1.7) + 1) * 0.5;
  if (shimmer > 0.25) {
    ctx.globalAlpha = 0.55 + shimmer * 0.35;
    ctx.fillStyle = isLegendary ? '#fef08a' : '#fffbeb';
    const rimSz = Math.max(1, Math.round(2 * scale));
    ctx.fillRect(Math.round(cx - r * 0.45), Math.round(canopyTopY + 1), rimSz, rimSz);
    ctx.fillRect(Math.round(cx + r * 0.3), Math.round(canopyTopY + Math.round(3 * scale)), rimSz, rimSz);
  }

  // 3 staggered rising plus-shaped pixel sparkle motes
  const height = Math.max(18, baseY - canopyTopY);
  for (let i = 0; i < 3; i++) {
    const phase = (((animNowMs * 0.00055 + seedKey * 0.23 + i * 0.33) % 1) + 1) % 1;
    const my = Math.round(baseY - 6 * scale - phase * (height + 10 * scale));
    const mx = Math.round(cx + (i - 1) * width * 0.3 + Math.sin(phase * Math.PI * 2 + i) * 3 * scale);
    const alpha = Math.sin(phase * Math.PI) * 0.88;
    if (alpha <= 0.1) continue;
    ctx.globalAlpha = alpha;
    ctx.fillStyle = i === 1 || isLegendary ? '#fef08a' : '#ffffff';
    const arm = Math.max(1, Math.round(1.5 * scale));
    ctx.fillRect(mx, my - arm, 1, arm * 2 + 1);
    ctx.fillRect(mx - arm, my, arm * 2 + 1, 1);
  }
  ctx.restore();
}

/**
 * Draws the in-world bespoke 2.5D 5-stage crop growth sprite (planted -> sprout -> young -> developing -> mature)
 * with species-specific soil beds, unique botanical morphology per crop, static crisp growing frames,
 * fertilizer mineral FX, and harvest-ready aura + READY! badge.
 */
export function drawPlantedCropStage(
  ctx: CanvasRenderingContext2D,
  plant: PlantedTree,
  sx: number,
  sy: number,
  animNowMs: number,
  wallNowMs: number,
  _getTileSprite: (itemId: number) => HTMLCanvasElement
): void {
  const spec = getCropSpec(plant.seedId);
  const { stage, progress } = getPlantGrowthState(plant, wallNowMs);
  const seedKey = plant.x * 0.73 + plant.y * 0.31;
  const { stageScale, sway, bob } = computeContinuousCropScale(stage, progress, animNowMs, seedKey);

  const d = createCropDrawContext(
    ctx,
    spec,
    sx,
    sy,
    stage,
    stageScale,
    sway,
    bob,
    animNowMs,
    seedKey,
    plant.fertilizerKind
  );
  const { scale, cx, moundY, isMature, isPlanted, accent } = d;

  // Sculpted 2.5D soil bed tailored to each species' real habitat
  wSoilBed(d, getSoilBedVariant(spec?.keyBase));

  // Soft aura behind mature crop so produce pops crisply in front
  if (isMature) {
    const estTop =
      spec?.archetype === 'stalk' || spec?.archetype === 'vine' || spec?.keyBase === 'persimmon'
        ? moundY - Math.round(52 * scale)
        : moundY - Math.round(36 * scale);
    drawHarvestReadyAura(
      ctx,
      cx + Math.round(sway * 0.5),
      moundY,
      estTop,
      Math.round(42 * scale),
      animNowMs,
      seedKey,
      accent,
      spec?.rarity === 'legendary',
      scale
    );
  }

  // Render bespoke species growth stage (falls back to turnip only if unknown seedId)
  const renderer = (spec && SPECIES_RENDERERS[spec.keyBase]) || STAGE_RENDERERS_A.turnip;
  const canopyTopY = renderer(d);

  // Fertilizer sparkle pulse when planted
  if (isPlanted && plant.fertilizerKind) {
    const pulse = (Math.sin(animNowMs * 0.006 + plant.x * 1.1) + 1) * 0.5;
    if (pulse > 0.35) {
      ctx.fillStyle = plant.fertilizerKind === 'speed' ? '#6ee7b7' : '#fde047';
      ctx.fillRect(
        cx + Math.round((pulse - 0.5) * 20 * scale),
        moundY - Math.round((4 + pulse * 6) * scale),
        Math.max(1, Math.round(2 * scale)),
        Math.max(1, Math.round(2 * scale))
      );
    }
    return;
  }

  // Rising fertilizer micro-motes while growing
  if (plant.fertilizerKind && !isMature && !isPlanted) {
    const moteColor = plant.fertilizerKind === 'speed' ? '#6ee7b7' : '#fde047';
    ctx.fillStyle = moteColor;
    for (let i = 0; i < 2; i++) {
      const phase = (((animNowMs * 0.0007 + plant.x * 0.31 + i * 0.5) % 1) + 1) % 1;
      const mx = cx + Math.round((i === 0 ? -9 : 9) * scale + Math.sin(phase * 6) * 2 * scale);
      const my = moundY - Math.round((6 + phase * 22) * scale);
      ctx.fillRect(mx, my, Math.max(1, Math.round(2 * scale)), Math.max(1, Math.round(2 * scale)));
    }
  }

  // Harvest-Ready badge positioned cleanly above actual crop crown top
  if (isMature) {
    const bounce = Math.sin(animNowMs * 0.007 + plant.x) * 2;
    const badgeTop = Math.min(sy + Math.round(2 * scale), canopyTopY - Math.round(10 * scale)) + bounce;
    ctx.font = COSMIC_CANVAS_FONTS.mono(8, 700);
    const tag = 'READY!';
    const tw = ctx.measureText(tag).width;
    const bx = Math.round(cx - tw / 2 - 4);
    const by = Math.round(badgeTop - 6);
    ctx.fillStyle = '#052e16';
    ctx.fillRect(bx - 1, by - 1, tw + 8, 13);
    ctx.fillStyle = spec?.rarity === 'legendary' ? '#b45309' : '#15803d';
    ctx.fillRect(bx, by, tw + 6, 11);
    ctx.fillStyle = '#fef08a';
    ctx.fillText(tag, bx + 3, by + 8);
  }
}

export { TILE_SIZE };
