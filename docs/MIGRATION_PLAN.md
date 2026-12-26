# PixaByte Realms — 4-Phase Reconstruction & Migration Plan

> **Scope:** Complete file-by-file and function-by-function mapping of all **`308` source & test files** (`249` non-shim files + `59` flat re-export shims + `41` test suites) and root infrastructure files from the current layout into the 5-layer standalone game architecture (`src/data/`, `src/engine/authority/`, `src/engine/bridge/`, `src/engine/client/`, `src/ui/`).
>
> **Safety Guarantee:** Each phase is independently shippable, preserves **100% IndexedDB save compatibility** (`alteria_offline_local_v1`, Homeworld v4, JSON backups), and must pass `npm run lint`, `npm run build`, and all `41` test suites (`224+` tests) before advancing to the next phase.

---

## Global Migration Rules

1. **Strangler-Fig Cutover**: During each phase, create the target layered modules first, move/split logic cleanly, update imports, verify tests & build, and only delete legacy files/shims once zero imports reference them.
2. **Zero Silent Feature Loss**: Every constant, physics quirk, catalog ID, render pass, and modal action documented in `docs/GDD.md` must map to an explicit destination below.
3. **59 Root Shims Retirement**: All `59` single-line `src/game/*.ts` re-export shims are retired progressively as their backing domains move (Phase A removes data shims, Phase B removes client/art/renderer shims, Phase C removes authority/protocol shims).
4. **Root & Static Assets (Preserved In Place)**:
   - `index.html`, `metadata.json`, `package.json`, `tsconfig.json` (add path aliases `@data/*`, `@authority/*`, `@bridge/*`, `@client/*`, `@ui/*`), `vite.config.ts`, `eslint.config.mjs`, `server.ts`, `.env.example`, `.gitignore`
   - `public/favicon.ico`, `public/assets/player-default.png`, `public/assets/aistudio/*.png` (6 files), `public/assets/ui/hud/*.png` (11 files)

---

## Phase A: Data Registry (`src/data/`)

**Objective:** Extract all pure, immutable game constants, item catalogs, recipes, store listings, curves, lighting/atmosphere tables, and visual metadata into `src/data/` with **zero DOM, Canvas, IndexedDB, or React imports**.

