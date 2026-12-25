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

/**
 * Extensible registry of Gateway-compatible temporary portal keys.
 * Intentionally hollow/empty at launch — future adventure scrolls and keys
 * plug into this map without touching UI, rendering, or migration code.
 */
export const GATEWAY_KEY_SPECS: Record<number, GatewayKeySpec> = {};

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
