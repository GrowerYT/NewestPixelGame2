# PixaByte Realms (Alteria / Blockgrove) — Game Design Document (Current Baseline)

> **Purpose:** Exhaustive ground-truth specification of every mechanic, item, physics quirk, control scheme, render pass, world layout, economy curve, and UI flow currently implemented in the codebase (`v0.0.1`). Every value below was extracted directly from live source code so **nothing is lost** during the standalone-game architectural reconstruction.

---

## 1. Identity, Mode & Persistence Baseline

- **Display Name:** `PixaByte Realms` (`APP_NAME` in `src/game/core/version.ts`, base `0.0.1`).
- **Genre:** 2D Side-Scrolling Pixel-Art Platformer Sandbox (Growtopia / Pixel Worlds / Breaworlds lineage) with a living upgradeable Homeworld, Crop & Gem-Cell Farming, Pond Fishing, and a Void Tower Action Dungeon.
- **Execution Mode:** 100% Solo Offline Local Simulation (`LocalVirtualServer` in `src/game/offline/localVirtualServer.ts`) running host-authoritatively in-browser with **IndexedDB** persistence (`alteria_offline_local_v1`, fallback `MemoryOfflineKvStore`) and portable JSON Save Backup / Preview / Restore.
- **Data Integrity Rules:**
  - Single solo profile (`KEY_SOLO_PROFILE`) + single solo Homeworld (`KEY_SOLO_WORLD`) + runtime dataset/mechanics config (`KEY_CONFIG`).
  - Legacy save hydration automatically sanitizes retired items, upgrades Homeworld schemas v1/v2/v3 → **v4**, and restores safe defaults (`hydrateAndSanitizeWorld`, `normalizeSoloProfileFromLegacy`).
  - Portable JSON export/import validates structure before replacing active save.

---

## 2. World Coordinate System, Dimensions & World Kinds

### 2.1 Grid & Pixel Density
| Constant | Value | Meaning |
|---|---|---|
| `TILE_SIZE` | `60 px` | Logical world size of one grid tile (authored at `30×30` texels scaled **2×** crisp nearest-neighbor = `2 px/texel`) |
| `WORLD_WIDTH` (standard) | `100 tiles` | Default standard world width (`6,000 px`) |
| `WORLD_HEIGHT` (standard) | `60 tiles` | Default standard world height (`3,600 px`) |
| `BEDROCK_ROWS` | `6 rows` | Indestructible bedrock rows at the bottom (`y >= height - 6`) |
| `PLAYABLE_ROWS` | `54 rows` | Playable vertical span above bedrock in standard worlds |
| `MAX_REACH_TILES` | `3.05 tiles` | Euclidean distance from player body center to nearest point on target tile |
| `TERRAIN_CHUNK_TILES` | `16×16 tiles` | Dirty-rect terrain offscreen canvas chunk size (`960×960 px` per chunk) |

### 2.2 Tile Layers & World State Fields (`WorldState`)
Every world stores parallel flat typed/number arrays indexed by `ty * width + tx`:
- **`fg[]`**: Foreground block/interactive/lock item ID (`0 = AIR`).
- **`bg[]`**: Background wall item ID (`503 = BG_SKY` empty sky).
- **`fluidType[]`** (`0 = none`, `1 = water`, `2 = acid`) & **`fluidLevel[]`** (`0..100` simulation depth).
- **`plants`**: Map keyed `"tx,ty"` of `PlantedTree` (`seedId`, `plantedAt`, `maturityAt`, `hydrated`, `fertilizerId`, etc.).
- **World Structure Records**:
  - `worldLock` (`WorldCore` anchor & owner/editor/guest access lists, world XP/level)
  - `areaLocks` (radius-based legacy lock zones), `shareLocks` (rect-based permission zones — UI retired, rules preserved)
  - `seedPots`, `matteragenEngines` (max 20 per world), `atmMachines`, `vaultboxes`, `displayBlocks`, `mannequinBlocks`, `aquariumTanks`, `tackleBoxes` (max 5 per world), `signs`, `doors`, `vendingMachines`, `guestbooks`, `fishArchives`
  - `sceneryTheme` (one of 16 Shifter Orb backdrops), `activeGateway` (timed Void Dungeon portal state)
  - `drops[]` (floating world drops: items & currency gems)