### A.1 File & Function Mapping
| Current File (Lines) | Key Exports / Functions | Target Destination in `src/data/` | Migration Action |
|---|---|---|---|
| `src/game/core/constants.ts` (130L) | `TILE_SIZE`, `WORLD_WIDTH/HEIGHT`, `BEDROCK_ROWS`, `PLAYER_WIDTH/HEIGHT`, `PLAYER_VISUAL_OUTLINE_BANDS`, physics & slot constants | `src/data/constants/world.ts`, `src/data/constants/player.ts`, `src/data/constants/economy.ts` | Split cleanly by domain; re-export via `src/data/constants/index.ts`. |
| `src/game/core/version.ts` (146L) | `APP_NAME`, `APP_VERSION_BASE`, `formatAppVersion` | `src/data/constants/version.ts` | Move intact. |
| `src/game/core/gems.ts` (295L) | `WORLD_DROP_FRAME_SIZE`, `WORLD_DROP_ICON_SIZE`, `GEM_DENOMINATIONS`, `GEM_TIERS`, greedy gem combine helpers | `src/data/constants/gems.ts` | Move intact (pure math + tier specs). |
| `src/game/core/format.ts` (25L) | `formatHudNumber`, `formatHudFixed` | `src/data/constants/format.ts` | Move intact. |
| `src/game/core/config.ts` (1208L) | `GameMechanicsConfig`, `DEFAULT_GAME_CONFIG`, `DatasetProgressionCurve`, `resolveDatasetLevelRequirement`, `getActiveDatasetConfig` | `src/data/config/mechanicsConfig.ts` | Separate pure schema/defaults from runtime mutable override holder (override holder moves to `bridge` in Phase C). |
| `src/game/catalog/catalogIds.ts` (780L) | `ITEM_IDS` (`571` keys), `ItemCategory`, `CollisionType`, `WearableSlot`, `ItemDefinition` | `src/data/items/ids.ts` | Move intact. |
| `src/game/catalog/baseItems.ts` (4129L) | `BASE_CATALOG_ITEMS` | `src/data/items/baseBlocks.ts`, `src/data/items/wearables.ts`, `src/data/items/interactive.ts` | Split `4,129`-line monolith into logical category tables without altering a single ID or property. |
| `src/game/catalog/architecturalPacks.ts` (971L) | `registerArchitecturalCatalogEntries` | `src/data/items/architectural.ts` | Convert mutating registration into exported readonly array merged by `registry.ts`. |
| `src/game/catalog/crops.ts` (633L) | `CROP_SPECS` (20), `FERTILIZER_SPECS` (2), `getCropSpec`, `isCropSeed` | `src/data/items/crops.ts` | Move intact. |
| `src/game/catalog/farmables.ts` (239L) | `FARMABLE_SPECS` (25), `MATTERAGEN_TIER_FILTER_DEFAULTS`, `getFarmableSpec` | `src/data/items/farmables.ts` | Move intact. |
| `src/game/catalog/economy.ts` (242L) | `getMatteragenIntervalMs`, `getMatteragenGenerationPool`, `rollMatteragenYield`, `MATTERAGEN_UPGRADE_COSTS` | `src/data/items/matteragenEconomy.ts` | Move pure balance tables & deterministic roll helpers. |
| `src/game/catalog/mobility.ts` (77L) | `BACK_MOBILITY_REGISTRY`, `getBackMobilityTrait`, `getMaxAirJumpsForBackItem` | `src/data/items/mobility.ts` | Move intact. |
| `src/game/catalog/pondCatalog.ts` (1490L) | `POND_ITEM_IDS`, `POND_TIER_SPECS`, `POND_FISH_SPECS` (10), `POND_ROD_SPECS` (3), `POND_BAIT_SPECS` (6), Mk/Lv curves, catch rolls | `src/data/items/pond.ts` | Split static definitions (`pondItems.ts`) and pure pond math/curves (`pondCurves.ts`) under `src/data/items/pond/`. |
| `src/game/catalog/catalogStore.ts` (1037L) | `GEM_STORE_LISTINGS` (55), `ACHIEVEMENTS` (5), `SCENERY_THEME_SPECS` (16), `SHIFTER_ORB_THEME_MAP` | `src/data/items/store.ts` & `src/data/visuals/sceneryThemes.ts` | Split store/achievements from scenery theme specs. |
| `src/game/catalog/catalogRecipes.ts` (100L) | `SPLICE_RECIPES`, `GROWPIXEL_COLLECTION_IDS` | `src/data/items/recipes.ts` | Move intact. |
| `src/game/catalog/registry.ts` (229L) & `index.ts` (10L) | `CATALOG` (`306` items), `getItemDef`, `isForegroundSolid`, `isForegroundPlatform`, `validateCatalogReferences` | `src/data/items/registry.ts` & `src/data/items/index.ts` | Build frozen lookup map cleanly from all category arrays. |
| `src/game/world/gatewayCatalog.ts` (113L) | `GATEWAY_KEY_SPECS`, `getActiveGatewayState`, `formatGatewayCountdown` | `src/data/items/gateway.ts` | Move intact. |
| `src/game/dungeon/dungeonCatalog.ts` (656L) | `DUNGEON_ENEMY_SPECS` (6), `DUNGEON_POTION_SPECS` (4), `DUNGEON_BASE_PLAYER_STATS`, `DUNGEON_KEY_PRICES`, scaling formulas | `src/data/items/dungeon.ts` | Move intact. |
| `src/game/fishing/config.ts` (462L), `data.ts` (1253L), `helpers.ts` (899L), `scoring.ts` (114L), `index.ts` (6L) | `DEFAULT_FISHING_RODS`, species profiles, archetypes, `FISHING_SCORE_*`, bait/fish/rod predicates | `src/data/fishing/profiles.ts`, `src/data/fishing/config.ts`, `src/data/fishing/scoring.ts` | Extract all static fishing tables & pure scoring formulas into `src/data/fishing/`. |
| `src/game/core/artTheme.ts` (170L), `uiTextureTheme.ts` (89L), `uiTheme.ts` (52L) | `BLOCKGROVE_ART_THEME`, `deriveColorRamp`, `pixelHash`, `COSMIC_CANVAS_FONTS`, UI texture tokens | `src/data/visuals/artTheme.ts`, `src/data/visuals/uiTokens.ts` | Move pure palette/color math into `src/data/visuals/`. |
| `src/game/lighting/lightCatalog.ts` (369L) | `PLAYER_AURA_LIGHT`, `getTileLightEmission`, `getTileLightAttenuation`, `getBiomeLightingTint` | `src/data/visuals/lightCatalog.ts` | Move intact. |
| `src/game/atmosphere/atmosphereProfiles.ts` (1263L) | `AtmosphereKey`, weather particle & volumetric specs per scenery theme | `src/data/visuals/atmosphereProfiles.ts` | Move intact. |
| `src/game/postfx/qualityConfig.ts` (133L) | `VISUAL_QUALITY_TIERS`, `VisualSettings`, defaults | `src/data/visuals/qualityConfig.ts` | Pure tier definitions stay in `src/data/`; `localStorage` read/write moves to `src/engine/client/core/Preferences.ts`. |
| `src/game/world/gameAnnouncements.ts` (120L) | `GAME_ANNOUNCEMENTS`, `getSortedAnnouncements` | `src/data/visuals/announcements.ts` | Static entries in `src/data/`; `localStorage` last-seen key moves to client preferences. |
| `src/game/core/orientation.ts` (523L) | `ZOOM_VIEW_PRESETS` (`1..5`), `resolveContinuousUniversalViewScale`, orientation helpers | `src/data/constants/viewport.ts` & `src/engine/client/core/ViewportMetrics.ts` | Pure zoom presets & math to `src/data/`; DOM `window` listeners to `engine/client`. |

### A.2 Shims Deleted in Phase A (`15` shims)
`artTheme.ts`, `catalog.ts`, `catalogIds.ts`, `catalogRecipes.ts`, `catalogStore.ts`, `config.ts`, `constants.ts`, `format.ts`, `gameAnnouncements.ts`, `gatewayCatalog.ts`, `gems.ts`, `pondCatalog.ts`, `uiTextureTheme.ts`, `uiTheme.ts`, `version.ts`.

