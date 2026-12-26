# PixaByte Realms — Target Standalone Game Architecture

> **Goal:** Transition PixaByte Realms from a hybrid React Web-App + monolithic Canvas script (`7,170`-line `engine.ts`, `2,347`-line `App.tsx` with `37` `useState` hooks, `1,870`-line legacy socket shim `network.ts`, `59` root re-export shims, `3,439` lines of web CSS) into a **true standalone 2D pixel-art platformer sandbox game architecture** modeled on Growtopia, Pixel Worlds, and Breaworlds.

---

## 1. Architectural Diagnosis (Why We Are Reconstructing)

| Current Bottleneck | Measurable Evidence | Target Fix |
|---|---|---|
| **God-Object Renderer/Controller** | `src/game/engine.ts` (`7,170` lines, `112` methods) mixes input, physics, camera, 15 render passes, fishing FX, dungeon combat, networking glue, and 32 React callbacks. | Decompose into focused `src/engine/client/` subsystems (`GameLoop`, `InputSystem`, `CameraSystem`, `RenderPipeline` with modular passes, `SceneManager`). |
| **React-as-Game-Controller** | `src/App.tsx` (`2,347` lines, `37` `useState` hooks) orchestrates engine lifecycle, fishing loop, world transitions, input hotkeys, and 30+ component props. | Move orchestration into `src/engine/bridge/GameSession.ts` + narrow atomic store selectors; `src/ui/` becomes a thin pixel-game HUD shell (`< 250` lines root). |
| **Fake Network Serialization Overhead** | `src/game/core/network.ts` (`1,870` lines, `105` message types) simulates an HTTP/WebSocket client talking to in-process `LocalVirtualServer`. | Replace with a typed, zero-overhead in-process command/event bus (`src/engine/bridge/CommandBus.ts`) that still supports optional future remote multiplayer transport cleanly. |
| **Flat Re-Export Shim Pollution** | `59` 2-line re-export shims in `src/game/*.ts` create circular-import traps and duplicate module paths. | Delete all `59` shims after migrating consumers to explicit layered imports (`@data/*`, `@authority/*`, `@bridge/*`, `@client/*`, `@ui/*`). |
| **Web-App Styling Sprawl** | `5` CSS files totaling `3,439` lines of glassmorphism web cards and bespoke motion overrides. | Consolidate into compact pixel-game HUD primitives & theme tokens inside `src/ui/theme/`, prioritizing world viewport presence over web-page chrome. |

---

## 2. The Five-Layer Target Structure

