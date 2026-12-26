import { shadeHex } from '@data/visuals/artTheme.ts';
import {
  getCropSpec,
  isCropBlock,
  isCropItem,
  isCropSeed,
  type CropSpec,
} from '@data/items/index.ts';
import {
  INK,
  bevel,
  capsule30,
  diamond,
  disc,
  getLeafPalette,
  getRarityTrim,
  line30,
  oval,
  px,
  rect,
} from '@client/assets/crops/primitives.ts';

/**
 * Draws an upgraded crisp 2.5D 30x30 botanical produce illustration for all 20 crop species.
 */
export function drawCropProduceCore30(
  ctx: CanvasRenderingContext2D,
  spec: CropSpec,
  cx: number,
  cy: number,
  scale = 1,
  out: string = INK
): void {
  const p = spec.colorPrimary;
  const s = spec.colorSecondary;
  const a = spec.colorAccent;
  const sh = shadeHex(s, -0.2);
  const leaves = getLeafPalette(spec);

  switch (spec.keyBase) {
    case 'turnip': {
      // Feathered 3-leaf crown + glossy violet-shouldered ivory bulb + crisp taproot
      disc(ctx, cx - 2.6 * scale, cy - 8.2 * scale, 2.5 * scale, leaves.mid, leaves.bright, leaves.dark, out, false);
      disc(ctx, cx + 2.6 * scale, cy - 8.2 * scale, 2.5 * scale, leaves.mid, leaves.bright, leaves.dark, out, false);
      disc(ctx, cx, cy - 10.0 * scale, 2.4 * scale, leaves.bright, leaves.tip, leaves.mid, out, false);
      line30(ctx, cx, cy - 5 * scale, cx, cy - 9.5 * scale, leaves.dark, 1);
      // Lower cream bulb
      oval(ctx, cx, cy + 1.4 * scale, 6.6 * scale, 5.5 * scale, '#f1f5f9', '#ffffff', '#cbd5e1', out, false);
      // Deep purple upper shoulder cap wrapping smoothly over bulb
      oval(ctx, cx, cy - 2.2 * scale, 6.2 * scale, 3.3 * scale, p, a, s, out, true);
      // Delicate root tip + whisker
      diamond(ctx, cx, cy + 7.5 * scale, 2.1 * scale, 3.4 * scale, '#f8fafc', '#ffffff', '#94a3b8', out);
      px(ctx, cx - 2.2 * scale, cy + 3.2 * scale, '#e2e8f0');
      px(ctx, cx + 2.6 * scale, cy + 1.8 * scale, '#cbd5e1');
      break;
    }
    case 'chive': {
      // Crisp fanned bundle of hollow chive tubes bound with golden twine + lilac pom-poms
      for (const [ox, tilt, col] of [
        [-3.6, -1.2, leaves.bright],
        [-1.2, -0.3, leaves.mid],
        [1.2, 0.3, leaves.mid],
        [3.6, 1.2, leaves.dark],
      ] as const) {
        line30(
          ctx,
          cx + ox * 0.72 * scale,
          cy + 8.5 * scale,
          cx + (ox + tilt) * scale,
          cy - 6.5 * scale,
          out,
          Math.max(2, Math.round(3.1 * scale))
        );
        line30(
          ctx,
          cx + ox * 0.72 * scale,
          cy + 8 * scale,
          cx + (ox + tilt) * scale,
          cy - 6 * scale,
          col,
          Math.max(1, Math.round(1.6 * scale))
        );
      }
      // Twine wrap with highlight knot
      rect(ctx, cx - 4.6 * scale, cy + 2.4 * scale, 9.2 * scale, Math.max(2, Math.round(2.4 * scale)), out);
      rect(ctx, cx - 4 * scale, cy + 2.8 * scale, 8 * scale, Math.max(1, Math.round(1.5 * scale)), '#f59e0b');
      px(ctx, cx - 2 * scale, cy + 2.8 * scale, '#fef08a');
      // Fluffy spherical violet-pink chive blossoms
      disc(ctx, cx - 3.6 * scale, cy - 7.8 * scale, 2.7 * scale, a, '#fdf4ff', '#a855f7', out, false);
      disc(ctx, cx + 3.2 * scale, cy - 6.8 * scale, 2.4 * scale, a, '#fdf4ff', '#9333ea', out, false);
      px(ctx, cx - 4.2 * scale, cy - 8.6 * scale, '#ffffff');
      px(ctx, cx + 2.8 * scale, cy - 7.6 * scale, '#ffffff');
      break;
    }
    case 'pea_pod': {
      // Bold two-pass curved split pea pod cradling 4 plump glossy lime peas
      const steps = 16;
      const pts: { x: number; y: number; r: number }[] = [];
      for (let i = 0; i <= steps; i++) {
        const t = i / steps;
        pts.push({
          x: cx - 7.0 * scale + t * 14.0 * scale,
          y: cy + 3.2 * scale - Math.sin(t * Math.PI) * 4.8 * scale,
          r: Math.max(1.0, (1.5 + Math.sin(t * Math.PI) * 2.1) * scale),
        });
      }
      // Pass 1: crisp rounded ink silhouette
      for (const pt of pts) {
        const ro = pt.r + 0.8;
        for (let dy = -Math.ceil(ro); dy <= Math.ceil(ro); dy++) {
          for (let dx = -Math.ceil(ro); dx <= Math.ceil(ro); dx++) {
            if (Math.hypot(dx, dy) <= ro) px(ctx, pt.x + dx, pt.y + dy, out);
          }
        }
      }
      // Pass 2: rich emerald outer hull
      for (const pt of pts) {
        for (let dy = -Math.ceil(pt.r); dy <= Math.ceil(pt.r); dy++) {
          for (let dx = -Math.ceil(pt.r); dx <= Math.ceil(pt.r); dx++) {
            if (Math.hypot(dx, dy) <= pt.r) {
              px(ctx, pt.x + dx, pt.y + dy, dy < 0 ? p : s);
            }
          }
        }
      }
      // Glossy inner peas lining the open ridge
      for (const [ox, oy] of [
        [-4.0, 0.8],
        [-1.3, -1.1],
        [1.5, -1.1],
        [4.1, 0.7],
      ]) {
        disc(ctx, cx + ox * scale, cy + oy * scale, Math.max(1.1, 2.0 * scale), '#a3e635', a, '#3f6212', out, scale >= 0.7);
      }
      if (scale >= 0.7) {
        px(ctx, cx + 6.8 * scale, cy - 2.6 * scale, leaves.bright);
        px(ctx, cx + 7.6 * scale, cy - 4.0 * scale, a);
        px(ctx, cx + 6.6 * scale, cy - 4.8 * scale, leaves.bright);
      }
      break;
    }
    case 'beet': {
      // Deep ruby-crimson globe beet with unmistakable magenta-veined paddle leaves
      line30(ctx, cx, cy - 4.5 * scale, cx - 3.8 * scale, cy - 11.2 * scale, '#e11d48', Math.max(1, Math.round(1.5 * scale)));
      line30(ctx, cx, cy - 4.5 * scale, cx + 3.8 * scale, cy - 11.2 * scale, '#be123c', Math.max(1, Math.round(1.5 * scale)));
      disc(ctx, cx - 3.4 * scale, cy - 9.2 * scale, 2.9 * scale, leaves.mid, leaves.bright, leaves.dark, out, false);
      disc(ctx, cx + 3.4 * scale, cy - 9.2 * scale, 2.9 * scale, leaves.mid, leaves.bright, leaves.dark, out, false);
      px(ctx, cx - 3.4 * scale, cy - 9.2 * scale, '#fb7185');
      px(ctx, cx + 3.4 * scale, cy - 9.2 * scale, '#fb7185');
      oval(ctx, cx, cy + 0.8 * scale, 6.6 * scale, 5.9 * scale, p, '#fb7185', '#4c0519', out, true);
      // Concentric corky skin ridge highlight
      px(ctx, cx - 3.2 * scale, cy + 2.2 * scale, '#f43f5e');
      px(ctx, cx + 2.8 * scale, cy + 2.0 * scale, '#881337');
      diamond(ctx, cx, cy + 7.5 * scale, 2.1 * scale, 3.6 * scale, p, '#fda4af', '#4c0519', out);
      break;
    }
    case 'spinach': {
      // Sculpted layered heart-shaped dark emerald leaves bound at crisp pale base
      oval(ctx, cx - 4.2 * scale, cy - 1.2 * scale, 4.3 * scale, 6.2 * scale, leaves.dark, leaves.mid, '#022c22', out, false);
      oval(ctx, cx + 4.2 * scale, cy - 1.2 * scale, 4.3 * scale, 6.2 * scale, leaves.dark, leaves.mid, '#022c22', out, false);
      oval(ctx, cx, cy - 2.4 * scale, 5.4 * scale, 6.9 * scale, p, leaves.bright, s, out, true);
      // Crisp central rib + diagonal secondary veins
      line30(ctx, cx, cy + 4.8 * scale, cx, cy - 7.4 * scale, a, 1);
      line30(ctx, cx, cy + 1 * scale, cx - 3.2 * scale, cy - 2.4 * scale, '#86efac', 1);
      line30(ctx, cx, cy + 1 * scale, cx + 3.2 * scale, cy - 2.4 * scale, '#86efac', 1);
      line30(ctx, cx, cy - 3 * scale, cx - 2.4 * scale, cy - 5.5 * scale, '#bbf7d0', 1);
      line30(ctx, cx, cy - 3 * scale, cx + 2.4 * scale, cy - 5.5 * scale, '#bbf7d0', 1);
      rect(ctx, cx - 2.2 * scale, cy + 5 * scale, 4.4 * scale, 4.2 * scale, out);
      rect(ctx, cx - 1.4 * scale, cy + 5 * scale, 2.8 * scale, 3.4 * scale, leaves.bright);
      break;
    }
    case 'shallot': {
      // Trio of papery rose-copper teardrop shallots with crisp dry skins & teal shoots
      oval(ctx, cx - 3.6 * scale, cy + 2.2 * scale, 4.0 * scale, 5.6 * scale, '#c084fc', '#fed7aa', '#581c87', out, true);
      oval(ctx, cx + 3.4 * scale, cy + 1.8 * scale, 3.8 * scale, 5.4 * scale, '#a855f7', '#fbcfe8', '#4c1d95', out, true);
      oval(ctx, cx - 0.1 * scale, cy + 3.0 * scale, 3.2 * scale, 4.4 * scale, '#d946ef', '#fde68a', '#6b21a8', out, true);
      // Vertical papery striations
      line30(ctx, cx - 3.6 * scale, cy - 1 * scale, cx - 3.6 * scale, cy + 6 * scale, '#7e22ce', 1);
      line30(ctx, cx + 3.4 * scale, cy - 1 * scale, cx + 3.4 * scale, cy + 6 * scale, '#6b21a8', 1);
      diamond(ctx, cx - 3.4 * scale, cy - 4.2 * scale, 1.7 * scale, 3.2 * scale, a, '#fffbeb', p, out);
      diamond(ctx, cx + 3.2 * scale, cy - 4.4 * scale, 1.7 * scale, 3.2 * scale, a, '#fffbeb', p, out);
      line30(ctx, cx - 3.4 * scale, cy - 7 * scale, cx - 4.8 * scale, cy - 11.2 * scale, leaves.bright, 1);
      line30(ctx, cx + 3.2 * scale, cy - 7 * scale, cx + 4.4 * scale, cy - 11.0 * scale, leaves.mid, 1);
      break;
    }
    case 'green_bean': {
      // Three bold slender curved snap green beans staying bright even at seed/bed scale
      const podW = Math.max(0.9, 1.45 * scale);
      capsule30(ctx, cx - 4.6 * scale, cy - 6.4 * scale, cx - 2.6 * scale, cy + 7.2 * scale, podW, '#16a34a', '#86efac', '#14532d', out);
      capsule30(ctx, cx + 0.0 * scale, cy - 7.2 * scale, cx + 0.8 * scale, cy + 8.0 * scale, podW * 1.08, p, a, s, out);
      capsule30(ctx, cx + 4.4 * scale, cy - 6.2 * scale, cx + 3.0 * scale, cy + 6.8 * scale, podW, '#4ade80', a, '#15803d', out);
      if (scale >= 0.7) {
        px(ctx, cx - 0.1 * scale, cy - 2 * scale, '#fef9c3');
        px(ctx, cx + 0.3 * scale, cy + 2 * scale, '#d9f99d');
        px(ctx, cx + 3.8 * scale, cy - 1 * scale, '#ecfccb');
      }
      // Crisp twine tie header
      bevel(ctx, cx - 5.2 * scale, cy - 9 * scale, 10.4 * scale, Math.max(2, 3.0 * scale), '#d97706', '#fde68a', '#78350f', out);
      break;
    }
    case 'okra': {
      // Iconic ridged pentagonal emerald okra pod with cream fuzzy calyx collar
      for (let i = 0; i < 15; i++) {
        const t = i / 14;
        const halfW = Math.max(1, Math.round(4.6 * (1 - t * 0.72) * scale));
        const ry = Math.round(cy - 5.4 * scale + i * 0.96 * scale);
        rect(ctx, cx - halfW - 1, ry, halfW * 2 + 2, 1, out);
        rect(ctx, cx - halfW, ry, halfW * 2, 1, s);
        if (halfW > 1) {
          rect(ctx, cx - halfW + 1, ry, Math.max(1, halfW * 2 - 2), 1, p);
          px(ctx, cx - Math.round(halfW * 0.45), ry, '#6ee7b7');
          px(ctx, cx, ry, a);
        }
      }
      bevel(ctx, cx - 4.4 * scale, cy - 8.2 * scale, 8.8 * scale, 3.2 * scale, '#bef264', '#fef9c3', '#4d7c0f', out);
      rect(ctx, cx - 1.2 * scale, cy - 11.4 * scale, 2.4 * scale, 3.6 * scale, s);
      px(ctx, cx - 0.8 * scale, cy - 11.0 * scale, '#4ade80');
      break;
    }
    case 'cayenne': {
      // Dramatic two-pass curved glossy scarlet cayenne chili pepper (vivid at every icon scale!)
      const steps = 18;
      const pts: { x: number; y: number; r: number; t: number }[] = [];
      for (let i = 0; i <= steps; i++) {
        const t = i / steps;
        pts.push({
          x: cx - 3.0 * scale + Math.sin(t * 2.1) * 1.4 * scale + Math.pow(t, 1.55) * 7.2 * scale,
          y: cy - 6.2 * scale + t * 14.2 * scale,
          r: Math.max(0.85, (3.6 - t * 2.4) * scale),
          t,
        });
      }
      // Pass 1: crisp rounded ink silhouette
      for (const pt of pts) {
        const ro = pt.r + 0.8;
        for (let dy = -Math.ceil(ro); dy <= Math.ceil(ro); dy++) {
          for (let dx = -Math.ceil(ro); dx <= Math.ceil(ro); dx++) {
            if (Math.hypot(dx, dy) <= ro) px(ctx, pt.x + dx, pt.y + dy, out);
          }
        }
      }
      // Pass 2: rich scarlet/orange interior + core shadow + sunlit rim
      for (const pt of pts) {
        for (let dy = -Math.ceil(pt.r); dy <= Math.ceil(pt.r); dy++) {
          for (let dx = -Math.ceil(pt.r); dx <= Math.ceil(pt.r); dx++) {
            if (Math.hypot(dx, dy) <= pt.r) {
              const col =
                pt.t > 0.78
                  ? dx + dy < 0
                    ? '#fde047'
                    : '#f97316'
                  : dx + dy < -pt.r * 0.25
                    ? a
                    : dx + dy > pt.r * 0.45
                      ? sh
                      : p;
              px(ctx, pt.x + dx, pt.y + dy, col);
            }
          }
        }
      }
      if (scale >= 0.7) {
        px(ctx, cx - 3.2 * scale, cy - 3.2 * scale, '#ffffff');
        px(ctx, cx - 2.6 * scale, cy - 1.6 * scale, '#fecaca');
        px(ctx, cx - 1.8 * scale, cy + 0.2 * scale, '#fdba74');
      }
      // Calyx crown & curved green pedicel stem
      bevel(ctx, cx - 5.2 * scale, cy - 9.0 * scale, 5.4 * scale, Math.max(2, 2.8 * scale), '#22c55e', '#86efac', '#14532d', out);
      line30(ctx, cx - 2.4 * scale, cy - 9 * scale, cx - 4.8 * scale, cy - 12.2 * scale, leaves.bright, Math.max(1, Math.round(1.6 * scale)));
      break;
    }
    case 'gold_spud': {
      // Chunky dimpled Yukon-gold potato cluster with russet eyes & tiny pale lime sprout
      oval(ctx, cx - 1.8 * scale, cy + 1.4 * scale, 6.8 * scale, 5.4 * scale, p, a, s, out, true);
      oval(ctx, cx + 3.2 * scale, cy - 0.6 * scale, 4.8 * scale, 4.4 * scale, '#ca8a04', '#fef08a', '#713f12', out, true);
      // Realistic recessed russet eyes
      for (const [ex, ey] of [
        [-3.4, 2.4],
        [0.4, 3.8],
        [2.6, -1.2],
        [4.6, 1.8],
      ]) {
        px(ctx, cx + ex * scale, cy + ey * scale, '#713f12');
        px(ctx, cx + (ex - 0.6) * scale, cy + (ey - 0.7) * scale, '#fef9c3');
      }
      // Crisp fresh green sprout bud
      px(ctx, cx - 0.6 * scale, cy - 5.2 * scale, '#65a30d');
      px(ctx, cx - 1.4 * scale, cy - 6.4 * scale, '#bef264');
      px(ctx, cx + 0.5 * scale, cy - 6.0 * scale, '#84cc16');
      break;
    }
    case 'bok_choy': {
      // Sculptural glossy ivory petiole base cupping emerald spoon leaves
      oval(ctx, cx - 4.8 * scale, cy - 4.4 * scale, 3.9 * scale, 5.5 * scale, p, '#6ee7b7', s, out, false);
      oval(ctx, cx + 4.8 * scale, cy - 4.4 * scale, 3.9 * scale, 5.5 * scale, p, '#6ee7b7', s, out, false);
      oval(ctx, cx, cy - 5.4 * scale, 4.4 * scale, 5.8 * scale, '#10b981', '#a7f3d0', s, out, true);
      // Porcelain-white curved celery-like base
      oval(ctx, cx, cy + 3.6 * scale, 5.8 * scale, 5.3 * scale, a, '#ffffff', '#94a3b8', out, true);
      line30(ctx, cx - 2.2 * scale, cy - 0.5 * scale, cx - 1.8 * scale, cy + 7.2 * scale, '#cbd5e1', 1);
      line30(ctx, cx + 2.2 * scale, cy - 0.5 * scale, cx + 1.8 * scale, cy + 7.2 * scale, '#94a3b8', 1);
      // Inner white midrib reaching into emerald leaf
      line30(ctx, cx, cy + 1 * scale, cx, cy - 7 * scale, '#ecfdf5', 1);
      break;
    }
    case 'broccoli': {
      // Thick celadon stalk topped with dense bumpy multi-tone emerald floret dome
      rect(ctx, cx - 3.2 * scale, cy + 0.8 * scale, 6.4 * scale, 8.6 * scale, out);
      rect(ctx, cx - 2.2 * scale, cy + 1.0 * scale, 4.4 * scale, 7.6 * scale, '#86efac');
      rect(ctx, cx - 2.2 * scale, cy + 1.0 * scale, 1.8 * scale, 7.6 * scale, '#dcfce7');
      rect(ctx, cx + 1.2 * scale, cy + 1.0 * scale, 1.0 * scale, 7.6 * scale, '#4ade80');
      // Layered broccoli floret clusters
      disc(ctx, cx - 5.0 * scale, cy - 0.8 * scale, 3.8 * scale, s, p, '#022c22', out, false);
      disc(ctx, cx + 5.0 * scale, cy - 0.8 * scale, 3.8 * scale, s, p, '#022c22', out, false);
      disc(ctx, cx - 2.6 * scale, cy - 4.6 * scale, 4.2 * scale, p, a, s, out, false);
      disc(ctx, cx + 2.6 * scale, cy - 4.6 * scale, 4.2 * scale, p, a, s, out, false);
      disc(ctx, cx, cy - 5.8 * scale, 4.4 * scale, p, a, s, out, true);
      // Fine stippled bud texture across dome
      for (const [bx, by] of [
        [-4.2, -2.5],
        [-1.8, -6.2],
        [1.8, -5.8],
        [4.5, -2.0],
        [0, -3.5],
      ]) {
        px(ctx, cx + bx * scale, cy + by * scale, '#bef264');
      }
      break;
    }
    case 'cantaloupe': {
      // Plump golden-amber melon sphere textured with raised cream netting lattice
      oval(ctx, cx, cy + 0.6 * scale, 7.8 * scale, 7.4 * scale, '#d97706', '#fbbf24', '#78350f', out, true);
      // Diagonal & meridian netting mesh
      line30(ctx, cx - 5.4 * scale, cy - 3.6 * scale, cx + 4.4 * scale, cy + 5.4 * scale, a, 1);
      line30(ctx, cx - 4.4 * scale, cy + 4.6 * scale, cx + 5.4 * scale, cy - 3.6 * scale, a, 1);
      line30(ctx, cx - 2.2 * scale, cy - 5.8 * scale, cx - 1.6 * scale, cy + 6.4 * scale, '#fef3c7', 1);
      line30(ctx, cx + 2.2 * scale, cy - 5.6 * scale, cx + 2.6 * scale, cy + 6.2 * scale, '#fde68a', 1);
      line30(ctx, cx - 6.6 * scale, cy + 0.6 * scale, cx + 6.6 * scale, cy + 0.8 * scale, '#fde68a', 1);
      // Woody curved melon stem cap
      rect(ctx, cx - 1.6 * scale, cy - 9.4 * scale, 3.2 * scale, 3.2 * scale, out);
      rect(ctx, cx - 0.8 * scale, cy - 8.6 * scale, 1.6 * scale, 2.2 * scale, '#84cc16');
      break;
    }
    case 'leek': {
      // Tall pearl-white cylindrical leek shaft transitioning smoothly into fanned blue-green leaves
      oval(ctx, cx - 3.2 * scale, cy - 6.2 * scale, 2.9 * scale, 6.4 * scale, leaves.mid, leaves.bright, leaves.dark, out, false);
      oval(ctx, cx + 3.2 * scale, cy - 6.2 * scale, 2.9 * scale, 6.4 * scale, leaves.mid, leaves.bright, leaves.dark, out, false);
      oval(ctx, cx, cy - 7.4 * scale, 2.9 * scale, 6.6 * scale, leaves.bright, '#a7f3d0', leaves.mid, out, false);
      // Layered white-to-sea-green shaft
      rect(ctx, cx - 3.4 * scale, cy - 2.2 * scale, 6.8 * scale, 10.6 * scale, out);
      rect(ctx, cx - 2.4 * scale, cy - 1.4 * scale, 4.8 * scale, 9.0 * scale, a);
      rect(ctx, cx - 2.4 * scale, cy - 1.4 * scale, 1.8 * scale, 9.0 * scale, '#ffffff');
      rect(ctx, cx - 2.4 * scale, cy - 1.4 * scale, 4.8 * scale, 2.6 * scale, '#86efac');
      rect(ctx, cx + 1.0 * scale, cy + 1.2 * scale, 1.4 * scale, 6.4 * scale, '#cbd5e1');
      // Crisp white root whiskers at bottom bulb
      px(ctx, cx - 2.0 * scale, cy + 9.2 * scale, '#e2e8f0');
      px(ctx, cx, cy + 9.6 * scale, '#ffffff');
      px(ctx, cx + 2.0 * scale, cy + 9.2 * scale, '#cbd5e1');
      break;
    }
    case 'ginger': {
      // Sculpted multi-fingered golden-amber ginger rhizome with cream bud tips & growth rings
      oval(ctx, cx - 2.2 * scale, cy + 2.2 * scale, 5.6 * scale, 4.2 * scale, p, a, s, out, false);
      disc(ctx, cx + 4.4 * scale, cy + 0.6 * scale, 3.3 * scale, p, a, s, out, false);
      disc(ctx, cx - 4.8 * scale, cy - 2.2 * scale, 2.9 * scale, p, '#fef3c7', s, out, false);
      disc(ctx, cx + 0.8 * scale, cy - 4.0 * scale, 3.1 * scale, p, '#fef9c3', s, out, true);
      // Horizontal papery rhizome growth rings
      line30(ctx, cx - 5.2 * scale, cy + 1.8 * scale, cx - 0.5 * scale, cy + 1.8 * scale, s, 1);
      line30(ctx, cx + 2.4 * scale, cy + 0.4 * scale, cx + 6.0 * scale, cy + 0.4 * scale, s, 1);
      // Crisp chartreuse bud tip
      px(ctx, cx + 0.9 * scale, cy - 5.6 * scale, '#a3e635');
      px(ctx, cx - 4.8 * scale, cy - 3.6 * scale, '#fef08a');
      break;
    }
    case 'butternut': {
      // Iconic smooth bell-necked golden-butter squash with soft curved specular sheen
      oval(ctx, cx, cy + 3.4 * scale, 6.4 * scale, 5.1 * scale, p, '#fbbf24', s, out, true);
      oval(ctx, cx, cy - 2.6 * scale, 4.0 * scale, 4.8 * scale, p, '#fbbf24', s, out, false);
      // Soft blended neck sheen
      rect(ctx, cx - 1.9 * scale, cy - 4.0 * scale, 1.4 * scale, 6.4 * scale, '#fde68a');
      px(ctx, cx - 2.8 * scale, cy + 2.2 * scale, '#ffffff');
      px(ctx, cx - 2.0 * scale, cy + 1.0 * scale, '#fef3c7');
      px(ctx, cx, cy + 7.4 * scale, '#78350f');
      bevel(ctx, cx - 1.8 * scale, cy - 9.8 * scale, 3.6 * scale, 3.8 * scale, '#78350f', '#b45309', '#451a03', out);
      break;
    }
    case 'vanilla': {
      // Crossed glossy mahogany cured vanilla pods crowned by luminous cream orchid (vivid at every scale)
      const podR = Math.max(0.9, 1.55 * scale);
      capsule30(ctx, cx - 4.4 * scale, cy - 4.2 * scale, cx + 5.2 * scale, cy + 8.0 * scale, podR, '#92400e', '#f59e0b', '#451a03', out);
      capsule30(ctx, cx + 4.4 * scale, cy - 4.2 * scale, cx - 4.6 * scale, cy + 8.0 * scale, podR, '#b45309', '#fde68a', '#451a03', out);
      if (scale >= 0.7) {
        px(ctx, cx - 1.2 * scale, cy + 1.0 * scale, '#fef08a');
        px(ctx, cx + 1.4 * scale, cy + 2.4 * scale, '#fef08a');
      }
      disc(ctx, cx - 3.8 * scale, cy - 4.6 * scale, Math.max(1.2, 2.6 * scale), a, '#ffffff', '#fde68a', out, false);
      disc(ctx, cx + 3.8 * scale, cy - 4.6 * scale, Math.max(1.2, 2.6 * scale), a, '#ffffff', '#fde68a', out, false);
      disc(ctx, cx, cy - 7.2 * scale, Math.max(1.3, 2.8 * scale), '#ffffff', '#ffffff', '#fef08a', out, false);
      disc(ctx, cx, cy - 4.2 * scale, Math.max(1.0, 1.8 * scale), '#fbbf24', '#fef9c3', '#b45309', out, false);
      break;
    }
    case 'persimmon': {
      // Glossy honey-tangerine persimmon globe with crisp 4-lobed olive calyx star
      oval(ctx, cx, cy + 1.6 * scale, 7.4 * scale, 6.2 * scale, p, '#fb923c', s, out, true);
      // Soft vertical lobe creases
      line30(ctx, cx, cy - 2.6 * scale, cx, cy + 7.2 * scale, '#c2410c', 1);
      px(ctx, cx - 3.2 * scale, cy - 1.2 * scale, '#ffffff');
      px(ctx, cx - 2.0 * scale, cy - 2.4 * scale, '#fde047');
      // Iconic 4-pointed bronze-olive calyx leaf crown
      diamond(ctx, cx - 3.8 * scale, cy - 5.2 * scale, 3.2 * scale, 1.9 * scale, '#4d7c0f', '#a3e635', '#1a2e05', out);
      diamond(ctx, cx + 3.8 * scale, cy - 5.2 * scale, 3.2 * scale, 1.9 * scale, '#4d7c0f', '#a3e635', '#1a2e05', out);
      bevel(ctx, cx - 1.6 * scale, cy - 8.6 * scale, 3.2 * scale, 3.4 * scale, '#78350f', '#b45309', '#451a03', out);
      break;
    }
    case 'morel': {
      // Iconic wild honeycombed amber-umber conical morel cap on crisp cream stem
      rect(ctx, cx - 2.9 * scale, cy + 2.0 * scale, 5.8 * scale, 6.8 * scale, out);
      rect(ctx, cx - 2.0 * scale, cy + 2.2 * scale, 4.0 * scale, 5.8 * scale, a);
      rect(ctx, cx - 2.0 * scale, cy + 2.2 * scale, 1.5 * scale, 5.8 * scale, '#ffffff');
      oval(ctx, cx, cy - 2.4 * scale, 5.8 * scale, 7.0 * scale, p, '#d97706', s, out, false);
      // Distinct dark honeycomb pits ringed by raised amber ridges
      for (const [hx, hy] of [
        [-2.8, -4.4],
        [1.4, -5.4],
        [0, -2.0],
        [-2.4, 0.6],
        [2.4, -0.8],
        [0.4, 2.0],
      ]) {
        rect(ctx, cx + (hx - 0.6) * scale, cy + (hy - 0.6) * scale, Math.max(2, Math.round(1.9 * scale)), Math.max(2, Math.round(1.9 * scale)), '#271204');
        px(ctx, cx + (hx + 0.9) * scale, cy + (hy - 0.8) * scale, '#fde68a');
      }
      break;
    }
    case 'saffron':
    default: {
      // Royal violet crocus cup with deep plum shading and 3 vivid crimson-gold saffron stigmas
      diamond(ctx, cx - 4.8 * scale, cy + 0.4 * scale, 3.9 * scale, 6.2 * scale, s, p, '#2e1065', out);
      diamond(ctx, cx + 4.8 * scale, cy + 0.4 * scale, 3.9 * scale, 6.2 * scale, s, p, '#2e1065', out);
      diamond(ctx, cx, cy + 1.4 * scale, 4.4 * scale, 6.6 * scale, p, '#e9d5ff', s, out);
      // Delicate petal veining
      line30(ctx, cx, cy + 5.8 * scale, cx, cy - 3.6 * scale, '#581c87', 1);
      // Three iconic fiery crimson-orange saffron threads fanning above petals
      line30(ctx, cx, cy + 1.2 * scale, cx - 3.6 * scale, cy - 8.2 * scale, '#dc2626', Math.max(1, Math.round(1.4 * scale)));
      line30(ctx, cx, cy + 1.2 * scale, cx, cy - 9.6 * scale, '#f97316', Math.max(1, Math.round(1.4 * scale)));
      line30(ctx, cx, cy + 1.2 * scale, cx + 3.6 * scale, cy - 8.2 * scale, '#dc2626', Math.max(1, Math.round(1.4 * scale)));
      // Golden trumpet tips on each stigma
      disc(ctx, cx - 3.6 * scale, cy - 8.4 * scale, 1.15 * scale, '#fde047', '#ffffff', '#ea580c', out, false);
      disc(ctx, cx, cy - 9.8 * scale, 1.15 * scale, '#fde047', '#ffffff', '#ea580c', out, false);
      disc(ctx, cx + 3.6 * scale, cy - 8.4 * scale, 1.15 * scale, '#fde047', '#ffffff', '#ea580c', out, false);
      break;
    }
  }
}

