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

/** 11. BOK CHOY (leafy, loam): brassica furrow seeds -> spoon cotyledons -> flaring ivory base -> widening white ribbed stalks + jade cups -> sculptural 2.5D porcelain-ribbed emerald rosette */
function drawBokChoy(d: CropDrawContext): number {
  const { ctx, cx, moundY, scale: s, stage, sway, leaves, primary, secondary, accent } = d;
  if (stage === 'planted') {
    for (const ox of [-9, -3, 3, 9]) {
      wSeed(ctx, cx + ox * s, moundY - 0.4 * s, 'round', '#10b981', '#a7f3d0', '#064e3b', s * 0.85);
    }
    return moundY - 4 * s;
  }
  if (stage === 'sprout') {
    wStem(ctx, cx, moundY, cx, moundY - 6 * s, 3.0 * s, 2.2 * s, '#e2e8f0', '#ffffff', '#94a3b8');
    wLeaf(ctx, cx, moundY - 5 * s, cx - 7 * s, moundY - 10 * s, 5.0 * s, primary, '#a7f3d0', secondary, '#f8fafc');
    wLeaf(ctx, cx, moundY - 5 * s, cx + 7 * s, moundY - 10 * s, 5.0 * s, primary, '#a7f3d0', secondary, '#f8fafc');
    return moundY - 12 * s;
  }
  const mature = stage === 'mature';
  const dev = stage === 'developing';
  const h = (stage === 'young' ? 19 : dev ? 28 : 34) * s;
  const spread = (stage === 'young' ? 12 : dev ? 16 : 20) * s;
  const sw = sway * 0.45;
  wShadow(ctx, cx, moundY + 1 * s, spread * 0.8, 3 * s, 0.42);
  // Wide jade spoon leaves fanning out behind crisp porcelain petioles
  wLeaf(ctx, cx - 3 * s, moundY - 5 * s, cx - spread + sw, moundY - h * 0.72, 9.6 * s, leaves.dark, primary, '#022c22', accent, -2 * s);
  wLeaf(ctx, cx + 3 * s, moundY - 5 * s, cx + spread + sw, moundY - h * 0.72, 9.6 * s, leaves.dark, primary, '#022c22', accent, 2 * s);
  wLeaf(ctx, cx - 2 * s, moundY - 6 * s, cx - spread * 0.52 + sw, moundY - h * 0.96, 9.8 * s, primary, '#a7f3d0', secondary, '#ffffff', -1 * s);
  wLeaf(ctx, cx + 2 * s, moundY - 6 * s, cx + spread * 0.52 + sw, moundY - h * 0.94, 9.8 * s, primary, '#a7f3d0', secondary, '#ffffff', 1 * s);
  wLeaf(ctx, cx, moundY - 7 * s, cx + sw, moundY - h, 10.2 * s, '#10b981', '#ecfdf5', secondary, '#ffffff', 0);
  // Iconic bulbous porcelain-white ribbed base cupping the rosette
  const bw = (stage === 'young' ? 6.5 : dev ? 9.5 : 12.2) * s;
  const bh = (stage === 'young' ? 6.5 : dev ? 9.5 : 11.2) * s;
  wOval(ctx, cx + sw * 0.25, moundY - bh * 0.62, bw, bh, accent, '#ffffff', '#94a3b8', '#e2e8f0', INK, true);
  wLine(ctx, cx - bw * 0.35 + sw * 0.25, moundY - bh * 1.15, cx - bw * 0.28 + sw * 0.25, moundY - 1 * s, '#cbd5e1', 1.5 * s);
  wLine(ctx, cx + bw * 0.35 + sw * 0.25, moundY - bh * 1.15, cx + bw * 0.28 + sw * 0.25, moundY - 1 * s, '#94a3b8', 1.5 * s);
  if (mature) {
    // Sculpted layered ivory petiole arcs cupping up toward spoon leaves
    wStem(ctx, cx - 2 * s + sw * 0.2, moundY - 1 * s, cx - 7.5 * s + sw * 0.25, moundY - bh * 1.15, 5.0 * s, 3.6 * s, '#f1f5f9', '#ffffff', '#94a3b8', -2 * s);
    wStem(ctx, cx + 2 * s + sw * 0.2, moundY - 1 * s, cx + 7.5 * s + sw * 0.25, moundY - bh * 1.15, 5.0 * s, 3.6 * s, '#e2e8f0', '#ffffff', '#94a3b8', 2 * s);
    wLine(ctx, cx + sw * 0.25, moundY - bh * 1.25, cx + sw * 0.25, moundY - 1 * s, '#cbd5e1', 1.4 * s);
  }
  return moundY - h - 2 * s;
}

