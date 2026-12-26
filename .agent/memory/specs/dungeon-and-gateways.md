# Living Spec: Void Tower Dungeon & Gateway Attunement (`specs/dungeon-and-gateways.md`)

> `Last-Verified: 2026-12-26` | **Sources:** `src/game/dungeon/*`, `src/game/world/gatewayCatalog.ts`, `src/game/offline/server/tileActionHandlers.ts`

---

## 1. Gateway Attunement & Portal Timers
- **Portal Attunement (`GATEWAY_KEY_SPECS`):**
  - Consumable `VOID_DUNGEON_KEY` (`1400`) attunes the Sanctuary Entrance Portal (`100`) to destination `void_tower`.
  - **Portal Opening Window:** Exactly **2 minutes (`2 * 60_000` = `120_000ms`)**. Countdown displayed in `GatewayPanelModal` and Entrance Portal badge.
  - **Entry Transition:** Interacting with the Entrance Portal or clicking `"Enter"` in the panel consumes 1× key from inventory, plays the cosmic pixel-shutter transition with glowing seams, backs up the Homeworld state, and generates a fresh 6-floor Void Tower instance.

---

## 2. 6-Floor Procedural Tower Architecture
- **Dimensions:** Width `22` tiles, Floor height `10` tiles, Total height `64` tiles.
- **Vertical Bottom-Up Progression:**
  - **Floor 1 (Spawn Base, F0):** Bottom floor. Outer bedrock floor, climbable platforms, starter enemies (1–2 stalkers/leapers), optional lootbox.
  - **Floors 2–5 (Expedition Gauntlets, F1..F4):** Shuffled templates (`twin_pillars`, `bridge_gauntlet`, `split_alcoves`, `stepped_arena`, `pillar_pit`, `high_perch`).
  - **Floor 6 (Summit Sanctum, F5):** Boss arena containing the `Void Warden` and inactive `VOID_EXIT_PORTAL` (`1404`).
- **Dynamic Ceilings & Floor Barriers (`VOID_BARRIER` `1403`):**
  - Floors 1–5 feature centered 3-tile ceiling barriers.
  - Barriers are dynamic (bypassing chunk caching) and shatter instantly with pooled Void XP when all enemies on the current floor are slain.

---

## 3. Real-Time Combat Simulation & Enemy Rigs
- **Modular Enemy Rigs (`dungeonEnemyRig.ts`):** Z-ordered procedural body parts with patrol, windup, attack, and recover phases.
- **Enemy Archetypes (`DUNGEON_ENEMY_SPECS`):**
  - `void_stalker`: Cloaked melee scout, rapid directional lunges.
  - `void_wisp`: Floating core, fires aimed void energy projectiles.
  - `void_golem`: Heavy stone brute with high base armor mitigation.
  - `void_leaper`: High-mobility jumper that vaults obstacles.
  - `void_siphon`: Robed occult caster firing 3-bolt fan projectiles.
  - `void_warden` (Boss): Crowned behemoth with greatblade. Enrages below 50% HP (increasing attack speed and particle aura) and summons an add once.

---

## 4. Knight Gear Scaling & Temporary 3-Slot Potions
- **Knight-Only Void Scaling (`computeKnightVoidGearBonuses`):**
  - Knight Armor (head, chest, legs, feet across Copper, Iron, Silver, Gold, Cosmonite, Divine): Each piece adds direct % armor mitigation.
  - Knight Swords (Copper..Divine): Grants flat +DMG bonus to basic attacks.
  - All non-Knight items (Sci-Fi suits, capes, auras) grant 0 bonus.
- **Temporary Potion Bar (`DUNGEON_POTION_SPECS`):**
  - 3-slot HUD bar (`1`, `2`, `3` hotkeys or touch).
  - Dropped from lootboxes or starter cache:
    - `vitality_draught`: Heals +25 HP (clamped to maxHp).
    - `fury_elixir`: +25% attack damage for the run.
    - `aegis_tonic`: +15% armor mitigation (clamped to 60%).

---

## 5. Pooled Rewards & Summit Exit
- **Reward Conservation:** Void Coins (`1401`) and Void Mastery XP are pooled during active simulation.
- **Victory:** Unlocked upon defeating the Void Warden on the Summit. Stepping on `VOID_EXIT_PORTAL` completes the dungeon, awards accumulated Void Coins to player inventory, advances Void Mastery Level monotonically, and triggers the victory summary modal.
- **Defeat:** Dropping to 0 HP wipes pooled rewards and temporary stats, returning the player safely to the Homeworld.
