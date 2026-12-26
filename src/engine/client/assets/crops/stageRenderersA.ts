import {
  INK,
  type CropDrawContext,
  wCrackLines,
  wDisc,
  wLeaf,
  wLine,
  wOval,
  wPetalBlossom,
  wPod,
  wRect,
  wSeed,
  wShadow,
  wStake,
  wStem,
  wTrellisBar,
  wTwine,
} from '@client/assets/crops/primitives.ts';

// Helper to draw crisp purple-tipped white turnip bulb emerging from ridge
function drawTurnipBulb(d: CropDrawContext, bx: number, by: number, rx: number, ry: number, ripe: boolean) {
  const { ctx, primary, secondary, accent } = d;
  const shoulder = ripe ? primary : '#c084fc';
  const shoulderSh = ripe ? secondary : '#6b21a8';
  wShadow(ctx, bx, by + ry * 0.72, rx * 1.15, Math.max(1.5, ry * 0.35), 0.42);
  wOval(ctx, bx, by + ry * 0.25, rx, ry * 0.8, '#e2e8f0', '#ffffff', '#94a3b8', undefined, INK, false);
  wOval(ctx, bx, by - ry * 0.28, rx * 0.96, ry * 0.56, shoulder, accent, shoulderSh, undefined, INK, ripe);
}

/** 1. TURNIP (root, hilled ridge): violet-tipped seeds -> twin round cotyledons -> ruffled rosette -> cracking soil + peeking bulb -> plump turnip cluster + feathery green tops */
function drawTurnip(d: CropDrawContext): number {
  const { ctx, cx, moundY, scale: s, stage, stageScale, sway, bob, leaves } = d;
  if (stage === 'planted') {
    wRect(ctx, cx - 14 * s, moundY, 28 * s, 2.2 * s, '#261409');
    wSeed(ctx, cx - 8 * s, moundY - 0.5 * s, 'round', '#c084fc', '#fdf4ff', '#6b21a8', s * 0.9);
    wSeed(ctx, cx, moundY - 1.5 * s, 'round', '#e879f9', '#fdf4ff', '#7e22ce', s);
    wSeed(ctx, cx + 8 * s, moundY - 0.5 * s, 'round', '#a855f7', '#f5d0fe', '#581c87', s * 0.9);
    return moundY - 4 * s;
  }
  if (stage === 'sprout') {
    wStem(ctx, cx, moundY, cx, moundY - 8 * s, 2.6 * s, 1.8 * s, leaves.mid, leaves.bright, leaves.dark);
    wLeaf(ctx, cx, moundY - 7 * s, cx - 7 * s, moundY - 11 * s, 4.2 * s, leaves.mid, leaves.bright, leaves.dark, '#dcfce7', 1.2 * s);
    wLeaf(ctx, cx, moundY - 7 * s, cx + 7 * s, moundY - 10 * s, 4.2 * s, leaves.mid, leaves.bright, leaves.dark, '#dcfce7', -1.2 * s);
    return moundY - 13 * s;
  }
  if (stage === 'young') {
    wLeaf(ctx, cx - 2 * s, moundY, cx - 13 * s, moundY - 13 * s, 5.2 * s, leaves.dark, leaves.mid, '#052e16', leaves.bright, -2 * s);
    wLeaf(ctx, cx + 2 * s, moundY, cx + 13 * s, moundY - 13 * s, 5.2 * s, leaves.dark, leaves.mid, '#052e16', leaves.bright, 2 * s);
    wLeaf(ctx, cx - 1 * s, moundY - 1 * s, cx - 7 * s, moundY - 19 * s, 5.6 * s, leaves.mid, leaves.bright, leaves.dark, '#dcfce7', -1.5 * s);
    wLeaf(ctx, cx + 1 * s, moundY - 1 * s, cx + 7 * s, moundY - 18 * s, 5.6 * s, leaves.mid, leaves.bright, leaves.dark, '#dcfce7', 1.5 * s);
    wLeaf(ctx, cx, moundY - 1 * s, cx, moundY - 22 * s, 5.8 * s, leaves.bright, leaves.tip, leaves.mid, '#ffffff', 0);
    wCrackLines(ctx, cx, moundY, 16 * s);
    return moundY - 23 * s;
  }
  const mature = stage === 'mature';
  const fH = (mature ? 28 : 22) * s * (mature ? 1 : 0.92 + stageScale * 0.08);
  const sw = sway * 0.7;
  // Back lush feathered turnip greens
  wLeaf(ctx, cx - 4 * s, moundY - 2 * s, cx - 16 * s + sw, moundY - fH * 0.74, 6.2 * s, leaves.dark, leaves.mid, '#052e16', leaves.bright, -2.5 * s);
  wLeaf(ctx, cx + 4 * s, moundY - 2 * s, cx + 16 * s + sw, moundY - fH * 0.72, 6.2 * s, leaves.dark, leaves.mid, '#052e16', leaves.bright, 2.5 * s);
  wLeaf(ctx, cx - 2 * s, moundY - 3 * s, cx - 9 * s + sw, moundY - fH * 0.94, 6.5 * s, leaves.mid, leaves.bright, leaves.dark, '#f0fdf4', -1.8 * s);
  wLeaf(ctx, cx + 2 * s, moundY - 3 * s, cx + 9 * s + sw, moundY - fH * 0.9, 6.5 * s, leaves.mid, leaves.bright, leaves.dark, '#f0fdf4', 1.8 * s);
  wLeaf(ctx, cx, moundY - 4 * s, cx + sw * 0.8, moundY - fH, 6.8 * s, leaves.bright, leaves.tip, leaves.mid, '#ffffff', 0);
  wCrackLines(ctx, cx, moundY + 1 * s, 26 * s);
  if (mature) {
    drawTurnipBulb(d, cx - 7.5 * s, moundY - 2.6 * s + bob * 0.3, 6.2 * s, 6.0 * s, true);
    drawTurnipBulb(d, cx + 7.5 * s, moundY - 2.0 * s + bob * 0.25, 5.8 * s, 5.6 * s, true);
    drawTurnipBulb(d, cx, moundY - 4.2 * s + bob * 0.4, 7.2 * s, 6.8 * s, true);
  } else {
    drawTurnipBulb(d, cx, moundY - 1.5 * s, 6.0 * s, 4.8 * s, false);
  }
  return moundY - fH - 2 * s;
}

