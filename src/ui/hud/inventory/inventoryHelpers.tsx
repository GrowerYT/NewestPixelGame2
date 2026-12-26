import React, { useEffect, useState } from "react";
import type { WardrobeCategoryKey } from "@bridge/sharedContracts.ts";
import { WindowCloseButton } from "@ui/theme/WindowCloseButton.tsx";
import { PixelCornerRivets } from "@ui/theme/PixelUiTextures.tsx";
import { useAnimatedPresence } from "@ui/theme/useAnimatedPresence.ts";
import type { SortOptionSpec } from "@ui/hud/InventoryManagementBar.tsx";
import type { BackpackSortMode, WardrobeSortMode } from "@ui/hud/inventoryItemMeta.ts";

export function useViewportMetrics() {
  const [size, setSize] = useState(() => ({
    width: typeof window !== 'undefined' ? window.innerWidth : 1024,
    height: typeof window !== 'undefined' ? window.innerHeight : 768,
  }));
  useEffect(() => {
    const onResize = () => setSize({ width: window.innerWidth, height: window.innerHeight });
    window.addEventListener('resize', onResize);
    return () => window.removeEventListener('resize', onResize);
  }, []);
  return size;
}

export function resolvePlayerInventoryLayout(
  orientation: 'portrait' | 'landscape',
  viewportWidth: number,
  _viewportHeight: number,
  detent: 'compact' | 'expanded' = 'expanded'
) {
  const isPortrait = orientation === 'portrait';
  const isCompact = detent === 'compact';
  const useSideBySideBackpack = !isPortrait && !isCompact && viewportWidth >= 780;
  const useSideBySideWardrobe = !isPortrait && !isCompact && viewportWidth >= 780;
  const shellMode: 'portrait-sheet' | 'landscape-dialog' = isPortrait
    ? 'portrait-sheet'
    : 'landscape-dialog';
  const shellFrameClass = isPortrait
    ? 'w-full max-w-[540px]'
    : 'w-[min(96vw,920px)]';
  const backpackCols = isPortrait
    ? viewportWidth < 360
      ? 4
      : 5
    : isCompact
      ? viewportWidth < 680
        ? 6
        : 8
      : 6;
  const wardrobeCols = isPortrait ? (viewportWidth < 360 ? 4 : 5) : 5;
  const backpackGridClass = isPortrait
    ? viewportWidth < 360
      ? 'grid-cols-4 gap-1'
      : 'grid-cols-5 gap-1'
    : isCompact
      ? viewportWidth < 680
        ? 'grid-cols-6 gap-1'
        : 'grid-cols-8 gap-1.5'
      : 'grid-cols-6 gap-1.5';
  const wardrobeGridClass = isPortrait
    ? viewportWidth < 360
      ? 'grid-cols-4 gap-1'
      : 'grid-cols-5 gap-1'
    : 'grid-cols-5 gap-1.5';
  return {
    shellMode,
    shellFrameClass,
    useSideBySideBackpack,
    useSideBySideWardrobe,
    isCompact,
    backpackCols,
    wardrobeCols,
    backpackGridClass,
    wardrobeGridClass,
  };
}

export const AdminDrilldownSheet: React.FC<{
  open: boolean;
  title: string;
  subtitle?: string;
  icon?: React.ReactNode;
  maxHeightClass?: string;
  testId?: string;
  onClose: () => void;
  children: React.ReactNode;
}> = ({ open, title, subtitle, icon, maxHeightClass = 'max-h-[76%]', testId, onClose, children }) => {
  const presence = useAnimatedPresence(open, { exitMs: 145 });
  if (!presence.mounted) return null;
  return (
    <div
      data-testid={testId}
      className={`absolute inset-0 z-40 flex flex-col justify-end bg-[#020813]/72 ${
        presence.isExiting ? 'hud-backdrop-exit' : 'hud-backdrop-enter'
      }`}
      onClick={(e) => {
        if (e.target === e.currentTarget && !presence.isExiting) onClose();
      }}
    >
      <div
        className={`w-full ${maxHeightClass} rounded-t-[14px] alteria-window !rounded-b-none shadow-2xl flex flex-col overflow-hidden ${
          presence.isExiting ? 'hud-sheet-exit' : 'hud-sheet-enter'
        }`}
      >
        <div className="alteria-header-weave flex items-center justify-between gap-2 px-3 py-2 !rounded-t-[12px]">
          <div className="flex items-center gap-2 min-w-0">
            {icon}
            <div className="min-w-0">
              <div className="text-xs font-bold text-[#ecf6ff] truncate">{title}</div>
              {subtitle && <div className="text-[10px] text-[#96b7d8] truncate">{subtitle}</div>}
            </div>
          </div>
          <WindowCloseButton onClick={onClose} ariaLabel="Close sheet" />
        </div>
        <div className="flex-1 overflow-y-auto p-3">{children}</div>
      </div>
    </div>
  );
};

