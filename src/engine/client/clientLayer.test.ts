import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import test from 'node:test';
import {
  renderFluidOverlayPass,
  renderVoidDungeonPass,
  renderWorldDropsPass,
  stepPlayerPhysics,
} from './index.ts';

function collectClientTsFiles(dir: string, out: string[] = []): string[] {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      collectClientTsFiles(full, out);
    } else if (entry.name.endsWith('.ts') && !entry.name.endsWith('.test.ts')) {
      out.push(full);
    }
  }
  return out;
}

test('Layer 4 boundary: src/engine/client/ has zero React, UI component, or Authority/Offline imports', () => {
  const clientDir = path.resolve(import.meta.dirname);
  const files = collectClientTsFiles(clientDir);
  assert.ok(files.length >= 65, `Expected at least 65 client engine modules, found ${files.length}`);

  const forbiddenImportPatterns = [
    /from\s+['"]react['"]/,
    /from\s+['"]react-dom['"]/,
    /from\s+['"]@ui\//,
    /from\s+['"]@authority\//,
    /from\s+['"].*\/components\//,
    /from\s+['"].*\/offline\//,
  ];

  const violations: string[] = [];
  for (const file of files) {
    const rel = path.relative(clientDir, file);
    const content = fs.readFileSync(file, 'utf8');
    for (const pattern of forbiddenImportPatterns) {
      if (pattern.test(content)) {
        violations.push(`${rel} matched forbidden import ${pattern}`);
      }
    }
  }

  assert.deepEqual(violations, [], `Layer 4 boundary violations:\n${violations.join('\n')}`);
});

test('Extracted modular render passes and physics predictor are callable exports', () => {
  assert.equal(typeof renderWorldDropsPass, 'function');
  assert.equal(typeof renderFluidOverlayPass, 'function');
  assert.equal(typeof renderVoidDungeonPass, 'function');
  assert.equal(typeof stepPlayerPhysics, 'function');
});