/** 2. CHIVE (stalk, loam): fine dark seed furrow -> needle shoots -> erect hollow tuft -> tall clump with lilac buds -> lush tuft topped with vivid violet pom-pom blossoms */
function drawChive(d: CropDrawContext): number {
  const { ctx, cx, moundY, scale: s, stage, sway, bob, leaves, accent } = d;
  if (stage === 'planted') {
    wRect(ctx, cx - 15 * s, moundY, 30 * s, 2 * s, '#241208');
    for (const ox of [-10, -5, 0, 5, 10]) {
      wSeed(ctx, cx + ox * s, moundY, 'fine', '#1e293b', '#64748b', '#020617', s * 0.9);
    }
    return moundY - 3 * s;
  }
  if (stage === 'sprout') {
    wStem(ctx, cx - 3 * s, moundY, cx - 5 * s, moundY - 10 * s, 1.8 * s, 1.0 * s, leaves.mid, leaves.bright, leaves.dark);
    wStem(ctx, cx + 1 * s, moundY, cx + 2 * s, moundY - 12 * s, 1.8 * s, 1.0 * s, leaves.bright, leaves.tip, leaves.mid);
    wStem(ctx, cx + 4 * s, moundY, cx + 7 * s, moundY - 8 * s, 1.6 * s, 1.0 * s, leaves.dark, leaves.mid, '#052e16');
    return moundY - 13 * s;
  }
  const mature = stage === 'mature';
  const dev = stage === 'developing';
  // Fewer bolder stalks so 2px outlines never crowd into dark stripes
  const blades = stage === 'young' ? 3 : dev ? 5 : 5;
  const maxH = (stage === 'young' ? 22 : dev ? 32 : 40) * s;
  let minY = moundY;
  // Pass 1: chunky silhouette back-to-front with slightly spaced stems
  const tips: { x: number; y: number }[] = [];
  for (let i = 0; i < blades; i++) {
    const t = i / (blades - 1) - 0.5;
    const baseOff = t * 18 * s;
    const tipOff = t * (mature ? 28 : dev ? 22 : 16) * s + sway * (0.5 + Math.abs(t));
    const h = maxH * (1 - Math.abs(t) * 0.28) * (i % 2 === 0 ? 1 : 0.86);
    const ty = moundY - h;
    if (ty < minY) minY = ty;
    const col = i % 2 === 0 ? leaves.bright : leaves.mid;
    wStem(ctx, cx + baseOff, moundY, cx + tipOff, ty, 4 * s, 2 * s, col, leaves.tip, leaves.dark, t * 3 * s);
    tips.push({ x: cx + tipOff, y: ty });
  }
  // Pass 2: lilac buds (developing) or bold pom-pom blossoms (mature)
  for (let i = 0; i < tips.length; i++) {
    const tp = tips[i];
    if (dev && (i === 1 || i === 3)) {
      wDisc(ctx, tp.x, tp.y - 2 * s, 2.2 * s, '#c084fc', '#fae8ff', '#6b21a8', undefined, INK, false);
    }
    if (mature && (i === 0 || i === 2 || i === 4)) {
      const fy = tp.y - 2 * s + bob * (i % 2 === 0 ? 0.4 : -0.4);
      if (fy - 4 * s < minY) minY = fy - 4 * s;
      wDisc(ctx, tp.x, fy, 4.2 * s, accent, '#ffffff', '#9333ea', undefined, INK, false);
    }
  }
  return minY - 2 * s;
}

