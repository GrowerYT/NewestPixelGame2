import { CommandBus, type GameCommand, type GameEvent } from './CommandBus.ts';
import { GameStore, type GameStage } from './GameStore.ts';
import { localVirtualServer, type LocalVirtualServer } from '@authority/kernel/AuthorityKernel.ts';

/**
 * Top-level game session coordinator bridging AuthorityKernel, CommandBus, and GameStore.
 * Phase C introduces this facade without changing existing save formats; Phase D will
 * mount the thinned React AppShell directly onto GameSession slices.
 */
export class GameSession {
  readonly bus: CommandBus;
  readonly store: GameStore;
  readonly authority: LocalVirtualServer;

  constructor(authority: LocalVirtualServer = localVirtualServer) {
    this.authority = authority;
    this.bus = new CommandBus();
    this.store = new GameStore();
  }

  setStage(stage: GameStage): void {
    this.store.patch({ stage });
  }

  dispatch(command: GameCommand): void {
    this.bus.dispatch(command);
  }

  emitEvent(event: GameEvent): void {
    this.bus.emitEvent(event);
  }

  syncCurrenciesFromProfile(profile: {
    gems?: number;
    digibits?: number;
    aquabits?: number;
    aquaBytes?: number;
    voidCoins?: number;
    bioCrystals?: number;
  }): void {
    this.store.patchCurrencies({
      gems: Number(profile.gems ?? 0),
      digibits: Number(profile.digibits ?? 0),
      aquabits: Number(profile.aquabits ?? 0),
      aquaBytes: Number(profile.aquaBytes ?? 0),
      voidCoins: Number(profile.voidCoins ?? 0),
      bioCrystals: Number(profile.bioCrystals ?? 0),
    });
  }

  dispose(): void {
    this.bus.dispose();
  }
}

export const gameSession = new GameSession();
