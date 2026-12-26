/**
 * Modular Art-Directed Scenery Backdrop Renderers (Part 1: Concepts #1, #2, #4, #7, #13)
 * --------------------------------------------------------------------------------------
 * High-Bit Pixel-Art Resolution (1 logical texel = `px`, matching the 30x30 -> 60x60 world grid).
 * Each Shifter Orb scenery has its own composition, silhouette architecture, movement
 * language, continuous ambient animation, non-interchangeable signature environmental event,
 * and lighting/atmospheric behavior.
 */

export interface SceneryBackdropHelpers {
  resolveTexelScale: (w: number, h: number, overridePx?: number) => number;
  resolveArtScale: (w: number, h: number, px: number) => number;
  getOrBuildStaticLayer: (
    cacheSlot: string,
    stateKey: string,
    pw: number,
    ph: number,
    builder: (pCtx: CanvasRenderingContext2D, pw: number, ph: number) => void
  ) => HTMLCanvasElement | null;
  getOrBuildPixelSprite: (
    key: string,
    sw: number,
    sh: number,
    builder: (sCtx: CanvasRenderingContext2D, sw: number, sh: number) => void
  ) => HTMLCanvasElement | null;
  drawDitheredSkyBands: (
    pCtx: CanvasRenderingContext2D,
    pw: number,
    ph: number,
    palette: ReadonlyArray<string>,
    ditherRows?: number,
    maxY?: number
  ) => void;
  drawPixelDisc: (
    pCtx: CanvasRenderingContext2D,
    cx: number,
    cy: number,
    r: number,
    color: string,
    ditherEdge?: boolean
  ) => void;
  drawPixelRing: (
    pCtx: CanvasRenderingContext2D,
    cx: number,
    cy: number,
    rx: number,
    ry: number,
    thickness: number,
    color: string,
    tiltRad?: number,
    startAngle?: number,
    endAngle?: number,
    dither?: boolean
  ) => void;
  drawPixelLine: (
    pCtx: CanvasRenderingContext2D,
    x0: number,
    y0: number,
    x1: number,
    y1: number,
    color: string,
    thickness?: number,
    dither?: boolean
  ) => void;
  drawPixelMountainPeak: (
    pCtx: CanvasRenderingContext2D,
    peakX: number,
    peakY: number,
    baseY: number,
    leftSpan: number,
    rightSpan: number,
    litColor: string,
    midColor: string,
    shadowColor: string,
    ridgeHighlightColor?: string,
    snowCapRows?: number,
    seed?: number
  ) => void;
  drawHorizonMistBand: (
    pCtx: CanvasRenderingContext2D,
    sw: number,
    topY: number,
    height: number,
    color: string
  ) => void;
  drawConiferTreelineStrip: (
    sCtx: CanvasRenderingContext2D,
    sw: number,
    baseY: number,
    treeHeight: number,
    darkCol: string,
    midCol: string,
    litCol: string,
    seed?: number
  ) => void;
  getPixelCloudSprite: (
    variant: number,
    topCol: string,
    upperCol: string,
    midCol: string,
    shadowCol: string,
    scale?: number
  ) => HTMLCanvasElement | null;
  drawSpriteSmooth: (
    ctx: CanvasRenderingContext2D,
    sprite: HTMLCanvasElement | null,
    screenX: number,
    screenY: number,
    px: number
  ) => void;
  drawTiledStripSmooth: (
    ctx: CanvasRenderingContext2D,
    strip: HTMLCanvasElement | null,
    scrollScreenX: number,
    screenY: number,
    viewportW: number,
    px: number
  ) => void;
  wrapModFloat: (val: number, span: number) => number;
}

/**
 * Returns a smooth 0..1 envelope when `t` is inside the signature event window of `cycleSec`,
 * or 0 during normal ambient operation.
 */
export function computeSignatureEventEnvelope(
  t: number,
  cycleSec: number,
  durationSec: number,
  offsetSec: number,
  isPreview: boolean
): { active: boolean; progress: number; intensity: number } {
  const effCycle = isPreview ? Math.max(11, cycleSec * 0.52) : cycleSec;
  const effDur = isPreview ? Math.min(effCycle * 0.55, durationSec * 0.78) : durationSec;
  const localT = ((t + offsetSec) % effCycle + effCycle) % effCycle;
  if (localT > effDur) {
    return { active: false, progress: 0, intensity: 0 };
  }
  const progress = localT / Math.max(0.001, effDur);
  const intensity = Math.sin(progress * Math.PI);
  return { active: true, progress, intensity };
}

/**
 * Helper to draw a high-detail gnarled pixel-art tree with angled branches and 4-shade foliage clusters.
 */
function drawDetailedPixelTree(
  sCtx: CanvasRenderingContext2D,
  helpers: SceneryBackdropHelpers,
  trunkX: number,
  baseY: number,
  trunkH: number,
  trunkDark: string,
  trunkLit: string,
  foliage: { shadow: string; mid: string; bright: string; rim: string },
  scale = 1
) {
  const th = Math.round(trunkH * scale);
  const trunkW = Math.max(3, Math.round(3.6 * scale));
  const rootW = Math.max(5, Math.round(5.8 * scale));
  const rootH = Math.max(2, Math.round(2.5 * scale));
  const boughThick = Math.max(1, Math.round(1.6 * scale));

  // Gnarled multi-tone bark trunk & root flare
  sCtx.fillStyle = trunkDark;
  sCtx.fillRect(trunkX - Math.floor(trunkW * 0.5), baseY - th, trunkW, th);
  sCtx.fillRect(trunkX - Math.floor(rootW * 0.5), baseY - rootH, rootW, rootH);
  sCtx.fillStyle = trunkLit;
  sCtx.fillRect(trunkX - Math.floor(trunkW * 0.5), baseY - th, Math.max(1, Math.round(scale * 0.8)), th);

  // Angled primary boughs
  helpers.drawPixelLine(
    sCtx,
    trunkX,
    baseY - Math.round(th * 0.62),
    trunkX - Math.round(9 * scale),
    baseY - th - Math.round(2 * scale),
    trunkDark,
    boughThick
  );
  helpers.drawPixelLine(
    sCtx,
    trunkX,
    baseY - Math.round(th * 0.72),
    trunkX + Math.round(9 * scale),
    baseY - th - Math.round(3 * scale),
    trunkDark,
    boughThick
  );

  const clusters = [
    { dx: 0, dy: -th - Math.round(6 * scale), r: Math.round(9 * scale) },
    { dx: -Math.round(9 * scale), dy: -th - Math.round(2 * scale), r: Math.round(7 * scale) },
    { dx: Math.round(9 * scale), dy: -th - Math.round(3 * scale), r: Math.round(7 * scale) },
    { dx: -Math.round(5 * scale), dy: -th - Math.round(10 * scale), r: Math.round(6 * scale) },
    { dx: Math.round(5 * scale), dy: -th - Math.round(9 * scale), r: Math.round(6 * scale) },
  ];

  const shOff = Math.max(1, Math.round(1.6 * scale));
  for (const c of clusters) {
    helpers.drawPixelDisc(sCtx, trunkX + c.dx, baseY + c.dy + shOff, c.r, foliage.shadow, true);
  }
  for (const c of clusters) {
    helpers.drawPixelDisc(sCtx, trunkX + c.dx, baseY + c.dy, c.r, foliage.mid, true);
  }
  for (const c of clusters) {
    helpers.drawPixelDisc(
      sCtx,
      trunkX + c.dx - Math.max(1, Math.round(scale * 0.8)),
      baseY + c.dy - Math.max(1, Math.round(scale * 0.8)),
      Math.max(2, Math.round(c.r * 0.7)),
      foliage.bright,
      true
    );
  }
  for (const c of clusters) {
    helpers.drawPixelDisc(
      sCtx,
      trunkX + c.dx - Math.max(1, Math.round(scale)),
      baseY + c.dy - Math.max(1, Math.round(1.6 * scale)),
      Math.max(1, Math.round(c.r * 0.38)),
      foliage.rim
    );
  }
}