```text
src/
├── data/                       # LAYER 1: Pure Immutable Game Data & Schemas (ZERO runtime/DOM/React)
│   ├── constants/
│   │   ├── world.ts            # TILE_SIZE (60), WORLD_WIDTH/HEIGHT, BEDROCK_ROWS, MAX_REACH_TILES
│   │   ├── player.ts           # 55x119 frame, 35px nameplate offset, 4 contoured outline bands, physics tuning
│   │   ├── economy.ts          # Gem tiers (1/5/10/50/100), slot limits, stack limits, upgrade costs
│   │   └── version.ts          # APP_NAME, version constants
│   ├── items/
│   │   ├── ids.ts              # ITEM_IDS, ItemCategory, CollisionType, WearableSlot, ItemDefinition
│   │   ├── baseBlocks.ts       # Terrain, structural, doors, fluids, interactive blocks
│   │   ├── architectural.ts    # Architectural & modern structural packs
│   │   ├── wearables.ts        # 73 wearables + BACK_MOBILITY_REGISTRY
│   │   ├── crops.ts            # 20 CROP_SPECS + 2 FERTILIZER_SPECS + mastery unlocks
│   │   ├── farmables.ts        # 25 Gem-Cell FARMABLE_SPECS + Matteragen tiers/costs/filters
│   │   ├── pond.ts             # 30 pond items, 10 fish species, 6 baits, 3 rods, Mk/Lv curves, tiers
│   │   ├── dungeon.ts          # Void enemies, 4 potions, base stats, key prices, room templates
│   │   ├── gateway.ts          # GATEWAY_KEY_SPECS & portal duration rules
│   │   ├── store.ts            # 55 GEM_STORE_LISTINGS & random pools
│   │   ├── recipes.ts          # Splice / crafting / collection registries
│   │   └── registry.ts         # Frozen CATALOG map, getItemDef, validators, reference integrity checks
│   ├── visuals/
│   │   ├── artTheme.ts         # Color ramps, shadeHex, pixelHash
│   │   ├── sceneryThemes.ts    # 16 SCENERY_THEME_SPECS & Shifter Orb map
│   │   ├── lightCatalog.ts     # Tile light emissions, attenuation, biome light tints
│   │   ├── atmosphereProfiles.ts # Weather & volumetric presets per scenery theme
│   │   ├── qualityConfig.ts    # VisualQualityTier, reduced-motion defaults
│   │   └── announcements.ts    # In-world notice board records
│   └── config/
│       └── mechanicsConfig.ts  # GameMechanicsConfig, DatasetProgressionCurve, XP curves
│
├── engine/
│   ├── authority/              # LAYER 2: Host-Authoritative Simulation & Persistence (ZERO React/Canvas/DOM)
│   │   ├── kernel/
│   │   │   ├── AuthorityKernel.ts       # Owns active Profile, WorldState, tick scheduler, tx dedupe
│   │   │   ├── WorldRules.ts            # Pure validation (canBreak, canPlace, canPlow, locks, reach, drops)
│   │   │   ├── FluidSimulation.ts       # Frontier fluid flow & pond flood-fill classifier
│   │   │   ├── EconomyService.ts        # Inventory/wardrobe mutations, gem combining, XP/mastery, store
│   │   │   └── HomeworldService.ts      # Schema v4 layout, Sanctuary bounds, symmetric world resize, upgrades
│   │   ├── handlers/
│   │   │   ├── TileActionHandler.ts     # Punch, place, plow, harvest, pickup, drop, trash
│   │   │   ├── MachineHandler.ts        # Matteragen, ATM, Vaultbox, Display, Mannequin, Sign, Door, Aquarium
│   │   │   ├── HomeworldHandler.ts      # Size/fertility/power upgrades, Vaultbox unlock, Shifter Orb
│   │   │   ├── StoreVendorHandler.ts    # Gem Store, crop selling, Fishing Station, Bio-Infuser, Aquamint
│   │   │   ├── PondAuthorityHandler.ts  # Cast validation, catch resolution, rod Mk/Lv upgrades, Tackle Box
│   │   │   ├── DungeonAuthorityHandler.ts # Gateway key consumption, dungeon completion rewards
│   │   │   └── AdminHandler.ts          # Dev-mode item spawn, config update, teleport, admin edit
│   │   ├── generators/
│   │   │   ├── HomeworldGenerator.ts    # Deterministic v4 Homeworld generator
│   │   │   ├── StandardWorldGenerator.ts# Temperate/Desert/Arctic/Cave & Mine Shaft generators
│   │   │   └── VoidDungeonGenerator.ts  # Procedural 6-room horizontal gauntlet generator
│   │   └── persistence/
│   │       ├── StorageAdapter.ts        # OfflineKvStore interface, IndexedDbStore, MemoryStore
│   │       ├── SaveHydrator.ts          # Legacy v1/v2/v3 -> v4 migration, item sanitization, defaults
│   │       └── BackupService.ts         # Portable JSON export, preview, validation, atomic import
│   │
│   ├── bridge/                 # LAYER 3: Typed Transport & Reactive UI Store (ZERO Canvas, ZERO React JSX)
│   │   ├── Protocol.ts         # Narrow typed GameCommand & GameEvent unions (replaces bloated network.ts)
│   │   ├── CommandBus.ts       # Direct in-process dispatcher (Authority <-> Client) with optional remote adapter
│   │   ├── GameStore.ts        # Framework-agnostic atomic store (subscribe/getSnapshot for useSyncExternalStore)
│   │   ├── Selectors.ts        # Fine-grained slices: hudCurrencies, inventorySlice, fishingSlice, dungeonSlice, modalSlice
│   │   └── GameSession.ts      # Top-level lifecycle coordinator (Title -> Hub -> World -> Dungeon -> Transition)
│   │
│   └── client/                 # LAYER 4: Standalone Game Loop, Physics Prediction & Pixel Renderer (ZERO React)
│       ├── core/
│       │   ├── GameLoop.ts              # Fixed 60Hz accumulator (FIXED_PHYSICS_DT, max 4 substeps) + FPS monitor
│       │   ├── SceneManager.ts          # Active scene switcher (TitleBackdropScene, WorldScene, VoidDungeonScene)
│       │   ├── InputSystem.ts           # Unified keyboard + pointer + Bresenham drag stroke + mobile touch stick
│       │   ├── CameraSystem.ts          # Sub-pixel smooth follow, zoom presets (1..5), fishing macro zoom, shake
│       │   ├── PhysicsPredictor.ts      # Client-side contoured 4-band stepPlayerPhysics & air-jump clamping
│       │   └── TransitionControllers.ts # AuthTransition & WorldTransition deterministic state machines
│       ├── simulation/
│       │   ├── FishingController.ts     # Interactive Strike / Slide-Lever / Daze-Reeler state machine + math
│       │   ├── DungeonSimulation.ts     # Client-ticked Void Dungeon combat, AI, projectiles, lootboxes, potions
│       │   └── ParticleSystem.ts        # Pooled multi-shape VFX particles, tile spring-pops, floating popups
│       ├── assets/
│       │   ├── SpriteAtlas.ts           # Offscreen TileSpriteAtlas + deterministic variant cache + invalidation
│       │   ├── BlockArtRegistry.ts      # 30x30 procedural blocks, 2.5D overhangs, bevels, depth shadows, cracks
│       │   ├── ItemArtRegistry.ts       # Core, special, wearable, crop stages, farmables, pond, gem pixel art
│       │   ├── CharacterRigRenderer.ts  # Modular HD player sprite, 2.5D wings, Knight/Sci-Fi armor, tool slashes
│       │   └── DungeonArtRenderer.ts    # Articulated TEX=2 Void enemies, braziers, gates, lootboxes
│       ├── rendering/
│       │   ├── RenderPipeline.ts        # Orchestrates strict Pass 1..Pass 10 order on HiDPI canvas
│       │   ├── TerrainChunkCache.ts     # 16x16 dirty-chunk offscreen compositor + seamless tile edges
│       │   ├── BackdropPass.ts          # 16 Scenic Modulator themes & parallax biome skies
│       │   ├── AtmospherePass.ts        # Midground & foreground weather/volumetric effects
│       │   ├── WorldEntitiesPass.ts     # Landmarks, Matteragen 3-state, ATM 3-state, Mannequins, Drops & Gems
│       │   ├── FluidOverlayPass.ts      # Front-layer 8-neighbor/4-corner seamless translucent water & acid
│       │   ├── FishingWorldPass.ts      # Hotspots, castable hooks, tension lines, bobbers, leap/escape anims
│       │   ├── OverlayAndHudPass.ts     # Wrench highlights, ghost preview, HiDPI nameplates, enemy HP bars
│       │   └── LightingPostFxPass.ts    # Tile lightmap solver + WebGL2 Kawase bloom & shockwave shader pass
│       └── audio/
│           ├── SoundEngine.ts           # Procedural WebAudio synth & fishing audio hooks
│           └── HapticsService.ts        # Mobile tactile vibration patterns
│
└── ui/                         # LAYER 5: Thin Pixel-Game React Shell (ZERO game physics, ZERO canvas loops)
    ├── AppShell.tsx            # Minimal stage router (<200 lines) subscribing to GameSession & GameStore
    ├── hooks/
    │   ├── useGameSlice.ts     # Thin useSyncExternalStore wrapper over engine/bridge/GameStore
    │   └── useOverlayStack.ts  # Deterministic ESC key modal stack
    ├── theme/
    │   ├── tokens.css          # Compact pixel-game palette, bevel borders, dark-glass tokens (<400 lines)
    │   └── PixelPrimitives.tsx # AlteriaWindow, WindowCloseButton, AnimatedCurrencyValue, CurrencyIcons
    ├── screens/
    │   ├── TitleScreen.tsx     # Minimal title entry over live canvas backdrop
    │   ├── HubScreen.tsx       # Compact Growtopia/Pixel Worlds world-select, store & profile hub
    │   └── TransitionOverlays.tsx # Auth & World transition overlays
    ├── hud/
    │   ├── WorldHud.tsx        # Lean top bar (player card, currencies, zoom, menu) + context mounts
    │   ├── InventoryTray.tsx   # 3-detent draggable Growtopia/Pixel Worlds bottom inventory & wardrobe tray
    │   ├── HotbarDock.tsx      # Primary tool hold-unequip + direct-assign hotbar slots
    │   ├── TouchControls.tsx   # Mobile arrows, jump, directional punch joystick
    │   ├── FishingHud.tsx      # Slide-lever, rotary reeler, catch summary card
    │   └── DungeonHud.tsx      # Room progress, HP, Void Coins, 3 potion hotkeys, retreat
    └── modals/                 # Lazy-loaded world interaction panels (Homeworld, Machines, Pond, Gateway, Dev)
```

