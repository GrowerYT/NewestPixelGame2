import React, { useMemo, useState } from 'react';
import { ArrowDownUp, ArrowRight, Coins, Layers } from 'lucide-react';
import { useGameActions } from '@ui/hooks/GameActionsContext.tsx';
import type { InventorySlot } from '@bridge/Protocol.ts';
import { getItemIconUrl } from '@client/assets/pixelArt.ts';
import {
  AQUA_BYTE_CONVERSION_RATE,
  POND_ITEM_IDS,
  POND_TIER_SPECS,
  getPondFishSpec,
  isPondFishItemId,
} from '@data/items/pond.ts';
import type { WorldState } from '@bridge/sharedContracts.ts';
import { WindowCloseButton } from '@ui/theme/WindowCloseButton.tsx';

export interface BioInfuserModalProps {
  world: WorldState;
  tx: number;
  ty: number;
  inventory: InventorySlot[];
  onClose: () => void;
}

export const BioInfuserModal: React.FC<BioInfuserModalProps> = ({
  world: _world,
  tx,
  ty,
  inventory,
  onClose,
}) => {
  void _world;
  const { dispatchTileAction } = useGameActions();
  const [tab, setTab] = useState<'catalyst' | 'forge'>('catalyst');

  const ownedFish = useMemo(
    () => inventory.filter((s) => s.qty > 0 && isPondFishItemId(s.itemId)),
    [inventory]
  );

  const aquabitQty = inventory.find((s) => s.itemId === POND_ITEM_IDS.AQUABIT)?.qty ?? 0;
  const aquaByteQty = inventory.find((s) => s.itemId === POND_ITEM_IDS.AQUA_BYTE)?.qty ?? 0;

  const maxCondenseBytes = Math.floor(aquabitQty / AQUA_BYTE_CONVERSION_RATE);
  const canCondense = maxCondenseBytes >= 1;
  const canDecompress = aquaByteQty >= 1;

  return (
    <div
      data-testid="bio-infuser-modal"
      role="dialog"
      aria-modal="true"
      aria-label="Aquamint Press"
      onClick={onClose}
      className="pointer-events-auto fixed inset-0 z-50 flex items-center justify-center bg-[#030712]/84 p-3 sm:p-4"
    >
      {/* Outer 2.5D Antique Brass & Obsidian Hydraulic Mint Frame */}
      <div
        onClick={(e) => e.stopPropagation()}
        className="relative w-full max-w-md rounded-xl border-2 border-[#d97706] bg-gradient-to-b from-[#17141f] via-[#0b1220] to-[#060912] p-[3px] text-sky-50 shadow-[0_0_38px_rgba(45,212,191,0.16),0_24px_60px_rgba(0,0,0,0.9),inset_0_1px_0_rgba(254,240,138,0.45)]"
      >
        {/* Corner Brass Plates + Rivets */}
        <span
          aria-hidden="true"
          className="pointer-events-none absolute -top-1.5 -left-1.5 flex h-3.5 w-3.5 items-center justify-center rounded-[3px] border border-[#fde68a] bg-gradient-to-br from-[#fbbf24] to-[#78350f] shadow-md"
        >
          <span className="h-1 w-1 rounded-full bg-[#451a03]" />
        </span>
        <span
          aria-hidden="true"
          className="pointer-events-none absolute -top-1.5 -right-1.5 flex h-3.5 w-3.5 items-center justify-center rounded-[3px] border border-[#fde68a] bg-gradient-to-br from-[#fbbf24] to-[#78350f] shadow-md"
        >
          <span className="h-1 w-1 rounded-full bg-[#451a03]" />
        </span>
        <span
          aria-hidden="true"
          className="pointer-events-none absolute -bottom-1.5 -left-1.5 flex h-3.5 w-3.5 items-center justify-center rounded-[3px] border border-[#fde68a] bg-gradient-to-br from-[#fbbf24] to-[#78350f] shadow-md"
        >
          <span className="h-1 w-1 rounded-full bg-[#451a03]" />
        </span>
        <span
          aria-hidden="true"
          className="pointer-events-none absolute -bottom-1.5 -right-1.5 flex h-3.5 w-3.5 items-center justify-center rounded-[3px] border border-[#fde68a] bg-gradient-to-br from-[#fbbf24] to-[#78350f] shadow-md"
        >
          <span className="h-1 w-1 rounded-full bg-[#451a03]" />
        </span>

        {/* Inner Hydraulic Mint Chamber */}
        <div className="relative rounded-[9px] border border-[#78350f]/80 bg-[radial-gradient(circle_at_top,#12243a_0%,#08101d_58%,#050811_100%)] p-3.5 sm:p-4">
          {/* Header */}
          <div className="mb-3 flex items-center justify-between border-b border-[#b45309]/50 pb-2.5">
            <div className="flex min-w-0 items-center gap-2.5">
              <div className="relative flex h-11 w-11 shrink-0 items-center justify-center rounded-lg border-2 border-[#d97706]/85 bg-gradient-to-b from-[#1e1d2b] to-[#080d18] p-1 shadow-[inset_0_0_12px_rgba(45,212,191,0.3)]">
                <img
                  src={getItemIconUrl(POND_ITEM_IDS.AQUAMINT_PRESS)}
                  alt="Aquamint Press"
                  className="h-8 w-8 [image-rendering:pixelated]"
                />
                <span
                  aria-hidden="true"
                  className="absolute -bottom-1 -right-1 h-2.5 w-2.5 rounded-full border border-[#0f172a] bg-[#2dd4bf] shadow-[0_0_8px_#2dd4bf]"
                />
              </div>
              <div className="min-w-0">
                <h2 className="font-display text-sm font-black uppercase tracking-wider text-[#fef3c7] drop-shadow-[0_1px_2px_rgba(0,0,0,0.9)]">
                  Aquamint Press
                </h2>
                <p className="truncate text-[11px] text-[#99f6e4]/85">
                  Press pond fish into Aquabits &amp; forge Aqua Bytes
                </p>
              </div>
            </div>
            <WindowCloseButton onClick={onClose} ariaLabel="Close Aquamint Press" />
          </div>

          {/* Live Dual Physical Coin Balances */}
          <div className="mb-3 grid grid-cols-2 gap-2">
            <div
              data-testid="aquamint-aquabit-balance"
              className="flex items-center justify-between rounded-lg border border-[#2dd4bf]/45 bg-gradient-to-b from-[#0f2533] to-[#08131d] px-2.5 py-1.5 shadow-[inset_0_0_10px_rgba(45,212,191,0.14)]"
            >
              <div className="flex items-center gap-1.5 min-w-0">
                <img
                  src={getItemIconUrl(POND_ITEM_IDS.AQUABIT)}
                  alt="Aquabit"
                  className="h-5 w-5 shrink-0 [image-rendering:pixelated]"
                />
                <span className="truncate text-[10.5px] font-bold uppercase tracking-wider text-[#99f6e4]">
                  Aquabits
                </span>
              </div>
              <span className="font-mono-num tabular-nums text-xs font-extrabold text-[#5eead4]">
                {aquabitQty.toLocaleString()}
              </span>
            </div>

            <div
              data-testid="aquamint-aquabyte-balance"
              className="flex items-center justify-between rounded-lg border border-[#f59e0b]/50 bg-gradient-to-b from-[#17233f] to-[#0a1224] px-2.5 py-1.5 shadow-[inset_0_0_10px_rgba(59,130,246,0.2)]"
            >
              <div className="flex items-center gap-1.5 min-w-0">
                <img
                  src={getItemIconUrl(POND_ITEM_IDS.AQUA_BYTE)}
                  alt="Aqua Byte"
                  className="h-5 w-5 shrink-0 [image-rendering:pixelated]"
                />
                <span className="truncate text-[10.5px] font-bold uppercase tracking-wider text-[#fde68a]">
                  Aqua Bytes
                </span>
              </div>
              <span className="font-mono-num tabular-nums text-xs font-extrabold text-[#fef08a]">
                {aquaByteQty.toLocaleString()}
              </span>
            </div>
          </div>

          {/* Mode Tabs */}
          <div className="mb-3 grid grid-cols-2 gap-1 rounded-lg border border-[#92400e]/70 bg-[#060912]/95 p-1 shadow-inner">
            <button
              type="button"
              data-testid="aquamint-tab-mint"
              onClick={() => setTab('catalyst')}
              className={`flex items-center justify-center gap-1.5 rounded-md py-1.5 text-xs font-bold tracking-wide transition cursor-pointer ${
                tab === 'catalyst'
                  ? 'border border-[#2dd4bf]/75 bg-gradient-to-b from-[#115e59]/85 to-[#0f3f3c]/95 text-[#ccfbf1] shadow-[0_0_12px_rgba(45,212,191,0.28)]'
                  : 'text-[#cbd5e1]/70 hover:text-[#fef3c7]'
              }`}
            >
              <Coins className="h-3.5 w-3.5" />
              <span>Mint Aquabits</span>
            </button>
            <button
              type="button"
              data-testid="aquamint-tab-forge"
              onClick={() => setTab('forge')}
              className={`flex items-center justify-center gap-1.5 rounded-md py-1.5 text-xs font-bold tracking-wide transition cursor-pointer ${
                tab === 'forge'
                  ? 'border border-[#f59e0b]/75 bg-gradient-to-b from-[#1d4ed8]/70 via-[#1e3a8a]/80 to-[#172554]/95 text-[#fef3c7] shadow-[0_0_12px_rgba(245,158,11,0.28)]'
                  : 'text-[#cbd5e1]/70 hover:text-[#fef3c7]'
              }`}
            >
              <Layers className="h-3.5 w-3.5" />
              <span>Density Forge</span>
            </button>
          </div>

          {tab === 'catalyst' ? (
            ownedFish.length === 0 ? (
              <div className="rounded-lg border border-[#78350f]/55 bg-[#070b14]/90 p-5 text-center text-xs text-[#94a3b8]">
                No pond fish in your backpack yet. Cast your Pond Rod into a pond to gather catches for minting!
              </div>
            ) : (
              <div className="max-h-72 space-y-2 overflow-y-auto pr-1">
                {ownedFish.map((slot) => {
                  const spec = getPondFishSpec(slot.itemId);
                  if (!spec) return null;
                  const tierLabel = POND_TIER_SPECS[spec.tier].name;
                  const totalYield = spec.catalystYield * slot.qty;
                  return (
                    <div
                      key={slot.itemId}
                      data-testid={`aquamint-fish-row-${slot.itemId}`}
                      className="flex items-center justify-between gap-2 rounded-lg border border-[#92400e]/55 bg-[#0a111f]/95 px-2.5 py-2 transition-colors hover:border-[#2dd4bf]/60"
                    >
                      <div className="flex min-w-0 items-center gap-2.5">
                        <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-md border border-[#334155] bg-[#060911]">
                          <img
                            src={getItemIconUrl(slot.itemId)}
                            alt={spec.name}
                            className="h-8 w-8 [image-rendering:pixelated]"
                          />
                        </div>
                        <div className="min-w-0">
                          <div className="truncate text-xs font-bold text-[#f8fafc]">
                            {spec.name}{' '}
                            <span className="font-mono-num text-[#fcd34d]">×{slot.qty}</span>
                          </div>
                          <div className="truncate text-[10px] text-[#94a3b8]">
                            {tierLabel} · {spec.minWeightGrams}–{spec.maxWeightGrams}g
                          </div>
                          <div className="flex items-center gap-1 text-[10.5px] font-semibold text-[#5eead4]">
                            <img
                              src={getItemIconUrl(POND_ITEM_IDS.AQUABIT)}
                              alt=""
                              className="h-3.5 w-3.5 [image-rendering:pixelated]"
                            />
                            <span className="font-mono-num tabular-nums">
                              +{spec.catalystYield} Aquabits
                            </span>
                            {slot.qty > 1 && (
                              <span className="font-mono-num text-[10px] text-[#99f6e4]/70">
                                (All: +{totalYield.toLocaleString()})
                              </span>
                            )}
                          </div>
                        </div>
                      </div>

                      <div className="flex shrink-0 flex-col gap-1 sm:flex-row">
                        <button
                          type="button"
                          data-testid={`aquamint-refine-1-${slot.itemId}`}
                          onClick={() =>
                            dispatchTileAction('bio_infuser_refine', tx, ty, {
                              mode: 'catalyst',
                              fishItemId: slot.itemId,
                            })
                          }
                          className="rounded-md border border-[#2dd4bf]/75 bg-gradient-to-b from-[#0d9488] to-[#115e59] px-2.5 py-1.5 text-[11px] font-bold text-[#f0fdfa] shadow hover:brightness-110 cursor-pointer"
                        >
                          Refine 1
                        </button>
                        {slot.qty > 1 && (
                          <button
                            type="button"
                            data-testid={`aquamint-refine-all-${slot.itemId}`}
                            onClick={() =>
                              dispatchTileAction('bio_infuser_refine', tx, ty, {
                                mode: 'refine_all',
                                fishItemId: slot.itemId,
                              })
                            }
                            className="rounded-md border border-[#f59e0b]/70 bg-gradient-to-b from-[#b45309] to-[#78350f] px-2.5 py-1.5 text-[11px] font-bold text-[#fef3c7] shadow hover:brightness-110 cursor-pointer"
                          >
                            All
                          </button>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            )
          ) : (
            <div data-testid="density-forge-panel" className="space-y-3">
              {/* Condense: 100 Aquabits -> 1 Aqua Byte */}
              <div className="rounded-xl border border-[#3b82f6]/55 bg-gradient-to-b from-[#102140]/95 to-[#091224]/95 p-3 shadow-[inset_0_1px_0_rgba(147,197,253,0.18)]">
                <div className="mb-2 flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <div className="flex items-center gap-1 rounded-md border border-[#2dd4bf]/45 bg-[#06111c] px-2 py-1">
                      <img
                        src={getItemIconUrl(POND_ITEM_IDS.AQUABIT)}
                        alt="Aquabit"
                        className="h-5 w-5 [image-rendering:pixelated]"
                      />
                      <span className="font-mono-num text-[11px] font-bold text-[#5eead4]">
                        {AQUA_BYTE_CONVERSION_RATE}×
                      </span>
                    </div>
                    <ArrowRight className="h-4 w-4 text-[#fde047]" />
                    <div className="flex items-center gap-1 rounded-md border border-[#f59e0b]/60 bg-[#09132b] px-2 py-1">
                      <img
                        src={getItemIconUrl(POND_ITEM_IDS.AQUA_BYTE)}
                        alt="Aqua Byte"
                        className="h-5 w-5 [image-rendering:pixelated]"
                      />
                      <span className="font-mono-num text-[11px] font-bold text-[#fef08a]">
                        1×
                      </span>
                    </div>
                  </div>
                  <span className="font-mono-num text-[10.5px] font-semibold text-[#93c5fd]">
                    Max: {maxCondenseBytes}
                  </span>
                </div>

                <div className="mb-2.5 text-[11px] text-[#dbeafe]/85">
                  <span className="font-bold text-[#fef3c7]">Condense Mint</span> — Press{' '}
                  {AQUA_BYTE_CONVERSION_RATE} Aquabits under hydraulic pressure into 1 heavy
                  sapphire-gold Aqua Byte.
                </div>

                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    data-testid="density-forge-condense-1"
                    disabled={!canCondense}
                    onClick={() =>
                      dispatchTileAction('bio_infuser_refine', tx, ty, {
                        mode: 'condense',
                        count: 1,
                      })
                    }
                    className="rounded-lg border border-[#fbbf24]/80 bg-gradient-to-b from-[#2563eb] to-[#1e3a8a] py-2 text-xs font-extrabold text-[#fefce8] shadow hover:brightness-110 disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer transition"
                  >
                    Mint 1 Byte
                  </button>
                  <button
                    type="button"
                    data-testid="density-forge-condense-max"
                    disabled={!canCondense}
                    onClick={() =>
                      dispatchTileAction('bio_infuser_refine', tx, ty, {
                        mode: 'condense',
                        count: maxCondenseBytes,
                      })
                    }
                    className="rounded-lg border border-[#f59e0b]/75 bg-gradient-to-b from-[#d97706] to-[#92400e] py-2 text-xs font-extrabold text-[#fefce8] shadow hover:brightness-110 disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer transition"
                  >
                    Mint Max ({maxCondenseBytes})
                  </button>
                </div>
              </div>

              {/* Reverse / Decompress: 1 Aqua Byte -> 100 Aquabits */}
              <div className="rounded-xl border border-[#2dd4bf]/45 bg-gradient-to-b from-[#0b2330]/95 to-[#07131c]/95 p-3 shadow-[inset_0_1px_0_rgba(94,234,212,0.16)]">
                <div className="mb-2 flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <div className="flex items-center gap-1 rounded-md border border-[#f59e0b]/60 bg-[#09132b] px-2 py-1">
                      <img
                        src={getItemIconUrl(POND_ITEM_IDS.AQUA_BYTE)}
                        alt="Aqua Byte"
                        className="h-5 w-5 [image-rendering:pixelated]"
                      />
                      <span className="font-mono-num text-[11px] font-bold text-[#fef08a]">
                        1×
                      </span>
                    </div>
                    <ArrowDownUp className="h-3.5 w-3.5 rotate-90 text-[#5eead4]" />
                    <div className="flex items-center gap-1 rounded-md border border-[#2dd4bf]/45 bg-[#06111c] px-2 py-1">
                      <img
                        src={getItemIconUrl(POND_ITEM_IDS.AQUABIT)}
                        alt="Aquabit"
                        className="h-5 w-5 [image-rendering:pixelated]"
                      />
                      <span className="font-mono-num text-[11px] font-bold text-[#5eead4]">
                        {AQUA_BYTE_CONVERSION_RATE}×
                      </span>
                    </div>
                  </div>
                  <span className="font-mono-num text-[10.5px] font-semibold text-[#99f6e4]">
                    Owned: {aquaByteQty}
                  </span>
                </div>

                <div className="mb-2.5 text-[11px] text-[#ccfbf1]/85">
                  <span className="font-bold text-[#99f6e4]">Reverse Split</span> — Decompress a
                  condensed Aqua Byte back into {AQUA_BYTE_CONVERSION_RATE} loose Aquabit coins
                  with zero loss.
                </div>

                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    data-testid="density-forge-decompress-1"
                    disabled={!canDecompress}
                    onClick={() =>
                      dispatchTileAction('bio_infuser_refine', tx, ty, {
                        mode: 'decompress',
                        count: 1,
                      })
                    }
                    className="rounded-lg border border-[#2dd4bf]/75 bg-gradient-to-b from-[#0d9488] to-[#115e59] py-2 text-xs font-extrabold text-[#f0fdfa] shadow hover:brightness-110 disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer transition"
                  >
                    Break 1 Byte
                  </button>
                  <button
                    type="button"
                    data-testid="density-forge-decompress-max"
                    disabled={!canDecompress}
                    onClick={() =>
                      dispatchTileAction('bio_infuser_refine', tx, ty, {
                        mode: 'decompress',
                        count: aquaByteQty,
                      })
                    }
                    className="rounded-lg border border-[#38bdf8]/65 bg-gradient-to-b from-[#0369a1] to-[#0c4a6e] py-2 text-xs font-extrabold text-[#e0f2fe] shadow hover:brightness-110 disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer transition"
                  >
                    Break Max ({aquaByteQty})
                  </button>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