### A.3 Phase A Test Migration & Exit Gate
- Move/repoint: `crops.test.ts`, `pond.test.ts`, `gatewayCatalog.test.ts`, `gameAnnouncements.test.ts`, `uiTextureTheme.test.ts`, `orientation.test.ts` → `src/data/**/*.test.ts`.
- **Exit Gate**: Zero `window`/`document`/`react` imports in `src/data/`; `validateCatalogReferences()` passes for all `306` items; `npm run lint`, `npm run build`, and all `224+` tests pass.

---

## Phase B: Client Loop & Pixel Renderer (`src/engine/client/`)

**Objective:** Decompose the `7,170`-line `src/game/engine.ts` god object into a clean standalone game loop, physics predictor, input system, camera system, asset/sprite pipeline, modular render passes, client mini-simulations (Fishing & Void Dungeon), and WebAudio/Haptics services — with **zero React imports**.

### B.1 Decomposing `src/game/engine.ts` (`7,170` lines, `112` methods)
| `engine.ts` Method Group (Line Ranges) | Target Module in `src/engine/client/` | Responsibility |
|---|---|---|
| `constructor` (L523), `update` (L3740), `getFrameMetrics` (L3714), `destroy` (L672), `setMode` (L1081) | `core/GameLoop.ts` + `core/SceneManager.ts` + `ClientEngine.ts` | Fixed `60Hz` physics accumulator (`FIXED_PHYSICS_DT`, max 4 substeps), frame pacing metrics, scene lifecycle (`title` / `world` / `dungeon`). |
| `bindEvents` (L648), `onKeyDown/Up` (L818–869), `updatePointerCoords` (L871), `resetDragStroke` (L800), `enqueueBresenhamTiles` (L878), `resolveStrokeModeForTile` (L910), `setTouchMove/Jump/Punch/PunchStick` (L1045–1080) | `core/InputSystem.ts` | Unified desktop keyboard/pointer + Bresenham drag interpolation + mobile touch controls; emits high-level `InputIntent`s. |
| `handleResize` (L592), `getPlayerZoomScale`..`applyEffectiveViewScale` (L1250–1303), `snapCameraToPlayer` (L3696), fishing macro zoom | `core/CameraSystem.ts` | Sub-pixel smooth follow, 5 zoom presets (`1..5`), fishing macro zoom, world-to-tile & screen-to-world projection. |
| `getTargetTileFromCursor/Facing/Joystick` (L2738–2893), `getEffectiveInteractItemId`..`emitInspectAt` (L2894–3142), `detectSmartContextAt`..`triggerContextAction` (L3511–3621), `stepNearbyPromptScan` (L1548) | `core/InteractionController.ts` | 3.05-tile reach resolution, Wrench inspectability, smart context action detection, Vaultbox/FishArchive/Matteragen placement modes. |
| `setFishingCast`..`triggerFishingVisualPulse` (L1325–1432), `refreshPondHotspots`..`getFishableSurfaceTargets` (L1775–1920) | `simulation/FishingWorldCoordinator.ts` | Coordinates `FishingController` state with world hotspots, bobber physics FX, leap/escape animations, and audio cues. |
| `useDungeonPotion`..`flushDungeonEvents` (L1433–1547) | `simulation/DungeonWorldCoordinator.ts` | Drives `DungeonSimulation` ticks, player melee attacks, potion hotkeys `1–3`, exit activation `E`, and completion emission. |
| `particleHost`..`spawnPopup` (L3622–3695), `pushBrushTrail` (L3497), `triggerImpactShockwave` (L770) | `simulation/ParticleSystem.ts` | Pooled multi-shape particles, tile spring-pop & damage crack animation registry, floating text popups. |
| `applyWorldResized` (L1161), `applyFluidDeltas` (L1956), `paintLayerTile` (L2024), `rebuildWorldLayer` (L2123), `syncPresenceAndDrops`..`removeDrop` (L2160–2737), `reconcileServerPose` (L2146) | `core/WorldClientState.ts` | Holds client read-only mirror of `WorldState`, remote player interpolation, drop interpolation, chunk invalidation hooks. |
| `render()` (L4332–7088) broken into sequential passes | `rendering/RenderPipeline.ts` + 8 focused pass modules: `BackdropPass`, `AtmospherePass`, `TerrainChunkCache`, `WorldEntitiesPass`, `FluidOverlayPass`, `FishingWorldPass`, `OverlayAndHudPass`, `LightingPostFxPass` | Exact Pass 1 → Pass 10 pixel-accurate render pipeline (`imageSmoothingEnabled = false`, 2px/texel, frameless 5-tier gems, `30×30` Dark Glass drop frames, 3-state Matteragen/ATM, front-layer 8-neighbor/4-corner seamless fluids). |