/** 3. PEA POD (vine, trellis): pale green peas -> tendril shoot -> mini bamboo stake + climber -> trellised white blossoms -> tall 2.5D criss-cross trellis hung with fat bulging pea pods */
function drawPeaPod(d: CropDrawContext): number {
  const { ctx, cx, moundY, scale: s, stage, sway, bob, leaves, primary, secondary, accent } = d;
  if (stage === 'planted') {
    wSeed(ctx, cx - 9 * s, moundY - 0.5 * s, 'pea', '#84cc16', '#ecfccb', '#3f6212', s);
    wSeed(ctx, cx, moundY - 1 * s, 'pea', '#a3e635', '#ecfccb', '#3f6212', s * 1.1);
    wSeed(ctx, cx + 9 * s, moundY - 0.5 * s, 'pea', '#84cc16', '#ecfccb', '#3f6212', s);
    return moundY - 4 * s;
  }
  if (stage === 'sprout') {
    wStem(ctx, cx, moundY, cx + 2 * s, moundY - 12 * s, 2.2 * s, 1.4 * s, leaves.mid, leaves.bright, leaves.dark, -3 * s);
    wLeaf(ctx, cx + 1 * s, moundY - 8 * s, cx - 6 * s, moundY - 12 * s, 4.0 * s, leaves.mid, leaves.bright, leaves.dark);
    wLeaf(ctx, cx + 2 * s, moundY - 11 * s, cx + 8 * s, moundY - 14 * s, 3.6 * s, leaves.bright, leaves.tip, leaves.mid);
    // Curling tendril
    wLine(ctx, cx + 2 * s, moundY - 12 * s, cx + 5 * s, moundY - 16 * s, leaves.bright, 1.5 * s);
    wRect(ctx, cx + 3 * s, moundY - 17 * s, 2 * s, 1.5 * s, leaves.tip);
    return moundY - 18 * s;
  }
  const mature = stage === 'mature';
  const dev = stage === 'developing';
  const h = (stage === 'young' ? 28 : dev ? 40 : 48) * s;
  const topY = moundY - h;

  // 2.5D crossed A-frame bamboo/wood trellis
  wStake(ctx, cx - 9 * s, topY + 2 * s, moundY + 1 * s, 3.4 * s, '#3f6212', '#65a30d', '#a3e635');
  wStake(ctx, cx + 9 * s, topY + 2 * s, moundY + 1 * s, 3.4 * s, '#3f6212', '#65a30d', '#a3e635');
  wTrellisBar(ctx, cx - 12 * s, cx + 12 * s, topY + h * 0.28, 2.4 * s);
  if (dev || mature) {
    wTrellisBar(ctx, cx - 13 * s, cx + 13 * s, topY + h * 0.62, 2.4 * s);
  }
  wTwine(ctx, cx - 9 * s, topY + h * 0.28 + 1 * s, 4 * s);
  wTwine(ctx, cx + 9 * s, topY + h * 0.28 + 1 * s, 4 * s);

  // Twining clean vine + spaced leaf pairs so hanging pods read clearly
  const rows = stage === 'young' ? 2 : 3;
  for (let i = 0; i < rows; i++) {
    const ry = moundY - 8 * s - (i / Math.max(1, rows)) * (h - 14 * s);
    const dir = i % 2 === 0 ? -1 : 1;
    wLeaf(ctx, cx + dir * 2 * s + sway * 0.3, ry, cx + dir * 14 * s + sway * 0.5, ry - 4 * s, 7.0 * s, leaves.mid, leaves.bright, leaves.dark);
  }
  if (dev || mature) {
    wPetalBlossom(ctx, cx - 8 * s + sway * 0.4, topY + h * 0.22, 2.8 * s, '#ffffff', '#ffffff', '#fef08a', 4);
  }
  if (dev || mature) {
    const spots = mature
      ? [
          [-10, 0.34],
          [10, 0.32],
          [0, 0.56],
        ]
      : [
          [-8, 0.38],
          [8, 0.44],
        ];
    for (let i = 0; i < spots.length; i++) {
      const [ox, yf] = spots[i];
      const px = cx + ox * s + sway * 0.5;
      const py = topY + h * yf + (mature ? bob * (i % 2 === 0 ? 0.4 : -0.4) : 0);
      wPod(ctx, px, py, px + (ox < 0 ? -2 : 2) * s, py + (mature ? 10 : 7) * s, 2.6 * s, 4.4 * s, 2.2 * s, '#84cc16', '#ecfccb', secondary, 0, 0);
    }
  }
  return topY - 2 * s;
}

/** 4. RED BEET (root, ridge): rough corky clusters -> red-stemmed cotyledons -> crimson-veined paddle leaves -> bulging ruby shoulder -> glossy crimson globe beets with maroon-veined foliage */
function drawBeet(d: CropDrawContext): number {
  const { ctx, cx, moundY, scale: s, stage, sway, bob, leaves, primary, secondary, accent } = d;
  if (stage === 'planted') {
    wSeed(ctx, cx - 8 * s, moundY - 0.5 * s, 'round', '#881337', '#fda4af', '#4c0519', s);
    wSeed(ctx, cx, moundY - 1.5 * s, 'round', '#9f1239', '#fecdd3', '#4c0519', s * 1.1);
    wSeed(ctx, cx + 8 * s, moundY - 0.5 * s, 'round', '#7f1d1d', '#fda4af', '#450a0a', s);
    return moundY - 4 * s;
  }
  if (stage === 'sprout') {
    wStem(ctx, cx, moundY, cx, moundY - 9 * s, 2.6 * s, 1.8 * s, '#e11d48', '#fb7185', '#881337');
    wLeaf(ctx, cx, moundY - 8 * s, cx - 7 * s, moundY - 12 * s, 4.6 * s, leaves.mid, leaves.bright, leaves.dark, '#fb7185');
    wLeaf(ctx, cx, moundY - 8 * s, cx + 7 * s, moundY - 12 * s, 4.6 * s, leaves.mid, leaves.bright, leaves.dark, '#fb7185');
    return moundY - 14 * s;
  }
  const mature = stage === 'mature';
  const dev = stage === 'developing';
  const fH = (stage === 'young' ? 20 : dev ? 26 : 32) * s;
  const sw = sway * 0.65;
  // Crimson stalks + bold glossy paddle leaves with magenta midrib veins
  const fan: [number, number, number][] = [
    [-15, 0.72, 6.8],
    [15, 0.72, 6.8],
    [-8, 0.94, 7.2],
    [8, 0.92, 7.2],
    [0, 1.0, 7.5],
  ];
  for (const [ox, hf, wf] of fan) {
    const tx = cx + ox * (stage === 'young' ? 0.75 : 1) * s + sw;
    const ty = moundY - fH * hf;
    wStem(ctx, cx, moundY - 2 * s, tx, ty + 6 * s, 2.4 * s, 1.6 * s, '#be123c', '#fb7185', '#4c0519');
    wLeaf(ctx, tx * 0.35 + cx * 0.65, ty + 9 * s, tx, ty, wf * (stage === 'young' ? 0.78 : 1) * s, leaves.mid, leaves.bright, leaves.dark, '#fb7185', ox * 0.1 * s);
  }
  wCrackLines(ctx, cx, moundY + 1 * s, 24 * s);
  if (dev || mature) {
    if (mature) {
      wShadow(ctx, cx, moundY + 1 * s, 16 * s, 3 * s, 0.45);
      wOval(ctx, cx - 8 * s, moundY - 2.2 * s + bob * 0.25, 6.2 * s, 5.8 * s, primary, '#fb7185', '#4c0519', '#be123c', INK, true);
      wOval(ctx, cx + 8 * s, moundY - 2.0 * s + bob * 0.3, 6.0 * s, 5.6 * s, primary, '#fb7185', '#4c0519', '#be123c', INK, true);
      wOval(ctx, cx, moundY - 4.4 * s + bob * 0.35, 7.8 * s, 7.0 * s, primary, accent, '#4c0519', '#f43f5e', INK, true);
    } else {
      wOval(ctx, cx, moundY - 1.5 * s, 6.4 * s, 5.2 * s, primary, '#fb7185', secondary, undefined, INK, true);
    }
  }
  return moundY - fH - 2 * s;
}

