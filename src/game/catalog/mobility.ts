import { ITEM_IDS, type BackMobilityTrait } from "../catalogIds.ts";
import { CATALOG } from "./registry.ts";

/**
 * Explicit central mobility capability registry for back-slot items.
 * Never relies on name-based heuristics: Wings and Propulsion Packs must be explicitly registered here
 * or carry `backMobilityTrait` on their ItemDefinition. Decorative rigs (such as 463 Modular Shoulder
 * Relay Rig) remain excluded.
 */
export const BACK_MOBILITY_REGISTRY: Readonly<Record<number, BackMobilityTrait>> = {
  [ITEM_IDS.WEAR_SKY_WINGS]: 'wings',
  [ITEM_IDS.WEAR_DRAGON_BONE_WINGS]: 'wings',
  [ITEM_IDS.WEAR_ANGEL_WINGS]: 'wings',
  [ITEM_IDS.WEAR_DEMONIC_WINGS]: 'wings',
  [ITEM_IDS.WEAR_LEGENDARY_STELLAR_WINGS]: 'wings',
  [ITEM_IDS.WEAR_MARINE_PROPULSION_PACK]: 'propulsion_pack',
};

export const DECORATIVE_EXCLUDED_BACK_IDS: ReadonlySet<number> = new Set([
  ITEM_IDS.WEAR_LIFESUP_BACKPACK,
  ITEM_IDS.WEAR_SQUIRE_CAPE,
  ITEM_IDS.WEAR_CRIMSON_CLOAK,
  ITEM_IDS.WEAR_PLATINUM_MANTLE,
  ITEM_IDS.WEAR_COSMONITE_MANTLE,
  ITEM_IDS.WEAR_DIVINE_MANTLE,
  ITEM_IDS.WEAR_BIOHAZARD_TANK,
  ITEM_IDS.WEAR_CYBER_OP_RELAY_RIG,
  ITEM_IDS.WEAR_TITAN_FUSION_CORE,
]);

export function getBackMobilityTrait(itemId?: number | null): BackMobilityTrait | null {
  if (!itemId) return null;
  if (DECORATIVE_EXCLUDED_BACK_IDS.has(itemId)) return null;
  const reg = BACK_MOBILITY_REGISTRY[itemId];
  if (reg) return reg;
  const def = CATALOG[itemId];
  if (def?.wearableSlot === 'back' && def.backMobilityTrait) {
    return def.backMobilityTrait;
  }
  return null;
}

export function isWingCapabilityItem(itemId?: number | null): boolean {
  return getBackMobilityTrait(itemId) === 'wings';
}

export function isPropulsionPackItem(itemId?: number | null): boolean {
  return getBackMobilityTrait(itemId) === 'propulsion_pack';
}

export function getMaxAirJumpsForBackItem(itemId?: number | null): number {
  const trait = getBackMobilityTrait(itemId);
  return trait === 'wings' || trait === 'propulsion_pack' ? 1 : 0;
}

export function validateWingsCapabilityRegistry(): { valid: boolean; errors: string[] } {
  const errors: string[] = [];
  for (const def of Object.values(CATALOG)) {
    const hasWingName = /\bwings?\b/i.test(def.name);
    if (hasWingName && def.wearableSlot === 'back') {
      if (getBackMobilityTrait(def.id) !== 'wings') {
        errors.push(`Back wing item ${def.name} (#${def.id}) is missing explicit 'wings' mobility registration.`);
      }
      if (!BACK_MOBILITY_REGISTRY[def.id] && def.backMobilityTrait !== 'wings') {
        errors.push(`Back wing item ${def.name} (#${def.id}) must declare backMobilityTrait: 'wings'.`);
      }
    }
    if (def.backMobilityTrait && def.wearableSlot !== 'back') {
      errors.push(`Item ${def.name} (#${def.id}) declares backMobilityTrait but is not wearableSlot === 'back'.`);
    }
  }
  if (getBackMobilityTrait(ITEM_IDS.WEAR_CYBER_OP_RELAY_RIG) !== null) {
    errors.push('Modular Shoulder Relay Rig (463) must remain decorative with zero mobility trait.');
  }
  return { valid: errors.length === 0, errors };
}