### B.2 Remaining Client, Art, Physics, Simulation & Audio Files
| Current File (Lines) | Key Exports / Logic | Target Destination in `src/engine/client/` |
|---|---|---|
| `src/game/core/physics.ts` (550L) | `stepPlayerPhysics`, `getPlayerVisualBounds`, `getPlayerVisualContourBands`, `clampAirJumpsForEquipment`, `createPlayerBody` | `core/PhysicsPredictor.ts` (preserves all 4 contour bands, 35px nameplate air-space, apex hang-time, short-hop cut, ice/water/bounce quirks) |
| `src/game/core/motionSmoothing.ts` (338L) | `FIXED_PHYSICS_DT`, `expDamp`, `stepSmoothCamera`, `stepSmoothPlayerVisual`, `FramePacingMonitor`, `applySquashImpulse` | `core/MotionSmoothing.ts` |
| `src/game/core/openingFrameTick.ts` (134L) | `openingFrameTick`, `triggerOpeningFrameTick` | `core/OpeningFrameTick.ts` |
| `src/game/core/authTransitionController.ts` (543L) & `worldTransitionController.ts` (624L) | Deterministic Auth & World transition state machines | `core/TransitionControllers.ts` |
| `src/game/core/audio.ts` (2440L) | `soundEngine`, `SoundMaterial`, `createFishingAudioHooks` | `audio/SoundEngine.ts` (optionally split `audio/FishingAudioHooks.ts`) |
| `src/game/core/haptics.ts` (195L) | `HapticFeedbackService`, `hapticService` | `audio/HapticsService.ts` |
| `src/game/fishing/controller.ts` (1886L) & `fishingReelerMath.ts` (590L) | `FishingMinigameController`, rotary reeler angular math | `simulation/FishingController.ts` & `simulation/FishingReelerMath.ts` |
| `src/game/dungeon/dungeonSimulation.ts` (771L) | `createDungeonRunState`, `stepDungeonSimulation`, `performPlayerDungeonAttack`, `useDungeonPotionSlot`, `tryActivateDungeonExit` | `simulation/DungeonSimulation.ts` |
| `src/game/dungeon/dungeonArt.ts` (551L) & `dungeonEnemyRig.ts` (589L) | Void tiles, braziers, motes, lootboxes, coins, projectiles, articulated `TEX=2` enemies | `assets/DungeonArtRenderer.ts` & `assets/DungeonEnemyRig.ts` |
| `src/game/engine/engineBackdrops.ts` (2358L), `src/game/art/sceneryThemeRenderers.ts` (1389L), `sceneryThemeRenderersPart2.ts` (1046L) | All 16 Shifter Orb & biome parallax backdrops | `rendering/backdrops/` (`CoreBackdrops.ts`, `CosmicBackdrops.ts`, `NatureBackdrops.ts`) |
| `src/game/engine/engineChunkCache.ts` (159L), `tileRenderer.ts` (572L), `engineOverlay.ts` (148L), `engineDecor.ts` (1123L), `engineHelpers.ts` (405L), `enginePool.ts` (50L), `particleEffects.ts` (151L), `postFxPass.ts` (245L), `index.ts` (10L) | Chunk cache, seamless edge tile painting, overlay helpers, decor cards, object pool, particle helpers, post-FX host | Absorbed cleanly into `rendering/TerrainChunkCache.ts`, `rendering/WorldEntitiesPass.ts`, `rendering/OverlayAndHudPass.ts`, `rendering/LightingPostFxPass.ts`, `simulation/ParticleSystem.ts`, `core/ObjectPool.ts` |
| `src/game/atmosphere/atmosphereEngine.ts` (377L) & `atmosphereRenderer.ts` (522L) | Weather particle sim, theme morphing, midground/foreground atmospheric rendering | `rendering/AtmospherePass.ts` |
| `src/game/lighting/lightingEngine.ts` (311L) | `LightingEngine` tile lightmap propagation | `rendering/LightingEngine.ts` |
| `src/game/postfx/shaders.ts` (216L) & `webglPostFx.ts` (489L) | WebGL2 Kawase bloom, lighting composite, shockwave shaders | `rendering/postfx/Shaders.ts` & `rendering/postfx/WebGLPostFxPipeline.ts` |
| `src/game/art/tileAtlas.ts` (136L), `textureOverrides.ts` (275L), `pixelArt.ts` (1053L), `index.ts` (18L) | `sharedTileAtlas`, join-mode rules, cache invalidation, master sprite resolver | `assets/SpriteAtlas.ts`, `assets/TileJoinRules.ts`, `assets/SpriteResolver.ts` |
| `src/game/art/blockTextures30.ts` (2266L), `modernStructuralArt30.ts` (1113L), `blockOverhang25D.ts` (551L), `itemTexture25D.ts` (785L), `depthShadowPolish.ts` (305L), `crackTextures.ts` (798L) | `30×30` block textures, modern tiles, 2.5D overhangs & bevels, depth shadow polish, material cracks & hit flash | `assets/blocks/` (`BlockTextures30.ts`, `ModernStructural30.ts`, `BlockOverhang25D.ts`, `ItemTexture25D.ts`, `DepthShadowPolish.ts`, `CrackTextures.ts`) |
| `src/game/art/catalogArt30/` (`coreItems.ts` 1400L, `specialItems.ts` 1214L, `wearablesItems.ts` 1265L, `primitives.ts` 762L, `index.ts` 168L) | Procedural `30×30` item icon & sprite drawers | `assets/items/` (`Primitives30.ts`, `CoreItems30.ts`, `SpecialItems30.ts`, `WearablesItems30.ts`, `index.ts`) |
| `src/game/art/crops/` (`primitives.ts` 1038L, `produceArt30.ts` 630L, `stageRenderersA.ts` 582L, `stageRenderersB.ts` 561L) & `cropArt.ts` (229L) | 5-stage crop growth & produce pixel art | `assets/crops/` (exact same modular structure) |
| `src/game/art/farmableArt.ts` (583L), `gemArt.ts` (285L), `pondArt.ts` (949L), `fishingArt.ts` (1589L), `generatorSprites.ts` (352L) | Gem-Cell art, 5-tier gem sprites, pond & fishing UI/world art, high-DPI `240×240` Matteragen loader | `assets/items/FarmableArt.ts`, `assets/items/GemArt.ts`, `assets/items/PondArt.ts`, `assets/items/FishingArt.ts`, `assets/items/GeneratorSprites.ts` |
| `src/game/wearables/` (`characterArtStyle.ts` 641L, `playerSpriteHD.ts` 3322L, `wearableHandItemArt.ts` 2015L, `wearableKnightAuraArt.ts` 2967L, `wearableSciFiArmorArt.ts` 1541L, `wearableWings25D.ts` 1247L, `index.ts` 7L) | Articulated HD player sprite, hand tools/slashes, Knight armor/auras, Sci-Fi armor, 2.5D animated wings | `assets/character/` (preserving modular split per armor/wing family) |