### 2.3 World Kinds
1. **Personal Homeworld (`schemaVersion = 4`, `isPersonalRealm = true`)**:
   - **Centered 13-Tile System Sanctuary Strip** (`HOMEWORLD_SYSTEM_STRIP_WIDTH = 13`), with surface at `HOMEWORLD_SURFACE_Y = 10` and 2 protected headroom rows (`y = 8..10`).
   - **Tier 1 Initial Dimensions**: `buildWidth = 21`, `buildHeight = 20` → actual total grid `34×26` (Left wing `x = 0..9`, Sanctuary `x = 10..22`, Right wing `x = 23..33`, plus 6 bedrock rows at bottom).
   - **Sanctuary Landmarks** (centered at `centerX`, e.g., `x = 16` at Tier 1):
     - `Entrance Portal` (`1×2`, indestructible) & `WorldCore` at `centerX`
     - `Announcements Board` (`2×1` elevated marquee) at `centerX - 2` (`x = 14`)
     - `Gateway Panel` (`1×1.5` pedestal) at `centerX + 1` (`x = 17`)
     - `Starter Supply Lootbox` (one-time owner-breakable) at `centerX + 2` (`x = 18`)
   - **Homeworld Expansion & Upgrades**:
     - **World Size Tier (`1..25`)**: Symmetrically expands left/right building wings and underground depth while keeping the 13-tile Sanctuary centered and preserving all placed tiles, machines, and plants (`applyWorldResized`).
     - **Ground Fertility (`1..25`)**: Controls max active Plowed Dirt Soil plots (`countActivePlowedPlots <= maxPlowedPlots`).
     - **Power Capacity (`1..25`)**: Scales world power budget in milli-units (`POWER_MILLI_UNIT_SCALE = 100`) shared by active Matteragen Engines, ATMs, and Tackle Boxes.
     - **WorldCore Vaultbox**: Unlocks at Player Level `7` for `1,750` DigiBits; placed in Homeworld building wings (or within radius `5` in non-v2 worlds); permanently fused into background once placed.
2. **Standard Procedural Worlds (`worldKind = 'standard'`)**:
   - Families: `temperate`, `desert_blast`, `arctic_tundra`, `cave_blast` (used for World Blast / legacy world creation).
3. **System Worlds (`NEXUS`)**:
   - Indestructible unless `adminWorldEdit` is active; supports static directional signs and multi-way navigation doors.
4. **Timed Mine Shafts (`worldKind = 'mine_shaft'`)**:
   - Temporary underground shaft (default `10 min` duration); prohibits locks, machines, and planting seeds.
5. **Void Tower Dungeon (`worldKind = 'rift'`)**:
   - Procedural 6-room horizontal left-to-right gauntlet (`DUNGEON_HEIGHT = 14`, `ceilingY = 1`, `floorY = 12`, `10` tiles open interior height, `DUNGEON_GATE_HEIGHT = 4`).
   - Top row (`y = 0`) and bottom row (`y = height - 1`) act as indestructible bedrock.

---

## 3. Player Character, Contoured Physics & Movement Quirks

All physics live in `src/game/core/physics.ts` and `src/game/core/constants.ts`. Fixed simulation step is `FIXED_PHYSICS_DT = 1/60s` (`max 4` substeps per frame, frame `dt` clamped to `0.05s`).

### 3.1 Coordinate Frame & Contoured 4-Band Silhouette Hitbox (CRITICAL QUIRK)
- Logical bounding frame is **`55 × 119 px`** (`PLAYER_WIDTH = 55`, `PLAYER_HEIGHT = 119`, `PLAYER_MODEL_SCALE = 1.18`).
- **Top `35 px` (`yOffset 0..35`) is Non-Colliding Nameplate Air-Space** (`PLAYER_VISUAL_TOP_OFFSET = 35`). The player's actual visual body height is `84 px` (`35..119`). This prevents the player's head from hitting low ceilings prematurely and lets the overhead nameplate overlap ceiling tiles cleanly.
- **4 Contoured Horizontal/Ceiling Collision Bands** (all centered on `centerX = body.x + 27.5`):
  1. `head_crown`: `yOffset 35..43`, `halfWidth = 13 px` (`26 px` wide)
  2. `head`: `yOffset 43..65`, `halfWidth = 16 px` (`32 px` wide)
  3. `torso_arms`: `yOffset 65..95`, `halfWidth = 18 px` (`36 px` wide)
  4. `legs_feet`: `yOffset 95..119`, `halfWidth = 18 px` (`36 px` wide)
- **Lateral World Bounds** clamp against the visual body half-width (`18 px`), not the `55 px` frame edge, so the player's shoulders touch the exact world border.

