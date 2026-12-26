import { DUNGEON_ENEMY_SPECS } from '@data/items/dungeon.ts';
import type { DungeonEnemyEntity } from '@client/simulation/dungeonSimulation.ts';

// ============================================================================
// ARTICULATED TEX=2 CREATURE PIXEL-ART RIG
// Each enemy archetype is assembled from distinct Z-ordered sculpted pixel-art
// parts defined as compact ASCII matrices with:
//   - Automatic 2px crisp dark ink outline (#0a0712)
//   - Selective top-left rim highlight (sel-out, matching Alteria character art)
//   - Lazy offscreen canvas baking + white hit-flash cache (60fps zero-GC blit)
//   - Headless-safe fallback for Node unit tests (no document required)
// ============================================================================

const TEX = 2;
const INK_HEX = '#0a0712';

interface PaletteMap {
  readonly [ch: string]: string;
}

interface CompiledPartSprite {
  canvas: HTMLCanvasElement;
  flashCanvas: HTMLCanvasElement;
  w: number;
  h: number;
}

const spriteCache = new Map<string, CompiledPartSprite>();

function compileMatrixSprite(
  cacheKey: string,
  rows: readonly string[],
  palette: PaletteMap,
  rimHex: string
): CompiledPartSprite | null {
  if (typeof document === 'undefined') return null;
  const cached = spriteCache.get(cacheKey);
  if (cached) return cached;

  const mh = rows.length;
  const mw = rows.reduce((m, r) => Math.max(m, r.length), 0);
  // +2 texel padding on all sides for crisp 2px outer ink outline
  const pad = 2;
  const cw = (mw + pad * 2) * TEX;
  const ch = (mh + pad * 2) * TEX;

  const isFilled = (gx: number, gy: number): boolean => {
    if (gy < 0 || gy >= mh || gx < 0 || gx >= mw) return false;
    const c = rows[gy]?.[gx];
    return Boolean(c && c !== '.' && c !== ' ' && palette[c]);
  };

  const bake = (flash: boolean): HTMLCanvasElement => {
    const canvas = document.createElement('canvas');
    canvas.width = cw;
    canvas.height = ch;
    const c = canvas.getContext('2d');
    if (!c) return canvas;

    // Pass 1: 2px dark ink outline around every filled pixel (4-neighbor + diagonal)
    c.fillStyle = INK_HEX;
    for (let gy = 0; gy < mh; gy++) {
      for (let gx = 0; gx < mw; gx++) {
        if (!isFilled(gx, gy)) continue;
        const px = (gx + pad) * TEX;
        const py = (gy + pad) * TEX;
        c.fillRect(px - 2, py, TEX + 4, TEX);
        c.fillRect(px, py - 2, TEX, TEX + 4);
        c.fillRect(px - 1, py - 1, TEX + 2, TEX + 2);
      }
    }

    // Pass 2: multi-tone creature texels + selective top-left rim highlight
    for (let gy = 0; gy < mh; gy++) {
      for (let gx = 0; gx < mw; gx++) {
        const chKey = rows[gy]?.[gx];
        if (!chKey || chKey === '.' || chKey === ' ') continue;
        const color = palette[chKey];
        if (!color) continue;
        const px = (gx + pad) * TEX;
        const py = (gy + pad) * TEX;
        c.fillStyle = flash ? '#ffffff' : color;
        c.fillRect(px, py, TEX, TEX);

        // Selective top-left rim glint on exposed top-left silhouette pixels
        if (!flash && chKey !== 'e' && chKey !== 'k' && !isFilled(gx, gy - 1) && !isFilled(gx - 1, gy)) {
          c.fillStyle = rimHex;
          c.fillRect(px, py, TEX, 1);
        }
      }
    }
    return canvas;
  };

  const compiled: CompiledPartSprite = {
    canvas: bake(false),
    flashCanvas: bake(true),
    w: cw,
    h: ch,
  };
  spriteCache.set(cacheKey, compiled);
  return compiled;
}