/** 5. SPINACH (leafy, loam): smooth dark seeds -> emerald arrow leaves -> low ruffled rosette -> cupped crinkle-leaf bowl -> lush heart-shaped emerald spinach head with pale ribbed stems */
function drawSpinach(d: CropDrawContext): number {
  const { ctx, cx, moundY, scale: s, stage, sway, leaves, primary, secondary, accent } = d;
  if (stage === 'planted') {
    for (const ox of [-9, -3, 3, 9]) {
      wSeed(ctx, cx + ox * s, moundY - 0.5 * s, 'round', '#15803d', '#86efac', '#052e16', s * 0.85);
    }
    return moundY - 4 * s;
  }
  if (stage === 'sprout') {
    wStem(ctx, cx, moundY, cx, moundY - 6 * s, 2.2 * s, 1.4 * s, '#4ade80', '#bbf7d0', '#14532d');
    wLeaf(ctx, cx, moundY - 5 * s, cx - 8 * s, moundY - 9 * s, 4.4 * s, primary, accent, secondary, '#dcfce7');
    wLeaf(ctx, cx, moundY - 5 * s, cx + 8 * s, moundY - 9 * s, 4.4 * s, primary, accent, secondary, '#dcfce7');
    return moundY - 11 * s;
  }
  const mature = stage === 'mature';
  const dev = stage === 'developing';
  const spread = (stage === 'young' ? 14 : dev ? 19 : 23) * s;
  const h = (stage === 'young' ? 14 : dev ? 21 : 26) * s;
  const sw = sway * 0.45;
  wShadow(ctx, cx, moundY + 1 * s, spread * 0.9, 3 * s, 0.4);
  // Low outer dark-emerald arrow rosette
  wLeaf(ctx, cx - 3 * s, moundY - 1 * s, cx - spread + sw, moundY - h * 0.48, 8.8 * s, leaves.dark, leaves.mid, '#022c22', leaves.bright, -2.5 * s);
  wLeaf(ctx, cx + 3 * s, moundY - 1 * s, cx + spread + sw, moundY - h * 0.48, 8.8 * s, leaves.dark, leaves.mid, '#022c22', leaves.bright, 2.5 * s);
  // Mid overlapping cupped heart leaves
  wLeaf(ctx, cx - 2 * s, moundY - 2 * s, cx - spread * 0.68 + sw, moundY - h * 0.86, 9.4 * s, primary, leaves.bright, leaves.dark, accent, -2 * s);
  wLeaf(ctx, cx + 2 * s, moundY - 2 * s, cx + spread * 0.68 + sw, moundY - h * 0.84, 9.4 * s, primary, leaves.bright, leaves.dark, accent, 2 * s);
  // Lush bright central crown leaves
  if (dev || mature) {
    wLeaf(ctx, cx, moundY - 3 * s, cx - 5 * s + sw, moundY - h * 0.98, 9.6 * s, leaves.bright, accent, primary, '#f0fdf4', -1 * s);
    wLeaf(ctx, cx, moundY - 3 * s, cx + 5 * s + sw, moundY - h * 0.96, 9.6 * s, leaves.bright, accent, primary, '#f0fdf4', 1 * s);
  }
  if (mature) {
    // Lush crinkled central heart leaf with subtle branching veins
    wLeaf(ctx, cx + sw, moundY - 2 * s, cx + sw, moundY - h * 0.88, 10.6 * s, primary, leaves.bright, secondary, '#dcfce7', 0);
    wLine(ctx, cx + sw, moundY - h * 0.34, cx - 4.2 * s + sw, moundY - h * 0.56, '#86efac', 1.2 * s);
    wLine(ctx, cx + sw, moundY - h * 0.34, cx + 4.2 * s + sw, moundY - h * 0.56, '#86efac', 1.2 * s);
    wLine(ctx, cx + sw, moundY - h * 0.54, cx - 2.8 * s + sw, moundY - h * 0.72, '#bbf7d0', 1.1 * s);
    wLine(ctx, cx + sw, moundY - h * 0.54, cx + 2.8 * s + sw, moundY - h * 0.72, '#bbf7d0', 1.1 * s);
  }
  return moundY - h - 2 * s;
}