### 3.2 Horizontal & Vertical Physics Constants and Quirks
| Parameter | Value | Behavior / Quirk |
|---|---|---|
| `MAX_RUN_SPEED` | `228 px/s` | Modified by surface: **Water = `0.68×`**, **Ice = `1.18×`** |
| Horizontal damping | `expDamp` | Frame-rate independent exponential easing (`lambda` values: Ground `13.5` / reverse `18.0` / stop `14.2`; Air `9.2` / reverse `11.5` / stop `3.2`; Water `8.2` / reverse `10.5` / stop `6.8`; Ice `4.4` / reverse `5.8` / stop `2.2`) |
| `GRAVITY` | `1480 px/s²` | **Apex Hang-Time Quirk**: when `!grounded && |vy| < 92`, gravity is multiplied by **`0.86×`**. **Short-Hop Cut Quirk**: releasing Jump while rising (`vy < 0`) multiplies gravity by **`1.35×`** AND exponentially damps `vy` toward `-140` (`lambda = 15.5`). |
| `JUMP_VELOCITY` | `-769 px/s` | Grounded jump impulse |
| `MAX_FALL_SPEED` | `820 px/s` | Terminal velocity in air |
| `COYOTE_TIME` | `0.10 s` | Grace window to jump after walking off a ledge |
| `JUMP_BUFFER_TIME` | `0.12 s` | Queues a jump pressed slightly before landing |
| **One-Way Platforms** | `collision === 'platform'` | Solid from above only when `!input.down && prevBottom <= tileTop + 6`. Holding **Down (`S`/`ArrowDown`)** drops through. |
| **Bounce Pad** (`ID 112`) | `jumpVel * 1.62` | Launches upward with `grounded = false`; intentionally does **not** restore air-jump charges. |
| **Water Physics (`inFluid === 1`)** | Buoyancy & Swim | Holding Jump accelerates upward (`-920 px/s²`, capped at `-270 px/s`); gravity `0.36×` capped at `+200 px/s` with `2.2×` drag. **Water-Entry Air-Jump Reset Quirk**: entering water once refreshes air-jump charges (`waterEntryUsed = true`), preventing infinite double-jump replenishment by bobbing at the surface until grounded on dry land. |
| **Acid (`inFluid === 2`) & Death Spikes (`GP_DEATH_SPIKES`)** | Hazard | Flags `hazardHit: 'acid' | 'spikes'`; triggers respawn/damage handling. |

### 3.3 Back Equipment Aerial Mobility (`BACK_MOBILITY_REGISTRY`)
- **Wings (`404, 410, 411, 412, 413`)**: Grant **+1 mid-air Double Jump** (`vy = jumpVel`).
- **Compact Propulsion Pack (`473`)**: Grants **+1 mid-air Propulsion Boost** (`vy = jumpVel * 1.15`, plus horizontal surge `+110 px/s` capped at `1.25× effectiveMaxRun`).
- **Mid-Air Swap Clamping (`clampAirJumpsForEquipment`)**: Unequipping wings mid-air immediately clears remaining charges to `0`; equipping wings mid-air never grants free extra charges until grounded.

### 3.4 Drops, Walk-Over Pickup & Gem Combining
- **Zero Magnetic Pull**: `DROP_MAGNET_RADIUS = 0`. Pickup requires direct walk-over overlap (`isPlayerTouchingDrop`) between the player's visual body bounds (`36×84`) and the full `60×60` tile containing the drop.
- **Non-Gem World Drops**: Displayed in a **`30×30 px` Translucent Dark Glass Pixel Frame** (exact 1/4 area of a `60×60` tile) with `1 px` obsidian outer bezel, beveled cyan/slate glass border, top-left catchlight, centered `24×24 px` sprite, and bottom-right stack badge when `qty > 1`. Multiple drops of the same item in a tile merge into one bobbing stack.
- **Gem World Drops (Frameless 5-Tier Denominations)**:
  - Rendered **frameless** at native `2 px/texel` with pixel-stepped ground shadow, tier luster aura, and animated specular glint — **zero count badges**.
  - **5 Value Tiers**: Yellow `1` (`14×18`, Citrine Shard) → Blue `5` (`18×18`, Sapphire Brilliant) → Red `10` (`18×22`, Ruby Crown) → Green `50` (`22×24`, Emerald Prism) → Purple `100` (`26×28`, Void-Amethyst Sovereign).
  - **In-Tile Combining**: Multiple gem drops on the same tile greedily combine into higher-tier single-value denominations (`100 / 50 / 10 / 5 / 1`).

---

## 4. Controls & Input Modes

