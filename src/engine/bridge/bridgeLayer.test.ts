import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import test from 'node:test';
import {
  CommandBus,
  GameStore,
  selectCurrencies,
  selectInventorySlice,
  selectFishingSlice,
  type GameCommand,
  type GameEvent,
} from './index.ts';

function collectBridgeTsFiles(dir: string, out: string[] = []): string[] {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      collectBridgeTsFiles(full, out);
    } else if (entry.name.endsWith('.ts') && !entry.name.endsWith('.test.ts')) {
      out.push(full);
    }
  }
  return out;
}

test('Layer 3 boundary: src/engine/bridge/ has zero React, UI, or Client Engine imports', () => {
  const bridgeDir = path.resolve(import.meta.dirname);
  const files = collectBridgeTsFiles(bridgeDir);
  assert.ok(files.length >= 6, `Expected at least 6 bridge modules, found ${files.length}`);

  const forbiddenPatterns = [
    /from\s+['"]react['"]/,
    /from\s+['"]react-dom/,
    /from\s+['"]@client\//,
    /from\s+['"]@ui\//,
    /from\s+['"].*\/components\//,
    /from\s+['"].*\/engine\/client\//,
    /\bHTMLCanvasElement\b/,
  ];

  const violations: string[] = [];
  for (const file of files) {
    const rel = path.relative(bridgeDir, file);
    const content = fs.readFileSync(file, 'utf8');
    for (const pattern of forbiddenPatterns) {
      if (pattern.test(content)) {
        violations.push(`${rel} matched forbidden pattern ${pattern}`);
      }
    }
  }

  assert.deepEqual(violations, [], `Layer 3 boundary violations:\n${violations.join('\n')}`);
});

test('CommandBus routes commands to bound handler and broadcasts events to subscribers', () => {
  const bus = new CommandBus();
  const seenCommands: GameCommand[] = [];
  const seenEvents: GameEvent[] = [];

  bus.bindHandler((cmd) => {
    seenCommands.push(cmd);
    bus.emitEvent({ type: 'error', message: 'ok' } as unknown as GameEvent);
  });

  const unsub = bus.onEvent((evt) => {
    seenEvents.push(evt);
  });

  const cmd = { type: 'ping' } as unknown as GameCommand;
  bus.dispatch(cmd);
  assert.equal(seenCommands.length, 1);
  assert.equal(seenEvents.length, 1);

  unsub();
  bus.dispatch(cmd);
  assert.equal(seenCommands.length, 2);
  assert.equal(seenEvents.length, 1);
  bus.dispose();
});

test('GameStore isolates slice subscriptions so currency updates never wake inventory listeners', () => {
  const store = new GameStore();
  let currencyHits = 0;
  let inventoryHits = 0;
  let fishingHits = 0;

  store.subscribeSlice(selectCurrencies, () => {
    currencyHits += 1;
  });
  store.subscribeSlice(selectInventorySlice, () => {
    inventoryHits += 1;
  });
  store.subscribeSlice(selectFishingSlice, () => {
    fishingHits += 1;
  });

  store.patchCurrencies({ gems: 250 });
  assert.equal(currencyHits, 1);
  assert.equal(inventoryHits, 0);
  assert.equal(fishingHits, 0);

  // Redundant no-op patch must not notify listeners
  store.patchCurrencies({ gems: 250 });
  assert.equal(currencyHits, 1);

  store.patchInventory({ maxSlots: 25 });
  assert.equal(currencyHits, 1);
  assert.equal(inventoryHits, 1);
  assert.equal(fishingHits, 0);

  store.patchFishing({ active: true, tension: 0.4 });
  assert.equal(currencyHits, 1);
  assert.equal(inventoryHits, 1);
  assert.equal(fishingHits, 1);
});
