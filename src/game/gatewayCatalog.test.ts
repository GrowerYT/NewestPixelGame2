import test from 'node:test';
import assert from 'node:assert/strict';
import {
  GATEWAY_KEY_SPECS,
  formatGatewayCountdown,
  formatGatewayDuration,
  getActiveGatewayState,
  getGatewayKeySpec,
  hexToRgbTuple,
  isGatewayKeyItemId,
  type ActiveGatewayRecord,
  type GatewayKeySpec,
} from './gatewayCatalog.ts';

test('GATEWAY_KEY_SPECS registers VOID_DUNGEON_KEY (1400) with 2-minute window and excludes existing scrolls/keys', () => {
  assert.equal(Object.keys(GATEWAY_KEY_SPECS).length, 1);
  assert.equal(isGatewayKeyItemId(1400), true);
  assert.equal(getGatewayKeySpec(1400)?.destinationId, 'void_tower');
  assert.equal(getGatewayKeySpec(1400)?.durationMs, 2 * 60_000);
  assert.equal(isGatewayKeyItemId(123), false);
  for (const id of [810, 811, 812, 813, 814]) {
    assert.equal(isGatewayKeyItemId(id), false);
    assert.equal(getGatewayKeySpec(id), null);
  }
});

test('getActiveGatewayState validates presence and expiration boundary', () => {
  assert.equal(getActiveGatewayState(null, 5000), null);
  assert.equal(getActiveGatewayState({}, 5000), null);

  const record: ActiveGatewayRecord = {
    keyItemId: 9901,
    label: 'Ember Rift Sigil',
    themeHex: '#f97316',
    secondaryHex: '#fde047',
    destinationId: 'ember_spire',
    destinationName: 'Ember Spire',
    activatedAtMs: 1000,
    expiresAtMs: 10_000,
  };

  assert.deepEqual(getActiveGatewayState({ activeGateway: record }, 9999), record);
  assert.equal(getActiveGatewayState({ activeGateway: record }, 10_000), null);
  assert.equal(getActiveGatewayState({ activeGateway: record }, 15_000), null);
});

test('custom registry lookup and formatting utilities work cleanly', () => {
  const mockRegistry: Record<number, GatewayKeySpec> = {
    9901: {
      itemId: 9901,
      label: 'Astral Sea Key',
      destinationId: 'astral_sea',
      destinationName: 'Astral Sea',
      themeHex: '#38bdf8',
      secondaryHex: '#a855f7',
      durationMs: 15 * 60_000,
      description: 'Opens a temporary voyage across the Astral Sea.',
    },
  };

  assert.equal(isGatewayKeyItemId(9901, mockRegistry), true);
  assert.equal(getGatewayKeySpec(9901, mockRegistry)?.destinationName, 'Astral Sea');
  assert.equal(formatGatewayDuration(15 * 60_000), '15m');
  assert.equal(formatGatewayDuration(90_000), '1m 30s');
  assert.equal(formatGatewayCountdown(65_000, 0), '1:05');
  assert.deepEqual(hexToRgbTuple('#f97316'), [249, 115, 22]);
  assert.deepEqual(hexToRgbTuple('#0af'), [0, 170, 255]);
});
