import React, { useEffect, useMemo, useState } from 'react';
import {
  Backpack,
  ChevronDown,
  ChevronRight,
  ChevronUp,
  Info,
  Layers,
  LayoutGrid,
  Shirt,
  Sparkles,
  Star,
  Trash2,
} from 'lucide-react';
import { getItemDef, isShifterOrbItem, ITEM_IDS } from '@data/items/index.ts';
import type { GameConfig } from '@data/config/mechanicsConfig.ts';
import {
  clampMaxInventorySlots,
  getNextInventoryUpgradeCost,
  INVENTORY_UPGRADE_STEP,
  MAX_INVENTORY_SLOTS,
  MAX_UPGRADED_INVENTORY_SLOTS,
  MAX_WARDROBE_SLOTS,
} from '@data/constants/index.ts';
const clampRodHandlingQuality = (v?: number): number => Math.max(1, Math.min(5, Math.round(v ?? 1)));
const formatFishWeight = (_g?: number): string => '';
const getFishSizeBadgeSpec = (_tier?: unknown): { label: string; badgeClass: string; code: string; textColor: string } | null => null;
const getFishSpeciesProfile = (_id: number, _sys?: unknown): { minWeightGrams: number } | null => null;
const getFishVisualScale = (_tier?: unknown): number => 1;
const getIndividualFishGemValue = (_id: number, _w?: number, _v?: number, _sys?: unknown): number => 0;
import {
  isPondFishItemId,
  isPondRodItemId,
  isRodUpgradeReady,
  type RodMkRank,
} from '@data/items/pond.ts';
import { formatHudNumber } from '@data/constants/format.ts';
import type { InventorySlot, UserRole } from '@bridge/Protocol.ts';
import { getItemIconUrl, type EquippedWearables } from '@client/assets/pixelArt.ts';
import {
  countStandardBackpackSlots,
  countWardrobeSlots,
  getWardrobeSlotForItem,
  isBaitOrLureItem,
  isFishingRodItem,
  isStandardBackpackItem,
  isWardrobeItem,
  isWearableHandTool,
  WARDROBE_EQUIP_CATEGORIES,
  type WardrobeCategoryKey,
} from '@bridge/sharedContracts.ts';
const isBaitItem = (id?: number | null): boolean => isBaitOrLureItem(id);
const isFishItem = (id?: number | null): boolean => isPondFishItemId(id ?? 0);
type AdminActionPayload = {
  action: string;
  inventoryLayer?: 'backpack' | 'wardrobe' | 'all';
  slotIndex?: number;
  [k: string]: unknown;
};
import { soundEngine } from '@client/audio/soundEngine.ts';
import { RedGemIcon } from '@ui/theme/RedGemIcon.tsx';
import { WindowCloseButton } from '@ui/theme/WindowCloseButton.tsx';
import { AnimatedAccordion, SlidingTabBar } from '@ui/theme/MotionPrimitives.tsx';
import { PixelCornerRivets } from '@ui/theme/PixelUiTextures.tsx';
import {
  countWardrobeSlotsByGroup,
  filterBackpackSlotsByCategory,
  filterWardrobeVaultSlots,
  getWardrobeGroupForSocket,
  groupBackpackSlotsIntoShelves,
  matchesInventorySearch,
  normalizeWardrobeSocket,
  resolveSlotTapIntent,
  sortBackpackSlots,
  sortWardrobeSlots,
  WARDROBE_GROUP_SPECS,
  type SlotTapRecord,
  type WardrobeGroupId,
  type WardrobeSubView,
} from '@ui/hud/inventoryCompartments.ts';
import {
  applyDirectHotbarAssignment,
  buildItemToHotbarSlotMap,
  clampAssignableHotbarSlot,
  isHotbarAssignableItem,
  resolveNextAutoAdvanceSlot,
} from '@ui/hud/hotbarAssign.ts';
import { InventoryHotbarDock } from '@ui/hud/InventoryHotbarDock.tsx';
import { InventoryItemPassport } from '@ui/hud/InventoryItemPassport.tsx';
import type { SortOptionSpec } from '@ui/hud/InventoryManagementBar.tsx';
import {
  loadInventoryUiPrefs,
  loadPinnedItemIds,
  resolveInventoryItemMeta,
  saveInventoryUiPrefs,
  savePinnedItemIds,
  togglePinnedItemId,
  type BackpackSortMode,
  type InventoryViewMode,
  type WardrobeSortMode,
} from '@ui/hud/inventoryItemMeta.ts';
import { WardrobeWornSetView } from '@ui/hud/WardrobeWornSetView.tsx';
import {
  InventoryGlassWallpaperLayer,
  InventoryBackpackBackdropBanner,
  WardrobeBackdropBanner,
  InternalFoggyGlassContainer,
} from '@ui/hud/inventoryWallpaperTextures.tsx';
import {
  AdminConfirmDialog,
  AdminDrilldownSheet,
  BASE_BACKPACK_SORT_OPTIONS,
  BASE_WARDROBE_SORT_OPTIONS,
  FISH_BACKPACK_SORT_OPTIONS,
  getDurabilityBarClass,
  getStackBarFillClass,
  resolvePlayerInventoryLayout,
  ROD_WARDROBE_SORT_OPTIONS,
  SOCKET_LABELS,
  useViewportMetrics,
} from "@ui/hud/inventory/inventoryHelpers.tsx";
import {
  clampInventoryDrawerHeight,
  cycleInventoryDetentOnTap,
  getInventoryDetentHeights,
  isDragGestureBeyondThreshold,
  resolveInventorySnapDetent,
  type InventorySheetDetent,
} from '@ui/hud/inventory/inventorySheetSnap.ts';

export interface InventoryDrawerModalProps {
  isPortrait: boolean;
  touchEnabled: boolean;
  role: UserRole;
  gems: number;
  gameConfig: GameConfig;
  inventory: InventorySlot[];
  equipped: EquippedWearables;
  hotbarItemIds: number[];
  selectedItemId: number;
  assignSlot: number;
  maxInventorySlots?: number;
  onSelectItem: (itemId: number) => void;
  onAssignHotbar: (slotIndex: number, itemId: number) => void;
  onChangeAssignSlot?: (slotIndex: number) => void;
  onEquipWearable: (itemId: number) => void;
  onUseConsumable: (itemId: number) => void;
  onDropInventoryItem?: (opts: {
    itemId: number;
    qty?: number;
    rodInstanceId?: string;
    fishInstanceId?: string;
  }) => void;
  onUpgradeInventorySlots?: () => void;
  onAdminAction: (opts: AdminActionPayload) => void;
  onClose: () => void;
  exiting?: boolean;
  /** Controlled open detent ('compact' peek or 'expanded' full view) */
  detent?: 'compact' | 'expanded';
  /** Called when dragging/tapping changes detent ('collapsed', 'compact', 'expanded') */
  onDetentChange?: (next: InventorySheetDetent) => void;
  /** Live drag height override while pulling up from the collapsed hotbar handle */
  externalDragHeightPx?: number | null;
}