// ============================================================================
// #1 AURORA HORIZON (HIGH-BIT PIXEL ART + 1-TEXEL FLUID AURORA CURTAINS)
// ============================================================================
export function drawAuroraHorizonBackdrop(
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

  // 1. Spacious 9-Band Dithered Deep Arctic Midnight Sky
  const skyLayer = helpers.getOrBuildStaticLayer('aurora_horizon_sky', 'v5', pw, ph, (pCtx, cw, ch) => {
    helpers.drawDitheredSkyBands(
      pCtx,
      cw,
      ch,
      [
        '#01040d',
        '#020817',
        '#040f24',
        '#061733',
        '#092044',
        '#0d2a56',
        '#113569',
        '#16417c',
        '#1b4e8f',
      ],
      12
    );
    // Crisp high-latitude starfield & dithered polar glow
    helpers.drawPixelDisc(pCtx, cw * 0.28, ch * 0.24, Math.round(Math.min(cw, ch) * 0.22), '#0a2647', true);
    helpers.drawPixelDisc(pCtx, cw * 0.72, ch * 0.20, Math.round(Math.min(cw, ch) * 0.24), '#171547', true);
    helpers.drawHorizonMistBand(pCtx, cw, Math.round(ch * 0.62), Math.max(8, Math.round(ch * 0.16)), '#1e4e79');
    for (let i = 0; i < 108; i++) {
      const sx = (i * 173 + 19) % cw;
      const sy = (i * 97 + 11) % Math.max(1, Math.floor(ch * 0.64));
      pCtx.fillStyle = i % 5 === 0 ? '#67e8f9' : i % 3 === 0 ? '#e0f2fe' : '#94a3b8';
      const sz = i % 19 === 0 && s > 1 ? 2 : 1;
      pCtx.fillRect(sx, sy, sz, sz);
    }
  });

  ctx.save();
  ctx.imageSmoothingEnabled = false;
  if (skyLayer) {
    ctx.drawImage(skyLayer, 0, 0, pw, ph, 0, 0, w, h);
  }

  const parFarX = camX * 0.04;
  const parMidX = camX * 0.085;
  const parScreenY = Math.max(-10, Math.min(10, camY * 0.02));

  // Signature Event: Grand Sweeping Horizon Aurora Wave
  const sig = computeSignatureEventEnvelope(t, 24, 8.2, 4.0, isPreview);

  // 2. Crisp 1-Texel (px) Multi-Curtain Flowing Aurora Ribbons
  const curtains = [
    {
      baseYFrac: 0.19,
      heightFrac: 0.21,
      speedX: 0.48,
      freq1: 0.026 / s,
      freq2: 0.064 / s,
      foldSpeed: 0.72,
      veilCol: 'rgba(139, 92, 246, 0.22)',
      upperCol: 'rgba(56, 189, 248, 0.30)',
      coreCol: 'rgba(16, 185, 129, 0.42)',
      hemCol: '#34d399',
      tipCol: '#a7f3d0',
    },
    {
      baseYFrac: 0.29,
      heightFrac: 0.24,
      speedX: -0.64,
      freq1: 0.035 / s,
      freq2: 0.082 / s,
      foldSpeed: 0.96,
      veilCol: 'rgba(168, 85, 247, 0.24)',
      upperCol: 'rgba(45, 212, 191, 0.36)',
      coreCol: 'rgba(52, 211, 153, 0.48)',
      hemCol: '#6ee7b7',
      tipCol: '#ecfdf5',
    },
    {
      baseYFrac: 0.39,
      heightFrac: 0.18,
      speedX: 0.82,
      freq1: 0.043 / s,
      freq2: 0.104 / s,
      foldSpeed: 1.18,
      veilCol: 'rgba(99, 102, 241, 0.20)',
      upperCol: 'rgba(34, 211, 238, 0.32)',
      coreCol: 'rgba(16, 185, 129, 0.42)',
      hemCol: '#34d399',
      tipCol: '#d1fae5',
    },
  ];

  for (let cIdx = 0; cIdx < curtains.length; cIdx++) {
    const c = curtains[cIdx];
    for (let tx = 0; tx < pw; tx++) {
      const xFrac = tx / pw;
      const worldPhaseX = tx + (camX / px) * 0.04 * (cIdx + 1);
      const wave1 = Math.sin(worldPhaseX * c.freq1 + t * c.speedX);
      const wave2 = Math.cos(worldPhaseX * c.freq2 - t * c.foldSpeed);
      const fold = Math.sin(xFrac * Math.PI * 4 + t * 0.55 + cIdx * 1.7);
      const localLuma = 0.5 + 0.5 * Math.sin(worldPhaseX * (0.045 / s) + t * (0.75 + cIdx * 0.25));
      if (localLuma < 0.2) continue;

      const screenX = tx * px;
      const yOffsetTex = Math.round((wave1 * 0.055 + wave2 * 0.032 + fold * 0.024) * ph);
      const topTex = Math.round(ph * c.baseYFrac) + yOffsetTex;
      const rayJitter = (((Math.floor(tx / s) * 17 + cIdx * 7) % 5) - 2) * s;
      const curtainTexH = Math.max(
        5 * s,
        Math.round(ph * c.heightFrac * (0.68 + 0.4 * localLuma + (sig.active ? sig.intensity * 0.26 : 0))) + rayJitter
      );

      // Dithered vertical filament gaps so curtains read as fine luminous rays
      if (((Math.floor(tx / s)) & 1) === 1 && localLuma < 0.42) continue;

      const screenTop = topTex * px;
      const hVeil = Math.max(px, Math.round(curtainTexH * 0.32) * px);
      const hUpper = Math.max(px, Math.round(curtainTexH * 0.30) * px);
      const hCore = Math.max(px, Math.round(curtainTexH * 0.26) * px);

      ctx.fillStyle = c.veilCol;
      ctx.fillRect(screenX, screenTop, px, hVeil);
      ctx.fillStyle = c.upperCol;
      ctx.fillRect(screenX, screenTop + hVeil, px, hUpper);
      ctx.fillStyle = c.coreCol;
      ctx.fillRect(screenX, screenTop + hVeil + hUpper, px, hCore);

      // Crisp luminous lower aurora hem & specular tip
      const hemY = screenTop + hVeil + hUpper + hCore;
      ctx.fillStyle = c.hemCol;
      ctx.fillRect(screenX, hemY, px, px * Math.max(2, Math.round(1.6 * s)));
      if ((Math.floor(tx / s) + Math.floor(t * 6)) % 3 === 0) {
        ctx.fillStyle = c.tipCol;
        ctx.fillRect(screenX, hemY + px * s, px, px * s);
      }
    }
  }

  // 3. Signature Animation: Sweeping Horizon Aurora Wave (1-texel crisp high-bit wave)
  if (sig.active) {
    const waveCenterFrac = -0.12 + sig.progress * 1.24;
    for (let tx = 0; tx < pw; tx++) {
      const xFrac = tx / pw;
      const distFromWave = Math.abs(xFrac - waveCenterFrac);
      const waveBell = Math.max(0, 1 - distFromWave * 2.2);
      if (waveBell <= 0.03) continue;

      const alpha = waveBell * sig.intensity;
      const screenX = tx * px;
      const rippleTex = Math.round(Math.sin(xFrac * 16 - sig.progress * 10) * (ph * 0.045));
      const sweepTop = (Math.round(ph * 0.16) + rippleTex) * px;
      const sweepTexH = Math.max(6 * s, Math.round(ph * (0.28 + 0.14 * waveBell)));

      ctx.fillStyle = `rgba(192, 132, 252, ${(alpha * 0.38).toFixed(3)})`;
      ctx.fillRect(screenX, sweepTop, px, Math.round(sweepTexH * 0.34) * px);
      ctx.fillStyle = `rgba(52, 211, 153, ${(alpha * 0.58).toFixed(3)})`;
      ctx.fillRect(
        screenX,
        sweepTop + Math.round(sweepTexH * 0.34) * px,
        px,
        Math.round(sweepTexH * 0.44) * px
      );
      ctx.fillStyle = `rgba(167, 243, 208, ${(alpha * 0.82).toFixed(3)})`;
      ctx.fillRect(
        screenX,
        sweepTop + Math.round(sweepTexH * 0.78) * px,
        px,
        Math.max(px * 2, Math.round(sweepTexH * 0.22) * px)
      );
    }
  }

  // 4. Organic Faceted Arctic Mountain Ranges & Boreal Spruce Silhouettes
  const farW = 260 * s;
  const farH = Math.max(20, Math.round(ph * 0.44));
  const farArcticRidge = helpers.getOrBuildPixelSprite(`aurora_far_ridge_v5_s${s}`, farW, farH, (sCtx, sw, sh) => {
    helpers.drawPixelMountainPeak(
      sCtx,
      Math.round(sw * 0.17),
      Math.round(sh * 0.18),
      sh,
      Math.round(sw * 0.18),
      Math.round(sw * 0.20),
      '#163b61',
      '#0f2947',
      '#08182e',
      '#5eead4',
      Math.round(sh * 0.26),
      11
    );
    helpers.drawPixelMountainPeak(
      sCtx,
      Math.round(sw * 0.51),
      Math.round(sh * 0.07),
      sh,
      Math.round(sw * 0.22),
      Math.round(sw * 0.21),
      '#1d4b78',
      '#133457',
      '#0a1e36',
      '#a7f3d0',
      Math.round(sh * 0.30),
      23
    );
    helpers.drawPixelMountainPeak(
      sCtx,
      Math.round(sw * 0.82),
      Math.round(sh * 0.22),
      sh,
      Math.round(sw * 0.18),
      Math.round(sw * 0.18),
      '#163b61',
      '#0f2947',
      '#08182e',
      '#67e8f9',
      Math.round(sh * 0.24),
      37
    );
    helpers.drawHorizonMistBand(sCtx, sw, sh - Math.max(5, Math.round(sh * 0.24)), Math.max(5, Math.round(sh * 0.24)), '#1b4e8f');
  });

  const nearW = 240 * s;
  const nearH = Math.max(16, Math.round(ph * 0.33));
  const nearArcticRidge = helpers.getOrBuildPixelSprite(`aurora_near_ridge_v5_s${s}`, nearW, nearH, (sCtx, sw, sh) => {
    helpers.drawPixelMountainPeak(
      sCtx,
      Math.round(sw * 0.17),
      Math.round(sh * 0.19),
      sh,
      Math.round(sw * 0.19),
      Math.round(sw * 0.20),
      '#0f2947',
      '#0a1d33',
      '#050f1e',
      '#34d399',
      Math.round(sh * 0.18),
      41
    );
    helpers.drawPixelMountainPeak(
      sCtx,
      Math.round(sw * 0.53),
      Math.round(sh * 0.06),
      sh,
      Math.round(sw * 0.23),
      Math.round(sw * 0.22),
      '#123154',
      '#0c223d',
      '#061224',
      '#5eead4',
      Math.round(sh * 0.22),
      53
    );
    helpers.drawPixelMountainPeak(
      sCtx,
      Math.round(sw * 0.85),
      Math.round(sh * 0.26),
      sh,
      Math.round(sw * 0.17),
      Math.round(sw * 0.17),
      '#0f2947',
      '#0a1d33',
      '#050f1e',
      '#38bdf8',
      Math.round(sh * 0.16),
      67
    );
    // Subtle dark boreal spruce treeline grounding the arctic ridge
    helpers.drawConiferTreelineStrip(
      sCtx,
      sw,
      sh,
      Math.max(4, Math.round(sh * 0.15)),
      '#02060f',
      '#061224',
      '#114357',
      19
    );
  });

  helpers.drawTiledStripSmooth(ctx, farArcticRidge, parFarX, h - farH * px - parScreenY * 0.5, w, px);
  helpers.drawTiledStripSmooth(ctx, nearArcticRidge, parMidX, h - nearH * px - parScreenY, w, px);

  // Shimmering aurora reflection bars along the frozen arctic ridge crests during Signature Wave
  if (sig.active) {
    for (let r = 0; r < 8; r++) {
      const rx = helpers.wrapModFloat(r * (w / 7) - parMidX, w);
      const ry = Math.round(h - nearH * px * (0.35 + (r % 3) * 0.15));
      ctx.fillStyle = r % 2 === 0 ? 'rgba(52, 211, 153, 0.35)' : 'rgba(167, 243, 208, 0.30)';
      ctx.fillRect(Math.round(rx), ry, px * 10 * s, px * s);
    }
  }

  // Restrained secondary snowfall (16 crisp flakes)
  ctx.fillStyle = '#e0f2fe';
  for (let sn = 0; sn < 16; sn++) {
    const sx = helpers.wrapModFloat((((sn * 193 + 31) % 997) / 997) * w + t * 8 - parMidX, w);
    const sy = helpers.wrapModFloat((((sn * 131 + 17) % 997) / 997) * h + t * (14 + (sn % 3) * 4), h);
    const fsz = sn % 3 === 0 ? px * s : px;
    ctx.fillRect(Math.round(sx), Math.round(sy), fsz, fsz);
  }

  ctx.restore();
}