/** 12. BROCCOLI (leafy, loam): dark brassica seeds -> waxy blue-green seedling -> wide outer wrap leaves -> stout pale stalk + tight button head -> majestic dome of emerald florets */
function drawBroccoli(d: CropDrawContext): number {
  const { ctx, cx, moundY, scale: s, stage, sway, bob, leaves, primary, secondary, accent } = d;
  if (stage === 'planted') {
    for (const ox of [-8, 0, 8]) {
      wSeed(ctx, cx + ox * s, moundY - 0.5 * s, 'round', '#0f766e', '#99f6e4', '#042f2e', s * 0.9);
    }
    return moundY - 4 * s;
  }
  if (stage === 'sprout') {
    wStem(ctx, cx, moundY, cx, moundY - 8 * s, 3.2 * s, 2.2 * s, '#86efac', '#dcfce7', '#15803d');
    wLeaf(ctx, cx, moundY - 6 * s, cx - 8 * s, moundY - 11 * s, 5.2 * s, leaves.mid, leaves.bright, leaves.dark);
    wLeaf(ctx, cx, moundY - 6 * s, cx + 8 * s, moundY - 11 * s, 5.2 * s, leaves.mid, leaves.bright, leaves.dark);
    return moundY - 13 * s;
  }
  const mature = stage === 'mature';
  const dev = stage === 'developing';
  const h = (stage === 'young' ? 20 : dev ? 29 : 36) * s;
  const sw = sway * 0.4;
  // Wide waxy teal-green outer wrap leaves cradling the crown
  wLeaf(ctx, cx - 3 * s, moundY - 2 * s, cx - 21 * s + sw, moundY - h * 0.56, 9.5 * s, leaves.dark, leaves.mid, '#042f2e', leaves.tip, -2.5 * s);
  wLeaf(ctx, cx + 3 * s, moundY - 2 * s, cx + 21 * s + sw, moundY - h * 0.56, 9.5 * s, leaves.dark, leaves.mid, '#042f2e', leaves.tip, 2.5 * s);
  wLeaf(ctx, cx - 2 * s, moundY - 4 * s, cx - 15 * s + sw, moundY - h * 0.84, 8.8 * s, leaves.mid, leaves.bright, leaves.dark, '#ccfbf1', -1.8 * s);
  wLeaf(ctx, cx + 2 * s, moundY - 4 * s, cx + 15 * s + sw, moundY - h * 0.82, 8.8 * s, leaves.mid, leaves.bright, leaves.dark, '#ccfbf1', 1.8 * s);
  // Thick celadon central stalk
  wStem(ctx, cx, moundY + 1 * s, cx + sw * 0.4, moundY - h * 0.62, 7.6 * s, 6.2 * s, '#86efac', '#dcfce7', '#15803d');
  // Tight broccoli crown florets
  if (stage === 'young') {
    wDisc(ctx, cx + sw * 0.5, moundY - h * 0.65, 5.2 * s, primary, accent, secondary, undefined, INK, false);
    return moundY - h - 2 * s;
  }
  const crR = (mature ? 8.6 : 5.8) * s;
  const cy = moundY - h * 0.72 + (mature ? bob * 0.25 : 0);
  wDisc(ctx, cx - crR * 1.05 + sw * 0.5, cy + 2 * s, crR * 0.85, secondary, primary, '#022c22', undefined, INK, false);
  wDisc(ctx, cx + crR * 1.05 + sw * 0.5, cy + 2 * s, crR * 0.85, secondary, primary, '#022c22', undefined, INK, false);
  wDisc(ctx, cx - crR * 0.58 + sw * 0.5, cy - crR * 0.42, crR * 0.88, primary, accent, secondary, undefined, INK, false);
  wDisc(ctx, cx + crR * 0.58 + sw * 0.5, cy - crR * 0.42, crR * 0.88, primary, accent, secondary, undefined, INK, false);
  wDisc(ctx, cx + sw * 0.5, cy - crR * 0.58, crR * 0.94, primary, accent, secondary, '#bef264', INK, true);
  // Crisp stippled floret bud clusters
  for (const [bx, by] of [
    [-7, 0],
    [-3, -7],
    [3, -6],
    [7, 0],
    [0, -3],
    [-5, -4],
    [5, -4],
  ]) {
    wRect(ctx, cx + bx * (mature ? 1.15 : 0.75) * s + sw * 0.5, cy + by * (mature ? 1.15 : 0.75) * s, 2.2 * s, 2.2 * s, '#a3e635');
  }
  return cy - crR * 1.65;
}

