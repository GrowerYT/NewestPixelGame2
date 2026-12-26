# Session Ledger (`/.agent/memory/session-ledger.md`)

> Rolling chronological record of completed work for instant cross-session hand-off. Periodically archive older entries via `MEM{ compact`.

---

## 2026-12-26 — Physical Floating Drops, 1/4-Tile Dark-Glass Frames, Stack Merging & Highlight Frame Removal (`BUILD{`)
- **Scope:** Replaced instant inventory auto-collection with tactile physical world floating drops across all block breaks, tree chops, crop harvests, and wall mining; rendered items in 1/4-tile Dark Glass frames with stack count badges; removed all artificial tile highlight frames and corner-bracket reticles.
- **Highlights:**
  - **Tile Highlight Frame Removal:** Completely removed colored square overlays, punch highlight fill boxes, corner-bracket reticles, and brush-trail bounding boxes from `src/game/engine/engineOverlay.ts` and `src/game/engine.ts`. Clean pixel world preserved with natural material cracks.
  - **Physical Floating World Drops:** Diverted foreground block breaks, background wall breaks, plant/tree harvests, and pond water reclaims in `worldTileHandlers.ts` to `host.spawnHarvestDrops`.
  - **In-Tile Jitter & Stack Merging:** Enhanced `spawnHarvestDrops` in `localVirtualServer.ts` with bounded randomized jitter within the origin tile and automatic same-type stack consolidation with count badges.
  - **1/4-Tile Dark Glass Display Frames & Frameless Gems:** Implemented 15×15 px translucent Dark Glass frames (`rgba(9, 14, 24, 0.82)`) with hairline cyan/slate borders and ground shadows for standard items; kept gems frameless with brilliant faceted cuts; added pickup particle bursts and audio chimes.
  - **Verification:** All 218 unit tests across 10 suites passing (`npm test`), 0 TypeScript/lint errors, clean production build.


## 2026-12-26 — Agentic Brain Modernization, Token Efficiency Overhaul, Living Specs & Single-Player Re-alignment (`MEM{`)
- **Scope:** Completed comprehensive optimization of the 7-layer agentic brain (`/.agent/`) to align with single-player offline architecture, purge obsolete database and multiplayer playbooks, wire Void Tower (`dungeon-and-gateways.md`) and Homeworld Pond (`fishing-and-pond.md`) living specs, and adopt streamlined single-turn build workflows.
- **Highlights:**
  - **Dead Code/Contract Purge:** Fully deleted `02-firestore-and-db-schema.md`, `05-multiplayer-and-sync.md`, and `03-add-ws-event-or-schema.md`. Authored `02-indexeddb-persistence.md`, `05-local-netcode-and-host.md`, and `03-add-client-msg-or-tile-action.md`.
  - **Thematic Living Specs Authored:** Created `dungeon-and-gateways.md` (Void Gate attunement, 2-minute timer, 6-floor procedural tower, dynamic ceiling barriers, Warden boss phases, knight gear scaling, temporary potions) and `fishing-and-pond.md` (28 pond items, 10 fish species, 6 baits, Aquamint press, tackle box, aquarium tank, angler mastery).
  - **Registry & Architecture Alignment:** Updated `INDEX.md`, `architecture.md`, and `registries.md` with range `1400..1404` (Void Tower items). Added confirmed decisions `[D-022]` through `[D-025]`.
  - **Streamlined Single-Turn Execution Model:** Updated `01-approval-and-scope.md` to reinforce single-turn vertical slice execution for approved scopes with compact diffs and automated verification.
  - **Verification:** All 217 unit tests passing across all suites (`npm test`), 0 lints, 0 build errors.


