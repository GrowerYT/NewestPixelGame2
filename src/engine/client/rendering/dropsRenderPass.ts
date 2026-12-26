import {
  getGemTierSpec,
  WORLD_DROP_FRAME_SIZE,
  WORLD_DROP_ICON_SIZE,
} from '@data/constants/gems.ts';
import { COSMIC_CANVAS_FONTS } from '@data/visuals/uiTheme.ts';
import { GEM_SPRITE_SPECS, GEM_TEXEL_SCALE, getGemSprite } from '@client/assets/items/gemArt.ts';
import { getTileSprite } from '@client/assets/pixelArt.ts';

export interface RenderableWorldDrop {
  x: number;
  y: number;
  itemId: number;
  qty: number;
  isGem?: boolean;
}

/**
 * Pass 5d-2 — Collectible Drops Render Pass
 * Renders frameless 2px-per-texel 5-tier pixel gems and universal 30x30 (1/4-tile)
 * Translucent Dark Glass floating item frames in front of terrain and machine sprites.
 */
export function renderWorldDropsPass(
  ctx: CanvasRenderingContext2D,
  drops: Iterable<RenderableWorldDrop>,
  cx: number,
  cy: number,
  nowMs: number
): void {
  const prevDropSmoothing = ctx.imageSmoothingEnabled;
  ctx.imageSmoothingEnabled = false;
  for (const drop of drops) {
    const bob = Math.sin(nowMs * 0.0052 + drop.x * 0.31 + drop.y * 0.19) * 2.4;
    if (drop.isGem) {
      // Frameless native 2px-per-texel pixel-art gemstone drop (single-value denomination, zero count badges)
      const qty = drop.qty || 1;
      const gemSpec = getGemTierSpec(qty);
      const spriteSpec = GEM_SPRITE_SPECS[gemSpec.tier];
      const sprite = getGemSprite(gemSpec.tier);
      const gw = spriteSpec.worldW;
      const gh = spriteSpec.worldH;
      const gx = Math.round(drop.x - cx - gw * 0.5);
      const gy = Math.round(drop.y - cy - gh * 0.5 + bob);

      // Soft pixel-stepped ground shadow (shrinks slightly as gem bobs higher)
      const shadowW = Math.max(8, gw - 4 - Math.round(Math.max(0, -bob) * 0.6));
      const shadowX = Math.round(drop.x - cx - shadowW * 0.5);
      const shadowY = Math.round(drop.y - cy + gh * 0.5 + 1);
      ctx.fillStyle = 'rgba(4, 8, 16, 0.32)';
      ctx.fillRect(shadowX, shadowY, shadowW, 3);
      ctx.fillStyle = 'rgba(4, 8, 16, 0.48)';
      ctx.fillRect(shadowX + 2, shadowY + 1, Math.max(4, shadowW - 4), 1);

      // Subtle tier-tinted crystal luster aura behind sprite
      const shimmerWave = Math.sin(nowMs * 0.0065 + drop.x * 0.9 + drop.y * 0.4);
      if (shimmerWave > 0.15) {
        ctx.fillStyle = spriteSpec.glowColor;
        ctx.fillRect(gx + 2, gy + 2, gw - 4, gh - 4);
      }

      // Crisp hand-crafted pixel-art gem sprite
      ctx.drawImage(sprite, gx, gy, gw, gh);

      // Animated pixel-locked specular glint (2px texel cross on peak flash)
      const glintWave = Math.sin(nowMs * 0.0085 + drop.x * 1.37 + drop.y * 0.71);
      if (glintWave > 0.35) {
        const glintX = gx + spriteSpec.glintTexelX * GEM_TEXEL_SCALE;
        const glintY = gy + spriteSpec.glintTexelY * GEM_TEXEL_SCALE;
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(glintX, glintY, GEM_TEXEL_SCALE, GEM_TEXEL_SCALE);
        if (glintWave > 0.78) {
          ctx.fillStyle = gemSpec.sparkColor;
          ctx.fillRect(glintX - GEM_TEXEL_SCALE, glintY, GEM_TEXEL_SCALE, GEM_TEXEL_SCALE);
          ctx.fillRect(glintX + GEM_TEXEL_SCALE, glintY, GEM_TEXEL_SCALE, GEM_TEXEL_SCALE);
          ctx.fillRect(glintX, glintY - GEM_TEXEL_SCALE, GEM_TEXEL_SCALE, GEM_TEXEL_SCALE);
          ctx.fillRect(glintX, glintY + GEM_TEXEL_SCALE, GEM_TEXEL_SCALE, GEM_TEXEL_SCALE);
        }
      }
    } else {
      // Universal 1/4-tile Translucent Dark Glass Display Frame (30x30 px = exact 2x2 quadrant of a 60x60 tile)
      const frameSize = WORLD_DROP_FRAME_SIZE; // 30
      const iconSize = WORLD_DROP_ICON_SIZE; // 24
      const iconOffset = Math.floor((frameSize - iconSize) * 0.5); // 3
      const dx = Math.round(drop.x - cx - frameSize * 0.5);
      const dy = Math.round(drop.y - cy - frameSize * 0.5 + bob);

      // Soft pixel-stepped ground shadow
      const shadowW = frameSize - 8;
      const shadowX = dx + 4;
      const shadowY = Math.round(drop.y - cy + frameSize * 0.5 + 2);
      ctx.fillStyle = 'rgba(4, 8, 16, 0.30)';
      ctx.fillRect(shadowX, shadowY, shadowW, 3);
      ctx.fillStyle = 'rgba(4, 8, 16, 0.44)';
      ctx.fillRect(shadowX + 2, shadowY + 1, shadowW - 4, 1);

      // 1px deep obsidian outer pixel bezel
      ctx.fillStyle = '#050912';
      ctx.fillRect(dx, dy, frameSize, frameSize);

      // Translucent obsidian dark-glass fill
      ctx.fillStyle = 'rgba(8, 13, 24, 0.78)';
      ctx.fillRect(dx + 1, dy + 1, frameSize - 2, frameSize - 2);

      // Beveled cyan/slate pixel glass border (top/left lit, bottom/right shaded)
      ctx.fillStyle = 'rgba(125, 211, 252, 0.54)';
      ctx.fillRect(dx + 1, dy + 1, frameSize - 2, 1); // top rim
      ctx.fillRect(dx + 1, dy + 1, 1, frameSize - 2); // left rim
      ctx.fillStyle = 'rgba(30, 64, 110, 0.72)';
      ctx.fillRect(dx + 1, dy + frameSize - 2, frameSize - 2, 1); // bottom rim
      ctx.fillRect(dx + frameSize - 2, dy + 1, 1, frameSize - 2); // right rim

      // Subtle inner top glass highlight sheen & top-left corner catchlight
      ctx.fillStyle = 'rgba(186, 230, 253, 0.14)';
      ctx.fillRect(dx + 2, dy + 2, frameSize - 4, 2);
      ctx.fillStyle = 'rgba(224, 242, 254, 0.78)';
      ctx.fillRect(dx + 1, dy + 1, 2, 1);
      ctx.fillRect(dx + 1, dy + 1, 1, 2);

      // Centered crisp 24x24 item sprite inside the 30x30 Dark Glass frame
      ctx.drawImage(
        getTileSprite(drop.itemId),
        dx + iconOffset,
        dy + iconOffset,
        iconSize,
        iconSize
      );

      // Compact bottom-right stack quantity badge (only for stacked non-gem items)
      if (drop.qty > 1) {
        const label = drop.qty > 999 ? '999+' : String(drop.qty);
        ctx.font = COSMIC_CANVAS_FONTS.mono(8, 700);
        const badgeW = Math.max(11, Math.ceil(ctx.measureText(label).width) + 4);
        const badgeH = 10;
        const badgeX = dx + frameSize - badgeW + 1;
        const badgeY = dy + frameSize - badgeH + 1;
        ctx.fillStyle = '#050b14';
        ctx.fillRect(badgeX - 1, badgeY - 1, badgeW + 2, badgeH + 2);
        ctx.fillStyle = '#0f2744';
        ctx.fillRect(badgeX, badgeY, badgeW, badgeH);
        ctx.fillStyle = '#e0f2fe';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(label, badgeX + badgeW / 2, badgeY + badgeH / 2 + 0.5);
        ctx.textAlign = 'start';
        ctx.textBaseline = 'alphabetic';
      }
    }
  }
  ctx.imageSmoothingEnabled = prevDropSmoothing;
}
