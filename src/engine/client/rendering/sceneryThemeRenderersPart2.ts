/**
 * Modular Art-Directed Scenery Backdrop Renderers (Part 2: Concepts #14, #15, #17, #20)
 * --------------------------------------------------------------------------------------
 * High-Bit Pixel-Art Resolution (1 logical texel = `px`, matching the 30x30 -> 60x60 world grid).
 * Implements Cherry Blossom (#14), Industrial Skyline (#15), Radiation Zone (#17),
 * and Red Giant — Dyson Sphere (#20).
 */

import {
  computeSignatureEventEnvelope,
  type SceneryBackdropHelpers,
} from '@client/rendering/sceneryThemeRenderers.ts';

/**
 * Draws an ornamental flowering Cherry Blossom tree with dark gnarled branching silhouettes
 * and 4-shade layered Sakura blossom clusters.
 */
function drawOrnamentalCherryTree(
  sCtx: CanvasRenderingContext2D,
  helpers: SceneryBackdropHelpers,
  trunkX: number,
  baseY: number,
  scale = 1
) {
  const th = Math.round(15 * scale);
  const trunkW = Math.max(3, Math.round(3.8 * scale));
  const rootW = Math.max(5, Math.round(6 * scale));
  const rootH = Math.max(2, Math.round(2.8 * scale));
  const mainBough = Math.max(1, Math.round(1.6 * scale));
  const fineBough = Math.max(1, Math.round(scale * 0.9));

  // Dark gnarly trunk & bark highlight
  sCtx.fillStyle = '#1f0d12';
  sCtx.fillRect(trunkX - Math.floor(trunkW * 0.5), baseY - th, trunkW, th);
  sCtx.fillRect(trunkX - Math.floor(rootW * 0.5), baseY - rootH, rootW, rootH);
  sCtx.fillStyle = '#3d1a24';
  sCtx.fillRect(trunkX - Math.floor(trunkW * 0.5), baseY - th, Math.max(1, Math.round(scale * 0.8)), th);

  // Recognisable dark spreading branches extending into the crown
  helpers.drawPixelLine(
    sCtx,
    trunkX,
    baseY - Math.round(th * 0.58),
    trunkX - Math.round(12 * scale),
    baseY - th - Math.round(3 * scale),
    '#1f0d12',
    mainBough
  );
  helpers.drawPixelLine(
    sCtx,
    trunkX,
    baseY - Math.round(th * 0.68),
    trunkX + Math.round(12 * scale),
    baseY - th - Math.round(4 * scale),
    '#1f0d12',
    mainBough
  );
  helpers.drawPixelLine(
    sCtx,
    trunkX - Math.round(5 * scale),
    baseY - Math.round(th * 0.85),
    trunkX - Math.round(15 * scale),
    baseY - th + Math.round(1 * scale),
    '#1f0d12',
    fineBough
  );
  helpers.drawPixelLine(
    sCtx,
    trunkX + Math.round(5 * scale),
    baseY - Math.round(th * 0.88),
    trunkX + Math.round(15 * scale),
    baseY - th,
    '#1f0d12',
    fineBough
  );

  const clusters = [
    { dx: 0, dy: -th - Math.round(7 * scale), r: Math.round(10 * scale) },
    { dx: -Math.round(11 * scale), dy: -th - Math.round(3 * scale), r: Math.round(8 * scale) },
    { dx: Math.round(11 * scale), dy: -th - Math.round(4 * scale), r: Math.round(8 * scale) },
    { dx: -Math.round(6 * scale), dy: -th - Math.round(11 * scale), r: Math.round(7 * scale) },
    { dx: Math.round(6 * scale), dy: -th - Math.round(10 * scale), r: Math.round(7 * scale) },
  ];

  const shOff = Math.max(1, Math.round(1.6 * scale));
  for (const c of clusters) {
    helpers.drawPixelDisc(sCtx, trunkX + c.dx, baseY + c.dy + shOff, c.r, '#be185d', true);
  }
  for (const c of clusters) {
    helpers.drawPixelDisc(sCtx, trunkX + c.dx, baseY + c.dy, c.r, '#ec4899', true);
  }
  for (const c of clusters) {
    helpers.drawPixelDisc(
      sCtx,
      trunkX + c.dx - Math.max(1, Math.round(scale * 0.8)),
      baseY + c.dy - Math.max(1, Math.round(scale * 0.8)),
      Math.max(2, Math.round(c.r * 0.72)),
      '#f9a8d4',
      true
    );
  }
  for (const c of clusters) {
    helpers.drawPixelDisc(
      sCtx,
      trunkX + c.dx - Math.max(1, Math.round(scale)),
      baseY + c.dy - Math.max(1, Math.round(1.6 * scale)),
      Math.max(1, Math.round(c.r * 0.42)),
      '#ffffff'
    );
  }

  // Re-stamp dark branch forks peeking through the lower blossom canopy
  helpers.drawPixelLine(
    sCtx,
    trunkX,
    baseY - Math.round(th * 0.65),
    trunkX - Math.round(7 * scale),
    baseY - th - Math.round(1 * scale),
    '#1f0d12',
    fineBough
  );
  helpers.drawPixelLine(
    sCtx,
    trunkX,
    baseY - Math.round(th * 0.72),
    trunkX + Math.round(7 * scale),
    baseY - th - Math.round(2 * scale),
    '#1f0d12',
    fineBough
  );
}