export const InventoryDrawerModal: React.FC<InventoryDrawerModalProps> = ({
  isPortrait,
  touchEnabled: _touchEnabled,
  role,
  gems,
  gameConfig,
  inventory,
  equipped,
  hotbarItemIds,
  selectedItemId,
  assignSlot,
  maxInventorySlots = MAX_INVENTORY_SLOTS,
  onSelectItem,
  onAssignHotbar,
  onChangeAssignSlot,
  onEquipWearable,
  onUseConsumable,
  onDropInventoryItem,
  onUpgradeInventorySlots,
  onAdminAction,
  onClose,
  exiting = false,
  detent: controlledDetent,
  onDetentChange,
  externalDragHeightPx = null,
}) => {
  void _touchEnabled;

  const { width: viewportWidth, height: viewportHeight } = useViewportMetrics();
  const [internalDetent, setInternalDetent] = useState<'compact' | 'expanded'>('compact');
  const activeDetent: 'compact' | 'expanded' = controlledDetent ?? internalDetent;

  const detentHeights = useMemo(
    () => getInventoryDetentHeights(viewportHeight, isPortrait),
    [viewportHeight, isPortrait]
  );

  const [dragHeightPx, setDragHeightPx] = useState<number | null>(null);
  const dragStateRef = React.useRef<{
    pointerId: number;
    startY: number;
    startHeight: number;
    lastY: number;
    lastTime: number;
    velocity: number;
    moved: boolean;
  } | null>(null);

  const liveHeightPx =
    dragHeightPx !== null
      ? dragHeightPx
      : externalDragHeightPx !== null && externalDragHeightPx !== undefined
        ? clampInventoryDrawerHeight(externalDragHeightPx, detentHeights)
        : null;

  // Treat mid-drag height past midpoint as expanded so layout smoothly expands
  const visualDetent: 'compact' | 'expanded' =
    liveHeightPx !== null
      ? liveHeightPx >= (detentHeights.compact + detentHeights.expanded) * 0.52
        ? 'expanded'
        : 'compact'
      : activeDetent;

  const commitDetent = (next: InventorySheetDetent) => {
    if (next === 'collapsed') {
      setPortraitSheet(null);
      setConfirmClearInv(false);
      onDetentChange?.('collapsed');
      onClose();
      return;
    }
    if (controlledDetent === undefined) {
      setInternalDetent(next);
    }
    onDetentChange?.(next);
  };

  const handleDragPointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (e.pointerType === 'mouse' && e.button !== 0) return;
    e.stopPropagation();
    const startHeight = detentHeights[activeDetent];
    try {
      e.currentTarget.setPointerCapture(e.pointerId);
    } catch {
      // Ignore synthetic capture failures
    }
    dragStateRef.current = {
      pointerId: e.pointerId,
      startY: e.clientY,
      startHeight,
      lastY: e.clientY,
      lastTime: performance.now(),
      velocity: 0,
      moved: false,
    };
    setDragHeightPx(startHeight);
  };

  const handleDragPointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const st = dragStateRef.current;
    if (!st || st.pointerId !== e.pointerId) return;
    e.stopPropagation();
    const now = performance.now();
    const deltaFromStart = st.startY - e.clientY; // positive = dragged upward
    if (!st.moved && isDragGestureBeyondThreshold(deltaFromStart)) {
      st.moved = true;
    }
    const dt = Math.max(1, now - st.lastTime);
    const dyUp = st.lastY - e.clientY;
    const instVel = dyUp / dt;
    // Exponential smoothing keeps flick detection jitter-free
    st.velocity = st.velocity * 0.45 + instVel * 0.55;
    st.lastY = e.clientY;
    st.lastTime = now;
    setDragHeightPx(clampInventoryDrawerHeight(st.startHeight + deltaFromStart, detentHeights));
  };

  const finishDragGesture = (e: React.PointerEvent<HTMLDivElement>, cancelled = false) => {
    const st = dragStateRef.current;
    if (!st || st.pointerId !== e.pointerId) return;
    e.stopPropagation();
    try {
      e.currentTarget.releasePointerCapture(e.pointerId);
    } catch {
      // Ignore
    }
    dragStateRef.current = null;
    const finalHeight = clampInventoryDrawerHeight(st.startHeight + (st.startY - e.clientY), detentHeights);
    setDragHeightPx(null);
    if (cancelled) return;
    if (!st.moved) {
      commitDetent(cycleInventoryDetentOnTap(activeDetent));
      return;
    }
    const next = resolveInventorySnapDetent({
      heightPx: finalHeight,
      heightVelocityPxPerMs: st.velocity,
      heights: detentHeights,
      startDetent: activeDetent,
    });
    commitDetent(next);
  };

  const invLayout = useMemo(
    () =>
      resolvePlayerInventoryLayout(
        isPortrait ? 'portrait' : 'landscape',
        viewportWidth,
        viewportHeight,
        visualDetent
      ),
    [isPortrait, viewportWidth, viewportHeight, visualDetent]
  );

  // Persisted UI preferences & pinned item IDs
  const [uiPrefs, setUiPrefs] = useState(() => loadInventoryUiPrefs());
  const [pinnedItemIds, setPinnedItemIds] = useState<number[]>(() => loadPinnedItemIds());

  // Root layer: 'backpack' vs 'wardrobe'
  const [invView, setInvView] = useState<'backpack' | 'wardrobe'>('backpack');
  const [invViewDir, setInvViewDir] = useState<1 | -1>(1);
  // Collapsible shelf state (for All + Smart sort)
  const [collapsedShelves, setCollapsedShelves] = useState<Record<string, boolean>>({});
  // Collapsible search state
  const [searchOpen, setSearchOpen] = useState<boolean>(false);
  const [searchQuery, setSearchQuery] = useState<string>('');

  // Wardrobe alternating internal subpanel: 'worn_set' vs 'vault'
  const [wardrobeSubView, setWardrobeSubView] = useState<WardrobeSubView>('worn_set');
  const [wardrobeSubViewDir, setWardrobeSubViewDir] = useState<1 | -1>(1);
  // Wardrobe broad category tab inside Gear Vault
  const [wardrobeGroup, setWardrobeGroup] = useState<WardrobeGroupId>('all');
  // Wardrobe specific equipment socket filter (triggered when tapping any worn socket)
  const [wardrobeAssortmentSlot, setWardrobeAssortmentSlot] = useState<WardrobeCategoryKey | null>(
    null
  );

  const [confirmClearInv, setConfirmClearInv] = useState<boolean>(false);
  const [portraitSheet, setPortraitSheet] = useState<'details' | 'hotbar' | null>(null);
  const [selectedInvSlotKey, setSelectedInvSlotKey] = useState<{
    itemId: number;
    rodInstanceId?: string;
    fishInstanceId?: string;
  } | null>(null);
  const [lastSlotTap, setLastSlotTap] = useState<SlotTapRecord | null>(null);

  const pinnedSet = useMemo(() => new Set(pinnedItemIds), [pinnedItemIds]);

  const updateViewMode = (viewMode: InventoryViewMode) => {
    setUiPrefs((prev) => {
      const next = { ...prev, viewMode };
      saveInventoryUiPrefs(next);
      return next;
    });
  };

  const updateBackpackSort = (backpackSort: BackpackSortMode) => {
    setUiPrefs((prev) => {
      const next = { ...prev, backpackSort };
      saveInventoryUiPrefs(next);
      return next;
    });
  };

  const updateWardrobeSort = (wardrobeSort: WardrobeSortMode) => {
    setUiPrefs((prev) => {
      const next = { ...prev, wardrobeSort };
      saveInventoryUiPrefs(next);
      return next;
    });
  };

  const handleTogglePin = (itemId: number) => {
    setPinnedItemIds((prev) => {
      const next = togglePinnedItemId(prev, itemId);
      savePinnedItemIds(next);
      return next;
    });
  };

  const toggleShelfCollapsed = (shelfId: string) => {
    setCollapsedShelves((prev) => ({
      ...prev,
      [shelfId]: !prev[shelfId],
    }));
  };

  // Auto-dismiss transient Portrait drill-down sheets when rotating into Landscape side-by-side
  useEffect(() => {
    if (invLayout.useSideBySideBackpack && invView === 'backpack') {
      setPortraitSheet(null);
    }
    if (invLayout.useSideBySideWardrobe && invView === 'wardrobe') {
      setPortraitSheet(null);
    }
  }, [invLayout.useSideBySideBackpack, invLayout.useSideBySideWardrobe, invView]);

  // Keyboard parity: '/' opens search, 'Escape' dismisses search -> portrait sheet -> confirm -> modal
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      const isTyping =
        target &&
        (target.tagName === 'INPUT' ||
          target.tagName === 'TEXTAREA' ||
          target.tagName === 'SELECT' ||
          target.isContentEditable);

      if (e.key === '/' && !isTyping) {
        e.preventDefault();
        if (invView === 'wardrobe' && !invLayout.useSideBySideWardrobe) {
          setWardrobeSubView('vault');
        }
        setSearchOpen(true);
        return;
      }

      if (e.key === 'Escape') {
        if (confirmClearInv) {
          e.preventDefault();
          setConfirmClearInv(false);
          return;
        }
        if (portraitSheet) {
          e.preventDefault();
          setPortraitSheet(null);
          return;
        }
        if (searchOpen || searchQuery.length > 0) {
          e.preventDefault();
          setSearchQuery('');
          setSearchOpen(false);
          return;
        }
        e.preventDefault();
        onClose();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [
    confirmClearInv,
    portraitSheet,
    searchOpen,
    searchQuery,
    invView,
    invLayout.useSideBySideWardrobe,
    onClose,
  ]);

  const bagSlotsUsed = countStandardBackpackSlots(inventory);
  const wardrobeSlotsUsed = countWardrobeSlots(inventory);
  const effectiveMaxInventorySlots = clampMaxInventorySlots(maxInventorySlots);
  const nextUpgradeCost = getNextInventoryUpgradeCost(effectiveMaxInventorySlots);
  const rodEquippedInHand = isFishingRodItem(equipped.hand);

  const activeAssortment: WardrobeCategoryKey | null =
    invView === 'wardrobe'
      ? wardrobeAssortmentSlot === 'bait' && !rodEquippedInHand
        ? null
        : wardrobeAssortmentSlot
      : null;

  const wardrobeGroupCounts = useMemo(
    () => countWardrobeSlotsByGroup(inventory),
    [inventory]
  );

  const socketOwnedCounts = useMemo(() => {
    const map: Partial<Record<WardrobeCategoryKey, number>> = {};
    for (const slot of inventory) {
      if (slot.qty <= 0 || !getItemDef(slot.itemId)) continue;
      const cat = normalizeWardrobeSocket(getWardrobeSlotForItem(slot.itemId));
      if (cat) {
        map[cat] = (map[cat] ?? 0) + 1;
      }
    }
    return map;
  }, [inventory]);

  const targetHotbarIdx = clampAssignableHotbarSlot(assignSlot, hotbarItemIds.length);
  const [quickAssignSlotIndex, setQuickAssignSlotIndex] = useState<number | null>(targetHotbarIdx);

  useEffect(() => {
    setQuickAssignSlotIndex(targetHotbarIdx);
  }, [targetHotbarIdx]);

  const getQtyForItem = (itemId: number): number => {
    let total = 0;
    for (const s of inventory) {
      if (s.itemId === itemId) total += s.qty;
    }
    return total;
  };

  const hotbarSlotByItemId = useMemo(
    () => buildItemToHotbarSlotMap(hotbarItemIds),
    [hotbarItemIds]
  );

  // All valid candidate slots in the active root layer for resolving the inspected item
  const activeLayerSlots = useMemo(() => {
    return inventory.filter(
      (s) =>
        s.qty > 0 &&
        s.itemId !== ITEM_IDS.FIST &&
        s.itemId !== ITEM_IDS.WRENCH &&
        (invView === 'wardrobe'
          ? isWardrobeItem(s.itemId) || (rodEquippedInHand && isBaitItem(s.itemId))
          : isStandardBackpackItem(s.itemId))
    );
  }, [inventory, invView, rodEquippedInHand]);

  const activeSelectedSlot: InventorySlot | null = (() => {
    if (selectedInvSlotKey) {
      const exact = activeLayerSlots.find(
        (s) =>
          (selectedInvSlotKey.fishInstanceId &&
            s.fishInstanceId === selectedInvSlotKey.fishInstanceId) ||
          (selectedInvSlotKey.rodInstanceId &&
            s.rodInstanceId === selectedInvSlotKey.rodInstanceId) ||
          (!selectedInvSlotKey.fishInstanceId &&
            !selectedInvSlotKey.rodInstanceId &&
            s.itemId === selectedInvSlotKey.itemId)
      );
      if (exact) return exact;
    }
    if (
      invView === 'backpack' &&
      selectedItemId !== ITEM_IDS.FIST &&
      selectedItemId !== ITEM_IDS.WRENCH
    ) {
      const byId = activeLayerSlots.find((s) => s.itemId === selectedItemId);
      if (byId) return byId;
    }
    return null;
  })();

  const activeSelectedDef = activeSelectedSlot ? getItemDef(activeSelectedSlot.itemId) : undefined;
  const activeSelectedMeta = useMemo(
    () => (activeSelectedSlot ? resolveInventoryItemMeta(activeSelectedSlot, gameConfig) : null),
    [activeSelectedSlot, gameConfig]
  );
  const activeWardrobeCat = activeSelectedSlot
    ? normalizeWardrobeSocket(getWardrobeSlotForItem(activeSelectedSlot.itemId))
    : null;
  const activeIsEquippedInWardrobe = Boolean(
    activeSelectedSlot &&
      activeWardrobeCat &&
      equipped[activeWardrobeCat] === activeSelectedSlot.itemId
  );

  const activeWornCategories = rodEquippedInHand
    ? [...WARDROBE_EQUIP_CATEGORIES, { key: 'bait' as const, label: 'Bait' }]
    : WARDROBE_EQUIP_CATEGORIES;
  const equippedWornCount = activeWornCategories.reduce(
    (acc, cat) => (equipped[cat.key] ? acc + 1 : acc),
    0
  );

  const selectedAssignItemId =
    invView === 'backpack' &&
    activeSelectedSlot &&
    isHotbarAssignableItem(activeSelectedSlot.itemId)
      ? activeSelectedSlot.itemId
      : null;

  const handleDirectAssignToSlot = (slotIndex: number, itemId: number) => {
    if (!isHotbarAssignableItem(itemId)) return;
    const clampedSlot = clampAssignableHotbarSlot(slotIndex, hotbarItemIds.length);
    const res = applyDirectHotbarAssignment(hotbarItemIds, clampedSlot, itemId);
    onSelectItem(itemId);
    onAssignHotbar(clampedSlot, itemId);
    const nextTarget = resolveNextAutoAdvanceSlot(res.nextHotbar, clampedSlot);
    onChangeAssignSlot?.(nextTarget);
  };

  const assignBackpackSlotToHotbar = (itemId: number) => {
    handleDirectAssignToSlot(targetHotbarIdx, itemId);
  };

  const switchRootView = (targetView: 'backpack' | 'wardrobe') => {
    setInvViewDir(targetView === 'wardrobe' ? 1 : -1);
    setConfirmClearInv(false);
    setPortraitSheet(null);
    setWardrobeAssortmentSlot(null);
    setSelectedInvSlotKey(null);
    setLastSlotTap(null);
    setSearchQuery('');
    setSearchOpen(false);
    setInvView(targetView);
    if (targetView === 'wardrobe') {
      setWardrobeSubViewDir(-1);
      setWardrobeSubView('worn_set');
      if (activeDetent === 'compact') {
        commitDetent('expanded');
      }
    }
  };

  // Fixed Default Smart Sort (no manual search or sort find tools)
  const effectiveBackpackSort: BackpackSortMode = 'smart';
  const effectiveWardrobeSort: WardrobeSortMode = 'equipped';

  // Docked 3-Zone Item Passport Card (Landscape left pane or Portrait Details Sheet)
  const passportItemKey = activeSelectedSlot
    ? (activeSelectedSlot.fishInstanceId ??
        activeSelectedSlot.rodInstanceId ??
        `passport-${activeSelectedSlot.itemId}`)
    : 'passport-empty';

  const renderPassport = (mode: 'panel' | 'sheet' = 'panel') => (
    <div key={passportItemKey} className="hud-subview-enter flex-1 min-h-0 flex flex-col">
      <InventoryItemPassport
        mode={mode}
        invView={invView}
        role={role}
        gameConfig={gameConfig}
        activeSelectedSlot={activeSelectedSlot}
        activeIsEquippedInWardrobe={activeIsEquippedInWardrobe}
        activeWardrobeCat={activeWardrobeCat}
        rodEquippedInHand={rodEquippedInHand}
        targetHotbarIdx={targetHotbarIdx}
        hotbarSlotByItemId={hotbarSlotByItemId}
        isPinned={Boolean(activeSelectedSlot && pinnedSet.has(activeSelectedSlot.itemId))}
        onTogglePin={handleTogglePin}
        onAssignToHotbar={assignBackpackSlotToHotbar}
        onUseConsumable={onUseConsumable}
        onEquipWearable={onEquipWearable}
        onDropItem={(slot) =>
          onDropInventoryItem?.({
            itemId: slot.itemId,
            qty: slot.qty,
            rodInstanceId: slot.rodInstanceId,
            fishInstanceId: slot.fishInstanceId,
          })
        }
        onAdminDeleteSlot={(slot) =>
          onAdminAction({
            action: 'delete_inventory_slot',
            itemId: slot.itemId,
            rodInstanceId: slot.rodInstanceId,
            fishInstanceId: slot.fishInstanceId,
          })
        }
        onCloseAfterUse={onClose}
        onAfterEquipBait={() => setWardrobeAssortmentSlot(null)}
        onCloseSheet={() => setPortraitSheet(null)}
      />
    </div>
  );

  // Compact Portrait / Narrow Selected Item Quick Bar (shows plain-English Role Tag immediately!)
  const renderCompactSelectionQuickBar = () => {
    const showUseBtn = Boolean(
      activeSelectedDef &&
        activeSelectedDef.category === 'consumable' &&
        !isBaitItem(activeSelectedDef.id) &&
        !isShifterOrbItem(activeSelectedDef.id)
    );
    const showEquipBtn = Boolean(
      activeSelectedSlot &&
        ((invView === 'wardrobe' && activeWardrobeCat) ||
          (invView === 'backpack' && isBaitItem(activeSelectedSlot.itemId) && rodEquippedInHand))
    );
    const showAssignHotbarBtn = Boolean(
      invView === 'backpack' &&
        activeSelectedSlot &&
        isHotbarAssignableItem(activeSelectedSlot.itemId)
    );
    const activeAssignedSlotNum = activeSelectedSlot
      ? (hotbarSlotByItemId.get(activeSelectedSlot.itemId) ?? null)
      : null;
    const isInTargetHotbarSlot = activeAssignedSlotNum === targetHotbarIdx + 1;
    const activeIsPinned = Boolean(activeSelectedSlot && pinnedSet.has(activeSelectedSlot.itemId));

    if (invView === 'backpack' && !(activeSelectedSlot && activeSelectedDef && activeSelectedMeta)) {
      return null;
    }

    return (
      <div
        data-testid={
          portraitSheet === 'details' ? 'inventory-quick-bar' : 'inventory-selected-item-info'
        }
        className="w-full shrink-0 rounded-[9px] border border-[#38bdf8]/65 bg-gradient-to-b from-[#0b1f3a]/96 to-[#071426]/96 px-2.5 py-2 flex items-center justify-between gap-2 shadow-[inset_0_1px_0_rgba(186,230,253,0.18)]"
      >
        {activeSelectedSlot && activeSelectedDef && activeSelectedMeta ? (
          <>
            <button
              type="button"
              onClick={() => setPortraitSheet('details')}
              className="flex items-center gap-2 min-w-0 flex-1 text-left cursor-pointer"
            >
              <div
                className={`w-9 h-9 rounded-[7px] border flex items-center justify-center shrink-0 ${activeSelectedMeta.rarityTheme.pedestalClass}`}
              >
                <img
                  src={getItemIconUrl(activeSelectedSlot.itemId)}
                  alt={activeSelectedDef.name}
                  className="w-6 h-6 pixelated object-contain"
                  referrerPolicy="no-referrer"
                />
              </div>
              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-1 min-w-0">
                  <span className="text-[11px] font-bold text-[#ecf6ff] truncate">
                    {activeSelectedDef.name}
                  </span>
                  {!isFishItem(activeSelectedSlot.itemId) &&
                    (activeSelectedDef.stackLimit ?? 1) > 1 && (
                      <span className="text-[10px] font-mono-num font-bold text-[#7dd3fc] shrink-0">
                        ×{formatHudNumber(activeSelectedSlot.qty)}
                      </span>
                    )}
                </div>
                <div
                  data-testid="portrait-quick-role"
                  className="text-[9.5px] font-medium text-[#9cc4ea] truncate"
                >
                  {activeSelectedMeta.roleLabel}
                </div>
              </div>
            </button>

            <div className="flex items-center gap-1 shrink-0">
              <button
                type="button"
                data-testid="portrait-quick-pin-btn"
                aria-pressed={activeIsPinned}
                aria-label={
                  activeIsPinned
                    ? `Unpin ${activeSelectedDef.name}`
                    : `Pin ${activeSelectedDef.name}`
                }
                onClick={() => handleTogglePin(activeSelectedSlot.itemId)}
                className={`min-w-[32px] min-h-[36px] rounded-[7px] border flex items-center justify-center cursor-pointer transition-colors ${
                  activeIsPinned
                    ? 'bg-[#362207] border-[#f5b942] text-[#fde68a]'
                    : 'bg-[#081529] border-[#2c537e] text-[#7ea6cc] hover:text-[#fde68a]'
                }`}
              >
                <Star className="w-3.5 h-3.5" fill={activeIsPinned ? 'currentColor' : 'none'} />
              </button>

              {showAssignHotbarBtn && (
                <button
                  type="button"
                  data-testid={
                    portraitSheet === 'details' ? undefined : 'inventory-assign-hotbar-btn'
                  }
                  onClick={() => assignBackpackSlotToHotbar(activeSelectedSlot.itemId)}
                  className={`min-h-[36px] px-2 py-1 rounded-[7px] border text-[10px] font-bold cursor-pointer whitespace-nowrap ${
                    isInTargetHotbarSlot
                      ? 'bg-[#064e3b] border-[#34d399] text-[#a7f3d0]'
                      : 'bg-[#0284c7] hover:bg-[#0369a1] border-[#7dd3fc] text-white'
                  }`}
                >
                  {isInTargetHotbarSlot
                    ? `#${activeAssignedSlotNum}`
                    : `Slot #${targetHotbarIdx + 1}`}
                </button>
              )}
              {showUseBtn && (
                <button
                  type="button"
                  data-testid={portraitSheet === 'details' ? undefined : 'use-consumable-btn'}
                  onClick={() => {
                    onUseConsumable(activeSelectedDef.id);
                    onClose();
                  }}
                  className="pixel-btn pixel-btn-emerald !min-h-[36px] !py-1 !px-2.5 !text-[10px] whitespace-nowrap"
                >
                  Use
                </button>
              )}
              {showEquipBtn && (
                <button
                  type="button"
                  data-testid={portraitSheet === 'details' ? undefined : 'wardrobe-info-equip-btn'}
                  onClick={() => {
                    onEquipWearable(activeSelectedSlot.itemId);
                    if (activeWardrobeCat === 'bait' && !activeIsEquippedInWardrobe) {
                      setWardrobeAssortmentSlot(null);
                    }
                  }}
                  className={`pixel-btn !min-h-[36px] !py-1 !px-2.5 !text-[10px] whitespace-nowrap ${
                    activeIsEquippedInWardrobe ? 'pixel-btn-gold' : 'pixel-btn-primary'
                  }`}
                >
                  {activeIsEquippedInWardrobe ? 'Unequip' : 'Equip'}
                </button>
              )}
              <button
                type="button"
                data-testid="inventory-open-details-sheet"
                onClick={() => setPortraitSheet('details')}
                title="Open Item Passport & Drop/Delete Actions"
                className="min-h-[36px] px-2 py-1 rounded-[7px] border border-[#2c537e] bg-[#102342] hover:border-[#38bdf8] text-[#bae6fd] text-[10px] font-bold inline-flex items-center gap-1 cursor-pointer"
              >
                <Info size={12} />
                <span>Info</span>
              </button>
              {invView === 'backpack' && (
                <button
                  type="button"
                  data-testid="inventory-open-hotbar-sheet"
                  onClick={() => setPortraitSheet('hotbar')}
                  title="Assign Toolbar Slots #2–#5"
                  className="min-h-[36px] px-2 py-1 rounded-[7px] border border-[#38bdf8]/60 bg-[#0b2748] hover:bg-[#133b68] text-[#7dd3fc] text-[10px] font-bold inline-flex items-center gap-1 cursor-pointer"
                >
                  <LayoutGrid size={12} />
                  <span>#2–5</span>
                </button>
              )}
            </div>
          </>
        ) : (
          <div className="w-full flex items-center justify-between gap-2">
            <div className="flex items-center gap-1.5 text-[10.5px] text-[#96b7d8] min-w-0">
              <Sparkles className="w-3.5 h-3.5 text-[#7dd3fc] shrink-0" />
              <span className="truncate">
                {invView === 'wardrobe'
                  ? 'Tap any gear slot to inspect · Double-tap to equip'
                  : 'Tap any slot for its Passport · Double-tap to equip'}
              </span>
            </div>
            {invView === 'backpack' && (
              <button
                type="button"
                data-testid="inventory-open-hotbar-sheet"
                onClick={() => setPortraitSheet('hotbar')}
                className="min-h-[34px] px-2.5 py-1 rounded-[7px] border border-[#38bdf8]/60 bg-[#0b2748] hover:bg-[#133b68] text-[#7dd3fc] text-[10px] font-bold inline-flex items-center gap-1 shrink-0 cursor-pointer"
              >
                <LayoutGrid size={12} />
                <span>Toolbar #2–5</span>
              </button>
            )}
          </div>
        )}
      </div>
    );
  };

  // Shared single-slot renderer for Backpack Grid Tiles & Detail List Rows
  const renderBackpackSlotItem = (slot: InventorySlot, slotIdx: number, mode: InventoryViewMode) => {
    const def = getItemDef(slot.itemId);
    if (!def) return null;
    const meta = resolveInventoryItemMeta(slot, gameConfig);
    const slotUniqueKey = slot.fishInstanceId ?? slot.rodInstanceId ?? `bag-${slot.itemId}`;
    const isExactSelectedSlot = Boolean(
      activeSelectedSlot &&
        ((slot.fishInstanceId && activeSelectedSlot.fishInstanceId === slot.fishInstanceId) ||
          (!slot.fishInstanceId && activeSelectedSlot.itemId === slot.itemId))
    );
    const isSelected =
      slot.fishInstanceId || slot.rodInstanceId
        ? isExactSelectedSlot
        : isExactSelectedSlot || selectedItemId === slot.itemId;
    const isFish = isFishItem(slot.itemId);
    const isBait = isBaitItem(slot.itemId);
    const isStackable = !isFish && (def.stackLimit ?? 1) > 1;
    const isEquippedBait = isBait && rodEquippedInHand && equipped.bait === slot.itemId;
    const isPinned = pinnedSet.has(slot.itemId);
    const fishSpecies = isFish ? getFishSpeciesProfile(slot.itemId) : null;
    const fishWeightStr = isFish
      ? formatFishWeight(slot.fishWeightGrams ?? fishSpecies?.minWeightGrams ?? 500)
      : null;
    const fishSizeBadge = isFish ? getFishSizeBadgeSpec(slot.fishSizeTier) : null;
    const fishScale = isFish ? getFishVisualScale(slot.fishSizeTier) : 1;
    const fishGemVal = isFish
      ? getIndividualFishGemValue(slot.itemId, slot.fishWeightGrams, slot.fishGemValue)
      : null;
    const assignedSlotNum = hotbarSlotByItemId.get(slot.itemId) ?? null;

    const handleSlotClick = () => {
      const tapRes = resolveSlotTapIntent(lastSlotTap, slotUniqueKey, Date.now());
      setLastSlotTap(tapRes.nextTap);
      setSelectedInvSlotKey({
        itemId: slot.itemId,
        rodInstanceId: slot.rodInstanceId,
        fishInstanceId: slot.fishInstanceId,
      });

      // Quick Assign to Highlighted Toolbar Slot (2-tap workflow)
      if (quickAssignSlotIndex !== null && isHotbarAssignableItem(slot.itemId)) {
        handleDirectAssignToSlot(quickAssignSlotIndex, slot.itemId);
        return;
      }

      if (tapRes.intent === 'quick_action') {
        if (def.category === 'consumable' && !isBait && !isShifterOrbItem(def.id)) {
          onUseConsumable(def.id);
          onClose();
        } else if (!isBait && !isWearableHandTool(slot.itemId)) {
          assignBackpackSlotToHotbar(slot.itemId);
        }
      }
    };

    if (mode === 'list') {
      return (
        <div
          key={slot.fishInstanceId ?? slot.rodInstanceId ?? `${slot.itemId}-${slotIdx}`}
          className={`relative rounded-[8px] border flex items-center gap-2 px-2 py-1.5 transition-colors overflow-hidden ${
            isEquippedBait
              ? 'bg-[#0b2e2e] border-[#34d399]'
              : isSelected
                ? 'bg-[#0c3559] border-[#38bdf8] shadow-[0_0_10px_rgba(56,189,248,0.24)]'
                : `bg-[#081529]/92 ${meta.rarityTheme.borderClass} hover:border-[#38bdf8]`
          }`}
        >
          <button
            type="button"
            data-testid={
              slot.fishInstanceId
                ? `backpack-fish-${slot.fishInstanceId}`
                : `backpack-slot-${slot.itemId}`
            }
            aria-label={def.name}
            onClick={handleSlotClick}
            className="flex-1 min-w-0 flex items-center gap-2.5 text-left cursor-pointer select-none focus-visible:outline-none"
          >
            <div
              className={`relative w-9 h-9 rounded-[7px] border flex items-center justify-center shrink-0 ${meta.rarityTheme.pedestalClass}`}
            >
              <img
                src={getItemIconUrl(slot.itemId)}
                alt={def.name}
                className="w-6 h-6 pixelated object-contain"
                style={isFish ? { transform: `scale(${fishScale})` } : undefined}
                referrerPolicy="no-referrer"
              />
              {meta.gridTag && (
                <span
                  className={`absolute -bottom-0.5 -right-0.5 px-0.5 rounded-[2px] border text-[6.5px] font-bold leading-none ${meta.gridTag.badgeClass}`}
                >
                  {meta.gridTag.code}
                </span>
              )}
            </div>

            <div className="min-w-0 flex-1">
              <div className="flex items-center gap-1.5 min-w-0">
                <span className="text-[11px] font-bold text-[#ecf6ff] truncate">{def.name}</span>
                {assignedSlotNum !== null && (
                  <span
                    data-testid={`backpack-slot-hotbar-badge-${slot.itemId}`}
                    className="px-1 rounded-[3px] bg-[#064e3b]/95 border border-[#34d399]/75 text-[8px] font-mono-num font-bold text-[#a7f3d0] leading-tight shrink-0"
                  >
                    #{assignedSlotNum}
                  </span>
                )}
                {isFish && fishSizeBadge && (
                  <span
                    data-testid={`fish-slot-size-${slot.fishInstanceId ?? slot.itemId}`}
                    className={`px-1 rounded-[3px] border text-[7.5px] font-bold leading-tight shrink-0 ${fishSizeBadge.badgeClass}`}
                  >
                    {fishSizeBadge.code}
                  </span>
                )}
              </div>
              <div className="text-[9.5px] text-[#96b7d8] truncate">
                <span className={`font-semibold ${meta.rarityTheme.textClass}`}>
                  {meta.roleLabel}
                </span>
                {' · '}
                <span>{meta.shortSubtitle}</span>
              </div>
            </div>

            <div className="flex flex-col items-end justify-center shrink-0 pl-1">
              {isStackable && (
                <span
                  data-testid={`backpack-slot-qty-${slot.itemId}`}
                  className="text-[10.5px] font-mono-num font-bold text-[#ecf6ff]"
                >
                  ×{formatHudNumber(slot.qty)}
                </span>
              )}
              {isFish && fishWeightStr && (
                <span
                  data-testid={`fish-slot-weight-${slot.fishInstanceId ?? slot.itemId}`}
                  className="text-[10px] font-mono-num font-bold text-[#6ee7b7]"
                >
                  {fishWeightStr}
                </span>
              )}
              {isFish && fishGemVal !== null && (
                <span className="text-[9px] font-mono-num font-bold text-[#fde68a]">
                  {formatHudNumber(fishGemVal)}g
                </span>
              )}
              {meta.stackFillRatio !== null && (
                <div className="w-11 h-[3px] mt-0.5 rounded-full bg-[#040c18] overflow-hidden">
                  <div
                    className={`h-full ${getStackBarFillClass(meta.stackFillRatio)}`}
                    style={{ width: `${Math.max(8, Math.round(meta.stackFillRatio * 100))}%` }}
                  />
                </div>
              )}
            </div>
          </button>

          <button
            type="button"
            data-testid={`list-pin-btn-${slot.itemId}`}
            aria-pressed={isPinned}
            aria-label={isPinned ? `Unpin ${def.name}` : `Pin ${def.name}`}
            onClick={() => handleTogglePin(slot.itemId)}
            className={`w-7 h-7 rounded-[6px] border flex items-center justify-center shrink-0 cursor-pointer transition-colors ${
              isPinned
                ? 'bg-[#362207] border-[#f5b942] text-[#fde68a]'
                : 'bg-[#061224] border-[#213e60] text-[#5e83a8] hover:border-[#f5b942]/70 hover:text-[#fde68a]'
            }`}
          >
            <Star className="w-3 h-3" fill={isPinned ? 'currentColor' : 'none'} />
          </button>
        </div>
      );
    }

    // Compact Grid Tile with Rarity Rim, Corner Disambiguation Badge, Pin Star & Stack Fullness Bar
    return (
      <button
        key={slot.fishInstanceId ?? slot.rodInstanceId ?? `${slot.itemId}-${slotIdx}`}
        type="button"
        data-testid={
          slot.fishInstanceId
            ? `backpack-fish-${slot.fishInstanceId}`
            : `backpack-slot-${slot.itemId}`
        }
        aria-label={`${def.name} (${meta.roleLabel})`}
        title={`${def.name} — ${meta.roleLabel}`}
        onClick={handleSlotClick}
        className={`relative h-[60px] sm:h-[66px] w-full min-w-0 rounded-[8px] border flex items-center justify-center p-1.5 cursor-pointer transition-[border-color,background-color,transform] active:scale-[0.97] overflow-hidden select-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#38bdf8] ${
          isEquippedBait
            ? 'bg-[#0b2e2e] border-[#34d399]'
            : isSelected
              ? 'bg-[#0c3559] border-[#38bdf8] shadow-[0_0_10px_rgba(56,189,248,0.28)]'
              : `bg-[#091529]/90 ${meta.rarityTheme.borderClass} hover:border-[#38bdf8] hover:bg-[#0d203d]`
        }`}
      >
        <img
          src={getItemIconUrl(slot.itemId)}
          alt={def.name}
          className="w-8 h-8 sm:w-9 sm:h-9 object-contain pixelated shrink-0"
          style={isFish ? { transform: `scale(${fishScale})` } : undefined}
          referrerPolicy="no-referrer"
        />

        {isPondRodItemId(slot.itemId) && (() => {
          const rodLv = Math.max(1, Math.min(10, slot.rodLevel ?? 1));
          const rodMk = Math.max(1, Math.min(5, slot.rodUpgradeRank ?? 1)) as RodMkRank;
          const roman = ['I', 'II', 'III', 'IV', 'V'][rodMk - 1] ?? 'I';
          const ready = isRodUpgradeReady(rodLv, rodMk);
          return (
            <>
              <span
                className={`pointer-events-none absolute bottom-0.5 left-0.5 px-1 rounded-[2px] text-[7px] font-mono-num font-black leading-tight border ${
                  rodMk >= 5
                    ? 'bg-[#3b2905]/95 text-[#fde047] border-[#facc15]/80'
                    : 'bg-[#081224]/92 text-[#7dd3fc] border-[#38bdf8]/55'
                }`}
              >
                Mk {roman}
              </span>
              {ready && (
                <span
                  title="Masterwork Upgrade Ready at Fishing Station!"
                  className="pointer-events-none absolute top-0.5 left-0.5 w-2 h-2 rounded-full bg-[#34d399] border border-[#052e16] animate-pulse shadow-[0_0_6px_rgba(52,211,153,0.9)]"
                />
              )}
            </>
          );
        })()}

        {/* Top-Left: Hotbar #badge */}
        {assignedSlotNum !== null && (
          <span
            data-testid={`backpack-slot-hotbar-badge-${slot.itemId}`}
            className="absolute top-0.5 left-0.5 px-1 rounded-[3px] bg-[#064e3b]/95 border border-[#34d399]/75 text-[8px] font-mono-num font-bold text-[#a7f3d0] leading-tight"
          >
            #{assignedSlotNum}
          </span>
        )}

        {/* Top-Right: Pin Star &/or Disambiguation Tag (BG, SEED, USE, LOCK, MACH, etc.) */}
        {(isPinned || meta.gridTag) && (
          <div className="absolute top-0.5 right-0.5 flex items-center gap-0.5 pointer-events-none">
            {isPinned && (
              <span
                data-testid={`backpack-slot-pin-${slot.itemId}`}
                className="w-3.5 h-3.5 rounded-[3px] bg-[#362207]/95 border border-[#f5b942]/80 flex items-center justify-center text-[#fde68a]"
              >
                <Star className="w-2 h-2" fill="currentColor" />
              </span>
            )}
            {meta.gridTag && (
              <span
                data-testid={`backpack-slot-tag-${slot.itemId}`}
                className={`px-1 rounded-[3px] border text-[7px] font-bold leading-tight ${meta.gridTag.badgeClass}`}
              >
                {meta.gridTag.code}
              </span>
            )}
          </div>
        )}

        {/* Fish Size + Weight Strip */}
        {isFish && fishWeightStr && fishSizeBadge && (
          <span
            data-testid={`fish-slot-weight-${slot.fishInstanceId ?? slot.itemId}`}
            className="absolute bottom-0.5 inset-x-0.5 flex items-center justify-center gap-0.5 px-0.5 rounded-[2px] bg-[#040c18]/88 text-[8px] font-mono-num font-bold leading-tight"
          >
            <span
              data-testid={`fish-slot-size-${slot.fishInstanceId ?? slot.itemId}`}
              className={`px-0.5 rounded-[2px] border text-[7px] font-bold leading-none ${fishSizeBadge.badgeClass}`}
            >
              {fishSizeBadge.code}
            </span>
            <span className="text-[#6ee7b7] truncate">{fishWeightStr}</span>
          </span>
        )}

        {/* Stack Quantity Pill */}
        {isStackable && (
          <span
            data-testid={`backpack-slot-qty-${slot.itemId}`}
            className="absolute bottom-1 right-1 px-1 rounded-[3px] bg-[#040c18]/90 text-[9px] font-mono-num font-bold text-[#ecf6ff] leading-tight"
          >
            {formatHudNumber(slot.qty)}
          </span>
        )}

        {/* Visual Stack Fullness Bar (2px recessed bottom hairline) */}
        {meta.stackFillRatio !== null && (
          <div
            data-testid={`backpack-slot-fillbar-${slot.itemId}`}
            aria-hidden="true"
            className="absolute bottom-0 inset-x-0 h-[2.5px] bg-[#040c18]/90 pointer-events-none"
          >
            <div
              className={`h-full ${getStackBarFillClass(meta.stackFillRatio)}`}
              style={{ width: `${Math.max(6, Math.round(meta.stackFillRatio * 100))}%` }}
            />
          </div>
        )}

        {/* Durability Hairline for damaged unstackable items */}
        {meta.stackFillRatio === null && meta.durabilityRatio !== null && meta.durabilityRatio < 1 && (
          <div
            aria-hidden="true"
            className="absolute bottom-0 inset-x-0 h-[2.5px] bg-[#040c18]/90 pointer-events-none"
          >
            <div
              className={`h-full ${getDurabilityBarClass(meta.durabilityRatio)}`}
              style={{ width: `${Math.max(6, Math.round(meta.durabilityRatio * 100))}%` }}
            />
          </div>
        )}
      </button>
    );
  };

  // Active Stage for Backpack (Compartments + Management Bar + Collapsible Shelves / Grid / List)
  const renderBackpackStage = () => {
    const categoryFiltered = filterBackpackSlotsByCategory(inventory, 'all');
    const trimmedQuery = searchQuery.trim();
    const searchFiltered = trimmedQuery
      ? categoryFiltered.filter((s) => matchesInventorySearch(s, trimmedQuery, gameConfig))
      : categoryFiltered;
    const sortedSlots = sortBackpackSlots(searchFiltered, {
      sortMode: effectiveBackpackSort,
      pinnedIds: pinnedItemIds,
      gameConfig,
    });

    const useCollapsibleShelves =
      effectiveBackpackSort === 'smart' &&
      trimmedQuery.length === 0;

    const shelves = useCollapsibleShelves
      ? groupBackpackSlotsIntoShelves(sortedSlots, pinnedItemIds)
      : [];

    const emptyBagCount =
      trimmedQuery.length === 0 && uiPrefs.viewMode === 'grid'
        ? Math.max(0, effectiveMaxInventorySlots - sortedSlots.length)
        : 0;

    const totalFlatGridCells =
      trimmedQuery.length === 0
        ? Math.max(effectiveMaxInventorySlots, sortedSlots.length)
        : Math.max(
            invLayout.backpackCols * 2,
            Math.ceil(Math.max(1, sortedSlots.length) / invLayout.backpackCols) *
              invLayout.backpackCols
          );

    return (
      <div className="flex-1 min-h-0 flex flex-col gap-1.5 overflow-hidden">
        {/* Scrollable Primary Inventory Stage in Internal Foggy Glass Container */}
        <InternalFoggyGlassContainer
          theme="cyan"
          testId="backpack-internal-container"
          className="flex-1 min-h-0 p-1.5"
        >
          <div className="flex-1 min-h-0 overflow-y-auto pr-1">
          {trimmedQuery.length > 0 && sortedSlots.length === 0 ? (
            <div
              data-testid="backpack-search-empty"
              className="h-full min-h-[140px] rounded-[9px] border border-[#24456b]/70 bg-[#061020]/70 flex flex-col items-center justify-center gap-2 p-4 text-center"
            >
              <span className="text-xs font-bold text-[#96b7d8]">
                No items matching &ldquo;{trimmedQuery}&rdquo;
              </span>
              <button
                type="button"
                onClick={() => {
                  setSearchQuery('');
                  setSearchOpen(false);
                }}
                className="px-2.5 py-1 rounded-[6px] border border-[#38bdf8]/70 bg-[#0b2748] hover:bg-[#133b68] text-[10px] font-bold text-[#bae6fd] cursor-pointer"
              >
                Clear Search
              </button>
            </div>
          ) : sortedSlots.length === 0 && uiPrefs.viewMode === 'list' ? (
            <div className="h-full min-h-[140px] rounded-[9px] border border-[#24456b]/70 bg-[#061020]/70 flex flex-col items-center justify-center gap-1 p-4 text-center">
              <span className="text-xs font-bold text-[#96b7d8]">Your Backpack is empty</span>
              <span className="text-[10px] text-[#6c92b8]">
                Mine blocks, harvest crops, or visit the Gem Store to fill your bag.
              </span>
            </div>
          ) : useCollapsibleShelves ? (
            <div
              data-testid={uiPrefs.viewMode === 'list' ? 'backpack-list' : 'backpack-grid'}
              className="flex flex-col gap-2 pb-1"
            >
              {shelves.map((shelf) => {
                const isCollapsed = Boolean(collapsedShelves[shelf.id]);
                const isPinnedShelf = shelf.id === 'pinned';
                return (
                  <section
                    key={shelf.id}
                    data-testid={`backpack-shelf-${shelf.id}`}
                    className="flex flex-col gap-1.5"
                  >
                    <button
                      type="button"
                      data-testid={`backpack-shelf-toggle-${shelf.id}`}
                      aria-expanded={!isCollapsed}
                      onClick={() => toggleShelfCollapsed(shelf.id)}
                      className={`w-full min-h-[26px] px-2 py-0.5 rounded-[6px] border flex items-center justify-between gap-2 text-[9.5px] font-bold uppercase tracking-wider cursor-pointer transition-colors ${
                        isPinnedShelf
                          ? 'bg-[#2b1a06]/85 border-[#f5b942]/65 text-[#fde68a] hover:border-[#f5b942]'
                          : 'bg-[#071529]/90 border-[#213e60] text-[#8cb4dc] hover:border-[#38bdf8]/70 hover:text-[#ecf6ff]'
                      }`}
                    >
                      <span className="inline-flex items-center gap-1.5 min-w-0">
                        {isCollapsed ? (
                          <ChevronRight className="w-3 h-3 shrink-0" />
                        ) : (
                          <ChevronDown className="w-3 h-3 shrink-0" />
                        )}
                        {isPinnedShelf && (
                          <Star className="w-3 h-3 text-[#f5b942] shrink-0" fill="currentColor" />
                        )}
                        <span className="truncate">{shelf.label}</span>
                      </span>
                      <span className="px-1.5 py-0.2 rounded-[4px] bg-[#040c18]/80 font-mono-num text-[9px] text-[#7dd3fc] shrink-0">
                        {shelf.slots.length}
                      </span>
                    </button>

                    <AnimatedAccordion open={!isCollapsed}>
                      {uiPrefs.viewMode === 'list' ? (
                        <div className="flex flex-col gap-1">
                          {shelf.slots.map((slot, idx) =>
                            renderBackpackSlotItem(slot, idx, 'list')
                          )}
                        </div>
                      ) : (
                        <div className={`grid ${invLayout.backpackGridClass} content-start`}>
                          {shelf.slots.map((slot, idx) =>
                            renderBackpackSlotItem(slot, idx, 'grid')
                          )}
                        </div>
                      )}
                    </AnimatedAccordion>
                  </section>
                );
              })}

              {/* Remaining Empty Capacity Slots in All + Grid Mode */}
              {emptyBagCount > 0 && (
                <section className="flex flex-col gap-1.5">
                  {shelves.length > 0 && (
                    <div className="px-2 py-0.5 rounded-[6px] bg-[#050e1c]/80 border border-[#1a3252]/70 flex items-center justify-between text-[9px] font-bold uppercase tracking-wider text-[#6285aa]">
                      <span>Open Capacity</span>
                      <span className="font-mono-num">{emptyBagCount} free</span>
                    </div>
                  )}
                  <div className={`grid ${invLayout.backpackGridClass} content-start`}>
                    {Array.from({ length: emptyBagCount }, (_, emptyIdx) => (
                      <div
                        key={`empty-slot-${emptyIdx}`}
                        data-testid={`backpack-empty-slot-${sortedSlots.length + emptyIdx}`}
                        aria-hidden="true"
                        className="alteria-empty-slot h-[60px] sm:h-[66px] w-full"
                      />
                    ))}
                  </div>
                </section>
              )}
            </div>
          ) : uiPrefs.viewMode === 'list' ? (
            <div data-testid="backpack-list" className="flex flex-col gap-1 pb-1">
              {sortedSlots.map((slot, idx) => renderBackpackSlotItem(slot, idx, 'list'))}
            </div>
          ) : (
            <div
              data-testid="backpack-grid"
              className={`grid ${invLayout.backpackGridClass} content-start pb-1`}
            >
              {Array.from({ length: totalFlatGridCells }, (_, slotIdx) => {
                const slot = sortedSlots[slotIdx] ?? null;
                if (!slot) {
                  return (
                    <div
                      key={`empty-slot-${slotIdx}`}
                      data-testid={`backpack-empty-slot-${slotIdx}`}
                      aria-hidden="true"
                      className="alteria-empty-slot h-[60px] sm:h-[66px] w-full"
                    />
                  );
                }
                return renderBackpackSlotItem(slot, slotIdx, 'grid');
              })}
            </div>
          )}
          </div>
        </InternalFoggyGlassContainer>
      </div>
    );
  };

  // Active Stage for Wardrobe (Side-by-Side Worn Set + Gear Vault in Wide Landscape; Alternating in Short/Portrait)
  const renderWardrobeStage = (sideBySideMode = false) => {
    const visibleWardrobeGroups = WARDROBE_GROUP_SPECS.filter(
      (g) => g.id !== 'bait' || rodEquippedInHand || activeAssortment === 'bait'
    );

    const baseWardrobe = filterWardrobeVaultSlots(inventory, {
      group: wardrobeGroup,
      socketFilter: activeAssortment,
    });
    const trimmedQuery = searchQuery.trim();
    const searchFilteredWardrobe = trimmedQuery
      ? baseWardrobe.filter((s) => matchesInventorySearch(s, trimmedQuery, gameConfig))
      : baseWardrobe;
    const filteredWardrobe = sortWardrobeSlots(searchFilteredWardrobe, {
      sortMode: effectiveWardrobeSort,
      equipped,
      pinnedIds: pinnedItemIds,
    });

    const equippedInFilteredSocketId = activeAssortment ? equipped[activeAssortment] : undefined;
    const equippedInFilteredSocketDef = equippedInFilteredSocketId
      ? getItemDef(equippedInFilteredSocketId)
      : undefined;

    // Count duplicates so two or more items of the same kind receive distinct #1, #2 labels
    const itemTotals = new Map<number, number>();
    for (const s of filteredWardrobe) {
      itemTotals.set(s.itemId, (itemTotals.get(s.itemId) ?? 0) + 1);
    }
    const itemSeen = new Map<number, number>();

    const totalWardrobeGridSlots =
      trimmedQuery.length > 0 ||
      activeAssortment === 'bait' ||
      wardrobeGroup !== 'all' ||
      activeAssortment !== null
        ? Math.max(
            invLayout.wardrobeCols * 2,
            Math.ceil(Math.max(1, filteredWardrobe.length) / invLayout.wardrobeCols) *
              invLayout.wardrobeCols
          )
        : Math.max(MAX_WARDROBE_SLOTS, filteredWardrobe.length);

    const handleSocketSelect = (slotKey: WardrobeCategoryKey, equippedId?: number) => {
      const targetGroup = getWardrobeGroupForSocket(slotKey);
      setWardrobeAssortmentSlot(slotKey);
      setWardrobeGroup(targetGroup);
      if (equippedId) {
        const matchingSlot = inventory.find((s) => s.qty > 0 && s.itemId === equippedId);
        setSelectedInvSlotKey({
          itemId: equippedId,
          rodInstanceId: matchingSlot?.rodInstanceId,
          fishInstanceId: matchingSlot?.fishInstanceId,
        });
      } else {
        const firstCandidate = filterWardrobeVaultSlots(inventory, {
          group: targetGroup,
          socketFilter: slotKey,
        })[0];
        setSelectedInvSlotKey(
          firstCandidate
            ? {
                itemId: firstCandidate.itemId,
                rodInstanceId: firstCandidate.rodInstanceId,
                fishInstanceId: firstCandidate.fishInstanceId,
              }
            : null
        );
      }
      if (!sideBySideMode) {
        setWardrobeSubViewDir(1);
        setWardrobeSubView('vault');
        soundEngine.uiTabSlide(1);
      }
    };

    const wornSetNode = (
      <WardrobeWornSetView
        equipped={equipped}
        activeAssortmentSlot={activeAssortment}
        socketOwnedCounts={socketOwnedCounts}
        isPortrait={isPortrait}
        compact={sideBySideMode}
        onSelectEmptySlot={(slotKey) => handleSocketSelect(slotKey, undefined)}
        onSelectSocket={(slotKey, equippedId) => handleSocketSelect(slotKey, equippedId)}
        onUnequipSlot={(slotKey, itemId) => {
          onEquipWearable(itemId);
          if (slotKey === 'hand') {
            setWardrobeAssortmentSlot(null);
          }
        }}
      />
    );

    const gearVaultNode = (
      <div className="flex-1 min-h-0 flex flex-col gap-1.5 overflow-hidden">
        {/* Active Socket / Category Context Bar */}
        <div className="hud-subpanel px-2 py-1.5 flex flex-col gap-1.5 shrink-0">
          <div className="flex items-center justify-between gap-2 flex-wrap">
            <div className="flex items-center gap-1.5 min-w-0">
              {!sideBySideMode && (
                <button
                  type="button"
                  data-testid="wardrobe-assortment-back-btn"
                  onClick={() => {
                    setWardrobeAssortmentSlot(null);
                    setWardrobeSubViewDir(-1);
                    setWardrobeSubView('worn_set');
                    soundEngine.uiTabSlide(-1);
                  }}
                  className="min-h-[30px] px-2 py-0.5 rounded-[6px] border border-[#38bdf8]/75 bg-[#0b2748] hover:bg-[#133b68] text-[10px] font-bold text-[#bae6fd] cursor-pointer shrink-0 whitespace-nowrap"
                >
                  ← Worn Set
                </button>
              )}

              <span className="text-[10px] font-bold text-[#ecf6ff] truncate">
                {activeAssortment === 'bait'
                  ? 'Acceptable Baits · Tap to inspect · Double-tap to Equip'
                  : activeAssortment
                    ? `${SOCKET_LABELS[activeAssortment]} Socket Gear (${filteredWardrobe.length})`
                    : 'Gear Vault · Tap to inspect · Double-tap to Equip'}
              </span>
            </div>

            <div className="flex items-center gap-1.5 shrink-0">
              {activeAssortment && equippedInFilteredSocketId && equippedInFilteredSocketDef && (
                <button
                  type="button"
                  data-testid="wardrobe-socket-banner-unequip-btn"
                  onClick={() => onEquipWearable(equippedInFilteredSocketId)}
                  className="min-h-[28px] px-2 py-0.5 rounded-[6px] border border-[#f5b942]/80 bg-[#3b2506]/90 hover:bg-[#523409] text-[9.5px] font-bold text-[#fde68a] cursor-pointer whitespace-nowrap"
                >
                  Unequip {equippedInFilteredSocketDef.name}
                </button>
              )}

              {activeAssortment && (
                <button
                  type="button"
                  data-testid="wardrobe-clear-socket-filter-btn"
                  onClick={() => {
                    setWardrobeAssortmentSlot(null);
                    setWardrobeGroup('all');
                  }}
                  className="min-h-[28px] px-2 py-0.5 rounded-[6px] border border-[#2c537e] bg-[#081529] hover:border-[#38bdf8] text-[9.5px] font-bold text-[#96b7d8] hover:text-[#ecf6ff] cursor-pointer whitespace-nowrap"
                >
                  All Sockets
                </button>
              )}
            </div>
          </div>

          {/* Wardrobe Category Filter Pills inside Vault */}
          <div
            data-testid="wardrobe-category-tabs"
            className="flex items-center gap-1 overflow-x-auto no-scrollbar"
          >
            {visibleWardrobeGroups.map((grp) => {
              const isActive =
                activeAssortment === 'bait'
                  ? grp.id === 'bait'
                  : !activeAssortment && wardrobeGroup === grp.id;
              return (
                <button
                  key={grp.id}
                  type="button"
                  data-testid={`wardrobe-cat-${grp.id}`}
                  aria-pressed={isActive}
                  onClick={() => {
                    if (grp.id === 'bait') {
                      setWardrobeAssortmentSlot('bait');
                      setWardrobeGroup('bait');
                    } else {
                      setWardrobeAssortmentSlot(null);
                      setWardrobeGroup(grp.id);
                    }
                  }}
                  className={`min-h-[28px] px-2 py-0.5 rounded-[6px] border text-[9.5px] font-bold cursor-pointer transition-colors inline-flex items-center gap-1 shrink-0 whitespace-nowrap ${
                    isActive
                      ? 'bg-[#0c3559] border-[#38bdf8] text-[#ecf6ff]'
                      : 'bg-[#071224] border-[#24456b] text-[#96b7d8] hover:border-[#38bdf8]/60 hover:text-[#ecf6ff]'
                  }`}
                >
                  <span>{grp.shortLabel}</span>
                  <span className="px-1 rounded-[3px] bg-[#040b16] font-mono-num text-[8.5px] text-[#7dd3fc]">
                    {wardrobeGroupCounts[grp.id]}
                  </span>
                </button>
              );
            })}
          </div>
        </div>


        {/* Scrollable Gear Vault Grid or List */}
        <div className="flex-1 min-h-0 overflow-y-auto pr-1">
          {filteredWardrobe.length === 0 ? (
            <div className="py-6 px-3 rounded-[9px] border border-[#24456b]/70 bg-[#061020]/70 text-center flex flex-col items-center justify-center gap-2">
              <span className="text-[11px] font-bold text-[#96b7d8]">
                {trimmedQuery.length > 0
                  ? `No gear matching "${trimmedQuery}"`
                  : activeAssortment === 'bait'
                    ? 'No Baits or Lures in inventory. Buy Bait in the Gem Store or Farm!'
                    : activeAssortment
                      ? `No owned gear for the ${SOCKET_LABELS[activeAssortment]} socket yet.`
                      : 'No wearables or hand tools in this category yet.'}
              </span>
              {trimmedQuery.length > 0 ? (
                <button
                  type="button"
                  onClick={() => {
                    setSearchQuery('');
                    setSearchOpen(false);
                  }}
                  className="px-2.5 py-1 rounded-[6px] border border-[#38bdf8]/70 bg-[#0b2748] text-[10px] font-bold text-[#bae6fd] cursor-pointer"
                >
                  Clear Search
                </button>
              ) : (
                activeAssortment && (
                  <button
                    type="button"
                    onClick={() => {
                      setWardrobeAssortmentSlot(null);
                      setWardrobeGroup('all');
                    }}
                    className="px-2.5 py-1 rounded-[6px] border border-[#38bdf8]/70 bg-[#0b2748] text-[10px] font-bold text-[#bae6fd] cursor-pointer"
                  >
                    Show All Wardrobe Gear
                  </button>
                )
              )}
            </div>
          ) : uiPrefs.viewMode === 'list' ? (
            <div
              data-testid={
                activeAssortment === 'bait' ? 'wardrobe-bait-assortment-grid' : 'wardrobe-grid'
              }
              className="flex flex-col gap-1 pb-1"
            >
              {filteredWardrobe.map((slot, slotIdx) => {
                const def = getItemDef(slot.itemId);
                if (!def) return null;
                const meta = resolveInventoryItemMeta(slot, gameConfig);
                const dupTotal = itemTotals.get(slot.itemId) ?? 1;
                const dupIndex = (itemSeen.get(slot.itemId) ?? 0) + 1;
                itemSeen.set(slot.itemId, dupIndex);
                const slotUniqueKey =
                  slot.rodInstanceId ?? `wardrobe-${slot.itemId}-${dupIndex}`;
                const slotCategory = normalizeWardrobeSocket(getWardrobeSlotForItem(slot.itemId));
                const isEquippedWearable = Boolean(
                  slotCategory && equipped[slotCategory] === slot.itemId
                );
                const isSelectedWardrobeSlot = Boolean(
                  activeSelectedSlot &&
                    ((slot.rodInstanceId &&
                      activeSelectedSlot.rodInstanceId === slot.rodInstanceId) ||
                      (!slot.rodInstanceId && activeSelectedSlot.itemId === slot.itemId))
                );
                const isPinned = pinnedSet.has(slot.itemId);
                const isRod = isFishingRodItem(slot.itemId);
                const rodHandlingLv = isRod
                  ? clampRodHandlingQuality(slot.rodHandlingQuality ?? 1)
                  : null;
                const itemDisplayLabel =
                  dupTotal > 1 ? `${def.name} #${dupIndex}` : def.name;

                return (
                  <div
                    key={slot.rodInstanceId ?? `${slot.itemId}-${slotIdx}`}
                    className={`rounded-[8px] border flex items-center gap-2 px-2 py-1.5 transition-colors overflow-hidden ${
                      isSelectedWardrobeSlot
                        ? 'bg-[#0c3559] border-[#38bdf8] shadow-[0_0_10px_rgba(56,189,248,0.24)]'
                        : isEquippedWearable
                          ? 'bg-[#052e16]/85 border-[#34d399]'
                          : `bg-[#081529]/92 ${meta.rarityTheme.borderClass} hover:border-[#38bdf8]`
                    }`}
                  >
                    <button
                      type="button"
                      data-testid={`wardrobe-slot-${slot.itemId}${
                        dupTotal > 1 ? `-${dupIndex}` : ''
                      }`}
                      aria-label={itemDisplayLabel}
                      onClick={() => {
                        const tapRes = resolveSlotTapIntent(
                          lastSlotTap,
                          slotUniqueKey,
                          Date.now()
                        );
                        setLastSlotTap(tapRes.nextTap);
                        setSelectedInvSlotKey({
                          itemId: slot.itemId,
                          rodInstanceId: slot.rodInstanceId,
                          fishInstanceId: slot.fishInstanceId,
                        });
                        if (tapRes.intent === 'quick_action') {
                          onEquipWearable(slot.itemId);
                        }
                      }}
                      className="flex-1 min-w-0 flex items-center gap-2.5 text-left cursor-pointer select-none"
                    >
                      <div
                        className={`w-9 h-9 rounded-[7px] border flex items-center justify-center shrink-0 ${meta.rarityTheme.pedestalClass}`}
                      >
                        <img
                          src={getItemIconUrl(slot.itemId)}
                          alt={itemDisplayLabel}
                          className="w-6 h-6 pixelated object-contain"
                          referrerPolicy="no-referrer"
                        />
                      </div>

                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-1.5 min-w-0">
                          <span
                            data-testid={`wardrobe-item-label-${slot.itemId}${
                              dupTotal > 1 ? `-${dupIndex}` : ''
                            }`}
                            className="text-[11px] font-bold text-[#ecf6ff] truncate"
                          >
                            {itemDisplayLabel}
                          </span>
                          {isEquippedWearable && (
                            <span className="px-1 rounded-[3px] bg-[#042f1e] border border-[#34d399]/75 text-[7.5px] font-bold uppercase text-[#6ee7b7] shrink-0">
                              On
                            </span>
                          )}
                          {isRod && rodHandlingLv && (
                            <span className="px-1 rounded-[3px] bg-[#040c18] border border-[#f5b942]/70 text-[8px] font-mono-num font-bold text-[#fde68a] shrink-0">
                              Lv{rodHandlingLv}
                            </span>
                          )}
                        </div>
                        <div className="text-[9.5px] text-[#96b7d8] truncate">
                          <span className={`font-semibold ${meta.rarityTheme.textClass}`}>
                            {meta.roleLabel}
                          </span>
                          {' · '}
                          <span>{meta.shortSubtitle}</span>
                        </div>
                      </div>
                    </button>

                    <button
                      type="button"
                      aria-pressed={isPinned}
                      aria-label={isPinned ? `Unpin ${def.name}` : `Pin ${def.name}`}
                      onClick={() => handleTogglePin(slot.itemId)}
                      className={`w-7 h-7 rounded-[6px] border flex items-center justify-center shrink-0 cursor-pointer transition-colors ${
                        isPinned
                          ? 'bg-[#362207] border-[#f5b942] text-[#fde68a]'
                          : 'bg-[#061224] border-[#213e60] text-[#5e83a8] hover:text-[#fde68a]'
                      }`}
                    >
                      <Star className="w-3 h-3" fill={isPinned ? 'currentColor' : 'none'} />
                    </button>
                  </div>
                );
              })}
            </div>
          ) : (
            <div
              data-testid={
                activeAssortment === 'bait' ? 'wardrobe-bait-assortment-grid' : 'wardrobe-grid'
              }
              className={`grid ${invLayout.wardrobeGridClass} content-start pb-1`}
            >
              {Array.from({ length: totalWardrobeGridSlots }, (_, slotIdx) => {
                const slot = filteredWardrobe[slotIdx] ?? null;
                if (!slot) {
                  return (
                    <div
                      key={`wardrobe-empty-slot-${slotIdx}`}
                      data-testid={`wardrobe-empty-slot-${slotIdx}`}
                      aria-hidden="true"
                      className="alteria-empty-slot h-[66px] sm:h-[74px] w-full"
                    />
                  );
                }
                const def = getItemDef(slot.itemId);
                if (!def) return null;
                const meta = resolveInventoryItemMeta(slot, gameConfig);
                const dupTotal = itemTotals.get(slot.itemId) ?? 1;
                const dupIndex = (itemSeen.get(slot.itemId) ?? 0) + 1;
                itemSeen.set(slot.itemId, dupIndex);

                const slotUniqueKey =
                  slot.rodInstanceId ?? `wardrobe-${slot.itemId}-${dupIndex}`;
                const slotCategory = normalizeWardrobeSocket(getWardrobeSlotForItem(slot.itemId));
                const isEquippedWearable = Boolean(
                  slotCategory && equipped[slotCategory] === slot.itemId
                );
                const isSelectedWardrobeSlot = Boolean(
                  activeSelectedSlot &&
                    ((slot.rodInstanceId &&
                      activeSelectedSlot.rodInstanceId === slot.rodInstanceId) ||
                      (!slot.rodInstanceId && activeSelectedSlot.itemId === slot.itemId))
                );
                const isPinned = pinnedSet.has(slot.itemId);
                const isStackable = (def.stackLimit ?? 1) > 1;
                const isRod = isFishingRodItem(slot.itemId);
                const rodHandlingLv = isRod
                  ? clampRodHandlingQuality(slot.rodHandlingQuality ?? 1)
                  : null;
                const itemDisplayLabel =
                  dupTotal > 1 ? `${def.name} #${dupIndex}` : def.name;

                return (
                  <button
                    key={slot.rodInstanceId ?? `${slot.itemId}-${slotIdx}`}
                    type="button"
                    data-testid={`wardrobe-slot-${slot.itemId}${
                      dupTotal > 1 ? `-${dupIndex}` : ''
                    }`}
                    aria-label={itemDisplayLabel}
                    title={
                      isRod && rodHandlingLv
                        ? `${itemDisplayLabel} (Handling Lv ${rodHandlingLv}/5) — Tap to inspect · Double-tap to equip`
                        : `${itemDisplayLabel} (${meta.roleLabel}) — Tap to inspect · Double-tap to equip`
                    }
                    onClick={() => {
                      const tapRes = resolveSlotTapIntent(
                        lastSlotTap,
                        slotUniqueKey,
                        Date.now()
                      );
                      setLastSlotTap(tapRes.nextTap);
                      setSelectedInvSlotKey({
                        itemId: slot.itemId,
                        rodInstanceId: slot.rodInstanceId,
                        fishInstanceId: slot.fishInstanceId,
                      });

                      if (tapRes.intent === 'quick_action') {
                        onEquipWearable(slot.itemId);
                      }
                    }}
                    className={`pixel-slot relative h-[66px] sm:h-[74px] w-full min-w-0 rounded-[7px] border flex flex-col items-center justify-between px-1 py-1 cursor-pointer transition-colors overflow-hidden select-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#38bdf8] ${
                      isSelectedWardrobeSlot
                        ? 'alteria-slot-active-cyan'
                        : isEquippedWearable
                          ? 'alteria-slot-equipped'
                          : `${meta.rarityTheme.borderClass} hover:border-[#38bdf8]`
                    }`}
                  >
                    {dupTotal > 1 && (
                      <span
                        data-testid={`wardrobe-dup-badge-${slot.itemId}-${dupIndex}`}
                        className="absolute top-0.5 left-0.5 px-1 rounded-[3px] bg-[#040c18]/90 border border-[#38bdf8]/65 text-[8px] font-mono-num font-bold text-[#7dd3fc] leading-tight"
                      >
                        #{dupIndex}
                      </span>
                    )}
                    {isEquippedWearable && dupTotal <= 1 && (
                      <span className="absolute top-0.5 left-0.5 px-1 rounded-[3px] bg-[#042f1e]/95 border border-[#34d399]/70 text-[7px] font-bold uppercase text-[#6ee7b7] leading-tight">
                        On
                      </span>
                    )}
                    <div className="absolute top-0.5 right-0.5 flex items-center gap-0.5 pointer-events-none">
                      {isPinned && (
                        <span className="w-3.5 h-3.5 rounded-[3px] bg-[#362207]/95 border border-[#f5b942]/80 flex items-center justify-center text-[#fde68a]">
                          <Star className="w-2 h-2" fill="currentColor" />
                        </span>
                      )}
                      {isRod && rodHandlingLv ? (
                        <span className="px-1 rounded-[3px] bg-[#040c18]/90 border border-[#f5b942]/65 text-[8px] font-mono-num font-bold text-[#fde68a] leading-tight">
                          Lv{rodHandlingLv}
                        </span>
                      ) : !isRod && isStackable && slot.qty > 1 ? (
                        <span className="px-1 rounded-[3px] bg-[#040c18]/90 text-[8px] font-mono-num font-bold text-[#ecf6ff] leading-tight">
                          ×{formatHudNumber(slot.qty)}
                        </span>
                      ) : meta.gridTag ? (
                        <span
                          className={`px-1 rounded-[3px] border text-[7px] font-bold leading-tight ${meta.gridTag.badgeClass}`}
                        >
                          {meta.gridTag.code}
                        </span>
                      ) : null}
                    </div>
                    <div className="flex-1 flex items-center justify-center min-h-0">
                      <img
                        src={getItemIconUrl(slot.itemId)}
                        alt={itemDisplayLabel}
                        className="w-8 h-8 sm:w-9 sm:h-9 object-contain pixelated shrink-0"
                        referrerPolicy="no-referrer"
                      />
                    </div>
                    <span
                      data-testid={`wardrobe-item-label-${slot.itemId}${
                        dupTotal > 1 ? `-${dupIndex}` : ''
                      }`}
                      className="w-full text-center text-[8.5px] font-bold text-[#dceeff] leading-[1.1] line-clamp-2 break-words"
                    >
                      {itemDisplayLabel}
                    </span>
                    {meta.durabilityRatio !== null && meta.durabilityRatio < 1 && (
                      <div
                        aria-hidden="true"
                        className="absolute bottom-0 inset-x-0 h-[2.5px] bg-[#040c18]/90"
                      >
                        <div
                          className={`h-full ${getDurabilityBarClass(meta.durabilityRatio)}`}
                          style={{
                            width: `${Math.max(6, Math.round(meta.durabilityRatio * 100))}%`,
                          }}
                        />
                      </div>
                    )}
                  </button>
                );
              })}
            </div>
          )}
        </div>
      </div>
    );

    if (sideBySideMode) {
      return (
        <div
          key="wardrobe-side-by-side"
          data-testid="wardrobe-panel"
          data-wardrobe-layout="side-by-side"
          className={`flex-1 min-h-0 grid grid-cols-12 gap-2.5 overflow-hidden ${
            invViewDir < 0 ? 'hud-subview-enter-left' : 'hud-subview-enter-right'
          }`}
        >
          {/* Left Master Loadout + Live Item Passport */}
          <div className="col-span-5 min-h-0 flex flex-col gap-2 overflow-hidden">
            {wornSetNode}
            {renderPassport('panel')}
          </div>
          {/* Right Always-Visible Gear Vault */}
          <div className="col-span-7 min-h-0 flex flex-col overflow-hidden">
            {gearVaultNode}
          </div>
        </div>
      );
    }

    return (
      <div
        key="wardrobe-alternating"
        data-testid="wardrobe-panel"
        data-wardrobe-layout="alternating"
        className={`flex-1 min-h-0 flex flex-col gap-2 overflow-hidden ${
          invViewDir < 0 ? 'hud-subview-enter-left' : 'hud-subview-enter-right'
        }`}
      >
        {/* Alternating Subpanel Switcher Bar: [Worn Set Loadout] <-> [Gear Vault] */}
        <div
          data-testid="wardrobe-subview-bar"
          className="alteria-subcard-textured p-1 shrink-0"
        >
          <SlidingTabBar<WardrobeSubView>
            ariaLabel="Wardrobe Subviews"
            activeId={wardrobeSubView}
            onSelect={(nextView, dir) => {
              setWardrobeSubViewDir(dir >= 0 ? 1 : -1);
              setWardrobeSubView(nextView);
              if (nextView === 'worn_set') {
                setWardrobeAssortmentSlot(null);
              }
            }}
            className="w-full gap-1.5"
            tabClassName="flex-1 min-h-[34px] px-2.5 py-1 rounded-[6px] text-[10px] font-bold uppercase tracking-wider cursor-pointer whitespace-nowrap"
            inactiveTabClassName="bg-transparent text-[#96b7d8] hover:text-[#ecf6ff]"
            indicatorClassName={
              wardrobeSubView === 'worn_set'
                ? 'top-0 bottom-0 rounded-[6px] bg-[#064e3b]/85 border border-[#34d399]/80 shadow-[0_0_10px_rgba(52,211,153,0.28)]'
                : 'top-0 bottom-0 rounded-[6px] bg-[#78350f]/85 border border-[#f5b942]/85 shadow-[0_0_10px_rgba(245,185,66,0.28)]'
            }
            tabs={[
              {
                id: 'worn_set',
                testId: 'wardrobe-subview-worn-btn',
                icon: <Shirt className="w-3.5 h-3.5 shrink-0" />,
                label: `Worn Set (${equippedWornCount}/${activeWornCategories.length})`,
                accentClass: 'text-[#a7f3d0]',
              },
              {
                id: 'vault',
                testId: 'wardrobe-subview-vault-btn',
                icon: <Layers className="w-3.5 h-3.5 shrink-0" />,
                label: activeAssortment
                  ? `${SOCKET_LABELS[activeAssortment]} Vault (${filteredWardrobe.length})`
                  : `Gear Vault (${wardrobeSlotsUsed}/${MAX_WARDROBE_SLOTS})`,
                accentClass: 'text-[#fde68a]',
              },
            ]}
          />
        </div>

        {wardrobeSubView === 'worn_set' ? (
          <div
            key="wardrobe-subview-worn"
            className={`flex-1 min-h-0 flex flex-col justify-between gap-2 overflow-y-auto pr-0.5 ${
              wardrobeSubViewDir < 0 ? 'hud-subview-enter-left' : 'hud-subview-enter-right'
            }`}
          >
            {wornSetNode}

            {/* Quick Category Jump Bar */}
            <div className="hud-subpanel px-2 py-1.5 flex flex-col gap-1 shrink-0">
              {isPortrait && (
                <div className="flex items-center justify-between text-[9.5px] text-[#96b7d8]">
                  <span className="font-bold uppercase tracking-wider text-[#7dd3fc]">
                    Quick Browse Gear Vault
                  </span>
                  <span>Tap any socket above to filter</span>
                </div>
              )}
              <div className="flex items-center gap-1 overflow-x-auto no-scrollbar">
                {visibleWardrobeGroups.map((grp) => (
                  <button
                    key={grp.id}
                    type="button"
                    data-testid={`wardrobe-quick-group-${grp.id}`}
                    onClick={() => {
                      setWardrobeAssortmentSlot(grp.id === 'bait' ? 'bait' : null);
                      setWardrobeGroup(grp.id);
                      setWardrobeSubViewDir(1);
                      setWardrobeSubView('vault');
                      soundEngine.uiTabSlide(1);
                    }}
                    className="alteria-subcard-textured flex-1 min-h-[32px] px-2 py-0.5 hover:border-[#38bdf8] text-[10px] font-bold text-[#dceeff] cursor-pointer transition-colors inline-flex items-center justify-center gap-1 whitespace-nowrap"
                  >
                    <span>{grp.shortLabel}</span>
                    <span className="alteria-qty-tag px-1 font-mono-num text-[9px] text-[#7dd3fc]">
                      {wardrobeGroupCounts[grp.id]}
                    </span>
                  </button>
                ))}
              </div>
            </div>
          </div>
        ) : (
          <div
            key="wardrobe-subview-vault"
            className={`flex-1 min-h-0 flex flex-col overflow-hidden ${
              wardrobeSubViewDir < 0 ? 'hud-subview-enter-left' : 'hud-subview-enter-right'
            }`}
          >
            {gearVaultNode}
          </div>
        )}
      </div>
    );
  };

  const isPortraitSheet = invLayout.shellMode === 'portrait-sheet';
  const isCompactMode = visualDetent === 'compact';
  const appliedHeightPx =
    liveHeightPx !== null ? liveHeightPx : detentHeights[activeDetent];
  const isDraggingNow = liveHeightPx !== null;

  return (
    <div
      data-testid="backpack-modal-backdrop"
      onClick={(e) => {
        if (!exiting && e.target === e.currentTarget && !isCompactMode) {
          commitDetent('compact');
        }
      }}
      className={`fixed inset-0 z-40 flex flex-col justify-end items-center ${
        isPortraitSheet ? 'px-1' : 'px-2 sm:px-3'
      } transition-colors duration-200 ${
        exiting
          ? 'bg-transparent pointer-events-none'
          : isCompactMode
            ? 'bg-transparent pointer-events-none'
            : 'bg-[#020813]/38 pointer-events-auto'
      }`}
    >
      <div
        data-testid="backpack-drawer"
        data-orientation={isPortrait ? 'portrait' : 'landscape'}
        data-shell-mode={invLayout.shellMode}
        data-detent={visualDetent}
        onClick={(e) => e.stopPropagation()}
        style={{ height: `${appliedHeightPx}px` }}
        className={`pointer-events-auto relative ${invLayout.shellFrameClass} rounded-t-[14px] border-b-0 pixel-wood-box p-2.5 flex flex-col gap-1.5 text-[#ecf6ff] overflow-hidden shadow-[0_-10px_36px_rgba(0,0,0,0.68)] ${
          isDraggingNow ? 'transition-none' : 'transition-[height,transform,opacity] duration-200 ease-[cubic-bezier(0.22,1,0.36,1)]'
        } ${
          exiting ? 'translate-y-full opacity-0 pointer-events-none' : 'translate-y-0 opacity-100'
        }`}
      >
        <PixelCornerRivets accent={invView === 'wardrobe' ? 'gold' : 'cyan'} />

        {/* Interactive Growtopia / Pixel Worlds Drag Grip Handle (Drag up/down or tap to cycle Compact ↔ Expanded) */}
        <div
          role="slider"
          tabIndex={0}
          aria-label="Drag to resize inventory"
          aria-valuemin={0}
          aria-valuemax={2}
          aria-valuenow={visualDetent === 'expanded' ? 2 : 1}
          aria-valuetext={visualDetent === 'expanded' ? 'Expanded' : 'Compact Peek'}
          data-testid="inventory-drag-handle"
          onPointerDown={handleDragPointerDown}
          onPointerMove={handleDragPointerMove}
          onPointerUp={(e) => finishDragGesture(e, false)}
          onPointerCancel={(e) => finishDragGesture(e, true)}
          onKeyDown={(e) => {
            if (e.key === 'ArrowUp' || e.key === 'Enter' || e.key === ' ') {
              e.preventDefault();
              commitDetent(cycleInventoryDetentOnTap(activeDetent));
            } else if (e.key === 'ArrowDown' || e.key === 'Escape') {
              e.preventDefault();
              commitDetent(activeDetent === 'expanded' ? 'compact' : 'collapsed');
            }
          }}
          title={
            isCompactMode
              ? 'Drag up or tap to expand · Drag down to hide'
              : 'Drag down or tap to peek · Drag further down to hide'
          }
          className="-mx-2.5 -mt-2.5 px-4 pt-1.5 pb-1 flex items-center justify-center gap-2 shrink-0 touch-none select-none cursor-grab active:cursor-grabbing bg-[#050d1d]/92 hover:bg-[#091830]/95 border-b border-[#24456b]/70 transition-colors"
        >
          <ChevronUp
            className={`w-3 h-3 transition-transform ${
              invView === 'wardrobe' ? 'text-[#f5b942]/80' : 'text-[#38bdf8]/80'
            } ${isCompactMode ? '' : 'rotate-180'}`}
          />
          <span
            className={`block w-14 h-[5px] rounded-[2px] border transition-colors ${
              invView === 'wardrobe'
                ? 'bg-[#f5b942]/75 border-[#fde68a]/65 shadow-[0_0_8px_rgba(245,185,66,0.35)]'
                : 'bg-[#38bdf8]/80 border-[#bae6fd]/70 shadow-[0_0_8px_rgba(56,189,248,0.4)]'
            }`}
          />
          <span className="text-[9px] font-mono-num uppercase tracking-wider text-[#7ea6cc] hidden sm:inline">
            {isCompactMode ? 'Pull Up' : 'Expanded'}
          </span>
        </div>

        {/* Pinned Top Header Bar: Segmented Root Switcher (Backpack | Wardrobe) + Slot Capacity + Close */}
        <div className="pixel-wood-header -mx-2.5 px-2.5 py-1.5 flex items-center justify-between gap-2 flex-nowrap shrink-0">
          <div className="flex items-center gap-1.5 flex-wrap min-w-0 flex-1">
            {/* Segmented Root Switcher */}
            <div className="inline-flex items-center rounded-[8px] bg-[#061224]/90 p-0.5 border border-[#2c537e]">
              <SlidingTabBar<'backpack' | 'wardrobe'>
                ariaLabel="Inventory Layers"
                activeId={invView}
                onSelect={(next) => switchRootView(next)}
                tabClassName="min-h-[30px] px-2.5 py-0.5 rounded-[6px] text-[10px] font-bold cursor-pointer whitespace-nowrap"
                inactiveTabClassName="text-[#96b7d8] hover:text-[#ffffff]"
                indicatorClassName={
                  invView === 'wardrobe'
                    ? 'top-0 bottom-0 rounded-[6px] bg-[#d97706] shadow-[0_0_8px_rgba(245,185,66,0.35)]'
                    : 'top-0 bottom-0 rounded-[6px] bg-[#0284c7] shadow-[0_0_8px_rgba(56,189,248,0.35)]'
                }
                tabs={[
                  {
                    id: 'backpack',
                    testId: 'inventory-backpack-tab',
                    icon: <Backpack className="w-3.5 h-3.5 shrink-0" />,
                    label: 'Backpack',
                    accentClass: 'text-white',
                  },
                  {
                    id: 'wardrobe',
                    testId: 'inventory-wardrobe-toggle',
                    icon: <Shirt className="w-3.5 h-3.5 shrink-0" />,
                    label: 'Wardrobe',
                    accentClass: 'text-[#fffbeb]',
                  },
                ]}
              />
            </div>

            {role === 'admin' && (
              <button
                type="button"
                data-testid="backpack-admin-clear-btn"
                aria-label="Clear Inventory"
                onClick={() => setConfirmClearInv((prev) => !prev)}
                title={
                  invView === 'wardrobe'
                    ? 'Admin: Clear all items in Wardrobe'
                    : 'Admin: Clear all items in Backpack'
                }
                className="w-[28px] h-[28px] rounded-[7px] border-[1.5px] flex items-center justify-center shrink-0 cursor-pointer transition-[filter,transform] bg-gradient-to-b from-[#dc2626] to-[#991b1b] border-[#fca5a5]/85 text-[#ffe4e6] shadow-[inset_0_1px_0_rgba(254,226,226,0.4),0_2px_6px_rgba(127,29,29,0.5)] hover:brightness-110 active:scale-95"
              >
                <Trash2 className="w-3.5 h-3.5" />
              </button>
            )}
          </div>

          <div className="shrink-0">
            <WindowCloseButton
              size="sm"
              testId="backpack-close-btn"
              ariaLabel="Close Backpack"
              onClick={() => {
                setConfirmClearInv(false);
                setWardrobeAssortmentSlot(null);
                onClose();
              }}
            />
          </div>
        </div>

        {/* Orientation-Adaptive Workspace Body */}
        {invView === 'wardrobe' && invLayout.useSideBySideWardrobe ? (
          renderWardrobeStage(true)
        ) : invLayout.useSideBySideBackpack ? (
          <div
            key={`inv-stage-${invView}`}
            className={`flex-1 min-h-0 grid grid-cols-12 gap-2.5 overflow-hidden ${
              invViewDir < 0 ? 'hud-subview-enter-left' : 'hud-subview-enter-right'
            }`}
          >
            {/* Left Thumb Pane (3-Zone Item Passport) */}
            <div className="col-span-5 min-h-0 flex flex-col justify-between gap-2 overflow-hidden">
              {renderPassport('panel')}
            </div>

            {/* Right Thumb Stage */}
            <div className="col-span-7 min-h-0 flex flex-col overflow-hidden">
              {invView === 'backpack' ? renderBackpackStage() : renderWardrobeStage(false)}
            </div>
          </div>
        ) : (
          <div
            key={`inv-stage-${invView}`}
            className={`flex-1 min-h-0 flex flex-col gap-1.5 overflow-hidden ${
              invViewDir < 0 ? 'hud-subview-enter-left' : 'hud-subview-enter-right'
            }`}
          >
            {invView === 'backpack' ? renderBackpackStage() : renderWardrobeStage(false)}
            {(!isCompactMode || activeSelectedSlot) && renderCompactSelectionQuickBar()}
          </div>
        )}

        {/* Bottom Quick-Assign Toolbar Dock + Capacity Display */}
        {invView === 'backpack' ? (
          <div
            data-testid="inventory-bottom-quick-assign-dock"
            className="alteria-bottom-quick-dock -mx-2.5 -mb-2.5 px-2.5 py-1.5 flex flex-wrap items-center justify-between gap-2 shrink-0 border-t-2 border-[#38bdf8]/40 bg-gradient-to-b from-[#091e3a]/98 to-[#040c1a]/98 shadow-[inset_0_1px_0_rgba(255,255,255,0.18)]"
          >
            <div className="flex items-center gap-1 sm:gap-1.5 min-w-0 flex-1 overflow-x-auto no-scrollbar py-0.5">
              <span className="font-pixel text-[9.5px] text-[#7dd3fc] font-bold uppercase tracking-wider shrink-0 mr-1 hidden sm:inline">
                Quick Set:
              </span>
              {hotbarItemIds.map((itemId, idx) => {
                const isSelected = quickAssignSlotIndex === idx;
                const def = itemId !== ITEM_IDS.AIR ? getItemDef(itemId) : undefined;
                const qty = def ? getQtyForItem(itemId) : 0;
                const isLockedSlot = idx === 0;

                return (
                  <button
                    key={idx}
                    type="button"
                    data-testid={`inventory-quick-slot-${idx + 1}`}
                    aria-pressed={isSelected}
                    title={
                      isLockedSlot
                        ? `Slot #1: Primary Tool (${def?.name ?? 'Fist'}) · Managed in Wardrobe`
                        : def
                          ? `Slot #${idx + 1}: ${def.name} · Tap to highlight for quick assign`
                          : `Slot #${idx + 1}: Empty · Tap to highlight for quick assign`
                    }
                    onClick={() => {
                      if (isLockedSlot) {
                        setQuickAssignSlotIndex(0);
                        return;
                      }
                      if (activeSelectedSlot && isHotbarAssignableItem(activeSelectedSlot.itemId)) {
                        handleDirectAssignToSlot(idx, activeSelectedSlot.itemId);
                      }
                      setQuickAssignSlotIndex(idx);
                      onChangeAssignSlot?.(idx);
                    }}
                    className={`group relative w-8 h-8 sm:w-9 sm:h-9 rounded-[7px] border-2 flex items-center justify-center cursor-pointer shrink-0 transition-all select-none ${
                      isSelected
                        ? 'border-[#38bdf8] bg-[#0c3559] ring-2 ring-[#38bdf8] shadow-[0_0_12px_rgba(56,189,248,0.55)] scale-105'
                        : 'border-[#284a70]/80 hover:border-[#38bdf8]/70 bg-[#061426]/90 hover:bg-[#081e38]'
                    }`}
                  >
                    <span
                      className={`absolute top-0.5 left-1 text-[8px] font-mono-num font-bold leading-none ${
                        isSelected ? 'text-[#38bdf8]' : 'text-[#7ea6cc]'
                      }`}
                    >
                      #{idx + 1}
                    </span>

                    {def ? (
                      <img
                        src={getItemIconUrl(itemId)}
                        alt={def.name}
                        className="w-5 h-5 sm:w-6 sm:h-6 pixelated object-contain pointer-events-none"
                      />
                    ) : (
                      <span className="text-[10px] text-[#38bdf8]/35 font-bold pointer-events-none">
                        +
                      </span>
                    )}

                    {qty > 1 && (
                      <span className="absolute bottom-0.5 right-0.5 px-0.5 rounded-[2px] bg-[#030914]/90 text-[7.5px] font-mono-num font-bold text-[#ecf6ff] leading-none pointer-events-none">
                        {qty}
                      </span>
                    )}
                  </button>
                );
              })}
            </div>

            <div className="flex items-center gap-1.5 shrink-0">
              <span
                data-testid="backpack-slot-counter"
                className={`px-2 py-0.5 rounded-[6px] bg-[#061224]/90 border text-[10px] font-mono-num font-bold tabular-nums whitespace-nowrap ${
                  bagSlotsUsed >= effectiveMaxInventorySlots
                    ? 'border-[#fca5a5]/70 text-[#fca5a5]'
                    : 'border-[#38bdf8]/40 text-[#6ee7b7]'
                }`}
              >
                Bag: {bagSlotsUsed}/{effectiveMaxInventorySlots}
              </span>

              {nextUpgradeCost !== null && (
                <button
                  type="button"
                  data-testid="inventory-upgrade-slots-btn"
                  disabled={gems < nextUpgradeCost}
                  onClick={() => onUpgradeInventorySlots?.()}
                  title={`Expand capacity by +${INVENTORY_UPGRADE_STEP} slots for ${formatHudNumber(nextUpgradeCost)} Gems`}
                  className="min-h-[26px] px-2 py-0.5 rounded-[6px] border text-[9.5px] font-bold cursor-pointer transition-colors inline-flex items-center gap-1 bg-[#1e1238] hover:bg-[#2d1b54] border-[#c084fc]/80 text-[#f3e8ff] disabled:opacity-45 disabled:cursor-not-allowed whitespace-nowrap"
                >
                  <span>+{INVENTORY_UPGRADE_STEP}</span>
                  <span className="inline-flex items-center gap-0.5 font-mono-num text-[#fde68a]">
                    <span>{formatHudNumber(nextUpgradeCost)}</span>
                    <RedGemIcon className="w-2.5 h-2.5 shrink-0" />
                  </span>
                </button>
              )}
            </div>
          </div>
        ) : (
          <div className="alteria-bottom-quick-dock -mx-2.5 -mb-2.5 px-2.5 py-1.5 flex items-center justify-between gap-2 shrink-0 border-t-2 border-[#f5b942]/40 bg-gradient-to-b from-[#1c1206]/98 to-[#0b0702]/98 shadow-[inset_0_1px_0_rgba(255,255,255,0.18)]">
            <span className="font-pixel text-[10px] text-[#fde68a] font-bold uppercase tracking-wider">
              Wardrobe Mode · {equippedWornCount}/{activeWornCategories.length} Worn
            </span>
            <span
              data-testid="wardrobe-slot-counter"
              className={`px-2 py-0.5 rounded-[6px] bg-[#061224]/90 border text-[10px] font-mono-num font-bold tabular-nums ${
                wardrobeSlotsUsed >= MAX_WARDROBE_SLOTS
                  ? 'border-[#fca5a5]/70 text-[#fca5a5]'
                  : 'border-[#f5b942]/40 text-[#fde68a]'
              }`}
            >
              Vault: {wardrobeSlotsUsed}/{MAX_WARDROBE_SLOTS}
            </span>
          </div>
        )}

        {/* Portrait / Narrow On-Demand Drill-Down Sheets */}
        {!invLayout.useSideBySideBackpack && (
          <>
            <AdminDrilldownSheet
              open={portraitSheet === 'details'}
              title={activeSelectedDef?.name ?? 'Item Passport'}
              subtitle={
                activeSelectedMeta?.roleLabel ??
                (invView === 'wardrobe'
                  ? 'Wardrobe Gear Details & Actions'
                  : 'Backpack Item Details & Actions')
              }
              icon={<Info size={14} className="text-[#38bdf8]" />}
              maxHeightClass="max-h-[76%]"
              testId="inventory-details-sheet"
              onClose={() => setPortraitSheet(null)}
            >
              {renderPassport('sheet')}
            </AdminDrilldownSheet>

            <AdminDrilldownSheet
              open={portraitSheet === 'hotbar' && invView === 'backpack'}
              title="Assign Toolbar Slots"
              subtitle={
                activeSelectedDef
                  ? `Tap #2–#5 to place ${activeSelectedDef.name}`
                  : `Target Slot #${targetHotbarIdx + 1}`
              }
              icon={<LayoutGrid size={14} className="text-[#38bdf8]" />}
              maxHeightClass="max-h-[60%]"
              testId="inventory-hotbar-sheet"
              onClose={() => setPortraitSheet(null)}
            >
              <InventoryHotbarDock
                isPortrait
                variant="sheet"
                hotbarItemIds={hotbarItemIds}
                inventory={inventory}
                targetSlotIndex={targetHotbarIdx}
                selectedAssignItemId={selectedAssignItemId}
                onSelectTargetSlot={(idx) => onChangeAssignSlot?.(idx)}
                onDirectAssignToSlot={(slotIdx, itemId) => {
                  handleDirectAssignToSlot(slotIdx, itemId);
                  setPortraitSheet(null);
                }}
              />
            </AdminDrilldownSheet>
          </>
        )}
      </div>

      {/* Portaled Admin Clear Inventory Confirmation Dialog */}
      <AdminConfirmDialog
        open={confirmClearInv && role === 'admin'}
        title={`Clear All ${invView === 'wardrobe' ? 'Wardrobe' : 'Backpack'} Items?`}
        message={`This will permanently remove all items from your ${
          invView === 'wardrobe' ? 'Wardrobe' : 'Backpack'
        } layer.`}
        confirmLabel="Confirm Clear"
        cancelLabel="Cancel"
        tone="danger"
        testId="backpack-admin-clear-confirm"
        confirmTestId="backpack-admin-clear-confirm-yes"
        cancelTestId="backpack-admin-clear-confirm-no"
        onCancel={() => setConfirmClearInv(false)}
        onConfirm={() => {
          onAdminAction({
            action: 'clear_inventory',
            inventoryLayer: invView,
          });
          setConfirmClearInv(false);
        }}
      />
    </div>
  );
};