function drawMatrixPart(
  ctx: CanvasRenderingContext2D,
  cacheKey: string,
  rows: readonly string[],
  palette: PaletteMap,
  rimHex: string,
  centerX: number,
  centerY: number,
  flash: boolean,
  rotRad = 0
): void {
  const sprite = compileMatrixSprite(cacheKey, rows, palette, rimHex);
  if (!sprite) return;
  const img = flash ? sprite.flashCanvas : sprite.canvas;
  if (rotRad !== 0) {
    ctx.save();
    ctx.translate(Math.round(centerX), Math.round(centerY));
    ctx.rotate(rotRad);
    ctx.drawImage(img, Math.round(-sprite.w * 0.5), Math.round(-sprite.h * 0.5));
    ctx.restore();
  } else {
    ctx.drawImage(img, Math.round(centerX - sprite.w * 0.5), Math.round(centerY - sprite.h * 0.5));
  }
}

// ============================================================================
// 1. CRIMSON STALKER (52x76) — Horned assassin-mantis with jagged crimson cloak
// ============================================================================
const STALKER_PAL: PaletteMap = {
  d: '#450a0a', // deep shadow cloak
  b: '#7f1d1d', // dark crimson
  m: '#b91c1c', // mid crimson
  h: '#ef4444', // bright crimson highlight
  s: '#cbd5e1', // bone/steel edge
  w: '#f8fafc', // bright bone tip
  e: '#fef08a', // glowing eye
  k: '#1f2937', // dark wraps
};
const STALKER_CLOAK = [
  '.bbdd...',
  'bbmmdd..',
  'bmmhhd..',
  'bmmmdd..',
  'dmmmbd..',
  'dmmmbd..',
  'dbmmbd..',
  '.dbmbd..',
  '.d.dbd..',
  '...d.d..',
];
const STALKER_TORSO = [
  '..kbbk..',
  '.bmhhmb.',
  '.bmmmmb.',
  '.dbmbbd.',
  '.dksskd.',
  '..kmmk..',
  '..dbbd..',
];
const STALKER_HEAD = [
  's......s',
  'sw.bb.ws',
  '.bmmmmb.',
  '.bmhhmb.',
  '.dmmemd.',
  '.dbkeed.',
  '..dbbd..',
];
const STALKER_LEG = [
  '.kbb.',
  '.bmb.',
  '.dkd.',
  '.kdk.',
  '.kkd.',
  'kkkk.',
];
const STALKER_BLADE = [
  '......wwss',
  '....wwssmm',
  '..wwssmmbb',
  'kkssmmb...',
  'kkbmb.....',
];

// ============================================================================
// 2. VENOM OCULUS (56x58) — Floating acid-lime eye-horror with scalloped wings
// ============================================================================
const OCULUS_PAL: PaletteMap = {
  d: '#052e16', // deep forest ink
  b: '#14532d', // dark emerald
  m: '#16a34a', // venom green
  h: '#4ade80', // bright lime highlight
  l: '#bef264', // neon acid core
  w: '#f7fee7', // sclera white
  e: '#052e16', // dark slit pupil
  v: '#365314', // wing membrane
};
const OCULUS_WING = [
  'vv..bb..',
  'vvmbbmb.',
  'vmhhmmb.',
  'vmmmmb..',
  '.vb.vb..',
  '..v..v..',
];
const OCULUS_BODY = [
  '...bmmhhmmb...',
  '..bmhhwwhhmb..',
  '.bmhwwwwwwhmb.',
  'bmhwwweeewwhmb',
  'bmmwwwelewwmmb',
  'bmmwwweeewwmmb',
  '.bmmwwwwwwmmb.',
  '..bmmllllmmb..',
  '...dbmmmmbd...',
];
const OCULUS_TENDRIL = [
  '.m.',
  'hm.',
  '.m.',
  '.l.',
  'l..',
];