// ============================================================================
// #14 CHERRY BLOSSOM (HIGH-BIT ORNAMENTAL SAKURA GROVES & CANOPY CASCADE)
// ============================================================================
export function drawCherryBlossomBackdrop(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  nowMs: number,
  camX: number,
  camY: number,
  overridePx: number | undefined,
  helpers: SceneryBackdropHelpers
) {
  const t = nowMs * 0.001;
  const px = helpers.resolveTexelScale(w, h, overridePx);
  const s = helpers.resolveArtScale(w, h, px);
  const pw = Math.max(60, Math.ceil(w / px));
  const ph = Math.max(36, Math.ceil(h / px));
  const isPreview = Math.min(w, h) <= 180;

  // 1. 9-Band Dithered Ornamental Spring Sky & Soft Sun Disc
  const skyLayer = helpers.getOrBuildStaticLayer('cherry_blossom_sky', 'v5', pw, ph, (pCtx, cw, ch) => {
    helpers.drawDitheredSkyBands(
      pCtx,
      cw,
      ch,
      [
        '#1e112a',
        '#2d183d',
        '#412354',
        '#59316e',
        '#75428a',
        '#9658a3',
        '#b874bd',
        '#d998d4',
        '#f5cce8',
      ],
      12
    );
    helpers.drawHorizonMistBand(pCtx, cw, Math.round(ch * 0.66), Math.max(7, Math.round(ch * 0.14)), '#fbcfe8');
    const sunX = Math.round(cw * 0.26);
    const sunY = Math.round(ch * 0.24);
    const sunR = Math.max(9, Math.round(Math.min(cw, ch) * 0.085));
    helpers.drawPixelDisc(pCtx, sunX, sunY, sunR + 6 * s, '#e879f9', true);
    helpers.drawPixelDisc(pCtx, sunX, sunY, sunR + 2 * s, '#fce7f3', true);
    helpers.drawPixelDisc(pCtx, sunX, sunY, sunR, '#ffffff');
  });

  ctx.save();
  ctx.imageSmoothingEnabled = false;
  if (skyLayer) {
    ctx.drawImage(skyLayer, 0, 0, pw, ph, 0, 0, w, h);
  }

  const parFarX = camX * 0.045;
  const parMidX = camX * 0.095;
  const parScreenY = Math.max(-10, Math.min(10, camY * 0.02));

  // Distant faceted garden hills framing the cherry trees
  const farW = 260 * s;
  const farGardenH = Math.max(20, Math.round(ph * 0.42));
  const farGardenHills = helpers.getOrBuildPixelSprite(`cherry_far_hills_v5_s${s}`, farW, farGardenH, (sCtx, sw, sh) => {
    helpers.drawPixelMountainPeak(sCtx, Math.round(sw * 0.18), Math.round(sh * 0.24), sh, Math.round(sw * 0.20), Math.round(sw * 0.21), '#4a2454', '#361940', '#24102b', '#f472b6', 0, 21);
    helpers.drawPixelMountainPeak(sCtx, Math.round(sw * 0.53), Math.round(sh * 0.12), sh, Math.round(sw * 0.23), Math.round(sw * 0.22), '#582b63', '#401e4a', '#291230', '#f9a8d4', 0, 35);
    helpers.drawPixelMountainPeak(sCtx, Math.round(sw * 0.85), Math.round(sh * 0.26), sh, Math.round(sw * 0.18), Math.round(sw * 0.18), '#4a2454', '#361940', '#24102b', '#f472b6', 0, 49);
    helpers.drawHorizonMistBand(sCtx, sw, sh - Math.max(4, Math.round(sh * 0.22)), Math.max(4, Math.round(sh * 0.22)), '#f5cce8');
  });
  helpers.drawTiledStripSmooth(ctx, farGardenHills, parFarX, h - farGardenH * px - parScreenY * 0.4, w, px);

  // 2. Layered Flowering Cherry Trees with Gnarled Dark Branches & 4-Shade Blossom Crowns
  const farCherryTree = helpers.getOrBuildPixelSprite(`cherry_far_tree_v5_s${s}`, 42 * s, 34 * s, (sCtx) => {
    drawOrnamentalCherryTree(sCtx, helpers, 21 * s, 33 * s, 0.8 * s);
  });

  const foreCherryTree = helpers.getOrBuildPixelSprite(`cherry_fore_tree_v5_s${s}`, 56 * s, 46 * s, (sCtx) => {
    drawOrnamentalCherryTree(sCtx, helpers, 28 * s, 45 * s, 1.12 * s);
  });

  const nearW = 240 * s;
  const nearGardenH = Math.max(14, Math.round(ph * 0.22));
  const nearGardenTerrace = helpers.getOrBuildPixelSprite(`cherry_near_terrace_v5_s${s}`, nearW, nearGardenH, (sCtx, sw, sh) => {
    helpers.drawPixelMountainPeak(sCtx, Math.round(sw * 0.18), Math.round(sh * 0.20), sh, Math.round(sw * 0.20), Math.round(sw * 0.20), '#33163b', '#240f2b', '#16081c', '#ec4899', 0, 61);
    helpers.drawPixelMountainPeak(sCtx, Math.round(sw * 0.52), Math.round(sh * 0.09), sh, Math.round(sw * 0.23), Math.round(sw * 0.23), '#3b1a45', '#291130', '#18091f', '#f472b6', 0, 77);
    helpers.drawPixelMountainPeak(sCtx, Math.round(sw * 0.83), Math.round(sh * 0.24), sh, Math.round(sw * 0.18), Math.round(sw * 0.18), '#33163b', '#240f2b', '#16081c', '#ec4899', 0, 91);

    // Traditional stone garden lantern (toro) & torii silhouette accent on terrace crest
    const lx = Math.round(sw * 0.36);
    const ly = Math.round(sh * 0.52);
    sCtx.fillStyle = '#1f0d24';
    sCtx.fillRect(lx - 1 * s, ly - 5 * s, 2 * s, 7 * s);
    sCtx.fillRect(lx - 3 * s, ly - 7 * s, 6 * s, 2 * s);
    sCtx.fillRect(lx - 2 * s, ly - 8 * s, 4 * s, 1 * s);
    sCtx.fillStyle = '#fef08a';
    sCtx.fillRect(lx - 1 * s, ly - 5 * s, 2 * s, 2 * s);
  });

  const spanW = w + 180;
  for (let i = 0; i < 5; i++) {
    const sway = Math.round(Math.sin(t * (0.9 + (i % 3) * 0.2) + i * 1.9)) * px * s;
    const tx = helpers.wrapModFloat(i * (spanW / 5) - camX * 0.06, spanW) - 90 + sway;
    const ty = h - farGardenH * px * 0.72 - 14 * s * px + (i % 2) * 3 * s * px - parScreenY * 0.5;
    helpers.drawSpriteSmooth(ctx, farCherryTree, tx, ty, px);
  }

  helpers.drawTiledStripSmooth(ctx, nearGardenTerrace, parMidX, h - nearGardenH * px - parScreenY, w, px);

  let cascadeOriginX = w * 0.48;
  let cascadeOriginY = h * 0.44;
  for (let i = 0; i < 3; i++) {
    const localSway = Math.round(Math.sin(t * 1.15 + i * 2.4) * 1.5) * px * s;
    const tx = helpers.wrapModFloat(i * (spanW / 3) + 45 - parMidX, spanW) - 90 + localSway;
    const ty = h - nearGardenH * px - 34 * s * px + (i % 2) * 2 * s * px - parScreenY;
    if (i === 1) {
      cascadeOriginX = tx + 28 * s * px;
      cascadeOriginY = ty + 14 * s * px;
    }
    helpers.drawSpriteSmooth(ctx, foreCherryTree, tx, ty, px);
  }

  // 3. Delicate Spiral & Flutter Petal System
  const petalPink = helpers.getOrBuildPixelSprite(`cherry_petal_pink_v5_s${s}`, 3 * s, 2 * s, (sCtx) => {
    sCtx.fillStyle = '#fbcfe8';
    sCtx.fillRect(0, 0, 2 * s, 1 * s);
    sCtx.fillStyle = '#ec4899';
    sCtx.fillRect(1 * s, 1 * s, 2 * s, 1 * s);
  });
  const petalWhite = helpers.getOrBuildPixelSprite(`cherry_petal_white_v5_s${s}`, 2 * s, 3 * s, (sCtx) => {
    sCtx.fillStyle = '#ffffff';
    sCtx.fillRect(0, 0, 1 * s, 2 * s);
    sCtx.fillStyle = '#f9a8d4';
    sCtx.fillRect(1 * s, 1 * s, 1 * s, 2 * s);
  });

  for (let p = 0; p < 24; p++) {
    const depth = (p % 3) + 1;
    const cycle = (t * (0.045 + (p % 4) * 0.012) + p * 0.17) % 1;
    const spiralX = Math.sin(t * 1.8 + p * 1.3) * (10 + depth * 4);
    const flutterLift = Math.cos(t * 2.6 + p * 0.9) * 5;
    const pxX = helpers.wrapModFloat(
      (((p * 181 + 37) % 997) / 997) * w + spiralX + t * (6 + depth * 3) - camX * (0.04 * depth),
      w
    );
    const pxY = h * 0.16 + cycle * (h * 0.8) - flutterLift;
    const sprite = (p + Math.floor(t * 3)) % 2 === 0 ? petalPink : petalWhite;
    helpers.drawSpriteSmooth(ctx, sprite, pxX, pxY, px);
  }

  // 4. Signature Animation: Concentrated Blossom Cascade from Focal Flowering Tree Crown
  const sig = computeSignatureEventEnvelope(t, 24, 7.8, 3.6, isPreview);
  if (sig.active) {
    const p = sig.progress;
    for (let c = 0; c < 30; c++) {
      const birthOffset = (c / 30) * 0.45;
      const localP = (p - birthOffset) / (1 - birthOffset);
      if (localP <= 0 || localP >= 1) continue;

      const arcDir = (c % 2 === 0 ? 1 : -1) * (0.35 + ((c * 19) % 65) / 100);
      const horizontalArc = arcDir * localP * (w * 0.24) + Math.sin(localP * Math.PI * 3 + c) * 12;
      const verticalLiftAndFall =
        -Math.sin(Math.min(1, localP * 2.2) * Math.PI) * (h * 0.07) +
        localP * localP * (h * (0.36 + (c % 4) * 0.06));

      const cxPos = cascadeOriginX + horizontalArc;
      const cyPos = cascadeOriginY + verticalLiftAndFall;
      const sprite = c % 3 === 0 ? petalWhite : petalPink;
      helpers.drawSpriteSmooth(ctx, sprite, cxPos, cyPos, px);
    }
  }

  ctx.restore();
}