/** 6. SHALLOT (root, ridge): tucked copper cloves -> slim teal spears -> splayed onion shoots -> swelling violet-copper neck -> metallic rose-copper teardrop bulb trio */
function drawShallot(d: CropDrawContext): number {
  const { ctx, cx, moundY, scale: s, stage, sway, bob, leaves, primary, secondary, accent } = d;
  if (stage === 'planted') {
    wSeed(ctx, cx - 8 * s, moundY - 0.5 * s, 'clove', '#c084fc', '#fed7aa', '#6b21a8', s);
    wSeed(ctx, cx + 1 * s, moundY - 1.2 * s, 'clove', '#d946ef', '#fde68a', '#6b21a8', s * 1.1);
    wSeed(ctx, cx + 9 * s, moundY - 0.5 * s, 'clove', '#a855f7', '#fed7aa', '#581c87', s);
    return moundY - 5 * s;
  }
  if (stage === 'sprout') {
    wStem(ctx, cx - 2 * s, moundY, cx - 3 * s, moundY - 12 * s, 2.0 * s, 1.0 * s, leaves.mid, leaves.bright, leaves.dark);
    wStem(ctx, cx + 2 * s, moundY, cx + 4 * s, moundY - 14 * s, 2.0 * s, 1.0 * s, leaves.bright, leaves.tip, leaves.mid);
    return moundY - 15 * s;
  }
  const mature = stage === 'mature';
  const dev = stage === 'developing';
  const h = (stage === 'young' ? 22 : dev ? 30 : 35) * s;
  const sw = sway * 0.7;
  // Clean spaced blue-teal shallot spears fanning smoothly
  const spears = stage === 'young' ? [-9, 0, 9] : [-14, -6, 6, 14];
  for (let i = 0; i < spears.length; i++) {
    const ox = spears[i] * s;
    const base = cx + (i - (spears.length - 1) / 2) * 5 * s;
    wStem(ctx, base, moundY - 3 * s, cx + ox + sw, moundY - h * (i % 2 === 0 ? 0.88 : 1), 3.4 * s, 2 * s, i % 2 === 0 ? leaves.mid : leaves.bright, leaves.tip, leaves.dark, ox * 0.14);
  }
  wCrackLines(ctx, cx, moundY + 1 * s, 22 * s);
  if (dev || mature) {
    if (mature) {
      wOval(ctx, cx - 8.2 * s, moundY - 2.6 * s + bob * 0.2, 5.2 * s, 6.8 * s, '#a855f7', accent, secondary, '#fed7aa', INK, true);
      wOval(ctx, cx + 8.0 * s, moundY - 2.2 * s + bob * 0.25, 5.0 * s, 6.5 * s, primary, '#fbcfe8', '#4c1d95', '#fed7aa', INK, true);
      wOval(ctx, cx, moundY - 4.0 * s + bob * 0.35, 6.0 * s, 7.6 * s, '#d946ef', '#fffbeb', secondary, '#fde68a', INK, true);
      // Papery vertical striations & warm amber dry neck crowns
      wLine(ctx, cx - 2 * s, moundY - 8 * s, cx - 2 * s, moundY + 1 * s, '#6b21a8', 1);
      wLine(ctx, cx + 2 * s, moundY - 8 * s, cx + 2 * s, moundY + 1 * s, '#6b21a8', 1);
      wRect(ctx, cx - 9.4 * s, moundY - 9.5 * s, 2.4 * s, 2.4 * s, '#fde68a');
      wRect(ctx, cx + 7.0 * s, moundY - 9.0 * s, 2.4 * s, 2.4 * s, '#fde68a');
      wRect(ctx, cx - 1.5 * s, moundY - 12.2 * s, 3.0 * s, 2.8 * s, '#fed7aa');
    } else {
      wOval(ctx, cx, moundY - 2 * s, 5.0 * s, 6.2 * s, primary, accent, secondary, undefined, INK, true);
    }
  }
  return moundY - h - 2 * s;
}

/** 7. GREEN BEAN (vine, trellis): speckled beans -> hook sprout -> wooden teepee stake + heart leaves -> lavender blooms -> tall pole-bean tower cascading with crisp snap pods */
function drawGreenBean(d: CropDrawContext): number {
  const { ctx, cx, moundY, scale: s, stage, sway, bob, leaves, primary, secondary, accent } = d;
  if (stage === 'planted') {
    wSeed(ctx, cx - 9 * s, moundY - 0.5 * s, 'bean', '#fef3c7', '#ffffff', '#92400e', s);
    wSeed(ctx, cx, moundY - 1.2 * s, 'bean', '#d9f99d', '#ffffff', '#3f6212', s * 1.05);
    wSeed(ctx, cx + 9 * s, moundY - 0.5 * s, 'bean', '#fde68a', '#ffffff', '#78350f', s);
    return moundY - 4 * s;
  }
  if (stage === 'sprout') {
    // Classic arched bean-hook sprout pulling cotyledons upward
    wStem(ctx, cx - 2 * s, moundY, cx + 1 * s, moundY - 11 * s, 2.5 * s, 1.8 * s, leaves.mid, leaves.bright, leaves.dark, -4 * s, -4 * s);
    wLeaf(ctx, cx, moundY - 10 * s, cx - 8 * s, moundY - 6 * s, 4.8 * s, leaves.bright, leaves.tip, leaves.mid);
    wLeaf(ctx, cx + 1 * s, moundY - 11 * s, cx + 8 * s, moundY - 8 * s, 4.8 * s, leaves.mid, leaves.bright, leaves.dark);
    return moundY - 14 * s;
  }
  const mature = stage === 'mature';
  const dev = stage === 'developing';
  const h = (stage === 'young' ? 30 : dev ? 43 : 52) * s;
  const topY = moundY - h;

  // 2.5D wooden teepee pole tower (3 converging poles)
  wLine(ctx, cx - 13 * s, moundY + 1 * s, cx, topY + 2 * s, INK, 4.6 * s);
  wLine(ctx, cx - 13 * s, moundY + 1 * s, cx, topY + 2 * s, '#6b3a1b', 2.8 * s);
  wLine(ctx, cx + 13 * s, moundY + 1 * s, cx, topY + 2 * s, INK, 4.6 * s);
  wLine(ctx, cx + 13 * s, moundY + 1 * s, cx, topY + 2 * s, '#8b4d22', 2.8 * s);
  wStake(ctx, cx, topY, moundY + 1 * s, 3.6 * s);
  wTwine(ctx, cx, topY + 5 * s, 6 * s);

  // Clean spaced climbing leaves wrapping wooden teepee
  const coils = stage === 'young' ? 3 : 4;
  for (let i = 0; i < coils; i++) {
    const t = i / (coils - 1);
    const ry = moundY - 9 * s - t * (h - 18 * s);
    const span = (1 - t * 0.45) * 14 * s;
    const dir = i % 2 === 0 ? -1 : 1;
    wLeaf(ctx, cx + dir * 2 * s + sway * 0.3, ry, cx + dir * (span + 2 * s) + sway * 0.5, ry - 4 * s, 7.2 * s, leaves.mid, leaves.bright, leaves.dark);
  }
  if (dev || mature) {
    wPetalBlossom(ctx, cx + 6 * s + sway * 0.4, topY + h * 0.25, 2.8 * s, '#f5d0fe', '#ffffff', '#fde047', 4);
  }
  if (dev || mature) {
    const pods = mature
      ? [
          [-10, 0.36, -12, 0.68],
          [10, 0.36, 12, 0.68],
          [0, 0.48, 0, 0.78],
        ]
      : [
          [-8, 0.42, -9, 0.64],
          [8, 0.46, 9, 0.68],
        ];
    for (let i = 0; i < pods.length; i++) {
      const [x0, y0, x1, y1] = pods[i];
      const by = mature ? bob * (i % 2 === 0 ? 0.4 : -0.4) : 0;
      wPod(ctx, cx + x0 * s + sway * 0.5, topY + h * y0 + by, cx + x1 * s + sway * 0.5, topY + h * y1 + by, 3.0 * s, 3.4 * s, 2.0 * s, '#84cc16', '#ecfccb', secondary, 0, 0);
    }
  }
  return topY - 2 * s;
}