// ============================================================================
// 3. MAGMA GOLEM (76x96) — Hulking basalt brute with molten furnace core
// ============================================================================
const GOLEM_PAL: PaletteMap = {
  d: '#1c1917', // dark basalt
  b: '#292524', // charcoal rock
  m: '#44403c', // warm stone mid
  h: '#78716c', // rock edge highlight
  o: '#ea580c', // magma orange
  f: '#f97316', // bright lava
  e: '#fde047', // molten yellow core
};
const GOLEM_TORSO = [
  '..hhmmmmmmmmhh..',
  '.hmmbbbbbbbbmmh.',
  'hmbboofffboobbmh',
  'hmbbofeeefoobbmh',
  'hmbbofeeefoobbmh',
  'hmbboofffboobbmh',
  '.bmbbmmoombmbbm.',
  '..dbbbbbbbbbbd..',
  '..dbbmmbbmmbbd..',
  '...ddbb..bbdd...',
];
const GOLEM_PAULDRON = [
  '.h...h.',
  'hhmmmhh',
  'mmoommm',
  'bbofbbb',
  'dbbbbd.',
];
const GOLEM_HEAD = [
  'o..hhhh..o',
  '.hmmmmmhh.',
  '.mbbeeebm.',
  '.mboeeobm.',
  '..dbbbbd..',
];
const GOLEM_ARM = [
  '.hmmhh.',
  'hmmmbm.',
  'mboomb.',
  'mbofmb.',
  'bmmhmb.',
  'hmbmmh.',
  'hmmmhh.',
  '.doood.',
];
const GOLEM_LEG = [
  '.mmhh.',
  'mbmmb.',
  'bboob.',
  'dbbbd.',
  'hmmhh.',
  'bbbbb.',
];

// ============================================================================
// 4. FERAL LEAPER (68x60) — Low wide coral/rust hound-raptor beast
// ============================================================================
const LEAPER_PAL: PaletteMap = {
  d: '#431407', // deep rust shadow
  b: '#7c2d12', // rust fur
  m: '#c2410c', // burnt orange
  h: '#fb923c', // coral highlight
  s: '#fed7aa', // bone spines / fangs
  e: '#fef08a', // feral eye
  k: '#1c1917', // dark claws
};
const LEAPER_BODY = [
  '.s..s..s...s..',
  'smmmhhhhhmmmmb',
  'bmmmhhhhhmmmbb',
  'bbmmmmmmmmmmbb',
  '.dbbbbmmbbbbd.',
  '..dbbb..bbbd..',
];
const LEAPER_HEAD = [
  '.s..s...',
  'smhhmm..',
  'bmheemm.',
  'bmmmmmms',
  'db..kss.',
  '.dssm...',
];
const LEAPER_TAIL = [
  '..hh..',
  '.hmm..',
  'bmmb..',
  'dbb...',
];
const LEAPER_LEG = [
  '.bmb.',
  '.hmb.',
  '.dmb.',
  '.kkd.',
  'kksk.',
];

// ============================================================================
// 5. FROST SIPHON (56x78) — Tall frost-cyan crystalline acolyte
// ============================================================================
const SIPHON_PAL: PaletteMap = {
  d: '#083344', // abyssal teal
  b: '#155e75', // deep cyan robe
  m: '#06b6d4', // frost cyan
  h: '#67e8f9', // ice highlight
  w: '#ecfeff', // pure frost white
  e: '#ffffff', // blazing eye
  k: '#334155', // dark staff/trim
};
const SIPHON_ROBE = [
  '..kmmmmk..',
  '.bmhhhhmb.',
  '.bmmwwmmb.',
  '.bmhwwhmb.',
  'bbmmhhmmbb',
  'bbmhhhhmbb',
  'bmmh..hmmb',
  'dbm.dd.mbd',
  '.d..dd..d.',
];
const SIPHON_HEAD = [
  '...ww...',
  '..whhw..',
  '.bmhhmb.',
  '.bmwwmb.',
  '.dmkeed.',
  '.dbmmdb.',
  '..dbbd..',
];
const SIPHON_SHARD = [
  '.w.',
  'whw',
  'hmh',
  '.m.',
  '.b.',
];