export const AdminConfirmDialog: React.FC<{
  open: boolean;
  title: string;
  message: string;
  confirmLabel: string;
  cancelLabel: string;
  tone?: 'danger' | 'primary';
  testId?: string;
  confirmTestId?: string;
  cancelTestId?: string;
  onCancel: () => void;
  onConfirm: () => void;
}> = ({
  open,
  title,
  message,
  confirmLabel,
  cancelLabel,
  tone = 'primary',
  testId,
  confirmTestId,
  cancelTestId,
  onCancel,
  onConfirm,
}) => {
  const presence = useAnimatedPresence(open, { exitMs: 140 });
  if (!presence.mounted) return null;
  return (
    <div
      data-testid={testId}
      className={`fixed inset-0 z-[120] flex items-center justify-center bg-[#020813]/75 p-4 ${
        presence.isExiting ? 'hud-backdrop-exit' : 'hud-backdrop-enter'
      }`}
    >
      <div
        className={`alteria-window relative w-full max-w-sm p-4 shadow-2xl space-y-3 ${
          presence.isExiting ? 'hud-window-exit' : 'hud-window-enter'
        }`}
      >
        <PixelCornerRivets accent={tone === 'danger' ? 'ruby' : 'cyan'} />
        <div className="font-pixel text-xs uppercase text-[#ecf6ff]">{title}</div>
        <p className="text-xs text-[#96b7d8]">{message}</p>
        <div className="flex items-center justify-end gap-2 pt-1">
          <button type="button" data-testid={cancelTestId} onClick={onCancel} className="pixel-btn !px-3 !py-1.5 !text-[10px]">
            {cancelLabel}
          </button>
          <button
            type="button"
            data-testid={confirmTestId}
            onClick={onConfirm}
            className={`pixel-btn !px-3 !py-1.5 !text-[10px] ${tone === 'danger' ? 'pixel-btn-ruby' : 'pixel-btn-primary'}`}
          >
            {confirmLabel}
          </button>
        </div>
      </div>
    </div>
  );
};

export const SOCKET_LABELS: Record<WardrobeCategoryKey, string> = {
  head: 'Head',
  face: 'Face',
  torso: 'Torso',
  back: 'Back',
  hand: 'Hand',
  legs: 'Legs',
  feet: 'Feet',
  aura: 'Aura',
  bait: 'Bait',
};

export const BASE_BACKPACK_SORT_OPTIONS: ReadonlyArray<SortOptionSpec<BackpackSortMode>> = [
  { value: 'smart', label: 'Sort: Smart' },
  { value: 'qty', label: 'Sort: Qty' },
  { value: 'rarity', label: 'Sort: Rarity' },
  { value: 'value', label: 'Sort: Value' },
  { value: 'name', label: 'Sort: A–Z' },
  { value: 'raw', label: 'Sort: Bag Order' },
];

export const FISH_BACKPACK_SORT_OPTIONS: ReadonlyArray<SortOptionSpec<BackpackSortMode>> = [
  { value: 'smart', label: 'Sort: Smart' },
  { value: 'weight', label: 'Sort: Weight' },
  { value: 'value', label: 'Sort: Gem Value' },
  { value: 'rarity', label: 'Sort: Rarity' },
  { value: 'qty', label: 'Sort: Qty' },
  { value: 'name', label: 'Sort: A–Z' },
  { value: 'raw', label: 'Sort: Bag Order' },
];

export const BASE_WARDROBE_SORT_OPTIONS: ReadonlyArray<SortOptionSpec<WardrobeSortMode>> = [
  { value: 'equipped', label: 'Sort: Equipped' },
  { value: 'rarity', label: 'Sort: Rarity' },
  { value: 'socket', label: 'Sort: Socket' },
  { value: 'name', label: 'Sort: A–Z' },
];

export const ROD_WARDROBE_SORT_OPTIONS: ReadonlyArray<SortOptionSpec<WardrobeSortMode>> = [
  { value: 'equipped', label: 'Sort: Equipped' },
  { value: 'handling', label: 'Sort: Handling Lv' },
  { value: 'rarity', label: 'Sort: Rarity' },
  { value: 'name', label: 'Sort: A–Z' },
];

export function getStackBarFillClass(ratio: number): string {
  if (ratio >= 1) return 'bg-[#f5b942]';
  if (ratio >= 0.85) return 'bg-[#34d399]';
  return 'bg-[#38bdf8]';
}

export function getDurabilityBarClass(ratio: number): string {
  if (ratio <= 0.25) return 'bg-[#f87171]';
  if (ratio <= 0.55) return 'bg-[#f5b942]';
  return 'bg-[#34d399]';
}