// ============================================================================
// #2 SOLAR FLARE (HIGH-BIT SCANLINE SOLAR PHOTOSPHERE & PLASMA PROMINENCE)
// ============================================================================
export function drawSolarFlareBackdrop(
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

  const sig = computeSignatureEventEnvelope(t, 25, 8.0, 3.2, isPreview);

  // 1. 9-Band Dithered Inferno-Gold Celestial Sky
  const skyLayer = helpers.getOrBuildStaticLayer('solar_flare_sky', 'v5', pw, ph, (pCtx, cw, ch) => {
    helpers.drawDitheredSkyBands(
      pCtx,
      cw,
      ch,
      [
        '#120201',
        '#240502',
        '#3d0a04',
        '#5c1206',
        '#801d09',
        '#a82f0d',
        '#cf4812',
        '#ea6819',
        '#f58d25',
      ],
      12
    );
    helpers.drawHorizonMistBand(pCtx, cw, Math.round(ch * 0.72), Math.max(8, Math.round(ch * 0.14)), '#fb923c');
  });

  ctx.save();
  ctx.imageSmoothingEnabled = false;
  if (skyLayer) {
    ctx.drawImage(skyLayer, 0, 0, pw, ph, 0, 0, w, h);
  }

  const parSunX = Math.max(-22, Math.min(22, camX * 0.03));
  const parFarX = camX * 0.045;
  const parMidX = camX * 0.085;
  const parScreenY = Math.max(-10, Math.min(10, camY * 0.02));

  // 2. High-Bit Scanline-Shaded Blazing Star Sprite with Limb Darkening, Corona Rings & Granulation
  const sunR = Math.max(18, Math.round(Math.min(pw, ph) * 0.27));
  const sunSpriteSz = Math.round(sunR * 3.1);
  const sunSprite = helpers.getOrBuildPixelSprite(`solar_flare_star_v5_${sunR}_s${s}`, sunSpriteSz, sunSpriteSz, (sCtx, sw, sh) => {
    const cx = Math.round(sw * 0.5);
    const cy = Math.round(sh * 0.5);

    // Outer dithered corona layers
    helpers.drawPixelDisc(sCtx, cx, cy, Math.round(sunR * 1.44), '#7c2d12', true);
    helpers.drawPixelDisc(sCtx, cx, cy, Math.round(sunR * 1.24), '#c2410c', true);
    helpers.drawPixelDisc(sCtx, cx, cy, Math.round(sunR * 1.10), '#ea580c', true);

    // Spherical scanline photosphere with radial limb darkening & Bayer granulation
    const r2 = sunR * sunR;
    for (let dy = -sunR; dy <= sunR; dy++) {
      const maxDx = Math.floor(Math.sqrt(r2 - dy * dy));
      for (let dx = -maxDx; dx <= maxDx; dx++) {
        const distFrac = Math.sqrt(dx * dx + dy * dy) / sunR;
        const gx = Math.floor(dx / s);
        const gy = Math.floor(dy / s);
        const grain = ((gx * 7 + gy * 13) & 3) * 0.038;
        const v = distFrac + grain;
        sCtx.fillStyle =
          v < 0.34
            ? '#fffbeb'
            : v < 0.62
              ? '#fef08a'
              : v < 0.82
                ? '#fbbf24'
                : v < 0.94
                  ? '#f97316'
                  : '#ea580c';
        sCtx.fillRect(cx + dx, cy + dy, 1, 1);
      }
    }

    // Incandescent chromosphere ring
    helpers.drawPixelRing(sCtx, cx, cy, sunR + 1, sunR + 1, Math.max(1, s), '#fef08a', 0, 0, Math.PI * 2);
    helpers.drawPixelRing(sCtx, cx, cy, sunR + 2 + s, sunR + 2 + s, 1, '#fb923c', 0, 0, Math.PI * 2, true);
  });

  const sunScreenCx = Math.round(w * 0.55 - parSunX);
  const sunScreenCy = Math.round(h * 0.42 - parScreenY * 0.4);
  const sunScreenR = sunR * px;

  helpers.drawSpriteSmooth(
    ctx,
    sunSprite,
    sunScreenCx - (sunSpriteSz * px) * 0.5,
    sunScreenCy - (sunSpriteSz * px) * 0.5,
    px
  );

  // 3. Crisp Churning Surface Convection Granules & Independent Solar Bursts
  for (let g = 0; g < 32; g++) {
    const angle = g * 1.37 + Math.sin(t * 0.6 + g) * 0.32;
    const radialFrac = 0.16 + ((g * 37) % 72) / 100 + Math.cos(t * 0.85 + g * 0.9) * 0.05;
    const gx = Math.round((sunScreenCx + Math.cos(angle) * sunScreenR * radialFrac) / px) * px;
    const gy = Math.round((sunScreenCy + Math.sin(angle) * sunScreenR * radialFrac) / px) * px;
    ctx.fillStyle = g % 4 === 0 ? '#c2410c' : g % 2 === 0 ? '#fde047' : '#ffffff';
    ctx.fillRect(gx, gy, px * 2 * s, px * s);
  }

  // Independent surface flare star-cross bursts appearing & fading
  for (let b = 0; b < 5; b++) {
    const burstCycle = (t * (0.75 + b * 0.19) + b * 1.7) % 3.2;
    if (burstCycle < 1.1) {
      const bAngle = b * 1.25 + 0.4;
      const bDist = sunScreenR * (0.45 + (b % 3) * 0.16);
      const bx = Math.round((sunScreenCx + Math.cos(bAngle) * bDist) / px) * px;
      const by = Math.round((sunScreenCy + Math.sin(bAngle) * bDist) / px) * px;
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(bx - px * 2 * s, by, px * 5 * s, px * s);
      ctx.fillRect(bx, by - px * 2 * s, px * s, px * 5 * s);
    }
  }

  // 4. Ambient Plasma Arcs rising & retracting along the solar limb
  for (let a = 0; a < 4; a++) {
    const arcLocal = (t * (0.48 + a * 0.11) + a * 2.1) % 4.0;
    if (arcLocal < 2.4) {
      const arcPhase = arcLocal / 2.4;
      const arcEnv = Math.sin(arcPhase * Math.PI);
      const baseAngle = -Math.PI * 0.78 + a * 1.15;
      const arcSpan = 0.26;
      const maxLift = sunScreenR * (0.16 + (a % 2) * 0.08) * arcEnv;
      const steps = 26;
      for (let stp = 0; stp <= steps; stp++) {
        const u = stp / steps;
        const theta = baseAngle + (u - 0.5) * arcSpan;
        const lift = Math.sin(u * Math.PI) * maxLift;
        const rx = Math.round((sunScreenCx + Math.cos(theta) * (sunScreenR + lift)) / px) * px;
        const ry = Math.round((sunScreenCy + Math.sin(theta) * (sunScreenR + lift)) / px) * px;
        ctx.fillStyle = u > 0.25 && u < 0.75 ? '#fef08a' : '#fb923c';
        ctx.fillRect(rx, ry, px * 2 * s, px * s);
        if (u > 0.35 && u < 0.65) {
          ctx.fillStyle = '#ffffff';
          ctx.fillRect(rx, ry, px * s, px * s);
        }
      }
    }
  }

  // 5. Signature Animation: Major Curling Solar Prominence Eruption & 4-Stream Plasma Breakup
  if (sig.active) {
    const p = sig.progress;
    const eruptBaseAngle = -Math.PI * 0.74;
    const reach = sunScreenR * (0.64 * Math.sin(Math.min(1, p * 1.25) * Math.PI));

    const streams = [-0.18, -0.04, 0.12, 0.28];
    for (let st = 0; st < streams.length; st++) {
      const streamSpread = streams[st] * Math.max(0, (p - 0.22) * 1.45);
      const segs = 38;
      for (let i = 0; i <= segs; i++) {
        const u = i / segs;
        if (u > Math.min(1, p * 1.45)) break;
        if (p > 0.72 && (i + st) % 3 === 0) continue;

        const curlAngle = eruptBaseAngle + u * (0.54 + streamSpread) + Math.sin(u * Math.PI * 1.5) * 0.12;
        const radialOut = sunScreenR + Math.sin(u * Math.PI * 0.88) * reach * (1 - st * 0.08);
        const pxX = Math.round((sunScreenCx + Math.cos(curlAngle) * radialOut) / px) * px;
        const pxY = Math.round((sunScreenCy + Math.sin(curlAngle) * radialOut) / px) * px;

        ctx.fillStyle = '#f97316';
        ctx.fillRect(pxX - px * s, pxY - px * s, px * 3 * s, px * 3 * s);
        ctx.fillStyle = u < 0.45 ? '#ffffff' : '#fde047';
        ctx.fillRect(pxX, pxY, px * (u < 0.5 ? 2 : 1) * s, px * (u < 0.5 ? 2 : 1) * s);
      }
    }
  }

  // 6. Organic Scorched Basalt Horizon Silhouette
  const farW = 240 * s;
  const farHorizonH = Math.max(16, Math.round(ph * 0.28));
  const farScorchedRidge = helpers.getOrBuildPixelSprite(`solar_far_ridge_v5_s${s}`, farW, farHorizonH, (sCtx, sw, sh) => {
    helpers.drawPixelMountainPeak(sCtx, Math.round(sw * 0.19), Math.round(sh * 0.22), sh, Math.round(sw * 0.20), Math.round(sw * 0.21), '#451a03', '#290d02', '#170601', '#fb923c', 0, 13);
    helpers.drawPixelMountainPeak(sCtx, Math.round(sw * 0.55), Math.round(sh * 0.08), sh, Math.round(sw * 0.22), Math.round(sw * 0.22), '#5c1f04', '#361102', '#1c0701', '#fde047', 0, 29);
    helpers.drawPixelMountainPeak(sCtx, Math.round(sw * 0.86), Math.round(sh * 0.28), sh, Math.round(sw * 0.17), Math.round(sw * 0.16), '#451a03', '#290d02', '#170601', '#fb923c', 0, 43);
  });

  const nearW = 220 * s;
  const nearHorizonH = Math.max(12, Math.round(ph * 0.19));
  const nearScorchedRidge = helpers.getOrBuildPixelSprite(`solar_near_ridge_v5_s${s}`, nearW, nearHorizonH, (sCtx, sw, sh) => {
    helpers.drawPixelMountainPeak(sCtx, Math.round(sw * 0.18), Math.round(sh * 0.20), sh, Math.round(sw * 0.21), Math.round(sw * 0.21), '#260b01', '#180601', '#0c0300', '#f97316', 0, 57);
    helpers.drawPixelMountainPeak(sCtx, Math.round(sw * 0.54), Math.round(sh * 0.09), sh, Math.round(sw * 0.24), Math.round(sw * 0.24), '#2e0d02', '#1c0701', '#0d0300', '#fbbf24', 0, 71);
    helpers.drawPixelMountainPeak(sCtx, Math.round(sw * 0.87), Math.round(sh * 0.28), sh, Math.round(sw * 0.17), Math.round(sw * 0.17), '#260b01', '#180601', '#0c0300', '#f97316', 0, 83);
  });

  helpers.drawTiledStripSmooth(ctx, farScorchedRidge, parFarX, h - farHorizonH * px - parScreenY * 0.5, w, px);
  helpers.drawTiledStripSmooth(ctx, nearScorchedRidge, parMidX, h - nearHorizonH * px - parScreenY, w, px);

  ctx.restore();
}