### B.3 Shims Deleted in Phase B (`39` shims)
`audio.ts`, `authTransitionController.ts`, `blockOverhang25D.ts`, `blockTextures30.ts`, `catalogArt30.ts`, `characterArtStyle.ts`, `crackTextures.ts`, `cropArt.ts`, `depthShadowPolish.ts`, `engineBackdrops.ts`, `engineChunkCache.ts`, `engineDecor.ts`, `engineOverlay.ts`, `enginePool.ts`, `farmableArt.ts`, `fishing.ts`, `fishingArt.ts`, `fishingReelerMath.ts`, `generatorSprites.ts`, `haptics.ts`, `itemTexture25D.ts`, `modernStructuralArt30.ts`, `motionSmoothing.ts`, `openingFrameTick.ts`, `orientation.ts`, `physics.ts`, `pixelArt.ts`, `playerSpriteHD.ts`, `pondArt.ts`, `sceneryThemeRenderers.ts`, `sceneryThemeRenderersPart2.ts`, `textureOverrides.ts`, `tileAtlas.ts`, `wearableHandItemArt.ts`, `wearableKnightAuraArt.ts`, `wearableSciFiArmorArt.ts`, `wearableWings25D.ts`, `worldTransitionController.ts` (plus `core/index.ts`, `art/index.ts`, `wearables/index.ts`, `engine/index.ts` retired).

### B.4 Phase B Test Migration & Exit Gate
- Move/repoint `22` client/art/sim test suites: `atmosphere.test.ts`, `authTransitionController.test.ts`, `blockOverhang25D.test.ts`, `blockTextures30.test.ts`, `characterArtStyle.test.ts`, `crackTextures.test.ts`, `cropArt.test.ts`, `depthShadowPolish.test.ts`, `dungeon.test.ts`, `engineBackdrops.test.ts`, `fishingLoop.test.ts`, `fishingReelerMath.test.ts`, `gameplayImprovements.test.ts`, `haptics.test.ts`, `itemTexture25D.test.ts`, `lightingEngine.test.ts`, `wearableHandItemArt.test.ts`, `wearableWings25D.test.ts`, `worldTransitionController.test.ts`, plus `tests/catalogArt30.test.ts`, `tests/farmableBlocksArt.test.ts`, `tests/tree-growth.test.ts`.
- **Exit Gate**: Zero `react` imports anywhere inside `src/engine/client/`; canvas renders identically (pixel-crisp 2px/texel, drops, fluids, lighting, dungeon, fishing); `npm run lint`, `npm run build`, and all `224+` tests pass.

---

## Phase C: Authority Boundary & Bridge (`src/engine/authority/` + `src/engine/bridge/`)

**Objective:** Isolate all authoritative world/profile/economy simulation and IndexedDB persistence inside `src/engine/authority/` (100% headless Node-runnable), replace the `1,870`-line legacy WebSocket `network.ts` wrapper with a lean typed `CommandBus` + atomic `GameStore` in `src/engine/bridge/`, and remove all `32` ad-hoc React callbacks from the game engine.