/** 13. CANTALOUPE (ground, wide): flat cream seeds -> big fuzzy oval leaves -> spreading ground runners -> yellow trumpet blossoms -> massive netted golden-rind melon + side bud */
function drawCantaloupe(d: CropDrawContext): number {
  const { ctx, cx, moundY, scale: s, stage, sway, bob, leaves, primary, secondary, accent } = d;
  if (stage === 'planted') {
    for (const ox of [-10, 0, 10]) {
      wSeed(ctx, cx + ox * s, moundY - (ox === 0 ? 1 : 0.3) * s, 'flat', '#fef3c7', '#ffffff', '#b45309', s);
    }
    return moundY - 4 * s;
  }
  if (stage === 'sprout') {
    wStem(ctx, cx, moundY, cx, moundY - 7 * s, 3.0 * s, 2.2 * s, leaves.mid, leaves.bright, leaves.dark);
    wOval(ctx, cx - 7 * s, moundY - 8 * s, 6.2 * s, 4.0 * s, leaves.bright, leaves.tip, leaves.mid, undefined, INK, false);
    wOval(ctx, cx + 7 * s, moundY - 8 * s, 6.2 * s, 4.0 * s, leaves.mid, leaves.bright, leaves.dark, undefined, INK, false);
    return moundY - 13 * s;
  }
  const mature = stage === 'mature';
  const dev = stage === 'developing';
  const span = (stage === 'young' ? 18 : 22) * s;
  // Sprawling vine stems along wide soil hill
  wStem(ctx, cx - span, moundY - 2 * s, cx + span, moundY - 2 * s, 3.0 * s, 2.6 * s, leaves.dark, leaves.mid, '#052e16', 0, -2.5 * s);
  wLeaf(ctx, cx - 8 * s, moundY - 2 * s, cx - span + sway * 0.3, moundY - 11 * s, 8.8 * s, leaves.mid, leaves.bright, leaves.dark, leaves.tip, -2 * s);
  wLeaf(ctx, cx + 8 * s, moundY - 2 * s, cx + span + sway * 0.3, moundY - 11 * s, 8.8 * s, leaves.dark, leaves.mid, '#052e16', leaves.bright, 2 * s);
  // Curling vine tendrils
  wLine(ctx, cx - span + 2 * s, moundY - 4 * s, cx - span - 2 * s, moundY - 8 * s, leaves.bright, 1.5 * s);
  wLine(ctx, cx + span - 2 * s, moundY - 4 * s, cx + span + 2 * s, moundY - 8 * s, leaves.bright, 1.5 * s);
  if (stage === 'young') {
    wPetalBlossom(ctx, cx - 2 * s, moundY - 10 * s, 3.8 * s, '#facc15', '#fef08a', '#b45309', 5);
    wPetalBlossom(ctx, cx + 9 * s, moundY - 7 * s, 3.2 * s, '#facc15', '#fef08a', '#b45309', 5);
    return moundY - 15 * s;
  }
  const rx = (mature ? 12.6 : 8.2) * s;
  const ry = (mature ? 11.4 : 7.4) * s;
  const my = moundY - ry * 0.92 + (mature ? bob * 0.3 : 0);
  wShadow(ctx, cx, moundY + 1 * s, rx * 1.1, 3.2 * s, 0.48);
  if (mature) {
    // Secondary smaller ripening melon tucked to the right
    wOval(ctx, cx + 11.5 * s, moundY - 5.2 * s, 6.2 * s, 5.6 * s, '#b45309', '#f59e0b', '#78350f', undefined, INK, false);
    wLine(ctx, cx + 8 * s, moundY - 8 * s, cx + 14 * s, moundY - 2 * s, '#fde68a', 1);
  }
  // Main massive golden-amber netted cantaloupe!
  wOval(ctx, cx - (mature ? 2 * s : 0), my, rx, ry, mature ? '#d97706' : '#84cc16', mature ? primary : '#bef264', mature ? secondary : '#3f6212', '#fde68a', INK, true);
  // Simple chunky melon netting lines (2 clean ribs so golden rind pops)
  const mx = cx - (mature ? 2 * s : 0);
  if (mature) {
    wLine(ctx, mx, my - ry * 0.72, mx, my + ry * 0.72, '#fef3c7', 2);
    wLine(ctx, mx - rx * 0.62, my - ry * 0.1, mx + rx * 0.62, my + ry * 0.1, accent, 2);
  } else {
    wLine(ctx, mx, my - ry * 0.65, mx, my + ry * 0.65, '#d9f99d', 2);
  }
  // Thick green melon stem cap
  wStem(ctx, mx, my - ry, mx + 2 * s, my - ry - 4.5 * s, 3.2 * s, 2.2 * s, leaves.mid, leaves.bright, leaves.dark);
  return my - ry - 6 * s;
}

/** 14. LEEK (stalk, ridge): black seeds in trench -> folded blade -> flat blue-green fan -> thickening pearl neck -> tall majestic 2.5D leek shaft with layered flat fan leaves */
function drawLeek(d: CropDrawContext): number {
  const { ctx, cx, moundY, scale: s, stage, sway, leaves, primary, secondary, accent } = d;
  if (stage === 'planted') {
    for (const ox of [-9, -3, 3, 9]) {
      wSeed(ctx, cx + ox * s, moundY - 0.5 * s, 'fine', '#0f172a', '#475569', '#020617', s);
    }
    return moundY - 4 * s;
  }
  if (stage === 'sprout') {
    wStem(ctx, cx, moundY, cx - 2 * s, moundY - 14 * s, 2.8 * s, 1.5 * s, leaves.mid, leaves.bright, leaves.dark, -3 * s);
    return moundY - 15 * s;
  }
  const mature = stage === 'mature';
  const dev = stage === 'developing';
  const shaftH = (stage === 'young' ? 12 : dev ? 19 : 24) * s;
  const shaftW = (stage === 'young' ? 5.2 : dev ? 7.8 : 9.8) * s;
  const fanH = (stage === 'young' ? 20 : dev ? 26 : 31) * s;
  const sw = sway * 0.65;
  wCrackLines(ctx, cx, moundY + 1 * s, 22 * s);
  // Wide flat layered blue-green sword-like leek fan emerging from shaft top
  const neckY = moundY - shaftH + 2 * s;
  wLeaf(ctx, cx - 1 * s, neckY, cx - 19 * s + sw, neckY - fanH * 0.68, 7.6 * s, leaves.dark, leaves.mid, '#022c22', leaves.bright, -3 * s);
  wLeaf(ctx, cx + 1 * s, neckY, cx + 19 * s + sw, neckY - fanH * 0.66, 7.6 * s, leaves.dark, leaves.mid, '#022c22', leaves.bright, 3 * s);
  wLeaf(ctx, cx - 1 * s, neckY - 2 * s, cx - 11 * s + sw, neckY - fanH * 0.96, 8.2 * s, leaves.mid, primary, leaves.dark, '#ecfdf5', -1.8 * s);
  wLeaf(ctx, cx + 1 * s, neckY - 2 * s, cx + 11 * s + sw, neckY - fanH * 0.94, 8.2 * s, leaves.mid, primary, leaves.dark, '#ecfdf5', 1.8 * s);
  wLeaf(ctx, cx, neckY - 3 * s, cx + sw * 0.8, neckY - fanH, 8.6 * s, primary, '#dcfce7', secondary, '#ffffff', 0);
  // Crisp pearl-white cylindrical leek shaft rising boldly from hilled loam
  const sx0 = Math.round(cx - shaftW * 0.5);
  const sy0 = Math.round(moundY - shaftH);
  wRect(ctx, sx0 - 1, sy0 - 1, shaftW + 2, shaftH + 2, INK);
  wRect(ctx, sx0, sy0, shaftW, shaftH, accent);
  wRect(ctx, sx0, sy0, Math.max(2, shaftW * 0.36), shaftH, '#ffffff');
  wRect(ctx, sx0 + shaftW - Math.max(2, shaftW * 0.25), sy0, Math.max(2, shaftW * 0.25), shaftH, '#cbd5e1');
  // Smooth sea-green V-sheath collar where leaves clasp neck
  wRect(ctx, sx0, sy0, shaftW, Math.round(shaftH * 0.34), primary);
  wRect(ctx, sx0, sy0, Math.max(2, shaftW * 0.36), Math.round(shaftH * 0.34), '#dcfce7');
  wLine(ctx, sx0 + 1, sy0 + Math.round(shaftH * 0.25), cx, sy0 + Math.round(shaftH * 0.45), '#86efac', 1.2 * s);
  wLine(ctx, sx0 + shaftW - 1, sy0 + Math.round(shaftH * 0.25), cx, sy0 + Math.round(shaftH * 0.45), leaves.mid, 1.2 * s);
  if (mature) {
    // Companion secondary leek nestled subtly beside main hero leek with angled leaf tuft
    const cx2 = sx0 + shaftW + 3.2 * s;
    wLeaf(ctx, cx2 + 1 * s, sy0 + 8 * s, cx2 + 9 * s + sw * 0.5, sy0 - 9 * s, 4.8 * s, leaves.mid, leaves.bright, leaves.dark, '#dcfce7', 1.5 * s);
    wRect(ctx, sx0 + shaftW + 1, sy0 + 8 * s, 5.2 * s, shaftH - 8 * s, INK);
    wRect(ctx, sx0 + shaftW + 2, sy0 + 9 * s, 3.2 * s, shaftH - 10 * s, accent);
    wRect(ctx, sx0 + shaftW + 2, sy0 + 9 * s, 1.3 * s, shaftH - 10 * s, '#ffffff');
    wRect(ctx, sx0 + shaftW + 2, sy0 + 9 * s, 3.2 * s, 3.2 * s, primary);
  }
  return neckY - fanH - 2 * s;
}

