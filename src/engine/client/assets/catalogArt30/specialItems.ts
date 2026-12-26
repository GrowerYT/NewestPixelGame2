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

export function drawSpecialItem30(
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
    case 700:
    case 703:
    case 707:
    case 720:
    case 721:
    case 724:
    case 742:
    case 747: {
      // Granular biome soils, sands, gravels, snows & clays
      drawStoneMatrix30(ctx, p, s, a, itemId, 'granular');
      return true;
    }

    case 701:
    case 702:
    case 723:
    case 740:
    case 741: {
      // Stratified sedimentary biome rocks (Red Sandstone, Hardpan, Permafrost, Limestone, Shale)
      drawStoneMatrix30(ctx, p, s, a, itemId, 'strata');
      return true;
    }

    case 722:
    case 725: {
      // Glacier Ice & Blue Ice — Translucent crystalline ice with diagonal refraction bands
      drawStoneMatrix30(ctx, p, s, a, itemId, 'crystalline');
      drawLine30(ctx, 5, 14, 14, 5, '#ffffff', 2);
      drawLine30(ctx, 14, 24, 24, 14, '#e0f2fe', 2);
      return true;
    }

    case 726:
    case 743:
    case 748: {
      // Frost Rock, Granite & Rugged Cave Wall
      drawStoneMatrix30(ctx, p, s, a, itemId, 'cobble');
      return true;
    }

    case 704: {
      // Dune Grass — Wind-swept golden-olive desert grass blades with sandy base tuft
      bevel30(ctx, 4, 25, 22, 4, s, p, shadeHex(s, -0.25), out);
      for (const [gx, gh] of [
        [5, 16],
        [9, 21],
        [14, 24],
        [19, 20],
        [24, 15],
      ]) {
        drawLine30(ctx, gx, 27, gx + 2, 28 - gh, out, 3);
        drawLine30(ctx, gx, 27, gx + 2, 28 - gh, p, 1);
        px(ctx, gx + 2, 28 - gh, a);
        px(ctx, gx, 26, s);
      }
      return true;
    }

    case 705: {
      // Desert Cactus — Ribbed saguaro cactus with twin arms & pink blossom
      bevel30(ctx, 10, 4, 10, 25, p, a, s, out);
      bevel30(ctx, 3, 11, 8, 6, p, a, s, out);
      bevel30(ctx, 3, 6, 5, 7, p, a, s, out);
      bevel30(ctx, 19, 13, 8, 6, p, a, s, out);
      bevel30(ctx, 22, 8, 5, 7, p, a, s, out);
      drawDisc30(ctx, 15, 3, 2.2, '#f43f5e', '#fecdd3', '#be123c', out);
      return true;
    }

    case 706: {
      // Dry Root — Gnarled sun-bleached desert root tangle
      drawLine30(ctx, 15, 2, 14, 27, out, 5);
      drawLine30(ctx, 15, 2, 14, 27, p, 3);
      drawLine30(ctx, 14, 12, 5, 22, out, 4);
      drawLine30(ctx, 14, 12, 5, 22, s, 2);
      drawLine30(ctx, 15, 15, 24, 24, out, 4);
      drawLine30(ctx, 15, 15, 24, 24, a, 2);
      return true;
    }

    case 727:
    case 744: {
      // Icicle (727) & Stalactite (744) — Hanging mineral/ice spears from ceiling
      bevel30(ctx, 1, 0, 28, 6, s, p, shadeHex(s, -0.25), out);
      drawDiamond30(ctx, 8, 12, 3.5, 9, p, a, s, out);
      drawDiamond30(ctx, 15, 16, 4.5, 12, p, a, s, out);
      drawDiamond30(ctx, 22, 11, 3.5, 8, p, a, s, out);
      return true;
    }

    case 745: {
      // Stalagmite — Rising mineral spears from cavern floor
      bevel30(ctx, 1, 24, 28, 6, s, p, shadeHex(s, -0.25), out);
      drawDiamond30(ctx, 8, 18, 3.5, 8, p, a, s, out);
      drawDiamond30(ctx, 15, 14, 4.5, 12, p, a, s, out);
      drawDiamond30(ctx, 22, 19, 3.5, 7, p, a, s, out);
      return true;
    }

    // =========================================================================
    // 9. RIFT STONE (789), 8 CANONICAL ORE CHUNKS (790..792, 794..798), RIFT KEYS (810..814), 8 CANONICAL ORES
    // =========================================================================
    case 789: {
      // Rift Stone — Fractured dropless basalt-slate filler rock with dark mineral cracks
      bevel30(ctx, 0, 0, 30, 30, '#3b4352', '#5b667a', '#1d232e', out);
      rect(ctx, 3, 3, 24, 24, '#323a47');
      // Stratified stone fractures
      rect(ctx, 4, 8, 9, 2, '#1f2530');
      rect(ctx, 15, 14, 11, 2, '#1f2530');
      rect(ctx, 6, 21, 12, 2, '#1f2530');
      rect(ctx, 12, 5, 2, 8, '#1f2530');
      rect(ctx, 20, 16, 2, 9, '#1f2530');
      // Subtle chipped rock facets
      rect(ctx, 5, 5, 6, 2, '#647085');
      rect(ctx, 17, 10, 7, 2, '#546073');
      rect(ctx, 8, 17, 6, 2, '#546073');
      px(ctx, 10, 12, '#7c889c');
      px(ctx, 23, 22, '#7c889c');
      return true;
    }

    case 790:
    case 791:
    case 792:
    case 794:
    case 795:
    case 796:
    case 797:
    case 798: {
      // Tougher Ore Chunk Blocks embedded in dense Rift rock
      drawOreVeinTile30(ctx, p, s, a, '#262d3a', itemId);
      // Heavy reinforced crystal/mineral border glint so Ore Chunks pop unmistakably against Rift Stone
      px(ctx, 3, 3, a);
      px(ctx, 26, 4, a);
      px(ctx, 5, 25, a);
      px(ctx, 24, 24, a);
      return true;
    }

    case 810:
    case 811:
    case 812:
    case 813:
    case 814: {
      // Rift Keys T-1..T-5 — Ornate circular-bow Rift keys with glowing tier runes
      const rank = itemId - 810; // 0..4
      drawDisc30(ctx, 8, 15, 6.2, p, a, s, out);
      drawDisc30(ctx, 8, 15, 2.2, '#0f172a', a, '#0f172a', '#ffffff');
      bevel30(ctx, 13, 13, 15, 5, p, a, s, out);
      bevel30(ctx, 19, 17, 3, 6, p, a, s, out);
      bevel30(ctx, 24, 17, 3, 5 + (rank % 2), p, a, s, out);
      for (let r = 0; r <= rank; r++) {
        rect(ctx, 14 + r * 3, 9, 2, 2, '#fef08a');
      }
      return true;
    }

    case 830:
    case 831:
    case 832:
    case 833:
    case 835:
    case 839:
    case 842:
    case 843: {
      drawRawOreChunk30(ctx, def!, itemId - 830);
      return true;
    }

    // (All 20 Fresh Greens Vendor crops 1000..1083 are rendered via cropArt.ts above.)

    // =========================================================================
    // 11. SCI-FI INFUSION SPACE STATION PACK (1100..1114)
    // =========================================================================
    case 1100: {
      // Orbital Hull Plating — Seamless brushed titanium hull plates with continuous cyan telemetry seam
      bevel30(ctx, 0, 0, 30, 30, p, a, s, out);
      // Clean brushed metal bands running edge-to-edge behind 1px outer rim
      rect(ctx, 1, 1, 28, 12, p);
      rect(ctx, 1, 2, 28, 2, a);
      rect(ctx, 1, 12, 28, 1, s);
      // Continuous horizontal recessed cyan seam
      rect(ctx, 1, 13, 28, 4, '#0f172a');
      rect(ctx, 1, 14, 28, 2, '#0284c7');
      rect(ctx, 1, 14, 28, 1, '#38bdf8');
      // Lower hull plate band
      rect(ctx, 1, 17, 28, 12, shadeHex(p, -0.06));
      rect(ctx, 1, 17, 28, 1, a);
      rect(ctx, 1, 27, 28, 2, s);
      // Periodic micro-rivets away from border strip (x=2..3 & 26..27 stay clean)
      for (const rx of [7, 15, 22]) {
        px(ctx, rx, 6, s);
        px(ctx, rx, 5, a);
        px(ctx, rx, 23, '#0f172a');
        px(ctx, rx, 22, a);
      }
      return true;
    }
    case 1101: {
      // Titanium Airlock Frame — Seamless industrial bulkhead plating with continuous top/bottom hazard bands
      bevel30(ctx, 0, 0, 30, 30, p, a, s, out);
      rect(ctx, 1, 1, 28, 28, s);
      // Continuous periodic amber-slate hazard strips (period 4 aligns seamlessly across tile boundaries)
      for (let x = 1; x < 29; x++) {
        const isWarn = ((x >> 1) & 1) === 0;
        const cTop = isWarn ? '#f97316' : '#0f172a';
        const cBot = isWarn ? '#ea580c' : '#0f172a';
        rect(ctx, x, 1, 1, 3, cTop);
        if (isWarn) px(ctx, x, 1, '#fdba74');
        rect(ctx, x, 26, 1, 3, cBot);
      }
      // Continuous recessed dark titanium core with horizontal structural ribs
      rect(ctx, 1, 4, 28, 2, '#0f172a');
      rect(ctx, 1, 6, 28, 18, p);
      rect(ctx, 1, 6, 28, 1, '#94a3b8');
      rect(ctx, 1, 11, 28, 2, s);
      rect(ctx, 1, 17, 28, 2, s);
      rect(ctx, 1, 24, 28, 2, '#0f172a');
      // Subtle cyan docking chevron accents centered inside the plate
      rect(ctx, 11, 14, 8, 2, '#0c4a6e');
      rect(ctx, 12, 14, 6, 1, '#38e8d8');
      return true;
    }
    case 1102: {
      // Cryo-Core Panel — Continuous pressurized vertical cryo-flute manifold
      bevel30(ctx, 0, 0, 30, 30, '#0f172a', '#64748b', '#020617', out);
      rect(ctx, 1, 1, 28, 28, '#082f49');
      // Continuous vertical coolant tubes running full height (period 6 aligns horizontally & stacks vertically)
      for (let cx = 2; cx <= 26; cx += 6) {
        rect(ctx, cx, 1, 4, 28, '#0284c7');
        rect(ctx, cx + 1, 1, 2, 28, '#38bdf8');
        rect(ctx, cx + 1, 1, 1, 28, '#e0f2fe');
      }
      // Subtle horizontal coolant stabilizer collars
      rect(ctx, 1, 9, 28, 2, '#1e293b');
      rect(ctx, 1, 9, 28, 1, '#64748b');
      rect(ctx, 1, 19, 28, 2, '#1e293b');
      rect(ctx, 1, 19, 28, 1, '#64748b');
      return true;
    }
    case 1103: {
      // Solar Relay Lattice — Seamless periodic cobalt-gold photovoltaic wafer grid
      bevel30(ctx, 0, 0, 30, 30, '#0f172a', '#60a5fa', '#020617', out);
      rect(ctx, 1, 1, 28, 28, '#0f172a');
      // Exact period-6 photovoltaic cell matrix across full interior
      for (let gy = 1; gy < 29; gy += 6) {
        for (let gx = 1; gx < 29; gx += 6) {
          const cw = Math.min(5, 29 - gx);
          const ch = Math.min(5, 29 - gy);
          rect(ctx, gx, gy, cw, ch, '#1d4ed8');
          rect(ctx, gx, gy, cw, 1, '#3b82f6');
          px(ctx, gx, gy, '#93c5fd');
        }
      }
      // Continuous gold busbars aligned to exact midlines (join seamlessly across adjacent tiles)
      rect(ctx, 14, 1, 2, 28, '#eab308');
      rect(ctx, 14, 1, 1, 28, '#fef08a');
      rect(ctx, 1, 14, 28, 2, '#eab308');
      rect(ctx, 1, 14, 28, 1, '#fef08a');
      return true;
    }
    case 1104: {
      // Reinforced Viewglass — Translucent panoramic aerospace glass that merges 4-way seamlessly
      // Translucent cyan glass interior across the full 26x26 interior
      rect(ctx, 2, 2, 26, 26, 'rgba(14, 116, 144, 0.24)');
      rect(ctx, 2, 2, 26, 26, 'rgba(125, 211, 252, 0.16)');
      // Clean subtle diagonal specular glare inside center (away from 2px join strips)
      drawLine30(ctx, 7, 13, 13, 7, 'rgba(224, 242, 254, 0.62)', 1);
      drawLine30(ctx, 9, 14, 14, 9, 'rgba(255, 255, 255, 0.35)', 1);
      drawLine30(ctx, 17, 22, 22, 17, 'rgba(125, 211, 252, 0.42)', 1);
      // Crisp 2-texel outer armored alloy frame (erased cleanly on shared edges by seamless join!)
      rect(ctx, 0, 0, 30, 2, '#334155');
      rect(ctx, 0, 28, 30, 2, '#1e293b');
      rect(ctx, 0, 0, 2, 30, '#334155');
      rect(ctx, 28, 0, 2, 30, '#1e293b');
      rect(ctx, 0, 0, 30, 1, '#94a3b8');
      rect(ctx, 0, 0, 1, 30, '#94a3b8');
      rect(ctx, 0, 29, 30, 1, out);
      rect(ctx, 29, 0, 1, 30, out);
      // Corner alloy bolts on outer perimeter
      px(ctx, 1, 1, '#e2e8f0');
      px(ctx, 28, 1, '#cbd5e1');
      px(ctx, 1, 28, '#cbd5e1');
      px(ctx, 28, 28, '#64748b');
      return true;
    }
    case 1105: {
      // Ion Conduit Trim — Continuous dark hull casing with edge-to-edge luminous plasma rail
      bevel30(ctx, 0, 0, 30, 30, s, p, '#090d16', out);
      rect(ctx, 1, 1, 28, 8, s);
      rect(ctx, 1, 2, 28, 2, p);
      rect(ctx, 1, 21, 28, 8, s);
      rect(ctx, 1, 26, 28, 2, '#0f172a');
      // Continuous edge-to-edge recessed conduit trench (no vertical end-caps!)
      rect(ctx, 1, 9, 28, 12, '#020617');
      rect(ctx, 1, 9, 28, 1, '#475569');
      rect(ctx, 1, 20, 28, 1, '#475569');
      // Continuous luminous cyan ion core beam
      rect(ctx, 1, 11, 28, 8, '#0c4a6e');
      rect(ctx, 1, 12, 28, 6, '#0284c7');
      rect(ctx, 1, 13, 28, 4, '#22d3ee');
      rect(ctx, 1, 14, 28, 2, '#ecfeff');
      // Periodic alloy containment rings spaced away from tile seams
      for (const rx of [9, 19]) {
        rect(ctx, rx, 9, 2, 12, '#334155');
        rect(ctx, rx, 9, 1, 12, '#94a3b8');
        px(ctx, rx, 14, '#38bdf8');
      }
      return true;
    }
    case 1106: {
      // Starship Bulkhead Wall — Seamless horizontal matte-steel corridor cladding
      bevel30(ctx, 0, 0, 30, 30, p, a, s, out);
      rect(ctx, 1, 1, 28, 28, p);
      // Continuous horizontal brushed bulkhead panels (period 10)
      for (const py0 of [1, 11, 21]) {
        rect(ctx, 1, py0, 28, 1, a);
        rect(ctx, 1, py0 + 8, 28, 2, s);
      }
      // Subtle flush rivet accents
      for (const rx of [8, 21]) {
        px(ctx, rx, 5, s);
        px(ctx, rx, 15, s);
        px(ctx, rx, 25, s);
      }
      return true;
    }
    case 1107: {
      // Telemetry Array Backdrop — Seamless dark orbital command wall with continuous diagnostic grid
      bevel30(ctx, 0, 0, 30, 30, s, p, '#020617', out);
      rect(ctx, 1, 1, 28, 28, '#0b182d');
      // Subtle periodic telemetry grid lines
      for (let y = 5; y < 29; y += 6) {
        rect(ctx, 1, y, 28, 1, '#142b4c');
      }
      for (let x = 5; x < 29; x += 6) {
        rect(ctx, x, 1, 1, 28, '#142b4c');
      }
      // Continuous horizontal data bus tracks
      rect(ctx, 1, 9, 28, 2, '#0f294a');
      rect(ctx, 1, 10, 28, 1, '#0e7490');
      rect(ctx, 1, 21, 28, 2, '#0f294a');
      rect(ctx, 1, 22, 28, 1, '#0e7490');
      // Quiet cyan diagnostic pulses centered inside cells
      rect(ctx, 8, 14, 4, 2, '#38e8d8');
      rect(ctx, 14, 13, 3, 3, '#0284c7');
      rect(ctx, 19, 15, 4, 1, '#38bdf8');
      px(ctx, 20, 10, '#67e8f9');
      px(ctx, 9, 22, '#67e8f9');
      return true;
    }
    case 1108: {
      // Starfield Viewport Wall — Seamless deep-space observatory backdrop
      bevel30(ctx, 0, 0, 30, 30, '#0f172a', '#334155', '#020617', out);
      rect(ctx, 1, 1, 28, 28, '#030712');
      // Soft indigo-teal nebula wash inside center
      rect(ctx, 5, 7, 14, 10, '#0c1633');
      rect(ctx, 11, 12, 12, 9, '#131d42');
      // Multi-depth crisp stars
      for (const [sx, sy, col] of [
        [5, 5, '#ffffff'],
        [18, 4, '#38bdf8'],
        [25, 8, '#bae6fd'],
        [11, 12, '#fef08a'],
        [23, 16, '#ffffff'],
        [6, 21, '#c084fc'],
        [16, 23, '#e0f2fe'],
        [24, 25, '#93c5fd'],
      ] as const) {
        px(ctx, sx, sy, col);
      }
      return true;
    }
    case 1109: {
      // Power Spine Wall — Continuous vertical energy & coolant spine running top-to-bottom
      bevel30(ctx, 0, 0, 30, 30, s, '#334155', '#020617', out);
      rect(ctx, 1, 1, 28, 28, '#101b2e');
      // Subtle horizontal backing ribs
      for (let y = 3; y < 29; y += 6) {
        rect(ctx, 1, y, 28, 2, '#1b2b42');
      }
      // Continuous vertical energy conduit spine (runs full height y=1..28 so stacked tiles fuse cleanly)
      rect(ctx, 10, 1, 10, 28, '#082f49');
      rect(ctx, 12, 1, 6, 28, '#0e7490');
      rect(ctx, 13, 1, 4, 28, '#22d3ee');
      rect(ctx, 14, 1, 2, 28, '#cffafe');
      // Periodic spine coupler bands
      for (const cy of [7, 21]) {
        rect(ctx, 9, cy, 12, 2, '#334155');
        rect(ctx, 9, cy, 12, 1, '#64748b');
      }
      return true;
    }
    case 1110: {
      // Quarantine Bay Lining — Seamless clean ceramic-slate laboratory wall
      bevel30(ctx, 0, 0, 30, 30, p, a, s, out);
      rect(ctx, 1, 1, 28, 28, '#cbd5e1');
      // Clean horizontal ceramic wall bands edge-to-edge
      rect(ctx, 1, 1, 28, 3, '#e2e8f0');
      rect(ctx, 1, 14, 28, 2, '#94a3b8');
      rect(ctx, 1, 16, 28, 1, '#f8fafc');
      rect(ctx, 1, 26, 28, 3, '#94a3b8');
      // Subtle sterile cyan accent strip along mid-rail
      rect(ctx, 1, 12, 28, 1, '#38bdf8');
      return true;
    }
    case 1111: {
      // Hex-Vent Reactor Wall — Continuous slotted louver vents over cyan reactor underglow
      bevel30(ctx, 0, 0, 30, 30, p, '#64748b', s, out);
      rect(ctx, 1, 1, 28, 28, '#082032');
      // Continuous thermal louver bars (exact period 3 aligns seamlessly across tiles)
      for (let y = 1; y < 29; y += 3) {
        rect(ctx, 1, y, 28, 2, '#1e293b');
        rect(ctx, 1, y, 28, 1, '#475569');
      }
      // Subtle vertical structural ribs & cyan exhaust sheen
      rect(ctx, 9, 1, 2, 28, '#334155');
      rect(ctx, 19, 1, 2, 28, '#334155');
      for (let y = 3; y < 28; y += 6) {
        rect(ctx, 12, y, 6, 1, '#0284c7');
        rect(ctx, 13, y, 4, 1, '#38bdf8');
      }
      return true;
    }
    case 1112: {
      // Airlock Bulkhead Door — Twin-leaf sliding pressure door with cyan biometric scanner
      bevel30(ctx, 2, 1, 26, 28, '#334155', '#94a3b8', '#0f172a', out);
      bevel30(ctx, 5, 3, 10, 24, '#475569', '#cbd5e1', '#1e293b', out);
      bevel30(ctx, 15, 3, 10, 24, '#475569', '#cbd5e1', '#1e293b', out);
      drawDisc30(ctx, 15, 15, 3.2, '#0284c7', '#67e8f9', '#0c4a6e', out);
      return true;
    }
    case 1113: {
      // Hover-Grate Platform — Horizontally mergable alloy repulsor deck
      // Continuous top deck slab (x=2..27 uniform so left/right seamless joins fuse cleanly!)
      bevel30(ctx, 0, 0, 30, 8, p, '#cbd5e1', s, out);
      rect(ctx, 1, 1, 28, 1, '#e2e8f0');
      rect(ctx, 1, 2, 28, 4, p);
      // Exact period-2 perforated grate pattern across full interior
      for (let gx = 2; gx < 28; gx += 2) {
        rect(ctx, gx, 3, 1, 2, '#0f172a');
      }
      // Continuous cyan hover-rail trim along lower deck edge
      rect(ctx, 1, 6, 28, 1, '#38bdf8');
      // Underside repulsor emitters positioned cleanly inside (x=6..10 & x=19..23, clear of 2px edge strips)
      rect(ctx, 6, 8, 5, 2, '#1e293b');
      rect(ctx, 7, 9, 3, 2, '#38bdf8');
      rect(ctx, 8, 10, 1, 2, '#e0f2fe');
      rect(ctx, 19, 8, 5, 2, '#1e293b');
      rect(ctx, 20, 9, 3, 2, '#38bdf8');
      rect(ctx, 21, 10, 1, 2, '#e0f2fe');
      return true;
    }
    case 1114: {
      // Holo-Beam Catwalk — Horizontally mergable translucent hard-light cyan bridge
      // Outer emitter end-caps at x=0..1 and x=28..29 (automatically replaced by continuous beam on connected edges!)
      rect(ctx, 0, 0, 2, 8, '#334155');
      rect(ctx, 0, 1, 1, 6, '#94a3b8');
      rect(ctx, 28, 0, 2, 8, '#334155');
      rect(ctx, 29, 1, 1, 6, '#0f172a');
      // Continuous luminous hard-light deck across x=2..27
      rect(ctx, 2, 0, 26, 1, '#ecfeff');
      rect(ctx, 2, 1, 26, 2, '#67e8f9');
      rect(ctx, 2, 3, 26, 2, '#22d3ee');
      rect(ctx, 2, 5, 26, 2, 'rgba(6, 182, 212, 0.72)');
      rect(ctx, 2, 7, 26, 1, 'rgba(14, 116, 144, 0.45)');
      // Periodic holographic phase ticks (period 4)
      for (let gx = 4; gx < 26; gx += 4) {
        px(ctx, gx, 2, '#ffffff');
        px(ctx, gx + 1, 4, '#cffafe');
      }
      return true;
    }

    // =========================================================================
    // SCI-FI ORBITAL SPACE STATION EXPANSION (1115..1135)
    // =========================================================================

    // --- 4 Mergable Solid Blocks (1115..1118) ---
    case 1115: {
      // Aegis Deck Armor — Seamless brushed orbital steel armor plating with continuous weld grooves
      bevel30(ctx, 0, 0, 30, 30, '#475569', '#94a3b8', '#1e293b', out);
      rect(ctx, 1, 1, 28, 28, '#475569');
      // Subtle brushed steel horizontal tone shifts
      rect(ctx, 1, 1, 28, 3, '#64748b');
      rect(ctx, 1, 26, 28, 3, '#334155');
      // Continuous recessed cyan weld grooves running completely edge-to-edge
      rect(ctx, 1, 14, 28, 2, '#0c4a6e');
      rect(ctx, 1, 14, 28, 1, '#38bdf8');
      rect(ctx, 14, 1, 2, 28, '#0c4a6e');
      rect(ctx, 14, 1, 1, 28, '#38bdf8');
      // Sleek flush titanium junction cap at center
      rect(ctx, 12, 12, 6, 6, '#334155');
      rect(ctx, 13, 13, 4, 4, '#64748b');
      rect(ctx, 14, 14, 2, 2, '#67e8f9');
      // Flush corner rivets positioned away from 2px border strips
      for (const [rx, ry] of [[6, 6], [22, 6], [6, 22], [22, 22]] as const) {
        rect(ctx, rx, ry, 2, 2, '#1e293b');
        px(ctx, rx, ry, '#cbd5e1');
      }
      return true;
    }
    case 1116: {
      // Pulse Conduit Steel — Seamless armored bulkhead with continuous twin cyan plasma rails
      bevel30(ctx, 0, 0, 30, 30, '#1e293b', '#64748b', '#090d16', out);
      // Continuous upper and lower steel deck flanges (edge-to-edge, zero vertical end-caps!)
      rect(ctx, 1, 1, 28, 7, '#334155');
      rect(ctx, 1, 1, 28, 2, '#64748b');
      rect(ctx, 1, 7, 28, 1, '#0f172a');
      rect(ctx, 1, 22, 28, 7, '#334155');
      rect(ctx, 1, 22, 28, 1, '#64748b');
      rect(ctx, 1, 27, 28, 2, '#0f172a');
      // Recessed energy bay
      rect(ctx, 1, 8, 28, 14, '#020617');
      // Twin continuous cyan plasma rails running edge-to-edge
      rect(ctx, 1, 10, 28, 4, '#0284c7');
      rect(ctx, 1, 11, 28, 2, '#22d3ee');
      rect(ctx, 1, 11, 28, 1, '#e0f2fe');
      rect(ctx, 1, 16, 28, 4, '#0284c7');
      rect(ctx, 1, 17, 28, 2, '#22d3ee');
      // Vertical clamp ribs placed cleanly inside (away from 2px edge strips)
      for (const cx of [8, 20]) {
        rect(ctx, cx, 8, 2, 14, '#475569');
        rect(ctx, cx, 8, 1, 14, '#94a3b8');
        px(ctx, cx, 14, '#f59e0b');
      }
      return true;
    }
    case 1117: {
      // Amber Caution Plating — Seamless industrial orbital hull with periodic amber hazard bands
      bevel30(ctx, 0, 0, 30, 30, '#334155', '#94a3b8', '#0f172a', out);
      rect(ctx, 1, 1, 28, 28, '#475569');
      // Continuous top & bottom amber-black chevron hazard stripes (exact period 4 aligns across tile seams)
      for (let x = 1; x < 29; x++) {
        const stripeTop = ((x >> 1) & 1) === 0 ? '#f59e0b' : '#0f172a';
        const stripeBot = (((x + 2) >> 1) & 1) === 0 ? '#f59e0b' : '#0f172a';
        rect(ctx, x, 1, 1, 4, stripeTop);
        rect(ctx, x, 25, 1, 4, stripeBot);
        if (stripeTop === '#f59e0b') px(ctx, x, 1, '#fde68a');
        if (stripeBot === '#f59e0b') px(ctx, x, 25, '#fde68a');
      }
      // Continuous brushed steel center band (no side vertical seams!)
      rect(ctx, 1, 5, 28, 2, '#0f172a');
      rect(ctx, 1, 7, 28, 16, '#475569');
      rect(ctx, 1, 7, 28, 1, '#94a3b8');
      rect(ctx, 1, 11, 28, 1, '#334155');
      rect(ctx, 1, 18, 28, 1, '#334155');
      rect(ctx, 1, 23, 28, 2, '#0f172a');
      // Centered amber status slit + cyan telemetry dot
      rect(ctx, 10, 14, 8, 2, '#b45309');
      rect(ctx, 11, 14, 6, 1, '#fbbf24');
      rect(ctx, 20, 14, 2, 2, '#38bdf8');
      return true;
    }
    case 1118: {
      // Carbon Hull Lattice — Seamless reinforced carbon-steel diamond mesh & continuous cross-ribs
      bevel30(ctx, 0, 0, 30, 30, '#1e293b', '#475569', '#090d16', out);
      rect(ctx, 1, 1, 28, 28, '#0f172a');
      // Exact period-6 carbon diamond weave across full interior (divides 30 evenly -> seamless!)
      for (let y = 1; y < 29; y++) {
        for (let x = 1; x < 29; x++) {
          const d1 = (x + y) % 6;
          const d2 = (x - y + 30) % 6;
          if (d1 === 0 || d2 === 0) {
            px(ctx, x, y, '#334155');
          } else if (d1 === 1 || d2 === 1) {
            px(ctx, x, y, '#475569');
          }
        }
      }
      // Continuous structural steel cross-frame running edge-to-edge
      rect(ctx, 13, 1, 4, 28, '#334155');
      rect(ctx, 1, 13, 28, 4, '#334155');
      rect(ctx, 14, 1, 1, 28, '#64748b');
      rect(ctx, 1, 14, 28, 1, '#64748b');
      // Glowing cyan center node & amber micro-bolts
      drawDisc30(ctx, 15, 15, 2.5, '#0284c7', '#67e8f9', '#0c4a6e', out);
      px(ctx, 6, 6, '#f59e0b');
      px(ctx, 23, 6, '#f59e0b');
      px(ctx, 6, 23, '#f59e0b');
      px(ctx, 23, 23, '#f59e0b');
      return true;
    }

    // --- 2 Single-Chunk Solid Blocks (1119..1120) ---
    case 1119: {
      // Reactor Containment Cube — Standalone armored cyan energy core module with corner clamps
      bevel30(ctx, 0, 0, 30, 30, '#334155', '#94a3b8', '#0f172a', out);
      // Heavy corner armor bumpers
      for (const [bx, by] of [[1, 1], [21, 1], [1, 21], [21, 21]] as const) {
        bevel30(ctx, bx, by, 8, 8, '#64748b', '#e2e8f0', '#1e293b', out);
      }
      // Dark containment cavity
      bevel30(ctx, 6, 6, 18, 18, '#082f49', '#38bdf8', '#020617', out);
      // Inner cyan plasma core orb
      drawDisc30(ctx, 15, 15, 5.5, '#06b6d4', '#cffafe', '#0369a1', out);
      rect(ctx, 13, 13, 3, 3, '#ffffff');
      // Amber safety lock tabs on cardinal midpoints
      rect(ctx, 12, 2, 6, 3, '#f59e0b');
      rect(ctx, 12, 25, 6, 3, '#f59e0b');
      rect(ctx, 2, 12, 3, 6, '#f59e0b');
      rect(ctx, 25, 12, 3, 6, '#f59e0b');
      px(ctx, 13, 2, '#fef08a');
      px(ctx, 2, 13, '#fef08a');
      return true;
    }
    case 1120: {
      // Orbital Supply Crate — Standalone reinforced cargo container with amber latches & stencil
      bevel30(ctx, 0, 0, 30, 30, '#475569', '#94a3b8', '#1e293b', out);
      // Chamfered corner guards
      for (const [cx, cy] of [[1, 1], [23, 1], [1, 23], [23, 23]] as const) {
        bevel30(ctx, cx, cy, 6, 6, '#334155', '#cbd5e1', '#0f172a', out);
      }
      // Recessed cargo lid bay
      bevel30(ctx, 5, 5, 20, 20, '#3b4a5e', '#64748b', '#1e293b', out);
      // Horizontal reinforcement ribs
      rect(ctx, 6, 9, 18, 2, '#1e293b');
      rect(ctx, 6, 19, 18, 2, '#1e293b');
      // Amber cargo lock clasp & security seal
      bevel30(ctx, 11, 11, 8, 8, '#d97706', '#fde68a', '#78350f', out);
      rect(ctx, 14, 13, 2, 4, '#0f172a');
      // Cyan manifest telemetry strip
      rect(ctx, 7, 6, 6, 2, '#0284c7');
      rect(ctx, 8, 6, 4, 1, '#67e8f9');
      rect(ctx, 17, 22, 6, 1, '#f59e0b');
      return true;
    }

    // --- 5 Recessed Background Walls (1121..1125) ---
    case 1121: {
      // Orbital Ribbing Wall — Seamless horizontal ribbed station bulkhead backing
      bevel30(ctx, 0, 0, 30, 30, '#1e293b', '#475569', '#090d16', out);
      rect(ctx, 1, 1, 28, 28, '#0f172a');
      // Exact period-6 continuous horizontal steel ribs (no side end-caps!)
      for (let ry = 1; ry < 29; ry += 6) {
        const rh = Math.min(4, 29 - ry);
        rect(ctx, 1, ry, 28, rh, '#334155');
        rect(ctx, 1, ry, 28, 1, '#64748b');
        if (rh >= 4) rect(ctx, 1, ry + 3, 28, 1, '#1e293b');
      }
      // Continuous vertical tie spine & muted cyan status pin
      rect(ctx, 14, 1, 2, 28, '#0f172a');
      rect(ctx, 14, 14, 2, 2, '#38bdf8');
      return true;
    }
    case 1122: {
      // Cyan Circuit Backing — Seamless telemetry wall with edge-connecting cyan circuit traces
      bevel30(ctx, 0, 0, 30, 30, '#0f172a', '#334155', '#020617', out);
      rect(ctx, 1, 1, 28, 28, '#0a1628');
      // Continuous horizontal & vertical circuit trunks connecting seamlessly across tile borders
      rect(ctx, 1, 8, 28, 2, '#0369a1');
      rect(ctx, 1, 8, 28, 1, '#22d3ee');
      rect(ctx, 1, 20, 28, 2, '#0369a1');
      rect(ctx, 1, 20, 28, 1, '#22d3ee');
      rect(ctx, 14, 1, 2, 28, '#0369a1');
      rect(ctx, 14, 1, 1, 28, '#22d3ee');
      // Circuit solder nodes & quiet amber diagnostic chip
      for (const [nx, ny] of [[7, 8], [14, 8], [14, 20], [22, 20]] as const) {
        rect(ctx, nx, ny, 2, 2, '#e0f2fe');
      }
      rect(ctx, 19, 12, 5, 5, '#1e293b');
      rect(ctx, 20, 13, 3, 3, '#0f172a');
      rect(ctx, 21, 14, 1, 1, '#f59e0b');
      return true;
    }
    case 1123: {
      // Amber Bay Warning Wall — Seamless hangar bay wall with continuous mid-height amber caution stripe
      bevel30(ctx, 0, 0, 30, 30, '#1e293b', '#475569', '#090d16', out);
      rect(ctx, 1, 1, 28, 28, '#273449');
      // Continuous mid-height amber hangar stripe (exact period 4 aligns cleanly across tiles)
      rect(ctx, 1, 11, 28, 8, '#0f172a');
      for (let x = 1; x < 29; x++) {
        const c = ((x >> 1) & 1) === 0 ? '#d97706' : '#1e293b';
        rect(ctx, x, 12, 1, 6, c);
        if (c === '#d97706') px(ctx, x, 12, '#fbbf24');
      }
      // Subtle continuous vertical seam above & below
      rect(ctx, 14, 1, 2, 10, '#0f172a');
      rect(ctx, 14, 19, 2, 10, '#0f172a');
      px(ctx, 6, 5, '#64748b');
      px(ctx, 23, 5, '#64748b');
      px(ctx, 6, 24, '#64748b');
      px(ctx, 23, 24, '#64748b');
      return true;
    }
    case 1124: {
      // Reinforced Grate Wall — Seamless perforated steel ventilation backing
      bevel30(ctx, 0, 0, 30, 30, '#334155', '#64748b', '#0f172a', out);
      rect(ctx, 1, 1, 28, 28, '#090d16');
      // Continuous metallic ventilation louver bars (exact period 3 aligns across tiles)
      for (let y = 1; y < 29; y += 3) {
        rect(ctx, 1, y, 28, 2, '#334155');
        rect(ctx, 1, y, 28, 1, '#64748b');
      }
      // Continuous vertical steel cross-braces
      rect(ctx, 9, 1, 2, 28, '#475569');
      rect(ctx, 19, 1, 2, 28, '#475569');
      // Subtle cyan airflow core glow
      rect(ctx, 13, 12, 4, 6, '#0c4a6e');
      rect(ctx, 14, 14, 2, 2, '#38bdf8');
      return true;
    }
    case 1125: {
      // Cryo Coolant Conduit Wall — Seamless twin vertical cryo pipes along steel backing
      bevel30(ctx, 0, 0, 30, 30, '#1e293b', '#475569', '#090d16', out);
      rect(ctx, 1, 1, 28, 28, '#172334');
      // Twin continuous vertical cryo coolant pipes running full height
      for (const px0 of [7, 18]) {
        rect(ctx, px0, 1, 5, 28, '#0c4a6e');
        rect(ctx, px0 + 1, 1, 3, 28, '#0284c7');
        rect(ctx, px0 + 2, 1, 1, 28, '#e0f2fe');
        // Pipe collar clamps
        rect(ctx, px0 - 1, 8, 7, 3, '#475569');
        rect(ctx, px0 - 1, 19, 7, 3, '#475569');
        px(ctx, px0 + 2, 9, '#f59e0b');
        px(ctx, px0 + 2, 20, '#f59e0b');
      }
      return true;
    }

    // --- 5 Walkthrough Decorative Props (1126..1130) ---
    case 1126: {
      // Holo-Globe Projector — Steel pedestal projecting a glowing cyan orbital hologram
      // Pedestal base
      bevel30(ctx, 5, 22, 20, 7, '#475569', '#94a3b8', '#1e293b', out);
      bevel30(ctx, 8, 19, 14, 4, '#334155', '#cbd5e1', '#0f172a', out);
      rect(ctx, 10, 24, 10, 2, '#f59e0b');
      // Emitter lens & vertical holo cone
      rect(ctx, 11, 18, 8, 2, '#38bdf8');
      rect(ctx, 12, 15, 6, 3, 'rgba(34,211,238,0.45)');
      // Floating holographic orbital globe + ring
      drawDisc30(ctx, 15, 9, 5.5, '#0891b2', '#a5f3fc', '#0e7490', '#06b6d4');
      rect(ctx, 12, 7, 6, 1, '#ecfeff');
      rect(ctx, 11, 10, 8, 1, '#67e8f9');
      // Tilted orbital ring
      drawLine30(ctx, 6, 11, 24, 7, '#67e8f9', 1);
      px(ctx, 23, 7, '#ffffff');
      return true;
    }
    case 1127: {
      // Diagnostic Relay Console — Angled station terminal with glowing cyan telemetry screen
      // Floor base & support column
      bevel30(ctx, 5, 24, 20, 5, '#334155', '#94a3b8', '#0f172a', out);
      bevel30(ctx, 10, 16, 10, 9, '#475569', '#94a3b8', '#1e293b', out);
      // Angled keyboard deck
      bevel30(ctx, 4, 14, 22, 5, '#64748b', '#cbd5e1', '#1e293b', out);
      rect(ctx, 6, 16, 5, 1, '#38bdf8');
      rect(ctx, 13, 16, 5, 1, '#f59e0b');
      rect(ctx, 20, 16, 3, 1, '#38bdf8');
      // Monitor housing & glowing cyan telemetry display
      bevel30(ctx, 4, 3, 22, 12, '#334155', '#94a3b8', '#0f172a', out);
      rect(ctx, 6, 5, 18, 8, '#082f49');
      // Telemetry waveform bars
      rect(ctx, 8, 9, 2, 3, '#22d3ee');
      rect(ctx, 11, 7, 2, 5, '#38bdf8');
      rect(ctx, 14, 8, 2, 4, '#67e8f9');
      rect(ctx, 17, 6, 2, 6, '#22d3ee');
      rect(ctx, 20, 10, 2, 2, '#f59e0b');
      px(ctx, 8, 6, '#e0f2fe');
      return true;
    }
    case 1128: {
      // Stasis Specimen Pod — Vertical cryo glass chamber with steel endcaps & floating cyan orb
      // Bottom & top steel endcaps
      bevel30(ctx, 5, 23, 20, 6, '#475569', '#cbd5e1', '#1e293b', out);
      bevel30(ctx, 5, 1, 20, 6, '#475569', '#cbd5e1', '#1e293b', out);
      rect(ctx, 10, 25, 10, 2, '#f59e0b');
      rect(ctx, 10, 3, 10, 2, '#38bdf8');
      // Glass cylinder frame
      rect(ctx, 7, 7, 16, 16, '#0c4a6e');
      rect(ctx, 8, 7, 14, 16, '#0891b2');
      // Side steel struts
      rect(ctx, 6, 7, 2, 16, '#334155');
      rect(ctx, 22, 7, 2, 16, '#334155');
      // Floating stasis core & glass sheen
      drawDisc30(ctx, 15, 15, 3.5, '#67e8f9', '#ffffff', '#0284c7', '#0e7490');
      rect(ctx, 9, 8, 1, 14, '#e0f2fe');
      px(ctx, 19, 10, '#cffafe');
      px(ctx, 18, 18, '#cffafe');
      return true;
    }
    case 1129: {
      // Orbital Beacon Lamp — Sleek steel stanchion topped with glowing amber-cyan beacon housing
      // Weighted base & tapered post
      bevel30(ctx, 8, 25, 14, 4, '#334155', '#94a3b8', '#0f172a', out);
      bevel30(ctx, 12, 13, 6, 13, '#475569', '#cbd5e1', '#1e293b', out);
      rect(ctx, 14, 16, 2, 7, '#0f172a');
      // Lantern cage & glowing beacon core
      bevel30(ctx, 9, 3, 12, 11, '#334155', '#94a3b8', '#0f172a', out);
      rect(ctx, 11, 5, 8, 7, '#fbbf24');
      rect(ctx, 12, 6, 6, 5, '#fef08a');
      rect(ctx, 13, 7, 4, 3, '#ffffff');
      // Top cyan cap antenna & collar glow
      rect(ctx, 13, 1, 4, 2, '#38bdf8');
      rect(ctx, 10, 12, 10, 1, '#38bdf8');
      return true;
    }
    case 1130: {
      // Comm-Dish Antenna — Orbital telemetry dish mounted on a braced steel tripod
      // Base mount & tripod legs
      bevel30(ctx, 7, 25, 16, 4, '#334155', '#94a3b8', '#0f172a', out);
      drawLine30(ctx, 10, 25, 15, 15, '#64748b', 2);
      drawLine30(ctx, 20, 25, 15, 15, '#475569', 2);
      rect(ctx, 13, 15, 4, 10, '#475569');
      // Parabolic dish arc facing upper-right
      drawDisc30(ctx, 14, 11, 7, '#94a3b8', '#e2e8f0', '#334155', out);
      drawDisc30(ctx, 17, 9, 5.2, '#0f172a', '#1e293b', '#020617', '#475569');
      // Feed horn boom & glowing cyan/amber signal emitter
      drawLine30(ctx, 14, 11, 22, 5, '#cbd5e1', 1);
      rect(ctx, 21, 4, 3, 3, '#38bdf8');
      px(ctx, 22, 5, '#ffffff');
      // Signal arcs
      px(ctx, 25, 3, '#67e8f9');
      px(ctx, 26, 5, '#67e8f9');
      px(ctx, 24, 2, '#f59e0b');
      return true;
    }

    // --- 2 Horizontally Mergable Platforms (1131..1132) ---
    case 1131: {
      // Titanium Grate Decking — Seamless horizontally-merging steel catwalk deck with amber safety lip
      bevel30(ctx, 0, 0, 30, 8, '#475569', '#cbd5e1', '#1e293b', out);
      rect(ctx, 1, 1, 28, 1, '#cbd5e1');
      rect(ctx, 1, 2, 28, 4, '#475569');
      // Exact period-2 perforated grate slots so stamping 2-texel edge strips tiles seamlessly
      for (let gx = 3; gx < 28; gx += 2) {
        rect(ctx, gx, 2, 1, 3, '#0f172a');
        px(ctx, gx, 2, '#38bdf8');
      }
      // Continuous amber trim underside lip
      rect(ctx, 1, 6, 28, 1, '#f59e0b');
      // Under-deck support trusses positioned clear of 2-texel join edges
      rect(ctx, 6, 8, 3, 3, '#334155');
      rect(ctx, 21, 8, 3, 3, '#334155');
      rect(ctx, 7, 8, 1, 2, '#94a3b8');
      rect(ctx, 22, 8, 1, 2, '#94a3b8');
      return true;
    }
    case 1132: {
      // Mag-Rail Bridge — Seamless horizontally-merging steel bridge beam with continuous cyan mag-lev core
      bevel30(ctx, 0, 0, 30, 9, '#334155', '#94a3b8', '#0f172a', out);
      rect(ctx, 1, 1, 28, 2, '#475569');
      rect(ctx, 1, 1, 28, 1, '#94a3b8');
      // Continuous glowing cyan magnetic core channel (fuses seamlessly edge-to-edge)
      rect(ctx, 1, 3, 28, 3, '#0284c7');
      rect(ctx, 1, 4, 28, 1, '#67e8f9');
      rect(ctx, 1, 6, 28, 2, '#1e293b');
      // Mag-lev clamp emitters positioned cleanly inside (clear of 2-texel join edges)
      bevel30(ctx, 6, 8, 5, 4, '#475569', '#cbd5e1', '#1e293b', out);
      bevel30(ctx, 19, 8, 5, 4, '#475569', '#cbd5e1', '#1e293b', out);
      rect(ctx, 7, 11, 3, 2, '#22d3ee');
      rect(ctx, 20, 11, 3, 2, '#22d3ee');
      // Amber safety studs on top deck
      px(ctx, 8, 1, '#f59e0b');
      px(ctx, 21, 1, '#f59e0b');
      return true;
    }

    // --- 3 Wrench-Editable Sci-Fi Signs (1133..1135) ---
    case 1133: {
      // Holo-Text Display Sign — Steel floor emitter projecting a glowing cyan holo-message screen
      // Emitter base pedestal
      bevel30(ctx, 8, 23, 14, 6, '#334155', '#94a3b8', '#0f172a', out);
      rect(ctx, 10, 21, 10, 2, '#0284c7');
      rect(ctx, 11, 21, 8, 1, '#67e8f9');
      // Floating holographic text panel
      bevel30(ctx, 3, 4, 24, 15, '#0c4a6e', '#67e8f9', '#0369a1', '#22d3ee');
      rect(ctx, 5, 6, 20, 11, '#082f49');
      // Glowing cyan text glyph lines
      rect(ctx, 7, 8, 14, 2, '#67e8f9');
      rect(ctx, 7, 11, 16, 1, '#38bdf8');
      rect(ctx, 7, 14, 11, 1, '#38bdf8');
      // Amber status corner pip
      rect(ctx, 22, 8, 2, 2, '#f59e0b');
      // Projection beams
      drawLine30(ctx, 11, 21, 6, 19, '#22d3ee', 1);
      drawLine30(ctx, 19, 21, 24, 19, '#22d3ee', 1);
      return true;
    }
    case 1134: {
      // Orbital Hazard Sign — Steel stanchion holding an amber-and-charcoal warning placard
      // Support post & base
      bevel30(ctx, 9, 25, 12, 4, '#334155', '#94a3b8', '#0f172a', out);
      bevel30(ctx, 13, 18, 4, 8, '#475569', '#cbd5e1', '#1e293b', out);
      // Warning placard board with amber border
      bevel30(ctx, 3, 4, 24, 15, '#d97706', '#fde68a', '#92400e', out);
      rect(ctx, 5, 6, 20, 11, '#1e293b');
      // Hazard stripe top bar
      for (let x = 5; x < 25; x++) {
        px(ctx, x, 6, ((x >> 1) & 1) === 0 ? '#f59e0b' : '#0f172a');
        px(ctx, x, 7, ((x >> 1) & 1) === 0 ? '#f59e0b' : '#0f172a');
      }
      // Exclamation icon + caption lines
      rect(ctx, 8, 9, 2, 4, '#fbbf24');
      rect(ctx, 8, 14, 2, 2, '#fbbf24');
      rect(ctx, 12, 10, 11, 2, '#e2e8f0');
      rect(ctx, 12, 13, 8, 1, '#94a3b8');
      return true;
    }
    case 1135: {
      // Wayfinder Arrow Sign — Illuminated orbital directional board with cyan chevron & sector label
      // Mounting pole & flange
      bevel30(ctx, 9, 25, 12, 4, '#334155', '#94a3b8', '#0f172a', out);
      bevel30(ctx, 13, 18, 4, 8, '#475569', '#cbd5e1', '#1e293b', out);
      // Directional dark-steel display board
      bevel30(ctx, 2, 5, 26, 14, '#334155', '#94a3b8', '#0f172a', out);
      rect(ctx, 4, 7, 22, 10, '#090d16');
      // Glowing cyan directional arrow pointing right
      rect(ctx, 6, 11, 11, 2, '#22d3ee');
      drawLine30(ctx, 14, 8, 18, 12, '#67e8f9', 1);
      drawLine30(ctx, 14, 15, 18, 11, '#67e8f9', 1);
      rect(ctx, 17, 11, 2, 2, '#ffffff');
      // Amber sector number readout dots on right
      rect(ctx, 21, 9, 3, 2, '#f59e0b');
      rect(ctx, 21, 13, 3, 2, '#38bdf8');
      return true;
    }

    case 565: {
      // Display Block — Empty Crystalline Glass Showcase Cube with steel/obsidian corner frame
      bevel30(ctx, 1, 1, 28, 28, '#1e293b', '#64748b', '#0f172a', out);
      // Translucent crystal glass interior
      ctx.fillStyle = 'rgba(186, 230, 253, 0.24)';
      ctx.fillRect(3, 3, 24, 24);
      ctx.fillStyle = 'rgba(56, 189, 248, 0.14)';
      ctx.fillRect(5, 5, 20, 20);
      // Inner showcase pedestal lip & top rim
      rect(ctx, 3, 25, 24, 2, '#475569');
      rect(ctx, 4, 25, 22, 1, '#94a3b8');
      rect(ctx, 3, 3, 24, 1, '#bae6fd');
      // Corner brass/alloy showcase rivets
      rect(ctx, 2, 2, 3, 3, '#94a3b8');
      rect(ctx, 25, 2, 3, 3, '#94a3b8');
      rect(ctx, 2, 25, 3, 3, '#94a3b8');
      rect(ctx, 25, 25, 3, 3, '#94a3b8');
      px(ctx, 3, 3, '#e0f2fe');
      px(ctx, 26, 3, '#e0f2fe');
      // Glass diagonal specular glint streaks
      ctx.fillStyle = 'rgba(255, 255, 255, 0.55)';
      drawLine30(ctx, 5, 11, 11, 5, 'rgba(255, 255, 255, 0.55)', 1);
      drawLine30(ctx, 6, 15, 15, 6, 'rgba(224, 242, 254, 0.35)', 1);
      return true;
    }

    case 566: {
      // Guestbook — Walkthroughable framed cork/bulletin Message Board with pinned public notes
      bevel30(ctx, 2, 3, 26, 24, '#78350f', '#b45309', '#451a03', out);
      // Cork surface
      rect(ctx, 4, 5, 22, 20, '#92400e');
      rect(ctx, 5, 6, 20, 18, '#a16207');
      // Top header nameplate bar
      rect(ctx, 8, 2, 14, 4, '#1e293b');
      rect(ctx, 9, 3, 12, 2, '#fde68a');
      // Pinned visitor note cards (yellow, cyan, rose, emerald)
      rect(ctx, 6, 8, 8, 7, '#fef08a');
      rect(ctx, 7, 10, 5, 1, '#78350f');
      rect(ctx, 7, 12, 6, 1, '#92400e');
      px(ctx, 10, 8, '#ef4444'); // pin

      rect(ctx, 16, 7, 8, 7, '#bae6fd');
      rect(ctx, 17, 9, 6, 1, '#0369a1');
      rect(ctx, 17, 11, 4, 1, '#0c4a6e');
      px(ctx, 20, 7, '#22c55e'); // pin

      rect(ctx, 7, 17, 9, 6, '#fbcfe8');
      rect(ctx, 8, 19, 6, 1, '#9d174d');
      rect(ctx, 8, 21, 5, 1, '#be185d');
      px(ctx, 11, 17, '#38bdf8'); // pin

      rect(ctx, 18, 16, 6, 7, '#bbf7d0');
      rect(ctx, 19, 18, 4, 1, '#166534');
      px(ctx, 21, 16, '#f59e0b'); // pin
      return true;
    }

    case 567: {
      // WorldCore Fish Archive — Sculpted backgroundless-corner aqua specimen vault with brass & aether dome
      // Top crowned brass/slate canopy (tapered, leaving upper outer corners transparent)
      rect(ctx, 6, 1, 18, 2, out);
      rect(ctx, 7, 2, 16, 2, '#f59e0b');
      rect(ctx, 9, 2, 12, 1, '#fef08a');
      rect(ctx, 4, 3, 22, 3, out);
      rect(ctx, 5, 4, 20, 2, '#334155');
      rect(ctx, 7, 4, 16, 1, '#94a3b8');
      px(ctx, 14, 4, '#38bdf8');
      px(ctx, 15, 4, '#e0f2fe');

      // Outer glass tank columns (leaving 2px outer margins clean)
      rect(ctx, 2, 6, 26, 19, out);
      rect(ctx, 3, 7, 2, 17, '#475569');
      rect(ctx, 3, 7, 1, 17, '#94a3b8');
      rect(ctx, 25, 7, 2, 17, '#334155');
      rect(ctx, 26, 7, 1, 17, '#1e293b');
      // Brass side clamp brackets
      rect(ctx, 2, 10, 3, 2, '#f59e0b');
      rect(ctx, 2, 19, 3, 2, '#f59e0b');
      rect(ctx, 25, 10, 3, 2, '#d97706');
      rect(ctx, 25, 19, 3, 2, '#d97706');

      // Deep layered illuminated water basin inside crystal tank
      rect(ctx, 5, 7, 20, 17, '#032942');
      rect(ctx, 5, 7, 20, 4, '#0c4a6e');
      rect(ctx, 5, 7, 20, 2, '#0ea5e9');
      rect(ctx, 5, 11, 20, 6, '#075985');
      // Seabed coral pebbles & aquatic kelp fronds
      rect(ctx, 5, 22, 20, 2, '#1e3a5f');
      rect(ctx, 7, 21, 3, 2, '#0f766e');
      rect(ctx, 8, 19, 1, 3, '#10b981');
      rect(ctx, 20, 20, 2, 3, '#059669');
      rect(ctx, 21, 18, 1, 3, '#34d399');

      // Detailed multi-tone trophy fish specimen suspended in stasis light
      rect(ctx, 10, 12, 8, 5, '#f59e0b');
      rect(ctx, 11, 13, 6, 3, '#fde047');
      rect(ctx, 12, 11, 4, 1, '#fb923c'); // dorsal fin
      rect(ctx, 12, 17, 3, 1, '#ea580c'); // ventral fin
      rect(ctx, 8, 13, 2, 3, '#fb923c');  // snout
      rect(ctx, 18, 13, 2, 3, '#ea580c'); // tail stem
      rect(ctx, 20, 11, 2, 2, '#f59e0b'); // upper tail lobe
      rect(ctx, 20, 16, 2, 2, '#f59e0b'); // lower tail lobe
      px(ctx, 10, 14, '#090d16'); // dark eye
      px(ctx, 11, 13, '#ffffff'); // specular scale

      // Rising stasis micro-bubbles & crisp diagonal glass shine
      px(ctx, 7, 11, '#bae6fd');
      px(ctx, 9, 9, '#e0f2fe');
      px(ctx, 17, 9, '#7dd3fc');
      px(ctx, 22, 16, '#bae6fd');
      rect(ctx, 6, 8, 1, 12, 'rgba(224, 242, 254, 0.55)');
      rect(ctx, 7, 8, 1, 5, 'rgba(255, 255, 255, 0.45)');

      // Stepped grounded pedestal base with aether trim
      rect(ctx, 1, 25, 28, 5, out);
      rect(ctx, 2, 26, 26, 3, '#334155');
      rect(ctx, 2, 26, 26, 1, '#64748b');
      rect(ctx, 6, 27, 18, 1, '#38bdf8');
      rect(ctx, 11, 27, 8, 1, '#e0f2fe');
      return true;
    }

    case 571: {
      // Wearable Mannequin — Grey still idle Default Player statue on a stepped stone pedestal
      // 1. Stepped stone pedestal base (x = 3..26, y = 24..29)
      rect(ctx, 5, 24, 20, 3, out);
      rect(ctx, 6, 25, 18, 1, '#cbd5e1');
      rect(ctx, 6, 26, 18, 1, '#64748b');
      rect(ctx, 3, 26, 24, 4, out);
      rect(ctx, 4, 27, 22, 2, '#475569');
      rect(ctx, 5, 27, 20, 1, '#94a3b8');
      rect(ctx, 11, 28, 8, 1, '#cbd5e1');

      // 2. Compact legs & flat feet planted on the pedestal (y = 19..24)
      rect(ctx, 9, 19, 5, 6, out);
      rect(ctx, 10, 20, 3, 4, '#94a3b8');
      rect(ctx, 10, 22, 4, 2, '#cbd5e1');
      rect(ctx, 16, 19, 5, 6, out);
      rect(ctx, 17, 20, 3, 4, '#64748b');
      rect(ctx, 17, 22, 4, 2, '#94a3b8');

      // 3.Resting arms at sides (left arm x = 5..9, right arm x = 21..25, y = 11..20)
      rect(ctx, 5, 11, 4, 9, out);
      rect(ctx, 6, 12, 2, 7, '#cbd5e1');
      rect(ctx, 6, 12, 2, 2, '#e2e8f0');
      rect(ctx, 21, 11, 4, 9, out);
      rect(ctx, 22, 12, 2, 7, '#64748b');
      rect(ctx, 22, 12, 2, 2, '#94a3b8');

      // 4. Athletic contoured Default Player torso (x = 8..22, y = 10..20)
      rect(ctx, 8, 10, 14, 7, out);
      rect(ctx, 9, 11, 12, 5, '#94a3b8');
      rect(ctx, 9, 11, 6, 3, '#cbd5e1');
      rect(ctx, 10, 11, 3, 1, '#e2e8f0');
      rect(ctx, 15, 14, 1, 5, '#64748b');
      rect(ctx, 9, 16, 12, 4, out);
      rect(ctx, 10, 16, 10, 3, '#94a3b8');
      rect(ctx, 10, 18, 10, 1, '#64748b');

      // 5. Sculpted Default Player head with ear tab & neutral face eyes (x = 8..22, y = 1..11)
      rect(ctx, 9, 1, 12, 2, out);
      rect(ctx, 8, 2, 14, 8, out);
      rect(ctx, 9, 9, 12, 2, out);
      rect(ctx, 7, 5, 2, 3, out); // ear tab
      rect(ctx, 8, 6, 1, 1, '#cbd5e1');
      rect(ctx, 9, 2, 12, 8, '#94a3b8');
      rect(ctx, 10, 2, 10, 2, '#e2e8f0');
      rect(ctx, 9, 3, 5, 5, '#cbd5e1');
      rect(ctx, 18, 3, 3, 6, '#64748b');
      rect(ctx, 10, 9, 10, 1, '#64748b');
      // Sculpted brows, dual-tone stone eyes & neutral mouth
      rect(ctx, 10, 4, 3, 1, '#334155');
      rect(ctx, 16, 4, 3, 1, '#334155');
      rect(ctx, 10, 5, 3, 2, '#e2e8f0');
      rect(ctx, 11, 5, 2, 2, out);
      px(ctx, 11, 5, '#64748b');
      rect(ctx, 16, 5, 3, 2, '#e2e8f0');
      rect(ctx, 17, 5, 2, 2, out);
      px(ctx, 17, 5, '#64748b');
      rect(ctx, 13, 8, 3, 1, '#334155');
      return true;
    }

    case 581: {
      // Rapid-Bloom Fertilizer — Sealed emerald botanical nutrient pouch with sprout wing emblem
      rect(ctx, 6, 2, 18, 4, out);
      for (let cx = 7; cx < 23; cx += 2) {
        rect(ctx, cx, 3, 1, 2, '#a7f3d0');
        rect(ctx, cx + 1, 3, 1, 2, '#059669');
      }
      bevel30(ctx, 4, 5, 22, 23, '#065f46', '#34d399', '#022c22', out);
      bevel30(ctx, 6, 8, 18, 17, '#064e3b', '#10b981', '#022c22', out);
      // Framed bright emblem patch
      bevel30(ctx, 8, 10, 14, 13, '#ecfdf5', '#ffffff', '#a7f3d0', out);
      // Rising sprout & fast chevron lightning leaf inside patch
      rect(ctx, 14, 13, 2, 8, '#059669');
      rect(ctx, 10, 14, 4, 3, '#10b981');
      rect(ctx, 16, 12, 4, 3, '#34d399');
      px(ctx, 15, 11, '#38bdf8');
      px(ctx, 11, 21, '#22c55e');
      px(ctx, 18, 21, '#22c55e');
      return true;
    }

    case 582: {
      // Bountiful Harvest Fertilizer — Rich amber-gold mineral nutrient sack with triple-harvest crown emblem
      rect(ctx, 6, 2, 18, 4, out);
      for (let cx = 7; cx < 23; cx += 2) {
        rect(ctx, cx, 3, 1, 2, '#fef08a');
        rect(ctx, cx + 1, 3, 1, 2, '#d97706');
      }
      bevel30(ctx, 4, 5, 22, 23, '#b45309', '#fbbf24', '#78350f', out);
      bevel30(ctx, 6, 8, 18, 17, '#92400e', '#f59e0b', '#451a03', out);
      // Cream harvest crest patch
      bevel30(ctx, 8, 10, 14, 13, '#fffbeb', '#ffffff', '#fde68a', out);
      // Three plump golden harvest fruits / leaves
      drawDisc30(ctx, 11, 18, 2.3, '#f59e0b', '#fef08a', '#b45309', out);
      drawDisc30(ctx, 19, 18, 2.3, '#f59e0b', '#fef08a', '#b45309', out);
      drawDisc30(ctx, 15, 14, 2.5, '#10b981', '#a7f3d0', '#065f46', out);
      px(ctx, 15, 10, '#fef08a');
      return true;
    }

    case 3: {
      // BG_SKY — Cosmic Aether Starfield & Twilight Nebula Backdrop
      rect(ctx, 0, 0, 30, 30, '#071428');
      rect(ctx, 0, 0, 30, 10, '#0a1e3c');
      rect(ctx, 0, 10, 30, 10, '#0e2952');
      rect(ctx, 0, 20, 30, 10, '#133668');
      // Nebula cloud wisps
      rect(ctx, 3, 6, 10, 3, '#1e40af');
      rect(ctx, 6, 5, 6, 2, '#3b82f6');
      rect(ctx, 16, 15, 11, 3, '#1d4ed8');
      rect(ctx, 18, 14, 7, 2, '#38bdf8');
      // Twinkling starlight pixels
      px(ctx, 5, 3, '#e0f2fe');
      px(ctx, 23, 4, '#fde047');
      px(ctx, 22, 4, '#fef08a');
      px(ctx, 23, 3, '#fef08a');
      px(ctx, 24, 4, '#fef08a');
      px(ctx, 23, 5, '#fef08a');
      px(ctx, 12, 11, '#bae6fd');
      px(ctx, 26, 12, '#e0f2fe');
      px(ctx, 4, 19, '#7dd3fc');
      px(ctx, 14, 24, '#fef08a');
      px(ctx, 25, 25, '#bae6fd');
      return true;
    }

    default:
      return false;
  }
}