### 4.1 Desktop Keyboard & Mouse (`engine.ts`, `App.tsx`, `GameHud.tsx`, `FishingMinigameHud.tsx`)
| Input | Action |
|---|---|
| `A` / `ArrowLeft`, `D` / `ArrowRight` | Move Left / Right (also slides Fishing Lever left/right during fishing fight) |
| `W` / `ArrowUp` / `Space` | Jump / Double-Jump / Swim Up (`Space`/`Enter` also strikes/reels during Fishing) |
| `S` / `ArrowDown` | Drop through one-way platforms |
| `B` or `I` | Toggle expandable Inventory / Wardrobe drawer |
| `Escape` | Closes top-most overlay in `globalOverlayStack` (Zoom popover, active modal/drawer) or toggles Pause Menu |
| `1`, `2`, `3` (during Void Dungeon) | Drink Dungeon Potion slots `0, 1, 2` |
| `E` (during Void Dungeon) | Activate Void Exit Portal when standing on exit tile |
| **Left-Click / Hold Drag** | Context action at cursor tile (Punch/Break with Fist, Place block/seed/fluid, Plow with Hoe, Inspect/Configure with Wrench, Cast Fishing Rod into Pond Water, Attack in Dungeon). Dragging uses **Bresenham line interpolation** (`enqueueBresenhamTiles`) so fast sweeps never skip tiles. |
| **Right-Click** | Context menu suppressed (`preventDefault`); reserved for alternate inspect/cancel |
| **Hover (Wrench active)** | Highlights reachable interactable tiles and emits inspect preview (note: passive block highlight frame on normal break/place was intentionally removed) |

### 4.2 Mobile / Touch Controls (`GameHud.tsx`, `PunchJoystick`, `InventoryDrawerModal.tsx`)
- Toggleable on-screen **Left / Right movement arrows**, **Jump button**, and **Directional Punch/Place Joystick** (`setTouchMove`, `setTouchJump`, `setTouchPunchStick`).
- **3-Detent Draggable Expandable Inventory Tray** (Growtopia / Pixel Worlds style):
  - **Collapsed** (bottom hotbar dock + drag handle grip)
  - **Half** (compact split view keeping world playable above)
  - **Full** (full-height backpack/wardrobe management)
  - Velocity-flick snapping (`INVENTORY_FLICK_VELOCITY_THRESHOLD`) + tap-to-toggle + live world playability while tray is open.
- **Hotbar Direct Assign & Primary Hold**:
  - Slot 1 is fixed to active primary tool (`Fist` / worn tool); assignable slots start at index 1 (`FIRST_ASSIGNABLE_HOTBAR_SLOT`).
  - Long-press (`HOTBAR_PRIMARY_HOLD_MS`) on Slot 1 shows a radial progress ring to quick-unequip worn hand tool.
- **Camera Zoom**: 5 discrete zoom presets (`1: 1.22×`, `2: 1.0× Default`, `3: 0.9×`, `4: 0.8×`, `5: 0.725×`) plus continuous scale (`MIN_PLAYER_ZOOM = 0.75` to `MAX_PLAYER_ZOOM = 2.25`, base `DEFAULT_VIEW_SCALE = 1.5`), plus automatic smooth Fishing Macro Zoom during casts.

---

## 5. Complete Item, Block & Content Registry (`306` Active Items)

All definitions live in `src/game/catalog/**` (`ITEM_IDS` has `571` enum keys including legacy/reserved IDs; **`306` active items** populate `CATALOG`).