---

## 3. Strict Dependency DAG (Enforced Rules)

Imports may **only** flow downward along this Directed Acyclic Graph:

```text
          ┌───────────────┐
          │   src/ui/     │   (Thin React Views — reads Bridge slices, dispatches Commands)
          └───────┬───────┘
                  │
          ┌───────▼───────┐
          │ engine/bridge │   (Protocol, CommandBus, GameStore, GameSession)
          └───┬───────┬───┘
              │       │
   ┌──────────▼──┐ ┌──▼────────────┐
   │engine/client│ │engine/authority│  (Sibling isolation: client NEVER imports authority internals;
   └──────┬──────┘ └───────┬───────┘   authority NEVER imports canvas/DOM/React/client)
          │                │
          └───────┬────────┘
          ┌───────▼───────┐
          │   src/data/   │   (Pure immutable definitions, constants, types — ZERO side effects)
          └───────────────┘
```

### Hard Boundary Invariants
1. **`src/data/`** imports **nothing** outside `src/data/`. Zero `window`, `document`, `HTMLCanvasElement`, `IndexedDB`, or `react`. Every module runs directly under `node --test`.
2. **`src/engine/authority/`** imports **only** `src/data/` (and `StorageAdapter` injected for testing). It can run 100% headlessly in Node.js for deterministic integration tests without JSDOM.
3. **`src/engine/client/`** imports **only** `src/data/` and `src/engine/bridge/Protocol.ts` (never `react` and never `src/engine/authority/`). All state mutations go through `CommandBus.dispatch(cmd)`.
4. **`src/engine/bridge/`** wires `AuthorityKernel` and `ClientEngine` together, translates authority events into store updates, and exposes narrow `getSnapshot()` selectors for React.
5. **`src/ui/`** imports **only** `src/data/` (read-only labels/specs/icons) and `src/engine/bridge/`. React components **never** call `stepPlayerPhysics`, **never** mutate `WorldState`, **never** hold `requestAnimationFrame` loops, and **never** receive raw `BlockgroveEngine` instances as props.