/** 8. OKRA (bush, loam): dark round seeds -> cupped seedling -> stout woody stem -> lobed hibiscus leaves + creamy yellow blossom with crimson heart -> tall okra shrub with upright faceted emerald pods */
function drawOkra(d: CropDrawContext): number {
  const { ctx, cx, moundY, scale: s, stage, sway, bob, leaves, primary, secondary, accent } = d;
  if (stage === 'planted') {
    for (const ox of [-8, 0, 8]) {
      wSeed(ctx, cx + ox * s, moundY - (ox === 0 ? 1 : 0.4) * s, 'round', '#334155', '#94a3b8', '#020617', s * 0.9);
    }
    return moundY - 4 * s;
  }
  if (stage === 'sprout') {
    wStem(ctx, cx, moundY, cx, moundY - 10 * s, 2.8 * s, 2.0 * s, '#047857', '#34d399', '#064e3b');
    wLeaf(ctx, cx, moundY - 9 * s, cx - 8 * s, moundY - 13 * s, 5.2 * s, leaves.mid, leaves.bright, leaves.dark);
    wLeaf(ctx, cx, moundY - 9 * s, cx + 8 * s, moundY - 13 * s, 5.2 * s, leaves.mid, leaves.bright, leaves.dark);
    return moundY - 15 * s;
  }
  const mature = stage === 'mature';
  const dev = stage === 'developing';
  const h = (stage === 'young' ? 24 : dev ? 36 : 44) * s;
  const sw = sway * 0.55;
  // Stout upright central stalk + ascending branches
  wStem(ctx, cx, moundY + 1 * s, cx + sw * 0.5, moundY - h * 0.85, 5.0 * s, 2.6 * s, '#065f46', '#34d399', '#022c22');
  wStem(ctx, cx, moundY - h * 0.35, cx - 12 * s + sw * 0.6, moundY - h * 0.68, 3.0 * s, 1.8 * s, '#047857', '#34d399', '#064e3b');
  wStem(ctx, cx, moundY - h * 0.42, cx + 12 * s + sw * 0.6, moundY - h * 0.72, 3.0 * s, 1.8 * s, '#047857', '#34d399', '#064e3b');
  // Broad lobed hibiscus-style foliage canopy
  const canopy: [number, number, number, number][] = [
    [-14, 0.56, 8.2, -1],
    [14, 0.58, 8.2, 1],
    [-10, 0.82, 8.0, -1],
    [10, 0.8, 8.0, 1],
    [0, 0.94, 8.6, 0],
  ];
  for (const [ox, yf, lw, side] of canopy) {
    if (stage === 'young' && yf > 0.85) continue;
    wLeaf(ctx, cx + side * 3 * s + sw * 0.3, moundY - h * (yf - 0.14), cx + ox * s + sw, moundY - h * yf, lw * (stage === 'young' ? 0.78 : 1) * s, side < 0 ? leaves.mid : leaves.dark, leaves.bright, '#022c22', leaves.tip);
  }
  // Signature creamy-yellow hibiscus blossom with crimson heart
  if (dev || mature) {
    wPetalBlossom(ctx, cx + 9 * s + sw * 0.7, moundY - h * 0.84 + bob * 0.3, 4.2 * s, '#fef08a', '#ffffff', '#991b1b', 5);
  }
  // Upright faceted pentagonal emerald okra pods pointing skyward!
  if (dev || mature) {
    const pods = mature
      ? [
          [-11, 0.55, -13, 0.84],
          [-4, 0.44, -5, 0.74],
          [4, 0.48, 5, 0.78],
          [12, 0.5, 13, 0.72],
          [0, 0.72, 0, 1.02],
        ]
      : [
          [-6, 0.52, -7, 0.74],
          [6, 0.55, 7, 0.76],
        ];
    for (let i = 0; i < pods.length; i++) {
      const [x0, y0, x1, y1] = pods[i];
      const by = mature ? bob * (i % 2 === 0 ? 0.35 : -0.3) : 0;
      wPod(ctx, cx + x0 * s + sw * 0.6, moundY - h * y0 + by, cx + x1 * s + sw * 0.7, moundY - h * y1 + by, 4.2 * s, 3.4 * s, 1.3 * s, primary, accent, secondary);
    }
  }
  return moundY - h - 4 * s;
}