// ============================================================================
// 6. GILDED WARDEN (88x120, Boss) — Towering obsidian & molten-gold knight
// ============================================================================
const WARDEN_PAL: PaletteMap = {
  d: '#0c0a09', // obsidian ink
  b: '#1c1917', // dark plate
  m: '#44403c', // tempered gunmetal
  g: '#a16207', // antique gold
  y: '#eab308', // molten gold
  h: '#fef08a', // bright gold highlight
  r: '#991b1b', // royal crimson mantle
  e: '#fef9c3', // blazing visor
};
const WARDEN_MANTLE = [
  '.rrggyy..',
  'rrryygg..',
  'rrmyyrr..',
  'rrryyrr..',
  'drryyrr..',
  'drrrrrr..',
  'drrrdrd..',
  '.dr.d.d..',
  '..d...d..',
];
const WARDEN_TORSO = [
  '.yyhhmmmmmhhyy.',
  'yygbbbbbbbbggyy',
  'gbbmggyyyggmbbg',
  'gbbmggeeeegmbbg',
  'gbbmggeeeegmbbg',
  'dbbmggyyyggmbbd',
  '.dbbbmgygmbbbd.',
  '..dbbbggbbbbd..',
  '..yybmmmmmbyy..',
  '..dbbm...mbbd..',
];
const WARDEN_CROWN = [
  'h...h...h...h',
  'hy.hy...yh.yh',
  '.gyyyyyyyyyg.',
  '.bmmmmmmmmmb.',
  '.bbhheeehhbb.',
  '.dbmmggmmmbd.',
  '..dbbbbbbbd..',
];
const WARDEN_LEG = [
  '.gmmg.',
  'bbmmbb',
  'gyyyyg',
  'bbmmbb',
  'dbbbbd',
  'gyyyyg',
  'dddddd',
];
const WARDEN_SWORD = [
  '....hh....',
  '...hgyh...',
  '...hgyh...',
  '...hgyh...',
  '...hgyh...',
  '...hgyh...',
  '...hgyh...',
  '..ggyygg..',
  '.hhyyyyhh.',
  '...dbbd...',
  '...dbbd...',
  '...gyyg...',
];

// ============================================================================
// HEAD TOP OFFSET (for crisp HiDPI floating enemy plate anchoring)
// ============================================================================
export function getEnemyHeadTopY(enemy: DungeonEnemyEntity): number {
  const extra =
    enemy.type === 'void_warden'
      ? enemy.enraged
        ? 18
        : 12
      : enemy.type === 'void_stalker'
        ? 8
        : enemy.type === 'void_golem'
          ? 8
          : 6;
  return enemy.y - extra;
}