// ============================================================================
// #4 NEBULA DRIFT (HIGH-BIT MULTI-PLANE DITHERED COSMIC GAS & FILAMENTS)
// ============================================================================
export function drawNebulaDriftBackdrop(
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

  // 1. 8-Band Deep-Space Dark Void & Dithered Star-Cluster Pockets
  const voidLayer = helpers.getOrBuildStaticLayer('nebula_drift_void', 'v5', pw, ph, (pCtx, cw, ch) => {
    helpers.drawDitheredSkyBands(
      pCtx,
      cw,
      ch,
      ['#010106', '#03020d', '#060417', '#090722', '#0b082b', '#08051e', '#040311', '#020108'],
      12
    );
    // Asymmetric cosmic dust glow pockets leaving open deep-space contrast
    helpers.drawPixelDisc(pCtx, cw * 0.22, ch * 0.34, Math.round(Math.min(cw, ch) * 0.24), '#1a0b3b', true);
    helpers.drawPixelDisc(pCtx, cw * 0.76, ch * 0.62, Math.round(Math.min(cw, ch) * 0.22), '#0b223d', true);
    for (let i = 0; i < 118; i++) {
      const sx = (i * 199 + 29) % cw;
      const sy = (i * 113 + 17) % ch;
      pCtx.fillStyle = i % 7 === 0 ? '#67e8f9' : i % 4 === 0 ? '#f0abfc' : '#e2e8f0';
      const sz = i % 23 === 0 && s > 1 ? 2 : 1;
      pCtx.fillRect(sx, sy, sz, sz);
    }
  });

  ctx.save();
  ctx.imageSmoothingEnabled = false;
  if (voidLayer) {
    ctx.drawImage(voidLayer, 0, 0, pw, ph, 0, 0, w, h);
  }

  const parScreenY = Math.max(-10, Math.min(10, camY * 0.02));

  // 2. Sculpted Asymmetric Organic Cosmic Nebula Clouds (No Rigid UFO Bars or Dotted Beads)
  const farNebulaCloud = helpers.getOrBuildPixelSprite(`nebula_far_mass_v6_s${s}`, 114 * s, 54 * s, (sCtx) => {
    helpers.drawPixelDisc(sCtx, 28 * s, 32 * s, 16 * s, '#1e1b4b', true);
    helpers.drawPixelDisc(sCtx, 48 * s, 22 * s, 19 * s, '#2e1065', true);
    helpers.drawPixelDisc(sCtx, 74 * s, 28 * s, 17 * s, '#3b0764', true);
    helpers.drawPixelDisc(sCtx, 92 * s, 20 * s, 11 * s, '#2e1065', true);
    helpers.drawPixelDisc(sCtx, 52 * s, 24 * s, 12 * s, '#581c87', true);
    helpers.drawPixelDisc(sCtx, 68 * s, 31 * s, 9 * s, '#6b21a8', true);
    // Smooth continuous curved plasma tendril through the core
    for (let k = 0; k < 46; k++) {
      const u = k / 45;
      const fx = Math.round((20 + u * 74) * s);
      const fy = Math.round((31 - Math.sin(u * Math.PI * 1.4) * 11) * s);
      helpers.drawPixelDisc(sCtx, fx, fy, Math.max(1, Math.round((2.6 - Math.abs(u - 0.5) * 1.8) * s)), '#7e22ce', true);
    }
    helpers.drawPixelDisc(sCtx, 54 * s, 21 * s, 4 * s, '#c084fc', true);
  });

  const midMagentaCloud = helpers.getOrBuildPixelSprite(`nebula_mid_magenta_v6_s${s}`, 102 * s, 52 * s, (sCtx) => {
    // Sweeping billowing cosmic pillars & dust voids
    helpers.drawPixelDisc(sCtx, 24 * s, 31 * s, 14 * s, '#4a044e', true);
    helpers.drawPixelDisc(sCtx, 44 * s, 21 * s, 16 * s, '#701a75', true);
    helpers.drawPixelDisc(sCtx, 64 * s, 27 * s, 15 * s, '#86198f', true);
    helpers.drawPixelDisc(sCtx, 80 * s, 19 * s, 11 * s, '#581c87', true);
    // Sculpted luminous magenta core & dark dust lane pocket
    helpers.drawPixelDisc(sCtx, 46 * s, 22 * s, 10 * s, '#a21caf', true);
    helpers.drawPixelDisc(sCtx, 58 * s, 26 * s, 7 * s, '#d946ef', true);
    helpers.drawPixelDisc(sCtx, 36 * s, 28 * s, 5 * s, '#2e0238', true);
    // Continuous smooth glowing gas ribbon + newborn star knots
    for (let k = 0; k < 44; k++) {
      const u = k / 43;
      const fx = Math.round((22 + u * 56) * s);
      const fy = Math.round((26 - Math.sin(u * Math.PI * 1.1) * 7 - u * 4) * s);
      helpers.drawPixelDisc(sCtx, fx, fy, Math.max(1, Math.round(1.8 * s)), '#e879f9', true);
    }
    helpers.drawPixelDisc(sCtx, 46 * s, 20 * s, 2 * s, '#f5d0fe', true);
    sCtx.fillStyle = '#ffffff';
    sCtx.fillRect(46 * s, 19 * s, 2 * s, 1 * s);
    sCtx.fillRect(46 * s, 18 * s, 1 * s, 3 * s);
    sCtx.fillRect(62 * s, 25 * s, 1 * s, 1 * s);
  });

  const foreCyanCloud = helpers.getOrBuildPixelSprite(`nebula_fore_cyan_v6_s${s}`, 92 * s, 44 * s, (sCtx) => {
    helpers.drawPixelDisc(sCtx, 22 * s, 24 * s, 12 * s, '#083344', true);
    helpers.drawPixelDisc(sCtx, 40 * s, 18 * s, 14 * s, '#164e63', true);
    helpers.drawPixelDisc(sCtx, 60 * s, 22 * s, 13 * s, '#0e7490', true);
    helpers.drawPixelDisc(sCtx, 74 * s, 16 * s, 8 * s, '#155e75', true);
    helpers.drawPixelDisc(sCtx, 43 * s, 19 * s, 8 * s, '#06b6d4', true);
    helpers.drawPixelDisc(sCtx, 56 * s, 21 * s, 5 * s, '#67e8f9', true);
    // Dark absorption dust cleft
    helpers.drawPixelDisc(sCtx, 32 * s, 23 * s, 4 * s, '#041b24', true);
    for (let k = 0; k < 42; k++) {
      const u = k / 41;
      const fx = Math.round((20 + u * 52) * s);
      const fy = Math.round((23 - Math.cos(u * Math.PI) * 5) * s);
      helpers.drawPixelDisc(sCtx, fx, fy, Math.max(1, Math.round(1.4 * s)), '#67e8f9', true);
    }
    sCtx.fillStyle = '#ffffff';
    sCtx.fillRect(44 * s, 17 * s, 2 * s, 1 * s);
    sCtx.fillRect(44 * s, 16 * s, 1 * s, 3 * s);
  });

  const spanW = w + 260;

  // Plane 1: Far violet nebula masses
  for (let i = 0; i < 4; i++) {
    const x = helpers.wrapModFloat(i * (spanW / 4) + t * 2.4 - camX * 0.03, spanW) - 130;
    const y = h * (0.10 + (i % 2) * 0.34) + Math.sin(t * 0.22 + i * 1.7) * (h * 0.04) - parScreenY * 0.3;
    helpers.drawSpriteSmooth(ctx, farNebulaCloud, x, y, px);
  }

  // 3. Signature Animation: Internal Volumetric Nebula Brightening & Dithered Filament Expansion
  const sig = computeSignatureEventEnvelope(t, 28, 9.5, 5.0, isPreview);
  if (sig.active) {
    const coreX = Math.round(w * 0.52 - helpers.wrapModFloat(camX * 0.04, w * 0.25) + w * 0.1);
    const coreY = Math.round(h * 0.42 - parScreenY * 0.4);
    const sigSprite = helpers.getOrBuildPixelSprite(`nebula_sig_core_v5_s${s}`, 104 * s, 68 * s, (sCtx, sw, sh) => {
      const cx = Math.round(sw * 0.5);
      const cy = Math.round(sh * 0.5);
      helpers.drawPixelDisc(sCtx, cx - 8 * s, cy + 3 * s, 24 * s, '#581c87', true);
      helpers.drawPixelDisc(sCtx, cx + 10 * s, cy - 2 * s, 22 * s, '#701a75', true);
      helpers.drawPixelDisc(sCtx, cx, cy, 20 * s, '#a21caf', true);
      helpers.drawPixelDisc(sCtx, cx - 3 * s, cy - 1 * s, 14 * s, '#e879f9', true);
      helpers.drawPixelDisc(sCtx, cx + 2 * s, cy + 1 * s, 9 * s, '#67e8f9', true);
      helpers.drawPixelDisc(sCtx, cx, cy, 5 * s, '#ffffff', true);
      helpers.drawPixelRing(sCtx, cx, cy, 24 * s, 11 * s, Math.max(1, 2 * s), '#f0abfc', -0.25, 0, Math.PI * 2, true);
    });

    ctx.save();
    ctx.globalAlpha = Math.min(0.92, sig.intensity * 0.92);
    helpers.drawSpriteSmooth(ctx, sigSprite, coreX - 52 * s * px, coreY - 34 * s * px, px);

    // Pixel-stepped internal gas filaments expanding outward from the illuminated core
    for (let f = 0; f < 8; f++) {
      const fAngle = f * 0.785 + sig.progress * 0.9;
      const reach = (16 + sig.intensity * 26) * s * px;
      for (let stp = 2; stp <= 12; stp++) {
        const u = stp / 12;
        const fx = Math.round((coreX + Math.cos(fAngle + u * 0.45) * reach * u) / px) * px;
        const fy = Math.round((coreY + Math.sin(fAngle + u * 0.45) * reach * u * 0.58) / px) * px;
        ctx.fillStyle = stp < 5 ? '#ffffff' : f % 2 === 0 ? '#67e8f9' : '#f0abfc';
        ctx.fillRect(fx, fy, px * 2 * s, px * s);
      }
    }
    ctx.restore();
  }

  // Plane 2: Mid magenta/orchid billowing nebula clouds
  for (let i = 0; i < 4; i++) {
    const x = helpers.wrapModFloat(i * (spanW / 4) + 90 - t * 4.2 - camX * 0.06, spanW) - 120;
    const y = h * (0.22 + ((i + 1) % 3) * 0.21) + Math.cos(t * 0.31 + i * 2.1) * (h * 0.05) - parScreenY * 0.6;
    helpers.drawSpriteSmooth(ctx, midMagentaCloud, x, y, px);
  }

  // Plane 3: Fore cyan & teal cosmic gas formations
  for (let i = 0; i < 3; i++) {
    const x = helpers.wrapModFloat(i * (spanW / 3) + 40 + t * 6.5 - camX * 0.095, spanW) - 110;
    const y = h * (0.16 + i * 0.26) + Math.sin(t * 0.38 + i * 2.4) * (h * 0.045) - parScreenY;
    helpers.drawSpriteSmooth(ctx, foreCyanCloud, x, y, px);
  }

  // Fine circulating luminous gas wisps
  for (let wIdx = 0; wIdx < 18; wIdx++) {
    const wx = Math.round(
      helpers.wrapModFloat(
        (((wIdx * 211 + 47) % 997) / 997) * w + Math.sin(t * 0.45 + wIdx) * 26 - camX * 0.07,
        w
      ) / px
    ) * px;
    const wy = Math.round(
      (h * (0.16 + ((wIdx * 73) % 68) / 100) + Math.cos(t * 0.35 + wIdx * 1.3) * 14) / px
    ) * px;
    ctx.fillStyle = wIdx % 3 === 0 ? '#67e8f9' : wIdx % 2 === 0 ? '#f0abfc' : '#c084fc';
    ctx.fillRect(wx, wy, px * 3 * s, px * s);
    ctx.fillRect(wx + px * s, wy - px * s, px * s, px * s);
  }

  ctx.restore();
}

