import type { GemTierKey } from '@data/constants/gems.ts';

export interface GemPixelSpriteSpec {
  readonly tier: GemTierKey;
  readonly name: string;
  readonly value: 1 | 5 | 10 | 50 | 100;
  /** Native pixel-art grid width in texels (rendered at 2px per texel to match Alteria's 30x30 -> 60x60 tile density) */
  readonly gridW: number;
  /** Native pixel-art grid height in texels */
  readonly gridH: number;
  /** Final world display width in px (gridW * 2) */
  readonly worldW: number;
  /** Final world display height in px (gridH * 2) */
  readonly worldH: number;
  /** Glint anchor in texels (relative to sprite top-left) */
  readonly glintTexelX: number;
  readonly glintTexelY: number;
  /** Subtle ambient glow tint for shadow/sparkle accents */
  readonly glowColor: string;
  readonly palette: Record<string, string>;
  readonly grid: readonly string[];
}

export const GEM_TEXEL_SCALE = 2;

/**
 * Hand-crafted pixel-art gem sprites for all 5 denomination tiers.
 *
 * Palette legend:
 *  '.' = transparent
 *  'o' = dark hue-shifted outer contour (bottom/right)
 *  'O' = lit selective outer contour (top/left)
 *  'd' = deep pavilion shadow facet
 *  's' = secondary shadow facet
 *  'b' = primary gem body
 *  'm' = bright crown midtone
 *  'h' = sunlit bevel highlight
 *  'c' = luminous inner refractive core
 *  'w' = pure starlight specular peak
 */
export const GEM_SPRITE_SPECS: Record<GemTierKey, GemPixelSpriteSpec> = {
  // 1 Gem — Citrine Shard (7x9 texels -> 14x18 world px): crisp teardrop/kite crystal
  yellow: {
    tier: 'yellow',
    name: 'Citrine Shard',
    value: 1,
    gridW: 7,
    gridH: 9,
    worldW: 14,
    worldH: 18,
    glintTexelX: 2,
    glintTexelY: 2,
    glowColor: 'rgba(250, 204, 21, 0.34)',
    palette: {
      o: '#3d1c04',
      O: '#6b340a',
      d: '#8a4107',
      s: '#b86209',
      b: '#e5960b',
      m: '#facc15',
      h: '#fef08a',
      c: '#fde047',
      w: '#fffef0',
    },
    grid: [
      '...O...',
      '..OhO..',
      '.OwhmO.',
      'OwhbmsO',
      'OhbcmsO',
      'ObcbdsO',
      '.Obsdo.',
      '..Odo..',
      '...o...',
    ],
  },

  // 5 Gems — Sapphire Brilliant (9x9 texels -> 18x18 world px): classic faceted diamond-octagon cut
  blue: {
    tier: 'blue',
    name: 'Sapphire Brilliant',
    value: 5,
    gridW: 9,
    gridH: 9,
    worldW: 18,
    worldH: 18,
    glintTexelX: 2,
    glintTexelY: 1,
    glowColor: 'rgba(56, 189, 248, 0.38)',
    palette: {
      o: '#081b3a',
      O: '#0f396b',
      d: '#0b4478',
      s: '#0369a1',
      b: '#0284c7',
      m: '#38bdf8',
      h: '#bae6fd',
      c: '#7dd3fc',
      w: '#f0f9ff',
    },
    grid: [
      '..OOOOO..',
      '.OhwhhmO.',
      'OwhmmbbsO',
      'OhmmcbbsO',
      'Obmcbbsdo',
      '.Obsbsdo.',
      '..Obsdo..',
      '...odo...',
      '....o....',
    ],
  },

  // 10 Gems — Ruby Crown (9x11 texels -> 18x22 world px): sharp hexagonal royal ruby cut with pointed crest & keel
  red: {
    tier: 'red',
    name: 'Ruby Crown',
    value: 10,
    gridW: 9,
    gridH: 11,
    worldW: 18,
    worldH: 22,
    glintTexelX: 2,
    glintTexelY: 2,
    glowColor: 'rgba(244, 63, 94, 0.40)',
    palette: {
      o: '#3b0712',
      O: '#6b1024',
      d: '#881337',
      s: '#be123c',
      b: '#e11d48',
      m: '#fb7185',
      h: '#fecdd3',
      c: '#fda4af',
      w: '#fff1f2',
    },
    grid: [
      '....O....',
      '...OhO...',
      '..OwhmO..',
      '.OwhmbsO.',
      'OwhcmbbsO',
      'Ohccbbsdo',
      'Obmcbssdo',
      '.Obsbsdo.',
      '..Obsdo..',
      '...Odo...',
      '....o....',
    ],
  },

  // 50 Gems — Emerald Prism (11x12 texels -> 22x24 world px): iconic stepped octagonal royal emerald cut with crisp inner table
  green: {
    tier: 'green',
    name: 'Emerald Prism',
    value: 50,
    gridW: 11,
    gridH: 12,
    worldW: 22,
    worldH: 24,
    glintTexelX: 2,
    glintTexelY: 2,
    glowColor: 'rgba(52, 211, 153, 0.42)',
    palette: {
      o: '#03281b',
      O: '#0b4c33',
      d: '#065f46',
      s: '#059669',
      b: '#10b981',
      m: '#34d399',
      h: '#a7f3d0',
      c: '#6ee7b7',
      w: '#ecfdf5',
    },
    grid: [
      '..OOOOOOO..',
      '.OhwhhhmmO.',
      'OwhmhhbmbsO',
      'OhmhccbbbsO',
      'OmhcwcbbbsO',
      'Omhccbbbsdo',
      'Obmhcbbsddo',
      'Obmmbbsdddo',
      'Obsbbsddddo',
      'Obsddddddoo',
      '.Odsddddoo.',
      '..ooooooo..',
    ],
  },

  // 100 Gems — Void-Amethyst Sovereign (13x14 texels -> 26x28 world px): crowned astral tri-crystal
  purple: {
    tier: 'purple',
    name: 'Void-Amethyst Sovereign',
    value: 100,
    gridW: 13,
    gridH: 14,
    worldW: 26,
    worldH: 28,
    glintTexelX: 5,
    glintTexelY: 2,
    glowColor: 'rgba(192, 132, 252, 0.46)',
    palette: {
      o: '#1f073d',
      O: '#471575',
      d: '#581c87',
      s: '#7e22ce',
      b: '#9333ea',
      m: '#c084fc',
      h: '#e9d5ff',
      c: '#d8b4fe',
      w: '#faf5ff',
    },
    grid: [
      '......O......',
      '.....OhO.....',
      '....OwhmO....',
      '...OwhhbmO...',
      '.O.Ohmmbso.O.',
      'OhOOmhcbsoOmO',
      'ObOOmwccboObo',
      'OsOOmccbdoOso',
      '.oOOmbsddoOo.',
      '..oObsdddoo..',
      '...Obsdddo...',
      '....Osddo....',
      '.....Odo.....',
      '......o......',
    ],
  },
};

