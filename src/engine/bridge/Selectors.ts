import type {
  CurrenciesSlice,
  DungeonBridgeSlice,
  FishingBridgeSlice,
  GameBridgeSnapshot,
  GameStage,
  HudChromeSlice,
  InventorySlice,
} from './GameStore.ts';

export const selectStage = (s: GameBridgeSnapshot): GameStage => s.stage;
export const selectCurrencies = (s: GameBridgeSnapshot): CurrenciesSlice => s.currencies;
export const selectInventorySlice = (s: GameBridgeSnapshot): InventorySlice => s.inventory;
export const selectFishingSlice = (s: GameBridgeSnapshot): FishingBridgeSlice => s.fishing;
export const selectDungeonSlice = (s: GameBridgeSnapshot): DungeonBridgeSlice => s.dungeon;
export const selectHudChromeSlice = (s: GameBridgeSnapshot): HudChromeSlice => s.hud;