// ============================================================================
// #7 FROZEN EXPANSE (FACETED GLACIER CLIFFS, ICE CALVING & POLAR SNOWFALL)
// ============================================================================
export function drawFrozenExpanseBackdrop(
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

  // 1. 8-Band Dithered Polar Sky
  const skyLayer = helpers.getOrBuildStaticLayer('frozen_expanse_sky', 'v5', pw, ph, (pCtx, cw, ch) => {
    helpers.drawDitheredSkyBands(
      pCtx,
      cw,
      ch,
      ['#102338', '#193452', '#25486e', '#35608a', '#4c7ca6', '#699bc2', '#8dbcdb', '#bae0f5'],
      12
    );
    helpers.drawHorizonMistBand(pCtx, cw, Math.round(ch * 0.68), Math.max(8, Math.round(ch * 0.14)), '#dff2fe');
  });

  ctx.save();
  ctx.imageSmoothingEnabled = false;
  if (skyLayer) {
    ctx.drawImage(skyLayer, 0, 0, pw, ph, 0, 0, w, h);
  }

  const parFarX = camX * 0.04;
  const parMidX = camX * 0.09;
  const parForeX = camX * 0.14;
  const parScreenY = Math.max(-10, Math.min(10, camY * 0.02));

  // Drifting sculpted polar overcast clouds
  const cloudSpan = w + 220;
  for (let c = 0; c < 4; c++) {
    const cloudSprite = helpers.getPixelCloudSprite(c, '#ffffff', '#e0f2fe', '#93c5fd', '#477ba6', s);
    const cx = helpers.wrapModFloat(c * (cloudSpan / 4) + t * (7 + c * 2) - parFarX * 0.4, cloudSpan) - 110;
    const cy = h * (0.09 + (c % 2) * 0.09);
    helpers.drawSpriteSmooth(ctx, cloudSprite, cx, cy, px);
  }

  // 2. Three High-Bit Grounded Polar & Sculpted Glacier Depth Planes
  const farW = 260 * s;
  const farMtnH = Math.max(24, Math.round(ph * 0.52));
  const farIcyMountains = helpers.getOrBuildPixelSprite(`frozen_far_mtns_v5_s${s}`, farW, farMtnH, (sCtx, sw, sh) => {
    helpers.drawPixelMountainPeak(
      sCtx,
      Math.round(sw * 0.18),
      Math.round(sh * 0.15),
      sh,
      Math.round(sw * 0.19),
      Math.round(sw * 0.20),
      '#477ba6',
      '#35628a',
      '#234564',
      '#f0f9ff',
      Math.round(sh * 0.36),
      17
    );
    helpers.drawPixelMountainPeak(
      sCtx,
      Math.round(sw * 0.52),
      Math.round(sh * 0.05),
      sh,
      Math.round(sw * 0.23),
      Math.round(sw * 0.22),
      '#5288b5',
      '#3d6e99',
      '#294f73',
      '#ffffff',
      Math.round(sh * 0.40),
      31
    );
    helpers.drawPixelMountainPeak(
      sCtx,
      Math.round(sw * 0.83),
      Math.round(sh * 0.19),
      sh,
      Math.round(sw * 0.18),
      Math.round(sw * 0.17),
      '#477ba6',
      '#35628a',
      '#234564',
      '#e0f2fe',
      Math.round(sh * 0.34),
      47
    );
    helpers.drawHorizonMistBand(sCtx, sw, sh - Math.max(4, Math.round(sh * 0.22)), Math.max(4, Math.round(sh * 0.22)), '#bae6fd');
  });

  const midW = 240 * s;
  const midGlacierH = Math.max(20, Math.round(ph * 0.38));
  const midGlacierCliffs = helpers.getOrBuildPixelSprite(`frozen_mid_glaciers_v6_s${s}`, midW, midGlacierH, (sCtx, sw, sh) => {
    const cliffs = [
      { x: 0, w: Math.round(sw * 0.25), topFrac: 0.20, lit: '#bae6fd', mid: '#38bdf8', dark: '#0369a1' },
      { x: Math.round(sw * 0.23), w: Math.round(sw * 0.28), topFrac: 0.09, lit: '#e0f2fe', mid: '#7dd3fc', dark: '#0284c7' },
      { x: Math.round(sw * 0.49), w: Math.round(sw * 0.25), topFrac: 0.24, lit: '#bae6fd', mid: '#38bdf8', dark: '#0369a1' },
      { x: Math.round(sw * 0.72), w: sw - Math.round(sw * 0.72), topFrac: 0.13, lit: '#e0f2fe', mid: '#7dd3fc', dark: '#0284c7' },
    ];
    for (let idx = 0; idx < cliffs.length; idx++) {
      const c = cliffs[idx];
      const baseTop = Math.round(sh * c.topFrac);
      const ridgeY = new Array<number>(c.w);
      for (let lx = 0; lx < c.w; lx++) {
        const u = lx / Math.max(1, c.w - 1);
        const shelfSlope = Math.round(u * 4 * s);
        const crag = Math.round(Math.sin(u * Math.PI * 3.5 + idx * 1.9) * 2.2 * s);
        const ly = Math.max(1, Math.min(sh - 5, baseTop + shelfSlope + crag));
        ridgeY[lx] = ly;
        const hCol = sh - ly;
        const f1 = Math.round(c.w * (0.36 + Math.sin(ly * 0.18 + idx) * 0.06));
        const f2 = Math.round(c.w * (0.72 + Math.cos(ly * 0.14 + idx) * 0.05));
        sCtx.fillStyle = lx < f1 ? c.lit : lx < f2 ? c.mid : c.dark;
        sCtx.fillRect(c.x + lx, ly, 1, hCol);
        const crustH = 2 * s + ((lx + idx) % 2);
        sCtx.fillStyle = '#ffffff';
        sCtx.fillRect(c.x + lx, ly, 1, Math.min(crustH, hCol));
      }
      const seamIdx = Math.round(c.w * 0.36);
      helpers.drawPixelLine(sCtx, c.x + seamIdx, ridgeY[seamIdx] + 2 * s, c.x + seamIdx - 3 * s, sh - 1, '#f0f9ff', Math.max(1, s));
      const crackIdx = Math.round(c.w * 0.72);
      helpers.drawPixelLine(sCtx, c.x + crackIdx, ridgeY[crackIdx] + 3 * s, c.x + crackIdx + 2 * s, sh - 1, '#075985', Math.max(1, s));
    }
  });

  const foreW = 220 * s;
  const foreIceH = Math.max(14, Math.round(ph * 0.22));
  const foreIceShelves = helpers.getOrBuildPixelSprite(`frozen_fore_shelves_v5_s${s}`, foreW, foreIceH, (sCtx, sw, sh) => {
    helpers.drawPixelMountainPeak(sCtx, Math.round(sw * 0.17), Math.round(sh * 0.18), sh, Math.round(sw * 0.20), Math.round(sw * 0.20), '#7dd3fc', '#0284c7', '#075985', '#ffffff', Math.max(3, 4 * s), 73);
    helpers.drawPixelMountainPeak(sCtx, Math.round(sw * 0.52), Math.round(sh * 0.08), sh, Math.round(sw * 0.24), Math.round(sw * 0.23), '#bae6fd', '#38bdf8', '#0369a1', '#ffffff', Math.max(4, 5 * s), 89);
    helpers.drawPixelMountainPeak(sCtx, Math.round(sw * 0.85), Math.round(sh * 0.22), sh, Math.round(sw * 0.18), Math.round(sw * 0.18), '#7dd3fc', '#0284c7', '#075985', '#ffffff', Math.max(3, 4 * s), 97);
  });

  helpers.drawTiledStripSmooth(ctx, farIcyMountains, parFarX, h - farMtnH * px - parScreenY * 0.4, w, px);
  helpers.drawTiledStripSmooth(ctx, midGlacierCliffs, parMidX, h - midGlacierH * px - parScreenY * 0.8, w, px);

  // Specular ice crystal glints along glacier edges
  for (let gl = 0; gl < 9; gl++) {
    const glintPulse = Math.sin(t * 1.8 + gl * 2.3);
    if (glintPulse > 0.65) {
      const gx = Math.round(helpers.wrapModFloat(gl * (w / 9) + 28 - parMidX, w) / px) * px;
      const gy = Math.round((h - midGlacierH * px * (0.55 + (gl % 3) * 0.12)) / px) * px;
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(gx - px * s, gy, px * 3 * s, px * s);
      ctx.fillRect(gx, gy - px * s, px * s, px * 3 * s);
    }
  }

  // 3. Signature Animation: Glacier Fracture, Heavy Ice Calving & Settling Pixel Ice-Dust Plume
  const sig = computeSignatureEventEnvelope(t, 25, 7.6, 2.5, isPreview);
  if (sig.active) {
    const cliffX = Math.round(helpers.wrapModFloat(w * 0.62 - parMidX, w) / px) * px;
    const cliffTopY = Math.round((h - midGlacierH * px * 0.84) / px) * px;
    const lowerShelfY = Math.round((h - foreIceH * px * 0.55) / px) * px;
    const p = sig.progress;

    // Stage 1: Jagged pixel stress fracture fissure opening down the glacier face
    const crackSteps = Math.min(12, Math.floor((p / 0.32) * 12));
    for (let c = 0; c < crackSteps; c++) {
      const cxOff = ((c % 3) - 1) * px * s;
      const cyPos = cliffTopY + c * px * 2 * s;
      ctx.fillStyle = '#082f49';
      ctx.fillRect(cliffX + cxOff, cyPos, px * 2 * s, px * 2 * s);
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(cliffX + cxOff + px * 2 * s, cyPos, px * s, px * 2 * s);
    }

    // Stage 2: Faceted glacier ice slab detaches and falls under heavy gravity
    if (p >= 0.28 && p <= 0.74) {
      const fallU = (p - 0.28) / 0.46;
      const slabY = Math.round((cliffTopY + (lowerShelfY - cliffTopY) * (fallU * fallU)) / px) * px;
      const calvingSprite = helpers.getOrBuildPixelSprite(`frozen_calving_slab_v5_s${s}`, 14 * s, 18 * s, (sCtx) => {
        sCtx.fillStyle = '#ffffff';
        sCtx.fillRect(1 * s, 0, 5 * s, 16 * s);
        sCtx.fillStyle = '#bae6fd';
        sCtx.fillRect(6 * s, 1 * s, 5 * s, 16 * s);
        sCtx.fillStyle = '#0284c7';
        sCtx.fillRect(11 * s, 2 * s, 3 * s, 15 * s);
      });
      helpers.drawSpriteSmooth(ctx, calvingSprite, cliffX - 7 * s * px, slabY, px);

      for (let f = 0; f < 5; f++) {
        const fx = cliffX + Math.round((f - 2) * px * 5 * s);
        const fy = slabY - (f + 1) * px * 3 * s;
        ctx.fillStyle = f % 2 === 0 ? '#ffffff' : '#7dd3fc';
        ctx.fillRect(fx, fy, px * 2 * s, px * 2 * s);
      }
    }

    // Stage 3: Sculpted pixel ice-dust plume expanding & settling across the lower ice shelf
    if (p >= 0.64) {
      const dustU = (p - 0.64) / 0.36;
      const plumeCount = 7;
      for (let k = 0; k < plumeCount; k++) {
        const dir = k - (plumeCount - 1) * 0.5;
        const pxX = Math.round((cliffX + dir * (6 + dustU * 14) * s * px) / px) * px;
        const pxY = Math.round((lowerShelfY - Math.sin((1 - Math.abs(dir) / 4) * Math.PI * 0.5) * (1 - dustU * 0.45) * 12 * s * px) / px) * px;
        const puffSprite = helpers.getPixelCloudSprite(k, '#ffffff', '#f0f9ff', '#bae6fd', '#38bdf8', s);
        ctx.save();
        ctx.globalAlpha = Math.sin(dustU * Math.PI) * 0.78;
        helpers.drawSpriteSmooth(ctx, puffSprite, pxX - 24 * s * px, pxY - 10 * s * px, px);
        ctx.restore();
      }
    }
  }

  helpers.drawTiledStripSmooth(ctx, foreIceShelves, parForeX, h - foreIceH * px - parScreenY, w, px);

  // 4. Multi-Depth Polar Snowfall & Low Ground-Level Wind Snow Sweeps
  for (let sn = 0; sn < 30; sn++) {
    const depth = (sn % 3) + 1;
    const sx = Math.round(
      helpers.wrapModFloat(
        (((sn * 179 + 41) % 997) / 997) * w + t * (7 + depth * 4) + Math.sin(t * 0.9 + sn) * 8 - camX * (0.04 * depth),
        w
      ) / px
    ) * px;
    const sy = Math.round(
      helpers.wrapModFloat((((sn * 137 + 19) % 997) / 997) * h + t * (16 + depth * 11), h) / px
    ) * px;
    ctx.fillStyle = depth === 3 ? '#ffffff' : '#e0f2fe';
    ctx.fillRect(sx, sy, depth === 3 ? px * 2 * s : px * s, px * s);
  }

  const gustCycle = t % 7.5;
  if (gustCycle < 3.2) {
    ctx.fillStyle = '#f0f9ff';
    for (let g = 0; g < 10; g++) {
      const gx = Math.round(helpers.wrapModFloat(g * (w / 5) + t * 115 - parForeX, w) / px) * px;
      const gy = Math.round((h - foreIceH * px * (0.3 + (g % 3) * 0.22)) / px) * px;
      ctx.fillRect(gx, gy, px * 6 * s, px * s);
      ctx.fillRect(gx + px * 8 * s, gy - px * s, px * 3 * s, px * s);
    }
  }

  ctx.restore();
}

