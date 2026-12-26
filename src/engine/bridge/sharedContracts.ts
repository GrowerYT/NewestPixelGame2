/**
 * Read-only world schemas, spatial rules, fluid helpers, Homeworld specs,
 * tile interaction registry, and procedural world/dungeon generators re-exported
 * through Layer 3 (`@bridge/`) so Layer 4 (`@client/`) and Layer 5 (`@ui/`) never
 * import directly from `@authority/` internals.
 */
export * from '@authority/kernel/WorldRules.ts';
export * from '@authority/kernel/FluidSimulation.ts';
export * from '@authority/kernel/HomeworldService.ts';
export * from '@authority/kernel/TileBehaviorRegistry.ts';
export * from '@authority/generators/StandardWorldGenerator.ts';
export * from '@authority/generators/VoidDungeonGenerator.ts';