/** 15. GINGER (root, mulch): knobby rhizome in cedar mulch -> tight bamboo spear -> lance leaves -> twin arching reed stems -> golden-amber multi-knobbed rhizome peeking out under graceful tropical blades */
function drawGinger(d: CropDrawContext): number {
  const { ctx, cx, moundY, scale: s, stage, sway, bob, leaves, primary, secondary, accent } = d;
  if (stage === 'planted') {
    wSeed(ctx, cx - 2 * s, moundY - 0.8 * s, 'tuber', '#d97706', '#fde68a', '#78350f', s * 1.15);
    wOval(ctx, cx + 4 * s, moundY - 1.5 * s, 3.2 * s, 2.2 * s, '#b45309', '#fef3c7', '#451a03', undefined, INK, false);
    return moundY - 5 * s;
  }
  if (stage === 'sprout') {
    wStem(ctx, cx, moundY, cx + 1 * s, moundY - 14 * s, 3.0 * s, 1.4 * s, '#84cc16', '#ecfccb', '#3f6212');
    wRect(ctx, cx, moundY - 16 * s, 2 * s, 3 * s, '#fef08a');
    return moundY - 17 * s;
  }
  const mature = stage === 'mature';
  const dev = stage === 'developing';
  const h = (stage === 'young' ? 28 : dev ? 38 : 45) * s;
  const sw = sway * 0.7;
  // Twin / trio arching tropical bamboo-like ginger reed stalks
  const stalks = stage === 'young' ? [-4, 4] : dev ? [-7, 0, 8] : [-9, -1, 8];
  for (let i = 0; i < stalks.length; i++) {
    const ox = stalks[i] * s;
    const tipX = cx + ox * 1.35 + sw;
    const tipY = moundY - h * (i === 1 ? 1.0 : 0.86);
    wStem(ctx, cx + ox * 0.6, moundY - 1 * s, tipX, tipY, 3.0 * s, 1.8 * s, leaves.dark, leaves.bright, '#052e16', ox * 0.16);
    // Alternating narrow glossy lance blades radiating off reed stalk
    for (let j = 1; j <= (stage === 'young' ? 2 : 3); j++) {
      const f = j / 3.4;
      const ly = moundY - h * f * 0.85;
      const lx = cx + ox * (0.6 + f * 0.7) + sw * f;
      const dir = (i + j) % 2 === 0 ? -1 : 1;
      wLeaf(ctx, lx, ly, lx + dir * 13 * s, ly - 5 * s, 4.4 * s, leaves.mid, leaves.bright, leaves.dark, leaves.tip, dir * 1.5 * s);
    }
  }
  wCrackLines(ctx, cx, moundY + 1 * s, 26 * s);
  // Knobby golden-amber ginger rhizome fingers peeking through warm mulch!
  if (dev || mature) {
    const by = mature ? bob * 0.25 : 0;
    wShadow(ctx, cx, moundY + 1.5 * s, 15 * s, 3 * s, 0.45);
    wOval(ctx, cx - 2 * s, moundY - 1.2 * s + by, (mature ? 7.8 : 5.4) * s, 4.2 * s, primary, accent, secondary, undefined, INK, false);
    wDisc(ctx, cx + 6.4 * s, moundY - 2.2 * s + by, (mature ? 4.4 : 3.2) * s, primary, accent, secondary, undefined, INK, true);
    wDisc(ctx, cx - 8.2 * s, moundY - 3.0 * s + by, (mature ? 4.0 : 2.8) * s, '#b45309', '#fef3c7', '#451a03', undefined, INK, false);
    if (mature) {
      wDisc(ctx, cx + 1.4 * s, moundY - 4.8 * s + by, 4.0 * s, '#f59e0b', '#fef9c3', '#78350f', undefined, INK, true);
    }
  }
  return moundY - h - 2 * s;
}

