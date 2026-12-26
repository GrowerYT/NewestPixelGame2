import React from 'react';
import GameRoot from './GameRoot.tsx';

/**
 * Layer 5 top-level application shell mounted by `src/App.tsx`.
 * Bridges into the standalone game engine session via `@bridge/` while keeping
 * the React entry point minimal and decoupled from physics/render loops.
 */
export const AppShell: React.FC = () => {
  return <GameRoot />;
};

export default AppShell;
