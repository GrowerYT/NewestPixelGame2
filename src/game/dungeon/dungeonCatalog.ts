import { ITEM_IDS, type ItemDefinition } from '../catalog/catalogIds.ts';

// ============================================================================
// VOID TOWER DUNGEON — Catalog, Enemy Specs, Temporary Potions & Progression
// ============================================================================

export type DungeonEnemyType =
  | 'void_stalker'
  | 'void_wisp'
  | 'void_golem'
  | 'void_leaper'
  | 'void_siphon'
  | 'void_warden';

export type DungeonPotionType =
  | 'vitality_draught'
  | 'fury_elixir'
  | 'aegis_tonic'
  | 'swiftness_vial';

export interface DungeonEnemySpec {
  type: DungeonEnemyType;
  label: string;
  baseHp: number;
  baseDamage: number;
  armorPct: number;
  speedPxPerSec: number;
  windupSec: number;
  attackCooldownSec: number;
  attackRangePx: number;
  coinMin: number;
  coinMax: number;
  xpReward: number;
  width: number;
  height: number;
  isFlying: boolean;
  isBoss: boolean;
  primaryHex: string;
  secondaryHex: string;
  accentHex: string;
}

export interface DungeonPotionSpec {
  type: DungeonPotionType;
  label: string;
  shortLabel: string;
  colorHex: string;
  healHp?: number;
  damageBonusPct?: number;
  armorBonusPct?: number;
  speedBonusPct?: number;
  description: string;
}

export const DUNGEON_BASE_PLAYER_STATS = {
  maxHp: 150,
  baseDamage: 12,
  maxArmorPct: 0.6,
  maxSpeedBonusPct: 0.45,
  playerAttackCooldownSec: 0.28,
  playerAttackRangePx: 74,
  playerInvulnSec: 0.7,
} as const;

export const DUNGEON_KEY_PRICES = {
  gems: 250,
  aquabits: 15,
} as const;

export const DUNGEON_ENEMY_SPECS: Readonly<Record<DungeonEnemyType, DungeonEnemySpec>> = {
  void_stalker: {
    type: 'void_stalker',
    label: 'Void Stalker',
    baseHp: 38,
    baseDamage: 14,
    armorPct: 0.05,
    speedPxPerSec: 118,
    windupSec: 0.62,
    attackCooldownSec: 1.55,
    attackRangePx: 88,
    coinMin: 2,
    coinMax: 4,
    xpReward: 18,
    width: 34,
    height: 52,
    isFlying: false,
    isBoss: false,
    primaryHex: '#4c1d95',
    secondaryHex: '#7c3aed',
    accentHex: '#e879f9',
  },
  void_wisp: {
    type: 'void_wisp',
    label: 'Void Wisp',
    baseHp: 28,
    baseDamage: 12,
    armorPct: 0,
    speedPxPerSec: 86,
    windupSec: 0.72,
    attackCooldownSec: 2.1,
    attackRangePx: 290,
    coinMin: 2,
    coinMax: 5,
    xpReward: 20,
    width: 32,
    height: 36,
    isFlying: true,
    isBoss: false,
    primaryHex: '#312e81',
    secondaryHex: '#6366f1',
    accentHex: '#38bdf8',
  },
  void_golem: {
    type: 'void_golem',
    label: 'Void Golem',
    baseHp: 72,
    baseDamage: 22,
    armorPct: 0.25,
    speedPxPerSec: 64,
    windupSec: 0.85,
    attackCooldownSec: 2.25,
    attackRangePx: 108,
    coinMin: 4,
    coinMax: 7,
    xpReward: 32,
    width: 48,
    height: 62,
    isFlying: false,
    isBoss: false,
    primaryHex: '#1e1b4b',
    secondaryHex: '#475569',
    accentHex: '#a855f7',
  },
  void_leaper: {
    type: 'void_leaper',
    label: 'Void Leaper',
    baseHp: 32,
    baseDamage: 13,
    armorPct: 0.05,
    speedPxPerSec: 132,
    windupSec: 0.58,
    attackCooldownSec: 1.75,
    attackRangePx: 130,
    coinMin: 2,
    coinMax: 4,
    xpReward: 20,
    width: 34,
    height: 44,
    isFlying: false,
    isBoss: false,
    primaryHex: '#581c87',
    secondaryHex: '#a21caf',
    accentHex: '#f0abfc',
  },
  void_siphon: {
    type: 'void_siphon',
    label: 'Void Siphon',
    baseHp: 46,
    baseDamage: 16,
    armorPct: 0.1,
    speedPxPerSec: 78,
    windupSec: 0.78,
    attackCooldownSec: 2.35,
    attackRangePx: 260,
    coinMin: 3,
    coinMax: 6,
    xpReward: 28,
    width: 36,
    height: 54,
    isFlying: false,
    isBoss: false,
    primaryHex: '#172554',
    secondaryHex: '#7e22ce',
    accentHex: '#22d3ee',
  },
  void_warden: {
    type: 'void_warden',
    label: 'Void Warden',
    baseHp: 210,
    baseDamage: 24,
    armorPct: 0.2,
    speedPxPerSec: 96,
    windupSec: 0.72,
    attackCooldownSec: 1.85,
    attackRangePx: 260,
    coinMin: 18,
    coinMax: 28,
    xpReward: 120,
    width: 56,
    height: 76,
    isFlying: false,
    isBoss: true,
    primaryHex: '#0f172a',
    secondaryHex: '#6b21a8',
    accentHex: '#facc15',
  },
};

