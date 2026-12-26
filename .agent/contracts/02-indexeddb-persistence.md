# Contract 02: IndexedDB Solo Persistence & Save Hydration (`/.agent/contracts/02-indexeddb-persistence.md`)

> `Last-Verified: 2026-12-26` | **Sources:** `src/game/offline/indexedDbStore.ts`, `src/game/offline/localVirtualServer.ts`, `src/game/postfx/qualityConfig.ts`

---

## 1. IndexedDB Database Architecture (`alteria_offline_local_v1`)
All player progress, world layout, and game settings are persisted locally in client-side IndexedDB (with `localStorage` and in-memory fallbacks when storage is blocked):

| Store Key | Entity Interface | Location | Contents |
|---|---|---|---|
| `solo_profile_v1` | `SoloProfileRecord` | `typesAndHydration.ts` | Player currencies (`gems`, `alterbits`, `pixobytes`), base stats (`xp`, `level`), masteries (`cropMasteryXp/Level`, `farmablockMasteryXp/Level`, `voidMasteryXp/Level`, `anglerMasteryXp/Level`), inventory slots, equipped wearables, claimed achievements, watering can charges. |
| `solo_world_v1` | `WorldState` | `worldGen.ts` | Complete player Homeworld v2 state: dimensions (`width`, `height`, `buildWidth`, `buildHeight`, `sizeTier`), tile grids (`fg`, `bg`), active gateway record (`activeGateway`), plant states, locks, Matteragen engines, ATMs, tackle boxes, and display blocks. |
| `game_config_v1` | `GameConfig` | `config.ts` | Gameplay rates, multipliers, and store catalogs. |
| `localStorage['alterbit_visual_settings']` | `VisualSettings` | `qualityConfig.ts` | Client visual quality tier (`off|low|medium|high|ultra`), `retroCrt`, and `reducedMotion` flags. |

---

## 2. Invariant Save Hydration Rules
1. **Never Throw on Undefined Fields:** All profile and world fields introduced in updates must be optional in TypeScript interfaces and assigned defaults during `hydrateAndSanitizeWorld()` or `normalizeSoloProfileFromLegacy()`.
2. **Sanitize Retired IDs:** Deprecated item IDs (`RETIRED_ITEM_IDS`) are purged from inventory and hotbar slots during hydration to prevent runtime renderer crashes.
3. **Save Coalescence:** Write operations (`persistProfile()`, `persistWorld()`) are asynchronous and flushed before scene exits or backup downloads.
4. **Portable JSON Backups:** Export and import payloads use schema `alteria-solo-backup-v1` containing timestamp, app version, full profile, active world, and game config.
