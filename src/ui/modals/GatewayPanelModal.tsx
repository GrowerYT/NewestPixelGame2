import React, { useEffect, useMemo, useState } from 'react';
import { AlertTriangle, ChevronLeft, KeyRound, Sparkles } from 'lucide-react';
import {
  formatGatewayCountdown,
  formatGatewayDuration,
  GATEWAY_KEY_SPECS,
  getActiveGatewayState,
  getGatewayKeySpec,
  isGatewayKeyItemId,
  type ActiveGatewayRecord,
  type GatewayKeySpec,
} from '@data/items/gateway.ts';
import type { InventorySlot } from '@bridge/Protocol.ts';
import { getItemIconUrl } from '@client/assets/pixelArt.ts';
import { WindowCloseButton } from '@ui/theme/WindowCloseButton.tsx';
import { PLAZA_TEXTURES } from '@ui/hud/plazaTextures.ts';

export interface GatewayPanelModalProps {
  tx: number;
  ty: number;
  inventory: InventorySlot[];
  activeGateway?: ActiveGatewayRecord | null;
  nowMs: number;
  onActivateKey: (keyItemId: number) => void;
  onEnterDungeon?: (destinationId: string) => void;
  onClose: () => void;
  registry?: Readonly<Record<number, GatewayKeySpec>>;
}

interface OwnedGatewayKeyEntry {
  spec: GatewayKeySpec;
  qty: number;
}

