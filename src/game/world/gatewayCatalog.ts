export interface GatewayKeySpec {
  itemId: number;
  label: string;
  destinationId: string;
  destinationName: string;
  themeHex: string;
  secondaryHex: string;
  durationMs: number;
  description: string;
}

export interface ActiveGatewayRecord {
  keyItemId: number;
  label: string;
  themeHex: string;
  secondaryHex: string;
  destinationId: string;
  destinationName: string;
  activatedAtMs: number;
  expiresAtMs: number;
}

import { ITEM_IDS } from '../catalog/catalogIds.ts';

/**
 * Extensible registry of Gateway-compatible temporary portal keys.
 * VOID_DUNGEON_KEY (1400) is the first registered consumable Gateway key.
 */
export const GATEWAY_KEY_SPECS: Record<number, GatewayKeySpec> = {
  [ITEM_IDS.VOID_DUNGEON_KEY]: {
    itemId: ITEM_IDS.VOID_DUNGEON_KEY,
    label: 'Void Tower Key',
    destinationId: 'void_tower',
    destinationName: 'Void Tower Dungeon',
    themeHex: '#a855f7',
    secondaryHex: '#38bdf8',
    durationMs: 2 * 60_000,
    description:
      'Attunes the Entrance Portal to a 6-floor procedural Void Tower (2m window, consumed on entry).',
  },
};

export function isGatewayKeyItemId(
  itemId: number,
  registry: Readonly<Record<number, GatewayKeySpec>> = GATEWAY_KEY_SPECS
): boolean {
  return Object.prototype.hasOwnProperty.call(registry, itemId);
}

export function getGatewayKeySpec(
  itemId: number,
  registry: Readonly<Record<number, GatewayKeySpec>> = GATEWAY_KEY_SPECS
): GatewayKeySpec | null {
  return Object.prototype.hasOwnProperty.call(registry, itemId)
    ? registry[itemId] ?? null
    : null;
}

export function getActiveGatewayState(
  world?: { activeGateway?: ActiveGatewayRecord | null } | null,
  nowMs = Date.now()
): ActiveGatewayRecord | null {
  const active = world?.activeGateway;
  if (!active) return null;
  if (typeof active.expiresAtMs !== 'number' || nowMs >= active.expiresAtMs) {
    return null;
  }
  return active;
}

export function formatGatewayDuration(durationMs: number): string {
  const totalSec = Math.max(0, Math.ceil(durationMs / 1000));
  const mins = Math.floor(totalSec / 60);
  const secs = totalSec % 60;
  if (mins >= 60) {
    const hrs = Math.floor(mins / 60);
    const remMins = mins % 60;
    return remMins > 0 ? `${hrs}h ${remMins}m` : `${hrs}h`;
  }
  if (mins > 0) {
    return secs > 0 ? `${mins}m ${secs}s` : `${mins}m`;
  }
  return `${secs}s`;
}

export function formatGatewayCountdown(expiresAtMs: number, nowMs = Date.now()): string {
  const remainingSec = Math.max(0, Math.ceil((expiresAtMs - nowMs) / 1000));
  const mins = Math.floor(remainingSec / 60);
  const secs = remainingSec % 60;
  return `${mins}:${secs.toString().padStart(2, '0')}`;
}

export function hexToRgbTuple(hex: string): [number, number, number] {
  const cleaned = (hex || '').trim().replace(/^#/, '');
  if (cleaned.length === 3) {
    const r = parseInt(cleaned[0] + cleaned[0], 16);
    const g = parseInt(cleaned[1] + cleaned[1], 16);
    const b = parseInt(cleaned[2] + cleaned[2], 16);
    if (Number.isFinite(r) && Number.isFinite(g) && Number.isFinite(b)) {
      return [r, g, b];
    }
  }
  if (cleaned.length === 6) {
    const r = parseInt(cleaned.slice(0, 2), 16);
    const g = parseInt(cleaned.slice(2, 4), 16);
    const b = parseInt(cleaned.slice(4, 6), 16);
    if (Number.isFinite(r) && Number.isFinite(g) && Number.isFinite(b)) {
      return [r, g, b];
    }
  }
  return [56, 189, 248];
}