/** 9. CAYENNE (bush, loam): tiny cream seeds -> forked glossy shoot -> woody pepper shrub -> dangling white star blossoms -> lush tiered bush draped with curved glossy scarlet cayenne peppers */
function drawCayenne(d: CropDrawContext): number {
  const { ctx, cx, moundY, scale: s, stage, sway, bob, leaves, primary, secondary, accent } = d;
  if (stage === 'planted') {
    for (const ox of [-9, 0, 9]) {
      wSeed(ctx, cx + ox * s, moundY - (ox === 0 ? 1 : 0.3) * s, 'flat', '#fef08a', '#ffffff', '#b45309', s * 0.85);
    }
    return moundY - 4 * s;
  }
  if (stage === 'sprout') {
    wStem(ctx, cx, moundY, cx, moundY - 10 * s, 2.5 * s, 1.8 * s, leaves.mid, leaves.bright, leaves.dark);
    wLeaf(ctx, cx, moundY - 8 * s, cx - 7 * s, moundY - 12 * s, 4.0 * s, leaves.bright, leaves.tip, leaves.mid);
    wLeaf(ctx, cx, moundY - 8 * s, cx + 7 * s, moundY - 12 * s, 4.0 * s, leaves.mid, leaves.bright, leaves.dark);
    return moundY - 14 * s;
  }
  const mature = stage === 'mature';
  const dev = stage === 'developing';
  const h = (stage === 'young' ? 24 : dev ? 34 : 42) * s;
  const sw = sway * 0.55;
  // Forked woody pepper stem
  wStem(ctx, cx, moundY + 1 * s, cx, moundY - h * 0.36, 4.4 * s, 3.2 * s, '#5c3318', '#9a582e', '#2d180b');
  wStem(ctx, cx, moundY - h * 0.34, cx - 10 * s + sw * 0.5, moundY - h * 0.72, 2.8 * s, 1.8 * s, leaves.dark, leaves.mid, '#052e16');
  wStem(ctx, cx, moundY - h * 0.34, cx + 10 * s + sw * 0.5, moundY - h * 0.74, 2.8 * s, 1.8 * s, leaves.dark, leaves.mid, '#052e16');
  // Leafy branching chili pepper bush (pointed pepper leaves instead of round tree ovals)
  const bushLeaves: [number, number, number, number, string][] = [
    [-16, 0.44, 7.6, -2.2, leaves.dark],
    [16, 0.44, 7.6, 2.2, leaves.dark],
    [-13, 0.66, 8.2, -1.8, leaves.mid],
    [13, 0.66, 8.2, 1.8, leaves.mid],
    [-9, 0.88, 7.6, -1.2, leaves.bright],
    [9, 0.86, 7.6, 1.2, leaves.bright],
    [0, 0.96, 8.2, 0, leaves.bright],
    [-4, 0.56, 7.2, -0.8, leaves.mid],
    [4, 0.58, 7.2, 0.8, leaves.mid],
  ];
  for (const [ox, yf, lw, bend, col] of bushLeaves) {
    if (stage === 'young' && yf > 0.88) continue;
    const bx0 = cx + ox * 0.25 * s + sw * 0.3;
    const by0 = moundY - h * Math.max(0.28, yf - 0.16);
    wLeaf(ctx, bx0, by0, cx + ox * (stage === 'young' ? 0.8 : 1) * s + sw * 0.6, moundY - h * yf, lw * (stage === 'young' ? 0.8 : 1) * s, col, leaves.bright, '#052e16', leaves.tip, bend * s);
  }
  // White star blossoms when young/dev
  if (stage === 'young' || dev) {
    wPetalBlossom(ctx, cx - 7 * s + sw * 0.6, moundY - h * 0.72, 2.6 * s, '#ffffff', '#ffffff', '#fde047', 5);
    wPetalBlossom(ctx, cx + 7 * s + sw * 0.6, moundY - h * 0.62, 2.6 * s, '#ffffff', '#ffffff', '#fde047', 5);
  }
  // Curved fiery hanging scarlet/orange-tipped cayenne peppers!
  if (dev || mature) {
    const peppers = mature
      ? [
          [-12, 0.62, -15, 0.26],
          [-5, 0.78, -3, 0.42],
          [4, 0.8, 7, 0.44],
          [12, 0.62, 15, 0.28],
          [0, 0.56, -2, 0.2],
        ]
      : [
          [-7, 0.66, -8, 0.38],
          [7, 0.68, 9, 0.4],
        ];
    for (let i = 0; i < peppers.length; i++) {
      const [x0, y0, x1, y1] = peppers[i];
      const by = mature ? bob * (i % 2 === 0 ? 0.5 : -0.35) : 0;
      const col = mature ? (i === 4 ? '#f97316' : primary) : '#84cc16';
      const sh = mature ? secondary : '#3f6212';
      wPod(ctx, cx + x0 * s + sw * 0.7, moundY - h * y0 + by, cx + x1 * s + sw * 0.7, moundY - h * y1 + by, 4.0 * s, 3.0 * s, 1.1 * s, col, '#fde047', sh, (i % 2 === 0 ? -2.2 : 2.2) * s, 0);
    }
  }
  return moundY - h - 2 * s;
}