// ============================================================================
// #15 INDUSTRIAL SKYLINE (BEVELED FACTORY ARCHITECTURE, CRANE & STEAM PLUMES)
// ============================================================================
export function drawIndustrialSkylineBackdrop(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  nowMs: number,
  camX: number,
  camY: number,
  overridePx: number | undefined,
  helpers: SceneryBackdropHelpers
) {
  const t = nowMs * 0.001;
  const px = helpers.resolveTexelScale(w, h, overridePx);
  const s = helpers.resolveArtScale(w, h, px);
  const pw = Math.max(60, Math.ceil(w / px));
  const ph = Math.max(36, Math.ceil(h / px));
  const isPreview = Math.min(w, h) <= 180;

  const sig = computeSignatureEventEnvelope(t, 26, 8.4, 4.2, isPreview);

  // 1. 8-Band Dithered Industrial Overcast Sky
  const skyLayer = helpers.getOrBuildStaticLayer('industrial_skyline_sky', 'v5', pw, ph, (pCtx, cw, ch) => {
    helpers.drawDitheredSkyBands(
      pCtx,
      cw,
      ch,
      ['#0c111a', '#141c29', '#1e293b', '#29374d', '#374861', '#475b75', '#5b708c', '#7388a3'],
      12
    );
    helpers.drawHorizonMistBand(pCtx, cw, Math.round(ch * 0.68), Math.max(8, Math.round(ch * 0.14)), '#64748b');
  });

  ctx.save();
  ctx.imageSmoothingEnabled = false;
  if (skyLayer) {
    ctx.drawImage(skyLayer, 0, 0, pw, ph, 0, 0, w, h);
  }

  const parFarX = camX * 0.045;
  const parMidX = camX * 0.095;
  const parScreenY = Math.max(-10, Math.min(10, camY * 0.02));

  // Drifting industrial smog clouds
  const smogSpan = w + 220;
  for (let c = 0; c < 4; c++) {
    const smogSprite = helpers.getPixelCloudSprite(c, '#94a3b8', '#64748b', '#475569', '#1e293b', s);
    const cx = helpers.wrapModFloat(c * (smogSpan / 4) + t * (8 + c * 2) - parFarX * 0.5, smogSpan) - 110;
    const cy = h * (0.09 + (c % 2) * 0.09);
    helpers.drawSpriteSmooth(ctx, smogSprite, cx, cy, px);
  }

  // 2. High-Bit Lattice Tower Crane behind factory skyline
  const craneBaseX = Math.round(helpers.wrapModFloat(w * 0.34 - parFarX, w) / px) * px;
  const craneTopY = Math.round((h * 0.28 - parScreenY * 0.4) / px) * px;
  const craneBoomSwing = Math.round(Math.sin(t * 0.35 + (sig.active ? sig.progress * 1.8 : 0)) * 12) * px * s;
  const craneH = Math.round(h * 0.50);

  // Lattice vertical mast rails & cross-ties
  ctx.fillStyle = '#1e293b';
  ctx.fillRect(craneBaseX, craneTopY, px * s, craneH);
  ctx.fillRect(craneBaseX + px * 3 * s, craneTopY, px * s, craneH);
  ctx.fillStyle = '#475569';
  ctx.fillRect(craneBaseX, craneTopY, px * s, craneH);
  for (let ry = craneTopY; ry < craneTopY + craneH; ry += px * 6 * s) {
    ctx.fillStyle = '#334155';
    ctx.fillRect(craneBaseX, ry, px * 4 * s, px * s);
  }
  // Crane jib boom & counter-jib + diagonal tension guy wires
  const jibStart = craneBaseX - px * 11 * s;
  const jibLen = px * 34 * s + craneBoomSwing;
  ctx.fillStyle = '#334155';
  ctx.fillRect(jibStart, craneTopY + px * 2 * s, jibLen, px * 2 * s);
  ctx.fillStyle = '#64748b';
  ctx.fillRect(jibStart, craneTopY + px * 2 * s, jibLen, px * s);
  // Counterweight block
  ctx.fillStyle = '#0f172a';
  ctx.fillRect(jibStart, craneTopY + px * 3 * s, px * 5 * s, px * 3 * s);
  // Trolley & hoist cable
  const trolleyX = craneBaseX + px * 17 * s + craneBoomSwing;
  ctx.fillStyle = '#1e293b';
  ctx.fillRect(trolleyX, craneTopY + px * 4 * s, px * s, px * 10 * s);
  ctx.fillRect(trolleyX - px * s, craneTopY + px * 14 * s, px * 3 * s, px * 2 * s);

  // 3. Layered High-Detail Factory Buildings, Cooling Towers, Gas Spheres & Window Grids
  const stripW = 260 * s;
  const farSkylineH = Math.max(28, Math.round(ph * 0.52));
  const farFactoryStrip = helpers.getOrBuildPixelSprite(`industrial_far_factories_v5_s${s}`, stripW, farSkylineH, (sCtx, sw, sh) => {
    const blocks = [
      { x: 2, w: 34, hFrac: 0.48, stack: true, tank: false },
      { x: 38, w: 28, hFrac: 0.62, stack: false, tank: true },
      { x: 68, w: 42, hFrac: 0.46, stack: true, tank: false },
      { x: 112, w: 30, hFrac: 0.68, stack: true, tank: false },
      { x: 144, w: 46, hFrac: 0.52, stack: false, tank: false },
      { x: 192, w: 32, hFrac: 0.60, stack: true, tank: false },
      { x: 226, w: 32, hFrac: 0.46, stack: false, tank: false },
    ];
    for (const b of blocks) {
      const bx = b.x * s;
      const bw = b.w * s;
      const topY = Math.floor(sh * (1 - b.hFrac));
      sCtx.fillStyle = '#1e293b';
      sCtx.fillRect(bx, topY, bw, sh - topY);
      sCtx.fillStyle = '#334155';
      sCtx.fillRect(bx, topY, 3 * s, sh - topY);
      sCtx.fillStyle = '#475569';
      sCtx.fillRect(bx, topY, bw, Math.max(1, s));

      if (b.stack) {
        const sx = bx + 8 * s;
        sCtx.fillStyle = '#1e293b';
        sCtx.fillRect(sx, topY - 13 * s, 4 * s, 13 * s);
        sCtx.fillStyle = '#475569';
        sCtx.fillRect(sx, topY - 13 * s, 1 * s, 13 * s);
        sCtx.fillStyle = '#94a3b8';
        sCtx.fillRect(sx - 1 * s, topY - 13 * s, 6 * s, 1 * s);
        sCtx.fillRect(sx, topY - 9 * s, 4 * s, 1 * s);
      }
      if (b.tank) {
        // Pressurized spherical gas tank silhouette on steel stilts
        const tx = bx + Math.round(bw * 0.5);
        const ty = topY - 6 * s;
        sCtx.fillStyle = '#0f172a';
        sCtx.fillRect(tx - 4 * s, ty, 1 * s, 6 * s);
        sCtx.fillRect(tx + 3 * s, ty, 1 * s, 6 * s);
        helpers.drawPixelDisc(sCtx, tx, ty - 3 * s, 6 * s, '#334155');
        helpers.drawPixelDisc(sCtx, tx - 1 * s, ty - 4 * s, 4 * s, '#475569');
      }

      // Faint distant amber window rows
      sCtx.fillStyle = '#b45309';
      for (let wy = topY + 5 * s; wy < sh - 6 * s; wy += 5 * s) {
        for (let wx = bx + 5 * s; wx < bx + bw - 5 * s; wx += 6 * s) {
          if (((wx + wy) / s) % 2 === 0) {
            sCtx.fillRect(wx, wy, 2 * s, 1 * s);
          }
        }
      }
    }
    helpers.drawHorizonMistBand(sCtx, sw, sh - Math.max(4, Math.round(sh * 0.16)), Math.max(4, Math.round(sh * 0.16)), '#334155');
  });

  const nearSkylineH = Math.max(24, Math.round(ph * 0.40));
  const nearFactoryStrip = helpers.getOrBuildPixelSprite(`industrial_near_factories_v5_s${s}`, stripW, nearSkylineH, (sCtx, _sw, sh) => {
    const mills = [
      { x: 4, w: 48, hFrac: 0.56, sawtooth: true },
      { x: 56, w: 40, hFrac: 0.72, sawtooth: false },
      { x: 100, w: 54, hFrac: 0.52, sawtooth: true },
      { x: 158, w: 44, hFrac: 0.76, sawtooth: false },
      { x: 206, w: 50, hFrac: 0.58, sawtooth: true },
    ];
    for (const m of mills) {
      const mx = m.x * s;
      const mw = m.w * s;
      const topY = Math.floor(sh * (1 - m.hFrac));
      sCtx.fillStyle = '#0f172a';
      sCtx.fillRect(mx, topY, mw, sh - topY);
      // Left steel bevel & top cornice trim
      sCtx.fillStyle = '#1e293b';
      sCtx.fillRect(mx, topY, 4 * s, sh - topY);
      sCtx.fillStyle = '#334155';
      sCtx.fillRect(mx, topY, mw, 2 * s);
      sCtx.fillStyle = '#64748b';
      sCtx.fillRect(mx, topY, mw, 1 * s);

      if (m.sawtooth) {
        for (let sx = mx + 2 * s; sx < mx + mw - 8 * s; sx += 9 * s) {
          helpers.drawPixelMountainPeak(sCtx, sx + 3 * s, topY - 4 * s, topY, 3 * s, 5 * s, '#334155', '#1e293b', '#0f172a', '#64748b', 0);
        }
      }

      // Tall smokestack chimney with metallic rim
      const stX = mx + Math.floor(mw * 0.72);
      sCtx.fillStyle = '#0f172a';
      sCtx.fillRect(stX, topY - 14 * s, 5 * s, 14 * s);
      sCtx.fillStyle = '#334155';
      sCtx.fillRect(stX, topY - 14 * s, 2 * s, 14 * s);
      sCtx.fillStyle = '#94a3b8';
      sCtx.fillRect(stX - 1 * s, topY - 14 * s, 7 * s, 1 * s);

      // Crisp 2-tone illuminated industrial window grids
      for (let wy = topY + 6 * s; wy < sh - 5 * s; wy += 5 * s) {
        for (let wx = mx + 6 * s; wx < mx + mw - 6 * s; wx += 6 * s) {
          if ((Math.floor(wx / s) + Math.floor(wy / s)) % 3 !== 0) {
            sCtx.fillStyle = '#d97706';
            sCtx.fillRect(wx, wy, 3 * s, 2 * s);
            sCtx.fillStyle = '#fef08a';
            sCtx.fillRect(wx, wy, 1 * s, 1 * s);
          }
        }
      }
    }
  });

  helpers.drawTiledStripSmooth(ctx, farFactoryStrip, parFarX, h - farSkylineH * px - parScreenY * 0.4, w, px);
  helpers.drawTiledStripSmooth(ctx, nearFactoryStrip, parMidX, h - nearSkylineH * px - parScreenY, w, px);

  // 4. Sculpted Pixel Smoke Puff Sprites rising & bending with wind
  const smokeSprites = [0, 1, 2].map((tier) =>
    helpers.getOrBuildPixelSprite(`industrial_smoke_puff_v5_t${tier}_s${s}`, (12 + tier * 4) * s, (8 + tier * 3) * s, (sCtx, sw, sh) => {
      const cx = Math.round(sw * 0.5);
      const cy = Math.round(sh * 0.5);
      const r = Math.max(3, Math.round(sh * 0.42));
      helpers.drawPixelDisc(sCtx, cx - 2 * s, cy, r, '#475569', true);
      helpers.drawPixelDisc(sCtx, cx + 2 * s, cy + 1 * s, Math.max(2, r - 1 * s), '#334155', true);
      helpers.drawPixelDisc(sCtx, cx - 1 * s, cy - 1 * s, Math.max(2, r - 1 * s), '#94a3b8', true);
    })
  );

  const stackCount = 5;
  const windBend = 14 + Math.sin(t * 0.25) * 5;
  for (let st = 0; st < stackCount; st++) {
    const stackX = helpers.wrapModFloat(st * (w / stackCount) + 38 - parMidX, w);
    const stackTopY = h - nearSkylineH * px * (0.82 + (st % 3) * 0.12) - parScreenY;
    const plumeSpeed = 0.55 + (st % 3) * 0.18;
    for (let p = 0; p < 6; p++) {
      const age = ((t * plumeSpeed + p * 0.4 + st * 0.5) % 2.4) / 2.4;
      const puffX = stackX + age * age * windBend * s * px + Math.sin(t * 1.4 + p + st) * px * 2 * s;
      const puffY = stackTopY - age * (h * 0.24);
      const tier = age < 0.35 ? 0 : age < 0.7 ? 1 : 2;
      ctx.save();
      ctx.globalAlpha = (1 - age) * 0.72;
      helpers.drawSpriteSmooth(ctx, smokeSprites[tier], puffX - (6 + tier * 2) * s * px, puffY - (4 + tier) * s * px, px);
      ctx.restore();
    }
  }

  // 5. Deliberate Non-Synchronised Warning Beacons on Individual Cycles
  for (let b = 0; b < 8; b++) {
    const bx = Math.round(helpers.wrapModFloat(b * (w / 8) + 22 - parMidX, w) / px) * px;
    const by = Math.round((h - nearSkylineH * px * (0.76 + (b % 3) * 0.14) - parScreenY) / px) * px;
    const period = 1.3 + (b % 5) * 0.47;
    const isLit = (t + b * 0.83) % period < period * 0.42 || (sig.active && b % 2 === 0);
    if (isLit) {
      ctx.fillStyle = b % 3 === 0 ? '#f59e0b' : '#ef4444';
      ctx.fillRect(bx - px * s, by, px * 3 * s, px * s);
      ctx.fillRect(bx, by - px * s, px * s, px * 3 * s);
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(bx, by, px * s, px * s);
    }
  }

  // 6. Signature Animation: Coordinated Multi-Facility Steam Venting Sequence
  const steamSprites = [0, 1, 2].map((tier) =>
    helpers.getOrBuildPixelSprite(`industrial_steam_puff_v5_t${tier}_s${s}`, (14 + tier * 4) * s, (10 + tier * 3) * s, (sCtx, sw, sh) => {
      const cx = Math.round(sw * 0.5);
      const cy = Math.round(sh * 0.5);
      const r = Math.max(3, Math.round(sh * 0.44));
      helpers.drawPixelDisc(sCtx, cx, cy + 1 * s, r, '#94a3b8', true);
      helpers.drawPixelDisc(sCtx, cx - 1 * s, cy, r, '#e2e8f0', true);
      helpers.drawPixelDisc(sCtx, cx - 1 * s, cy - 1 * s, Math.max(2, r - 2 * s), '#ffffff');
    })
  );

  if (sig.active) {
    const p = sig.progress;
    const facilities = [
      { xFrac: 0.28, startP: 0.04, endP: 0.64, dirX: 1 },
      { xFrac: 0.68, startP: 0.32, endP: 0.94, dirX: -1 },
    ];
    for (let fIdx = 0; fIdx < facilities.length; fIdx++) {
      const f = facilities[fIdx];
      if (p < f.startP || p > f.endP) continue;
      const localU = (p - f.startP) / (f.endP - f.startP);
      const ventEnv = Math.sin(localU * Math.PI);
      const ventX = helpers.wrapModFloat(w * f.xFrac - parMidX, w);
      const ventY = Math.round(h - nearSkylineH * px * 0.72 - parScreenY);

      for (let j = 0; j < 8; j++) {
        const ju = j / 8;
        if (ju > localU * 1.3) break;
        const jx = ventX + f.dirX * ju * px * 16 * s;
        const jy = ventY - ju * (h * 0.26) * ventEnv;
        const tier = ju < 0.35 ? 0 : ju < 0.7 ? 1 : 2;
        ctx.save();
        ctx.globalAlpha = (1 - ju * 0.7) * ventEnv * 0.88;
        helpers.drawSpriteSmooth(ctx, steamSprites[tier], jx - (7 + tier * 2) * s * px, jy - (5 + tier) * s * px, px);
        ctx.restore();
      }

      ctx.fillStyle = '#fde047';
      ctx.fillRect(Math.round(ventX - px * 3 * s), ventY + px * 2 * s, px * 6 * s, px * s);
    }
  }

  ctx.restore();
}