/** 16. BUTTERNUT (ground, wide): plump pale seeds -> broad scalloped leaves -> sprawling angular runner vine -> amber-gold blossom -> curved iconic bell-necked golden-butter squash */
function drawButternut(d: CropDrawContext): number {
  const { ctx, cx, moundY, scale: s, stage, sway, bob, leaves, primary, secondary, accent } = d;
  if (stage === 'planted') {
    for (const ox of [-7, 0, 7]) {
      wSeed(ctx, cx + ox * s, moundY - (ox === 0 ? 1 : 0.3) * s, 'flat', '#fde68a', '#fffbeb', '#d97706', s);
    }
    return moundY - 4 * s;
  }
  if (stage === 'sprout') {
    wStem(ctx, cx, moundY, cx, moundY - 8 * s, 3.0 * s, 2.2 * s, leaves.mid, leaves.bright, leaves.dark);
    wLeaf(ctx, cx, moundY - 6 * s, cx - 9 * s, moundY - 11 * s, 6.2 * s, leaves.bright, leaves.tip, leaves.mid);
    wLeaf(ctx, cx, moundY - 6 * s, cx + 9 * s, moundY - 11 * s, 6.2 * s, leaves.mid, leaves.bright, leaves.dark);
    return moundY - 14 * s;
  }
  const mature = stage === 'mature';
  const dev = stage === 'developing';
  const span = (stage === 'young' ? 18 : 22) * s;
  wStem(ctx, cx - span, moundY - 2 * s, cx + span, moundY - 2 * s, 3.2 * s, 2.6 * s, leaves.dark, leaves.mid, '#052e16', 0, -3 * s);
  wLeaf(ctx, cx - 8 * s, moundY - 2 * s, cx - span + sway * 0.25, moundY - 13 * s, 9.6 * s, leaves.dark, leaves.mid, '#052e16', leaves.tip, -2.5 * s);
  wLeaf(ctx, cx + 8 * s, moundY - 2 * s, cx + span + sway * 0.25, moundY - 13 * s, 9.6 * s, leaves.mid, leaves.bright, leaves.dark, leaves.tip, 2.5 * s);
  if (stage === 'young') {
    wPetalBlossom(ctx, cx + 1 * s, moundY - 12 * s, 4.4 * s, '#f59e0b', '#fef08a', '#92400e', 5);
    return moundY - 18 * s;
  }
  const by = mature ? bob * 0.3 : 0;
  const sc = mature ? 1.0 : 0.7;
  wShadow(ctx, cx, moundY + 1 * s, 14 * sc * s, 3.2 * s, 0.48);
  // Iconic bell-necked curved golden-butter squash
  wOval(ctx, cx, moundY - 7.8 * sc * s + by, 10.6 * sc * s, 8.2 * sc * s, primary, accent, secondary, '#fde68a', INK, true);
  wOval(ctx, cx, moundY - 17.5 * sc * s + by, 6.8 * sc * s, 7.6 * sc * s, primary, accent, secondary, undefined, INK, false);
  // Soft tapered golden specular highlight running along neck & bulb
  wRect(ctx, cx - 2.6 * sc * s, moundY - 19 * sc * s + by, 1.9 * sc * s, 10 * sc * s, '#fef3c7');
  wRect(ctx, cx - 4.0 * sc * s, moundY - 10 * sc * s + by, 2.5 * sc * s, 2.5 * sc * s, '#ffffff');
  wRect(ctx, cx - 2.0 * sc * s, moundY - 8 * sc * s + by, 1.8 * sc * s, 1.8 * sc * s, '#fef3c7');
  // Thick curved woody squash peduncle stem
  wStem(ctx, cx, moundY - 24 * sc * s + by, cx + 3.2 * s, moundY - 29 * sc * s + by, 4.2 * s, 2.6 * s, '#78350f', '#b45309', '#451a03');
  if (mature) {
    // Late bright squash flower on right vine runner
    wPetalBlossom(ctx, cx + 14 * s, moundY - 8 * s, 3.4 * s, '#fbbf24', '#fef9c3', '#b45309', 5);
  }
  return moundY - 30 * sc * s;
}