export const DUNGEON_POTION_SPECS: Readonly<Record<DungeonPotionType, DungeonPotionSpec>> = {
  vitality_draught: {
    type: 'vitality_draught',
    label: 'Vitality Draught',
    shortLabel: '+25 HP',
    colorHex: '#f43f5e',
    healHp: 25,
    description: 'Restores 25 Health inside this Dungeon run.',
  },
  fury_elixir: {
    type: 'fury_elixir',
    label: 'Fury Elixir',
    shortLabel: '+25% DMG',
    colorHex: '#f97316',
    damageBonusPct: 0.25,
    description: 'Increases dealt damage by 25% for this Dungeon run.',
  },
  aegis_tonic: {
    type: 'aegis_tonic',
    label: 'Aegis Tonic',
    shortLabel: '+15% ARM',
    colorHex: '#38bdf8',
    armorBonusPct: 0.15,
    description: 'Reduces incoming damage by 15% (cap 60%) for this run.',
  },
  swiftness_vial: {
    type: 'swiftness_vial',
    label: 'Swiftness Vial',
    shortLabel: '+15% SPD',
    colorHex: '#34d399',
    speedBonusPct: 0.15,
    description: 'Boosts move & attack speed by 15% (cap 45%) for this run.',
  },
};

export const DUNGEON_POTION_TYPES: readonly DungeonPotionType[] = [
  'vitality_draught',
  'fury_elixir',
  'aegis_tonic',
  'swiftness_vial',
];

export function scaleEnemyHp(baseHp: number, floorIndex: number): number {
  const f = Math.max(0, Math.floor(floorIndex));
  return Math.round(baseHp * (1 + f * 0.22));
}

export function scaleEnemyDamage(baseDamage: number, floorIndex: number): number {
  const f = Math.max(0, Math.floor(floorIndex));
  return Math.round(baseDamage * (1 + f * 0.15));
}

export function voidMasteryXpForNextLevel(level: number): number {
  const lv = Math.max(1, Math.floor(level));
  return Math.round(120 + (lv - 1) * 75);
}

// ============================================================================
// KNIGHT-ONLY ARMOR & SWORD VOID BONUSES
// Applies strictly to the 5 Medieval/Paladin Knight Armor Sets (414..417,
// 419..422, 424..427, 435..438, 440..443) and 5 Knight Swords (449..453).
// Capes, auras, and Sci-Fi/Biohazard/Marine wearables grant 0 bonus.
// ============================================================================

