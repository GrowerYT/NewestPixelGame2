# Verified Project Architecture (`/.agent/memory/architecture.md`)

> `Last-Verified: 2026-12-26` | Reconstructed strictly from live repository inspection.

---

## 1. Runtime & Build Stack
- **Client:** React `19.0.1` + TypeScript `7.0.2` + Tailwind CSS v4 (`@tailwindcss/vite`) + Vite `8.3.0` (`index.html`, `src/main.tsx`, `src/App.tsx`).
- **Server / Host (`server.ts`):** Express `4.21.2` running via `tsx server.ts` on **port `3000`** (`vite.middlewares` mounted in dev; static `dist/` served in production). No backend DB or multi-player server required; the game is a fully self-contained single-player offline sandbox.
- **Build Pipeline (`vite.config.ts`):** Custom `alteria-sprite-asset-pipeline` plugin adds ETag/304 headers in dev/preview, prunes unreferenced `public/assets/aistudio/` dumps from `dist/`, losslessly re-compresses PNGs (cached in `node_modules/.vite/sprite-opt-cache`), minifies SVGs, and emits `dist/assets/sprite-manifest.json`.
- **Persistence:**
  - **IndexedDB (`alteria_offline_local_v1`) via `src/game/offline/indexedDbStore.ts` & `localVirtualServer.ts`:** Stores solo profile (`solo_profile_v1`), world state (`solo_world_v1`), and game config (`game_config_v1`) with fallback to `localStorage` / memory, legacy multi-account save migration, retired-item sanitization, and portable JSON backup/restore.
  - **Visual Settings (`localStorage` key `alterbit_visual_settings`):** Persists `VisualSettings` (`quality`, `retroCrt`, `reducedMotion`) via `src/game/postfx/qualityConfig.ts`.

---

## 2. Client Architecture (`src/`)
- **Game Engine & Logic (`src/game/` — 12 domain subfolders + 83 barrel shims):**
  - `src/game/core/` (19 files): `constants`, `config`, `rules`, `network`, `audio`, `physics`, `orientation`, `haptics`, `motionSmoothing`, `openingFrameTick`, `authTransitionController`, `worldTransitionController`, `artTheme`, `uiTheme`, `uiTextureTheme`, `format`, `gems`, `version`, `index`.
  - `src/game/catalog/` (12 files): `baseItems`, `farmables`, `crops`, `architecturalPacks`, `economy`, `registry`, `mobility`, `catalogIds`, `catalogRecipes`, `catalogStore`, `pondCatalog`, `index`.
  - `src/game/world/` (7 files): `worldGen`, `homeworld`, `fluids`, `tileRegistry`, `gatewayCatalog`, `gameAnnouncements`, `index`.
  - `src/game/dungeon/` (6 files): `dungeonCatalog`, `dungeonGenerator`, `dungeonSimulation`, `dungeonEnemyRig`, `dungeonArt`, `dungeon.test.ts`.
  - `src/game/engine/` (10 files): `engineHelpers`, `tileRenderer`, `particleEffects`, `postFxPass`, `engineBackdrops`, `engineChunkCache`, `engineDecor`, `engineOverlay`, `enginePool`, `index` (orchestrated by `src/game/engine.ts`).
  - `src/game/fishing/` (7 files): `config`, `data`, `helpers`, `controller`, `scoring`, `fishingReelerMath`, `index`.
  - `src/game/art/` (22 files incl. `catalogArt30/`): `primitives`, `coreItems`, `wearablesItems`, `specialItems`, `index`, plus `blockTextures30`, `blockOverhang25D`, `crackTextures`, `cropArt`, `depthShadowPolish`, `farmableArt`, `fishingArt`, `generatorSprites`, `itemTexture25D`, `modernStructuralArt30`, `pixelArt`, `pondArt`, `sceneryThemeRenderers`, `sceneryThemeRenderersPart2`, `textureOverrides`, `tileAtlas`.
  - `src/game/wearables/` (7 files): `playerSpriteHD`, `characterArtStyle`, `wearableKnightAuraArt`, `wearableHandItemArt`, `wearableSciFiArmorArt`, `wearableWings25D`, `index`.
  - `src/game/offline/` (9 files incl. `server/`): `localVirtualServer.ts` (facade), `indexedDbStore.ts`, `server/typesAndHydration.ts`, `server/homeworldHandlers.ts`, `server/storeVendorHandlers.ts`, `server/worldTileHandlers.ts`, `server/tileActionHandlers.ts`, `server/adminHandlers.ts`, `localVirtualServer.test.ts`.
  - Rendering Pipelines: `lighting/` (3 files), `postfx/` (3 files), `atmosphere/` (4 files).
  - Compatibility Shims: 83 top-level `src/game/*.ts` barrels preserve every legacy import path.
- **UI, Styles & Contexts (`src/components/`, `src/contexts/`, `src/styles/`):**
  - `src/styles/` — 5 ordered CSS partials (`01-base-and-tokens.css` .. `05-dark-glass-theme.css`) imported from `src/index.css` right after `@import "tailwindcss";`.
  - `src/contexts/GameActionsContext.tsx` — Centralized HUD action router.
  - `src/components/hub/` — `HubWorldsPage` (`My Homeworld` signboard), `HubProfilePage`, `HubMarketplacePage` (3 bespoke stores), `marketplaceTheme.tsx`, `marketplace/marketplaceWidgets.tsx`, `HubAvatarStage`, `hubLogic`, `hubProfileBanners`, `useHubViewport`.
  - `src/components/hud/` — `GameHudControls.tsx`, `inventory/inventoryHelpers.tsx`, Inventory/Wardrobe drawers, Hotbar dock, Profile, DisplayBlock, Mannequin, `DungeonHud`, `AnnouncementsBoardModal`, `GatewayPanelModal`, `HomeworldOverviewModal`, `HomeworldPondTab`, `AquariumTankModal`, `BioInfuserModal` (Aquamint Press), `FishingStationModal`, `FishingMinigameHud`, `FishingCatchCard`, `ProviderManagementModal`, `ScenicModulator`, `TileInspect`, `VisualFxSettingsPanel`, `PauseMenu`, `DeveloperToolPanelModal`, `hudPixelIcons.tsx`, `plazaTextures.ts` (modal backdrops + header props).
  - Top-Level Modals/Screens: `TitleScreen`, `ModeSelection` (enlarged pixel-art `PIXABYTE REALMS` title), `LoadingScreen`, `GameHud`, `AlteriaWindow`, `MachinePanels`, `PlayExploreBackdrop` (static ES-imported cosmic backdrop).
