import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import test from 'node:test';
import {
  LocalVirtualServer,
  MemoryOfflineKvStore,
  canBreakTile,
  generateVoidTowerDungeon,
  generateWorld,
  measurePondInfo,
} from './index.ts';

function collectAuthorityTsFiles(dir: string, out: string[] = []): string[] {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      collectAuthorityTsFiles(full, out);
    } else if (entry.name.endsWith('.ts') && !entry.name.endsWith('.test.ts')) {
      out.push(full);
    }
  }
  return out;
}

test('Layer 2 boundary: src/engine/authority/ has zero React, UI, or Client Engine imports', () => {
  const authDir = path.resolve(import.meta.dirname);
  const files = collectAuthorityTsFiles(authDir);
  assert.ok(files.length >= 13, `Expected at least 13 authority modules, found ${files.length}`);

  const forbiddenPatterns = [
    /from\s+['"]react['"]/,
    /from\s+['"]react-dom/,
    /from\s+['"]@client\//,
    /from\s+['"]@ui\//,
    /from\s+['"].*\/components\//,
    /from\s+['"].*\/engine\/client\//,
    /\bHTMLCanvasElement\b/,
    /\brequestAnimationFrame\b/,
  ];

  const violations: string[] = [];
  for (const file of files) {
    const rel = path.relative(authDir, file);
    const content = fs.readFileSync(file, 'utf8');
    for (const pattern of forbiddenPatterns) {
      if (pattern.test(content)) {
        violations.push(`${rel} matched forbidden pattern ${pattern}`);
      }
    }
  }

  assert.deepEqual(violations, [], `Layer 2 boundary violations:\n${violations.join('\n')}`);
});

test('Layer 2 runs headlessly in Node with MemoryOfflineKvStore', async () => {
  const server = new LocalVirtualServer(new MemoryOfflineKvStore());
  await server.initialize();
  const world = generateWorld('HEADLESS_AUTHORITY_TEST');
  const dungeon = generateVoidTowerDungeon();
  assert.ok(world.fg.length > 0);
  assert.ok(dungeon.world.fg.length > 0);
  assert.equal(typeof canBreakTile, 'function');
  assert.equal(typeof measurePondInfo, 'function');
});