### C.1 Authority Layer Mapping (`src/engine/authority/`)
| Current File (Lines) | Key Exports / Functions | Target Destination in `src/engine/authority/` |
|---|---|---|
| `src/game/offline/localVirtualServer.ts` (1451L) | `LocalVirtualServer`, `initialize`, `tickActiveWorld`, `handleClientMessage`, `addInventory`, `consumeInventory`, `awardXp`, `spawnHarvestDrops`, `exportSoloBackup`, `importSoloBackup`, `previewBackupJson`, `resetWorld`, `resetEverything` | Split into: `kernel/AuthorityKernel.ts` (tick loop, tx dedupe, dispatcher), `kernel/EconomyService.ts` (inventory, wardrobe, gem combining, XP/mastery), `persistence/BackupService.ts` (JSON export/preview/import) |
| `src/game/offline/indexedDbStore.ts` (222L) | `OfflineKvStore`, `MemoryOfflineKvStore`, `IndexedDbOfflineStore` | `persistence/StorageAdapter.ts` (preserves DB name `alteria_offline_local_v1`) |
| `src/game/offline/server/typesAndHydration.ts` (619L) | `KEY_SOLO_PROFILE`, `KEY_SOLO_WORLD`, `KEY_CONFIG`, `hydrateAndSanitizeWorld`, `normalizeSoloProfileFromLegacy`, `buildFreshHomeworld`, `sanitizeInventorySlots` | `persistence/SaveHydrator.ts` (preserves 100% legacy migration guarantees) |
| `src/game/offline/server/tileActionHandlers.ts` (1102L) | `handleTileActionMessage` (punch, place, plow, harvest, drop pickup/combine, trash/drop item, splice) | `handlers/TileActionHandler.ts` |
| `src/game/offline/server/worldTileHandlers.ts` (675L) | `handleWorldTileMessage` (Vaultbox, Display Block, Mannequin, Sign, Door, Aquarium, Guestbook, Fish Archive, Shifter Orb, Fishing cast/catch/rod upgrade, Void Dungeon completion) | Split into `handlers/MachineHandler.ts`, `handlers/PondAuthorityHandler.ts`, `handlers/DungeonAuthorityHandler.ts` |
| `src/game/offline/server/homeworldHandlers.ts` (569L) | `handleHomeworldUpgrade`, `handleToggleGeneratorActive`, `handleUpgradeMatteragenTrack`, `handleRelocateMatteragen`, `handleClaimMatteragen` | `handlers/HomeworldHandler.ts` |
| `src/game/offline/server/storeVendorHandlers.ts` (563L) | `handleStoreVendorMessage` (Gem Store, Crop Vendor, Fishing Station, Bio-Infuser, Aquamint Press, Inventory Slot upgrades) | `handlers/StoreVendorHandler.ts` |
| `src/game/offline/server/adminHandlers.ts` (528L) | `handleAdminAction` (dev item grants, teleport, config edits, entity listing) | `handlers/AdminHandler.ts` |
| `src/game/core/rules.ts` (1072L) | `canBreakTile`, `canPlaceTile`, `canPlowTile`, `isWithinReach`, `playerOverlapsTile`, `isPlayerTouchingDrop`, `hasEditPermission`, `canPlaceWorldCoreVaultbox`, `getPlantGrowthState`, `addXp`, `addWorldXp`, `addMasteryXp`, `sortInventorySlots`, `isWardrobeItem` | Split into `kernel/WorldRules.ts` (tile/lock/reach/drop rules, shared read-only with client preview via `src/data/` or `bridge`) and `kernel/EconomyService.ts` (XP/sort/compartment helpers) |
| `src/game/world/homeworld.ts` (1235L) | `HOMEWORLD_SCHEMA_VERSION` (`4`), Sanctuary bounds, `isInHomeworldBuildArea`, symmetric expansion, Fertility/Power specs | `kernel/HomeworldService.ts` & `generators/HomeworldGenerator.ts` |
| `src/game/world/fluids.ts` (323L) | `ensureFluidArrays`, `stepFluidFrontier`, `floodFillLiquidDepth`, `measurePondInfo`, `findLargestWorldPond` | `kernel/FluidSimulation.ts` |
| `src/game/world/worldGen.ts` (1056L) | `WorldState` interface, `generateWorld`, `generateMineShaft`, world structure record types | `generators/StandardWorldGenerator.ts` + `src/data/schemas/WorldState.ts` |
| `src/game/world/tileRegistry.ts` (430L) | `INTERACTIVE_TILE_REGISTRY`, `resolvePlazaLandmarkAnchor`, `buildTileRegistryContext` | `kernel/TileBehaviorRegistry.ts` |
| `src/game/dungeon/dungeonGenerator.ts` (445L) | `generateVoidDungeon`, 6-room gauntlet templates, gate/brazier/enemy/lootbox spawns | `generators/VoidDungeonGenerator.ts` |

### C.2 Bridge Layer Creation (`src/engine/bridge/`)
| Current File (Lines) | Key Exports / Replaced Plumbing | Target Destination in `src/engine/bridge/` |
|---|---|---|
| `src/game/core/network.ts` (1870L) | `GameSocketClient`, `ClientMessage` & `ServerMessage` (`105` types), `AuthUserProfile`, `InventorySlot`, `ActiveBuff`, `FishingCastState`, `WorldSummary` | **Replaced** by: `Protocol.ts` (clean typed `GameCommand` & `GameEvent` unions, stripping dead multiplayer/auth/chat/friend/exchange socket boilerplate while preserving every active solo gameplay command), `CommandBus.ts` (direct typed in-process dispatch), `src/data/schemas/ProfileState.ts` |
| `src/App.tsx` orchestration refs & `32` `engine.ts` callbacks | Engine startup, world/auth transition handoffs, fishing loop sync, dungeon completion wiring, local preference persistence | `GameSession.ts` (owns `AuthorityKernel`, `ClientEngine`, `CommandBus`, `GameStore`) + `GameStore.ts` + `Selectors.ts` (fine-grained slices for React `useSyncExternalStore`) |

### C.3 Shims Deleted in Phase C (`5` remaining shims — **59/59 retired**)
`fluids.ts`, `homeworld.ts`, `network.ts`, `rules.ts`, `tileRegistry.ts`, `worldGen.ts` (plus `world/index.ts`).