// ============================================================================
// MAIN RENDERER — Z-ordered articulated creature parts + state animations
// ============================================================================
export function drawModularDungeonEnemy(
  ctx: CanvasRenderingContext2D,
  enemy: DungeonEnemyEntity,
  screenX: number,
  screenY: number,
  nowMs: number
): void {
  if (enemy.state === 'dead') return;
  const spec = DUNGEON_ENEMY_SPECS[enemy.type];
  const cx = screenX + enemy.width * 0.5;
  const cy = screenY + enemy.height * 0.5;
  const t = enemy.animPhase;
  const isWindupBlink = enemy.state === 'windup' && Math.floor(nowMs / 95) % 2 === 0;
  const flash = enemy.hitFlashSec > 0 || isWindupBlink;
  const rim = spec.outlineRimHex;

  ctx.save();

  // Contact shadow anchored beneath grounded creatures
  if (!spec.isFlying) {
    ctx.fillStyle = 'rgba(0, 0, 0, 0.45)';
    ctx.beginPath();
    ctx.ellipse(
      Math.round(cx),
      Math.round(screenY + enemy.height - 2),
      enemy.width * 0.44,
      spec.isBoss ? 7 : 5,
      0,
      0,
      Math.PI * 2
    );
    ctx.fill();
  }

  // Subtle ambient aura for boss & elites
  if (spec.isBoss || enemy.type === 'void_golem') {
    const auraR = spec.isBoss ? 58 + Math.sin(t * 2.2) * 5 : 38;
    const aura = ctx.createRadialGradient(cx, cy, 8, cx, cy, auraR);
    const col = enemy.enraged ? 'rgba(250, 204, 21, 0.28)' : spec.isBoss ? 'rgba(234, 179, 8, 0.16)' : 'rgba(234, 88, 12, 0.14)';
    aura.addColorStop(0, col);
    aura.addColorStop(1, 'rgba(0, 0, 0, 0)');
    ctx.fillStyle = aura;
    ctx.beginPath();
    ctx.arc(cx, cy, auraR, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.translate(Math.round(cx), Math.round(cy));
  ctx.scale(enemy.facing, 1);

  const bob = Math.sin(t * 1.4) * 2;

  switch (enemy.type) {
    case 'void_stalker': {
      const stride = enemy.state === 'patrol' ? Math.sin(t * 2.4) * 5 : 0;
      const bladeRot = enemy.state === 'windup' ? -0.95 : enemy.state === 'attack' ? 0.85 : 0.12;
      drawMatrixPart(ctx, 'stalker_cloak', STALKER_CLOAK, STALKER_PAL, rim, -12, 0 + bob * 0.4, flash);
      drawMatrixPart(ctx, 'stalker_leg_b', STALKER_LEG, STALKER_PAL, rim, -6 + stride, 24, flash);
      drawMatrixPart(ctx, 'stalker_torso', STALKER_TORSO, STALKER_PAL, rim, 0, 2 + bob * 0.4, flash);
      drawMatrixPart(ctx, 'stalker_head', STALKER_HEAD, STALKER_PAL, rim, 2, -20 + bob * 0.6, flash);
      drawMatrixPart(ctx, 'stalker_leg_f', STALKER_LEG, STALKER_PAL, rim, 6 - stride, 24, flash);
      drawMatrixPart(ctx, 'stalker_blade', STALKER_BLADE, STALKER_PAL, '#fef08a', 14, -4 + bob * 0.3, flash, bladeRot);
      break;
    }
    case 'void_wisp': {
      const hover = Math.sin(t * 1.8) * 5;
      const flap = Math.sin(t * 4.4) * 0.38;
      drawMatrixPart(ctx, 'oculus_wing_l', OCULUS_WING, OCULUS_PAL, rim, -20, -6 + hover, flash, -0.25 + flap);
      drawMatrixPart(ctx, 'oculus_wing_r', OCULUS_WING, OCULUS_PAL, rim, 20, -6 + hover, flash, 0.25 - flap);
      drawMatrixPart(ctx, 'oculus_tend_l', OCULUS_TENDRIL, OCULUS_PAL, rim, -10, 18 + hover + Math.sin(t * 2.5) * 3, flash);
      drawMatrixPart(ctx, 'oculus_tend_m', OCULUS_TENDRIL, OCULUS_PAL, rim, 0, 21 + hover + Math.cos(t * 2.5) * 3, flash);
      drawMatrixPart(ctx, 'oculus_tend_r', OCULUS_TENDRIL, OCULUS_PAL, rim, 10, 18 + hover + Math.sin(t * 2.5 + 1) * 3, flash);
      drawMatrixPart(ctx, 'oculus_body', OCULUS_BODY, OCULUS_PAL, rim, 0, -2 + hover, flash);
      break;
    }
    case 'void_golem': {
      const stride = enemy.state === 'patrol' ? Math.sin(t * 1.4) * 4 : 0;
      const armOffset = enemy.state === 'windup' ? -18 : enemy.state === 'attack' ? 14 : bob * 0.4;
      drawMatrixPart(ctx, 'golem_arm_b', GOLEM_ARM, GOLEM_PAL, rim, -26, 2 + armOffset * 0.6, flash);
      drawMatrixPart(ctx, 'golem_leg_b', GOLEM_LEG, GOLEM_PAL, rim, -12 + stride, 30, flash);
      drawMatrixPart(ctx, 'golem_torso', GOLEM_TORSO, GOLEM_PAL, rim, 0, 0 + bob * 0.3, flash);
      drawMatrixPart(ctx, 'golem_paul_l', GOLEM_PAULDRON, GOLEM_PAL, rim, -22, -16 + bob * 0.3, flash);
      drawMatrixPart(ctx, 'golem_paul_r', GOLEM_PAULDRON, GOLEM_PAL, rim, 22, -16 + bob * 0.3, flash);
      drawMatrixPart(ctx, 'golem_head', GOLEM_HEAD, GOLEM_PAL, rim, 0, -28 + bob * 0.4, flash);
      drawMatrixPart(ctx, 'golem_leg_f', GOLEM_LEG, GOLEM_PAL, rim, 12 - stride, 30, flash);
      drawMatrixPart(ctx, 'golem_arm_f', GOLEM_ARM, GOLEM_PAL, '#fde047', 26, 4 + armOffset, flash);
      break;
    }
    case 'void_leaper': {
      const crouch = enemy.state === 'windup' ? 8 : enemy.state === 'attack' ? -5 : 0;
      const stride = enemy.state === 'patrol' ? Math.sin(t * 3.0) * 6 : 0;
      drawMatrixPart(ctx, 'leaper_tail', LEAPER_TAIL, LEAPER_PAL, rim, -24, 2 + Math.sin(t * 3.2) * 3, flash, -0.3);
      drawMatrixPart(ctx, 'leaper_leg_b', LEAPER_LEG, LEAPER_PAL, rim, -14 - stride, 16 + crouch * 0.5, flash);
      drawMatrixPart(ctx, 'leaper_body', LEAPER_BODY, LEAPER_PAL, rim, -2, 2 + crouch, flash);
      drawMatrixPart(ctx, 'leaper_leg_f', LEAPER_LEG, LEAPER_PAL, rim, 12 + stride, 16 + crouch * 0.5, flash);
      drawMatrixPart(ctx, 'leaper_head', LEAPER_HEAD, LEAPER_PAL, '#fed7aa', 18, -6 + crouch, flash);
      break;
    }
    case 'void_siphon': {
      const orbSpeed = enemy.state === 'windup' ? 4.8 : 2.1;
      const orbL = Math.sin(t * orbSpeed) * 7;
      const orbR = Math.cos(t * orbSpeed) * 7;
      drawMatrixPart(ctx, 'siphon_shard_l', SIPHON_SHARD, SIPHON_PAL, '#ecfeff', -20, -6 + orbL, flash);
      drawMatrixPart(ctx, 'siphon_robe', SIPHON_ROBE, SIPHON_PAL, rim, 0, 10 + bob * 0.3, flash);
      drawMatrixPart(ctx, 'siphon_head', SIPHON_HEAD, SIPHON_PAL, rim, 0, -20 + bob * 0.5, flash);
      drawMatrixPart(ctx, 'siphon_shard_r', SIPHON_SHARD, SIPHON_PAL, '#ecfeff', 20, -6 + orbR, flash);
      break;
    }
    case 'void_warden': {
      const stride = enemy.state === 'patrol' ? Math.sin(t * 1.8) * 5 : 0;
      const swordRot = enemy.state === 'windup' ? -1.1 : enemy.state === 'attack' ? 1.15 : 0.14;
      if (enemy.enraged) {
        ctx.save();
        ctx.strokeStyle = `rgba(250, 204, 21, ${(0.55 + Math.sin(t * 5) * 0.3).toFixed(2)})`;
        ctx.lineWidth = 4;
        ctx.beginPath();
        ctx.arc(0, -14, 48, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      }
      drawMatrixPart(ctx, 'warden_mantle', WARDEN_MANTLE, WARDEN_PAL, '#fca5a5', -20, 0 + bob * 0.4, flash);
      drawMatrixPart(ctx, 'warden_leg_b', WARDEN_LEG, WARDEN_PAL, rim, -12 + stride, 36, flash);
      drawMatrixPart(ctx, 'warden_torso', WARDEN_TORSO, WARDEN_PAL, rim, 0, -2 + bob * 0.3, flash);
      drawMatrixPart(ctx, 'warden_crown', WARDEN_CROWN, WARDEN_PAL, '#fef08a', 0, -34 + bob * 0.5, flash);
      drawMatrixPart(ctx, 'warden_leg_f', WARDEN_LEG, WARDEN_PAL, rim, 12 - stride, 36, flash);
      drawMatrixPart(ctx, 'warden_sword', WARDEN_SWORD, WARDEN_PAL, '#fef08a', 28, -4 + bob * 0.3, flash, swordRot);
      break;
    }
  }

  ctx.restore();
}