### 5.1 Category Breakdown & ID Ranges
| Category | Count | ID Range | Key Examples & Mechanics |
|---|---|---|---|
| `foreground` | `78` | `0..1409` | Terrain (Dirt, Grass, Plowed Dirt Soil, Stone, Bedrock, Ice, Sand, Snow), architectural & modern structural blocks, platforms (`3` platform-collision tiles), doors (`GP_DOOR`, `GP_DUNGEON_DOOR`, `SCIFI_AIRLOCK_DOOR`), hazards (`GP_DEATH_SPIKES`), Void Dungeon masonry/barriers/exit portal |
| `background` | `15` | `503..1414` | `BG_SKY (503)`, cave/brick/wood/sci-fi/void walls (recessed with 8-neighbor depth shadows) |
| `tool` | `7` | `1..1304` | Builder Fist (`1`), Tinker Wrench (`2`), Farming Hoe (`133`), Bamboo Pond Rod (`1301`), Riverglass Rod (`1302`), Prismatic Rod (`1303`), Pond Watering Can (`1304`) |
| `interactive` | `24` | `100..1328` | World Gate (`100`), Bounce Pad (`112`), WorldCore (`153`), Starter Lootbox (`157`), Announcements Board (`160`), Gateway Panel (`161`), Sign (`509`), Seed Pot (`550`), Matteragen Engines T1–T5 (`551..555`), ATM Machine (`556`), Scenic Modulator (`560`), Display Block (`565`), Wearable Mannequin (`571`), Aquamint Press (`1306`), Tackle Box (`1307`), Aquarium Tank (`1308`), Glowing Lily Pad (`1309`), Koi Paper Lantern (`1310`), Mossy Stepping Stone (`1311`), Fishing Station (`1328`) |
| `fluid` | `5` | `110..1300` | Shallow Water (`110`), Acid Vat (`111`), Ocean Water (`113`), Darkdepth Water (`114`), Pond Water (`1300`) |
| `seed` | `20` | `1000..1043` | 20 Crop Seeds (Turnip Lv.1 → Saffron Lv.45), sown onto empty tiles above `PLOWED_DIRT_SOIL` |
| `material` | `30` | `1020..1327` | 20 Harvested Crop Produce items + 10 Pond Fish species (`1318..1327`) |
| `farmable` | `25` | `1200..1224` | 5 Tiers × 5 Purity Ranks (Micro Core → Apex Sovereign) across 5 branches: Botanical, Geomineral, Luminescent, Arcane, Cosmic — power-fuel Gem Cells generated by Matteragen Engines |
| `wearable` | `73` | `401..473` | 9 equipment slots: `head (12)`, `face (1)`, `torso (10)`, `back (15)`, `hand (6)`, `legs (10)`, `feet (10)`, `aura (10)`, plus `bait (6)` equipped from consumables. Includes Knight Armor & Aura sets, Sci-Fi Armor sets, Wings (`404, 410..413`), Compact Propulsion Pack (`473`). |
| `consumable` | `28` | `155..1400` | World Blast (`155`), 16 Scenic Shifter Orbs (`561..580`), Rapid-Bloom & Bountiful Harvest Fertilizers (`581..582`), Aquabit (`1305`), Aqua Byte (`1329`), 6 Pond Baits (`1312..1317`), Void Dungeon Key (`1400`) |
| `misc` | `1` | `1401` | Miscellaneous / Dungeon currency & relic entries |

### 5.2 Inventory & Wardrobe Rules (`rules.ts`)
- **Standard Backpack**: Starts at `20` slots (`MAX_INVENTORY_SLOTS`), upgradeable in `+5` increments up to `50` slots (Gem costs: `[150, 300, 500, 800, 1200, 1800]`). Max stack size `500` (`MAX_INVENTORY_STACK`).
- **Separate Wardrobe Compartment**: `50` slots (`MAX_WARDROBE_SLOTS`) dedicated to `wearable` and `tool` items; does not consume standard backpack slots.
- **Deterministic Sort Order**: Fist → Wrench → Tools → Locks/Doors → Interactive → Seed Pot → Seeds → Farmables → Crops → Foreground → Background → Materials → Misc → Fluids → Consumables → Wearables.

---

## 6. Core Gameplay Loops & Progression Systems

### 6.1 Economy, Currencies & Store
- **Currencies**:
  1. **Gems** (primary universal currency; dropped physically as 5-tier gems, minted by ATMs, spent in Gem Store `55` listings across `seeds`, `blocks`, `tools`, `wearables` and inventory upgrades)
  2. **DigiBits / AlterBits** (earned by selling harvested crops; spent on WorldCore upgrades, Vaultbox unlock `1,750`, Pond Water, Fishing Station, Homeworld tiers)
  3. **Aquabits & Aqua Bytes** (earned from Pond Fishing & Aquamint Press; spent on Fishing upgrades, Bait, Pond Decor, and Void Dungeon Keys)
  4. **Void Coins** (earned inside Void Tower Dungeon runs; spent on Void Dungeon rewards & progression)
  5. **Bio-Crystals / Catalysts** (earned from Perfect Catches & Pond Tiers; used in Bio-Infuser / Fishing Station crafting)
- **Progression Curves (`src/game/core/config.ts`)**:
  - **Player Main Level** (max 100)
  - **WorldCore Level** (max 50)
  - **Crop Mastery Level** (max 50 — unlocks 20 crop tiers from Lv.1 Turnip to Lv.45 Saffron)
  - **Farmablock Mastery Level** (max 50 — unlocks Gem Cell Tiers 1..5 at Lv. `1, 3, 5, 8, 12`)
  - **Angler Mastery Level** (`MAX_ANGLER_MASTERY_LEVEL` — unlocks Rod Mk I–V & pond milestones)

