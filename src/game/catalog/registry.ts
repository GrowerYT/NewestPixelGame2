import { ITEM_IDS, type ItemDefinition } from "../catalogIds.ts";
import { FURNACE_RECIPES, ORE_CRUSHER_RECIPES, RETIRED_ITEM_IDS } from "../catalogRecipes.ts";
import { GEM_STORE_LISTINGS } from "../catalogStore.ts";
import { POND_CATALOG_ENTRIES } from "../pondCatalog.ts";
import { BASE_CATALOG_ITEMS } from "./baseItems.ts";
import { registerArchitecturalCatalogEntries } from "./architecturalPacks.ts";
import { CROP_SPECS, isCropBlock, isCropSeed, registerCropCatalogEntries } from "./crops.ts";
import { FARMABLE_SPECS, isFarmableMiscItem, registerFarmableCatalogEntries } from "./farmables.ts";
import { VOID_DUNGEON_ITEMS } from "../dungeon/dungeonCatalog.ts";

export const CATALOG: Record<number, ItemDefinition> = {
  ...POND_CATALOG_ENTRIES,
  ...BASE_CATALOG_ITEMS,
};

for (const item of VOID_DUNGEON_ITEMS) {
  CATALOG[item.id] = item;
}
registerCropCatalogEntries(CATALOG);
registerArchitecturalCatalogEntries(CATALOG);
registerFarmableCatalogEntries(CATALOG);

export function isStandardBaselineBlock(def: ItemDefinition): boolean {
  if (!def || !def.breakable) return false;
  if (def.category === 'farmable' || (def.id >= 900 && def.id <= 939)) return false;
  if (isCropBlock(def.id) || isCropSeed(def.id) || isFarmableMiscItem(def.id)) return false;
  if (def.id === ITEM_IDS.PLOWED_DIRT_SOIL) return false;
  if (
    def.id === ITEM_IDS.RIFT_STONE ||
    def.id === ITEM_IDS.ORE_CHUNK_COAL ||
    def.id === ITEM_IDS.ORE_CHUNK_COPPER ||
    def.id === ITEM_IDS.ORE_CHUNK_IRON ||
    def.id === ITEM_IDS.ORE_CHUNK_SILVER ||
    def.id === ITEM_IDS.ORE_CHUNK_DIAMOND ||
    def.id === ITEM_IDS.ORE_CHUNK_PLATINUM ||
    def.id === ITEM_IDS.ORE_CHUNK_COSMONITE ||
    def.id === ITEM_IDS.ORE_CHUNK_DIVINIUM
  ) {
    return false;
  }
  return (
    def.category === 'foreground' ||
    def.category === 'background' ||
    def.id === ITEM_IDS.GP_SIGN ||
    def.id === ITEM_IDS.GP_CRAPPY_SIGN ||
    def.id === ITEM_IDS.GP_POINTY_SIGN ||
    def.id === ITEM_IDS.GP_DANGER_SIGN ||
    def.id === ITEM_IDS.SCIFI_HOLO_SIGN ||
    def.id === ITEM_IDS.SCIFI_HAZARD_SIGN ||
    def.id === ITEM_IDS.SCIFI_WAYFINDER_SIGN
  );
}

// Purge all stripped/retired items (fishing, bait, fish, rifts, ores, furnace, crusher, NPCs, locks, guestbook, archive)
for (const retiredId of RETIRED_ITEM_IDS) {
  delete CATALOG[retiredId];
}

for (const def of Object.values(CATALOG)) {
  delete def.spliceIngredients;
  if (def.stackLimit > 1) {
    def.stackLimit = 500;
  }
  if (def.category === 'seed' && !isCropSeed(def.id)) {
    delete CATALOG[def.id];
    continue;
  }
  if (def.seedId && !isCropSeed(def.seedId)) {
    delete def.seedId;
  }
  if (isStandardBaselineBlock(def)) {
    delete def.seedId;
    def.gemValue = 0;
    def.xpValue = 1;
    def.drops = [{ itemId: def.id, chance: 0.125, minQty: 1, maxQty: 1 }];
  }
}

export function getItemDef(id: number): ItemDefinition | undefined {
  return CATALOG[id];
}

export function isForegroundSolid(id: number): boolean {
  const def = CATALOG[id];
  return def ? def.collision === 'solid' : false;
}

export function isForegroundPlatform(id: number): boolean {
  const def = CATALOG[id];
  return def ? def.collision === 'platform' : false;
}