### C.4 Phase C Test Migration & Exit Gate
- Move/repoint: `localVirtualServer.test.ts`, `homeworld.test.ts`, `tileRegistry.test.ts` → `src/engine/authority/**/*.test.ts`.
- Add new targeted `bridge/CommandBus.test.ts` & `bridge/GameStore.test.ts` verifying slice isolation (currency updates do not re-trigger inventory selector subscribers).
- **Exit Gate**: `src/engine/authority/` passes 100% headlessly in Node.js with `MemoryOfflineKvStore`; existing IndexedDB save loads seamlessly with zero data loss; all `59` shims are gone; `npm run lint`, `npm run build`, and all `224+` tests pass.

---

## Phase D: Thin React UI Shell (`src/ui/`)

**Objective:** Shrink the React layer into a razor-thin standalone pixel-game HUD shell over the full-bleed canvas, replacing `2,347`-line `App.tsx`, `2,234`-line `GameHud.tsx`, `2,395`-line `InventoryDrawerModal.tsx`, and `3,439` lines of web-app CSS with narrow slice-subscribed components and compact pixel-game HUD tokens.

### D.1 Root Shell, Contexts & CSS Consolidation
| Current File (Lines) | Target Destination in `src/ui/` | Refactoring Scope |
|---|---|---|
| `src/main.tsx` (174L) | `src/main.tsx` (thin bootstrap) | Instantiates `GameSession` singleton before mounting `<AppShell />`. |
| `src/App.tsx` (2347L, 37 `useState`) | `src/ui/AppShell.tsx` (`< 200` lines) | Stage router (`title` / `hub` / `playing`) + `<canvas>` mount + transition overlays + `<WorldHud />`. Zero game loops or command logic. |
| `src/contexts/GameActionsContext.tsx` (77L) | `src/ui/hooks/useGameCommand.ts` & `src/ui/hooks/useGameSlice.ts` | Direct typed hooks into `GameSession.dispatch` & `GameStore` selectors (eliminates giant prop-drilling callbacks). |
| `src/components/overlayStack.ts` (78L) | `src/ui/hooks/useOverlayStack.ts` | Preserves deterministic `Escape` priority stack. |
| `src/index.css` (7L) + `src/styles/01..05*.css` (`3,439`L total) | `src/ui/theme/tokens.css`, `src/ui/theme/hud-layout.css`, `src/ui/theme/pixel-surfaces.css` | Prune unused web-app/legacy hub styles; preserve crisp pixel bevels, dark-glass tokens, fishing motion keyframes, and 3-detent tray transitions. |

### D.2 Screens, Shared Primitives & Hub (`src/components/**` → `src/ui/**`)
| Current File (Lines) | Target Destination in `src/ui/` | Notes |
|---|---|---|
| `TitleScreen.tsx` (298L), `PlayExploreBackdrop.tsx` (174L) | `screens/TitleScreen.tsx` | Full-viewport live canvas backdrop + clean game title entry. |
| `ModeSelection.tsx` (536L), `hub/HubWorldsPage.tsx` (421L), `hub/HubMarketplacePage.tsx` (1223L), `hub/HubProfilePage.tsx` (1062L), `hub/HubAvatarStage.tsx` (176L), `hub/hubLogic.ts` (473L), `hub/hubProfileBanners.tsx` (741L), `hub/marketplace/marketplaceWidgets.tsx` (332L), `hub/marketplaceTheme.tsx` (715L), `hub/useHubViewport.ts` (45L) | `screens/hub/` (`HubScreen.tsx`, `HubWorldsTab.tsx`, `HubStoreTab.tsx`, `HubProfileTab.tsx`, `HubAvatarStage.tsx`, `hubLogic.ts`) | Compact standalone game lobby/hub; eliminate redundant wrapper banners while preserving World select, Gem Store, Profile, and JSON Backup/Restore. |
| `AuthTransitionOverlay.tsx` (304L), `WorldTransitionOverlay.tsx` (525L) | `screens/TransitionOverlays.tsx` | Subscribes directly to `transitionSlice`. |
| `AlteriaWindow.tsx` (151L), `WindowCloseButton.tsx` (80L), `AnimatedCurrencyValue.tsx` (159L), `DigiBitsIcon.tsx` (27L), `FisherPointIcon.tsx` (156L), `PixobyteIcon.tsx` (147L), `RedGemIcon.tsx` (52L), `ui/GlobalTapVfxOverlay.tsx` (105L), `ui/MotionPrimitives.tsx` (169L), `ui/PixelUiTextures.tsx` (148L), `ui/animatedPresenceCore.ts` (108L), `ui/useAnimatedPresence.ts` (122L) | `theme/` (`AlteriaWindow.tsx`, `CurrencyIcons.tsx`, `AnimatedCurrencyValue.tsx`, `MotionPrimitives.tsx`, `PixelUiTextures.tsx`, `useAnimatedPresence.ts`, `GlobalTapVfxOverlay.tsx`) | Consolidated shared pixel-UI kit. |