### 6.2 Farming & Matteragen Automation
- **Crop Farming**: Plow `GP_DIRT` or `GP_GRASS` using `Farming Hoe (133)` → creates `PLOWED_DIRT_SOIL` (capped by Homeworld Ground Fertility level). Sow Crop Seed above it. 5 visual growth stages (`planted`, `sprout`, `young`, `developing`, `mature`). Optional Watering Can hydration (`HYDRATED_GROWTH_SPEED_MULT` + `HYDRATED_HARVEST_BAIT_DROP_CHANCE`) and Fertilizers (`Rapid-Bloom`, `Bountiful Harvest`).
- **Matteragen Engines (Tiers I–V, IDs `551..555`)**: Max `20` per world. Consume World Power while active, cycle through timed matter generation with 3 bespoke upgrade tracks (**Cycle Speed `1..10`**, **Energetic Efficiency `1..6`**, **Yield `1..10`**), and produce tiered Gem Cell farmablocks to break for Gems & XP.
- **ATM Machine (`556`)**: Periodic Gem minting with 3 live visual screen states (Inactive crimson, Cycling progress bar, Ready emerald faceted gem).

### 6.3 Living Pond Fishing System (`src/game/fishing/**` & `pondCatalog.ts`)
- **Pond Classification (`fluids.ts`)**: Flood-fills connected `POND_WATER (1300)` tiles into 3 tiers:
  - **Shallow Brook** (`>= 1` tile, depth `>= 1`, catalyst yield `1`)
  - **Deep Basin** (`>= 6` tiles, depth `>= 2`, catalyst yield `2`)
  - **Sunken Grotto** (`>= 15` tiles, depth `>= 3`, catalyst yield `3`)
- **Gear**: 3 Rod Bases (`Bamboo`, `Riverglass`, `Prismatic`) each upgradeable through **Mk I–V** (`MAX_ROD_MK_RANK`) and personal **Lv. 1–10** (`MAX_ROD_PERSONAL_LEVEL`), plus 6 Baits (`Worm Grub` → `Prismatic Lure`), Tackle Box (`max 5`, passive bait generator), Watering Can, Aquamint Press, Aquarium Tank, Fishing Station, and 5 Pond Decor unlockables.
- **10 Fish Species** across 5 Fight Archetypes (`cruiser`, `tank`, `sprinter`, `trickster`, `apex`): Sunleaf Minnow, Moss Loach, Copper Carp, Dewdrop Dace, Lantern Koi, Jade Perch, Amber Catfish, Prism Angelfish, Opal Sturgeon, Starlight Arowana.
- **Interactive Fishing Loop (`FishingMinigameController`)**:
  - Cast into highlighted 2-block surface water tiles (shimmering hotspots cut wait time via `HOTSPOT_BITE_WAIT_MULT`).
  - Wait → Nibble / Jig → **`STRIKE_WINDOW`** (bold green `STRIKE` callout above head) → **Fight Phase**: balance line tension & fish stamina via **Slide Lever** (`A`/`D` or touch drag) + **Rotary Reeler** (`Space` / crank drag during `DAZE_REELER` windows, powered by `fishingReelerMath.ts`).
  - Catch outcomes: Parabolic leap-out animation + glow morph → Catch Card (weight, size tier, Perfect Catch catalyst/weight bonus, Codex milestone tracking, Fish Archive storage) OR rapid swim-away escape animation.

### 6.4 Void Tower Action Dungeon (`src/game/dungeon/**` & `gatewayCatalog.ts`)
- **Entry**: Crafted/purchased `Void Dungeon Key (1400)` (`250` Gems or `15` Aquabits) activated at the Homeworld **Gateway Panel** (`120s` portal window).
- **Procedural 6-Room Gauntlet**: Entry Hall (20w) → 4 shuffled rooms (`obsidian_crossing`, `iron_bridge_hall`, `split_catacomb`, etc., 18..24w) → Boss Sanctum (26w). Entering a room seals the left `VOID_BARRIER` gate one-way; defeating all enemies shatters the right exit gate.
- **Player Combat Stats**: `150` base HP, `12` base melee damage, `0.28s` attack cooldown, `88 px` attack reach, `0.7s` post-hit invulnerability, armor cap `60%`, speed cap `+45%`.
- **6 Articulated Enemies** (`TEX=2` procedural rigs in `dungeonEnemyRig.ts`):
  - `Crimson Stalker` (38 HP, melee), `Venom Oculus` (28 HP, flying ranged), `Magma Golem` (72 HP, heavy armored), `Feral Leaper` (32 HP, fast pouncer), `Frost Siphon` (46 HP, ranged), and Boss **`Gilded Warden`** (220 HP, melee + ranged).