/**
 * Draws a species-specific 30x30 mature crop bed block sprite matching its in-world 2.5D design.
 */
function drawCropBlockBed30(
  ctx: CanvasRenderingContext2D,
  spec: CropSpec,
  out: string
): void {
  const leaves = getLeafPalette(spec);
  const k = spec.keyBase;

  // Bed surface tailored to crop habitat
  const bedBase = k === 'morel' ? '#2d1c0f' : k === 'saffron' ? '#7c4d25' : k === 'ginger' ? '#4a2511' : '#4f2e17';
  const bedHi = k === 'morel' ? '#65a30d' : k === 'saffron' ? '#c2925d' : k === 'ginger' ? '#9a582e' : '#80502a';
  const bedSh = k === 'morel' ? '#170d07' : k === 'saffron' ? '#3f2612' : '#2d180b';

  // Sculpted 2.5D soil bed base (y=21..29)
  bevel(ctx, 1, 21, 28, 8, bedBase, bedHi, bedSh, out);
  rect(ctx, 2, 25, 26, 2, bedSh);
  rect(ctx, 6, 23, 2, 1, bedSh);
  rect(ctx, 18, 26, 3, 1, bedSh);
  px(ctx, 11, 24, bedHi);
  px(ctx, 23, 24, '#8d5932');

  if (k === 'turnip' || k === 'beet' || k === 'shallot' || k === 'gold_spud' || k === 'ginger') {
    // Hilled ridge + distinct root/rhizome crowns peeking out beneath leafy fan
    rect(ctx, 4, 19, 22, 3, out);
    rect(ctx, 5, 20, 20, 2, bedBase);
    rect(ctx, 6, 20, 18, 1, bedHi);
    disc(ctx, 9, 12, 4.5, leaves.mid, leaves.bright, leaves.dark, out, false);
    disc(ctx, 21, 12, 4.5, leaves.mid, leaves.bright, leaves.dark, out, false);
    disc(ctx, 15, 8.5, 5.2, leaves.bright, leaves.tip, leaves.mid, out, false);
    drawCropProduceCore30(ctx, spec, 10, 18.5, 0.48, out);
    drawCropProduceCore30(ctx, spec, 20, 18.5, 0.48, out);
    return;
  }

  if (k === 'pea_pod' || k === 'green_bean' || k === 'vanilla') {
    // Twin angled 2.5D wooden stakes + cross rail + hanging pods
    rect(ctx, 9, 4, 2, 18, '#5c2d0e');
    rect(ctx, 19, 4, 2, 18, '#5c2d0e');
    rect(ctx, 7, 8, 16, 2, '#451a03');
    rect(ctx, 8, 8, 14, 1, '#a66538');
    disc(ctx, 10, 14, 4.6, leaves.dark, leaves.mid, '#052e16', out, false);
    disc(ctx, 20, 14, 4.6, leaves.dark, leaves.mid, '#052e16', out, false);
    disc(ctx, 15, 9, 5.2, leaves.mid, leaves.bright, leaves.dark, out, false);
    drawCropProduceCore30(ctx, spec, 10, 15, 0.42, out);
    drawCropProduceCore30(ctx, spec, 20, 15, 0.42, out);
    drawCropProduceCore30(ctx, spec, 15, 10, 0.42, out);
    return;
  }

  if (k === 'chive' || k === 'leek' || k === 'saffron') {
    // Tall upright tuft/fan matching exact stalk species
    line30(ctx, 9, 21, 7, 7, leaves.dark, 3);
    line30(ctx, 9, 21, 7, 7, leaves.bright, 1);
    line30(ctx, 21, 21, 23, 7, leaves.dark, 3);
    line30(ctx, 21, 21, 23, 7, leaves.mid, 1);
    drawCropProduceCore30(ctx, spec, 15, 13, 0.68, out);
    return;
  }

  if (k === 'morel') {
    // Mossy forest bed + trio of honeycombed wild morels
    drawCropProduceCore30(ctx, spec, 8, 17, 0.44, out);
    drawCropProduceCore30(ctx, spec, 22, 17, 0.42, out);
    drawCropProduceCore30(ctx, spec, 15, 14, 0.62, out);
    return;
  }

  if (k === 'cantaloupe' || k === 'butternut') {
    // Sprawling vine leaves + centerpiece plump melon/squash
    line30(ctx, 2, 21, 28, 21, leaves.dark, 2);
    disc(ctx, 6, 17.5, 4.0, leaves.mid, leaves.bright, leaves.dark, out, false);
    disc(ctx, 24, 17.5, 4.0, leaves.mid, leaves.bright, leaves.dark, out, false);
    drawCropProduceCore30(ctx, spec, 15, 15.5, 0.74, out);
    return;
  }

  if (k === 'spinach' || k === 'bok_choy' || k === 'broccoli') {
    // Sculpted rosette bed with outer wrap leaves
    disc(ctx, 7, 17, 4.8, leaves.dark, leaves.mid, '#052e16', out, false);
    disc(ctx, 23, 17, 4.8, leaves.dark, leaves.mid, '#052e16', out, false);
    drawCropProduceCore30(ctx, spec, 15, 15, 0.74, out);
    return;
  }

  // Shrub/bush fruiting crops: okra, cayenne, persimmon
  disc(ctx, 9, 13.5, 5.2, leaves.dark, leaves.mid, '#052e16', out, false);
  disc(ctx, 21, 13.5, 5.2, leaves.dark, leaves.mid, '#052e16', out, false);
  disc(ctx, 15, 9.5, 5.8, leaves.mid, leaves.bright, leaves.dark, out, false);
  drawCropProduceCore30(ctx, spec, 9.5, 16, 0.44, out);
  drawCropProduceCore30(ctx, spec, 20.5, 15, 0.44, out);
  drawCropProduceCore30(ctx, spec, 15, 10.5, 0.46, out);
}