// ============================================================================
// #17 RADIATION ZONE (RIBBED BREACHED DOME, HAZARD PYLONS & TOXIC VAPOUR)
// ============================================================================
export function drawRadiationZoneBackdrop(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  nowMs: number,
  camX: number,
  camY: number,
  overridePx: number | undefined,
  helpers: SceneryBackdropHelpers
) {
  const t = nowMs * 0.001;
  const px = helpers.resolveTexelScale(w, h, overridePx);
  const s = helpers.resolveArtScale(w, h, px);
  const pw = Math.max(60, Math.ceil(w / px));
  const ph = Math.max(36, Math.ceil(h / px));
  const isPreview = Math.min(w, h) <= 180;

  const sig = computeSignatureEventEnvelope(t, 24, 7.6, 2.8, isPreview);

  // 1. 8-Band Dithered Contaminated Yellow-Green Sky
  const skyLayer = helpers.getOrBuildStaticLayer('radiation_zone_sky', 'v5', pw, ph, (pCtx, cw, ch) => {
    helpers.drawDitheredSkyBands(
      pCtx,
      cw,
      ch,
      ['#080d04', '#101807', '#1a260b', '#263810', '#354d16', '#48661d', '#5e8526', '#78a632'],
      12
    );
    helpers.drawPixelDisc(pCtx, cw * 0.54, ch * 0.66, Math.round(Math.min(cw, ch) * 0.28), '#4d7c0f', true);
    helpers.drawHorizonMistBand(pCtx, cw, Math.round(ch * 0.64), Math.max(8, Math.round(ch * 0.14)), '#84cc16');
  });

  ctx.save();
  ctx.imageSmoothingEnabled = false;
  if (skyLayer) {
    ctx.drawImage(skyLayer, 0, 0, pw, ph, 0, 0, w, h);
  }

  const parFarX = camX * 0.04;
  const parMidX = camX * 0.085;
  const parScreenY = Math.max(-10, Math.min(10, camY * 0.02));

  // 2. Far Eroded Badlands & Mid Breached Containment Dome + Hazard Barrier Pylons
  const farW = 240 * s;
  const farBadlandsH = Math.max(18, Math.round(ph * 0.42));
  const farBadlands = helpers.getOrBuildPixelSprite(`radiation_far_crags_v5_s${s}`, farW, farBadlandsH, (sCtx, sw, sh) => {
    // Distant ruined hyperbolic cooling tower on left ridge
    const ctX = Math.round(sw * 0.34);
    const ctTop = Math.round(sh * 0.26);
    const ctH = sh - ctTop;
    for (let y = 0; y < ctH; y++) {
      const u = y / Math.max(1, ctH - 1);
      const halfW = Math.round((7 + Math.pow(u - 0.25, 2) * 8) * s);
      sCtx.fillStyle = '#1b2809';
      sCtx.fillRect(ctX - halfW, ctTop + y, halfW * 2, 1);
      sCtx.fillStyle = '#2d4211';
      sCtx.fillRect(ctX - halfW, ctTop + y, Math.max(2, 2 * s), 1);
    }
    sCtx.fillStyle = '#4d7c0f';
    sCtx.fillRect(ctX - 8 * s, ctTop, 16 * s, Math.max(1, s));

    helpers.drawPixelMountainPeak(sCtx, Math.round(sw * 0.19), Math.round(sh * 0.24), sh, Math.round(sw * 0.19), Math.round(sw * 0.20), '#283b10', '#1c290b', '#111a06', '#84cc16', 0, 23);
    helpers.drawPixelMountainPeak(sCtx, Math.round(sw * 0.56), Math.round(sh * 0.12), sh, Math.round(sw * 0.22), Math.round(sw * 0.22), '#314714', '#21300d', '#141f08', '#a3e635', 0, 41);
    helpers.drawPixelMountainPeak(sCtx, Math.round(sw * 0.86), Math.round(sh * 0.28), sh, Math.round(sw * 0.17), Math.round(sw * 0.16), '#283b10', '#1c290b', '#111a06', '#84cc16', 0, 57);
  });
  helpers.drawTiledStripSmooth(ctx, farBadlands, parFarX, h - farBadlandsH * px - parScreenY * 0.4, w, px);

  const midW = 260 * s;
  const wastelandH = Math.max(24, Math.round(ph * 0.36));
  const wastelandStrip = helpers.getOrBuildPixelSprite(`radiation_wasteland_v5_s${s}`, midW, wastelandH, (sCtx, sw, sh) => {
    const baseGroundY = Math.floor(sh * 0.52);

    // Breached ribbed concrete containment dome in middle distance
    const domeCx = 76 * s;
    const domeCy = baseGroundY + 2 * s;
    const domeR = Math.round(20 * s);
    helpers.drawPixelDisc(sCtx, domeCx, domeCy, domeR, '#1e2912', false);
    helpers.drawPixelRing(sCtx, domeCx, domeCy, domeR, domeR, Math.max(1, s), '#4d7c0f', 0, Math.PI, Math.PI * 2);
    helpers.drawPixelRing(sCtx, domeCx, domeCy, Math.round(domeR * 0.65), domeR, Math.max(1, s), '#365314', 0, Math.PI, Math.PI * 2);
    // Ruptured breach cavity & exposed steel rebar ribs at top of dome
    sCtx.fillStyle = '#263810';
    sCtx.fillRect(domeCx - 5 * s, domeCy - domeR - 1 * s, 10 * s, 9 * s);
    helpers.drawPixelLine(sCtx, domeCx - 5 * s, domeCy - domeR + 4 * s, domeCx - 2 * s, domeCy - domeR - 2 * s, '#94a3b8', Math.max(1, s));
    helpers.drawPixelLine(sCtx, domeCx + 4 * s, domeCy - domeR + 4 * s, domeCx + 1 * s, domeCy - domeR - 2 * s, '#94a3b8', Math.max(1, s));

    // Eroded wasteland foreground ridge
    helpers.drawPixelMountainPeak(sCtx, Math.round(sw * 0.15), baseGroundY - 4 * s, sh, Math.round(sw * 0.17), Math.round(sw * 0.18), '#1f2e0d', '#141f08', '#0b1204', '#65a30d', 0, 71);
    helpers.drawPixelMountainPeak(sCtx, Math.round(sw * 0.51), baseGroundY - 6 * s, sh, Math.round(sw * 0.20), Math.round(sw * 0.20), '#24360f', '#172409', '#0c1404', '#84cc16', 0, 83);
    helpers.drawPixelMountainPeak(sCtx, Math.round(sw * 0.84), baseGroundY - 4 * s, sh, Math.round(sw * 0.17), Math.round(sw * 0.17), '#1f2e0d', '#141f08', '#0b1204', '#65a30d', 0, 97);

    // Hazard-chevron barrier pylons & warning signs
    const pylons = [28 * s, 138 * s, 204 * s];
    for (const px0 of pylons) {
      const py0 = baseGroundY - 12 * s;
      sCtx.fillStyle = '#facc15';
      sCtx.fillRect(px0, py0, 4 * s, 13 * s);
      sCtx.fillStyle = '#090d16';
      for (let sy = py0 + 2 * s; sy < py0 + 12 * s; sy += 4 * s) {
        sCtx.fillRect(px0, sy, 4 * s, 2 * s);
      }
      // Glowing amber/lime hazard beacon atop pylon
      sCtx.fillStyle = '#bef264';
      sCtx.fillRect(px0 + 1 * s, py0 - 2 * s, 2 * s, 2 * s);
    }

    // Gnarled dead wasteland tree silhouette
    const tx = 172 * s;
    helpers.drawPixelLine(sCtx, tx, baseGroundY - 2 * s, tx, baseGroundY - 15 * s, '#141f08', Math.max(2, 2 * s));
    helpers.drawPixelLine(sCtx, tx, baseGroundY - 10 * s, tx - 6 * s, baseGroundY - 16 * s, '#141f08', Math.max(1, s));
    helpers.drawPixelLine(sCtx, tx, baseGroundY - 12 * s, tx + 6 * s, baseGroundY - 17 * s, '#141f08', Math.max(1, s));
  });

  helpers.drawTiledStripSmooth(ctx, wastelandStrip, parMidX, h - wastelandH * px - parScreenY, w, px);

  // 3. Fluorescent Contaminated Ground Pools (react & brighten during Signature Vent)
  for (let pool = 0; pool < 4; pool++) {
    const poolX = Math.round(helpers.wrapModFloat(pool * (w / 4) + 40 - parMidX, w) / px) * px;
    const poolY = Math.round((h - wastelandH * px * (0.26 + (pool % 2) * 0.14) - parScreenY) / px) * px;
    const poolW = (18 + (pool % 2) * 8) * s * px;
    ctx.fillStyle = sig.active ? '#a3e635' : '#65a30d';
    ctx.fillRect(poolX - Math.round(poolW * 0.5), poolY, poolW, px * 2 * s);
    ctx.fillStyle = '#ecfccb';
    ctx.fillRect(poolX - Math.round(poolW * 0.25), poolY, Math.round(poolW * 0.5), px * s);
  }

  // 4. Low-Lying Contaminated Vapour Cloud Sprites Creeping Horizontally Along the Ground
  for (let v = 0; v < 6; v++) {
    const vapourSprite = helpers.getPixelCloudSprite(v, '#ecfccb', '#bef264', '#84cc16', '#3f6212', s);
    const vx = helpers.wrapModFloat(
      v * ((w + 200) / 6) + t * (10 + (v % 3) * 4) - parMidX * 1.1,
      w + 200
    ) - 100;
    const vy = h - wastelandH * px * (0.34 + (v % 2) * 0.14) + Math.sin(t * 0.8 + v) * px * 2 * s - parScreenY;
    ctx.save();
    ctx.globalAlpha = 0.56;
    helpers.drawSpriteSmooth(ctx, vapourSprite, vx, vy, px);
    ctx.restore();
  }

  // 5. Signature Animation: Contaminated Ground Vent Plume Eruption & Collapsing Ground Haze
  if (sig.active) {
    const p = sig.progress;
    const ventX = Math.round(helpers.wrapModFloat(w * 0.54 - parMidX, w) / px) * px;
    const groundY = Math.round((h - wastelandH * px * 0.44 - parScreenY) / px) * px;
    const riseEnv = p < 0.55 ? Math.sin((p / 0.55) * (Math.PI * 0.5)) : Math.max(0.2, 1 - (p - 0.55) * 1.7);
    const spreadEnv = Math.min(1, p * 1.35);

    const toxicPuff = helpers.getOrBuildPixelSprite(`radiation_vent_puff_v5_s${s}`, 20 * s, 14 * s, (sCtx, sw, sh) => {
      const cx = Math.round(sw * 0.5);
      const cy = Math.round(sh * 0.5);
      helpers.drawPixelDisc(sCtx, cx, cy + 1 * s, 6 * s, '#4d7c0f', true);
      helpers.drawPixelDisc(sCtx, cx - 2 * s, cy, 5 * s, '#84cc16', true);
      helpers.drawPixelDisc(sCtx, cx + 2 * s, cy, 5 * s, '#a3e635', true);
      helpers.drawPixelDisc(sCtx, cx, cy - 1 * s, 3 * s, '#ecfccb');
    });

    // Vertical swelling vent column
    for (let k = 0; k < 6; k++) {
      const ku = k / 5;
      const py = groundY - Math.round(ku * h * 0.22 * riseEnv);
      const pxOff = Math.round(Math.sin(t * 4 + k) * px * 3 * s);
      ctx.save();
      ctx.globalAlpha = sig.intensity * (0.85 - ku * 0.3);
      helpers.drawSpriteSmooth(ctx, toxicPuff, ventX - 10 * s * px + pxOff, py - 7 * s * px, px);
      ctx.restore();
    }

    // Collapsing horizontal ground-hugging vapour blanket
    for (let sv = -2; sv <= 2; sv++) {
      const sx = ventX + Math.round(sv * spreadEnv * 18 * s * px);
      const sy = groundY - Math.round((1 - spreadEnv * 0.65) * h * 0.14 * riseEnv);
      ctx.save();
      ctx.globalAlpha = sig.intensity * 0.72;
      helpers.drawSpriteSmooth(ctx, toxicPuff, sx - 10 * s * px, sy - 7 * s * px, px);
      ctx.restore();
    }

    // Crisp chemical reaction sparks around vent fissure
    for (let c = 0; c < 8; c++) {
      const cx = Math.round((ventX + Math.sin(p * 8 + c * 1.7) * (24 * s * px * spreadEnv)) / px) * px;
      const cy = Math.round((groundY - Math.abs(Math.cos(p * 6 + c)) * (h * 0.22 * riseEnv)) / px) * px;
      ctx.fillStyle = c % 2 === 0 ? '#ecfccb' : '#bef264';
      ctx.fillRect(cx, cy, px * 2 * s, px * s);
    }
  }

  ctx.restore();
}

