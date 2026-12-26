import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { SCENERY_THEME_SPECS } from '@data/items/index.ts';
import {
  drawBaselineBiomeBackdrop,
  drawNexusHyperspaceBackdrop,
  drawSceneryThemeBackdrop,
  drawTitleStarryNightBackdrop,
} from '@client/rendering/engineBackdrops.ts';
import { computeSignatureEventEnvelope } from '@client/rendering/sceneryThemeRenderers.ts';

function createMockCtx(counter: { ops: number }) {
  const ctx = {
    fillStyle: '#000000',
    strokeStyle: '#000000',
    globalAlpha: 1,
    imageSmoothingEnabled: false,
    lineWidth: 1,
    save() {},
    restore() {},
    clearRect() {},
    fillRect() {
      counter.ops++;
    },
    strokeRect() {
      counter.ops++;
    },
    beginPath() {},
    moveTo() {},
    lineTo() {},
    closePath() {},
    arc() {},
    fill() {
      counter.ops++;
    },
    stroke() {
      counter.ops++;
    },
    drawImage() {
      counter.ops++;
    },
    createLinearGradient() {
      return { addColorStop() {} };
    },
    createRadialGradient() {
      return { addColorStop() {} };
    },
  } as unknown as CanvasRenderingContext2D;

  return ctx;
}

describe('World Backdrops', () => {
  it('renders Title, Hub, all baseline biomes, and all 16 scenery themes cleanly at full and compact sizes', () => {
    const prevDocument = (globalThis as { document?: unknown }).document;
    const offscreenCounter = { ops: 0 };

    (globalThis as { document?: unknown }).document = {
      createElement(tag: string) {
        assert.equal(tag, 'canvas');
        const offscreenCtx = createMockCtx(offscreenCounter);
        return {
          width: 0,
          height: 0,
          getContext() {
            return offscreenCtx;
          },
        };
      },
    };

    try {
      const titleCounter = { ops: 0 };
      drawTitleStarryNightBackdrop(createMockCtx(titleCounter), 1280, 720, 4200);
      assert.ok(titleCounter.ops > 0, 'title backdrop should emit drawing ops');

      const nexusCounter = { ops: 0 };
      drawNexusHyperspaceBackdrop(createMockCtx(nexusCounter), 1280, 720, 4200);
      assert.ok(nexusCounter.ops > 0, 'nexus backdrop should emit drawing ops');

      const biomes = [
        { biome: 'temperate', variant: 'standard' },
        { biome: 'arctic_tundra', variant: 'standard' },
        { biome: 'desert_blast', variant: 'standard' },
        { biome: 'cave_blast', variant: 'mine_shaft' },
      ] as const;

      for (const entry of biomes) {
        const fullCounter = { ops: 0 };
        drawBaselineBiomeBackdrop(createMockCtx(fullCounter), 1280, 720, 4200, entry.biome, entry.variant, 120, 0);
        assert.ok(fullCounter.ops > 0, `baseline biome ${entry.biome} should emit drawing ops`);

        const compactCounter = { ops: 0 };
        drawBaselineBiomeBackdrop(createMockCtx(compactCounter), 320, 112, 4200, entry.biome, entry.variant, 0, 0, 1);
        assert.ok(compactCounter.ops > 0, `compact biome ${entry.biome} should emit drawing ops`);
      }

      assert.equal(SCENERY_THEME_SPECS.length, 16, 'expected 16 scenery specs including baseline');
      for (const spec of SCENERY_THEME_SPECS) {
        const fullCounter = { ops: 0 };
        drawSceneryThemeBackdrop(createMockCtx(fullCounter), 1280, 720, 5600, spec.theme, 180, -12);
        assert.ok(fullCounter.ops > 0, `scenery theme ${spec.theme} full viewport should draw`);

        const compactCounter = { ops: 0 };
        drawSceneryThemeBackdrop(createMockCtx(compactCounter), 320, 112, 5600, spec.theme, 0, 0, 1);
        assert.ok(compactCounter.ops > 0, `scenery theme ${spec.theme} compact preview should draw`);
      }

      assert.ok(offscreenCounter.ops > 1000, 'offscreen sprite/layer builders should populate caches');
    } finally {
      if (prevDocument === undefined) {
        delete (globalThis as { document?: unknown }).document;
      } else {
        (globalThis as { document?: unknown }).document = prevDocument;
      }
    }
  });

  it('computes bounded signature event envelopes', () => {
    const idle = computeSignatureEventEnvelope(0.5, 24, 6, 0, false);
    assert.equal(idle.active, true);
    assert.ok(idle.intensity >= 0 && idle.intensity <= 1);

    const quiet = computeSignatureEventEnvelope(18, 24, 6, 0, false);
    assert.equal(quiet.active, false);
    assert.equal(quiet.intensity, 0);
  });
});