export const KNIGHT_VOID_ARMOR_BONUSES: Readonly<Record<number, number>> = {
  // Tier 1: Copper Knight (+3% each, +12% full set)
  [ITEM_IDS.WEAR_COPPER_GREATHELM]: 0.03,
  [ITEM_IDS.WEAR_COPPER_HAUBERK]: 0.03,
  [ITEM_IDS.WEAR_COPPER_GREAVES]: 0.03,
  [ITEM_IDS.WEAR_COPPER_SABATONS]: 0.03,
  // Tier 2: Iron Knight (+5% each, +20% full set)
  [ITEM_IDS.WEAR_IRON_BARBUTE_HELM]: 0.05,
  [ITEM_IDS.WEAR_IRON_CUIRASS]: 0.05,
  [ITEM_IDS.WEAR_IRON_CUISSES]: 0.05,
  [ITEM_IDS.WEAR_IRON_SABATONS]: 0.05,
  // Tier 3: Platinum Knight (+7% each, +28% full set)
  [ITEM_IDS.WEAR_PLATINUM_CROWNHELM]: 0.07,
  [ITEM_IDS.WEAR_PLATINUM_BREASTPLATE]: 0.07,
  [ITEM_IDS.WEAR_PLATINUM_GREAVES]: 0.07,
  [ITEM_IDS.WEAR_PLATINUM_SABATONS]: 0.07,
  // Tier 4: Cosmonite Knight (+9% each, +36% full set)
  [ITEM_IDS.WEAR_COSMONITE_GREATHELM]: 0.09,
  [ITEM_IDS.WEAR_COSMONITE_CUIRASS]: 0.09,
  [ITEM_IDS.WEAR_COSMONITE_GREAVES]: 0.09,
  [ITEM_IDS.WEAR_COSMONITE_SABATONS]: 0.09,
  // Tier 5: Divine Knight (+11% each, +44% full set)
  [ITEM_IDS.WEAR_DIVINE_CROWNHELM]: 0.11,
  [ITEM_IDS.WEAR_DIVINE_AEGIS_PLATE]: 0.11,
  [ITEM_IDS.WEAR_DIVINE_GREAVES]: 0.11,
  [ITEM_IDS.WEAR_DIVINE_SABATONS]: 0.11,
};

export const KNIGHT_VOID_SWORD_DAMAGE: Readonly<Record<number, number>> = {
  [ITEM_IDS.WEAR_SWORD_COPPER]: 4,
  [ITEM_IDS.WEAR_SWORD_IRON]: 8,
  [ITEM_IDS.WEAR_SWORD_PLATINUM]: 12,
  [ITEM_IDS.WEAR_SWORD_COSMONITE]: 17,
  [ITEM_IDS.WEAR_SWORD_DIVINE]: 24,
};

export interface KnightVoidGearSummary {
  bonusArmorPct: number;
  bonusDamage: number;
  knightPiecesCount: number;
  hasKnightSword: boolean;
}

export function computeKnightVoidGearBonuses(
  equipped?: {
    head?: number | null;
    chest?: number | null;
    legs?: number | null;
    feet?: number | null;
    hand?: number | null;
  } | null
): KnightVoidGearSummary {
  if (!equipped) {
    return { bonusArmorPct: 0, bonusDamage: 0, knightPiecesCount: 0, hasKnightSword: false };
  }
  let rawArmor = 0;
  let knightPiecesCount = 0;
  for (const slotId of [equipped.head, equipped.chest, equipped.legs, equipped.feet]) {
    if (typeof slotId === 'number' && Object.prototype.hasOwnProperty.call(KNIGHT_VOID_ARMOR_BONUSES, slotId)) {
      rawArmor += KNIGHT_VOID_ARMOR_BONUSES[slotId] ?? 0;
      knightPiecesCount += 1;
    }
  }
  const bonusArmorPct = Math.min(DUNGEON_BASE_PLAYER_STATS.maxArmorPct, Number(rawArmor.toFixed(4)));
  const handId = equipped.hand;
  const hasKnightSword =
    typeof handId === 'number' && Object.prototype.hasOwnProperty.call(KNIGHT_VOID_SWORD_DAMAGE, handId);
  const bonusDamage = hasKnightSword ? KNIGHT_VOID_SWORD_DAMAGE[handId!] ?? 0 : 0;
  return { bonusArmorPct, bonusDamage, knightPiecesCount, hasKnightSword };
}

