# Verified Registries, ID Ranges & Test Suites (`/.agent/memory/registries.md`)

> `Last-Verified: 2026-12-25` | **Sources:** `src/game/catalogIds.ts`, `src/game/pondCatalog.ts`, `src/game/catalogRecipes.ts`, `src/game/postfx/qualityConfig.ts`, `vite.config.ts`, `package.json`

---

## 1. Canonical `ITEM_IDS` Numeric Ranges (`src/game/catalogIds.ts`, `src/game/pondCatalog.ts`)
*(Never renumber or reuse shipped IDs; use `src/game/catalogRecipes.ts` for retired ID migrations via `RETIRED_ITEM_IDS`.)*

| Range | Domain | Notes / Highest Verified ID |
|---|---|---|
| `0..3` | Core Primitives | `AIR (0)`, `FIST (1)`, `WRENCH (2)`, `BG_SKY (3)` |
| `10`, `100`, `153` | World Core & Portals | `BEDROCK (10)`, `ENTRANCE_PORTAL (100)`, `WORLD_CORE (153)` |
| `110..114` | Fluids & Parkour | `WATER_SOURCE / SHALLOW_WATER (110)`, `ACID_SOURCE (111)`, `BOUNCE_PAD (112)`, `OCEAN_WATER (113)`, `DARKDEPTH_WATER (114)` |
| `133` | Farming | `FARMING_HOE (133)` |
| `401..473` | Wearables, Armor Sets, Auras & Swords | Core `401..413`, 5 Knight Sets (`414..428`, `435..444`), Auras (`429..434`, `445..448`), Knight Swords (`449..453`), Sci-Fi Sets Biohazard/Cyber/Titan/Marine (`454..473`) |
| `500..541` | GrowPixel Blocks | Core collection blocks (`GP_DIRT`..`GP_BLUEBERRY`) |
| `550..582` | Agricultural Machinery, Utilities, Fertilizers & Shifter Orbs | `SEED_POT (550)`, 5 Matteragen Engines (`551..555`), `ATM_MACHINE (556)`, `VAULTBOX (557)`, `PLOWED_DIRT_SOIL (558)`, `SCENIC_MODULATOR (560)`, `DISPLAY_BLOCK (565)`, `MANNEQUIN (571)`, Shifter Orbs (`561..564`, `568..570`, `572..580`), **`FERTILIZER_RAPID_BLOOM (581)`**, **`FERTILIZER_BOUNTIFUL (582)`** |
| `600..641` | GrowPixel Seeds | Matching seeds for `500..541` |
| `700..784` | Biome Natural Blocks & Seeds | Desert (`700..707`), Arctic (`720..727`), Cave (`740..748`), Biome/Tech Seeds (`750..784`) |
| `1000..1083` | Farmer's Market 20 Custom Crops | Seeds (`1000..1005`, `1030..1043`), Blocks (`1010..1015`, `1050..1063`), Harvested Crops (`1020..1025`, `1070..1083`) |
| `1100..1135` | Sci-Fi Infusion Space Station Pack | Core (`1100..1114`) + Orbital Expansion (`1115..1135`) |
| `1140..1169` | Modern Architectural Pack | 20 Foreground Solid Blocks (`1140..1159`) + 10 Recessed Walls (`1160..1169`) |
| `1200..1224` | 25 Fuelcell Stasis Farmablocks | 5 Matteragen Tiers × 5 Volume States (`FUELCELL_T1_V1`..`FUELCELL_T5_V5`) |
| `1300..1329` | Homeworld Pond, Fishing Core, Aquamint & Aquaponics | `POND_WATER (1300)`, 3 Pond Rods (`1301..1303`), `POND_WATERING_CAN (1304)`, `BIO_CATALYST (1305)`, `BIO_INFUSER / Aquamint Press (1306)`, `TACKLE_BOX (1307)`, `AQUARIUM_TANK (1308)`, 3 Pond Decor (`1309..1311`), 6 Pond Baits (`1312..1317`, `wearableSlot: 'bait'`), 10 Pond Fish (`1318..1327`), `AQUABIT (1328)` & `AQUA_BYTE (1329)` (`stackLimit: 500`, reversible `100:1` Density Forge) |
| `1400..1404` | Void Tower Dungeon & Gateway Attunement | `VOID_DUNGEON_KEY (1400)` (2m gateway window, consumed on entry), `VOID_COIN (1401)` (pooled dungeon currency), `VOID_STONE_BRICK (1402)` (dungeon wall/platform block), `VOID_BARRIER (1403)` (dynamic shatterable ceiling barrier), `VOID_EXIT_PORTAL (1404)` (Summit victory exit) |

---

## 2. Hub Marketplace Storefronts (`src/components/hub/HubMarketplacePage.tsx`)
1. **Farmer's Market (`farmers_market`):** Harvest awning & crate trays; 20 custom seed purchases, Harvest Stand, Farming Hoe, Seed Pots, Pond Water, and 2 Fertilizers.
2. **World & Construction (`world_construction`):** Blueprint drafting grid & corner brackets; Matteragen engines, ATM Machine, Scenic Modulator, Shifter Orbs, and architectural building packs.
3. **Special Wardrobe (`special_wardrobe`):** Gilded velvet gallery with top `+5 Backpack Slots` trunk banner & showcase pedestals; tools, wings, armor sets, and wardrobe cosmetics.
*(Shared pixel-outlined category typography, corner rivets, and icon pedestals live in `marketplaceTheme.tsx`; `STORE_ART` and purchase controls live in `marketplace/marketplaceWidgets.tsx`.)*

---

## 3. Visual FX, Lighting & HUD Registries
- **Visual Settings (`src/game/postfx/qualityConfig.ts`):** Persisted under `localStorage['alterbit_visual_settings']`; tiers `off | low | medium | high | ultra` plus `retroCrt` and `reducedMotion` flags.
- **Crack Families (`src/game/crackTextures.ts`):** `6` material families (`stone | wood | glass | dirt | metal | foliage`) × `CRACK_STAGE_COUNT = 10` (`30×30` -> `60×60` masked overlays) + `HIT_FLASH_DURATION_MS = 90`.
- **HUD Pixel-Art PNG Assets (`public/assets/ui/hud/`):** 11 crisp 16-bit PNGs (`hud-btn-frame-cyan/gold`, `hud-icon-admin/admin-active/bag/bag-open/menu`, `hud-notif-badge`, `profile-crest-emblem`, `profile-plate-admin/player`).

---

## 4. Test & Verification Commands (`package.json`)
- `npm run lint` -> `tsc --noEmit`
- `npm run build` -> `vite build`
- `npm test` -> runs all wired test suites (39 entries; **217/217** passing as of 2026-12-26, including `src/game/dungeon/dungeon.test.ts`, `fishingSliderMath`, `blockTextures30`, `characterArtStyle`, `fishingLoop`, `fishingReelerMath`, `gameAnnouncements`, `gatewayCatalog`, and `wearableWings25D`).
