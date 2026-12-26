# Runbook 03: Adding a Client Message, Tile Action, or Host Handler

> Step-by-step checklist for declaring and wiring new gameplay actions and host messages in the offline local server.

---

1. **Declare Shared Types (`src/game/network.ts`):**
   - Add new client message union variant to `ClientMessage` or new `TileActionKind` in `network.ts`.
   - If player profile or world state changes, add optional/defaulted fields to `SoloProfileRecord` (`typesAndHydration.ts`) or `WorldState` (`worldGen.ts`).
2. **Implement Local Host Authority (`src/game/offline/`):**
   - For general messages, add the dispatch branch to `handleClientMessage()` in `localVirtualServer.ts`.
   - For tile interactions, add the action handler to `server/tileActionHandlers.ts`.
   - For generator / homeworld mechanics, add to `server/homeworldHandlers.ts`.
   - For store / vendor transactions, add to `server/storeVendorHandlers.ts`.
   - Enforce server authority: coordinate bounds, inventory balance check, atomic state update, and appropriate `this.sendAck(msg, true)` / `this.emitProfile()`.
3. **Save Hydration & Persistence:**
   - Update `hydrateAndSanitizeWorld()` and `normalizeSoloProfileFromLegacy()` in `server/typesAndHydration.ts` with safe defaults.
   - Call `await this.persistProfile()` or `await this.persistWorld()` as appropriate.
4. **Client & HUD Dispatch:**
   - Wire UI triggers via `useGameActions()` in `src/contexts/GameActionsContext.tsx` or direct `sendMessage()`.
5. **Verification:**
   - Run targeted suite (e.g. `npm test`), `compile_applet`, and `lint_applet`.