// ============================================================================
// #20 RED GIANT — DYSON SPHERE (SCANLINE RED GIANT & ELLIPTICAL MEGASTRUCTURE)
// ============================================================================
export function drawRedGiantDysonSphereBackdrop(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  nowMs: number,
  camX: number,
  camY: number,
  overridePx: number | undefined,
  helpers: SceneryBackdropHelpers
) {
  const t = nowMs * 0.001;
  const px = helpers.resolveTexelScale(w, h, overridePx);
  const s = helpers.resolveArtScale(w, h, px);
  const pw = Math.max(60, Math.ceil(w / px));
  const ph = Math.max(36, Math.ceil(h / px));
  const isPreview = Math.min(w, h) <= 180;

  const sig = computeSignatureEventEnvelope(t, 27, 9.0, 3.5, isPreview);

  const parStarX = Math.max(-20, Math.min(20, camX * 0.025));
  const parScreenY = Math.max(-10, Math.min(10, camY * 0.02));
  const starCx = Math.round(w * 0.52 - parStarX);
  const starCy = Math.round(h * 0.48 - parScreenY * 0.4);
  const starTexR = Math.max(24, Math.round(Math.min(pw, ph) * 0.39));
  const starScreenR = starTexR * px;

  // 1. 8-Band Deep Crimson Space Void
  const skyLayer = helpers.getOrBuildStaticLayer('red_giant_dyson_sky', 'v5', pw, ph, (pCtx, cw, ch) => {
    helpers.drawDitheredSkyBands(
      pCtx,
      cw,
      ch,
      ['#050102', '#0d0204', '#170407', '#24060b', '#30090f', '#210509', '#120305', '#060102'],
      12
    );
    for (let i = 0; i < 86; i++) {
      const sx = (i * 197 + 23) % cw;
      const sy = (i * 109 + 13) % ch;
      pCtx.fillStyle = i % 3 === 0 ? '#fca5a5' : '#cbd5e1';
      const sz = i % 23 === 0 && s > 1 ? 2 : 1;
      pCtx.fillRect(sx, sy, sz, sz);
    }
  });

  ctx.save();
  ctx.imageSmoothingEnabled = false;
  if (skyLayer) {
    ctx.drawImage(skyLayer, 0, 0, pw, ph, 0, 0, w, h);
  }

  // 2. High-Bit Scanline-Shaded Colossal Close Red Giant Star & Rear Dyson Shell Arch Sprite
  const starSpriteSz = Math.round(starTexR * 2.7);
  const redGiantSprite = helpers.getOrBuildPixelSprite(
    `red_giant_dyson_star_v5_${starTexR}_s${s}`,
    starSpriteSz,
    starSpriteSz,
    (sCtx, sw, sh) => {
      const cx = Math.round(sw * 0.5);
      const cy = Math.round(sh * 0.5);

      // Rear Dyson megastructure polar ribs & collector arches behind the star
      helpers.drawPixelRing(sCtx, cx, cy, starTexR * 1.26, starTexR * 0.46, Math.max(2, 3 * s), '#1e293b', -0.24, Math.PI, Math.PI * 2);
      helpers.drawPixelRing(sCtx, cx, cy, starTexR * 1.26, starTexR * 0.46, Math.max(1, s), '#ea580c', -0.24, Math.PI, Math.PI * 2);
      helpers.drawPixelRing(sCtx, cx, cy, starTexR * 1.18, starTexR * 0.52, Math.max(2, 3 * s), '#1e293b', 0.28, Math.PI, Math.PI * 2);
      helpers.drawPixelRing(sCtx, cx, cy, starTexR * 1.18, starTexR * 0.52, Math.max(1, s), '#f97316', 0.28, Math.PI, Math.PI * 2);

      // Outer crimson atmospheric corona halos
      helpers.drawPixelDisc(sCtx, cx, cy, Math.round(starTexR * 1.18), '#450a0a', true);
      helpers.drawPixelDisc(sCtx, cx, cy, Math.round(starTexR * 1.08), '#7f1d1d', true);

      // Spherical scanline Red Giant photosphere with convective granulation & magnetic starspots
      const r2 = starTexR * starTexR;
      for (let dy = -starTexR; dy <= starTexR; dy++) {
        const maxDx = Math.floor(Math.sqrt(r2 - dy * dy));
        for (let dx = -maxDx; dx <= maxDx; dx++) {
          const distFrac = Math.sqrt(dx * dx + dy * dy) / starTexR;
          const gx = Math.floor(dx / s);
          const gy = Math.floor(dy / s);
          const conv = (Math.sin(gx * 0.28) + Math.cos(gy * 0.28)) * 0.055;
          const grain = ((gx * 11 + gy * 7) & 3) * 0.035;
          const v = distFrac + conv + grain;
          sCtx.fillStyle =
            v < 0.28
              ? '#fde047'
              : v < 0.52
                ? '#fb923c'
                : v < 0.74
                  ? '#ea580c'
                  : v < 0.90
                    ? '#dc2626'
                    : '#991b1b';
          sCtx.fillRect(cx + dx, cy + dy, 1, 1);
        }
      }

      // Incandescent scarlet-orange chromosphere rim
      helpers.drawPixelRing(sCtx, cx, cy, starTexR + 1, starTexR + 1, Math.max(1, s), '#fb923c', 0, 0, Math.PI * 2);
    }
  );

  helpers.drawSpriteSmooth(
    ctx,
    redGiantSprite,
    starCx - (starSpriteSz * px) * 0.5,
    starCy - (starSpriteSz * px) * 0.5,
    px
  );

  // 3. Slow Organic Stellar Convection Upwellings & Dark Magnetic Starspots across the close star
  for (let cell = 0; cell < 28; cell++) {
    const angle = cell * 1.37 + Math.sin(t * 0.22 + cell * 0.7) * 0.28;
    const distFrac = 0.14 + ((cell * 41) % 74) / 100;
    const cx = Math.round((starCx + Math.cos(angle) * starScreenR * distFrac) / px) * px;
    const cy = Math.round((starCy + Math.sin(angle) * starScreenR * distFrac) / px) * px;
    ctx.fillStyle =
      cell % 4 === 0
        ? '#7f1d1d'
        : cell % 3 === 0
          ? '#fde047'
          : cell % 2 === 0
            ? '#fb923c'
            : '#dc2626';
    ctx.fillRect(cx - px * s, cy, px * 3 * s, px * 2 * s);
  }

  // 4. Signature Animation (Between Star & Foreground Dyson Rings): Colossal Red-Giant Prominence
  if (sig.active) {
    const p = sig.progress;
    const promAngle = -Math.PI * 0.22;
    const maxOut = starScreenR * 0.48 * Math.sin(Math.min(1, p * 1.2) * Math.PI);

    for (let arm = 0; arm < 3; arm++) {
      const steps = 36;
      for (let i = 0; i <= steps; i++) {
        const u = i / steps;
        if (u > Math.min(1, p * 1.4)) break;
        const theta =
          promAngle +
          (u - 0.3) * (0.46 + arm * 0.12) +
          Math.sin(u * Math.PI * 2 + t * 0.8) * 0.08;
        const rOut = starScreenR * 0.96 + Math.sin(u * Math.PI * 0.92) * maxOut * (1 - arm * 0.14);
        const pxX = Math.round((starCx + Math.cos(theta) * rOut) / px) * px;
        const pxY = Math.round((starCy + Math.sin(theta) * rOut) / px) * px;
        ctx.fillStyle = '#dc2626';
        ctx.fillRect(pxX - px * s, pxY - px * s, px * 3 * s, px * 3 * s);
        ctx.fillStyle = u < 0.35 ? '#fef08a' : '#fb923c';
        ctx.fillRect(pxX, pxY, px * 2 * s, px * 2 * s);
      }
    }
  }

  // 5. Enormous Artificial Dyson Sphere Megastructure Framing & Crossing the Close Red Giant
  const innerRimColor = sig.active && sig.intensity > 0.35 ? '#fde047' : '#f97316';

  // Foreground Curved Dyson Meridian Truss Arcs (following spherical curvature with open equatorial window)
  const polarRibCount = 6;
  const shellR = starScreenR * 1.16;
  const latSteps = 72;
  for (let r = 0; r < polarRibCount; r++) {
    const ribPhase = (r / polarRibCount + t * 0.008 - camX * 0.00008) % 1;
    const lon = (ribPhase - 0.5) * Math.PI * 0.92;
    const ribThick = Math.max(px * 2 * s, Math.round(Math.cos(lon) * 5 * s) * px);

    for (let ls = 0; ls < latSteps; ls++) {
      const lat = -Math.PI * 0.49 + (ls / (latSteps - 1)) * Math.PI * 0.98;
      // Leave clean central equatorial window framing the Red Giant photosphere
      if (Math.abs(lat) < 0.24) continue;
      const arcX = Math.round((starCx + Math.sin(lon) * Math.cos(lat) * shellR) / px) * px;
      const arcY = Math.round((starCy + Math.sin(lat) * shellR) / px) * px;
      const stepH = Math.max(px * 2, Math.ceil((shellR * Math.PI) / 48 / px) * px);
      if (arcY + stepH < 0 || arcY > h) continue;

      ctx.fillStyle = '#090d16';
      ctx.fillRect(arcX - Math.round(ribThick * 0.5), arcY, ribThick, stepH);
      ctx.fillStyle = '#1e293b';
      ctx.fillRect(arcX - Math.round(ribThick * 0.5) + px * s, arcY, Math.max(px, ribThick - px * 2 * s), stepH);
      ctx.fillStyle = innerRimColor;
      ctx.fillRect(arcX - Math.round(ribThick * 0.5), arcY, px * s, stepH);
      ctx.fillRect(arcX + Math.round(ribThick * 0.5) - px * s, arcY, px * s, stepH);

      // Periodic structural truss node cross-bars along the meridian arc
      if (ls % 8 === 0) {
        ctx.fillStyle = '#334155';
        ctx.fillRect(arcX - Math.round(ribThick * 0.7), arcY, Math.round(ribThick * 1.4), px * s);
      }
    }
  }

  // Beveled Dyson Collector Panel Sprites travelling along two counter-rotating orbital tracks
  const panelW = 24 * s;
  const panelH = 10 * s;
  const panelSprite = helpers.getOrBuildPixelSprite(`dyson_collector_panel_v5_s${s}`, panelW, panelH, (sCtx, sw, sh) => {
    sCtx.fillStyle = '#090d16';
    sCtx.fillRect(0, 0, sw, sh);
    sCtx.fillStyle = '#1e293b';
    sCtx.fillRect(1 * s, 1 * s, sw - 2 * s, sh - 2 * s);
    // Solar-collector array sub-cells
    sCtx.fillStyle = '#0f172a';
    for (let x = 3 * s; x < sw - 4 * s; x += 5 * s) {
      sCtx.fillRect(x, 2 * s, 4 * s, sh - 4 * s);
    }
    // Star-heated orange top/bottom collector bevels
    sCtx.fillStyle = '#ea580c';
    sCtx.fillRect(0, 0, sw, 1 * s);
    sCtx.fillRect(0, sh - 1 * s, sw, 1 * s);
    // Glowing energy core node
    sCtx.fillStyle = '#fb923c';
    sCtx.fillRect(2 * s, 4 * s, sw - 4 * s, 2 * s);
    sCtx.fillStyle = '#fef08a';
    sCtx.fillRect(10 * s, 4 * s, 4 * s, 2 * s);
  });

  const rings = [
    { yFrac: 0.35, tiltY: 0.14, speed: 18, gapMod: 3 },
    { yFrac: 0.63, tiltY: -0.12, speed: -24, gapMod: 4 },
  ];

  for (let rIdx = 0; rIdx < rings.length; rIdx++) {
    const ring = rings[rIdx];
    const span = w + 180;
    const panelScreenW = panelW * px;
    const segCount = Math.max(7, Math.ceil(span / (panelScreenW + px * 8 * s)));

    // Continuous curved orbital guide rail across the star
    for (let gx = 0; gx < pw; gx += 2) {
      const screenX = gx * px;
      const normX = (screenX - w * 0.5) / (w * 0.5);
      const railY = Math.round((h * ring.yFrac + (normX * normX - 0.3) * h * ring.tiltY + 4 * s * px) / px) * px;
      ctx.fillStyle = '#1e293b';
      ctx.fillRect(screenX, railY, px * 2, px * 2 * s);
      ctx.fillStyle = innerRimColor;
      ctx.fillRect(screenX, railY, px * 2, px * s);
    }

    for (let segIdx = 0; segIdx < segCount; segIdx++) {
      if (segIdx % ring.gapMod === 0) continue;
      const rawX = helpers.wrapModFloat(
        segIdx * (span / segCount) + t * ring.speed - camX * (0.06 + rIdx * 0.04),
        span
      ) - 90;
      const normX = (rawX - w * 0.5) / (w * 0.5);
      const curveY = h * ring.yFrac + (normX * normX - 0.3) * h * ring.tiltY;
      helpers.drawSpriteSmooth(ctx, panelSprite, rawX, curveY, px);
    }

    // Track-mounted maintenance carriage travelling independently along the orbital ring
    const carriageX = helpers.wrapModFloat(t * (-ring.speed * 1.65) + rIdx * 190 - camX * 0.08, w);
    const cNormX = (carriageX - w * 0.5) / (w * 0.5);
    const carriageY = Math.round((h * ring.yFrac + (cNormX * cNormX - 0.3) * h * ring.tiltY - px * 3 * s) / px) * px;
    ctx.fillStyle = '#334155';
    ctx.fillRect(Math.round(carriageX / px) * px, carriageY, px * 6 * s, px * 3 * s);
    ctx.fillStyle = '#fde047';
    ctx.fillRect(Math.round(carriageX / px) * px + px * 2 * s, carriageY + px * s, px * 2 * s, px * s);
  }

  ctx.restore();
}