/** 17. VANILLA (vine, trellis): planted cutting beside barked post -> aerial rootlet -> twisting glossy orchid vine -> cream vanilla orchid blooms -> legendary gilded vine heavy with mahogany vanilla bean bundles */
function drawVanilla(d: CropDrawContext): number {
  const { ctx, cx, moundY, scale: s, stage, sway, bob, leaves, primary, secondary, accent } = d;
  // Rough 2.5D cedar support post exists from stage 1 so cutting logically climbs it!
  const postH = (stage === 'planted' ? 18 : stage === 'sprout' ? 28 : stage === 'young' ? 38 : stage === 'developing' ? 48 : 56) * s;
  const topY = moundY - postH;
  wStake(ctx, cx, topY, moundY + 1 * s, 6.4 * s, '#3b1d0c', '#6b3819', '#9a582e');
  if (stage === 'planted') {
    wSeed(ctx, cx - 7 * s, moundY - 0.5 * s, 'cutting', '#16a34a', '#4ade80', '#052e16', s * 1.15);
    return topY - 2 * s;
  }
  if (stage === 'sprout') {
    wStem(ctx, cx - 5 * s, moundY, cx - 2 * s, moundY - 15 * s, 2.8 * s, 2.2 * s, '#16a34a', '#4ade80', '#052e16', -3 * s);
    wLine(ctx, cx - 3 * s, moundY - 9 * s, cx, moundY - 11 * s, '#fde68a', 1.4 * s); // clinging aerial rootlet!
    wLeaf(ctx, cx - 2 * s, moundY - 12 * s, cx - 10 * s, moundY - 16 * s, 5.2 * s, leaves.mid, leaves.bright, leaves.dark);
    return topY - 2 * s;
  }
  const mature = stage === 'mature';
  const dev = stage === 'developing';
  // Winding thick glossy tropical orchid vine wrapping support post
  wStem(ctx, cx - 6 * s, moundY, cx + 4 * s + sway * 0.3, topY + 6 * s, 3.4 * s, 2.6 * s, '#15803d', '#4ade80', '#052e16', 11 * s);
  // Clean spaced orchid leaves up cedar post
  const leavesCount = stage === 'young' ? 3 : 4;
  for (let i = 0; i < leavesCount; i++) {
    const t = i / (leavesCount - 1);
    const ry = moundY - 10 * s - t * (postH - 18 * s);
    const dir = i % 2 === 0 ? -1 : 1;
    wLeaf(ctx, cx + dir * 2 * s, ry, cx + dir * 16 * s + sway * 0.4, ry - 4 * s, 7.2 * s, leaves.mid, leaves.bright, leaves.dark);
  }
  // Luminous cream vanilla orchid flowers!
  if (dev || mature) {
    wPetalBlossom(ctx, cx - 8 * s + sway * 0.4, topY + postH * 0.24, 3.8 * s, accent, '#ffffff', '#f59e0b', 4);
    wPetalBlossom(ctx, cx + 10 * s + sway * 0.4, topY + postH * 0.46, 3.6 * s, '#ffffff', '#ffffff', '#eab308', 4);
  }
  // Bold golden-mahogany vanilla bean bundles popping cleanly off leaves
  if (dev || mature) {
    const clusters = mature
      ? [
          [-11, 0.38],
          [9, 0.28],
          [-6, 0.66],
        ]
      : [
          [-8, 0.42],
          [8, 0.56],
        ];
    for (let i = 0; i < clusters.length; i++) {
      const [ox, yf] = clusters[i];
      const px = cx + ox * s + sway * 0.5;
      const py = topY + postH * yf + (mature ? bob * (i % 2 === 0 ? 0.4 : -0.4) : 0);
      wPod(ctx, px, py, px - 2 * s, py + (mature ? 12 : 8) * s, 2.8 * s, 3.0 * s, 2.0 * s, mature ? '#b45309' : '#84cc16', mature ? '#fde68a' : '#d9f99d', mature ? secondary : '#3f6212', 0, 0);
    }
  }
  return topY - 4 * s;
}

/** 18. PERSIMMON (bush, loam): flat dark stone seeds -> slender sapling whip -> forked orchard dwarf shrub -> pale amber blossoms -> full sculpted 2.5D tree-bush heavy with honey-tangerine persimmons & olive calyx caps */
function drawPersimmon(d: CropDrawContext): number {
  const { ctx, cx, moundY, scale: s, stage, sway, bob, leaves, primary, secondary, accent } = d;
  if (stage === 'planted') {
    wSeed(ctx, cx - 7 * s, moundY - 0.4 * s, 'stone', '#78350f', '#d97706', '#271204', s);
    wSeed(ctx, cx + 6 * s, moundY - 0.8 * s, 'stone', '#92400e', '#f59e0b', '#271204', s * 0.95);
    return moundY - 4 * s;
  }
  if (stage === 'sprout') {
    wStem(ctx, cx, moundY, cx, moundY - 13 * s, 3.0 * s, 2.0 * s, '#78350f', '#b45309', '#451a03');
    wLeaf(ctx, cx, moundY - 10 * s, cx - 7 * s, moundY - 15 * s, 4.6 * s, leaves.mid, leaves.bright, leaves.dark);
    wLeaf(ctx, cx, moundY - 11 * s, cx + 7 * s, moundY - 16 * s, 4.6 * s, leaves.bright, leaves.tip, leaves.mid);
    return moundY - 18 * s;
  }
  const mature = stage === 'mature';
  const dev = stage === 'developing';
  const h = (stage === 'young' ? 28 : dev ? 40 : 48) * s;
  const sw = sway * 0.45;
  // Sculpted dark woody forked trunk + branching scaffold
  wStem(ctx, cx, moundY + 1 * s, cx, moundY - h * 0.42, 6.2 * s, 4.2 * s, '#5c3318', '#9a582e', '#2d180b');
  wStem(ctx, cx, moundY - h * 0.36, cx - 10 * s + sw * 0.4, moundY - h * 0.62, 3.4 * s, 2.0 * s, '#4a2611', '#8b4f26', '#241208');
  wStem(ctx, cx, moundY - h * 0.38, cx + 10 * s + sw * 0.4, moundY - h * 0.64, 3.4 * s, 2.0 * s, '#4a2611', '#8b4f26', '#241208');
  // Dense layered 2.5D orchard tree-bush canopy
  const cr = stage === 'young' ? 0.72 : dev ? 0.9 : 1.0;
  wOval(ctx, cx - 12 * cr * s + sw * 0.5, moundY - h * 0.64, 10.2 * cr * s, 9.0 * cr * s, leaves.dark, leaves.mid, '#052e16', undefined, INK, false);
  wOval(ctx, cx + 12 * cr * s + sw * 0.5, moundY - h * 0.64, 10.2 * cr * s, 9.0 * cr * s, leaves.dark, leaves.mid, '#052e16', undefined, INK, false);
  wOval(ctx, cx + sw * 0.6, moundY - h * 0.8, 13.8 * cr * s, 10.8 * cr * s, leaves.mid, leaves.bright, leaves.dark, undefined, INK, false);
  wOval(ctx, cx - 3 * s + sw * 0.7, moundY - h * 0.9, 8.6 * cr * s, 5.8 * cr * s, leaves.bright, leaves.tip, leaves.mid, undefined, INK, false);
  if (stage === 'young' || dev) {
    wPetalBlossom(ctx, cx - 8 * s + sw * 0.6, moundY - h * 0.72, 2.8 * s, '#fef3c7', '#ffffff', '#f59e0b', 4);
    wPetalBlossom(ctx, cx + 9 * s + sw * 0.6, moundY - h * 0.78, 2.8 * s, '#fef3c7', '#ffffff', '#f59e0b', 4);
  }
  // Glossy honey-tangerine persimmons topped with iconic 4-lobed olive calyx star!
  if (dev || mature) {
    const fruits = mature
      ? [
          [-12, 0.62],
          [-2, 0.84],
          [11, 0.6],
          [4, 0.52],
          [-7, 0.48],
        ]
      : [
          [-7, 0.64],
          [7, 0.68],
        ];
    for (let i = 0; i < fruits.length; i++) {
      const [ox, yf] = fruits[i];
      const fx = cx + ox * s + sw * 0.7;
      const fy = moundY - h * yf + (mature ? bob * (i % 2 === 0 ? 0.35 : -0.3) : 0);
      const r = (mature ? 5.2 : 3.6) * s;
      wOval(ctx, fx, fy, r, r * 0.86, mature ? primary : '#84cc16', mature ? '#fb923c' : '#d9f99d', mature ? secondary : '#3f6212', accent, INK, true);
      // Olive calyx cap
      wRect(ctx, fx - r * 0.6, fy - r * 0.9, r * 1.2, 2 * s, '#4d7c0f');
      wRect(ctx, fx - 1, fy - r * 1.1, 2, 2 * s, '#78350f');
    }
  }
  return moundY - h * 1.06;
}