const gemSpriteCache = new Map<GemTierKey, HTMLCanvasElement>();

/**
 * Renders a gem tier spec onto a 2D canvas context at integer pixel scale (`scale` px per texel).
 * Useful both for offscreen sprite baking and headless unit test validation.
 */
export function drawGemTierPixels(
  ctx: CanvasRenderingContext2D,
  tier: GemTierKey,
  offsetX = 0,
  offsetY = 0,
  scale = GEM_TEXEL_SCALE
): { width: number; height: number; drawnPixels: number } {
  const spec = GEM_SPRITE_SPECS[tier];
  let drawnPixels = 0;
  for (let row = 0; row < spec.grid.length; row++) {
    const line = spec.grid[row];
    for (let col = 0; col < line.length; col++) {
      const ch = line[col];
      if (ch === '.') continue;
      const color = spec.palette[ch];
      if (!color) continue;
      ctx.fillStyle = color;
      ctx.fillRect(offsetX + col * scale, offsetY + row * scale, scale, scale);
      drawnPixels += 1;
    }
  }
  return {
    width: spec.gridW * scale,
    height: spec.gridH * scale,
    drawnPixels,
  };
}

/**
 * Returns a cached crisp offscreen canvas for the requested gem tier at native 2px-per-texel scale.
 */
export function getGemSprite(tier: GemTierKey): HTMLCanvasElement {
  const cached = gemSpriteCache.get(tier);
  if (cached) return cached;
  const spec = GEM_SPRITE_SPECS[tier];
  const canvas = document.createElement('canvas');
  canvas.width = spec.worldW;
  canvas.height = spec.worldH;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.imageSmoothingEnabled = false;
    drawGemTierPixels(ctx, tier, 0, 0, GEM_TEXEL_SCALE);
  }
  gemSpriteCache.set(tier, canvas);
  return canvas;
}