/**
 * Draws the 30x30 Seed Packet, Harvested Ripe Crop Bed, or Final Crop Produce Drop
 * for all 20 crops cleanly. Returns true if handled.
 */
export function drawCrop30Sprite(
  ctx: CanvasRenderingContext2D,
  itemId: number,
  out: string = INK
): boolean {
  const spec = getCropSpec(itemId);
  if (!spec) return false;

  if (isCropSeed(itemId)) {
    const { trim, trimHi, trimSh } = getRarityTrim(spec.rarity);
    // Crimped top foil seal
    rect(ctx, 5, 2, 20, 4, out);
    for (let sx = 6; sx < 24; sx += 2) {
      rect(ctx, sx, 3, 1, 2, '#fff3cf');
      rect(ctx, sx + 1, 3, 1, 2, '#c8a165');
    }
    rect(ctx, 5, 5, 20, 1, '#a98249');
    // Stitched parchment seed pouch
    bevel(ctx, 4, 5, 22, 23, '#f7e6c4', '#fffbeb', '#c7a46c', out);
    rect(ctx, 5, 6, 2, 21, '#eed6a7');
    rect(ctx, 23, 6, 2, 21, '#dfc088');
    for (let y = 7; y <= 25; y += 3) {
      px(ctx, 5, y, '#9b7440');
      px(ctx, 24, y, '#9b7440');
    }
    // Glossy rarity banner
    bevel(ctx, 6, 7, 18, 4, trim, trimHi, trimSh, out);
    rect(ctx, 7, 7, 16, 1, '#ffffff');
    // Framed botanical portrait card
    rect(ctx, 6, 12, 18, 13, out);
    rect(ctx, 7, 13, 16, 11, '#1b3526');
    rect(ctx, 8, 14, 14, 9, '#0f2218');
    rect(ctx, 11, 21, 8, 2, '#07130d');
    drawCropProduceCore30(ctx, spec, 15, 18, 0.45, out);
    // Tiny twin-leaf stamp
    px(ctx, 21, 24, '#14532d');
    px(ctx, 21, 23, '#4ade80');
    px(ctx, 20, 22, '#86efac');
    px(ctx, 22, 22, '#22c55e');
    return true;
  }

  if (isCropBlock(itemId)) {
    drawCropBlockBed30(ctx, spec, out);
    return true;
  }

  if (isCropItem(itemId)) {
    // Crisp grounded shadow + full 30x30 2.5D produce + rarity sparkle accents
    oval(ctx, 15, 25, 7.8, 2.2, '#0c121e', '#1a2436', '#05080f', '#05080f', false);
    drawCropProduceCore30(ctx, spec, 15, 15, 1.0, out);
    if (spec.rarity === 'rare') {
      px(ctx, 5, 6, '#bae6fd');
      px(ctx, 24, 9, '#38bdf8');
    } else if (spec.rarity === 'epic') {
      px(ctx, 5, 6, '#e9d5ff');
      px(ctx, 5, 5, '#faf5ff');
      px(ctx, 24, 8, '#c084fc');
    } else if (spec.rarity === 'legendary') {
      px(ctx, 4, 5, '#fef08a');
      px(ctx, 4, 4, '#fef9c3');
      px(ctx, 4, 6, '#fef9c3');
      px(ctx, 3, 5, '#fef9c3');
      px(ctx, 5, 5, '#fef9c3');
      px(ctx, 25, 7, '#a7f3d0');
      px(ctx, 25, 6, '#ecfdf5');
      px(ctx, 25, 8, '#ecfdf5');
      px(ctx, 24, 7, '#ecfdf5');
      px(ctx, 26, 7, '#ecfdf5');
    }
    return true;
  }

  return false;
}
