import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import test from 'node:test';
import { GameStore, selectCurrencies, selectInventorySlice } from '@bridge/index.ts';

function collectUiSourceFiles(dir: string, out: string[] = []): string[] {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      collectUiSourceFiles(full, out);
    } else if (/\.(ts|tsx)$/.test(entry.name) && !entry.name.endsWith('.test.ts')) {
      out.push(full);
    }
  }
  return out;
}

test('Layer 5 boundary: src/ui/ never runs physics simulation or mutates raw world storage directly', () => {
  const uiDir = path.resolve(import.meta.dirname);
  const files = collectUiSourceFiles(uiDir);
  assert.ok(files.length >= 60, `Expected at least 60 UI modules, found ${files.length}`);

  const forbiddenPatterns = [
    /\bstepPlayerPhysics\b/,
    /from\s+['"]@authority\/persistence\/StorageAdapter\.ts['"]/,
    /from\s+['"]@authority\/handlers\//,
    /from\s+['"].*\/game\//,
  ];

  const violations: string[] = [];
  for (const file of files) {
    const rel = path.relative(uiDir, file);
    const content = fs.readFileSync(file, 'utf8');
    for (const pattern of forbiddenPatterns) {
      if (pattern.test(content)) {
        violations.push(`${rel} matched forbidden pattern ${pattern}`);
      }
    }
  }

  assert.deepEqual(violations, [], `Layer 5 boundary violations:\n${violations.join('\n')}`);
});

test('App.tsx stays a minimal shell pointing at src/ui/AppShell.tsx', () => {
  const appPath = path.resolve(import.meta.dirname, '..', 'App.tsx');
  const appSrc = fs.readFileSync(appPath, 'utf8');
  const lineCount = appSrc.trim().split(/\r?\n/).length;
  assert.ok(lineCount <= 25, `Expected App.tsx <= 25 lines, got ${lineCount}`);
  assert.match(appSrc, /@ui\/AppShell\.tsx/);
});

test('GameStore selectors used by useGameSlice expose stable references across unrelated patches', () => {
  const store = new GameStore();
  const invBefore = selectInventorySlice(store.getSnapshot());
  store.patchCurrencies({ gems: 999 });
  const invAfter = selectInventorySlice(store.getSnapshot());
  assert.equal(invAfter, invBefore);
  assert.equal(selectCurrencies(store.getSnapshot()).gems, 999);
});