/** 19. MOREL (ground, moss): white mycelium spores -> tiny grey conical pinheads -> small pitted baby caps -> rising ridged amber caps -> striking trio of 2.5D honeycombed wild morels over mossy forest loam */
function drawMorel(d: CropDrawContext): number {
  const { ctx, cx, moundY, scale: s, stage, bob, primary, secondary, accent } = d;
  if (stage === 'planted') {
    wSeed(ctx, cx - 8 * s, moundY, 'spores', '#f5f5f4', '#ffffff', '#78350f', s * 1.1);
    wSeed(ctx, cx + 6 * s, moundY - 0.5 * s, 'spores', '#f5f5f4', '#ffffff', '#78350f', s * 1.1);
    return moundY - 4 * s;
  }
  const drawOneMorel = (mx: number, baseY: number, sc: number, pitted: boolean) => {
    const stemW = 4.6 * sc * s;
    const stemH = 11 * sc * s;
    const capRx = 7.2 * sc * s;
    const capRy = 10.2 * sc * s;
    wShadow(ctx, mx, baseY + 1 * s, capRx * 0.95, 2.5 * s, 0.45);
    // Crisp ivory cream cylindrical hollow stem
    wRect(ctx, mx - stemW * 0.5 - 1, baseY - stemH - 1, stemW + 2, stemH + 2, INK);
    wRect(ctx, mx - stemW * 0.5, baseY - stemH, stemW, stemH, accent);
    wRect(ctx, mx - stemW * 0.5, baseY - stemH, Math.max(1.5, stemW * 0.38), stemH, '#ffffff');
    wRect(ctx, mx + stemW * 0.25, baseY - stemH, Math.max(1, stemW * 0.25), stemH, '#d6c3a3');
    // Sculpted conical amber-umber cap
    const capCy = baseY - stemH - capRy * 0.62;
    wOval(ctx, mx, capCy, capRx, capRy, pitted ? primary : '#78716c', pitted ? '#d97706' : '#d6d3d1', pitted ? secondary : '#292524', undefined, INK, false);
    if (pitted) {
      // Organic asymmetric honeycomb pits ringed by raised amber ridges
      const pits: [number, number][] = [
        [-0.36, -0.56],
        [0.18, -0.44],
        [-0.46, -0.08],
        [0.06, -0.02],
        [0.44, 0.16],
        [-0.22, 0.34],
        [0.24, 0.44],
      ];
      for (const [px, py] of pits) {
        const ix = mx + px * capRx;
        const iy = capCy + py * capRy;
        const sz = Math.max(2, Math.round(2.8 * sc * s));
        wRect(ctx, ix - sz * 0.5, iy - sz * 0.5, sz, sz, '#1c0b04');
        wRect(ctx, ix + sz * 0.35, iy - sz * 0.55, Math.max(1, Math.round(sz * 0.45)), Math.max(1, Math.round(sz * 0.45)), '#fde68a');
      }
    }
    return capCy - capRy;
  };
  if (stage === 'sprout') {
    const t1 = drawOneMorel(cx - 5 * s, moundY, 0.42, false);
    drawOneMorel(cx + 5 * s, moundY, 0.36, false);
    return t1 - 2 * s;
  }
  if (stage === 'young') {
    const t1 = drawOneMorel(cx - 8 * s, moundY, 0.58, true);
    drawOneMorel(cx + 7 * s, moundY, 0.52, true);
    return t1 - 2 * s;
  }
  if (stage === 'developing') {
    drawOneMorel(cx - 10 * s, moundY, 0.68, true);
    drawOneMorel(cx + 10 * s, moundY, 0.62, true);
    return drawOneMorel(cx, moundY - 1 * s, 0.92, true) - 2 * s;
  }
  // Mature wild morel cluster!
  drawOneMorel(cx - 13 * s, moundY + bob * 0.2, 0.78, true);
  drawOneMorel(cx + 13 * s, moundY + bob * 0.25, 0.74, true);
  return drawOneMorel(cx, moundY - 1 * s + bob * 0.35, 1.18, true) - 2 * s;
}