### D.3 In-World HUD, Expandable Inventory Tray & Modals (`src/components/hud/**` → `src/ui/hud/` + `src/ui/modals/`)
| Current File (Lines) | Target Destination in `src/ui/` | Notes |
|---|---|---|
| `GameHud.tsx` (2234L) | Split into `hud/WorldHud.tsx` (`< 300`L), `hud/TopBar.tsx`, `hud/ZoomMenu.tsx`, `hud/ModalHost.tsx` | Each sub-bar subscribes only to its own narrow slice (`currenciesSlice`, `zoomSlice`, `activeModalSlice`). |
| `InventoryDrawerModal.tsx` (2395L), `InventoryHotbarDock.tsx` (175L), `InventoryItemPassport.tsx` (394L), `InventoryManagementBar.tsx` (178L), `WardrobeWornSetView.tsx` (497L), `inventory/inventoryHelpers.tsx` (234L), `inventory/inventorySheetSnap.ts` (101L), `inventoryCompartments.ts` (591L), `inventoryItemMeta.ts` (878L), `inventoryWallpaperTextures.tsx` (401L), `hotbarAssign.ts` (165L), `hotbarPrimaryHold.ts` (244L) | `hud/inventory/` (`InventoryTray.tsx`, `BackpackGrid.tsx`, `WardrobeGrid.tsx`, `InventoryItemPassport.tsx`, `InventoryManagementBar.tsx`, `HotbarDock.tsx`, `inventorySheetSnap.ts`, `inventoryCompartments.ts`, `inventoryItemMeta.ts`, `hotbarAssign.ts`, `hotbarPrimaryHold.ts`) | Preserves the exact 3-detent Growtopia/Pixel Worlds draggable expandable tray, velocity snapping, tap toggle, direct hotbar assign, and Slot 1 hold-to-unequip while splitting the 2,395L drawer into maintainable subcomponents. |
| `GameHudControls.tsx` (204L), `movementControlTextures.tsx` (204L), `hudBannerTextures.tsx` (276L), `hudPixelIcons.tsx` (89L), `HudValueIndicatorsOverlay.tsx` (508L), `topHudReactiveValues.ts` (1016L), `masteryCoinIcons.tsx` (462L), `profileHudTextures.tsx` (483L), `RoleBadgeIcon.tsx` (42L), `plazaTextures.ts` (12L), `HudLazyFallback.tsx` (20L) | `hud/TouchControls.tsx`, `hud/HudValueIndicators.tsx`, `hud/topHudReactiveValues.ts`, `hud/textures/` | Pure presentational HUD widgets & pixel textures. |
| `FishingMinigameHud.tsx` (1575L), `FishingMinigameArt.tsx` (780L), `FishingReelerControl.tsx` (883L), `FishingSlideLeverControl.tsx` (397L), `FishingCatchCard.tsx` (108L), `fishingSliderMath.ts` (54L) | `hud/fishing/` (`FishingHud.tsx`, `FishingSlideLever.tsx`, `FishingReeler.tsx`, `FishingCatchCard.tsx`, `FishingHudArt.tsx`, `fishingSliderMath.ts`) | Reads `fishingSlice`; dispatches fishing inputs via `GameSession`. |
| `DungeonHud.tsx` (217L) | `hud/DungeonHud.tsx` | Reads `dungeonSlice`; triggers potion slots `1–3` & retreat via `CommandBus`. |
| **15 Lazy-Loaded Modals**: `HomeworldOverviewModal.tsx` (966L), `HomeworldPondTab.tsx` (234L), `TileInspectModal.tsx` (584L), `MachinePanels.tsx` (493L), `ProviderManagementModal.tsx` (511L), `ScenicModulatorModal.tsx` (196L), `GatewayPanelModal.tsx` (407L), `AnnouncementsBoardModal.tsx` (239L), `DisplayBlockModal.tsx` (277L), `MannequinModal.tsx` (507L), `AquariumTankModal.tsx` (136L), `BioInfuserModal.tsx` (419L), `FishingStationModal.tsx` (294L), `ProfileDrawerModal.tsx` (1035L), `profileQuestPadView.tsx` (285L), `profileWindowLogic.ts` (181L), `PauseMenuModal.tsx` (1134L), `VisualFxSettingsPanel.tsx` (99L), `DeveloperToolPanelModal.tsx` (669L) | `modals/` (same clean 1-file-per-modal layout, lazy-loaded via `React.lazy` inside `hud/ModalHost.tsx`) | Each modal reads only its target slice and dispatches typed `GameCommand`s — eliminating hundreds of prop-drilled handler functions from `App.tsx` and `GameHud.tsx`. |

### D.4 Phase D Test Migration & Final Exit Gate
- Move/repoint `10` UI logic test suites: `hubLogic.test.ts`, `fishingSliderMath.test.ts`, `hotbarAssign.test.ts`, `hotbarPrimaryHold.test.ts`, `inventorySheetSnap.test.ts`, `inventoryCompartments.test.ts`, `inventoryItemMeta.test.ts`, `profileWindowLogic.test.ts`, `topHudReactiveValues.test.ts`, `animatedPresence.test.ts` → `src/ui/**/*.test.ts`.
- **Final Exit Gate**:
  1. Strict DAG lint check passes (`data` → `authority`/`client` → `bridge` → `ui`; zero reverse or sibling leaks).
  2. `AppShell.tsx` `< 200` lines; no file in `src/` exceeds ~`1,200` lines (except pure static pixel-art lookup tables if kept contiguous).
  3. Full browser smoke verification on `http://localhost:3000`: Title → Hub → Homeworld load, walk/jump/wings/water/ice/bounce, break/place/drops/gem-combining, 3-detent draggable inventory tray, Pond Fishing cast/fight/catch, Void Tower Dungeon run/potions/boss, Homeworld upgrades, JSON backup/restore.
  4. `npm run lint`, `npm run build`, and all `41+` test suites pass with zero console errors.