export const GatewayPanelModal: React.FC<GatewayPanelModalProps> = ({
  inventory,
  activeGateway = null,
  nowMs,
  onActivateKey,
  onEnterDungeon,
  onClose,
  registry = GATEWAY_KEY_SPECS,
}) => {
  const [selectedKeyItemId, setSelectedKeyItemId] = useState<number | null>(null);

  const ownedKeys = useMemo<OwnedGatewayKeyEntry[]>(() => {
    const entries: OwnedGatewayKeyEntry[] = [];
    for (const slot of inventory) {
      if (slot.qty <= 0 || !isGatewayKeyItemId(slot.itemId, registry)) continue;
      const spec = getGatewayKeySpec(slot.itemId, registry);
      if (!spec) continue;
      entries.push({ spec, qty: slot.qty });
    }
    return entries;
  }, [inventory, registry]);

  const selectedEntry = useMemo(
    () => ownedKeys.find((entry) => entry.spec.itemId === selectedKeyItemId) ?? null,
    [ownedKeys, selectedKeyItemId]
  );

  const liveActiveGateway = useMemo(
    () => getActiveGatewayState({ activeGateway }, nowMs),
    [activeGateway, nowMs]
  );

  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.preventDefault();
        if (selectedEntry) {
          setSelectedKeyItemId(null);
        } else {
          onClose();
        }
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [selectedEntry, onClose]);

  const handleConfirmUseKey = () => {
    if (!selectedEntry) return;
    onActivateKey(selectedEntry.spec.itemId);
    setSelectedKeyItemId(null);
  };

  return (
    <div
      data-testid="gateway-panel-modal"
      role="dialog"
      aria-modal="true"
      aria-labelledby="gateway-panel-title"
      onClick={onClose}
      className="pointer-events-auto fixed inset-0 z-50 flex items-center justify-center bg-[#040714]/80 p-3 sm:p-5"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="relative flex max-h-[86vh] w-full max-w-xl flex-col overflow-hidden rounded-xl border border-sky-400/55 bg-[#0e1524] p-6 text-slate-100 shadow-[0_24px_70px_rgba(0,0,0,0.85)] sm:p-8"
      >
        {/* Full-frame custom pixel-art gateway chamber bulkhead with brass clasps & conduits */}
        <img
          src={PLAZA_TEXTURES.gatewayModalBg}
          alt=""
          aria-hidden="true"
          referrerPolicy="no-referrer"
          className="pointer-events-none absolute inset-0 h-full w-full object-fill [image-rendering:pixelated]"
        />

        {/* Inner console panel inset cleanly inside the pixel-art bulkhead frame */}
        <div className="relative z-10 flex min-h-0 flex-1 flex-col overflow-hidden rounded-lg border border-sky-400/30 bg-[#080f1d]/76">
          {/* Header */}
          <div className="flex items-center justify-between gap-3 border-b border-sky-400/25 bg-[#070d1b]/75 px-4 py-3 sm:px-5">
            <div className="flex min-w-0 items-center gap-3">
              <div className="h-11 w-11 shrink-0 overflow-hidden rounded-lg border border-amber-300/60 bg-[#0d152a] shadow-inner">
                <img
                  src={PLAZA_TEXTURES.gatewayPanelProp}
                  alt="WorldCore Gateway Panel emblem"
                  referrerPolicy="no-referrer"
                  className="h-full w-full scale-110 object-cover [image-rendering:pixelated]"
                />
              </div>
              <div className="min-w-0">
                <h2
                  id="gateway-panel-title"
                  className="truncate text-base font-bold tracking-tight text-slate-50 sm:text-lg"
                >
                  WorldCore Gateway Panel
                </h2>
                <p className="truncate text-xs text-slate-300/85">
                  {selectedEntry
                    ? 'Confirm Portal Attunement'
                    : 'Attune the Entrance Portal with temporary adventure keys'}
                </p>
              </div>
            </div>
            <WindowCloseButton onClick={onClose} />
          </div>

          {/* Live active portal status strip */}
          {liveActiveGateway && (
            <div
              data-testid="gateway-active-status"
              className="flex items-center justify-between gap-3 border-b border-slate-700/60 bg-[#0b152c]/85 px-4 py-2.5 sm:px-5"
            >
              <div className="flex min-w-0 items-center gap-2.5">
                <svg
                  width="14"
                  height="14"
                  viewBox="0 0 14 14"
                  aria-hidden="true"
                  className="shrink-0"
                >
                  <circle cx="7" cy="7" r="6" fill={liveActiveGateway.themeHex} opacity="0.28" />
                  <circle cx="7" cy="7" r="3.5" fill={liveActiveGateway.themeHex} />
                </svg>
                <div className="min-w-0">
                  <p className="truncate text-xs font-semibold text-slate-100">
                    Active Portal: {liveActiveGateway.destinationName}
                  </p>
                  <p className="truncate text-[11px] text-slate-400">
                    Attuned via {liveActiveGateway.label}
                  </p>
                </div>
              </div>
              <div className="flex shrink-0 items-center gap-2.5">
                <div className="text-right">
                  <p className="text-[10px] font-semibold uppercase tracking-wider text-slate-400">
                    Remaining
                  </p>
                  <p className="text-sm font-bold tabular-nums text-sky-300">
                    {formatGatewayCountdown(liveActiveGateway.expiresAtMs, nowMs)}
                  </p>
                </div>
                {onEnterDungeon && (
                  <button
                    type="button"
                    data-testid="gateway-enter-dungeon-btn"
                    onClick={() => onEnterDungeon(liveActiveGateway.destinationId)}
                    className="min-h-[36px] rounded-lg border border-purple-400/75 bg-purple-700/80 px-3 py-1.5 text-xs font-bold text-white shadow transition-colors hover:bg-purple-600 cursor-pointer"
                  >
                    Enter
                  </button>
                )}
              </div>
            </div>
          )}

          {/* Modal body: General View OR Full-Container Confirmation View */}
          <div className="flex-1 overflow-y-auto px-4 py-4 sm:px-5">
            {selectedEntry ? (
              <div data-testid="gateway-confirm-view" className="space-y-4">
                <button
                  type="button"
                  onClick={() => setSelectedKeyItemId(null)}
                  className="inline-flex min-h-[36px] items-center gap-1.5 text-xs font-semibold text-sky-300 transition-colors hover:text-sky-200"
                >
                  <ChevronLeft className="h-4 w-4" />
                  Back to Gateway Keys
                </button>

                <div className="rounded-xl border border-sky-400/40 bg-[#0a1326]/92 p-4 sm:p-5">
                  <div className="flex items-start gap-4">
                    <div className="flex h-16 w-16 shrink-0 items-center justify-center rounded-xl border border-amber-300/55 bg-[#070e1d] p-2">
                      <img
                        src={getItemIconUrl(selectedEntry.spec.itemId)}
                        alt={selectedEntry.spec.label}
                        className="h-12 w-12 [image-rendering:pixelated]"
                      />
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="text-[11px] font-semibold uppercase tracking-wider text-sky-300/90">
                        Portal Attunement Key · Owned ×
                        <span className="tabular-nums">{selectedEntry.qty}</span>
                      </p>
                      <h3 className="mt-0.5 text-lg font-bold text-slate-50">
                        {selectedEntry.spec.label}
                      </h3>
                      <p className="mt-1 text-sm leading-relaxed text-slate-300">
                        {selectedEntry.spec.description}
                      </p>
                    </div>
                  </div>

                  {/* Portal stasis theme preview bar */}
                  <div className="mt-4 overflow-hidden rounded-lg border border-slate-700/70 bg-[#060b18] p-3">
                    <div className="flex items-center justify-between text-xs text-slate-300">
                      <span className="font-medium text-slate-400">Destination</span>
                      <span className="font-semibold text-slate-100">
                        {selectedEntry.spec.destinationName}
                      </span>
                    </div>
                    <div className="mt-2 flex items-center justify-between text-xs text-slate-300">
                      <span className="font-medium text-slate-400">Portal Duration</span>
                      <span className="font-semibold tabular-nums text-sky-300">
                        {formatGatewayDuration(selectedEntry.spec.durationMs)}
                      </span>
                    </div>
                    <div className="mt-3">
                      <p className="mb-1.5 text-[11px] font-medium text-slate-400">
                        Entrance Portal Stasis Spectrum
                      </p>
                      <svg
                        width="100%"
                        height="12"
                        viewBox="0 0 320 12"
                        preserveAspectRatio="none"
                        aria-hidden="true"
                        className="block w-full rounded-full"
                      >
                        <defs>
                          <linearGradient id="gateway-confirm-spectrum" x1="0%" y1="0%" x2="100%" y2="0%">
                            <stop offset="0%" stopColor={selectedEntry.spec.themeHex} />
                            <stop offset="50%" stopColor={selectedEntry.spec.secondaryHex} />
                            <stop offset="100%" stopColor={selectedEntry.spec.themeHex} />
                          </linearGradient>
                        </defs>
                        <rect
                          x="0"
                          y="0"
                          width="320"
                          height="12"
                          rx="6"
                          fill="url(#gateway-confirm-spectrum)"
                        />
                      </svg>
                    </div>
                  </div>

                  {liveActiveGateway && (
                    <div
                      role="alert"
                      className="mt-3.5 flex items-start gap-2.5 rounded-lg border border-amber-400/45 bg-amber-950/45 px-3.5 py-2.5 text-xs leading-relaxed text-amber-200"
                    >
                      <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-300" />
                      <span>
                        Activating this key will immediately replace the active{' '}
                        <strong className="font-semibold text-amber-100">
                          {liveActiveGateway.destinationName}
                        </strong>{' '}
                        portal window.
                      </span>
                    </div>
                  )}

                  <p className="mt-3 text-xs text-slate-400">
                    Consumes 1× {selectedEntry.spec.label} from your inventory and activates a
                    themed stasis field on the Sanctuary Entrance Portal.
                  </p>

                  <div className="mt-4 flex items-center justify-end gap-2.5">
                    <button
                      type="button"
                      data-testid="gateway-confirm-cancel"
                      onClick={() => setSelectedKeyItemId(null)}
                      className="min-h-[44px] rounded-lg border border-slate-600/80 bg-[#121c33] px-4 py-2 text-xs font-semibold text-slate-200 transition-colors hover:border-slate-400 hover:text-white"
                    >
                      Cancel
                    </button>
                    <button
                      type="button"
                      data-testid="gateway-confirm-use-key"
                      onClick={handleConfirmUseKey}
                      className="inline-flex min-h-[44px] items-center gap-2 rounded-lg border border-sky-400/80 bg-[#0e4a73] px-5 py-2 text-xs font-bold text-white shadow-md transition-colors hover:bg-[#136094]"
                    >
                      <Sparkles className="h-4 w-4 text-sky-200" />
                      Use Key
                    </button>
                  </div>
                </div>
              </div>
            ) : ownedKeys.length === 0 ? (
              <div
                data-testid="gateway-empty-state"
                className="flex flex-col items-center rounded-xl border border-slate-700/65 bg-[#0a1224]/88 px-6 py-8 text-center"
              >
                <div className="flex h-12 w-12 items-center justify-center rounded-xl border border-sky-400/40 bg-[#0d1a36] text-sky-300">
                  <KeyRound className="h-6 w-6" />
                </div>
                <h3 className="mt-3.5 text-sm font-bold text-slate-100">
                  No gateway keys in inventory
                </h3>
                <p className="mt-1.5 max-w-sm text-xs leading-relaxed text-slate-300/85">
                  Temporary adventure keys and expedition scrolls you collect will appear here
                  ready to open timed stasis pathways through the Entrance Portal.
                </p>
                <p className="mt-3 text-[11px] text-slate-400">
                  Portal status: Standard Sanctuary Stasis
                </p>
              </div>
            ) : (
              <div data-testid="gateway-key-list" className="space-y-2.5">
                <p className="text-xs text-slate-300/85">
                  Select an owned key to inspect its portal window before consuming it.
                </p>
                <div className="grid grid-cols-1 gap-2.5">
                  {ownedKeys.map(({ spec, qty }) => (
                    <button
                      key={spec.itemId}
                      type="button"
                      data-testid={`gateway-key-card-${spec.itemId}`}
                      onClick={() => setSelectedKeyItemId(spec.itemId)}
                      className="group relative flex min-h-[68px] w-full items-center gap-3.5 overflow-hidden rounded-xl border border-slate-700/75 bg-[#0b1328]/90 p-3 text-left transition-colors hover:border-sky-400/70 hover:bg-[#101c38]"
                    >
                      <svg
                        width="4"
                        height="100%"
                        viewBox="0 0 4 64"
                        preserveAspectRatio="none"
                        aria-hidden="true"
                        className="absolute inset-y-0 left-0 h-full w-1"
                      >
                        <rect x="0" y="0" width="4" height="64" fill={spec.themeHex} />
                      </svg>
                      <div className="ml-1 flex h-12 w-12 shrink-0 items-center justify-center rounded-lg border border-slate-600/60 bg-[#070e1d]">
                        <img
                          src={getItemIconUrl(spec.itemId)}
                          alt={spec.label}
                          className="h-9 w-9 [image-rendering:pixelated]"
                        />
                      </div>
                      <div className="min-w-0 flex-1">
                        <div className="flex items-baseline justify-between gap-2">
                          <span className="truncate text-sm font-bold text-slate-50 group-hover:text-sky-200">
                            {spec.label}
                          </span>
                          <span className="shrink-0 text-xs font-semibold tabular-nums text-sky-300">
                            ×{qty}
                          </span>
                        </div>
                        <p className="mt-0.5 truncate text-xs text-slate-300/85">
                          {spec.destinationName} ·{' '}
                          <span className="tabular-nums text-slate-400">
                            {formatGatewayDuration(spec.durationMs)}
                          </span>
                        </p>
                      </div>
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>

          {/* Footer (General View only — Confirmation View has explicit Cancel / Use Key) */}
          {!selectedEntry && (
            <div className="flex items-center justify-between gap-3 border-t border-slate-700/55 bg-[#070c1a]/85 px-4 py-3 sm:px-5">
              <p className="text-xs tabular-nums text-slate-400">
                {ownedKeys.length === 0
                  ? '0 keys available'
                  : `${ownedKeys.length} key ${ownedKeys.length === 1 ? 'type' : 'types'} available`}
              </p>
              <button
                type="button"
                onClick={onClose}
                className="min-h-[40px] rounded-lg border border-sky-400/45 bg-[#121e38] px-4 py-1.5 text-xs font-semibold text-slate-100 transition-colors hover:border-sky-400 hover:bg-[#1a2b4f]"
              >
                Close
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
