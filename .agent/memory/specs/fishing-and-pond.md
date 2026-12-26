# Living Spec: Homeworld Pond, Fishing Core & Aquaponics (`specs/fishing-and-pond.md`)

> `Last-Verified: 2026-12-26` | **Sources:** `src/game/pondCatalog.ts`, `src/game/fishing/*`, `src/components/hud/FishingMinigameHud.tsx`

---

## 1. Item Allocations & Registries (`1300..1329`)
- **Pond Primitives:** `POND_WATER` (`1300`), `POND_WATERING_CAN` (`1304`), `BIO_CATALYST` (`1305`).
- **Pond Fishing Rods:** `POND_ROD_BAMBOO` (`1301`), `POND_ROD_FIBERGLASS` (`1302`), `POND_ROD_TITANIUM` (`1303`).
- **Machinery & Utilities:**
  - `BIO_INFUSER` / Aquamint Press (`1306`): Refines harvested pond products into Aquabits and compresses Aquabits into Aqua Bytes.
  - `TACKLE_BOX` (`1307`): Generates timed bait caches based on Homeworld power level.
  - `AQUARIUM_TANK` (`1308`): Live showcase tank displaying caught fish species.
- **Pond Decor:** `POND_LILY_PAD` (`1309`), `POND_CATTAIL` (`1310`), `POND_STEPPING_STONE` (`1311`).
- **Baits (`1312..1317`):** Worm, Grubs, Cricket, Minnow, Glow Shrimp, Dragon Nymph. Equipped in Wardrobe `bait` slot and automatically unequipped upon stack exhaustion.
- **Fish Species (`1318..1327`):** 10 species spanning Common, Uncommon, Rare, Epic, and Legendary tiers across 5 physical size scales (tiny, small, medium, large, colossal).
- **Currencies (`1328..1329`):** `AQUABIT` (`1328`) & `AQUA_BYTE` (`1329`) with reversible 100:1 Density Forge ratio.

---

## 2. Classic Fishing Mechanics & Minigame
- **Cast Phase:** Casting into fluid blocks (`POND_WATER`, `WATER_SOURCE`, `OCEAN_WATER`, `DARKDEPTH_WATER`).
- **Bite Window:** Bounded reaction window; striking triggers the reeler minigame.
- **Reeling Physics:** Tension gauge balancing pull velocity, drag resistance, and line snap limits.
- **Catch Summary (`FishingCatchCard`):** Displays fish pixel artwork, species name, weight/length roll, size tier badge, and earned Angler Mastery XP.

---

## 3. Angler Mastery & Progression
- Angler Mastery Level progresses from `1` to `50` with monotonic XP curves (`anglerXpForNextLevel`).
- Higher mastery increases bite frequency, expands tension tolerance margins, and unlocks advanced pond codex milestones.
