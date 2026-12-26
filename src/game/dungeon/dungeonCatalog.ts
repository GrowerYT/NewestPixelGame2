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
  outlineRimHex: string;
  projectileHex: string;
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
  playerAttackRangePx: 88,
  playerInvulnSec: 0.7,
} as const;

export const DUNGEON_KEY_PRICES = {
  gems: 250,
  aquabits: 15,
} as const;

export const DUNGEON_ENEMY_SPECS: Readonly<Record<DungeonEnemyType, DungeonEnemySpec>> = {
  void_stalker: {
    type: 'void_stalker',
    label: 'Crimson Stalker',
    baseHp: 38,
    baseDamage: 14,
    armorPct: 0.05,
    speedPxPerSec: 118,
    windupSec: 0.62,
    attackCooldownSec: 1.55,
    attackRangePx: 98,
    coinMin: 2,
    coinMax: 4,
    xpReward: 18,
    width: 52,
    height: 76,
    isFlying: false,
    isBoss: false,
    primaryHex: '#7f1d1d',
    secondaryHex: '#dc2626',
    accentHex: '#fef08a',
    outlineRimHex: '#fca5a5',
    projectileHex: '#ef4444',
  },
  void_wisp: {
    type: 'void_wisp',
    label: 'Venom Oculus',
    baseHp: 28,
    baseDamage: 12,
    armorPct: 0,
    speedPxPerSec: 88,
    windupSec: 0.72,
    attackCooldownSec: 2.1,
    attackRangePx: 300,
    coinMin: 2,
    coinMax: 5,
    xpReward: 20,
    width: 56,
    height: 58,
    isFlying: true,
    isBoss: false,
    primaryHex: '#14532d',
    secondaryHex: '#22c55e',
    accentHex: '#bef264',
    outlineRimHex: '#86efac',
    projectileHex: '#84cc16',
  },
  void_golem: {
    type: 'void_golem',
    label: 'Magma Golem',
    baseHp: 72,
    baseDamage: 22,
    armorPct: 0.25,
    speedPxPerSec: 66,
    windupSec: 0.85,
    attackCooldownSec: 2.25,
    attackRangePx: 118,
    coinMin: 4,
    coinMax: 7,
    xpReward: 32,
    width: 76,
    height: 96,
    isFlying: false,
    isBoss: false,
    primaryHex: '#292524',
    secondaryHex: '#ea580c',
    accentHex: '#fde047',
    outlineRimHex: '#fdba74',
    projectileHex: '#f97316',
  },
  void_leaper: {
    type: 'void_leaper',
    label: 'Feral Leaper',
    baseHp: 32,
    baseDamage: 13,
    armorPct: 0.05,
    speedPxPerSec: 136,
    windupSec: 0.58,
    attackCooldownSec: 1.75,
    attackRangePx: 142,
    coinMin: 2,
    coinMax: 4,
    xpReward: 20,
    width: 68,
    height: 60,
    isFlying: false,
    isBoss: false,
    primaryHex: '#7c2d12',
    secondaryHex: '#f97316',
    accentHex: '#fed7aa',
    outlineRimHex: '#ffedd5',
    projectileHex: '#fb923c',
  },
  void_siphon: {
    type: 'void_siphon',
    label: 'Frost Siphon',
    baseHp: 46,
    baseDamage: 16,
    armorPct: 0.1,
    speedPxPerSec: 80,
    windupSec: 0.78,
    attackCooldownSec: 2.35,
    attackRangePx: 280,
    coinMin: 3,
    coinMax: 6,
    xpReward: 28,
    width: 56,
    height: 78,
    isFlying: false,
    isBoss: false,
    primaryHex: '#164e63',
    secondaryHex: '#06b6d4',
    accentHex: '#ecfeff',
    outlineRimHex: '#67e8f9',
    projectileHex: '#22d3ee',
  },
  void_warden: {
    type: 'void_warden',
    label: 'Gilded Warden',
    baseHp: 220,
    baseDamage: 24,
    armorPct: 0.2,
    speedPxPerSec: 98,
    windupSec: 0.72,
    attackCooldownSec: 1.85,
    attackRangePx: 280,
    coinMin: 18,
    coinMax: 28,
    xpReward: 120,
    width: 88,
    height: 120,
    isFlying: false,
    isBoss: true,
    primaryHex: '#1c1917',
    secondaryHex: '#ca8a04',
    accentHex: '#fef08a',
    outlineRimHex: '#f59e0b',
    projectileHex: '#fbbf24',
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

export function isDungeonOnlyItemId(id: number): boolean {
  return id >= ITEM_IDS.VOID_STONE_BRICK && id <= ITEM_IDS.VOID_BG_VAULT_RIB;
}

export const VOID_DUNGEON_ITEMS: ItemDefinition[] = [
  {
    id: ITEM_IDS.VOID_DUNGEON_KEY,
    key: 'void_dungeon_key',
    name: 'Void Dungeon Key',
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
    colorPrimary: '#1e293b',
    colorSecondary: '#a5f3fc',
    colorAccent: '#f8fafc',
    drops: [],
    description:
      'First Gateway Panel consumable key. Attunes the Entrance Portal to a 6-room horizontal Void Dungeon (2m window, consumed on entry).',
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
    colorPrimary: '#cbd5e1',
    colorSecondary: '#a5f3fc',
    colorAccent: '#ffffff',
    drops: [],
    description:
      'Crystallized coin salvaged from enemies and Lootboxes inside the Void Dungeon. Kept only when reaching the Exit Portal alive.',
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
    colorPrimary: '#12151c',
    colorSecondary: '#252a36',
    colorAccent: '#647084',
    drops: [],
    description: 'Indestructible obsidian-slate masonry forming the Void Dungeon shell.',
  },
  {
    id: ITEM_IDS.VOID_BARRIER,
    key: 'void_barrier',
    name: 'Void Gate Barrier',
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
    colorPrimary: '#1a1e28',
    colorSecondary: '#64748b',
    colorAccent: '#a5f3fc',
    drops: [],
    description: 'Obsidian gate seal blocking forward progression until the room is cleared.',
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
    colorPrimary: '#e2e8f0',
    colorSecondary: '#a5f3fc',
    colorAccent: '#ffffff',
    drops: [],
    description: 'Sanctum exit portal. Defeat the Gilded Warden to unlock and claim your Void Coins and Void XP.',
  },
  {
    id: ITEM_IDS.VOID_FLOOR_CAP,
    key: 'void_floor_cap',
    name: 'Void Floor Flagstone',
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
    colorPrimary: '#171b24',
    colorSecondary: '#2d3342',
    colorAccent: '#9aa6b8',
    drops: [],
    description: 'Chiseled dark slate flagstone unique to temporary Void Dungeons.',
  },
  {
    id: ITEM_IDS.VOID_CRACKED_SLAB,
    key: 'void_cracked_slab',
    name: 'Void Cracked Slab',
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
    colorPrimary: '#11141b',
    colorSecondary: '#232833',
    colorAccent: '#7c879b',
    drops: [],
    description: 'Fractured obsidian slab unique to temporary Void Dungeons.',
  },
  {
    id: ITEM_IDS.VOID_PLATFORM_BRIDGE,
    key: 'void_platform_bridge',
    name: 'Void Iron Bridge',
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
    colorPrimary: '#1d222e',
    colorSecondary: '#3a4152',
    colorAccent: '#9aa6b8',
    drops: [],
    description: 'Iron-banded obsidian combat deck unique to temporary Void Dungeons.',
  },
  {
    id: ITEM_IDS.VOID_ARCH_CAP,
    key: 'void_arch_cap',
    name: 'Void Ceiling Keystone',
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
    colorPrimary: '#0c0e13',
    colorSecondary: '#1d222d',
    colorAccent: '#4b5568',
    drops: [],
    description: 'Heavy corbeled ceiling block unique to temporary Void Dungeons.',
  },
  {
    id: ITEM_IDS.VOID_RUNE_FLOOR,
    key: 'void_rune_floor',
    name: 'Void Rune Flagstone',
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
    colorPrimary: '#141820',
    colorSecondary: '#29303f',
    colorAccent: '#a5f3fc',
    drops: [],
    description: 'Dark stone floor inlaid with faint pale-cyan rune seams unique to temporary Void Dungeons.',
  },
  {
    id: ITEM_IDS.VOID_BG_WALL,
    key: 'void_bg_wall',
    name: 'Void Interior Wall',
    category: 'background',
    rarity: 'common',
    collision: 'none',
    hardness: 9999,
    breakable: false,
    placeable: false,
    tradeable: false,
    xpValue: 0,
    gemValue: 0,
    stackLimit: 500,
    colorPrimary: '#0a0c11',
    colorSecondary: '#141720',
    colorAccent: '#252a36',
    drops: [],
    description: 'Recessed enclosed obsidian interior wall unique to temporary Void Dungeons.',
  },
  {
    id: ITEM_IDS.VOID_BG_PILLAR,
    key: 'void_bg_pillar',
    name: 'Void Carved Pillar',
    category: 'background',
    rarity: 'common',
    collision: 'none',
    hardness: 9999,
    breakable: false,
    placeable: false,
    tradeable: false,
    xpValue: 0,
    gemValue: 0,
    stackLimit: 500,
    colorPrimary: '#0d1016',
    colorSecondary: '#1e232f',
    colorAccent: '#475063',
    drops: [],
    description: 'Fluted obsidian background column unique to temporary Void Dungeons.',
  },
  {
    id: ITEM_IDS.VOID_BG_RUNE_MURAL,
    key: 'void_bg_rune_mural',
    name: 'Void Rune Mural',
    category: 'background',
    rarity: 'common',
    collision: 'none',
    hardness: 9999,
    breakable: false,
    placeable: false,
    tradeable: false,
    xpValue: 0,
    gemValue: 0,
    stackLimit: 500,
    colorPrimary: '#0b0e14',
    colorSecondary: '#1a1f2b',
    colorAccent: '#9aa6b8',
    drops: [],
    description: 'Etched silver monolith mural unique to temporary Void Dungeons.',
  },
  {
    id: ITEM_IDS.VOID_BG_BANNER,
    key: 'void_bg_banner',
    name: 'Void Tattered Banner',
    category: 'background',
    rarity: 'common',
    collision: 'none',
    hardness: 9999,
    breakable: false,
    placeable: false,
    tradeable: false,
    xpValue: 0,
    gemValue: 0,
    stackLimit: 500,
    colorPrimary: '#0b0e14',
    colorSecondary: '#333b4a',
    colorAccent: '#cbd5e1',
    drops: [],
    description: 'Tattered ash-grey hanging banner unique to temporary Void Dungeons.',
  },
  {
    id: ITEM_IDS.VOID_BG_VAULT_RIB,
    key: 'void_bg_vault_rib',
    name: 'Void Vault Rib',
    category: 'background',
    rarity: 'common',
    collision: 'none',
    hardness: 9999,
    breakable: false,
    placeable: false,
    tradeable: false,
    xpValue: 0,
    gemValue: 0,
    stackLimit: 500,
    colorPrimary: '#0b0e14',
    colorSecondary: '#1d222e',
    colorAccent: '#515c70',
    drops: [],
    description: 'Vaulted ceiling arch rib unique to temporary Void Dungeons.',
  },
];
