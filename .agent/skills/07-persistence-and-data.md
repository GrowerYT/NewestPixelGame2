# Deep Skill 07: Solo IndexedDB Persistence, Save Hydration & Backup/Restore

> Covers IndexedDB storage schemas, safe save migration/hydration, retired item sanitization, and portable JSON backups.

---

## 1. Storage Topology (`alteria_offline_local_v1`)
- Local engine state lives in IndexedDB (`IndexedDbOfflineStore` in `src/game/offline/indexedDbStore.ts`).
- Storage keys:
  - `solo_profile_v1`: Currencies, level, XP, masteries (Void, Angler, Crop, Farmablock), inventory, equipped cosmetics, stats.
  - `solo_world_v1`: Complete Homeworld v2 grid (`fg`, `bg`), dimensions, locks, active gateway, machines.
  - `game_config_v1`: Dynamic config overrides.
  - `localStorage['alterbit_visual_settings']`: Quality tiers and post-FX preferences.

---

## 2. Invariant Save Hydration Rules
- **Non-Destructive Defaults:** Never assume existing records possess newly added fields. Always provide safe fallbacks in `typesAndHydration.ts` (`normalizeSoloProfileFromLegacy`, `hydrateAndSanitizeWorld`).
- **Retired Item Sanitization:** Legacy items in `RETIRED_ITEM_IDS` are automatically stripped or converted during hydration to prevent missing-texture crashes.
- **Save Coalescence:** Periodic ticker flushes mutations to IndexedDB asynchronously; explicit `flush()` is executed on pause, world exit, or backup export.

---

## 3. Backup & Recovery Protocol
- Export format `alteria-solo-backup-v1` generates self-contained JSON snapshots.
- Import validates schema version, sanitizes item IDs, and restores world and profile atomically.