- **4 Run-Scoped Potions** (looted from Dungeon Lootboxes, hotkeys `1`/`2`/`3`): `Vitality Draught` (+25 HP), `Fury Elixir` (+25% DMG), `Aegis Tonic` (+15% ARM), `Swiftness Vial` (+15% SPD).
- **Completion**: Reach exit portal (`E`) after clearing Boss Sanctum or Retreat; server awards collected Void Coins, XP, and loot back to persistent solo profile.

---

## 7. Rendering Pipeline & Pixel-Art Standards

### 7.1 Pixel-Art Visual Rules
- **Nearest-Neighbor Crispness**: `imageSmoothingEnabled = false` on all pixel canvas passes.
- **Texel Scale**: World blocks authored on `30×30` grids (`blockTextures30.ts`, `catalogArt30/**`, `modernStructuralArt30.ts`) drawn at `2×` (`60×60`). Gems (`gemArt.ts`) and Void enemies (`dungeonEnemyRig.ts`) also lock strictly to `2 px/texel`.
- **2.5D Polish**: Deterministic tile variants (`pickDeterministicTileVariant`), 8-neighbor seamless tile joining (`textureOverrides.ts`), block overhangs (`blockOverhang25D.ts`), 2.5D bevel & selective outlines (`itemTexture25D.ts`), and background/foreground depth shadow strips (`depthShadowPolish.ts`).
- **Articulated Character Rig (`playerSpriteHD.ts` + `wearables/**`)**: Layered modular HD pixel character with directional facing, walk cycle, squash-and-stretch landing impulses, animated 2.5D wings (`wearableWings25D.ts`), Knight armor/capes/auras (`wearableKnightAuraArt.ts`), Sci-Fi armor (`wearableSciFiArmorArt.ts`), and dynamic worn hand tools with directional slash arcs (`wearableHandItemArt.ts`).

### 7.2 Exact Frame Render Pass Order (`BlockgroveEngine.render()`)
1. **Pass 1 — Sky & Parallax Backdrop**: Custom Scenic Modulator theme (16 themes across `engineBackdrops.ts`, `sceneryThemeRenderers.ts`, `sceneryThemeRenderersPart2.ts`) or biome-aware pixel sky & parallax layers.
2. **Pass 1b — Midground Atmosphere**: Volumetric haze & distant weather particles behind terrain (`atmosphereRenderer.ts`).
3. **Pass 3 — Dirty-Chunk Terrain Cache**: `16×16` offscreen chunks (`engineChunkCache.ts`, `tileAtlas.ts`, `tileRenderer.ts`) drawing background walls + foreground tiles; excludes dynamic machines, fluids, and animated Void gates.
4. **Pass 3c — Per-Tile Spring/Impact Animations**: Placement spring-pop (`1.24 → 0.96 → 1.04`) and strike squash.
5. **Pass 4 — Dynamic World Props & Cracks**: Planted crops/trees, damage crack overlays (`crackTextures.ts`), silhouette 90ms hit-flash.
6. **Pass 5b/c/d — High-DPI Landmarks & Machines**:
   - Plaza landmarks (2×1 Announcements Board with scanlines/unread dot, 1×1.5 Gateway Panel pedestal, WorldCore crystal shimmer)
   - High-DPI `240×240` Matteragen Engines with 3-state hollow chamber VFX (Idle hollow / In-Progress vertical particle beams / Ready dense luminous core)
   - ATM 3-state screen bezel (Idle crimson standby / In-Progress loading bar / Ready faceted emerald gem)
   - Display Blocks (showcased item + glass glint), Aquarium Tanks (bubbles), Tackle Boxes (cantilevered open/closed + bobber badge), Aquamint Press sparks, Wearable Mannequins (stone-grey full-scale player statues on pedestals).
7. **Pass 5d-2 — Collectible Drops**: Rendered in front of machines/blocks — frameless 5-tier pixel gems + `30×30` Dark Glass framed item drops with stack count.
8. **Pass 5d-void — Void Dungeon Dynamic Pass**: Pale ash motes, flickering Voidflame braziers, animated `VOID_BARRIER` gates & exit portal, dungeon lootboxes, Void Coin drops, articulated enemies.
9. **Pass 5e — Entrance Portal Back Vortex** (behind players).
10. **Pass 6 & 7 — Remote Players & Local Player**: Full articulated rig + worn tools + slash arc.
11. **Pass 7a — Front-Layer Translucent Fluids**: Water & Acid rendered **in front of players** with 8-neighbor + 4-corner seamless merging (zero corner gaps), subsurface tint, animated caustics, and exposed meniscus foam.
12. **Pass 7b — World Signs, Pond Hotspots, Fishing Hook Cues & Fishing Lines**:
    - Standing-on-tile Sign banners & NEXUS directional labels
    - Pond hotspot sparkles, subtle water ripple + floating metallic fish hook on castable surface tiles (no blocky tile frame)
    - Tension-reactive fishing line, bobber, dizzy stars, bold green `STRIKE` badge, caught fish parabolic leap / escaped fish swim-away
    - Wrench-mode reachable interactable highlights, brush trails, ghost preview (when enabled).
