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

export function drawWearableItem30(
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
    case 500: {
      // Dirt — Rich loamy earth with pebbles & root flecks
      drawStoneMatrix30(ctx, '#8b5a2b', '#5c3a21', '#c68b59', 500, 'granular');
      return true;
    }
    case 501: {
      // Rock — Fractured crag stone with quartz flecks
      drawStoneMatrix30(ctx, '#64748b', '#334155', '#cbd5e1', 501, 'cobble');
      return true;
    }
    case 502: {
      // Lava — Incandescent magma currents with dark cooling crust islands
      bevel30(ctx, 0, 0, 30, 30, '#ea580c', '#fde047', '#9a3412', '#451a03');
      for (let y = 2; y < 28; y++) {
        for (let x = 2; x < 28; x++) {
          const v = Math.sin(x * 0.38 + y * 0.25) + Math.cos(y * 0.42 - x * 0.3);
          if (v > 1.05) px(ctx, x, y, '#fef08a');
          else if (v > 0.35) px(ctx, x, y, '#f97316');
          else if (v < -0.75) px(ctx, x, y, '#451a03');
          else px(ctx, x, y, '#dc2626');
        }
      }
      return true;
    }
    case 503: {
      // Cave Background — Recessed dark subterranean masonry
      drawBricks30(ctx, '#334155', '#0f172a', 503, { recessed: true, rows: 5 });
      return true;
    }
    case 504: {
      // Sand — Wind-rippled golden silica dunes
      drawStoneMatrix30(ctx, '#eab308', '#ca8a04', '#fef08a', 504, 'strata');
      return true;
    }
    case 505: {
      // Door — Arched oak-and-iron portal door with viewing grille & brass ring
      bevel30(ctx, 3, 1, 24, 28, '#78350f', '#d97706', '#451a03', out);
      drawWoodPlanks30(ctx, '#92400e', 505, { vertical: true });
      // Iron barred window grille in upper door
      bevel30(ctx, 8, 5, 14, 9, '#0f172a', '#64748b', '#020617', out);
      for (const gx of [11, 15, 18]) {
        rect(ctx, gx, 6, 1, 7, '#94a3b8');
      }
      // Golden doorknob on right
      drawDisc30(ctx, 21, 18, 2.0, '#facc15', '#ffffff', '#b45309', out);
      return true;
    }
    case 506:
    case 527: {
      // Glass Pane (506) & Glass Block (527) — Crystalline framed window with sky reflections
      const rim = itemId === 506 ? '#38bdf8' : '#7dd3fc';
      bevel30(ctx, 0, 0, 30, 30, '#0284c7', '#e0f2fe', '#0369a1', out);
      rect(ctx, 3, 3, 24, 24, '#0c4a6e');
      if (itemId === 506) {
        // Cross mullions
        rect(ctx, 14, 2, 2, 26, rim);
        rect(ctx, 2, 14, 26, 2, rim);
      }
      // Crisp diagonal specular reflection streaks
      drawLine30(ctx, 5, 11, 11, 5, '#ffffff', 2);
      drawLine30(ctx, 17, 23, 23, 17, '#bae6fd', 2);
      return true;
    }
    case 507: {
      // Grass — Sculpted 2.5D emerald turf canopy overhanging rich loamy soil
      drawStoneMatrix30(ctx, '#8b5a2b', '#5c3a21', '#c68b59', 507, 'granular');
      // Hue-shifted selective forest outline along sunlit top edge
      rect(ctx, 0, 0, 29, 1, selectOutlineColor('#22c55e', true, out));
      rect(ctx, 0, 0, 1, 9, selectOutlineColor('#22c55e', true, out));
      // Layered sunlit 2.5D turf cap
      rect(ctx, 1, 1, 28, 7, '#16a34a');
      rect(ctx, 1, 1, 28, 3, '#4ade80');
      rect(ctx, 1, 1, 28, 1, '#86efac');
      rect(ctx, 2, 1, 13, 1, '#bbf7d0');
      // Subtle blade texture variation across top turf cap
      for (let x = 2; x < 28; x += 3) {
        px(ctx, x, 3, '#22c55e');
        px(ctx, x + 1, 2, '#86efac');
      }
      // Sculpted overhanging grass blades with cast shadow tucked onto soil
      for (let x = 1; x < 29; x += 2) {
        const drop = 2 + ((x * 7) % 4);
        rect(ctx, x, 7, 2, drop, x % 4 === 1 ? '#22c55e' : '#15803d');
        px(ctx, x, 7, '#4ade80');
        rect(ctx, x, 7 + drop, 2, 1, '#14532d');
        // Cast soil shadow directly beneath overhanging grass lobe
        if (8 + drop < 28) {
          rect(ctx, x, 8 + drop, 2, 1, '#3d2213');
        }
      }
      return true;
    }
    case 508: {
      // Lava Rock — Charred basalt scoria with glowing magma fissures
      drawStoneMatrix30(ctx, '#27272a', '#09090b', '#52525b', 508, 'cobble');
      drawLine30(ctx, 5, 7, 16, 15, '#ea580c', 2);
      drawLine30(ctx, 16, 15, 24, 10, '#f97316', 2);
      drawLine30(ctx, 13, 15, 10, 24, '#facc15', 1);
      px(ctx, 16, 15, '#fef08a');
      return true;
    }
    case 509: {
      // Sign — Framed wooden noticeboard on post with inscribed lines
      bevel30(ctx, 13, 17, 4, 12, '#78350f', '#b45309', '#451a03', out);
      bevel30(ctx, 2, 4, 26, 15, '#b45309', '#fbbf24', '#78350f', out);
      bevel30(ctx, 4, 6, 22, 11, '#fde68a', '#fef9c3', '#d97706', out);
      rect(ctx, 7, 9, 16, 1, '#78350f');
      rect(ctx, 7, 12, 12, 1, '#78350f');
      rect(ctx, 7, 14, 14, 1, '#92400e');
      return true;
    }
    case 510: {
      // Wood Block — Planed oak timber planks
      drawWoodPlanks30(ctx, '#b45309', 510);
      return true;
    }
    case 511: {
      // Bricks — Classic masonry brickwork
      drawBricks30(ctx, '#94a3b8', '#334155', 511, { rows: 5, cracked: true });
      return true;
    }
    case 512: {
      // Crappy Sign — Crooked driftwood sign nailed askew
      bevel30(ctx, 13, 16, 4, 13, '#5c3a21', '#8b5a2b', '#271509', out);
      bevel30(ctx, 3, 6, 24, 11, '#8b5a2b', '#c68b59', '#451a03', out);
      drawLine30(ctx, 6, 10, 22, 12, '#271509', 1);
      drawLine30(ctx, 7, 13, 19, 14, '#271509', 1);
      px(ctx, 5, 8, '#94a3b8');
      px(ctx, 24, 14, '#94a3b8');
      return true;
    }
    case 513:
    case 515:
    case 536: {
      // Daisy (513), Rose (515), Poppy (536) — Botanical flower clusters with stems & leaves
      const petalCol = itemId === 513 ? '#f8fafc' : itemId === 515 ? '#e11d48' : '#ef4444';
      const petalSh = itemId === 513 ? '#cbd5e1' : itemId === 515 ? '#881337' : '#991b1b';
      const eyeCol = itemId === 513 ? '#facc15' : itemId === 515 ? '#fecdd3' : '#1e293b';
      // Leafy stems
      drawLine30(ctx, 15, 28, 15, 12, '#15803d', 3);
      drawLine30(ctx, 15, 24, 9, 17, '#16a34a', 2);
      drawLine30(ctx, 15, 22, 21, 16, '#22c55e', 2);
      // Main blossom head
      for (const [px0, py0] of [
        [15, 7],
        [15, 15],
        [11, 11],
        [19, 11],
        [12, 8],
        [18, 8],
        [12, 14],
        [18, 14],
      ]) {
        drawDisc30(ctx, px0, py0, 2.6, petalCol, '#ffffff', petalSh, out);
      }
      drawDisc30(ctx, 15, 11, 2.5, eyeCol, '#ffffff', petalSh, out);
      return true;
    }
    case 514: {
      // Mushroom — Spotted red Amanita toadstool with cream stalk & mossy turf
      rect(ctx, 5, 25, 20, 4, '#15803d');
      bevel30(ctx, 11, 14, 8, 12, '#fef3c7', '#ffffff', '#d97706', out);
      // Rounded spotted cap
      bevel30(ctx, 4, 6, 22, 10, '#dc2626', '#fca5a5', '#7f1d1d', out);
      for (const [sx, sy] of [
        [8, 9],
        [14, 8],
        [20, 10],
        [11, 12],
      ]) {
        rect(ctx, sx, sy, 3, 2, '#ffffff');
      }
      return true;
    }
    case 516: {
      // Wheat — Golden bearded wheat stalks heavy with grain
      for (const sx of [6, 12, 18, 23]) {
        drawLine30(ctx, sx, 28, sx, 6, '#ca8a04', 2);
        bevel30(ctx, sx - 2, 4, 5, 11, '#eab308', '#fef08a', '#a16207', out);
        px(ctx, sx, 2, '#fef08a');
      }
      // Red harvest ribbon tying sheaf together
      bevel30(ctx, 5, 20, 20, 4, '#dc2626', '#fca5a5', '#7f1d1d', out);
      return true;
    }
    case 517: {
      // Wooden Platform — Sculpted 2.5D timber scaffold deck with beveled knee braces
      bevel30(ctx, 0, 0, 30, 8, '#b45309', '#fcd34d', '#78350f', out);
      // Warm top walkable deck highlight + underside lip
      rect(ctx, 1, 1, 28, 1, '#fde68a');
      rect(ctx, 1, 6, 28, 1, '#5c280b');
      for (const pxCol of [6, 12, 18, 24]) {
        rect(ctx, pxCol, 1, 1, 6, '#451a03');
        px(ctx, pxCol + 1, 2, '#fbbf24');
      }
      const braceOut = selectOutlineColor('#92400e', false, out);
      drawLine30(ctx, 3, 8, 9, 17, braceOut, 4);
      drawLine30(ctx, 3, 8, 9, 17, '#92400e', 2);
      drawLine30(ctx, 3, 8, 8, 15, '#d97706', 1);
      drawLine30(ctx, 26, 8, 20, 17, braceOut, 4);
      drawLine30(ctx, 26, 8, 20, 17, '#78350f', 2);
      drawLine30(ctx, 25, 8, 20, 15, '#b45309', 1);
      return true;
    }
    case 518:
    case 519:
    case 520:
    case 521:
    case 522:
    case 523:
    case 524:
    case 526:
    case 534:
    case 535: {
      // Painted Architectural Color Blocks — High-gloss enameled bevel tiles with inner facet & rivets
      const ramp = deriveColorRamp(p);
      bevel30(ctx, 0, 0, 30, 30, ramp.base, ramp.highlight, ramp.shadow, ramp.outline);
      bevel30(ctx, 4, 4, 22, 22, ramp.base, shadeHex(ramp.highlight, 0.12), ramp.shadow, ramp.shadow);
      // Glossy diagonal specular sheen
      drawLine30(ctx, 7, 13, 13, 7, shadeHex(ramp.highlight, 0.25), 2);
      for (const [rx, ry] of [
        [2, 2],
        [26, 2],
        [2, 26],
        [26, 26],
      ]) {
        rect(ctx, rx, ry, 2, 2, ramp.highlight);
      }
      return true;
    }
    case 525: {
      // Window — Four-pane wooden casement window with sill box
      bevel30(ctx, 1, 1, 28, 28, '#92400e', '#f59e0b', '#451a03', out);
      bevel30(ctx, 4, 4, 22, 20, '#0284c7', '#bae6fd', '#0c4a6e', out);
      // Wooden muntin crossbars
      rect(ctx, 14, 4, 2, 20, '#92400e');
      rect(ctx, 4, 13, 22, 2, '#92400e');
      // Reflections & bottom sill ledge
      drawLine30(ctx, 6, 10, 10, 6, '#ffffff', 1);
      drawLine30(ctx, 18, 20, 22, 16, '#ffffff', 1);
      bevel30(ctx, 0, 24, 30, 5, '#b45309', '#fde68a', '#78350f', out);
      return true;
    }
    case 528: {
      // Toilet — Porcelain cistern tank, hinged seat & pedestal bowl
      bevel30(ctx, 6, 2, 14, 11, '#f8fafc', '#ffffff', '#cbd5e1', out);
      rect(ctx, 18, 5, 3, 2, '#facc15'); // Flush handle
      bevel30(ctx, 5, 13, 19, 5, '#e2e8f0', '#ffffff', '#94a3b8', out);
      bevel30(ctx, 7, 18, 15, 6, '#f8fafc', '#ffffff', '#cbd5e1', out);
      bevel30(ctx, 9, 23, 11, 6, '#cbd5e1', '#f8fafc', '#64748b', out);
      return true;
    }
    case 529: {
      // Red Bricks — Kiln-fired crimson terracotta masonry
      drawBricks30(ctx, '#dc2626', '#450a0a', 529, { rows: 5 });
      return true;
    }
    case 530: {
      // Death Spikes — Serrated steel floor spikes on hazard baseplate
      bevel30(ctx, 1, 23, 28, 6, '#334155', '#94a3b8', '#0f172a', out);
      for (const sx of [5, 12, 19, 25]) {
        drawDiamond30(ctx, sx, 15, 3.2, 8.5, '#cbd5e1', '#ffffff', '#475569', out);
        px(ctx, sx, 7, '#ef4444');
      }
      return true;
    }
    case 531: {
      // Dungeon Door — Heavy gothic iron-barred portcullis with stone arch
      bevel30(ctx, 1, 1, 28, 28, '#334155', '#94a3b8', '#0f172a', out);
      rect(ctx, 5, 5, 20, 23, '#090d16');
      for (const gx of [8, 12, 16, 20]) {
        rect(ctx, gx, 5, 2, 23, '#64748b');
        px(ctx, gx, 6, '#cbd5e1');
      }
      for (const gy of [10, 17, 23]) {
        rect(ctx, 5, gy, 20, 2, '#475569');
      }
      return true;
    }
    case 532: {
      // Bush — Rounded woodland foliage shrub
      drawDisc30(ctx, 10, 18, 7, '#16a34a', '#4ade80', '#14532d', out);
      drawDisc30(ctx, 20, 18, 7, '#15803d', '#4ade80', '#052e16', out);
      drawDisc30(ctx, 15, 12, 8, '#22c55e', '#86efac', '#15803d', out);
      return true;
    }
    case 533: {
      // Hedge — Manicured boxwood topiary block with dense leaf texture
      drawStoneMatrix30(ctx, '#16a34a', '#14532d', '#4ade80', 533, 'granular');
      return true;
    }
    case 537: {
      // Wooden Background — Recessed tongue-and-groove timber wall
      drawWoodPlanks30(ctx, '#78350f', 537, { recessed: true, vertical: true });
      return true;
    }
    case 538: {
      // Rock Background — Recessed fieldstone wall
      drawStoneMatrix30(ctx, '#475569', '#1e293b', '#64748b', 538, 'cobble');
      return true;
    }
    case 539: {
      // Pointy Sign — Arrow signpost pointing right
      bevel30(ctx, 12, 16, 4, 13, '#78350f', '#b45309', '#451a03', out);
      bevel30(ctx, 2, 7, 21, 10, '#d97706', '#fde68a', '#78350f', out);
      drawDiamond30(ctx, 22, 12, 5, 5, '#d97706', '#fde68a', '#78350f', out);
      rect(ctx, 6, 11, 14, 2, '#451a03');
      return true;
    }
    case 540: {
      // Danger Sign — Yellow & black hazard sign with exclamation emblem
      bevel30(ctx, 13, 19, 4, 10, '#475569', '#94a3b8', '#1e293b', out);
      drawDiamond30(ctx, 15, 11, 10, 9, '#facc15', '#fef9c3', '#ca8a04', out);
      rect(ctx, 14, 7, 2, 5, '#0f172a');
      rect(ctx, 14, 14, 2, 2, '#0f172a');
      return true;
    }
    case 541: {
      // Blueberry — Fruiting shrub laden with plump indigo-blue berries
      drawDisc30(ctx, 15, 15, 11, '#15803d', '#4ade80', '#052e16', out);
      for (const [bx, by] of [
        [10, 11],
        [18, 10],
        [14, 15],
        [9, 18],
        [20, 17],
        [15, 21],
      ]) {
        drawDisc30(ctx, bx, by, 2.4, '#3b82f6', '#93c5fd', '#1d4ed8', out);
      }
      return true;
    }

    // =========================================================================
    // 7. AGRICULTURAL OVERHAUL: SEED POT, MATTERAGEN ENGINES, ATM, VAULT, SOIL (550..558)
    // =========================================================================
    case 550: {
      // Seed Pot / Growbox — Glazed terracotta & brass planter box with rich soil
      bevel30(ctx, 2, 8, 26, 7, '#c2410c', '#fb923c', '#7c2d12', out);
      bevel30(ctx, 4, 14, 22, 14, '#9a3412', '#ea580c', '#431407', out);
      // Rich dark soil bed & sprouting seedling
      rect(ctx, 4, 6, 22, 3, '#451a03');
      drawDisc30(ctx, 13, 5, 2.2, '#22c55e', '#86efac', '#15803d', out);
      drawDisc30(ctx, 17, 5, 2.2, '#22c55e', '#86efac', '#15803d', out);
      // Brass moisture badge on front
      bevel30(ctx, 12, 18, 6, 6, '#eab308', '#fef08a', '#a16207', out);
      px(ctx, 14, 20, '#38bdf8');
      px(ctx, 15, 20, '#38bdf8');
      return true;
    }

    case 551:
    case 552:
    case 553:
    case 554:
    case 555: {
      // Tier I–V Luxury Crystal-Reactor Matteragen Pedestals
      // Matching cylindrical Raw Gem Fuel Cell aesthetic with clear recessed chamber
      // aligned to engine.ts 3-state particle window (x=10..19, y=12..19 -> 20..40, 24..38 in 60px).
      const mOut = '#151b26';
      const tierCfg =
        itemId === 551
          ? {
              trim: '#d97706',
              trimHi: '#fde68a',
              trimLo: '#78350f',
              body: '#1e293b',
              bodyHi: '#334155',
              core: '#10b981',
              hi: '#4ade80',
              roman: 1 as const,
            }
          : itemId === 552
            ? {
                trim: '#ea580c',
                trimHi: '#fdba74',
                trimLo: '#7c2d12',
                body: '#1e293b',
                bodyHi: '#3f2e26',
                core: '#f59e0b',
                hi: '#fbbf24',
                roman: 2 as const,
              }
            : itemId === 553
              ? {
                  trim: '#94a3b8',
                  trimHi: '#f1f5f9',
                  trimLo: '#475569',
                  body: '#1e293b',
                  bodyHi: '#263244',
                  core: '#0ea5e9',
                  hi: '#67e8f9',
                  roman: 3 as const,
                }
              : itemId === 554
                ? {
                    trim: '#eab308',
                    trimHi: '#fef08a',
                    trimLo: '#854d0e',
                    body: '#221b38',
                    bodyHi: '#3b2d5e',
                    core: '#a855f7',
                    hi: '#f0abfc',
                    roman: 4 as const,
                  }
                : {
                    trim: '#facc15',
                    trimHi: '#ffffff',
                    trimLo: '#a16207',
                    body: '#1e1b4b',
                    bodyHi: '#312e81',
                    core: '#facc15',
                    hi: '#ffffff',
                    roman: 5 as const,
                  };

      // Sleek architectural crystal-reactor crown & pedestal contour (#151b26)
      rect(ctx, 7, 1, 16, 2, mOut);
      rect(ctx, 4, 3, 22, 25, mOut);
      rect(ctx, 2, 24, 26, 5, mOut);

      // Stepped luxury crown cap (y=2..9)
      rect(ctx, 8, 2, 14, 2, tierCfg.trim);
      rect(ctx, 9, 2, 10, 1, tierCfg.trimHi);
      rect(ctx, 5, 4, 20, 6, tierCfg.body);
      rect(ctx, 6, 4, 18, 2, tierCfg.bodyHi);
      rect(ctx, 6, 9, 18, 1, tierCfg.trim);

      // Upper tier crystal crown emitter
      rect(ctx, 14, 2, 2, 2, tierCfg.core);
      px(ctx, 14, 2, tierCfg.hi);

      // Roman numeral tier emblem (y=5..7)
      if (tierCfg.roman === 1) {
        rect(ctx, 14, 5, 2, 3, tierCfg.hi);
      } else if (tierCfg.roman === 2) {
        rect(ctx, 12, 5, 2, 3, tierCfg.hi);
        rect(ctx, 16, 5, 2, 3, tierCfg.hi);
      } else if (tierCfg.roman === 3) {
        rect(ctx, 11, 5, 2, 3, tierCfg.hi);
        rect(ctx, 14, 5, 2, 3, tierCfg.hi);
        rect(ctx, 17, 5, 2, 3, tierCfg.hi);
      } else if (tierCfg.roman === 4) {
        rect(ctx, 11, 5, 2, 3, tierCfg.hi);
        rect(ctx, 14, 5, 1, 2, tierCfg.hi);
        rect(ctx, 18, 5, 1, 2, tierCfg.hi);
        rect(ctx, 15, 7, 3, 1, tierCfg.hi);
      } else {
        rect(ctx, 12, 5, 1, 2, tierCfg.hi);
        rect(ctx, 17, 5, 1, 2, tierCfg.hi);
        rect(ctx, 13, 7, 4, 1, tierCfg.hi);
      }

      // Flanking obsidian & metallic trim support pillars (x=5..8 & 21..24, y=10..21)
      rect(ctx, 5, 10, 4, 12, tierCfg.body);
      rect(ctx, 6, 10, 1, 12, tierCfg.trim);
      rect(ctx, 21, 10, 4, 12, tierCfg.body);
      rect(ctx, 23, 10, 1, 12, tierCfg.trimLo);
      // Glowing side conduit accent pips
      rect(ctx, 7, 14, 1, 4, tierCfg.core);
      rect(ctx, 22, 14, 1, 4, tierCfg.core);

      // Open cylindrical crystal synthesis chamber window (x=9..20, y=11..20)
      rect(ctx, 9, 10, 12, 1, tierCfg.trimLo);
      rect(ctx, 9, 21, 12, 1, tierCfg.trimLo);
      // Subtle translucent crystal glass tint + vertical specular sheen (clean & unobstructed)
      rect(ctx, 9, 11, 12, 10, 'rgba(9, 14, 24, 0.38)');
      rect(ctx, 10, 12, 1, 8, 'rgba(255, 255, 255, 0.22)');
      rect(ctx, 19, 12, 1, 8, 'rgba(255, 255, 255, 0.08)');
      px(ctx, 11, 12, tierCfg.hi);
      px(ctx, 18, 19, tierCfg.core);

      // Stepped luxury lower pedestal & stabilizer feet (y=22..28)
      rect(ctx, 5, 22, 20, 3, tierCfg.body);
      rect(ctx, 6, 22, 18, 1, tierCfg.trim);
      rect(ctx, 3, 25, 24, 3, tierCfg.bodyHi);
      rect(ctx, 4, 25, 22, 1, tierCfg.trimHi);
      rect(ctx, 11, 26, 8, 1, tierCfg.core);
      rect(ctx, 13, 26, 4, 1, tierCfg.hi);
      rect(ctx, 4, 28, 5, 1, tierCfg.trimLo);
      rect(ctx, 21, 28, 5, 1, tierCfg.trimLo);
      return true;
    }

    case 556: {
      // ATM Machine — Chiseled dark-steel banking kiosk matching reference sprite:
      // Golden "ATM" marquee header, emerald bank-temple screen, 3x3 keypad, striped card slot & cash dispenser
      // Stepped upper crown & outer steel cabinet
      rect(ctx, 7, 0, 16, 2, out);
      rect(ctx, 8, 1, 14, 1, '#dbe6f7');
      bevel30(ctx, 4, 2, 22, 26, '#262b3c', '#94a3b8', '#141824', out);
      // Left & right silver side pillars
      rect(ctx, 5, 4, 2, 22, '#8b9bb4');
      rect(ctx, 5, 4, 1, 22, '#cbd5e1');
      rect(ctx, 23, 4, 2, 22, '#64748b');
      // Yellow marquee frame & "ATM" header (y = 3..8)
      bevel30(ctx, 8, 3, 14, 6, '#141824', '#facc15', '#ca8a04', '#facc15');
      px(ctx, 6, 5, '#facc15');
      px(ctx, 23, 5, '#facc15');
      // Crisp pixel "A T M" letters inside header
      rect(ctx, 10, 5, 2, 3, '#facc15');
      rect(ctx, 14, 5, 2, 3, '#facc15');
      rect(ctx, 13, 5, 4, 1, '#fde047');
      rect(ctx, 18, 5, 3, 3, '#facc15');
      px(ctx, 19, 6, '#141824');
      // Recessed emerald screen (y = 9..16) with white bank-temple icon & lime corner brackets
      bevel30(ctx, 8, 9, 14, 8, '#056028', '#16a34a', '#033a18', out);
      // Yellow side status LED bars flanking screen
      rect(ctx, 6, 11, 1, 4, '#facc15');
      rect(ctx, 23, 11, 1, 4, '#facc15');
      // Lime corner brackets inside screen
      px(ctx, 9, 10, '#4ade80');
      px(ctx, 20, 10, '#4ade80');
      px(ctx, 9, 15, '#4ade80');
      px(ctx, 20, 15, '#4ade80');
      // White bank temple roof + 3 columns + base inside screen
      rect(ctx, 13, 10, 4, 1, '#ffffff');
      rect(ctx, 11, 11, 8, 1, '#ffffff');
      rect(ctx, 11, 12, 1, 2, '#ffffff');
      rect(ctx, 14, 12, 2, 2, '#ffffff');
      rect(ctx, 18, 12, 1, 2, '#ffffff');
      rect(ctx, 11, 14, 8, 1, '#ffffff');
      // Control deck (y = 17..21): 3x3 silver keypad (left), green/yellow buttons (mid), gold card slot + green/white card (right)
      for (let ky = 17; ky <= 19; ky++) {
        for (let kx = 8; kx <= 12; kx += 2) {
          px(ctx, kx, ky, '#cbd5e1');
        }
      }
      px(ctx, 14, 17, '#22c55e');
      px(ctx, 14, 19, '#facc15');
      // Gold card slot bezel & green-white-green striped bank card
      rect(ctx, 17, 17, 5, 2, '#facc15');
      rect(ctx, 18, 18, 3, 3, '#16a34a');
      rect(ctx, 19, 18, 1, 3, '#ffffff');
      // Lower cash dispenser slot (y = 22..26) with emerging green bill
      bevel30(ctx, 8, 22, 14, 4, '#141824', '#94a3b8', '#475569', out);
      rect(ctx, 11, 24, 8, 2, '#22c55e');
      rect(ctx, 12, 24, 6, 1, '#4ade80');
      rect(ctx, 14, 24, 2, 1, '#dcfce7');
      // Twin golden bottom stabilizer feet (y = 27..28)
      bevel30(ctx, 5, 27, 5, 3, '#eab308', '#fde047', '#a16207', out);
      bevel30(ctx, 20, 27, 5, 3, '#eab308', '#fde047', '#a16207', out);
      return true;
    }

    case 557: {
      // Vaultbox — Titanium-and-gold bank safe with 4-spoke combination wheel
      bevel30(ctx, 1, 1, 28, 28, '#334155', '#94a3b8', '#0f172a', out);
      bevel30(ctx, 4, 4, 22, 22, '#475569', '#cbd5e1', '#1e293b', out);
      // Heavy hinges on right
      rect(ctx, 25, 6, 3, 5, '#eab308');
      rect(ctx, 25, 19, 3, 5, '#eab308');
      // Golden combination wheel in center
      drawDisc30(ctx, 14, 15, 6.5, '#eab308', '#fef08a', '#a16207', out);
      drawDisc30(ctx, 14, 15, 2.5, '#f8fafc', '#ffffff', '#64748b', out);
      return true;
    }

    case 558: {
      // Plowed Dirt Soil — Deeply furrowed agricultural topsoil ridges
      drawStoneMatrix30(ctx, '#5c3a21', '#3b2313', '#8b5a2b', 558, 'granular');
      // Furrowed top ridges
      for (let x = 1; x < 29; x += 6) {
        bevel30(ctx, x, 1, 5, 6, '#8b5a2b', '#c68b59', '#3b2313', out);
      }
      for (const ry of [10, 16, 22]) {
        rect(ctx, 2, ry, 26, 2, '#3b2313');
        rect(ctx, 2, ry + 2, 26, 1, '#8b5a2b');
      }
      return true;
    }

    case 560: {
      // Scenic Modulator — 2.5D Astral-Titanium Reality Projector with Levitating Prism Sphere
      // Weighted tiered pedestal with hue-shifted selective outlines & bevels
      bevel30(ctx, 3, 22, 24, 7, '#1e293b', '#64748b', '#090d16', out);
      bevel30(ctx, 6, 17, 18, 6, '#334155', '#94a3b8', '#0f172a', out);
      // Recessed glowing astral telemetry console strip
      rect(ctx, 8, 24, 14, 3, '#0b1324');
      rect(ctx, 9, 25, 12, 1, '#38bdf8');
      rect(ctx, 11, 25, 4, 1, '#e0f2fe');
      px(ctx, 18, 25, '#c084fc');
      px(ctx, 20, 25, '#34d399');
      // Sculpted brass-rimmed containment collar & twin focusing emitter arms
      bevel30(ctx, 3, 8, 4, 11, '#334155', '#94a3b8', '#0f172a', out);
      bevel30(ctx, 23, 8, 4, 11, '#334155', '#94a3b8', '#0f172a', out);
      rect(ctx, 4, 7, 2, 1, '#f59e0b');
      rect(ctx, 24, 7, 2, 1, '#d97706');
      // Emitter energy arcs converging on the floating prism orb
      rect(ctx, 7, 10, 2, 2, '#38bdf8');
      px(ctx, 8, 10, '#e0f2fe');
      rect(ctx, 21, 10, 2, 2, '#c084fc');
      px(ctx, 21, 10, '#f5d0fe');
      // Levitating multi-tone Scenic Prism Core Orb with glass glare
      const orbOutLit = selectOutlineColor('#4f46e5', true, out);
      const orbOutDark = selectOutlineColor('#1e1b4b', false, out);
      drawDisc30(ctx, 15, 10, 5.8, '#3730a3', '#67e8f9', '#1e1b4b', orbOutDark);
      for (let ox = 11; ox <= 19; ox++) {
        for (let oy = 4; oy <= 16; oy++) {
          const d = Math.hypot(ox - 15, oy - 10);
          if (d > 5.4 && d <= 6.5 && ox + oy < 25) {
            px(ctx, ox, oy, orbOutLit);
          }
        }
      }
      drawDisc30(ctx, 15, 10, 3.1, '#a855f7', '#f5d0fe', '#581c87', '#312e81');
      // Curved top-left specular crescent & floating apex spark
      px(ctx, 12, 7, '#ffffff');
      px(ctx, 13, 6, '#e0f2fe');
      px(ctx, 11, 8, '#bae6fd');
      rect(ctx, 14, 1, 2, 2, '#fde047');
      px(ctx, 14, 1, '#ffffff');
      return true;
    }

    case 561:
    case 562:
    case 563:
    case 564:
    case 568:
    case 569:
    case 570:
    case 572:
    case 573:
    case 574:
    case 575:
    case 576:
    case 577:
    case 578:
    case 579:
    case 580: {
      // 2.5D Sculpted Crystalline Background Shifter Orbs (All 16 Scenery Themes)
      // Unified silhouette: hue-shifted selective contour, themed metallic cradle pedestal + crown finial,
      // circularly clipped miniature world diorama, and curved glass specular glare + caustic rim.
      const id = itemId;
      const cx = 15;
      const cy = 13.5;
      const rIn = 8.45;
      const rRim = 9.55;
      const rOut = 10.45;

      const inAperture = (x: number, y: number) => Math.hypot(x - cx, y - cy) <= rIn;
      const orbPx = (c: CanvasRenderingContext2D, x: number, y: number, color: string) => {
        const ix = Math.round(x);
        const iy = Math.round(y);
        if (inAperture(ix, iy)) px(c, ix, iy, color);
      };
      const orbRect = (
        c: CanvasRenderingContext2D,
        x: number,
        y: number,
        w: number,
        h: number,
        color: string
      ) => {
        const x0 = Math.round(x);
        const y0 = Math.round(y);
        const x1 = Math.round(x + w);
        const y1 = Math.round(y + h);
        for (let py = y0; py < y1; py++) {
          for (let px0 = x0; px0 < x1; px0++) {
            if (inAperture(px0, py)) px(c, px0, py, color);
          }
        }
      };
      const orbLine = (
        c: CanvasRenderingContext2D,
        x0: number,
        y0: number,
        x1: number,
        y1: number,
        color: string,
        thickness = 1
      ) => {
        const steps = Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0), 1);
        const rad = Math.floor(thickness / 2);
        for (let i = 0; i <= steps; i++) {
          const frac = i / steps;
          const lx = Math.round(x0 + (x1 - x0) * frac);
          const ly = Math.round(y0 + (y1 - y0) * frac);
          orbRect(c, lx - rad, ly - rad, thickness, thickness, color);
        }
      };
      const orbDisc = (
        c: CanvasRenderingContext2D,
        dcx: number,
        dcy: number,
        dr: number,
        baseCol: string,
        hiCol?: string,
        shCol?: string
      ) => {
        for (let y = Math.floor(dcy - dr - 1); y <= Math.ceil(dcy + dr + 1); y++) {
          for (let x = Math.floor(dcx - dr - 1); x <= Math.ceil(dcx + dr + 1); x++) {
            const dx = x - dcx;
            const dy = y - dcy;
            const d = Math.hypot(dx, dy);
            if (d <= dr && inAperture(x, y)) {
              if (hiCol && dx + dy < -dr * 0.35) px(c, x, y, hiCol);
              else if (shCol && dx + dy > dr * 0.4) px(c, x, y, shCol);
              else px(c, x, y, baseCol);
            }
          }
        }
      };

      interface OrbShellSpec {
        metalBase: string;
        metalHi: string;
        metalSh: string;
        gemCore: string;
        gemHi: string;
        rimLit: string;
        rimDark: string;
        caustic: string;
        skyTop: string;
        skyMid: string;
        skyLow: string;
      }

      const ORB_SPECS: Record<number, OrbShellSpec> = {
        // 561: Baseline — sunlit sky & emerald ridge in brushed astral gold
        561: {
          metalBase: '#d97706', metalHi: '#fde047', metalSh: '#78350f',
          gemCore: '#38bdf8', gemHi: '#e0f2fe',
          rimLit: '#bae6fd', rimDark: '#0c4a6e', caustic: '#7dd3fc',
          skyTop: '#0369a1', skyMid: '#0ea5e9', skyLow: '#bae6fd',
        },
        // 562: Deep Space Station — brushed orbital titanium & cyan telemetry
        562: {
          metalBase: '#475569', metalHi: '#cbd5e1', metalSh: '#1e293b',
          gemCore: '#22d3ee', gemHi: '#ecfeff',
          rimLit: '#67e8f9', rimDark: '#0f172a', caustic: '#818cf8',
          skyTop: '#06071a', skyMid: '#111538', skyLow: '#1e1b4b',
        },
        // 563: Apocalyptic Asteroid Rain — scorched ember-bronze housing
        563: {
          metalBase: '#7c2d12', metalHi: '#fb923c', metalSh: '#290d07',
          gemCore: '#f97316', gemHi: '#fef08a',
          rimLit: '#fdba74', rimDark: '#450a0a', caustic: '#f97316',
          skyTop: '#1c0408', skyMid: '#6b1212', skyLow: '#c2410c',
        },
        // 564: Event Horizon — obsidian-gold relativistic stabilizer ring
        564: {
          metalBase: '#3b2654', metalHi: '#e9d5ff', metalSh: '#12081f',
          gemCore: '#f59e0b', gemHi: '#fef9c3',
          rimLit: '#f59e0b', rimDark: '#140521', caustic: '#c084fc',
          skyTop: '#05010a', skyMid: '#170626', skyLow: '#2e1065',
        },
        // 568: Crystal Geode Cavern — faceted amethyst-silver housing
        568: {
          metalBase: '#6b21a8', metalHi: '#e9d5ff', metalSh: '#2e1065',
          gemCore: '#e879f9', gemHi: '#ffffff',
          rimLit: '#f0abfc', rimDark: '#1c0638', caustic: '#22d3ee',
          skyTop: '#0d0420', skyMid: '#1f0b42', skyLow: '#3b0764',
        },
        // 569: Crimson Blood-Moon Eclipse — gothic obsidian-blood-iron housing
        569: {
          metalBase: '#3f1520', metalHi: '#fb7185', metalSh: '#140408',
          gemCore: '#e11d48', gemHi: '#ffe4e6',
          rimLit: '#fda4af', rimDark: '#1f0309', caustic: '#e11d48',
          skyTop: '#090104', skyMid: '#2a050f', skyLow: '#6b0f26',
        },
        // 570: Spirit Blossom Twilight Valley — lacquered rose-gold & indigo
        570: {
          metalBase: '#9d174d', metalHi: '#fbcfe8', metalSh: '#3b0724',
          gemCore: '#fbbf24', gemHi: '#fffbeb',
          rimLit: '#fbcfe8', rimDark: '#171338', caustic: '#f472b6',
          skyTop: '#0e0c29', skyMid: '#3d2870', skyLow: '#ad5191',
        },
        // 572: Aurora Horizon — frosted cryo-silver arctic frame
        572: {
          metalBase: '#334155', metalHi: '#a7f3d0', metalSh: '#0f172a',
          gemCore: '#10b981', gemHi: '#d1fae5',
          rimLit: '#6ee7b7', rimDark: '#06132b', caustic: '#34d399',
          skyTop: '#040b1c', skyMid: '#091c3a', skyLow: '#0f2d4a',
        },
        // 573: Solar Flare — incandescent solar-gold bronze housing
        573: {
          metalBase: '#b45309', metalHi: '#fef08a', metalSh: '#451a03',
          gemCore: '#fde047', gemHi: '#ffffff',
          rimLit: '#fde047', rimDark: '#431407', caustic: '#fb923c',
          skyTop: '#2b0904', skyMid: '#6b1d0b', skyLow: '#b45309',
        },
        // 574: Nebula Drift — astral cosmic violet-silver frame
        574: {
          metalBase: '#4c1d95', metalHi: '#c4b5fd', metalSh: '#1e1b4b',
          gemCore: '#d946ef', gemHi: '#fae8ff',
          rimLit: '#e879f9', rimDark: '#0a0721', caustic: '#38bdf8',
          skyTop: '#060414', skyMid: '#150c33', skyLow: '#1e1042',
        },
        // 575: Frozen Expanse — polished glacial steel & frost rim
        575: {
          metalBase: '#0369a1', metalHi: '#e0f2fe', metalSh: '#082f49',
          gemCore: '#7dd3fc', gemHi: '#ffffff',
          rimLit: '#e0f2fe', rimDark: '#0c2340', caustic: '#38bdf8',
          skyTop: '#0c4a6e', skyMid: '#38bdf8', skyLow: '#bae6fd',
        },
        // 576: Autumn Valley — burnished warm copper-bronze housing
        576: {
          metalBase: '#9a3412', metalHi: '#fdba74', metalSh: '#431407',
          gemCore: '#f59e0b', gemHi: '#fef3c7',
          rimLit: '#fde68a', rimDark: '#3b1206', caustic: '#fb923c',
          skyTop: '#7c2d12', skyMid: '#d97706', skyLow: '#fcd34d',
        },
        // 577: Cherry Blossom — delicate rose-gold filigree cradle
        577: {
          metalBase: '#be185d', metalHi: '#fce7f3', metalSh: '#4c0519',
          gemCore: '#f472b6', gemHi: '#ffffff',
          rimLit: '#fbcfe8', rimDark: '#260a24', caustic: '#f9a8d4',
          skyTop: '#220d26', skyMid: '#4a1d46', skyLow: '#83326b',
        },
        // 578: Industrial Skyline — riveted gunmetal-iron housing
        578: {
          metalBase: '#475569', metalHi: '#94a3b8', metalSh: '#0f172a',
          gemCore: '#f59e0b', gemHi: '#fef08a',
          rimLit: '#cbd5e1', rimDark: '#0f172a', caustic: '#f59e0b',
          skyTop: '#1e293b', skyMid: '#334155', skyLow: '#64748b',
        },
        // 579: Radiation Zone — weathered hazard-steel containment ring
        579: {
          metalBase: '#3f4f28', metalHi: '#bef264', metalSh: '#141c09',
          gemCore: '#a3e635', gemHi: '#ecfccb',
          rimLit: '#bef264', rimDark: '#0d1a04', caustic: '#84cc16',
          skyTop: '#0c1704', skyMid: '#1f3609', skyLow: '#3f6212',
        },
        // 580: Red Giant Dyson Sphere — dark Dyson-alloy megastructure cradle
        580: {
          metalBase: '#334155', metalHi: '#fca5a5', metalSh: '#0f172a',
          gemCore: '#ef4444', gemHi: '#fef08a',
          rimLit: '#fca5a5', rimDark: '#240505', caustic: '#f97316',
          skyTop: '#1f0404', skyMid: '#5c0c0c', skyLow: '#991b1b',
        },
      };

      const spec = ORB_SPECS[id] ?? ORB_SPECS[561];
      const shellOutLit = selectOutlineColor(spec.metalBase, true, out);
      const shellOutDark = selectOutlineColor(spec.metalSh, false, out);

      // 1. Sculpted 2.5D Metallic Pedestal Cradle & Crown Clasp (drawn behind & framing the sphere)
      // Bottom tiered pedestal base (y = 22..28)
      rect(ctx, 8, 26, 14, 3, shellOutDark);
      rect(ctx, 9, 25, 12, 1, shellOutLit);
      rect(ctx, 9, 26, 12, 2, spec.metalBase);
      rect(ctx, 9, 26, 11, 1, spec.metalHi);
      rect(ctx, 10, 27, 11, 1, spec.metalSh);
      // Tapered upper neck cradle hugging orb underside (y = 22..25)
      rect(ctx, 10, 22, 10, 4, shellOutDark);
      rect(ctx, 11, 23, 8, 2, spec.metalBase);
      rect(ctx, 11, 23, 7, 1, spec.metalHi);
      rect(ctx, 12, 24, 7, 1, spec.metalSh);
      // Glowing keystone gem embedded in pedestal center
      rect(ctx, 14, 24, 2, 3, spec.gemCore);
      px(ctx, 14, 24, spec.gemHi);

      // Side equatorial stabilizer prongs hugging the glass sphere
      rect(ctx, 3, 12, 3, 4, shellOutDark);
      px(ctx, 3, 12, shellOutLit);
      rect(ctx, 4, 13, 2, 2, spec.metalBase);
      px(ctx, 4, 13, spec.metalHi);
      rect(ctx, 24, 12, 3, 4, shellOutDark);
      rect(ctx, 24, 13, 2, 2, spec.metalSh);
      px(ctx, 24, 13, spec.metalBase);

      // Top astral finial crown clasp (y = 1..4)
      rect(ctx, 12, 2, 6, 3, shellOutDark);
      rect(ctx, 12, 2, 5, 1, shellOutLit);
      rect(ctx, 13, 3, 4, 1, spec.metalHi);
      rect(ctx, 14, 1, 2, 2, spec.gemCore);
      px(ctx, 14, 1, spec.gemHi);

      // 2. Spherical Glass Containment Ring & Dithered 3-Band Interior Sky Canvas
      const rimMid = mixHex(spec.rimLit, spec.rimDark, 0.45);
      for (let y = Math.floor(cy - rOut - 1); y <= Math.ceil(cy + rOut + 1); y++) {
        for (let x = Math.floor(cx - rOut - 1); x <= Math.ceil(cx + rOut + 1); x++) {
          const dx = x - cx;
          const dy = y - cy;
          const d = Math.hypot(dx, dy);
          if (d <= rOut && d > rRim) {
            // Hue-shifted selective outer contour (warmer lit top-left, cool deep bottom-right)
            px(ctx, x, y, dx + dy < -1.5 ? shellOutLit : shellOutDark);
          } else if (d <= rRim && d > rIn) {
            // 2.5D curved crystal-glass thickness rim
            if (dx + dy < -3.5) px(ctx, x, y, spec.rimLit);
            else if (dx + dy > 4.2) px(ctx, x, y, spec.rimDark);
            else px(ctx, x, y, rimMid);
          } else if (d <= rIn) {
            // Smooth 3-band dithered interior sky backdrop
            const normY = (y - (cy - rIn)) / (rIn * 2);
            const bayer = ((x & 1) * 2 + (y & 1)) / 4;
            let skyCol = spec.skyMid;
            if (normY < 0.32) skyCol = spec.skyTop;
            else if (normY < 0.44) skyCol = bayer < (normY - 0.32) / 0.12 ? spec.skyMid : spec.skyTop;
            else if (normY < 0.64) skyCol = spec.skyMid;
            else if (normY < 0.78) skyCol = bayer < (normY - 0.64) / 0.14 ? spec.skyLow : spec.skyMid;
            else skyCol = spec.skyLow;
            px(ctx, x, y, skyCol);
          }
        }
      }

      // 3. Bespoke Circularly-Clipped Miniature World Diorama per Shifter Orb
      if (id === 561) {
        // Baseline: Radiant sun, fluffy cloud, layered azure mountain peak & lush sunlit meadow
        orbDisc(ctx, 19, 9, 2.2, '#fde047', '#ffffff', '#f59e0b');
        orbRect(ctx, 9, 9, 5, 2, '#f8fafc');
        orbRect(ctx, 10, 8, 3, 1, '#ffffff');
        // Distant sunlit blue mountain ridge
        for (let row = 0; row < 6; row++) {
          orbRect(ctx, 12 - row, 12 + row, 1 + row * 2, 1, row < 2 ? '#e0f2fe' : '#3b82f6');
          orbRect(ctx, 13, 12 + row, Math.max(1, row), 1, '#1d4ed8');
        }
        // Lush emerald terraced rolling hills
        orbRect(ctx, 6, 16, 18, 3, '#22c55e');
        orbRect(ctx, 8, 15, 9, 2, '#4ade80');
        orbRect(ctx, 15, 16, 8, 2, '#16a34a');
        orbRect(ctx, 6, 19, 18, 4, '#15803d');
        orbPx(ctx, 10, 16, '#86efac');
        orbPx(ctx, 17, 17, '#4ade80');
      } else if (id === 562) {
        // Deep Space Station: Banded cyan ringed gas giant, golden nebula spiral, stars & dome rib
        orbLine(ctx, 7, 17, 16, 9, '#4f46e5', 3);
        orbLine(ctx, 9, 15, 15, 10, '#c084fc', 2);
        orbPx(ctx, 11, 13, '#fef08a');
        // Banded ringed cyan planet on upper right
        orbLine(ctx, 13, 15, 23, 11, '#38bdf8', 1);
        orbDisc(ctx, 18, 13, 3.2, '#2563eb', '#7dd3fc', '#1e3a8a');
        orbRect(ctx, 16, 12, 4, 1, '#bae6fd');
        orbLine(ctx, 13, 15, 23, 11, '#e0f2fe', 1);
        // Subtle station bridge deck sill & dome arch
        orbRect(ctx, 7, 19, 16, 3, '#0f172a');
        orbRect(ctx, 8, 19, 14, 1, '#38bdf8');
        orbPx(ctx, 12, 20, '#22d3ee');
        orbPx(ctx, 17, 20, '#a855f7');
        orbPx(ctx, 9, 8, '#ffffff');
        orbPx(ctx, 14, 7, '#fef08a');
        orbPx(ctx, 21, 17, '#67e8f9');
      } else if (id === 563) {
        // Apocalyptic Asteroid Rain: Blazing magma crags & 3 incandescent diagonal flaming meteors
        // Jagged dark volcanic horizon with glowing lava fissures
        orbRect(ctx, 6, 18, 18, 5, '#450a0a');
        orbRect(ctx, 8, 17, 14, 2, '#ea580c');
        orbRect(ctx, 10, 18, 10, 2, '#facc15');
        orbRect(ctx, 7, 16, 4, 5, '#1c0408');
        orbRect(ctx, 19, 15, 4, 6, '#1c0408');
        // Blazing diagonal meteors with orange tails & white-hot leading heads
        orbLine(ctx, 8, 7, 14, 13, '#f97316', 2);
        orbLine(ctx, 10, 9, 14, 13, '#fde047', 1);
        orbRect(ctx, 13, 12, 2, 2, '#ffffff');
        orbLine(ctx, 14, 6, 20, 12, '#ea580c', 2);
        orbRect(ctx, 19, 11, 2, 2, '#fef08a');
        orbPx(ctx, 20, 12, '#ffffff');
        orbLine(ctx, 8, 12, 12, 16, '#fb923c', 1);
        orbPx(ctx, 12, 16, '#fef08a');
      } else if (id === 564) {
        // Event Horizon: Relativistic Supermassive Black Hole with Einstein lensing halo & accretion disk
        // Outer violet-amber relativistic distortion ring
        orbDisc(ctx, 15, 13.5, 6.2, '#581c87', '#f59e0b', '#3b0764');
        orbDisc(ctx, 15, 13.5, 5.1, '#f97316', '#fde047', '#b45309');
        // Tilted blazing outer accretion disk wings
        orbLine(ctx, 7, 16, 23, 11, '#c084fc', 3);
        orbLine(ctx, 7, 15, 23, 12, '#fb923c', 2);
        // Pitch-black singularity event horizon core
        orbDisc(ctx, 15, 13.5, 3.6, '#000000', '#020105', '#000000');
        // Razor-sharp white-gold photon ring & front accretion belt crossing over core
        orbLine(ctx, 8, 15, 22, 12, '#fef08a', 1);
        orbPx(ctx, 14, 14, '#ffffff');
        orbPx(ctx, 16, 13, '#ffffff');
        orbPx(ctx, 15, 9, '#fef08a');
        orbPx(ctx, 15, 18, '#fb923c');
      } else if (id === 568) {
        // Crystal Geode Cavern: Faceted Amethyst, Rose-Quartz & Cyan-Beryl spires + mirror lake
        // Hanging ceiling stalactite tips
        orbRect(ctx, 11, 5, 2, 3, '#c026d3');
        orbRect(ctx, 18, 6, 2, 2, '#22d3ee');
        // Mirror lake base with colorful shimmering reflections
        orbRect(ctx, 6, 18, 18, 4, '#140529');
        orbRect(ctx, 9, 19, 4, 1, '#d946ef');
        orbRect(ctx, 15, 19, 5, 1, '#22d3ee');
        orbRect(ctx, 11, 21, 7, 1, '#fb7185');
        // Colossal central Amethyst spire (faceted dark/mid/rim)
        orbRect(ctx, 13, 9, 4, 9, '#9333ea');
        orbRect(ctx, 14, 7, 2, 11, '#d946ef');
        orbRect(ctx, 14, 8, 1, 9, '#fae8ff');
        // Left Rose-Quartz crystal spire
        orbRect(ctx, 9, 12, 3, 6, '#be123c');
        orbRect(ctx, 10, 11, 1, 7, '#fda4af');
        // Right Cyan-Beryl crystal spire
        orbRect(ctx, 18, 11, 3, 7, '#0891b2');
        orbRect(ctx, 19, 10, 1, 8, '#a5f3fc');
        // Floating crystal firefly wisps
        orbPx(ctx, 10, 9, '#ffffff');
        orbPx(ctx, 20, 8, '#67e8f9');
        orbPx(ctx, 17, 13, '#f0abfc');
      } else if (id === 569) {
        // Crimson Blood-Moon Eclipse: Total crimson eclipse corona, diamond-ring flare & obsidian obelisks
        // Blazing crimson eclipse corona & occluded obsidian lunar disc
        orbDisc(ctx, 15, 11.5, 4.9, '#be123c', '#fda4af', '#881337');
        orbDisc(ctx, 15.5, 11, 3.6, '#090104', '#1a0308', '#000000');
        // Diamond-ring solar prominence flare at lower-left moon limb
        orbRect(ctx, 11, 13, 2, 2, '#fff1f2');
        orbPx(ctx, 11, 13, '#ffffff');
        orbPx(ctx, 10, 14, '#fda4af');
        // Shattered gothic obsidian spires & floating runic obelisks
        orbRect(ctx, 7, 17, 16, 5, '#0c0205');
        orbRect(ctx, 9, 14, 2, 6, '#18181b');
        orbPx(ctx, 9, 15, '#f43f5e');
        orbPx(ctx, 9, 17, '#fb7185');
        orbRect(ctx, 19, 13, 2, 7, '#18181b');
        orbPx(ctx, 19, 14, '#f43f5e');
        orbPx(ctx, 19, 16, '#fb7185');
        orbRect(ctx, 14, 16, 2, 5, '#18181b');
        orbPx(ctx, 14, 17, '#fda4af');
        // Rising scarlet mist & ember sparks
        orbPx(ctx, 13, 18, '#fb7185');
        orbPx(ctx, 17, 17, '#ffe4e6');
      } else if (id === 570) {
        // Spirit Blossom Twilight Valley: Crescent moon, glowing Sakura Spirit tree, pagoda & sky-lantern
        // Pearl crescent moon upper-right
        orbDisc(ctx, 19, 8.5, 2.0, '#fef9c3', '#ffffff', '#fde68a');
        orbPx(ctx, 18, 8, '#3d2870');
        // Dark mountain plateau base
        orbRect(ctx, 6, 18, 18, 4, '#181136');
        // Giant glowing Sakura Spirit tree on left
        orbRect(ctx, 10, 14, 2, 5, '#2e1018');
        orbDisc(ctx, 11, 11.5, 3.4, '#ec4899', '#fce7f3', '#be185d');
        orbRect(ctx, 9, 10, 3, 2, '#fbcfe8');
        // Silhouette tiered twilight pagoda on right
        orbRect(ctx, 16, 16, 5, 3, '#0f172a');
        orbRect(ctx, 15, 15, 7, 1, '#f472b6');
        orbRect(ctx, 17, 13, 3, 2, '#0f172a');
        orbRect(ctx, 16, 12, 5, 1, '#f472b6');
        orbPx(ctx, 18, 17, '#fbbf24');
        orbPx(ctx, 18, 14, '#fef08a');
        // Ascending glowing paper sky-lantern & fluttering sakura petals
        orbRect(ctx, 15, 8, 2, 2, '#fb923c');
        orbPx(ctx, 15, 8, '#fef08a');
        orbPx(ctx, 14, 14, '#fbcfe8');
        orbPx(ctx, 21, 11, '#f9a8d4');
      } else if (id === 572) {
        // Aurora Horizon: Sweeping multi-ribbon emerald/teal/violet aurora curtains & snow peaks
        orbLine(ctx, 7, 13, 13, 8, '#10b981', 3);
        orbLine(ctx, 13, 8, 22, 11, '#34d399', 3);
        orbLine(ctx, 8, 10, 15, 7, '#a855f7', 2);
        orbLine(ctx, 15, 7, 21, 9, '#6ee7b7', 2);
        // Vertical glowing aurora ray pillars
        orbRect(ctx, 11, 6, 1, 6, '#a7f3d0');
        orbRect(ctx, 15, 6, 1, 5, '#e9d5ff');
        orbRect(ctx, 18, 7, 1, 5, '#6ee7b7');
        // Arctic snow-capped mountain ridgeline & midnight fjord
        orbRect(ctx, 6, 18, 18, 4, '#0f2947');
        for (let r = 0; r < 5; r++) {
          orbRect(ctx, 11 - r, 14 + r, 1 + r * 2, 1, r < 2 ? '#e0f2fe' : '#1e3a5f');
          orbRect(ctx, 18 - r, 13 + r, 1 + r * 2, 1, r < 2 ? '#ffffff' : '#1e40af');
        }
        orbPx(ctx, 8, 19, '#34d399');
        orbPx(ctx, 16, 20, '#38bdf8');
      } else if (id === 573) {
        // Solar Flare: Blazing granular photosphere & arching magnetic plasma prominence
        orbDisc(ctx, 13, 16, 5.8, '#f97316', '#fef08a', '#c2410c');
        // Convection granulation cells & blinding solar hotspot
        orbRect(ctx, 10, 14, 3, 2, '#fde047');
        orbRect(ctx, 11, 12, 3, 2, '#fffbeb');
        orbRect(ctx, 14, 16, 2, 2, '#ea580c');
        // Curling magnetic plasma prominence loop erupting upper-right
        orbLine(ctx, 16, 11, 20, 7, '#fb923c', 2);
        orbLine(ctx, 20, 7, 22, 11, '#fde047', 2);
        orbLine(ctx, 22, 11, 19, 14, '#f97316', 1);
        orbPx(ctx, 19, 7, '#ffffff');
        orbPx(ctx, 22, 9, '#fef08a');
        orbPx(ctx, 15, 7, '#fb923c');
      } else if (id === 574) {
        // Nebula Drift: Swirling violet, magenta & cyan cosmic gas clouds + newborn star core
        orbDisc(ctx, 12, 13, 4.8, '#7e22ce', '#d8b4fe', '#3b0764');
        orbDisc(ctx, 18, 15, 4.4, '#0e7490', '#67e8f9', '#164e63');
        orbLine(ctx, 8, 17, 21, 10, '#e879f9', 2);
        orbLine(ctx, 10, 16, 19, 11, '#f0abfc', 1);
        // Incandescent ionized nebula pocket
        orbRect(ctx, 13, 12, 4, 3, '#f5d0fe');
        orbRect(ctx, 14, 13, 2, 1, '#ffffff');
        // Deep-field stars in dark cosmic dust lanes
        orbPx(ctx, 9, 8, '#ffffff');
        orbPx(ctx, 20, 8, '#67e8f9');
        orbPx(ctx, 10, 19, '#f0abfc');
        orbPx(ctx, 21, 18, '#fef08a');
      } else if (id === 575) {
        // Frozen Expanse: Towering faceted glacier cliff, deep cobalt fracture & drifting snow
        // Left sunlit glacier wall
        orbRect(ctx, 7, 10, 7, 9, '#e0f2fe');
        orbRect(ctx, 8, 9, 4, 9, '#ffffff');
        // Right shaded ice face & deep calving fracture fissure
        orbRect(ctx, 14, 12, 7, 7, '#7dd3fc');
        orbRect(ctx, 17, 13, 5, 6, '#38bdf8');
        orbLine(ctx, 13, 10, 14, 18, '#0369a1', 1);
        orbLine(ctx, 14, 13, 16, 17, '#0284c7', 1);
        // Frozen snowfield shelf
        orbRect(ctx, 6, 18, 18, 4, '#f8fafc');
        orbRect(ctx, 7, 20, 16, 2, '#bae6fd');
        // Crisp falling arctic snow flecks
        orbPx(ctx, 17, 8, '#ffffff');
        orbPx(ctx, 20, 10, '#e0f2fe');
        orbPx(ctx, 15, 7, '#ffffff');
      } else if (id === 576) {
        // Autumn Valley: Warm golden harvest hills, russet/crimson maple trees & swirling leaf gust
        orbRect(ctx, 6, 16, 18, 6, '#7c2d12');
        orbRect(ctx, 7, 15, 16, 2, '#b45309');
        // Dark tree trunks
        orbRect(ctx, 10, 15, 2, 5, '#451a03');
        orbRect(ctx, 18, 16, 2, 4, '#451a03');
        // Multi-shade autumn maple crowns
        orbDisc(ctx, 11, 12.5, 3.4, '#ea580c', '#fde047', '#9a3412');
        orbDisc(ctx, 19, 13.5, 3.1, '#dc2626', '#fb923c', '#7f1d1d');
        // Diagonal golden wind-swept autumn leaf wave
        orbPx(ctx, 14, 9, '#fef08a');
        orbPx(ctx, 16, 8, '#fb923c');
        orbPx(ctx, 18, 9, '#ef4444');
        orbPx(ctx, 15, 12, '#fde047');
        orbPx(ctx, 21, 10, '#fbbf24');
      } else if (id === 577) {
        // Cherry Blossom: Gnarled dark sakura bough, lush pink blossom canopy & spiraling petals
        orbRect(ctx, 6, 18, 18, 4, '#270c24');
        // Layered 4-shade flowering Sakura crown
        orbDisc(ctx, 12.5, 11.5, 4.4, '#ec4899', '#fce7f3', '#be185d');
        orbDisc(ctx, 17, 10.5, 3.2, '#f472b6', '#ffffff', '#db2777');
        // Gnarled dark cherry trunk & spreading branch fork
        orbRect(ctx, 11, 14, 2, 7, '#27120b');
        orbLine(ctx, 12, 14, 17, 11, '#27120b', 1);
        orbLine(ctx, 12, 15, 8, 12, '#27120b', 1);
        // Delicate fluttering twilight petals
        orbPx(ctx, 19, 14, '#fce7f3');
        orbPx(ctx, 21, 16, '#fbcfe8');
        orbPx(ctx, 16, 17, '#f472b6');
        orbPx(ctx, 8, 16, '#fbcfe8');
      } else if (id === 578) {
        // Industrial Skyline: Moody smoggy sunset, factory silhouettes, smokestacks, plumes & beacons
        orbRect(ctx, 6, 15, 18, 7, '#0f172a');
        // Twin industrial smokestacks & factory roofline
        orbRect(ctx, 9, 9, 2, 7, '#1e293b');
        orbRect(ctx, 15, 8, 2, 8, '#1e293b');
        orbRect(ctx, 19, 12, 4, 8, '#1e293b');
        // Bending billowing steam/smoke plumes
        orbLine(ctx, 10, 8, 13, 6, '#94a3b8', 2);
        orbLine(ctx, 16, 7, 20, 5, '#cbd5e1', 2);
        // Aviation red/amber warning beacons & warm lit factory windows
        orbPx(ctx, 10, 9, '#ef4444');
        orbPx(ctx, 16, 8, '#f59e0b');
        orbRect(ctx, 11, 16, 2, 2, '#fbbf24');
        orbRect(ctx, 14, 17, 2, 1, '#fde047');
        orbRect(ctx, 20, 15, 2, 2, '#f59e0b');
      } else if (id === 579) {
        // Radiation Zone: Toxic chartreuse wasteland, creeping ground vapor, plume & hazard pylon
        orbRect(ctx, 6, 17, 18, 5, '#111c06');
        // Low creeping toxic lime ground vapor & glowing vent plume
        orbRect(ctx, 7, 15, 16, 3, '#65a30d');
        orbRect(ctx, 9, 16, 12, 2, '#a3e635');
        orbDisc(ctx, 16, 12.5, 3.0, '#84cc16', '#ecfccb', '#4d7c0f');
        // Striped yellow-black hazard barrier pylon on left
        orbRect(ctx, 9, 12, 2, 6, '#facc15');
        orbPx(ctx, 9, 13, '#090d16');
        orbPx(ctx, 10, 15, '#090d16');
        orbPx(ctx, 9, 17, '#090d16');
        // Glowing Geiger bio-motes rising
        orbPx(ctx, 19, 9, '#bef264');
        orbPx(ctx, 13, 8, '#ecfccb');
        orbPx(ctx, 20, 14, '#a3e635');
      } else if (id === 580) {
        // Red Giant — Dyson Sphere: Overwhelming crimson star encased in Dyson collector rings
        orbDisc(ctx, 15, 13.5, 6.8, '#dc2626', '#fb923c', '#991b1b');
        orbDisc(ctx, 14.5, 13, 3.4, '#f97316', '#fef08a', '#ea580c');
        orbRect(ctx, 13, 12, 3, 2, '#fffbeb');
        // Artificial dark metallic Dyson Sphere equatorial & meridian megastructure bands
        orbLine(ctx, 6, 14, 24, 13, '#0f172a', 3);
        orbLine(ctx, 15, 5, 15, 22, '#1e293b', 2);
        orbLine(ctx, 8, 8, 22, 19, '#334155', 1);
        // Glowing plasma energy collector conduits along the Dyson bands
        orbRect(ctx, 14, 13, 2, 2, '#fef08a');
        orbPx(ctx, 9, 14, '#fb923c');
        orbPx(ctx, 21, 13, '#fb923c');
        orbPx(ctx, 15, 8, '#f97316');
        orbPx(ctx, 15, 19, '#f97316');
      }

      // 4. Curved 2.5D Crystal Glass Specular Glare & Caustic Rim Bounce (layered OVER diorama)
      // Subtle lower-right caustic bounce crescent inside glass rim
      orbPx(ctx, 19, 19, spec.caustic);
      orbPx(ctx, 20, 18, spec.caustic);
      orbPx(ctx, 21, 16, spec.caustic);
      // Crisp curved top-left specular reflection arc (unmistakable 2.5D glass dome feel)
      orbPx(ctx, 11, 7, '#ffffff');
      orbPx(ctx, 12, 7, '#ffffff');
      orbPx(ctx, 10, 8, '#ffffff');
      orbPx(ctx, 9, 9, spec.rimLit);
      orbPx(ctx, 9, 10, spec.rimLit);
      orbPx(ctx, 13, 6, spec.rimLit);
      // Secondary pinpoint glint
      orbPx(ctx, 10, 12, '#ffffff');
      return true;
    }

    // =========================================================================
    // 8. BUILDERS MIX PLATFORMS (600..609) & BIOME BLOCKS (700..748)
    // =========================================================================
    case 600:
    case 601:
    case 602:
    case 603:
    case 604:
    case 605:
    case 606:
    case 607:
    case 608:
    case 609: {
      bevel30(ctx, 0, 0, 30, 9, p, a, s, out);
      drawLine30(ctx, 3, 9, 9, 17, s, 3);
      drawLine30(ctx, 26, 9, 20, 17, s, 3);
      return true;
    }

    default:
      return false;
  }
}