/** 20. SAFFRON (stalk, sandy): papery golden corm -> emerald needle tufts -> spiky crocus grass -> emerging violet pointed buds -> iconic royal-violet open crocus cups bursting with vivid crimson-orange-gold triple stigmas */
function drawSaffron(d: CropDrawContext): number {
  const { ctx, cx, moundY, scale: s, stage, sway, bob, leaves, primary, secondary, accent } = d;
  if (stage === 'planted') {
    wSeed(ctx, cx - 7 * s, moundY - 0.5 * s, 'corm', '#b45309', '#fde68a', '#451a03', s);
    wSeed(ctx, cx + 6 * s, moundY - 0.8 * s, 'corm', '#d97706', '#fef3c7', '#451a03', s * 1.05);
    return moundY - 5 * s;
  }
  if (stage === 'sprout') {
    wStem(ctx, cx - 3 * s, moundY, cx - 5 * s, moundY - 13 * s, 1.8 * s, 1.0 * s, leaves.mid, leaves.bright, leaves.dark);
    wStem(ctx, cx, moundY, cx + 1 * s, moundY - 15 * s, 1.8 * s, 1.0 * s, leaves.bright, leaves.tip, leaves.mid);
    wStem(ctx, cx + 4 * s, moundY, cx + 7 * s, moundY - 11 * s, 1.8 * s, 1.0 * s, leaves.dark, leaves.mid, '#022c22');
    return moundY - 16 * s;
  }
  const mature = stage === 'mature';
  const dev = stage === 'developing';
  const sw = sway * 0.6;
  // Spiky crocus grassy needle blades fanning around the flower stems
  const grassCount = stage === 'young' ? 5 : 8;
  for (let i = 0; i < grassCount; i++) {
    const t = i / (grassCount - 1) - 0.5;
    wStem(ctx, cx + t * 14 * s, moundY, cx + t * 34 * s + sw, moundY - (20 + (1 - Math.abs(t)) * 11) * s, 2.0 * s, 1.0 * s, i % 2 === 0 ? leaves.mid : leaves.dark, leaves.bright, '#022c22', t * 5 * s);
  }
  if (stage === 'young') {
    return moundY - 29 * s;
  }
  const drawCrocus = (fx: number, fy: number, sc: number, open: boolean) => {
    // Slender pale-violet flower stem
    wStem(ctx, fx, moundY, fx + sw * 0.4, fy + 6 * sc * s, 2.4 * sc * s, 1.8 * sc * s, '#ddd6fe', '#ffffff', '#6d28d9');
    if (!open) {
      wOval(ctx, fx + sw * 0.4, fy, 4.2 * sc * s, 7.6 * sc * s, primary, '#e9d5ff', secondary, undefined, INK, true);
      return fy - 8 * sc * s;
    }
    const cx0 = fx + sw * 0.4;
    // Open 2.5D royal-violet crocus cup (back/side petals then front petal)
    wOval(ctx, cx0 - 6.2 * sc * s, fy - 0.5 * sc * s, 4.6 * sc * s, 7.8 * sc * s, secondary, primary, '#2e1065', undefined, INK, false);
    wOval(ctx, cx0 + 6.2 * sc * s, fy - 0.5 * sc * s, 4.6 * sc * s, 7.8 * sc * s, secondary, primary, '#2e1065', undefined, INK, false);
    wOval(ctx, cx0, fy + 0.6 * sc * s, 5.2 * sc * s, 8.2 * sc * s, primary, '#f3e8ff', secondary, '#c084fc', INK, true);
    // Iconic fiery crimson-orange triple saffron stigmas crowning flower!
    wLine(ctx, cx0, fy + 1 * sc * s, cx0 - 5.2 * sc * s, fy - 11 * sc * s, '#dc2626', 2.0 * sc * s);
    wLine(ctx, cx0, fy + 1 * sc * s, cx0, fy - 12.5 * sc * s, accent, 2.2 * sc * s);
    wLine(ctx, cx0, fy + 1 * sc * s, cx0 + 5.2 * sc * s, fy - 11 * sc * s, '#dc2626', 2.0 * sc * s);
    wDisc(ctx, cx0 - 5.2 * sc * s, fy - 11.4 * sc * s, 1.8 * sc * s, '#fde047', '#ffffff', '#ea580c', undefined, INK, false);
    wDisc(ctx, cx0, fy - 13 * sc * s, 2.0 * sc * s, '#fde047', '#ffffff', '#ea580c', undefined, INK, false);
    wDisc(ctx, cx0 + 5.2 * sc * s, fy - 11.4 * sc * s, 1.8 * sc * s, '#fde047', '#ffffff', '#ea580c', undefined, INK, false);
    return fy - 15 * sc * s;
  };
  if (dev) {
    drawCrocus(cx - 8 * s, moundY - 26 * s, 0.72, false);
    drawCrocus(cx + 8 * s, moundY - 24 * s, 0.66, false);
    return drawCrocus(cx, moundY - 31 * s, 0.85, false) - 2 * s;
  }
  drawCrocus(cx - 12 * s, moundY - 28 * s + bob * 0.25, 0.76, true);
  drawCrocus(cx + 12 * s, moundY - 27 * s + bob * 0.3, 0.74, true);
  return drawCrocus(cx, moundY - 36 * s + bob * 0.4, 1.0, true) - 2 * s;
}

export const STAGE_RENDERERS_B: Record<string, (d: CropDrawContext) => number> = {
  bok_choy: drawBokChoy,
  broccoli: drawBroccoli,
  cantaloupe: drawCantaloupe,
  leek: drawLeek,
  ginger: drawGinger,
  butternut: drawButternut,
  vanilla: drawVanilla,
  persimmon: drawPersimmon,
  morel: drawMorel,
  saffron: drawSaffron,
};
