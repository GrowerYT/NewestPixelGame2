import type { EquippedWearables } from '@data/items/ids.ts';
import type { InventorySlot } from './Protocol.ts';

export type GameStage = 'loading' | 'title' | 'hub' | 'playing';

export interface CurrenciesSlice {
  readonly gems: number;
  readonly digibits: number;
  readonly aquabits: number;
  readonly aquaBytes: number;
  readonly voidCoins: number;
  readonly bioCrystals: number;
}

export interface InventorySlice {
  readonly slots: readonly InventorySlot[];
  readonly maxSlots: number;
  readonly equipped: EquippedWearables;
  readonly selectedItemId: number;
  readonly hotbarSlots: readonly (number | null)[];
}

export interface FishingBridgeSlice {
  readonly active: boolean;
  readonly phase: string;
  readonly tension: number;
  readonly fishName: string | null;
}

export interface DungeonBridgeSlice {
  readonly active: boolean;
  readonly roomIndex: number;
  readonly totalRooms: number;
  readonly hp: number;
  readonly maxHp: number;
  readonly voidCoinsEarned: number;
}

export interface HudChromeSlice {
  readonly worldName: string;
  readonly worldLevel: number;
  readonly playerLevel: number;
  readonly zoomMultiplier: number;
  readonly activeModal: string | null;
}

export interface GameBridgeSnapshot {
  readonly stage: GameStage;
  readonly currencies: CurrenciesSlice;
  readonly inventory: InventorySlice;
  readonly fishing: FishingBridgeSlice;
  readonly dungeon: DungeonBridgeSlice;
  readonly hud: HudChromeSlice;
}

export const INITIAL_GAME_BRIDGE_SNAPSHOT: GameBridgeSnapshot = Object.freeze({
  stage: 'loading',
  currencies: Object.freeze({
    gems: 0,
    digibits: 0,
    aquabits: 0,
    aquaBytes: 0,
    voidCoins: 0,
    bioCrystals: 0,
  }),
  inventory: Object.freeze({
    slots: Object.freeze([]),
    maxSlots: 20,
    equipped: Object.freeze({}),
    selectedItemId: 1,
    hotbarSlots: Object.freeze([]),
  }),
  fishing: Object.freeze({
    active: false,
    phase: 'idle',
    tension: 0,
    fishName: null,
  }),
  dungeon: Object.freeze({
    active: false,
    roomIndex: 0,
    totalRooms: 6,
    hp: 150,
    maxHp: 150,
    voidCoinsEarned: 0,
  }),
  hud: Object.freeze({
    worldName: '',
    worldLevel: 1,
    playerLevel: 1,
    zoomMultiplier: 1,
    activeModal: null,
  }),
});

export type StoreListener = () => void;

/**
 * Shallow-equality helper for narrow slice subscriptions.
 */
export function shallowEqual<T>(a: T, b: T): boolean {
  if (Object.is(a, b)) return true;
  if (typeof a !== 'object' || a === null || typeof b !== 'object' || b === null) {
    return false;
  }
  const keysA = Object.keys(a as Record<string, unknown>);
  const keysB = Object.keys(b as Record<string, unknown>);
  if (keysA.length !== keysB.length) return false;
  for (const key of keysA) {
    if (!Object.is((a as Record<string, unknown>)[key], (b as Record<string, unknown>)[key])) {
      return false;
    }
  }
  return true;
}

/**
 * Framework-agnostic atomic game state store designed for React `useSyncExternalStore`.
 * Supports slice-level listeners so high-frequency currency or fishing ticks never
 * wake unrelated HUD components (e.g., Inventory tray).
 */
export class GameStore {
  private state: GameBridgeSnapshot;
  private readonly listeners = new Set<StoreListener>();

  constructor(initialState: GameBridgeSnapshot = INITIAL_GAME_BRIDGE_SNAPSHOT) {
    this.state = initialState;
  }

  getSnapshot = (): GameBridgeSnapshot => this.state;

  subscribe = (listener: StoreListener): (() => void) => {
    this.listeners.add(listener);
    return () => {
      this.listeners.delete(listener);
    };
  };

  subscribeSlice<S>(
    selector: (snapshot: GameBridgeSnapshot) => S,
    listener: (nextSlice: S, prevSlice: S) => void,
    equals: (a: S, b: S) => boolean = shallowEqual
  ): () => void {
    let lastSlice = selector(this.state);
    return this.subscribe(() => {
      const nextSlice = selector(this.state);
      if (!equals(lastSlice, nextSlice)) {
        const prevSlice = lastSlice;
        lastSlice = nextSlice;
        listener(nextSlice, prevSlice);
      }
    });
  }

  setState(updater: (prev: GameBridgeSnapshot) => GameBridgeSnapshot): void {
    const next = updater(this.state);
    if (Object.is(next, this.state)) return;
    this.state = next;
    for (const listener of this.listeners) {
      listener();
    }
  }

  patch(partial: Partial<GameBridgeSnapshot>): void {
    this.setState((prev) => ({
      ...prev,
      ...partial,
    }));
  }

  patchCurrencies(partial: Partial<CurrenciesSlice>): void {
    this.setState((prev) => {
      const nextCurrencies = { ...prev.currencies, ...partial };
      if (shallowEqual(prev.currencies, nextCurrencies)) return prev;
      return { ...prev, currencies: nextCurrencies };
    });
  }

  patchInventory(partial: Partial<InventorySlice>): void {
    this.setState((prev) => {
      const nextInventory = { ...prev.inventory, ...partial };
      if (shallowEqual(prev.inventory, nextInventory)) return prev;
      return { ...prev, inventory: nextInventory };
    });
  }

  patchFishing(partial: Partial<FishingBridgeSlice>): void {
    this.setState((prev) => {
      const nextFishing = { ...prev.fishing, ...partial };
      if (shallowEqual(prev.fishing, nextFishing)) return prev;
      return { ...prev, fishing: nextFishing };
    });
  }

  patchDungeon(partial: Partial<DungeonBridgeSlice>): void {
    this.setState((prev) => {
      const nextDungeon = { ...prev.dungeon, ...partial };
      if (shallowEqual(prev.dungeon, nextDungeon)) return prev;
      return { ...prev, dungeon: nextDungeon };
    });
  }

  patchHud(partial: Partial<HudChromeSlice>): void {
    this.setState((prev) => {
      const nextHud = { ...prev.hud, ...partial };
      if (shallowEqual(prev.hud, nextHud)) return prev;
      return { ...prev, hud: nextHud };
    });
  }

  reset(): void {
    this.state = INITIAL_GAME_BRIDGE_SNAPSHOT;
    for (const listener of this.listeners) {
      listener();
    }
  }
}