export function validateCatalogReferences(): { valid: boolean; warnings: string[] } {
  const warnings: string[] = [];

  // 1. Validate Block Drops & seedId references
  for (const def of Object.values(CATALOG)) {
    if (def.seedId !== undefined && !CATALOG[def.seedId]) {
      warnings.push(`Item ${def.name} (#${def.id}) had dangling seedId #${def.seedId}; removed.`);
      delete def.seedId;
    }
    if (def.producesTileId !== undefined && !CATALOG[def.producesTileId]) {
      warnings.push(`Seed ${def.name} (#${def.id}) had dangling producesTileId #${def.producesTileId}; removed.`);
      delete def.producesTileId;
    }
    if (Array.isArray(def.drops)) {
      const validDrops = def.drops.filter((d) => {
        if (!CATALOG[d.itemId]) {
          warnings.push(`Item ${def.name} (#${def.id}) had dangling drop itemId #${d.itemId}; stripped.`);
          return false;
        }
        return true;
      });
      if (validDrops.length !== def.drops.length) {
        def.drops =
          validDrops.length > 0
            ? validDrops
            : isStandardBaselineBlock(def)
              ? [{ itemId: def.id, chance: 0.125, minQty: 1, maxQty: 1 }]
              : [];
      }
    }
  }

  // 2. Validate Furnace & Ore Crusher Recipes (remove entire recipe if any input or output is missing)
  for (let i = FURNACE_RECIPES.length - 1; i >= 0; i--) {
    const rec = FURNACE_RECIPES[i];
    const hasMissingInput = rec.inputs.some((inp) => !CATALOG[inp.itemId]);
    const hasMissingOutput = !CATALOG[rec.outputItemId];
    if (hasMissingInput || hasMissingOutput) {
      warnings.push(`Furnace recipe "${rec.id}" referenced missing itemId; disabled recipe.`);
      FURNACE_RECIPES.splice(i, 1);
    }
  }
  for (let i = ORE_CRUSHER_RECIPES.length - 1; i >= 0; i--) {
    const rec = ORE_CRUSHER_RECIPES[i];
    if (!CATALOG[rec.inputItemId] || !CATALOG[rec.outputItemId]) {
      warnings.push(`Ore Crusher recipe "${rec.id}" referenced missing itemId; disabled recipe.`);
      ORE_CRUSHER_RECIPES.splice(i, 1);
    }
  }

  // 3. Validate Gem Store Listings (remove entire listing if icon or any grant is missing)
  for (let i = GEM_STORE_LISTINGS.length - 1; i >= 0; i--) {
    const listing = GEM_STORE_LISTINGS[i];
    const hasMissingGrant = listing.grants.some((g) => !CATALOG[g.itemId]);
    const hasMissingIcon = !CATALOG[listing.iconItemId];
    if (hasMissingGrant || hasMissingIcon) {
      warnings.push(`Gem Store listing "${listing.id}" referenced missing itemId; disabled listing.`);
      GEM_STORE_LISTINGS.splice(i, 1);
    }
  }

  // 4. Validate Crop & Farmable Specs
  for (const crop of CROP_SPECS) {
    if (!CATALOG[crop.seedId] || !CATALOG[crop.blockId] || !CATALOG[crop.cropItemId]) {
      warnings.push(`CropSpec "${crop.keyBase}" has missing catalog entry.`);
    }
  }
  for (const farm of FARMABLE_SPECS) {
    if (!CATALOG[farm.id]) {
      warnings.push(`FarmableSpec "${farm.key}" has missing catalog entry.`);
    }
  }

  for (const w of warnings) {
    console.warn(`[CatalogValidator] ${w}`);
  }

  return { valid: warnings.length === 0, warnings };
}

/**
 * Immutable hardcoded baseline snapshot of every item in CATALOG so server restarts
 * or missing database overrides always fall back cleanly to verified default values.
 */
export const BASELINE_CATALOG_SNAPSHOT: Record<number, ItemDefinition> = JSON.parse(
  JSON.stringify(CATALOG)
) as Record<number, ItemDefinition>;

/**
 * Merges an external JSON Item Catalogue dataset into CATALOG while preserving
 * hardcoded default baselines for any unspecified attributes and normalizing stackLimit <= 500.
 */
export function mergeBaselineCatalogDataset(
  dataset: Array<Partial<ItemDefinition> & { id: number }> | Record<string, Partial<ItemDefinition>>
): { added: number; updated: number } {
  const entries = Array.isArray(dataset)
    ? dataset
    : Object.entries(dataset).map(([k, v]) => ({ ...v, id: Number(v.id ?? k) }));
  let added = 0;
  let updated = 0;
  for (const raw of entries) {
    const id = Number(raw?.id);
    if (!Number.isInteger(id) || id <= 0) continue;
    const existing = CATALOG[id];
    if (existing) {
      Object.assign(existing, raw);
      if (existing.stackLimit > 1) existing.stackLimit = 500;
      updated += 1;
    } else {
      const created: ItemDefinition = {
        ...raw,
        id,
        key: String(raw.key || `item_${id}`),
        name: String(raw.name || `Item #${id}`),
        description: String(raw.description || ''),
        category: raw.category || 'foreground',
        rarity: raw.rarity || 'common',
        stackLimit: raw.stackLimit === 1 ? 1 : 500,
        collision: raw.collision || 'solid',
        breakable: raw.breakable ?? true,
        hardness: raw.hardness ?? 3,
        placeable: raw.placeable ?? true,
        tradeable: raw.tradeable ?? true,
        gemValue: raw.gemValue ?? 0,
        xpValue: raw.xpValue ?? 1,
        colorPrimary: raw.colorPrimary || '#94a3b8',
        colorSecondary: raw.colorSecondary || '#475569',
        colorAccent: raw.colorAccent || '#e2e8f0',
      };
      if (created.stackLimit > 1) created.stackLimit = 500;
      CATALOG[id] = created;
      added += 1;
    }
  }
  return { added, updated };
}
