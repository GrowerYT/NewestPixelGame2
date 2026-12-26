import { useCallback } from 'react';
import { gameSession, type GameCommand } from '@bridge/index.ts';

/**
 * Returns a stable dispatcher that sends typed `GameCommand` intents
 * into the Layer 3 `CommandBus` managed by `gameSession`.
 */
export function useGameCommand(): (command: GameCommand) => void {
  return useCallback((command: GameCommand) => {
    gameSession.dispatch(command);
  }, []);
}
