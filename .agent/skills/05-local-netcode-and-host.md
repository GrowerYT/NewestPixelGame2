# Deep Skill 05: In-Process Virtual Host, Netcode & Action Dispatch

> Covers local client-host messaging, authoritative simulation, tick loops, and tile action handlers.

---

## 1. Local Virtual Server Architecture
- Alteria runs a self-contained in-process server facade (`LocalVirtualServer` in `src/game/offline/localVirtualServer.ts`).
- Transport: `connectSocket()` returns an in-memory duplex channel (`send()` and `emit()` callbacks) matching the standard WebSocket API interface so client engine code remains transport-agnostic.
- Domain modularization (`src/game/offline/server/`):
  - `tileActionHandlers.ts`: Handles portal activation, matteragen claims, ATMs, display blocks, mannequins, vaultbox deposits/withdrawals, signs, doors.
  - `homeworldHandlers.ts`: Grid expansion, matteragen track upgrades, generator toggling.
  - `storeVendorHandlers.ts`: Seed purchases, crop selling, fertilizer, pond supplies, gem store.
  - `worldTileHandlers.ts`: Placement support, plow checks, damage tracking, break drops.
  - `adminHandlers.ts`: Developer tools, entity teleports, mode bypasses.

---

## 2. Server Authority & Anti-Dupe Invariants
- **Always Server-Authoritative:** Client requests (`ClientMessage`) describe intent; the host validates coordinates, ownership, permissions, and item quantities before mutating state.
- **Atomic Inventory Updates:** Never debit currency or remove items before verifying sufficient balance and target capacity.
- **Immediate Ack Delivery:** Always return `sendAck(msg, success, reason)` to unblock client prediction queues.

---

## 3. World Transitions & Channel Lifecycle
- On world switch or dungeon entry, clear temporary states and flush pending changes before instantiating the new world snapshot.
- Transition controllers (`authTransitionController.ts`, `worldTransitionController.ts`) coordinate shutter closure, canvas occlusion, and preload completion.
