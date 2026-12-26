# L5 Project Memory Index (`/.agent/memory/INDEX.md`)

> `Last-Verified: 2026-12-26` | **Truth Rule:** Inspected live source code ALWAYS overrides stale notes. Manage quickly via `MEM{` (`/.agent/logic/04-memory-and-truth-protocol.md`).

---

## 1. Core Memory Files
| File | ID Prefix | Purpose | Edit Frequency |
|---|---|---|---|
| `architecture.md` | — | Verified client, offline IndexedDB host & build topology | On architectural changes (`MEM{ sync`) |
| `registries.md` | — | Canonical `ITEM_IDS` ranges (incl. Pond `1300..1329` & Dungeon `1400..1404`), 20 crops, 3 storefronts, Visual FX & test suites | On content/catalog changes (`MEM{ sync`) |
| `decisions.md` | `D-###` | Numbered confirmed decisions (`CONFIRMED` / `SUPERSEDED`) | Frequent (`MEM{ add` / `edit`) |
| `exclusions.md` | `E-###` | Locked boundaries, "do not touch" & rejected ideas (`LOCKED` / `LIFTED`) | Frequent (`MEM{ add` / `remove`) |
| `open-items.md` | `O-###` | Unresolved questions, assumptions, known bugs & tech debt | Frequent (`MEM{ add` / `edit`) |
| `lessons.md` | `L-###` | Past bug root causes & permanent guardrails (`ACTIVE` / `OBSOLETE`) | After subtle bugs/audits |
| `session-ledger.md` | — | Rolling chronological log of completed work & verification status | After completed tasks (`MEM{ compact`) |

## 2. Per-System Living Specs (`/.agent/memory/specs/`)
- `specs/avatars-and-wearables.md` — Live Modular Character Avatars, wearable slots, rig layers, HD wing sheets, and Wardrobe compartments.
- `specs/world-and-persistence.md` — Homeworld v2 centered generation (`28×26` T1 -> `87×66` T25), symmetric outward/downward expansion, Gate atop WorldCore floor block, and IndexedDB solo persistence.
- `specs/dungeon-and-gateways.md` — Void Tower Dungeon, 2-minute gateway window, 6 bottom-up floors, barrier shattering, enemy rigs, boss enrage, knight gear scaling, and temporary potions.
- `specs/fishing-and-pond.md` — Homeworld Pond, classic fishing core, Aquamint Press, Bio-Infuser, Aquarium Tank, Tackle Box, 10 fish species, and Angler mastery progression.

## 3. Active Mid-Flight Checkpoint
- `/.agent/context/active-task.md` — Current multi-phase task state & resume anchor.