export const VOID_DUNGEON_ITEMS: ItemDefinition[] = [
  {
    id: ITEM_IDS.VOID_DUNGEON_KEY,
    key: 'void_dungeon_key',
    name: 'Void Tower Key',
    category: 'consumable',
    rarity: 'rare',
    collision: 'none',
    hardness: 0,
    breakable: false,
    placeable: false,
    tradeable: false,
    xpValue: 0,
    gemValue: 125,
    stackLimit: 500,
    colorPrimary: '#a855f7',
    colorSecondary: '#38bdf8',
    colorAccent: '#fef08a',
    drops: [],
    description:
      'First Gateway Panel consumable key. Attunes the Entrance Portal to a 6-floor procedural Void Tower Dungeon (15m window, consumed on entry).',
  },
  {
    id: ITEM_IDS.VOID_COIN,
    key: 'void_coin',
    name: 'Void Coin',
    category: 'misc',
    rarity: 'uncommon',
    collision: 'none',
    hardness: 0,
    breakable: false,
    placeable: false,
    tradeable: false,
    xpValue: 0,
    gemValue: 15,
    stackLimit: 500,
    colorPrimary: '#c084fc',
    colorSecondary: '#fef08a',
    colorAccent: '#ffffff',
    drops: [],
    description:
      'Crystallized coin salvaged from enemies and Lootboxes inside the Void Tower. Kept only when reaching the Summit Exit alive.',
  },
  {
    id: ITEM_IDS.VOID_STONE_BRICK,
    key: 'void_stone_brick',
    name: 'Void Stone Brick',
    category: 'foreground',
    rarity: 'common',
    collision: 'solid',
    hardness: 9999,
    breakable: false,
    placeable: false,
    tradeable: false,
    xpValue: 0,
    gemValue: 0,
    stackLimit: 500,
    colorPrimary: '#1e1b4b',
    colorSecondary: '#4c1d95',
    colorAccent: '#312e81',
    drops: [],
    description: 'Indestructible obsidian-violet stonework forming the Void Tower walls and platforms.',
  },
  {
    id: ITEM_IDS.VOID_BARRIER,
    key: 'void_barrier',
    name: 'Void Ceiling Barrier',
    category: 'foreground',
    rarity: 'rare',
    collision: 'solid',
    hardness: 9999,
    breakable: false,
    placeable: false,
    tradeable: false,
    xpValue: 0,
    gemValue: 0,
    stackLimit: 500,
    colorPrimary: '#7c3aed',
    colorSecondary: '#c084fc',
    colorAccent: '#e879f9',
    drops: [],
    description: 'Arcane seal blocking ascent. Defeat every Void enemy on the floor to shatter it.',
  },
  {
    id: ITEM_IDS.VOID_EXIT_PORTAL,
    key: 'void_exit_portal',
    name: 'Void Exit Portal',
    category: 'foreground',
    rarity: 'legendary',
    collision: 'none',
    hardness: 9999,
    breakable: false,
    placeable: false,
    tradeable: false,
    xpValue: 0,
    gemValue: 0,
    stackLimit: 500,
    colorPrimary: '#38bdf8',
    colorSecondary: '#a855f7',
    colorAccent: '#e0f2fe',
    drops: [],
    description: 'Summit sanctum exit. Defeat the Void Warden to unlock and claim your Void Coins and Void XP.',
  },
];