---

## 4. Runtime Frame & Command Lifecycle

### 4.1 Player Action Flow (Zero-Latency Feel + Authority Integrity)
1. **Input**: `InputSystem` captures pointer/keyboard/touch → resolves target tile via `CameraSystem` → runs client-side reach/preview check (`WorldRules` from shared logic).
2. **Dispatch**: `Client` emits typed `GameCommand` (e.g. `{ type: 'tile.punch', tx, ty, txId }`) on `CommandBus`.
3. **Authority**: `AuthorityKernel` validates against live `WorldState` (bounds, bedrock, Sanctuary protection, reach, lock permissions, cooldown, inventory), mutates authoritative state, queues debounced IndexedDB persistence, and emits typed `GameEvent`s (`tile.damaged`, `tile.updated`, `drop.spawned`, `profile.updated`).
4. **Broadcast**: `CommandBus` delivers `GameEvent`s synchronously in-process to:
   - **`engine/client`**: marks dirty terrain chunk(s), triggers tile spring-pop/crack/hit-flash/particles/WebAudio SFX/haptics, updates local drop & fluid buffers.
   - **`engine/bridge/GameStore`**: patches only the affected UI slice(s) (e.g. `currencies` or `inventory`) so unrelated HUD components do **not** re-render.

### 4.2 Fixed-Timestep Loop (`GameLoop.ts`)
- `requestAnimationFrame` accumulates clamped frame delta (`<= 0.05s`).
- Executes `0..4` fixed `1/60s` simulation ticks:
  1. `PhysicsPredictor.step()` (contoured 4-band collision, coyote, jump buffer, water/ice/bounce, air-jumps)
  2. Direct walk-over drop overlap detection → dispatches `drop.pickup`
  3. Active mini-simulation tick (`FishingController.step()` OR `DungeonSimulation.step()`)
  4. `ParticleSystem.step()` & `AtmospherePass.step()`
