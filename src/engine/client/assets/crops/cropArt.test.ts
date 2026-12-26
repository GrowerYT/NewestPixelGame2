import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { CROP_SPECS } from '@data/items/index.ts';
import {
  computeContinuousCropScale,
  drawCrop30Sprite,
  drawPlantedCropStage,
  type CropGrowthStageName,
} from '@client/assets/crops/cropArt.ts';
import type { PlantedTree } from '@authority/generators/StandardWorldGenerator.ts';

function createMockCtx() {
  let fillRectCount = 0;
  let drawImageCount = 0;
  const ops: string[] = [];
  const ctx = {
    fillStyle: '#000000',
    globalAlpha: 1,
    font: '',
    save() {},
    restore() {},
    fillRect(x: number, y: number, w: number, h: number) {
      fillRectCount++;
      ops.push(`${ctx.fillStyle}:${Math.round(x)},${Math.round(y)},${Math.round(w)},${Math.round(h)}`);
    },
    drawImage() {
      drawImageCount++;
    },
    measureText(text: string) {
      return { width: text.length * 6 };
    },
    fillText() {},
  } as unknown as CanvasRenderingContext2D;
  return {
    ctx,
    get fillRectCount() {
      return fillRectCount;
    },
    get drawImageCount() {
      return drawImageCount;
    },
    signature() {
      return ops.join('|');
    },
  };
}

describe('computeContinuousCropScale', () => {
  it('monotonically grows across stages and keeps growing stages strictly static', () => {
    const samples: [CropGrowthStageName, number][] = [
      ['planted', 0.0],
      ['planted', 0.08],
      ['sprout', 0.12],
      ['sprout', 0.25],
      ['young', 0.35],
      ['young', 0.55],
      ['developing', 0.65],
      ['developing', 0.9],
      ['mature', 1.0],
    ];
    let prev = 0;
    for (const [stage, progress] of samples) {
      const res = computeContinuousCropScale(stage, progress, 1234, 1.5);
      assert.ok(res.stageScale >= prev, `Expected ${res.stageScale} >= ${prev} at ${stage}/${progress}`);
      prev = res.stageScale;
      if (stage !== 'mature') {
        assert.equal(res.sway, 0);
        assert.equal(res.bob, 0);
      }
    }
    assert.equal(prev, 1.0);
  });
});

describe('drawPlantedCropStage', () => {
  it('renders all 20 crop species uniquely across all 5 growth stages and fertilizer states without calling getTileSprite when planted', () => {
    assert.equal(CROP_SPECS.length, 20);

    const progressByStage: [CropGrowthStageName, number][] = [
      ['planted', 0.05],
      ['sprout', 0.2],
      ['young', 0.45],
      ['developing', 0.75],
      ['mature', 1.0],
    ];

    for (const [stage, progress] of progressByStage) {
      const speciesSignatures = new Map<string, string>();
      for (const spec of CROP_SPECS) {
        for (const fertilizerKind of [undefined, 'speed', 'yield'] as const) {
          const mock = createMockCtx();
          let spriteCalls = 0;
          const plant: PlantedTree = {
            x: 5,
            y: 10,
            seedId: spec.seedId,
            plantedAt: 0,
            maturityAt: 10000,
            fertilizerKind,
            ownerId: 'test',
          };
          drawPlantedCropStage(
            mock.ctx,
            plant,
            48,
            96,
            1500,
            Math.round(progress * 10000),
            () => {
              spriteCalls++;
              return {} as HTMLCanvasElement;
            }
          );
          assert.ok(mock.fillRectCount > 0, `Expected drawing calls for ${spec.keyBase}/${stage}`);
          if (stage === 'planted') {
            assert.equal(
              spriteCalls,
              0,
              `Planted ${spec.keyBase} should render bespoke soil/seed markers, not raw inventory icon`
            );
          }
          if (fertilizerKind === undefined) {
            const sig = mock.signature();
            assert.ok(
              !speciesSignatures.has(sig),
              `Expected unique ${stage} visual signature for ${spec.keyBase}, collided with ${speciesSignatures.get(sig)}`
            );
            speciesSignatures.set(sig, spec.keyBase);
          }
        }
      }
      assert.equal(
        speciesSignatures.size,
        20,
        `Expected 20 distinct crop renders at stage ${stage}`
      );
    }
  });

  it('produces 5 distinct progressive frames per crop species', () => {
    const progressByStage: [CropGrowthStageName, number][] = [
      ['planted', 0.05],
      ['sprout', 0.2],
      ['young', 0.45],
      ['developing', 0.75],
      ['mature', 1.0],
    ];
    for (const spec of CROP_SPECS) {
      const stageSigs = new Set<string>();
      for (const [stage, progress] of progressByStage) {
        const mock = createMockCtx();
        const plant: PlantedTree = {
          x: 5,
          y: 10,
          seedId: spec.seedId,
          plantedAt: 0,
          maturityAt: 10000,
          ownerId: 'test',
        };
        drawPlantedCropStage(mock.ctx, plant, 48, 96, 1500, Math.round(progress * 10000), () => ({}) as HTMLCanvasElement);
        assert.ok(
          !stageSigs.has(mock.signature()),
          `Expected stage ${stage} of ${spec.keyBase} to differ from earlier stages`
        );
        stageSigs.add(mock.signature());
      }
      assert.equal(stageSigs.size, 5, `Expected 5 unique frames for ${spec.keyBase}`);
    }
  });
});

describe('drawCrop30Sprite', () => {
  it('renders all 20 crops uniquely across seed, block, and harvested produce variants', () => {
    const seedSigs = new Set<string>();
    const blockSigs = new Set<string>();
    const itemSigs = new Set<string>();
    for (const spec of CROP_SPECS) {
      for (const [itemId, set, label] of [
        [spec.seedId, seedSigs, 'seed'],
        [spec.blockId, blockSigs, 'block'],
        [spec.cropItemId, itemSigs, 'produce'],
      ] as const) {
        const mock = createMockCtx();
        const handled = drawCrop30Sprite(mock.ctx, itemId);
        assert.equal(handled, true, `Expected drawCrop30Sprite to handle itemId ${itemId} (${spec.name})`);
        assert.ok(mock.fillRectCount > 30, `Expected rich pixel output for ${spec.name} ${label}`);
        set.add(mock.signature());
      }
    }
    assert.equal(seedSigs.size, 20);
    assert.equal(blockSigs.size, 20);
    assert.equal(itemSigs.size, 20);
  });
});