13. **Pass 7c & 8 — Foreground Atmosphere, Pooled VFX Particles & Floating Popups**: Weather foreground particles, splashes, sparks, shards, dust, rings, damage/gem/XP popups (`enginePool.ts`, `particleEffects.ts`).
14. **Pass 9 — Crisp HiDPI Screen-Space Overlays**: Player nameplates & title badges, wrench badges, floating dungeon enemy HP bars & windup `!` telegraphs.
15. **Pass 10 — Hybrid HD-2D Dynamic Lighting & WebGL2 Post-FX (`lightingEngine.ts`, `webglPostFx.ts`, `postFxPass.ts`)**: Tile lightmap propagation + player aura + Kawase bloom + lighting composite + shockwave distortion (respects `VisualQualityTier` and reduced-motion preferences).

### 7.3 Audio & Haptics
- **Procedural WebAudio Synth (`src/game/core/audio.ts`, 2,440 lines)**: Material-specific break/place/step sounds (`SoundMaterial`), gem chimes, level-up fanfares, fishing reel clicks/splashes/strike stings, dungeon combat hits.
- **Haptics (`src/game/core/haptics.ts`)**: Configurable vibration patterns for mobile touch actions (`HapticEventType`), persisted in `localStorage`.

---

## 8. Implemented UI Screens, HUD & Modals

- **App Lifecycle Stages (`src/App.tsx`)**:
  1. `title` — `TitleScreen` + animated starry-night canvas backdrop + `AuthTransitionOverlay`
  2. `hub` — `ModeSelection` (3-tab standalone hub: `HubWorldsPage`, `HubMarketplacePage`, `HubProfilePage` with `HubAvatarStage` and local JSON save backup/restore)
  3. `playing` — Full-viewport game canvas + `WorldTransitionOverlay` + `GameHud`
- **In-World HUD (`src/components/GameHud.tsx`)**:
  - Top-left: `PixelPlayerCardBanner` (level crest, currencies with `AnimatedCurrencyValue` & `HudValueIndicatorsOverlay` delta indicators, Homeworld quick actions)
  - Top-right: Menu/Pause button, Zoom preset selector (`1..5`), FPS/Hz monitor pill, Dev/Admin tool button (when developer mode enabled)
  - Bottom: Growtopia/Pixel Worlds **3-Detent Expandable Inventory/Wardrobe Tray** (`InventoryDrawerModal` + `InventoryHotbarDock` + `InventoryItemPassport` + `InventoryManagementBar` + `WardrobeWornSetView`) + mobile touch controls (`GameHudControls` + `PunchJoystick`)
  - Context overlays: `FishingMinigameHud` + `FishingCatchCard`, `DungeonHud`, `GlobalTapVfxOverlay`
- **Interactive World Modals** (15 specialized panels):
  - `HomeworldOverviewModal` + `HomeworldPondTab` (size/fertility/power upgrades, Vaultbox unlock, Pond overview)
  - `TileInspectModal` & `MachinePanels` (Signs, Doors, Locks, Vending, Vaultbox, Seed Pots, Matteragen, ATM)
  - `ProviderManagementModal` (Matteragen 3-track upgrades, relocate, claim, power toggle)
  - `ScenicModulatorModal` (16 Shifter Orb themes with live atmospheric preview)
  - `GatewayPanelModal` (Void Dungeon key purchase/activation & run entry)
  - `AnnouncementsBoardModal`, `DisplayBlockModal`, `MannequinModal`, `AquariumTankModal`, `BioInfuserModal`, `FishingStationModal`
  - `ProfileDrawerModal` (stats, gear quick-view, `profileQuestPadView` quests, mastery coins)
  - `PauseMenuModal` (audio/haptics/touch/visual FX settings via `VisualFxSettingsPanel`, backup/restore, return to hub)
  - `DeveloperToolPanelModal` (live config/dataset editor, item giver, admin world edit toggle)