## 2026-12-24 — Built Offline Single-Player Alteria Remix, Homeworld v2 Redesign, 20 Crops & Hub Marketplace
- **Scope:** Stripped out legacy multi-player server modules, databases, and NPCs; built offline single-player offline engine backed by IndexedDB (`alteria_offline_local_v1`) and `LocalVirtualServer`.
- **Highlights:**
  - **Homeworld v2 Redesign:** Centered `28×26` T1 starter layout with Entrance Portal atop floor-mounted `WORLD_CORE` (opening the Homeworld Overview console on tap/wrench), flat starter terrain (grass top, dirt subsoil, stone, bottom lava), and symmetric outward/downward expansion across size upgrades (`deltaX` tracking).
  - **20 Crops & Fertilizers:** Replaced all crops with 20 custom Farmer's Market species (`1000..1083`) with upgraded botanical artwork and 2 active fertilizers (`FERTILIZER_RAPID_BLOOM`, `FERTILIZER_BOUNTIFUL`).
  - **Hub Marketplace:** Added `'marketplace'` Hub tab routing to `HubMarketplacePage.tsx` with 4 storefronts (Farmer's Market, World Utilities, Equipment Smithy, Adventure Tradesman) wired to real persisted state.
  - **Testing & Verification:** All unit tests (`npm test` — 30/30 suites passing), type checks (`tsc --noEmit`), and production builds (`vite build`) pass cleanly.
- **Next Recommended User Action:** Copy the XML block in `/.agent/BOOTLOADER_SYSTEM_INSTRUCTIONS.md` into your AI Studio Custom System Instructions settings.

## 2026-12-25 — Player Polish, Continuous Crops, Pond & Classic Fishing Core, Hybrid HD-2D Lighting/Post-FX, 10-Stage Cracks & Dark-Glass Pixel HUD (`MEM{ sync`)
- **Scope:** Synchronized L5 memory, specs, and contracts with live codebase after multi-system feature and visual upgrades.
- **Highlights:**
  - **Avatar & Crops:** Bumped `PLAYER_MODEL_SCALE` to `1.18` with ground contact shadow/wake pass; added `computeContinuousCropScale` (static until mature) and `drawHarvestReadyAura` (`src/game/cropArt.ts`).
  - **Homeworld Pond & Classic Fishing Core (`1300..1327`):** Added 28 Pond/Aquaponics items, Tackle Box/Bio-Infuser/Aquarium Tank modals, wired Pond Baits (`1312..1317`) into Wardrobe `bait` slot & auto-unequip on depletion, and restored classic engine-native fishing with `FishingCatchCard`.
  - **Hybrid HD-2D Rendering & Cracks:** Added 2D RGB flood-fill lighting (`src/game/lighting/`), 8-neighbor depth shadows (`src/game/depthShadowPolish.ts`), WebGL2 post-FX (`src/game/postfx/` + `VisualFxSettingsPanel.tsx`), and 10-stage material-aware masked breaking cracks + 90ms hit-flash (`src/game/crackTextures.ts`).
  - **Live HUD Redesign:** Unified Dark-Glass Pixel Hybrid HUD surfaces with 11 crisp 16-bit PNG icons in `public/assets/ui/hud/` and `hudPixelIcons.tsx`.
- **Open Follow-Ups Tracked:** `[O-004]` orphaned `FishingMiniGameOverlay.tsx`; `[O-005]` wiring newer subsystem `*.test.ts` suites into `package.json` `npm test`.

## 2026-12-25 — Deep Structural Reorganization, Test Consolidation & Asset Path Fixes (`MEM{ sync`)
- **Scope:** Reorganized the codebase into domain subfolders with barrel compatibility, split monolithic files and stylesheets, cleaned dead artifacts, wired all remaining unit tests, and fixed relocated asset URLs.
- **Highlights:**
  - **Modular Splits & Barrels:** Split `catalog.ts` (`src/game/catalog/*`), `fishing.ts` (`src/game/fishing/*`), `catalogArt30.ts` (`src/game/art/catalogArt30/*`), `localVirtualServer.ts` (`src/game/offline/server/*`), `engine.ts` (`engineHelpers.ts`, `tileRenderer.ts`, `particleEffects.ts`, `postFxPass.ts`), `HubMarketplacePage.tsx`, `InventoryDrawerModal.tsx`, `GameHud.tsx`, and `index.css` (`src/styles/01..05*.css`).
  - **Cleanup & Tests:** Deleted `.playwright-cli/`, `tmp/`, `public/assets/dungeon/`, and 2 unreferenced `.md` drafts in `public/assets/aistudio/`; wired 8 unlisted `*.test.ts` files into `npm test` (205/205 passing). Kept `noticeBoardProp` & `gatewayPanelProp` (actively rendered in modal headers).
  - **Asset Path Fixes:** Corrected 6 `STORE_ART` URLs in `marketplace/marketplaceWidgets.tsx` (`../../` -> `../../../`) and converted `PlayExploreBackdrop.tsx` backdrop to a static ES import. Visually verified Overview, Marketplace directory, all 3 stores, live world, and Inventory drawer with zero broken images or console errors.