// ============================================================================
// #13 AUTUMN VALLEY (GNARLED 4-SHADE AUTUMN TREES & SEQUENTIAL VALLEY WIND)
// ============================================================================
export function drawAutumnValleyBackdrop(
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

  const sig = computeSignatureEventEnvelope(t, 23, 7.6, 3.0, isPreview);

  // 1. 9-Band Dithered Late-Afternoon Golden-Amber Sky & Setting Sun Disc
  const skyLayer = helpers.getOrBuildStaticLayer('autumn_valley_sky', 'v5', pw, ph, (pCtx, cw, ch) => {
    helpers.drawDitheredSkyBands(
      pCtx,
      cw,
      ch,
      [
        '#2a0d12',
        '#471514',
        '#6b2014',
        '#943114',
        '#bd4916',
        '#df681d',
        '#f28f2c',
        '#f9b84a',
        '#fde68a',
      ],
      12
    );
    helpers.drawHorizonMistBand(pCtx, cw, Math.round(ch * 0.66), Math.max(8, Math.round(ch * 0.14)), '#fde68a');
    const sunX = Math.round(cw * 0.76);
    const sunY = Math.round(ch * 0.25);
    const sunR = Math.max(9, Math.round(Math.min(cw, ch) * 0.082));
    helpers.drawPixelDisc(pCtx, sunX, sunY, sunR + 7 * s, '#f59e0b', true);
    helpers.drawPixelDisc(pCtx, sunX, sunY, sunR + 3 * s, '#fde047', true);
    helpers.drawPixelDisc(pCtx, sunX, sunY, sunR, '#fffbeb');
  });

  ctx.save();
  ctx.imageSmoothingEnabled = false;
  if (skyLayer) {
    ctx.drawImage(skyLayer, 0, 0, pw, ph, 0, 0, w, h);
  }

  const parFarX = camX * 0.04;
  const parMidX = camX * 0.095;
  const parScreenY = Math.max(-10, Math.min(10, camY * 0.02));

  // Sequential wind sway offsets: distant treetops respond first during Signature Gust, then nearer trees
  const farGustSway =
    sig.active && sig.progress < 0.65
      ? Math.sin((sig.progress / 0.65) * Math.PI) * px * 4 * s
      : Math.sin(t * 1.1) * px * s;
  const nearGustSway =
    sig.active && sig.progress >= 0.16 && sig.progress < 0.85
      ? Math.sin(((sig.progress - 0.16) / 0.69) * Math.PI) * px * 7 * s
      : Math.sin(t * 1.4 - 0.7) * px * 2 * s;

  // 2. Faceted Late-Afternoon Valley Ridges & Multi-Tone Gnarled Autumn Tree Groves
  const farW = 260 * s;
  const farHillsH = Math.max(22, Math.round(ph * 0.46));
  const farValleyHills = helpers.getOrBuildPixelSprite(`autumn_far_hills_v5_s${s}`, farW, farHillsH, (sCtx, sw, sh) => {
    helpers.drawPixelMountainPeak(sCtx, Math.round(sw * 0.18), Math.round(sh * 0.22), sh, Math.round(sw * 0.20), Math.round(sw * 0.21), '#7c2d12', '#5c200e', '#3b1308', '#f59e0b', 0, 19);
    helpers.drawPixelMountainPeak(sCtx, Math.round(sw * 0.53), Math.round(sh * 0.11), sh, Math.round(sw * 0.23), Math.round(sw * 0.22), '#9a3412', '#70240f', '#451509', '#fbbf24', 0, 31);
    helpers.drawPixelMountainPeak(sCtx, Math.round(sw * 0.85), Math.round(sh * 0.26), sh, Math.round(sw * 0.18), Math.round(sw * 0.18), '#7c2d12', '#5c200e', '#3b1308', '#f59e0b', 0, 47);
    helpers.drawHorizonMistBand(sCtx, sw, sh - Math.max(4, Math.round(sh * 0.22)), Math.max(4, Math.round(sh * 0.22)), '#f59e0b');
  });
  helpers.drawTiledStripSmooth(ctx, farValleyHills, parFarX, h - farHillsH * px - parScreenY * 0.4, w, px);

  // Distant treetop canopies crowning the upper valley ridge
  const farTreeSprite = helpers.getOrBuildPixelSprite(`autumn_far_tree_v5_s${s}`, 32 * s, 26 * s, (sCtx) => {
    drawDetailedPixelTree(
      sCtx,
      helpers,
      16 * s,
      25 * s,
      10,
      '#3b1408',
      '#78350f',
      { shadow: '#7c2d12', mid: '#c2410c', bright: '#ea580c', rim: '#fbbf24' },
      0.75 * s
    );
  });

  const treeSpan = w + 160;
  for (let ft = 0; ft < 7; ft++) {
    const fx = helpers.wrapModFloat(ft * (treeSpan / 7) - camX * 0.055, treeSpan) - 80 + farGustSway;
    const fy = h - farHillsH * px * (0.76 + (ft % 2) * 0.08) - parScreenY * 0.5;
    helpers.drawSpriteSmooth(ctx, farTreeSprite, fx, fy, px);
  }

  // Midground valley slopes & detailed amber/russet/golden autumn trees
  const midW = 240 * s;
  const midValleyH = Math.max(18, Math.round(ph * 0.30));
  const midValleyFloor = helpers.getOrBuildPixelSprite(`autumn_mid_valley_v5_s${s}`, midW, midValleyH, (sCtx, sw, sh) => {
    helpers.drawPixelMountainPeak(sCtx, Math.round(sw * 0.18), Math.round(sh * 0.20), sh, Math.round(sw * 0.20), Math.round(sw * 0.21), '#5c1f0c', '#421508', '#290c04', '#ea580c', 0, 59);
    helpers.drawPixelMountainPeak(sCtx, Math.round(sw * 0.53), Math.round(sh * 0.10), sh, Math.round(sw * 0.23), Math.round(sw * 0.23), '#6b240e', '#4d1909', '#2e0e05', '#f59e0b', 0, 73);
    helpers.drawPixelMountainPeak(sCtx, Math.round(sw * 0.84), Math.round(sh * 0.24), sh, Math.round(sw * 0.18), Math.round(sw * 0.18), '#5c1f0c', '#421508', '#290c04', '#ea580c', 0, 89);
  });
  helpers.drawTiledStripSmooth(ctx, midValleyFloor, parMidX, h - midValleyH * px - parScreenY, w, px);

  const midTreeAmber = helpers.getOrBuildPixelSprite(`autumn_mid_tree_amber_v5_s${s}`, 42 * s, 36 * s, (sCtx) => {
    drawDetailedPixelTree(
      sCtx,
      helpers,
      21 * s,
      35 * s,
      14,
      '#2e1008',
      '#78350f',
      { shadow: '#9a3412', mid: '#ea580c', bright: '#f59e0b', rim: '#fef08a' },
      1.0 * s
    );
  });

  const midTreeRusset = helpers.getOrBuildPixelSprite(`autumn_mid_tree_russet_v5_s${s}`, 42 * s, 36 * s, (sCtx) => {
    drawDetailedPixelTree(
      sCtx,
      helpers,
      21 * s,
      35 * s,
      14,
      '#270d06',
      '#5c200e',
      { shadow: '#7f1d1d', mid: '#b91c1c', bright: '#ea580c', rim: '#fdba74' },
      0.95 * s
    );
  });

  const midTreeGold = helpers.getOrBuildPixelSprite(`autumn_mid_tree_gold_v5_s${s}`, 42 * s, 38 * s, (sCtx) => {
    drawDetailedPixelTree(
      sCtx,
      helpers,
      21 * s,
      37 * s,
      16,
      '#3a2214',
      '#a16207',
      { shadow: '#b45309', mid: '#eab308', bright: '#facc15', rim: '#fef9c3' },
      0.92 * s
    );
  });

  for (let mt = 0; mt < 6; mt++) {
    const mx = helpers.wrapModFloat(mt * (treeSpan / 6) + 35 - parMidX, treeSpan) - 80;
    const my = h - midValleyH * px - 24 * s * px + (mt % 2) * 3 * s * px - parScreenY;
    const treeSprite = mt % 3 === 0 ? midTreeAmber : mt % 3 === 1 ? midTreeRusset : midTreeGold;
    helpers.drawSpriteSmooth(ctx, treeSprite, mx + nearGustSway, my, px);
  }

  // 3. Ambient Curved Wind-Path Leaves + Signature Broad Valley Leaf Wave
  const leafAmber = helpers.getOrBuildPixelSprite(`autumn_leaf_amber_v5_s${s}`, 3 * s, 2 * s, (sCtx) => {
    sCtx.fillStyle = '#fde047';
    sCtx.fillRect(0, 0, 2 * s, 1 * s);
    sCtx.fillStyle = '#ea580c';
    sCtx.fillRect(1 * s, 1 * s, 2 * s, 1 * s);
  });
  const leafRusset = helpers.getOrBuildPixelSprite(`autumn_leaf_russet_v5_s${s}`, 3 * s, 2 * s, (sCtx) => {
    sCtx.fillStyle = '#fb923c';
    sCtx.fillRect(0, 0, 2 * s, 1 * s);
    sCtx.fillStyle = '#991b1b';
    sCtx.fillRect(1 * s, 1 * s, 2 * s, 1 * s);
  });

  const leafCount = sig.active && sig.progress >= 0.25 ? 42 : 16;
  const windBoost = sig.active && sig.progress >= 0.25 ? 110 * sig.intensity : 0;

  for (let l = 0; l < leafCount; l++) {
    const depth = (l % 3) + 1;
    const speedX = 26 + depth * 12 + windBoost * (0.6 + depth * 0.2);
    const lx = helpers.wrapModFloat(
      (((l * 197 + 53) % 997) / 997) * (w + 80) + t * speedX - camX * (0.05 * depth),
      w + 80
    ) - 40;
    const curvePhase = t * (1.2 + (l % 4) * 0.25) + l * 0.7;
    const baseY = h * (0.28 + ((l * 67) % 62) / 100);
    const ly = baseY + Math.sin(curvePhase) * (10 + depth * 4) - Math.cos(curvePhase * 0.5) * 6;
    const sprite = l % 2 === 0 ? leafAmber : leafRusset;
    helpers.drawSpriteSmooth(ctx, sprite, lx, ly, px);
  }

  ctx.restore();
}