/** 10. GOLD SPUD (root, ridge): cut seed potato eyes -> chunky fuzzy shoot -> bushy compound potato plant -> white/yellow star flowers -> cracked ridge revealing dimpled Yukon-gold tubers */
function drawGoldSpud(d: CropDrawContext): number {
  const { ctx, cx, moundY, scale: s, stage, sway, bob, leaves, primary, secondary, accent } = d;
  if (stage === 'planted') {
    wSeed(ctx, cx - 7 * s, moundY - 0.5 * s, 'tuber', '#ca8a04', '#fef08a', '#713f12', s);
    wSeed(ctx, cx + 6 * s, moundY - 1.0 * s, 'tuber', '#eab308', '#fef9c3', '#854d0e', s * 0.95);
    return moundY - 5 * s;
  }
  if (stage === 'sprout') {
    wStem(ctx, cx, moundY, cx, moundY - 9 * s, 3.0 * s, 2.2 * s, leaves.mid, leaves.bright, leaves.dark);
    wLeaf(ctx, cx, moundY - 7 * s, cx - 7 * s, moundY - 11 * s, 4.6 * s, leaves.bright, leaves.tip, leaves.mid);
    wLeaf(ctx, cx, moundY - 7 * s, cx + 7 * s, moundY - 11 * s, 4.6 * s, leaves.mid, leaves.bright, leaves.dark);
    wLeaf(ctx, cx, moundY - 9 * s, cx, moundY - 14 * s, 4.2 * s, leaves.bright, leaves.tip, leaves.mid);
    return moundY - 15 * s;
  }
  const mature = stage === 'mature';
  const dev = stage === 'developing';
  const h = (stage === 'young' ? 22 : dev ? 30 : 34) * s;
  const sw = sway * 0.5;
  // Lush compound potato plant anchored cleanly down into soil ridge!
  wStem(ctx, cx - 5 * s, moundY, cx - 7 * s + sw * 0.3, moundY - h * 0.5, 3.0 * s, 2.0 * s, leaves.dark, leaves.mid, '#052e16');
  wStem(ctx, cx + 5 * s, moundY, cx + 7 * s + sw * 0.3, moundY - h * 0.5, 3.0 * s, 2.0 * s, leaves.dark, leaves.mid, '#052e16');
  wStem(ctx, cx, moundY, cx + sw * 0.3, moundY - h * 0.62, 3.4 * s, 2.2 * s, leaves.mid, leaves.bright, leaves.dark);
  wOval(ctx, cx - 11 * s + sw * 0.4, moundY - h * 0.38, 9.2 * s, 7.6 * s, leaves.dark, leaves.mid, '#052e16', undefined, INK, false);
  wOval(ctx, cx + 11 * s + sw * 0.4, moundY - h * 0.38, 9.2 * s, 7.6 * s, leaves.dark, leaves.mid, '#052e16', undefined, INK, false);
  wOval(ctx, cx - 4 * s + sw * 0.5, moundY - h * 0.62, 9.8 * s, 8.2 * s, leaves.mid, leaves.bright, leaves.dark, undefined, INK, false);
  wOval(ctx, cx + 5 * s + sw * 0.5, moundY - h * 0.6, 9.2 * s, 7.8 * s, leaves.mid, leaves.bright, leaves.dark, undefined, INK, false);
  wOval(ctx, cx + sw * 0.6, moundY - h * 0.78, 8.0 * s, 5.4 * s, leaves.bright, leaves.tip, leaves.mid, undefined, INK, false);
  // Characteristic tiny white-and-gold star potato blossoms
  if (dev || mature) {
    wPetalBlossom(ctx, cx - 8 * s + sw * 0.6, moundY - h * 0.82, 2.8 * s, '#fefce8', '#ffffff', '#eab308', 5);
    wPetalBlossom(ctx, cx + 9 * s + sw * 0.6, moundY - h * 0.76, 2.6 * s, '#fefce8', '#ffffff', '#eab308', 5);
  }
  // Cracking soil revealing chunky dimpled Yukon-gold tubers!
  wCrackLines(ctx, cx, moundY + 1 * s, 28 * s);
  if (dev || mature) {
    if (mature) {
      wShadow(ctx, cx, moundY + 1.5 * s, 17 * s, 3 * s, 0.44);
      wOval(ctx, cx - 8.5 * s, moundY - 1.5 * s + bob * 0.25, 6.4 * s, 4.8 * s, primary, accent, secondary, undefined, INK, true);
      wOval(ctx, cx + 8.5 * s, moundY - 1.2 * s + bob * 0.2, 6.0 * s, 4.6 * s, '#ca8a04', accent, '#713f12', undefined, INK, true);
      wOval(ctx, cx, moundY - 3.0 * s + bob * 0.3, 7.4 * s, 5.4 * s, primary, accent, secondary, '#fde047', INK, true);
      // Potato eye dimples
      wRect(ctx, cx - 2.5 * s, moundY - 3 * s, 1.5 * s, 1.5 * s, '#713f12');
      wRect(ctx, cx + 2.5 * s, moundY - 2 * s, 1.5 * s, 1.5 * s, '#713f12');
      wRect(ctx, cx - 9 * s, moundY - 1 * s, 1.5 * s, 1.5 * s, '#713f12');
      wRect(ctx, cx + 8 * s, moundY - 0.5 * s, 1.5 * s, 1.5 * s, '#713f12');
    } else {
      wOval(ctx, cx, moundY - 0.8 * s, 5.6 * s, 4.0 * s, '#ca8a04', '#fef08a', '#713f12', undefined, INK, true);
    }
  }
  return moundY - h - 2 * s;
}

export const STAGE_RENDERERS_A: Record<string, (d: CropDrawContext) => number> = {
  turnip: drawTurnip,
  chive: drawChive,
  pea_pod: drawPeaPod,
  beet: drawBeet,
  spinach: drawSpinach,
  shallot: drawShallot,
  green_bean: drawGreenBean,
  okra: drawOkra,
  cayenne: drawCayenne,
  gold_spud: drawGoldSpud,
};
