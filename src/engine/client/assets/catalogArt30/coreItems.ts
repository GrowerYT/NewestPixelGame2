import { ITEM_IDS, type ItemDefinition as ItemDef } from "@data/items/index.ts";
import { getWingSpriteSheetImage } from "@client/assets/character/playerSpriteHD.ts";
import {
  THEME,
  bevel30,
  deriveColorRamp,
  dither30,
  drawBricks30,
  drawDiamond30,
  drawDisc30,
  drawFish30,
  drawFishingRod30,
  drawFragment30,
  drawIngot30,
  drawLine30,
  drawOreVeinTile30,
  drawPickaxe30,
  drawRawOreChunk30,
  drawStoneMatrix30,
  drawWoodPlanks30,
  hueShiftHex,
  mixHex,
  prng,
  px,
  rect,
  selectOutlineColor,
  shadeHex,
} from "@client/assets/catalogArt30/primitives.ts";

export function drawCoreItem30(
  ctx: CanvasRenderingContext2D,
  itemId: number,
  def: ItemDef | undefined,
  variant: number,
  seamless: boolean,
  p: string,
  s: string,
  a: string,
  out: string
): boolean {
  void def; void variant; void seamless; void p; void s; void a; void out;
  switch (itemId) {
    // =========================================================================
    // 1. CORE TOOLS, PRIMITIVES, LOCKS, FLUIDS, MACHINES & SCROLL (1..157)
    // =========================================================================
    case 1: {
      // Builder Fist — Armored leather builder gauntlet with brass knuckle plates
      bevel30(ctx, 6, 9, 18, 14, '#d97706', '#fbbf24', '#92400e', out);
      // Four articulated fingers across top
      for (let f = 0; f < 4; f++) {
        bevel30(ctx, 6 + f * 4, 6, 5, 6, '#f59e0b', '#fde68a', '#b45309', out);
      }
      // Thumb tucked across front
      bevel30(ctx, 4, 13, 8, 5, '#f59e0b', '#fde68a', '#b45309', out);
      // Studded leather wrist cuff
      bevel30(ctx, 7, 21, 16, 6, '#78350f', '#a16207', '#451a03', out);
      for (const rx of [10, 15, 20]) {
        px(ctx, rx, 23, '#fde047');
        px(ctx, rx, 12, '#fef08a');
      }
      return true;
    }

    case 2: {
      // Tinker Wrench — Forged chrome-vanadium S-spanner with calibration dial
      drawLine30(ctx, 7, 23, 22, 8, out, 7);
      drawLine30(ctx, 7, 23, 22, 8, '#64748b', 5);
      drawLine30(ctx, 7, 22, 21, 8, '#cbd5e1', 2);
      // Upper open jaw at (21, 8)
      bevel30(ctx, 17, 3, 10, 9, '#94a3b8', '#f8fafc', '#475569', out);
      rect(ctx, 21, 3, 5, 5, 'rgba(0,0,0,0)');
      rect(ctx, 21, 4, 4, 4, out);
      // Worm-gear adjustment dial
      rect(ctx, 17, 10, 4, 2, '#38bdf8');
      // Lower ring-spanner eye at (7, 23)
      drawDisc30(ctx, 7, 23, 4.5, '#94a3b8', '#f8fafc', '#475569', out);
      drawDisc30(ctx, 7, 23, 1.8, '#0f172a', '#38bdf8', '#0f172a', out);
      return true;
    }

    case 3: {
      // Sky background — Stratospheric azure gradient with fluffy cumulus cloud
      for (let y = 0; y < 30; y++) {
        const t = y / 29;
        rect(ctx, 0, y, 30, 1, mixHex('#38bdf8', '#bae6fd', t));
      }
      drawDisc30(ctx, 11, 15, 4.5, '#f8fafc', '#ffffff', '#cbd5e1', '#94a3b8');
      drawDisc30(ctx, 16, 14, 5.2, '#ffffff', '#ffffff', '#cbd5e1', '#94a3b8');
      drawDisc30(ctx, 21, 16, 3.8, '#f8fafc', '#ffffff', '#cbd5e1', '#94a3b8');
      return true;
    }

    case 10: {
      // Abyssal Bedrock — Indestructible dark tectonic plates with void-violet seams
      drawStoneMatrix30(ctx, '#1e293b', '#0f172a', '#475569', 10, 'cobble');
      // Deep interlocking obsidian plates & abyssal runes
      for (const [bx, by, bw, bh] of [
        [2, 2, 12, 11],
        [15, 2, 13, 12],
        [2, 14, 14, 14],
        [17, 15, 11, 13],
      ]) {
        bevel30(ctx, bx, by, bw, bh, '#1e293b', '#475569', '#090d16', out);
        px(ctx, bx + 2, by + 2, '#6366f1');
        px(ctx, bx + bw - 3, by + bh - 3, '#312e81');
      }
      return true;
    }

    case 100: {
      // World Gate (Entrance Portal) — Tapered 2.5D astral-basalt & brass archway matching 1×2 world sprite
      // Stepped crown apex & arch crest
      rect(ctx, 12, 0, 6, 2, out);
      rect(ctx, 13, 1, 4, 1, '#fef08a');
      rect(ctx, 7, 2, 16, 3, out);
      rect(ctx, 8, 3, 14, 2, '#64748b');
      rect(ctx, 8, 3, 8, 1, '#94a3b8');
      rect(ctx, 3, 4, 24, 4, out);
      rect(ctx, 4, 5, 22, 3, '#3b4760');
      rect(ctx, 4, 5, 11, 1, '#64748b');
      rect(ctx, 22, 5, 4, 3, '#1e293b');

      // Twin fluted basalt pillars with sunlit left bevel, brass trim rails, and cyan conduit runes
      rect(ctx, 2, 8, 6, 18, out);
      rect(ctx, 3, 8, 4, 18, '#3b4760');
      rect(ctx, 3, 8, 1, 18, '#94a3b8');
      rect(ctx, 6, 8, 1, 18, '#f59e0b');
      rect(ctx, 6, 10, 1, 4, '#fef08a');

      rect(ctx, 22, 8, 6, 18, out);
      rect(ctx, 23, 8, 4, 18, '#3b4760');
      rect(ctx, 26, 8, 1, 18, '#1e293b');
      rect(ctx, 23, 8, 1, 18, '#eab308');

      // Waist bracket flanges + pillar rune gems
      rect(ctx, 1, 15, 2, 4, out);
      rect(ctx, 2, 16, 1, 2, '#94a3b8');
      rect(ctx, 27, 15, 2, 4, out);
      rect(ctx, 27, 16, 1, 2, '#64748b');
      for (const ry of [11, 16, 21]) {
        rect(ctx, 4, ry, 1, 2, '#38bdf8');
        px(ctx, 4, ry, '#e0f2fe');
        rect(ctx, 25, ry, 1, 2, '#38bdf8');
        px(ctx, 25, ry, '#e0f2fe');
      }

      // Inner gilded brass vault arch rim
      rect(ctx, 8, 6, 14, 1, '#fef08a');
      rect(ctx, 7, 7, 2, 2, '#f59e0b');
      rect(ctx, 21, 7, 2, 2, '#eab308');

      // Crown diamond keystone gem
      rect(ctx, 12, 1, 6, 6, out);
      rect(ctx, 13, 2, 4, 4, '#eab308');
      px(ctx, 13, 2, '#fef08a');
      rect(ctx, 14, 3, 2, 2, '#38bdf8');
      px(ctx, 14, 3, '#ffffff');

      // Swirling cyan-indigo dimensional membrane inside aperture (x = 7..22, y = 8..25)
      for (let y = 8; y < 26; y++) {
        for (let x = 7; x < 23; x++) {
          if (y === 8 && (x < 9 || x > 20)) continue;
          const dx = x - 14.5;
          const dy = (y - 16.5) * 0.72;
          const r = Math.hypot(dx, dy);
          const angle = Math.atan2(dy, dx) + r * 0.52;
          const swirl = Math.sin(angle * 2);
          if (r < 2.0) px(ctx, x, y, '#ffffff');
          else if (swirl > 0.35) px(ctx, x, y, '#7dd3fc');
          else if (swirl > -0.25) px(ctx, x, y, '#0284c7');
          else px(ctx, x, y, '#312e81');
        }
      }

      // Grounded threshold plinth with brass corner brackets & glowing cyan rail
      rect(ctx, 0, 25, 30, 5, out);
      rect(ctx, 1, 26, 28, 3, '#3b4760');
      rect(ctx, 1, 26, 28, 1, '#cbd5e1');
      rect(ctx, 1, 25, 5, 4, out);
      rect(ctx, 2, 26, 3, 2, '#eab308');
      px(ctx, 2, 26, '#fef08a');
      rect(ctx, 24, 25, 5, 4, out);
      rect(ctx, 25, 26, 3, 2, '#eab308');
      rect(ctx, 7, 27, 16, 2, out);
      rect(ctx, 9, 27, 12, 1, '#38bdf8');
      rect(ctx, 13, 27, 4, 1, '#ffffff');
      return true;
    }

    case ITEM_IDS.NOTICE_BOARD: {
      // Announcements Board — Elevated obsidian-brass marquee suspended on twin slim stanchions
      // Twin stanchion legs & grounded base feet
      rect(ctx, 6, 19, 3, 9, out);
      rect(ctx, 7, 19, 1, 8, '#64748b');
      rect(ctx, 4, 26, 7, 3, out);
      rect(ctx, 5, 27, 5, 1, '#d97706');
      rect(ctx, 21, 19, 3, 9, out);
      rect(ctx, 22, 19, 1, 8, '#475569');
      rect(ctx, 19, 26, 7, 3, out);
      rect(ctx, 20, 27, 5, 1, '#d97706');
      // Elevated 2:1 obsidian display frame
      bevel30(ctx, 1, 3, 28, 17, '#3b4760', '#64748b', '#090d16', out);
      rect(ctx, 3, 5, 24, 13, '#090d16');
      rect(ctx, 4, 6, 22, 11, '#0f172a');
      // Cyan header strip & bulletin rows
      rect(ctx, 5, 7, 20, 3, '#0284c7');
      rect(ctx, 6, 8, 18, 1, '#7dd3fc');
      rect(ctx, 5, 12, 13, 1, '#fef08a');
      rect(ctx, 20, 12, 4, 1, '#34d399');
      rect(ctx, 5, 15, 11, 1, '#cbd5e1');
      rect(ctx, 20, 15, 4, 1, '#38bdf8');
      // Corner brass brackets
      for (const [bx, by] of [[1, 3], [26, 3], [1, 17], [26, 17]]) {
        rect(ctx, bx, by, 3, 3, '#eab308');
        px(ctx, bx, by, '#fef08a');
      }
      return true;
    }

    case ITEM_IDS.GATEWAY_PANEL: {
      // Gateway Panel — Tapered astral-basalt pedestal interactive control console
      // Grounded pedestal base & tapered column
      bevel30(ctx, 6, 25, 18, 4, '#2b3448', '#64748b', '#090d16', out);
      bevel30(ctx, 10, 18, 10, 8, '#1e293b', '#475569', '#090d16', out);
      rect(ctx, 14, 19, 2, 6, '#38bdf8');
      // Angled brass-rimmed interactive control desk
      bevel30(ctx, 5, 14, 20, 5, '#d97706', '#fde047', '#78350f', out);
      rect(ctx, 7, 16, 16, 2, '#0f172a');
      rect(ctx, 8, 16, 3, 1, '#38bdf8');
      rect(ctx, 12, 16, 3, 1, '#34d399');
      rect(ctx, 17, 16, 5, 1, '#fef08a');
      // Upper rune stasis display head
      bevel30(ctx, 7, 3, 16, 12, '#334155', '#64748b', '#090d16', out);
      rect(ctx, 9, 5, 12, 8, '#0b1530');
      rect(ctx, 12, 6, 6, 6, '#1e3a8a');
      rect(ctx, 13, 7, 4, 4, '#38bdf8');
      rect(ctx, 14, 8, 2, 2, '#e0f2fe');
      return true;
    }

    case 101: {
      // World Lock — Royal sunforged gold vault lock with ruby crown crest
      // Heavy steel shackle at top
      bevel30(ctx, 7, 1, 16, 10, '#cbd5e1', '#ffffff', '#64748b', out);
      rect(ctx, 11, 4, 8, 7, '#0f172a');
      // Ornate gold lock body
      bevel30(ctx, 2, 9, 26, 20, '#eab308', '#fef08a', '#a16207', out);
      bevel30(ctx, 4, 11, 22, 16, '#f59e0b', '#fde047', '#b45309', out);
      // Royal ruby & emerald corner gems
      for (const [gx, gy, col] of [
        [6, 13, '#ef4444'],
        [22, 13, '#ef4444'],
        [6, 23, '#10b981'],
        [22, 23, '#10b981'],
      ] as const) {
        rect(ctx, gx, gy, 2, 2, col);
        px(ctx, gx, gy, '#ffffff');
      }
      // Center crown emblem & glowing keyhole
      rect(ctx, 11, 13, 8, 3, '#dc2626');
      px(ctx, 11, 12, '#fef08a');
      px(ctx, 14, 12, '#fef08a');
      px(ctx, 18, 12, '#fef08a');
      drawDisc30(ctx, 15, 20, 2.5, '#0f172a', '#38bdf8', '#0f172a', '#fef08a');
      rect(ctx, 14, 21, 2, 4, '#0f172a');
      return true;
    }

    case 102: {
      // Builder Area Lock (Small Lock) — Burnished bronze padlock with emerald indicator
      bevel30(ctx, 8, 2, 14, 10, '#94a3b8', '#f8fafc', '#475569', out);
      rect(ctx, 11, 5, 8, 7, '#0f172a');
      bevel30(ctx, 4, 10, 22, 18, '#d97706', '#fcd34d', '#78350f', out);
      bevel30(ctx, 6, 12, 18, 14, '#b45309', '#f59e0b', '#451a03', out);
      // Keyhole & emerald status gem
      drawDisc30(ctx, 15, 18, 2.2, '#0f172a', '#4ade80', '#0f172a', '#fcd34d');
      rect(ctx, 14, 19, 2, 4, '#0f172a');
      rect(ctx, 8, 14, 2, 2, '#22c55e');
      px(ctx, 8, 14, '#ffffff');
      return true;
    }

    case 103: {
      // Personal Vending Machine — Lit display cabinet with shelves, price screen & chute
      bevel30(ctx, 2, 1, 26, 28, '#0284c7', '#7dd3fc', '#0c4a6e', out);
      // Top illuminated header banner
      bevel30(ctx, 4, 3, 22, 5, '#0f172a', '#38bdf8', '#020617', out);
      rect(ctx, 6, 5, 18, 1, '#fde047');
      // Glass display window (left) with 2 merchandise shelves
      bevel30(ctx, 4, 9, 15, 13, '#082f49', '#38bdf8', '#041e30', out);
      rect(ctx, 5, 14, 13, 1, '#94a3b8');
      rect(ctx, 5, 19, 13, 1, '#94a3b8');
      // Merchandise items on shelves
      rect(ctx, 6, 11, 3, 3, '#f43f5e');
      rect(ctx, 10, 11, 3, 3, '#22c55e');
      rect(ctx, 14, 11, 3, 3, '#eab308');
      rect(ctx, 6, 16, 3, 3, '#a855f7');
      rect(ctx, 10, 16, 3, 3, '#38bdf8');
      rect(ctx, 14, 16, 3, 3, '#f97316');
      // Right control strip: coin slot & keypad
      bevel30(ctx, 20, 9, 6, 13, '#1e293b', '#64748b', '#0f172a', out);
      rect(ctx, 22, 11, 2, 2, '#facc15');
      rect(ctx, 21, 15, 4, 4, '#38bdf8');
      // Bottom pickup flap
      bevel30(ctx, 4, 23, 22, 5, '#0f172a', '#475569', '#020617', out);
      rect(ctx, 8, 25, 14, 1, '#38bdf8');
      return true;
    }

    case 110: {
      // Shallow Water Block — Cascading crystalline spring with whitecap foam & caustics
      bevel30(ctx, 0, 0, 30, 30, '#0284c7', '#7dd3fc', '#0369a1', '#0c4a6e');
      for (let y = 2; y < 28; y++) {
        for (let x = 2; x < 28; x++) {
          const wave = Math.sin(x * 0.45 + y * 0.3) + Math.cos(y * 0.55 - x * 0.25);
          if (y <= 5) px(ctx, x, y, y <= 3 ? '#ffffff' : '#bae6fd');
          else if (wave > 1.15) px(ctx, x, y, '#e0f2fe');
          else if (wave > 0.45) px(ctx, x, y, '#38bdf8');
          else if (wave < -0.65) px(ctx, x, y, '#0369a1');
        }
      }
      return true;
    }

    case 113: {
      // Ocean Water Block — Rolling deep-cobalt oceanic current with sapphire swells & sea-spray crest
      bevel30(ctx, 0, 0, 30, 30, '#1d4ed8', '#60a5fa', '#1e3a8a', '#172554');
      for (let y = 2; y < 28; y++) {
        for (let x = 2; x < 28; x++) {
          const swell = Math.sin(x * 0.38 + y * 0.42) + Math.cos(y * 0.48 - x * 0.3);
          if (y <= 5) px(ctx, x, y, y <= 3 ? '#e0f2fe' : '#93c5fd');
          else if (swell > 1.1) px(ctx, x, y, '#bfdbfe');
          else if (swell > 0.4) px(ctx, x, y, '#3b82f6');
          else if (swell < -0.6) px(ctx, x, y, '#172554');
        }
      }
      return true;
    }

    case 114: {
      // Darkdepth Water Block — High-pressure abyssal trench water with bioluminescent violet-cyan currents
      bevel30(ctx, 0, 0, 30, 30, '#312e81', '#818cf8', '#1e1b4b', '#090d16');
      for (let y = 2; y < 28; y++) {
        for (let x = 2; x < 28; x++) {
          const abyss = Math.sin(x * 0.42 + y * 0.36) + Math.cos(y * 0.52 - x * 0.28);
          if (y <= 5) px(ctx, x, y, y <= 3 ? '#c7d2fe' : '#6366f1');
          else if (abyss > 1.2) px(ctx, x, y, '#38bdf8');
          else if (abyss > 0.45) px(ctx, x, y, '#4f46e5');
          else if (abyss < -0.6) px(ctx, x, y, '#0f0e26');
        }
      }
      return true;
    }

    case 111: {
      // Acid Vat — Industrial hazard tank brimming with bubbling neon-lime acid
      bevel30(ctx, 0, 0, 30, 30, '#166534', '#4ade80', '#052e16', out);
      // Hazard stripe top & bottom rims
      for (let x = 1; x < 29; x++) {
        const stripe = ((x + 1) >> 1) % 2 === 0 ? '#facc15' : '#1e293b';
        px(ctx, x, 1, stripe);
        px(ctx, x, 2, stripe);
        px(ctx, x, 27, stripe);
        px(ctx, x, 28, stripe);
      }
      // Bubbling corrosive fluid interior
      rect(ctx, 2, 4, 26, 22, '#15803d');
      rect(ctx, 2, 4, 26, 4, '#bef264');
      rect(ctx, 2, 8, 26, 5, '#4ade80');
      for (const [bx, by, br] of [
        [7, 12, 2.2],
        [15, 16, 2.8],
        [22, 11, 2.0],
        [11, 21, 1.8],
        [20, 20, 2.2],
      ]) {
        drawDisc30(ctx, bx, by, br, '#86efac', '#ecfccb', '#16a34a', '#14532d');
      }
      return true;
    }

    case 112: {
      // Bounce Pad — Coiled spring-steel launcher with crimson-gold chevron cushion
      rect(ctx, 0, 0, 30, 30, 'rgba(0,0,0,0)');
      // Heavy steel baseplate
      bevel30(ctx, 2, 23, 26, 6, '#475569', '#94a3b8', '#1e293b', out);
      // Twin coiled steel springs
      for (let sy = 12; sy <= 22; sy += 3) {
        bevel30(ctx, 6, sy, 18, 3, '#cbd5e1', '#ffffff', '#64748b', out);
      }
      // High-visibility launcher cushion pad on top
      bevel30(ctx, 1, 5, 28, 8, '#e11d48', '#fda4af', '#881337', out);
      // Upward launch chevrons
      for (const cx of [8, 15, 22]) {
        px(ctx, cx, 7, '#fef08a');
        px(ctx, cx - 1, 8, '#fef08a');
        px(ctx, cx + 1, 8, '#fef08a');
        px(ctx, cx - 2, 9, '#facc15');
        px(ctx, cx + 2, 9, '#facc15');
      }
      return true;
    }

    case 120: {
      // Stone Furnace (Redesigned) — Basalt & riveted iron foundry with chimney cap, heat gauge & blazing hearth
      drawBricks30(ctx, '#475569', '#1e293b', 120, { rows: 5 });
      // Flared chimney stack & dark iron collar at top
      bevel30(ctx, 8, 0, 14, 4, '#334155', '#94a3b8', '#0f172a', out);
      bevel30(ctx, 2, 3, 26, 5, '#334155', '#cbd5e1', '#0f172a', out);
      // Corner brass rivets & thermal dial gauge
      px(ctx, 4, 5, '#f59e0b');
      px(ctx, 25, 5, '#f59e0b');
      drawDisc30(ctx, 15, 5, 2.3, '#fde047', '#ffffff', '#ea580c', out);
      // Heavy iron arch frame around firebox
      bevel30(ctx, 5, 9, 20, 16, '#1e293b', '#64748b', '#020617', out);
      // Roaring multi-layer coal/magma hearth
      rect(ctx, 7, 11, 16, 12, '#7c2d12');
      rect(ctx, 8, 13, 14, 10, '#ea580c');
      rect(ctx, 9, 15, 12, 8, '#f59e0b');
      rect(ctx, 11, 18, 8, 5, '#fef08a');
      rect(ctx, 13, 20, 4, 3, '#ffffff');
      // Forged iron grate bars
      for (const gx of [10, 14, 18, 21]) {
        rect(ctx, gx, 11, 1, 12, '#0f172a');
      }
      // Ash tray base plate
      bevel30(ctx, 4, 25, 22, 4, '#334155', '#94a3b8', '#0f172a', out);
      rect(ctx, 12, 26, 6, 2, '#f59e0b');
      return true;
    }

    case 121: {
      // BFG Auto-Collector — Magnetic vacuum harvester with glowing cyan vortex turbine
      bevel30(ctx, 1, 1, 28, 28, '#0f172a', '#38bdf8', '#020617', out);
      bevel30(ctx, 3, 3, 24, 24, '#1e293b', '#64748b', '#090d16', out);
      // Gold magnetic bus coils on all 4 sides
      rect(ctx, 12, 1, 6, 3, '#facc15');
      rect(ctx, 12, 26, 6, 3, '#facc15');
      rect(ctx, 1, 12, 3, 6, '#facc15');
      rect(ctx, 26, 12, 3, 6, '#facc15');
      // Central cyan plasma turbine core
      drawDisc30(ctx, 15, 15, 8.5, '#0284c7', '#7dd3fc', '#0c4a6e', out);
      drawDisc30(ctx, 15, 15, 5.2, '#22d3ee', '#cffafe', '#0284c7', out);
      drawDisc30(ctx, 15, 15, 2.2, '#ffffff', '#ffffff', '#67e8f9', '#0284c7');
      return true;
    }

    case 122: {
      // Exchange Terminal — Financial brokerage console with live candlestick chart & keypad
      bevel30(ctx, 1, 1, 28, 28, '#1e293b', '#64748b', '#0f172a', out);
      // Gold marquee header
      bevel30(ctx, 3, 2, 24, 5, '#b45309', '#fde047', '#78350f', out);
      // Dark green CRT trading screen
      bevel30(ctx, 3, 7, 24, 14, '#052e16', '#22c55e', '#022c22', out);
      // Grid lines & rising green/gold candlestick bars
      for (const [cx, cy, ch, col] of [
        [6, 16, 3, '#ef4444'],
        [9, 14, 4, '#22c55e'],
        [12, 13, 5, '#4ade80'],
        [15, 15, 3, '#ef4444'],
        [18, 11, 6, '#4ade80'],
        [21, 9, 7, '#facc15'],
        [24, 8, 8, '#fde047'],
      ] as const) {
        rect(ctx, cx, cy, 2, ch, col);
        px(ctx, cx, cy - 1, '#ffffff');
      }
      // Brass keyboard deck at bottom
      bevel30(ctx, 3, 22, 24, 6, '#334155', '#94a3b8', '#0f172a', out);
      for (let kx = 5; kx <= 23; kx += 3) {
        rect(ctx, kx, 24, 2, 2, kx === 23 ? '#22c55e' : '#eab308');
      }
      return true;
    }

    case 123: {
      // Mining Shaft Scroll — Rolled expedition vellum with gilded dowels & crimson wax seal
      // Top & bottom wooden scroll rollers with gold finials
      bevel30(ctx, 3, 3, 24, 4, '#92400e', '#f59e0b', '#451a03', out);
      bevel30(ctx, 3, 23, 24, 4, '#92400e', '#f59e0b', '#451a03', out);
      rect(ctx, 2, 4, 2, 2, '#fde047');
      rect(ctx, 26, 4, 2, 2, '#fde047');
      rect(ctx, 2, 24, 2, 2, '#fde047');
      rect(ctx, 26, 24, 2, 2, '#fde047');
      // Parchment body
      bevel30(ctx, 5, 6, 20, 18, '#fde68a', '#fef9c3', '#d97706', out);
      // Map contour lines & shaft diagram
      rect(ctx, 8, 9, 14, 1, '#92400e');
      rect(ctx, 8, 12, 10, 1, '#b45309');
      rect(ctx, 8, 15, 12, 1, '#b45309');
      // Crimson wax seal with gold ribbon at bottom-right
      drawDisc30(ctx, 19, 19, 3.2, '#dc2626', '#fca5a5', '#7f1d1d', out);
      px(ctx, 19, 19, '#fde047');
      return true;
    }

    case 124: {
      // Ore Crusher — Slate-steel industrial pulverizer with funnel hopper, serrated crushing jaws & cyan conduits
      // Wide top steel hopper
      bevel30(ctx, 3, 1, 24, 6, '#475569', '#cbd5e1', '#1e293b', out);
      rect(ctx, 6, 2, 18, 3, '#0f172a');
      // Ore pellets sitting inside hopper throat
      px(ctx, 10, 3, '#f59e0b');
      px(ctx, 15, 2, '#38bdf8');
      px(ctx, 19, 3, '#e2e8f0');
      // Armored chassis housing
      bevel30(ctx, 2, 7, 26, 18, '#1e293b', '#64748b', '#090d16', out);
      // Twin glowing cyan hydro-core side conduits
      rect(ctx, 4, 9, 2, 13, '#0284c7');
      rect(ctx, 4, 11, 2, 9, '#67e8f9');
      rect(ctx, 24, 9, 2, 13, '#0284c7');
      rect(ctx, 24, 11, 2, 9, '#67e8f9');
      // Recessed crushing bay
      bevel30(ctx, 7, 9, 16, 12, '#020617', '#334155', '#020617', out);
      // Opposing serrated steel crusher teeth
      for (const ty of [11, 14, 17]) {
        rect(ctx, 8, ty, 5, 2, '#94a3b8');
        px(ctx, 13, ty + 1, '#e2e8f0');
        rect(ctx, 17, ty, 5, 2, '#94a3b8');
        px(ctx, 16, ty, '#e2e8f0');
      }
      // Mineral spark between crushing jaws
      px(ctx, 14, 14, '#67e8f9');
      px(ctx, 15, 15, '#ffffff');
      // Bottom output extraction chute & bolts
      bevel30(ctx, 5, 25, 20, 4, '#334155', '#94a3b8', '#0f172a', out);
      rect(ctx, 10, 26, 10, 2, '#020617');
      rect(ctx, 12, 26, 6, 1, '#38bdf8');
      return true;
    }

    // =========================================================================
    // 2. 7 TIERED PICKAXES, FARMING HOE & 6 TIERED FISHING RODS (130..143)
    // =========================================================================
    case 130: {
      // 1. Wooden Branchaxe — Gnarled timber branchaxe with twine lashings & leaf sprout
      drawPickaxe30(ctx, '#9c6b3b', '#5c3c1e', '#cfa36e', '#784820', false);
      // Twine cross-lashing around collar (18..20, 8..10)
      px(ctx, 18, 9, '#fde68a');
      px(ctx, 19, 10, '#d97706');
      px(ctx, 20, 9, '#fde68a');
      // Tiny green leaf sprout on the wooden branch head
      px(ctx, 12, 3, '#166534');
      px(ctx, 13, 3, '#4ade80');
      px(ctx, 13, 2, '#86efac');
      return true;
    }
    case 131: {
      // 2. Stonetip Pickaxe — Chipped flint & quarry stone head lashed to ash handle
      drawPickaxe30(ctx, '#94a3b8', '#475569', '#e2e8f0', '#8b5a2b', false);
      // Rawhide cord lashing at collar
      px(ctx, 18, 9, '#b45309');
      px(ctx, 19, 9, '#f59e0b');
      px(ctx, 20, 10, '#b45309');
      return true;
    }
    case 132: {
      // 3. Cooper Pickaxe — Hammered burnished copper pickaxe with warm metallic sheen
      drawPickaxe30(ctx, '#e07a3c', '#7c3818', '#fdba74', '#6b4222', false);
      px(ctx, 19, 9, '#fef08a');
      return true;
    }
    case 133: {
      // Farming Hoe — Curved steel cultivator blade on long timber handle
      drawLine30(ctx, 4, 25, 22, 7, out, 5);
      drawLine30(ctx, 4, 25, 22, 7, '#a16207', 3);
      drawLine30(ctx, 4, 24, 21, 7, '#f59e0b', 1);
      // Single curved cultivator blade sweeping down-right from (20, 6) to (26, 15)
      bevel30(ctx, 18, 4, 9, 5, '#cbd5e1', '#ffffff', '#475569', out);
      bevel30(ctx, 22, 8, 5, 8, '#94a3b8', '#f8fafc', '#334155', out);
      rect(ctx, 23, 14, 3, 2, '#facc15');
      return true;
    }
    case 134: {
      // 4. Iron Pickaxe — Tempered forged-iron pickaxe with polished steel bevels
      drawPickaxe30(ctx, '#cbd5e1', '#475569', '#ffffff', '#78350f', false);
      px(ctx, 19, 9, '#38bdf8');
      return true;
    }
    case 141: {
      // 5. Titanium Pickaxe — Orbital aerospace titanium with cyan diamond-beveled tips
      drawPickaxe30(ctx, '#7dd3fc', '#334155', '#f0f9ff', '#1e293b', false);
      px(ctx, 8, 5, '#38bdf8');
      px(ctx, 24, 19, '#38bdf8');
      px(ctx, 19, 9, '#f59e0b');
      return true;
    }
    case 142: {
      // 6. Crstalic Pickaxe — Resonant prism-crystal pickaxe pulsing with arcane lattice energy
      drawPickaxe30(ctx, '#c084fc', '#4c1d95', '#38bdf8', '#1e1b4b', true);
      px(ctx, 19, 9, '#f0abfc');
      return true;
    }
    case 143: {
      // 7. Universium Pickaxe — Cosmic singularity pickaxe in stellar gold & dark-matter violet
      drawPickaxe30(ctx, '#fbbf24', '#581c87', '#fef08a', '#311042', true);
      // Singularity star core at collar
      drawDiamond30(ctx, 19, 9, 2.5, 2.5, '#38bdf8', '#ffffff', '#7e22ce', out);
      px(ctx, 6, 8, '#e879f9');
      px(ctx, 21, 3, '#38bdf8');
      px(ctx, 27, 16, '#fde047');
      return true;
    }
    case 135: {
      // 1. Toy of a Rod — Bright playful red/yellow/blue plastic novelty rod
      drawFishingRod30(ctx, '#ef4444', '#1d4ed8', '#fde047', 1);
      // Extra playful yellow star sticker on reel
      px(ctx, 10, 20, '#fde047');
      return true;
    }
    case 136: {
      // 2. Rusty&Dusty Rod — Weathered oxidized scrap-iron & patina rod
      drawFishingRod30(ctx, '#b45309', '#57534e', '#a8a29e', 2);
      // Patina verdigris flecks
      px(ctx, 13, 15, '#5eead4');
      px(ctx, 17, 11, '#5eead4');
      return true;
    }
    case 137: {
      // 3. Hobbyist Fishing Rod — Balanced emerald fiberglass rod with brass reel
      drawFishingRod30(ctx, '#10b981', '#065f46', '#fcd34d', 3);
      return true;
    }
    case 138: {
      // 4. Competitive Fishing Rod — Tournament carbon-cyan rod with precision drag
      drawFishingRod30(ctx, '#38bdf8', '#1e3a8a', '#f0f9ff', 4);
      return true;
    }
    case 139: {
      // 5. Reinforced Strongman Rod — Heavy-duty steel & amber-gold braced winch rod
      drawFishingRod30(ctx, '#f59e0b', '#334155', '#fef08a', 5);
      // Reinforced steel cross-brace between reel and mid-blank
      drawLine30(ctx, 10, 17, 14, 14, '#94a3b8', 1);
      return true;
    }
    case 140: {
      // 6. Universal Master Rod — Apex celestial magenta-gold-cyan angler rod
      drawFishingRod30(ctx, '#e879f9', '#311042', '#38bdf8', 6);
      drawDiamond30(ctx, 10, 20, 2.5, 2.5, '#fbbf24', '#ffffff', '#7e22ce', out);
      return true;
    }

    // =========================================================================
    // 3. SHARE LOCKS, WORLDCORE, NPCS, WORLD BLAST & LOOTBOX (150..157)
    // =========================================================================
    case 150:
    case 151:
    case 152: {
      // Micro / Small / Cover Share Locks — Co-op guild locks with linked dual keyholes
      const tier = itemId - 150; // 0, 1, 2
      bevel30(ctx, 7, 2, 16, 9, '#cbd5e1', '#ffffff', '#475569', out);
      rect(ctx, 10, 5, 10, 6, '#0f172a');
      bevel30(ctx, 3, 9, 24, 19, p, a, s, out);
      bevel30(ctx, 5, 11, 20, 15, s, p, shadeHex(s, -0.25), out);
      // Linked twin keyholes symbolizing shared access
      drawDisc30(ctx, 11, 17, 2.0, '#0f172a', a, '#0f172a', '#ffffff');
      drawDisc30(ctx, 19, 17, 2.0, '#0f172a', a, '#0f172a', '#ffffff');
      rect(ctx, 13, 17, 4, 1, '#fef08a');
      rect(ctx, 10, 19, 2, 4, '#0f172a');
      rect(ctx, 18, 19, 2, 4, '#0f172a');
      // Tier pips along top of lock body
      for (let i = 0; i <= tier; i++) {
        rect(ctx, 11 + i * 3, 12, 2, 2, '#fef08a');
      }
      return true;
    }

    case 153: {
      // WorldCore — Celestial golden-cyan reactor orb inside an obsidian astrolabe frame
      bevel30(ctx, 1, 1, 28, 28, '#1e293b', '#64748b', '#090d16', out);
      // Golden corner astrolabe brackets
      for (const [cx, cy] of [
        [2, 2],
        [22, 2],
        [2, 22],
        [22, 22],
      ]) {
        bevel30(ctx, cx, cy, 6, 6, '#eab308', '#fef08a', '#a16207', out);
      }
      // Outer golden gyro ring & inner radiant cyan core
      drawDisc30(ctx, 15, 15, 9.5, '#f59e0b', '#fef08a', '#92400e', out);
      drawDisc30(ctx, 15, 15, 6.5, '#0284c7', '#7dd3fc', '#0c4a6e', out);
      drawDisc30(ctx, 15, 15, 3.2, '#e0f2fe', '#ffffff', '#38bdf8', '#0284c7');
      return true;
    }

    case 154: {
      return false;
    }

    case 155: {
      // World Blast — Bundled plasma demolition charges with digital countdown timer
      bevel30(ctx, 2, 2, 26, 26, '#1e293b', '#64748b', '#090d16', out);
      // Three vertical crimson dynamite/plasma cylinders
      for (const cx of [5, 12, 19]) {
        bevel30(ctx, cx, 4, 6, 22, '#dc2626', '#fca5a5', '#7f1d1d', out);
      }
      // Steel binding straps & central digital detonator display
      bevel30(ctx, 3, 11, 24, 8, '#334155', '#94a3b8', '#0f172a', out);
      bevel30(ctx, 9, 12, 12, 6, '#052e16', '#4ade80', '#022c22', out);
      rect(ctx, 11, 14, 8, 2, '#fef08a');
      return true;
    }

    case 156: {
      return false;
    }

    case 157: {
      // Starter Supply Lootbox — Iron-bound oak treasure chest with glowing golden star clasp
      bevel30(ctx, 2, 4, 26, 23, '#b45309', '#f59e0b', '#78350f', out);
      drawWoodPlanks30(ctx, '#b45309', 157);
      // Gold reinforcement corner brackets & vertical straps
      for (const sx of [5, 21]) {
        bevel30(ctx, sx, 2, 4, 26, '#eab308', '#fef08a', '#a16207', out);
      }
      // Horizontal lid seam with glowing cyan-gold loot seam
      rect(ctx, 1, 12, 28, 3, out);
      rect(ctx, 2, 13, 26, 1, '#38bdf8');
      // Center golden shield clasp
      bevel30(ctx, 11, 10, 8, 8, '#facc15', '#ffffff', '#b45309', out);
      rect(ctx, 14, 13, 2, 3, '#0f172a');
      return true;
    }

    case 158: {
      // Pixobyte Digichange — Cryptographic digital Bytomerge terminal with cyan/violet stock waveform
      bevel30(ctx, 0, 0, 30, 30, '#0f172a', '#06b6d4', '#020617', out);
      bevel30(ctx, 2, 2, 26, 17, '#042f2e', '#22d3ee', '#020617', out);
      // Cryptic stock ticker waveform & Pixobyte node
      drawLine30(ctx, 5, 14, 10, 10, '#10b981', 1);
      drawLine30(ctx, 10, 10, 15, 13, '#06b6d4', 1);
      drawLine30(ctx, 15, 13, 23, 6, '#a855f7', 2);
      drawDisc30(ctx, 23, 6, 2.2, '#67e8f9', '#ffffff', '#0891b2', out);
      // Lower cryptic keypad & wallet reader deck
      bevel30(ctx, 3, 20, 24, 8, '#1e1b4b', '#818cf8', '#090d16', out);
      for (const kx of [6, 11, 16, 21]) {
        rect(ctx, kx, 22, 3, 2, '#22d3ee');
        rect(ctx, kx, 25, 3, 1, '#a855f7');
      }
      return true;
    }

    case 159: {
      // Rift Gate Terminal (Icon) — Hollow arched portal ring on pedestal + circular keyslot
      // Pedestal
      bevel30(ctx, 2, 23, 26, 6, '#334155', '#64748b', '#0f172a', out);
      rect(ctx, 5, 25, 20, 2, '#0ea5e9');
      // Hollow portal arch silhouette
      drawDisc30(ctx, 15, 13, 11, '#3b4760', '#94a3b8', '#1e293b', out);
      ctx.save();
      ctx.globalCompositeOperation = 'destination-out';
      ctx.beginPath();
      ctx.arc(15, 13, 6.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
      // Keyslot medallion at lower center
      drawDisc30(ctx, 15, 21, 4.2, '#f59e0b', '#fef08a', '#92400e', out);
      drawDisc30(ctx, 15, 21, 2.0, '#090d16', '#38bdf8', '#090d16', '#38bdf8');
      px(ctx, 15, 3, '#c084fc');
      px(ctx, 6, 10, '#38bdf8');
      px(ctx, 24, 10, '#38bdf8');
      return true;
    }

    // =========================================================================
    // 4. MINING FUEL, FRAGMENTS, INGOTS, FISH, BAIT & CULINARY DISHES (200..232)
    // =========================================================================
    case 200: {
      // Coal Fuel — Pressed glossy anthracite fuel briquettes with warm ember fissures
      drawDiamond30(ctx, 11, 17, 7, 6.5, '#1e293b', '#64748b', '#090d16', out);
      drawDiamond30(ctx, 20, 17, 6.5, 6, '#334155', '#94a3b8', '#0f172a', out);
      drawDiamond30(ctx, 15, 10.5, 6, 5.5, '#1e293b', '#94a3b8', '#090d16', out);
      // Crisp specular carbon edge
      px(ctx, 14, 7, '#cbd5e1');
      px(ctx, 15, 8, '#94a3b8');
      // Glowing ember veins
      for (const [ex, ey] of [
        [10, 16],
        [11, 17],
        [19, 17],
        [15, 11],
      ]) {
        px(ctx, ex, ey, '#f97316');
        px(ctx, ex + 1, ey, '#fef08a');
      }
      return true;
    }
    case 201:
    case 202:
    case 203:
    case 204:
    case 205:
    case 206:
    case 207:
    case 208:
    case 209:
      drawFragment30(ctx, p, s, a, itemId);
      return true;

    case 210:
    case 211:
    case 212:
    case 213:
    case 214:
    case 215:
    case 216:
    case 217:
    case 218:
      drawIngot30(ctx, p, s, a, itemId);
      return true;

    case 220:
      drawFish30(ctx, p, s, a, 'minnow');
      return true;
    case 221:
      drawFish30(ctx, p, s, a, 'carp');
      return true;
    case 222:
      drawFish30(ctx, p, s, a, 'trout');
      return true;
    case 223:
      drawFish30(ctx, p, s, a, 'slimefin');
      return true;

    case 224: {
      // Starter Earthworm Bait — Tackle tin of rich soil with wriggling pink earthworms
      bevel30(ctx, 4, 13, 22, 13, '#64748b', '#cbd5e1', '#334155', out);
      bevel30(ctx, 6, 11, 18, 6, '#451a03', '#78350f', '#270e02', out);
      // Segmented wriggling worms emerging from soil
      drawLine30(ctx, 9, 13, 12, 6, out, 4);
      drawLine30(ctx, 9, 13, 12, 6, '#f472b6', 2);
      drawLine30(ctx, 16, 13, 21, 7, out, 4);
      drawLine30(ctx, 16, 13, 21, 7, '#fb7185', 2);
      px(ctx, 12, 6, '#fbcfe8');
      px(ctx, 21, 7, '#fbcfe8');
      return true;
    }

    case 230: {
      // Glacier Fillet — Plated seared arctic trout fillet with lemon & frost sparkles
      bevel30(ctx, 2, 16, 26, 9, '#e2e8f0', '#ffffff', '#94a3b8', out);
      bevel30(ctx, 5, 10, 20, 9, '#38bdf8', '#bae6fd', '#0284c7', out);
      // Grill sear marks & salmon-pink glaze
      for (const gx of [8, 13, 18]) {
        drawLine30(ctx, gx, 11, gx + 2, 17, '#0c4a6e', 1);
      }
      // Lemon wedge & herb sprig
      drawDisc30(ctx, 21, 12, 2.5, '#facc15', '#fef9c3', '#ca8a04', out);
      rect(ctx, 7, 11, 3, 2, '#4ade80');
      return true;
    }

    case 231: {
      // Miner's Chowder — Cast-iron pot brimming with golden seafood & potato chowder
      bevel30(ctx, 3, 11, 24, 15, '#334155', '#64748b', '#0f172a', out);
      bevel30(ctx, 5, 9, 20, 6, '#f59e0b', '#fef08a', '#b45309', out);
      // Herbs & potato cubes floating in broth
      rect(ctx, 9, 11, 3, 2, '#fef9c3');
      rect(ctx, 16, 11, 3, 2, '#fde047');
      rect(ctx, 13, 10, 2, 2, '#22c55e');
      // Rising steam wisps
      px(ctx, 10, 5, '#ffffff');
      px(ctx, 15, 4, '#ffffff');
      px(ctx, 20, 6, '#ffffff');
      return true;
    }

    case 232: {
      // Abyssal Luck Broth — Ornate bowl of shimmering violet-emerald broth with golden egg
      bevel30(ctx, 3, 12, 24, 14, '#4c1d95', '#c084fc', '#2e1065', out);
      rect(ctx, 5, 18, 20, 2, '#facc15');
      bevel30(ctx, 5, 9, 20, 6, '#10b981', '#a7f3d0', '#047857', out);
      drawDisc30(ctx, 12, 11, 2.2, '#fef08a', '#ffffff', '#f59e0b', out);
      // Lucky star sparkles above bowl
      px(ctx, 9, 5, '#fde047');
      px(ctx, 15, 3, '#a7f3d0');
      px(ctx, 21, 5, '#f472b6');
      return true;
    }

    // =========================================================================
    // 5. WEARABLES (401..404)
    // =========================================================================
    case 401: {
      // Sunforged Monarch Crown — Five-spired imperial gold crown with rubies & sapphires
      bevel30(ctx, 3, 15, 24, 9, '#eab308', '#fef08a', '#a16207', out);
      // Five royal spires
      for (const [sx, sh] of [
        [4, 8],
        [9, 6],
        [13, 10],
        [18, 6],
        [22, 8],
      ]) {
        bevel30(ctx, sx, 16 - sh, 4, sh, '#facc15', '#ffffff', '#b45309', out);
        px(ctx, sx + 1, 15 - sh, '#fef08a');
      }
      // Crown jewels along circlet band
      rect(ctx, 6, 18, 3, 3, '#ef4444');
      rect(ctx, 13, 17, 4, 4, '#38bdf8');
      rect(ctx, 21, 18, 3, 3, '#ef4444');
      px(ctx, 14, 18, '#ffffff');
      return true;
    }

    case 402: {
      // Frontier Ranger Hat — Saddle-leather wide-brim outback hat with scarlet feather
      bevel30(ctx, 7, 7, 16, 11, '#92400e', '#d97706', '#451a03', out);
      // Hatband & gold buckle
      rect(ctx, 8, 15, 14, 2, '#451a03');
      rect(ctx, 13, 14, 4, 3, '#facc15');
      // Wide curved brim
      bevel30(ctx, 1, 17, 28, 5, '#78350f', '#b45309', '#270e02', out);
      // Scarlet plume feather on right
      drawLine30(ctx, 19, 14, 24, 6, '#dc2626', 3);
      drawLine30(ctx, 20, 13, 24, 6, '#fca5a5', 1);
      return true;
    }

    case 403: {
      // Crystal Sight Visor — Titanium cyber-visor with glowing cyan-magenta HUD lens
      bevel30(ctx, 2, 10, 26, 11, '#334155', '#94a3b8', '#0f172a', out);
      // Panoramic wrap-around neon lens
      bevel30(ctx, 4, 12, 22, 7, '#0284c7', '#67e8f9', '#0c4a6e', out);
      rect(ctx, 6, 13, 9, 2, '#e0f2fe');
      // Targeting reticle on right side of lens
      rect(ctx, 19, 14, 3, 3, '#f43f5e');
      px(ctx, 20, 15, '#ffffff');
      return true;
    }

    case 404: {
      // Aether Feather Wings (30-bit sculpted pixel art matching 410..413) — Layered sky-cyan & alabaster pinions with golden winged harness
      const palette: Record<string, string> = {
        K: '#151b26', // Selective crisp dark outline
        W: '#ffffff', // Pure sunlit feather specular
        A: '#e0f2fe', // Alabaster-sky upper feather
        B: '#bae6fd', // Mid sky-cyan covert
        C: '#38bdf8', // Crisp cyan shadow vane
        D: '#0284c7', // Deep recess quill shadow
        G: '#fef08a', // Harness gold highlight
        M: '#eab308', // Harness gold mid
        S: '#a16207', // Harness gold shade
        J: '#67e8f9', // Central sky gem
      };
      const leftWingRows = [
        '.......KKKK...', // y=2:  golden harness wing-mount top
        '......KGGMMK..', // y=3:  sculpted crest arch
        '.....KKGMJMK..', // y=4:  sky gem socket
        '....KWWAAWWSK.', // y=5:  upper alabaster crest
        '...KWWAABBGMK.', // y=6:  gilded hinge & primary ridge
        '..KWWAC1KWAAK.', // y=7:  outer pinion & layered coverts
        '.KWWAC1KWABKWK', // y=8:  sweeping wing shoulder
        '.KWAB22KWBCKWK', // y=9:  curved covert arch
        '.KWAB2KWBC22KK', // y=10: primary vane span
        'KKAB3KABC2KWAC', // y=11: broad alabaster mid-tier
        'KWAB4KABC3KWAB', // y=12: glowing cyan trailing vanes
        'KWACKKABC3KWBC', // y=13: stepped feather tips
        'KABK.KABC4KAKK', // y=14: outer pinion notch
        'KABK.KWAC4KWK.', // y=15: scalloped secondary fringe
        'KCK..KWACKWAK.', // y=16: luminous sky outer feather
        'KWK.KWWKKWWK..', // y=17: three cascading flight plumes
        'KAK.KWAKKWAK..', // y=18: crisp sunlit shafts
        'KBK.KABKKABK..', // y=19: cyan-shaded inner vanes
        '.KK.KWBKKWBK..', // y=20: outer tip finished
        '.K..KABKKABK..', // y=21: tapering lower feathers
        '....KBCKKBCK..', // y=22: sky-cyan plume tips
        '....KBCK.KK...', // y=23: inner plume tip closed
        '....KCCK......', // y=24: trailing longest pinion
        '.....KK.......', // y=25: apex tip
      ].map((r) =>
        r
          .replace(/1/g, 'D')
          .replace(/2/g, 'C')
          .replace(/3/g, 'B')
          .replace(/4/g, 'A')
      );
      for (let ry = 0; ry < leftWingRows.length; ry++) {
        const row = leftWingRows[ry];
        const y = 2 + ry;
        for (let lx = 0; lx < row.length; lx++) {
          const ch = row[lx];
          if (ch === '.') continue;
          const color = palette[ch];
          if (!color) continue;
          px(ctx, lx, y, color);
          const mirrorColor =
            ch === 'W' && lx >= 8 ? '#e0f2fe' : ch === 'C' && lx <= 4 ? '#bae6fd' : color;
          px(ctx, 29 - lx, y, mirrorColor);
        }
      }
      // Crisp central gold harness bridge linking both wings
      bevel30(ctx, 13, 6, 4, 8, '#eab308', '#fef08a', '#a16207', out);
      rect(ctx, 14, 8, 2, 3, '#38bdf8');
      px(ctx, 14, 8, '#ffffff');
      return true;
    }

    case 405: {
      // Space Helmet (30-bit) — Pressurized white dome, cyan top beacon & comms ear-pods, slightly see-through visor
      // Outer dark ink silhouette dome
      rect(ctx, 6, 3, 18, 2, out);
      rect(ctx, 4, 5, 22, 19, out);
      rect(ctx, 6, 24, 18, 3, out);
      // White pearl dome shell shading
      rect(ctx, 7, 4, 16, 2, '#f8fafc');
      rect(ctx, 5, 6, 20, 17, '#e2e8f0');
      rect(ctx, 5, 6, 6, 15, '#ffffff');
      rect(ctx, 21, 7, 4, 15, '#94a3b8');
      rect(ctx, 7, 23, 16, 3, '#cbd5e1');
      rect(ctx, 8, 25, 14, 1, '#64748b');
      // Top glowing cyan beacon block
      bevel30(ctx, 11, 2, 8, 5, '#06b6d4', '#cffafe', '#0e7490', out);
      rect(ctx, 13, 3, 4, 2, '#67e8f9');
      // Left & Right side comms ear pods with glowing cyan vertical indicators
      bevel30(ctx, 1, 10, 5, 9, '#64748b', '#cbd5e1', '#334155', out);
      rect(ctx, 2, 12, 2, 5, '#22d3ee');
      px(ctx, 2, 12, '#cffafe');
      bevel30(ctx, 24, 10, 5, 9, '#64748b', '#cbd5e1', '#334155', out);
      rect(ctx, 26, 12, 2, 5, '#22d3ee');
      px(ctx, 26, 12, '#cffafe');
      // Visor bezel & slightly see-through tinted dark-navy viewport glass
      bevel30(ctx, 7, 8, 16, 14, '#334155', '#64748b', '#0f172a', out);
      rect(ctx, 8, 9, 14, 12, 'rgba(18, 32, 62, 0.72)');
      rect(ctx, 9, 10, 12, 10, 'rgba(30, 52, 92, 0.54)');
      // Subtle translucent visor inner tint gradient & crisp diagonal reflection streaks
      rect(ctx, 10, 11, 3, 1, '#ffffff');
      rect(ctx, 9, 12, 2, 2, '#e0f2fe');
      px(ctx, 12, 10, '#cffafe');
      px(ctx, 19, 19, '#38bdf8');
      return true;
    }

    case 406: {
      // Astro Suit (30-bit) — Pressurized torso cuirass with chest computer + linked gauntlet sleeves & EVA gloves
      // Linked left & right suit arm sleeves overlapping torso shoulder sockets
      for (const side of ['left', 'right'] as const) {
        const ax = side === 'left' ? 1 : 23;
        // Curved shoulder pauldron & segmented sleeve
        bevel30(ctx, ax, 6, 6, 13, '#e2e8f0', '#ffffff', '#94a3b8', out);
        rect(ctx, ax + 1, 11, 4, 1, '#64748b');
        // Glowing cyan wrist telemetry ring
        rect(ctx, ax, 17, 6, 3, out);
        rect(ctx, ax + 1, 18, 4, 1, '#22d3ee');
        // Dark charcoal EVA gloved hand
        bevel30(ctx, ax, 19, 6, 6, '#334155', '#64748b', '#1e293b', out);
      }
      // Central pressurized torso plate
      bevel30(ctx, 7, 3, 16, 23, '#e2e8f0', '#ffffff', '#94a3b8', out);
      // Raised circular neck seal collar + chin mic light
      bevel30(ctx, 9, 2, 12, 6, '#cbd5e1', '#ffffff', '#64748b', out);
      rect(ctx, 11, 3, 8, 3, '#1e293b');
      rect(ctx, 13, 6, 4, 2, '#06b6d4');
      px(ctx, 14, 6, '#cffafe');
      // Dark charcoal shoulder harness straps
      rect(ctx, 7, 5, 3, 6, '#334155');
      rect(ctx, 20, 5, 3, 6, '#334155');
      // Center chest life-support computer box
      bevel30(ctx, 10, 9, 10, 9, '#cbd5e1', '#ffffff', '#64748b', out);
      rect(ctx, 12, 11, 6, 2, '#22d3ee');
      rect(ctx, 12, 11, 3, 1, '#cffafe');
      rect(ctx, 12, 15, 2, 2, '#06b6d4');
      rect(ctx, 16, 15, 2, 2, '#06b6d4');
      // Lower utility waist belt & side pouches
      rect(ctx, 7, 19, 16, 5, '#334155');
      bevel30(ctx, 6, 19, 5, 6, '#475569', '#94a3b8', '#1e293b', out);
      bevel30(ctx, 19, 19, 5, 6, '#475569', '#94a3b8', '#1e293b', out);
      bevel30(ctx, 12, 20, 6, 4, '#64748b', '#cbd5e1', '#334155', out);
      px(ctx, 7, 23, '#22d3ee');
      px(ctx, 22, 23, '#22d3ee');
      return true;
    }

    case 407: {
      // Astro Pants (30-bit) — Utility belt waist, thigh plating, armored kneepads & cyan knee lights
      // Top utility belt waistband
      bevel30(ctx, 6, 2, 18, 5, '#334155', '#64748b', '#1e293b', out);
      bevel30(ctx, 12, 2, 6, 5, '#64748b', '#cbd5e1', '#334155', out);
      // Pelvic saddle & split trouser legs
      bevel30(ctx, 6, 6, 18, 8, '#e2e8f0', '#ffffff', '#94a3b8', out);
      rect(ctx, 14, 13, 2, 14, '#ffffff00');
      // Left leg
      bevel30(ctx, 6, 11, 8, 16, '#e2e8f0', '#ffffff', '#94a3b8', out);
      // Right leg
      bevel30(ctx, 16, 11, 8, 16, '#cbd5e1', '#f8fafc', '#64748b', out);
      // Clear inner crotch gap outline cleanly
      rect(ctx, 14, 14, 2, 13, 'rgba(0,0,0,0)');
      ctx.clearRect(14, 14, 2, 16);
      rect(ctx, 13, 13, 1, 14, out);
      rect(ctx, 16, 13, 1, 14, out);
      // Cyan hip pocket indicators
      rect(ctx, 7, 8, 2, 2, '#22d3ee');
      rect(ctx, 21, 8, 2, 2, '#22d3ee');
      // Rounded slate armored kneepads + cyan outer joint lights
      bevel30(ctx, 7, 15, 6, 6, '#94a3b8', '#e2e8f0', '#475569', out);
      bevel30(ctx, 17, 15, 6, 6, '#94a3b8', '#e2e8f0', '#475569', out);
      rect(ctx, 6, 17, 1, 2, '#22d3ee');
      rect(ctx, 23, 17, 1, 2, '#22d3ee');
      // Lower shin cuff rim
      rect(ctx, 7, 24, 6, 2, '#cbd5e1');
      rect(ctx, 17, 24, 6, 2, '#94a3b8');
      return true;
    }

    case 408: {
      // Astro Boots (30-bit) — Paired chunky lunar EVA boots with ankle collars & cyan thruster soles
      for (const [bx, dir] of [
        [2, -1],
        [15, 1],
      ] as const) {
        // Cushioned ankle cuff collar
        bevel30(ctx, bx + 2, 8, 9, 5, '#e2e8f0', '#ffffff', '#94a3b8', out);
        // Boot shin & stepped toe box
        bevel30(ctx, bx + 1, 12, 11, 10, '#cbd5e1', '#f8fafc', '#64748b', out);
        if (dir === -1) {
          bevel30(ctx, bx, 17, 12, 6, '#e2e8f0', '#ffffff', '#94a3b8', out);
        } else {
          bevel30(ctx, bx + 1, 17, 12, 6, '#e2e8f0', '#ffffff', '#94a3b8', out);
        }
        // Dark charcoal heavy sole + glowing cyan mag-thruster sole strip
        rect(ctx, bx, 22, 13, 5, out);
        rect(ctx, bx + 1, 23, 11, 1, '#334155');
        rect(ctx, bx + 1, 24, 11, 2, '#06b6d4');
        rect(ctx, bx + 3, 24, 7, 1, '#cffafe');
      }
      return true;
    }

    case 409: {
      // Lifesup Backpack (30-bit) — Twin top curved air hoses, glowing cyan core console & side thruster pods
      // Curved upper twin oxygen conduit pipes
      bevel30(ctx, 4, 2, 8, 7, '#cbd5e1', '#ffffff', '#64748b', out);
      bevel30(ctx, 18, 2, 8, 7, '#cbd5e1', '#ffffff', '#64748b', out);
      // Left & right side pressurized canister pods with glowing cyan status lights
      bevel30(ctx, 2, 11, 6, 13, '#cbd5e1', '#f8fafc', '#64748b', out);
      rect(ctx, 3, 15, 3, 5, '#22d3ee');
      px(ctx, 4, 16, '#cffafe');
      bevel30(ctx, 22, 11, 6, 13, '#cbd5e1', '#f8fafc', '#64748b', out);
      rect(ctx, 24, 15, 3, 5, '#22d3ee');
      px(ctx, 25, 16, '#cffafe');
      // Main central PLSS backpack housing
      bevel30(ctx, 6, 6, 18, 19, '#e2e8f0', '#ffffff', '#94a3b8', out);
      rect(ctx, 9, 6, 12, 2, '#94a3b8');
      // Central glowing cyan telemetry screen & horizontal cooling louvers
      bevel30(ctx, 10, 10, 10, 5, '#334155', '#64748b', '#0f172a', out);
      rect(ctx, 11, 11, 8, 3, '#22d3ee');
      rect(ctx, 12, 11, 4, 1, '#cffafe');
      rect(ctx, 11, 17, 8, 1, '#64748b');
      rect(ctx, 11, 19, 8, 1, '#64748b');
      // Bottom dual dark exhaust thrusters
      bevel30(ctx, 7, 24, 6, 4, '#334155', '#64748b', '#0f172a', out);
      bevel30(ctx, 17, 24, 6, 4, '#334155', '#64748b', '#0f172a', out);
      return true;
    }

    case 410: {
      // Dragon Bone Wings (30-bit sculpted pixel art) — Paired skeletal drake wings with shoulder ball joints & 3-tier phalange claws
      const palette: Record<string, string> = {
        K: '#151b26', // Crisp dark pixel outline
        H: '#fff7ea', // Cream bone specular highlight
        B: '#f3dec0', // Ivory bone midtone
        S: '#d4b089', // Warm tan bone shadow
        C: '#a37b56', // Deep socket/joint crevice
        '1': '#4a3c3c', // Deep smoky umber webbing shadow
        '2': '#70584e', // Mid smoky taupe webbing
        '3': '#9c7e6a', // Light dusty taupe webbing
        '4': '#c3a488', // Pale tattered webbing rim
      };
      const leftWingRows = [
        '.......KKKK...', // y=2:  shoulder ball socket top
        '......KHHBBK..', // y=3:  shoulder ball cream/ivory
        '.....KKHBBSK..', // y=4:  shoulder ball + upper wing arm
        '....KHHBBSBK..', // y=5:  upper arch + inner spur joint
        '...KHHBSCCBK..', // y=6:  joint crevice + splayed phalanges
        '..KHHB1KHBBSK.', // y=7:  outer bay 1 + mid bones + inner spur
        '.KHHBS1KBB1KBK', // y=8:  elbow crest + webbing bays
        '.KBBC22KB1KBBK', // y=9:  wrist crease + scalloped membrane depth
        '.KHB22KHB12KBK', // y=10: sweeping outer bone + central phalanges
        'KKB23KBS2KB1KK', // y=11: upper wing span
        'KHB34KBS2KB1BK', // y=12: tattered bay 1 + inner spur bone cap
        'KHB4KKBS3KB2BK', // y=13: bay 1 rim + bay 2/3 mid webbing
        'KBSK.KBS4KBKKK', // y=14: bay 1 finished + inner spur tip cap
        'KBSK.KB34KBK..', // y=15: bay 2 pale lower fringe
        'KBK..KB4KHBK..', // y=16: bay 2 concave edge closing
        'KBK.KHHKKHHK..', // y=17: protruding lower knuckle spheres
        'KBK.KHBKKHBK..', // y=18: bulbous knuckle joints
        'KBK.KBSKKBSK..', // y=19: outer claw & knuckle undersides
        '.KK.KHBKKHBK..', // y=20: outer wingtip + twin downward claws
        '.K..KBSKKBSK..', // y=21: outer tip + inner-mid claw tapering
        '....KBSKKBSK..', // y=22: outer-mid & inner-mid claw shafts
        '....KBSK.KK...', // y=23: inner-mid claw tip closed
        '....KBSK......', // y=24: longest outer-mid claw shaft
        '.....KK.......', // y=25: outer-mid claw tip
      ];
      for (let ry = 0; ry < leftWingRows.length; ry++) {
        const row = leftWingRows[ry];
        const y = 2 + ry;
        for (let lx = 0; lx < row.length; lx++) {
          const ch = row[lx];
          if (ch === '.') continue;
          const color = palette[ch];
          if (!color) continue;
          // Left wing (x = 0..13)
          px(ctx, lx, y, color);
          // Mirrored right wing (x = 16..29), keeping crisp top-left bone lighting on specular pixels
          const mirrorColor =
            ch === 'H' && lx >= 8 ? '#f3dec0' : ch === 'S' && lx <= 4 ? '#f3dec0' : color;
          px(ctx, 29 - lx, y, mirrorColor);
        }
      }
      return true;
    }

    case 411: {
      // Angel Wings (30-bit sculpted pixel art matching 410) — Paired celestial seraphim wings with gilded halo shoulder ball joints & 3-tier primary plumes
      const palette: Record<string, string> = {
        K: '#151b26', // Crisp dark pixel outline
        G: '#fef08a', // Halo gold highlight
        M: '#eab308', // Halo gold midtone
        D: '#a16207', // Halo gold deep shadow
        J: '#38bdf8', // Celestial sapphire shoulder gem
        W: '#ffffff', // Pure alabaster primary feather highlight
        I: '#fffbeb', // Warm ivory covert feather
        P: '#e0f2fe', // Celestial pearl mid-tier feather
        S: '#7dd3fc', // Sky-blue feather recess shadow
        T: '#fde047', // Golden feather tip accent
      };
      const leftWingRows = [
        '.......KKKK...', // y=2:  gilded halo shoulder ball socket top
        '......KGGMMK..', // y=3:  sculpted gold shoulder crest
        '.....KKGMJMK..', // y=4:  sapphire shoulder gem + upper arch
        '....KWWIIWWDK.', // y=5:  upper seraphim covert ridge
        '...KWWIIPPGMK.', // y=6:  gilded joint + splayed feather tiers
        '..KWWI1KWIIPK.', // y=7:  outer primary pinion + mid coverts
        '.KWWIS1KWP1KWK', // y=8:  sculpted primary crest + pearl bays
        '.KWIP22KWP1KWK', // y=9:  wrist covert arch + layered plumage
        '.KWIP2KWIP12KK', // y=10: sweeping outer primary + central tiers
        'KKWP3KIPS2KWP1', // y=11: full 30-bit seraphim wing span
        'KWIP4KIPS2KWPI', // y=12: layered primary, secondary & tertial bays
        'KWPTKKIPS3KWPS', // y=13: outer feather step + inner sky shading
        'KIPK.KIPS4KPKK', // y=14: outer pinion lock + inner covert cap
        'KIPK.KWP34KWK.', // y=15: scalloped mid-tier feather fringe
        'KTK..KWPTKWIK.', // y=16: golden-tipped outer pinion + mid shaft
        'KWK.KWWKKWWK..', // y=17: 3 distinct trailing seraphim plume crests
        'KIK.KWIKKWIK..', // y=18: pure alabaster & warm ivory plume shafts
        'KPK.KIPKKIPK..', // y=19: celestial pearl shaded feather vanes
        '.KK.KWPKKWPK..', // y=20: outer wingtip + twin descending plumes
        '.K..KIPKKIPK..', // y=21: tapering seraphim tail feathers
        '....KPTKKPTK..', // y=22: golden-tipped lower primary plumes
        '....KPTK.KK...', // y=23: inner-mid plume tip closed
        '....KPTK......', // y=24: longest outer-mid golden plume shaft
        '.....KK.......', // y=25: crisp dark outline apex
      ].map((r) =>
        r
          .replace(/1/g, 'S')
          .replace(/2/g, 'P')
          .replace(/3/g, 'I')
          .replace(/4/g, 'T')
      );
      for (let ry = 0; ry < leftWingRows.length; ry++) {
        const row = leftWingRows[ry];
        const y = 2 + ry;
        for (let lx = 0; lx < row.length; lx++) {
          const ch = row[lx];
          if (ch === '.') continue;
          const color = palette[ch];
          if (!color) continue;
          px(ctx, lx, y, color);
          const mirrorColor =
            ch === 'W' && lx >= 8 ? '#fffbeb' : ch === 'S' && lx <= 4 ? '#e0f2fe' : color;
          px(ctx, 29 - lx, y, mirrorColor);
        }
      }
      return true;
    }

    case 412: {
      // Devil Wings (30-bit sculpted pixel art matching 410) — Paired abyssal archfiend bat wings with horned obsidian shoulder joints & crimson magma membranes
      const palette: Record<string, string> = {
        K: '#151b26', // Crisp dark pixel outline
        H: '#a78bfa', // Obsidian horn specular highlight
        O: '#5b4670', // Lit obsidian-iron horn & bone strut
        B: '#2e233a', // Deep charred obsidian strut
        C: '#1a1423', // Abyssal joint crevice
        F: '#fde047', // Hellfire molten core highlight
        L: '#f97316', // Glowing magma vein / horn ember
        '1': '#450a0a', // Deep abyssal blood-membrane shadow
        '2': '#7f1d1d', // Dark crimson leathery membrane
        '3': '#991b1b', // Mid crimson bat membrane
        '4': '#ef4444', // Lit scarlet magma-rimmed webbing
      };
      const leftWingRows = [
        '.......KKKK...', // y=2:  horned obsidian shoulder ball socket top
        '......KHOOBK..', // y=3:  obsidian ball joint + archfiend horn
        '.....KKFLOBK..', // y=4:  molten hellfire core + upper wing arm
        '....KHOOBBBK..', // y=5:  upper bat ridge + inner spur joint
        '...KHOBCCCBK..', // y=6:  abyssal joint crevice + splayed struts
        '..KHOO1KHOOBK.', // y=7:  outer bay 1 + mid struts + inner spur
        '.KHOBL1KOB1KBK', // y=8:  horned elbow crest + crimson webbing bays
        '.KOBC22KB1KOBK', // y=9:  wrist crease + deep blood-membrane depth
        '.KHO23KHO12KBK', // y=10: sweeping outer strut + central phalanges
        'KKO23KOB2KB1KK', // y=11: full 30-bit archfiend wing span
        'KHO34KOB3KB1BK', // y=12: scarlet bay 1 + inner spur obsidian cap
        'KHO4KKOB3KB2BK', // y=13: bay 1 magma rim + bay 2/3 crimson webbing
        'KOBK.KOB4KBKKK', // y=14: bay 1 finished + inner spur tip cap
        'KOBK.KB34KBK..', // y=15: bay 2 scarlet lower membrane arch
        'KLK..KB4KHOK..', // y=16: ember outer claw + bay 2 concave edge
        'KBK.KHFKKHFK..', // y=17: protruding molten-cored knuckle spheres
        'KBK.KHOKKHOK..', // y=18: bulbous obsidian knuckle joints
        'KBK.KOBKKOBK..', // y=19: outer talon & charred bone shafts
        '.KK.KHOKKHOK..', // y=20: outer wingtip + twin downward demon claws
        '.K..KOBKKOBK..', // y=21: outer tip + inner-mid talon tapering
        '....KBLKKBLK..', // y=22: ember-streaked outer-mid & inner-mid claws
        '....KBLK.KK...', // y=23: inner-mid talon tip closed
        '....KBLK......', // y=24: longest outer-mid demon claw shaft
        '.....KK.......', // y=25: outer-mid claw apex
      ];
      for (let ry = 0; ry < leftWingRows.length; ry++) {
        const row = leftWingRows[ry];
        const y = 2 + ry;
        for (let lx = 0; lx < row.length; lx++) {
          const ch = row[lx];
          if (ch === '.') continue;
          const color = palette[ch];
          if (!color) continue;
          px(ctx, lx, y, color);
          const mirrorColor =
            ch === 'H' && lx >= 8 ? '#5b4670' : ch === 'B' && lx <= 4 ? '#5b4670' : color;
          px(ctx, 29 - lx, y, mirrorColor);
        }
      }
      return true;
    }

    case 413: {
      // Legendary Stellar Wings (30-bit sculpted pixel art matching 410) — Paired cosmic constellation wings with astral gold ball joints, nebula bays & pulsar pinions
      const palette: Record<string, string> = {
        K: '#151b26', // Crisp dark pixel outline
        W: '#ffffff', // Brilliant star-core white
        G: '#fef08a', // Astral starlight gold highlight
        A: '#f59e0b', // Gilded astrolabe strut midtone
        D: '#b45309', // Deep bronze-gold socket shadow
        C: '#67e8f9', // Luminous cyan pulsar prism
        '1': '#1e1b4b', // Deep cosmic void indigo
        '2': '#312e81', // Dark nebula indigo
        '3': '#7e22ce', // Vibrant cosmic violet plasma
        '4': '#e879f9', // Radiant neon supercluster rim
      };
      const leftWingRows = [
        '.......KKKK...', // y=2:  astral astrolabe shoulder socket top
        '......KGGAAD..', // y=3:  golden astrolabe ball joint
        '.....KKGWCWD..', // y=4:  blazing pulsar star-core + upper arm
        '....KGGAAADK..', // y=5:  upper astrolabe arch + inner spur joint
        '...KGGADDDDK..', // y=6:  socket crevice + splayed golden struts
        '..KGGA1KGAAAK.', // y=7:  outer nebula bay 1 + mid struts + spur
        '.KGGAC1KAA1KAK', // y=8:  pulsar elbow crest + deep indigo bays
        '.KADD22KA1KAAK', // y=9:  wrist filigree + cosmic plasma depth
        '.KGA23KGA12KAK', // y=10: sweeping golden pinion + central struts
        'KKA23KAD2KA1KK', // y=11: full 30-bit cosmic nebula wing span
        'KGA34KAD3KA1AK', // y=12: violet-magenta bay 1 + inner spur cap
        'KGA4KKAD3KA2AK', // y=13: bay 1 supercluster rim + bay 2/3 plasma
        'KADK.KAD4KAKKK', // y=14: bay 1 finished + inner spur tip cap
        'KADK.KA34KAK..', // y=15: bay 2 radiant magenta lower fringe
        'KCK..KA4KGAK..', // y=16: cyan pulsar wingtip + bay 2 closing
        'KAK.KGWKKGWK..', // y=17: protruding blazing star-core knuckles
        'KAK.KGAKKGAK..', // y=18: gilded astrolabe knuckle spheres
        'KAK.KACKKACK..', // y=19: outer prism & cyan pulsar crystal shafts
        '.KK.KGWKKGWK..', // y=20: outer wingtip + twin downward star spurs
        '.K..KACKKACK..', // y=21: outer tip + inner-mid prism tapering
        '....KACKKACK..', // y=22: outer-mid & inner-mid pulsar crystal tails
        '....KACK.KK...', // y=23: inner-mid pulsar tail tip closed
        '....KACK......', // y=24: longest outer-mid stellar prism shaft
        '.....KK.......', // y=25: outer-mid stellar apex
      ];
      for (let ry = 0; ry < leftWingRows.length; ry++) {
        const row = leftWingRows[ry];
        const y = 2 + ry;
        for (let lx = 0; lx < row.length; lx++) {
          const ch = row[lx];
          if (ch === '.') continue;
          const color = palette[ch];
          if (!color) continue;
          px(ctx, lx, y, color);
          const mirrorColor =
            ch === 'G' && lx >= 8 ? '#f59e0b' : ch === 'D' && lx <= 4 ? '#f59e0b' : color;
          px(ctx, 29 - lx, y, mirrorColor);
        }
      }
      return true;
    }

    // =========================================================================
    // 6. GROWPIXEL CLASSIC TERRAIN, ARCHITECTURE, FLORA & PROPS (500..541)
    // =========================================================================
    default:
      return false;
  }
}