- Interpolates camera (`CameraSystem.step()`) and runs `RenderPipeline.render()` once per display refresh (60Hz / 120Hz / 144Hz smooth).

---

## 5. Standalone Game UI Philosophy (Growtopia / Pixel Worlds Standard)

- **Canvas-First Viewport**: The full-bleed pixel-art world canvas is always mounted at `100vw × 100dvh`; UI floats cleanly over corners and edges rather than wrapping the game inside a web page shell.
- **No Unnecessary Re-Renders**: High-frequency telemetry (`coords`, `frameMetrics`, `fishingProgress`, `dungeonTimer`) updates via throttled slices (`10–15 Hz`) or direct canvas rendering rather than triggering full `App.tsx` React tree reconciliations at 60 FPS.
- **3-Detent Expandable Bottom Inventory**: Remains the signature Growtopia/Pixel Worlds interaction anchor — players stay inside their world while dragging the tray between Collapsed, Half, and Full states.
- **Zero Web-App Boilerplate**: Remove legacy server/multiplayer auth dead code (`server.ts` remains minimal static/dev host; no dead socket reconnect timers or fake login walls).

---

## 6. Save Compatibility & Testing Contract

- **100% Backwards-Compatible IndexedDB Persistence**: `KEY_SOLO_PROFILE`, `KEY_SOLO_WORLD`, `KEY_CONFIG`, database name `alteria_offline_local_v1`, Homeworld `schemaVersion = 4`, and JSON backup schema remain byte-for-byte compatible across all 4 migration phases.
- **Layered Verification Strategy**:
  - `src/data/**/*.test.ts`: Catalog ID uniqueness, reference integrity, recipe/crop/farmable/pond/dungeon curve invariants.
  - `src/engine/authority/**/*.test.ts`: Headless `MemoryOfflineKvStore` tests for every command handler, Homeworld v4 resize, drop/gem combining, fluid pond classification, and backup/restore.
  - `src/engine/client/**/*.test.ts`: Pure math & controller tests (contoured physics, reeler math, fishing loop, dungeon sim, chunk dirtying, lighting solver, sprite art parity).
  - `src/ui/**/*.test.ts`: Inventory tray detent snapping, hotbar assignment/hold, top-HUD reactive delta values, overlay stack ESC order.
  - **Baseline Test Gate**: All existing `224+` automated unit tests must pass at the end of **every single phase**.
