import React, { Suspense, lazy, useCallback, useEffect, useRef, useState } from 'react';
import { ChevronUp, Store } from 'lucide-react';
import {
  clampInventoryDrawerHeight,
  getInventoryDetentHeights,
  isDragGestureBeyondThreshold,
  resolveInventorySnapDetent,
  type InventorySheetDetent,
} from '@ui/hud/inventory/inventorySheetSnap.ts';
import { DungeonHud } from '@ui/hud/DungeonHud.tsx';
import type { DungeonHudSnapshot } from '@client/simulation/dungeonSimulation.ts';
import {
  getItemDef,
  ITEM_IDS,
  type PlayerStatKey,
} from '@data/items/index.ts';
import { MAX_INVENTORY_SLOTS } from '@data/constants/index.ts';
import {
  clampZoomMultiplier,
  DEFAULT_ZOOM_MULTIPLIER,
  MAX_ZOOM_MULTIPLIER,
  MIN_ZOOM_MULTIPLIER,
  type DeviceOrientation,
} from '@client/core/orientation.ts';
import { useViewportOrientation } from '@ui/hooks/useViewportHooks.ts';
import { getItemIconUrl, type EquippedWearables } from '@client/assets/pixelArt.ts';
import { preloadEnhancedGeneratorSprites } from '@client/assets/items/generatorSprites.ts';
import { subscribeTextureUpdates } from '@client/assets/textureOverrides.ts';
import { isWearableHandTool, xpForNextLevel } from '@bridge/sharedContracts.ts';
import { resolvePixelSlotStateClass } from '@data/visuals/uiTextureTheme.ts';
import { globalOverlayStack } from '@ui/hooks/overlayStack.ts';
import {
  advancePrimaryHold,
  beginPrimaryHold,
  cancelPrimaryHold,
  computePrimaryHoldProgress,
  consumePrimaryClickSuppression,
  createInitialPrimaryHoldState,
  HOTBAR_PRIMARY_HOLD_MS,
  isPrimaryHoldUnequipEligible,
  releasePrimaryHold,
  type PrimaryHoldProgress,
  type PrimaryHoldState,
} from '@ui/hud/hotbarPrimaryHold.ts';
import type {
  ActiveBuff,
  ChatMessage,
  ExchangeSnapshot,
  FriendEntry,
  FriendRequestEntry,
  InventorySlot,
  PublicPlayerProfile,
  UserRole,
  WorldSummary,
} from '@bridge/Protocol.ts';
import type { GameConfig } from '@data/config/mechanicsConfig.ts';
import type { SmartContextAction, TileInspectInfo } from '@client/ClientEngine.ts';
import { formatHudNumber } from '@data/constants/format.ts';
import { RedGemIcon } from '@ui/theme/RedGemIcon.tsx';
import { DigiBitsIcon } from '@ui/theme/DigiBitsIcon.tsx';
import { PixobyteIcon } from '@ui/theme/PixobyteIcon.tsx';
import { AnimatedCurrencyValue } from '@ui/theme/AnimatedCurrencyValue.tsx';
import { WindowCloseButton } from '@ui/theme/WindowCloseButton.tsx';
import { HudLazyFallback } from '@ui/hud/HudLazyFallback.tsx';
import {
  PixelBackpackBannerButton,
  PixelPlayerCardBanner,
} from '@ui/hud/hudBannerTextures.tsx';
import { useAnimatedPresence } from '@ui/theme/useAnimatedPresence.ts';

const InventoryDrawerModal = lazy(() =>
  import('@ui/hud/InventoryDrawerModal.tsx').then((m) => ({ default: m.InventoryDrawerModal }))
);
const ProfileDrawerModal = lazy(() =>
  import('@ui/modals/ProfileDrawerModal.tsx').then((m) => ({ default: m.ProfileDrawerModal }))
);
const PauseMenuModal = lazy(() =>
  import('@ui/modals/PauseMenuModal.tsx').then((m) => ({ default: m.PauseMenuModal }))
);
const TileInspectModal = lazy(() =>
  import('@ui/modals/TileInspectModal.tsx').then((m) => ({ default: m.TileInspectModal }))
);
import {
  PixelJumpActionTexture,
  PixelMoveArrowTexture,
  PixelPunchJoystickHousing,
} from '@ui/hud/movementControlTextures.tsx';
import { PixelWaterDropIcon, PixelZoomIcon } from '@ui/hud/hudPixelIcons.tsx';
import { HudValueIndicatorsOverlay } from '@ui/hud/HudValueIndicatorsOverlay.tsx';
import type { MasteryCoinDisciplineKind } from '@ui/hud/masteryCoinIcons.tsx';
import {
  createInitialReactiveHudTrackerState,
  diffTopHudValues,
  getActiveReactiveIndicatorsList,
  pruneExpiredReactiveIndicators,
} from '@ui/hud/topHudReactiveValues.ts';
import { RoleBadgeIcon } from '@ui/hud/RoleBadgeIcon.tsx';

import { FishingCatchCard } from '@ui/hud/FishingCatchCard.tsx';
import {
  FishingMinigameHud,
  type CaughtFishSummary,
} from '@ui/hud/FishingMinigameHud.tsx';
import type { FishingMinigameSnapshot } from '@client/simulation/fishing/index.ts';
import type { ReelerPointerSample } from '@client/simulation/fishing/fishingReelerMath.ts';
import {
  POND_BAIT_SPECS,
  WATERING_CAN_MAX_CHARGES,
  isPondRodItemId,
  isRodUpgradeReady,
  type RodMkRank,
} from '@data/items/pond.ts';
import { isHomeworldV2 } from '@bridge/sharedContracts.ts';
import type { WorldState } from '@bridge/sharedContracts.ts';
import type { SystemLogEntry } from '@ui/GameRoot.tsx';

type AdminActionPayload = Record<string, unknown>;
type WorldEntitiesSnapshot = Record<string, unknown>;

interface GameHudProps {
  mode: 'playing' | 'paused';
  playerId: string;
  playerName: string;
  role: UserRole;
  gameConfig: GameConfig;
  onUpdateGameConfig: (cfg: GameConfig) => void;
  onAdminAction: (opts: AdminActionPayload) => void;
  adminWorldEdit?: boolean;
  adminBrushItemId?: number | null;
  onToggleAdminWorldEdit?: (enabled: boolean, brushItemId?: number | null) => void;
  worldName: string;
  ownedWorldName?: string | null;
  worldOwner: string | null;
  worldOwnerId?: string | null;
  worldXp?: number;
  worldLevel?: number;
  worldCoreTokens?: number;
  worldHasFurnaceExpansion?: boolean;
  worldHasVaultboxExpansion?: boolean;
  worldHasFishArchiveExpansion?: boolean;
  vaultboxPlacementActive?: boolean;
  fishArchivePlacementActive?: boolean;
  matteragenRelocateActive?: boolean;
  currentWorld?: WorldState | null;
  playerCount: number;
  coords: { tx: number; ty: number };
  gems: number;
  alterbits?: number;
  pixobytes?: number;
  xp: number;
  level: number;
  cropMasteryXp?: number;
  cropMasteryLevel?: number;
  farmablockMasteryXp?: number;
  farmablockMasteryLevel?: number;
  publicProfile?: PublicPlayerProfile | null;
  onDismissPublicProfile?: () => void;
  inventory: InventorySlot[];
  equipped: EquippedWearables;
  stats: Record<PlayerStatKey, number>;
  claimedAchievements: string[];
  friends: FriendEntry[];
  incomingRequests: FriendRequestEntry[];
  favoriteWorlds: string[];
  recentWorlds: string[];
  hotbarItemIds: number[];
  selectedItemId: number;
  onSelectItem: (itemId: number) => void;
  onTapPrimarySlot?: () => void;
  onAssignHotbar: (slotIndex: number, itemId: number) => void;
  muted: boolean;
  onToggleMute: () => void;
  hapticsEnabled?: boolean;
  onToggleHaptics?: () => void;
  touchEnabled: boolean;
  onToggleTouch: () => void;
  onTouchMove: (dir: 'left' | 'right' | 'down', active: boolean) => void;
  onTouchJump: (active: boolean) => void;
  onTouchPunch: (active: boolean) => void;
  onTouchPunchStick: (active: boolean, dx: number, dy: number) => void;
  onPause: () => void;
  onResume: () => void;
  onRespawn?: () => void;
  onOpenLeaderboard?: () => void;
  onReturnToHub: () => void;
  onLeaveWorld: () => void;
  worlds: WorldSummary[];
  onRefreshWorlds: () => void;
  onJoinWorld: (name: string) => void;
  onCreateWorld: (name: string, terraBlast: boolean) => void;
  onToggleFavoriteWorld?: (worldName: string) => void;
  chatMessages: ChatMessage[];
  onSendChat: (text: string) => void;
  onChatTyping?: (isTyping: boolean) => void;
  systemLogs?: SystemLogEntry[];
  onClearSystemLogs?: () => void;
  onSpliceSeeds?: (seedA: number, seedB: number) => void;
  onOpenMarketplace?: () => void;
  onEquipWearable: (itemId: number) => void;
  onClaimAchievement: (achievementId: string) => void;
  onFriendAction: (
    action: 'send_request' | 'accept' | 'decline' | 'remove',
    targetNameOrId: string
  ) => void;
  inspectInfo: TileInspectInfo | null;
  onDismissInspect: () => void;
  toastMessage: string | null;
  connected: boolean;
  onReconnectNow?: () => void;
  onEnterGatewayDestination?: (destinationId: string) => void;
  wateringCanCharges?: number;
  selectedBaitItemId?: number | null;
  onSelectPondBait?: (itemId: number | null) => void;

  pondCatchCard?: import('@ui/hud/FishingCatchCard.tsx').PondCatchCardData | null;
  onDismissPondCatchCard?: () => void;
  worldKind?: 'standard' | 'mine_shaft' | 'rift';
  mineExpiresAt?: number | null;
  riftCompletions?: Record<number, number>;
  riftPermits?: Record<number, boolean>;
  riftProgress?: {
    riftTier: number;
    riftOresMined: number;
    riftOreQuota: number;
    riftTotalOres: number;
    riftCompleted: boolean;
  } | null;
  onRiftAction?: (action: string, tier: number) => void;
  activeBuffs: ActiveBuff[];
  unclaimedWl: number;
  exchange: ExchangeSnapshot;
  fishingSnapshot?: FishingMinigameSnapshot | null;
  selectedBaitId?: number | null;
  onSelectBait?: (baitItemId: number) => void;
  onFishingInputLeft?: (pressed: boolean) => void;
  onFishingInputRight?: (pressed: boolean) => void;
  onFishingSteerAxis?: (axis: number | null) => void;
  onFishingPullTarget?: (normX: number | null) => void;
  onFishingReelerDragBegin?: (sample: { dx: number; dy: number; radius: number }) => void;
  onFishingReelerPointer?: (sample: ReelerPointerSample) => void;
  onFishingReelerDragEnd?: () => void;
  onFishingReelerHoldKeyChange?: (held: boolean) => void;
  onFishingActionPress?: () => void;
  onFishingCancelWaiting?: () => void;
  onFishingJig?: () => void;
  onSubscribeFishingFrame?: (listener: (snap: FishingMinigameSnapshot) => void) => () => void;
  nearbyPrompt?: {
    id: string;
    label: string;
    action: string;
    tone: 'cyan' | 'emerald' | 'amber' | 'violet';
  } | null;
  dungeonSnapshot?: DungeonHudSnapshot | null;
  onUseDungeonPotion?: (slotIndex: number) => void;
  onRetreatDungeon?: () => void;
  onFinishDungeonSummary?: () => void;
  caughtFishSummary?: CaughtFishSummary | null;
  onDismissCaughtFish?: () => void;
  onExitMineShaft: () => void;
  onUseConsumable: (itemId: number) => void;
  onExchangeAction: (opts: {
    action: 'list' | 'post' | 'buy' | 'cancel' | 'claim_wl';
    itemId?: number;
    bundleSize?: number;
    bundles?: number;
    priceWl?: number;
    listingId?: string;
  }) => void;
  onStartWorldCoreVaultboxPlacement?: () => void;
  onCancelWorldCoreVaultboxPlacement?: () => void;
  onStartWorldCoreFishArchivePlacement?: () => void;
  onCancelWorldCoreFishArchivePlacement?: () => void;
  onInspectTileCoords?: (tx: number, ty: number) => void;
  onStartMatteragenRelocatePick?: (tx: number, ty: number) => void;
  onCancelMatteragenRelocate?: () => void;
  onEnterMyWorld?: () => void;
  onTrashInventoryItem?: (opts: {
    itemId: number;
    qty?: number;
    rodInstanceId?: string;
    fishInstanceId?: string;
  }) => void;
  onDropInventoryItem?: (opts: {
    itemId: number;
    qty?: number;
    rodInstanceId?: string;
    fishInstanceId?: string;
  }) => void;
  maxInventorySlots?: number;
  onUpgradeInventorySlots?: () => void;
  hasClaimedStarterLootbox?: boolean;
  onVendorAction?: (opts: {
    action:
      | 'reclaim_hoe'
      | 'buy_hoe'
      | 'buy_seed'
      | 'sell_crop'
      | 'sell_all_crops'
      | 'sell_cart'
      | 'buy_pixobyte';
    itemId?: number;
    qty?: number;
    currency?: 'gems' | 'alterbits' | 'digibits';
    cart?: Array<{ itemId: number; qty: number }>;
  }) => void;
  onNexusTeleport?: (targetX: number, targetY: number, label?: string) => void;
  entitiesSnapshot?: WorldEntitiesSnapshot | null;
  onRefreshEntities?: () => void;
  onTeleportEntity?: (opts: {
    entityKind: 'player' | 'npc';
    entityId: string;
    targetTx?: number;
    targetTy?: number;
    summon?: boolean;
  }) => void;
  orientation?: DeviceOrientation;
  zoomMultiplier?: number;
  onChangeZoomMultiplier?: (multiplier: number) => void;
  contextAction?: SmartContextAction | null;
  onTriggerContextAction?: () => void;
  showGhostPreview?: boolean;
  showReachRing?: boolean;
  onToggleGhostPreview?: () => void;
  onToggleReachRing?: () => void;
  showFpsHz?: boolean;
  fpsHzDisplayRef?: React.RefObject<HTMLSpanElement | null>;
  onOpenDeveloperTools?: () => void;
}

type ActivePanel =
  | 'none'
  | 'backpack'
  | 'profile';

import {
  PixelArrowIcon,
  PRIMARY_HOLD_RADIAL_SEGMENTS,
  PunchJoystick,
} from "@ui/hud/GameHudControls.tsx";

const EMPTY_SYSTEM_LOGS: SystemLogEntry[] = [];
const EMPTY_RIFT_COMPLETIONS: Record<number, number> = {};
const EMPTY_RIFT_PERMITS: Record<number, boolean> = {};

export const GameHud: React.FC<GameHudProps> = ({
  mode,
  playerId,
  playerName,
  role,
  gameConfig,
  onUpdateGameConfig,
  onAdminAction,
  adminWorldEdit = false,
  adminBrushItemId = null,
  onToggleAdminWorldEdit,
  worldName,
  ownedWorldName = null,
  worldOwner,
  worldOwnerId = null,
  worldXp = 0,
  worldLevel = 1,
  worldCoreTokens = 0,
  worldHasFurnaceExpansion = false,
  worldHasVaultboxExpansion = false,
  worldHasFishArchiveExpansion = false,
  vaultboxPlacementActive = false,
  fishArchivePlacementActive = false,
  matteragenRelocateActive = false,
  currentWorld = null,
  playerCount,
  coords,
  gems,
  alterbits = 0,
  pixobytes = 0,
  xp,
  level,
  cropMasteryXp = 0,
  cropMasteryLevel = 1,
  farmablockMasteryXp = 0,
  farmablockMasteryLevel = 1,
  publicProfile = null,
  onDismissPublicProfile,
  inventory,
  equipped,
  stats,
  claimedAchievements,
  friends,
  incomingRequests,
  favoriteWorlds: _favoriteWorlds,
  recentWorlds: _recentWorlds,
  hotbarItemIds,
  selectedItemId,
  onSelectItem,
  onTapPrimarySlot,
  onAssignHotbar,
  muted,
  onToggleMute,
  hapticsEnabled = true,
  onToggleHaptics,
  touchEnabled,
  onToggleTouch,
  onTouchMove,
  onTouchJump,
  onTouchPunch: _onTouchPunch,
  onTouchPunchStick,
  onPause,
  onResume,
  onRespawn,
  onOpenLeaderboard,
  onReturnToHub,
  onLeaveWorld,
  worlds,
  onRefreshWorlds,
  onJoinWorld,
  onCreateWorld,
  onToggleFavoriteWorld: _onToggleFavoriteWorld,
  chatMessages,
  onSendChat,
  onChatTyping,
  systemLogs = EMPTY_SYSTEM_LOGS,
  onClearSystemLogs,
  onSpliceSeeds: _onSpliceSeeds,
  onOpenMarketplace,
  onEquipWearable,
  onClaimAchievement,
  onFriendAction,
  inspectInfo,
  onDismissInspect,
  toastMessage,
  connected,
  onReconnectNow,
  wateringCanCharges = 0,
  selectedBaitItemId = null,
  onSelectPondBait,
  pondCatchCard = null,
  onDismissPondCatchCard,

  worldKind = 'standard',
  mineExpiresAt = null,
  riftCompletions = EMPTY_RIFT_COMPLETIONS,
  riftPermits = EMPTY_RIFT_PERMITS,
  riftProgress = null,
  onRiftAction,
  activeBuffs,
  unclaimedWl,
  exchange,
  fishingSnapshot,
  selectedBaitId,
  onSelectBait,
  onFishingInputLeft,
  onFishingInputRight,
  onFishingSteerAxis,
  onFishingPullTarget,
  onFishingReelerDragBegin,
  onFishingReelerPointer,
  onFishingReelerDragEnd,
  onFishingReelerHoldKeyChange,
  onFishingActionPress,
  onFishingCancelWaiting,
  onFishingJig,
  onSubscribeFishingFrame,
  nearbyPrompt = null,
  dungeonSnapshot = null,
  onUseDungeonPotion,
  onRetreatDungeon,
  onFinishDungeonSummary,
  caughtFishSummary = null,
  onDismissCaughtFish,
  onExitMineShaft,
  onUseConsumable,
  onExchangeAction,
  onStartWorldCoreVaultboxPlacement,
  onCancelWorldCoreVaultboxPlacement,
  onStartWorldCoreFishArchivePlacement,
  onCancelWorldCoreFishArchivePlacement,
  onInspectTileCoords,
  onStartMatteragenRelocatePick,
  onCancelMatteragenRelocate,
  onEnterMyWorld,
  onTrashInventoryItem: _onTrashInventoryItem,
  onDropInventoryItem,
  maxInventorySlots = MAX_INVENTORY_SLOTS,
  onUpgradeInventorySlots,
  hasClaimedStarterLootbox: _hasClaimedStarterLootbox = false,
  onVendorAction,
  onNexusTeleport,
  entitiesSnapshot = null,
  onRefreshEntities,
  onTeleportEntity,
  orientation,
  zoomMultiplier = DEFAULT_ZOOM_MULTIPLIER,
  onChangeZoomMultiplier,
  contextAction: _contextAction = null,
  onTriggerContextAction: _onTriggerContextAction,
  showGhostPreview = true,
  showReachRing = true,
  onToggleGhostPreview,
  onToggleReachRing,
  showFpsHz = false,
  fpsHzDisplayRef,
  onOpenDeveloperTools,
}) => {
  void _hasClaimedStarterLootbox;
  void _favoriteWorlds;
  void _recentWorlds;
  void _onToggleFavoriteWorld;
  void _onTrashInventoryItem;
  void _contextAction;
  void _onTriggerContextAction;
  const trackedOrientation = useViewportOrientation();
  const activeOrientation: DeviceOrientation = orientation ?? trackedOrientation;
  const isPortrait = activeOrientation === 'portrait';
  const [pauseInitialSection, setPauseInitialSection] = useState<'main' | 'guide'>('main');
  const isFishingActive = Boolean(fishingSnapshot && fishingSnapshot.phase !== 'IDLE_READY');
  const isMacroFishing = Boolean(
    fishingSnapshot &&
      (fishingSnapshot.phase === 'REELING' ||
        fishingSnapshot.phase === 'DAZE_REELER' ||
        fishingSnapshot.phase === 'LAND_READY')
  );
  const [activePanel, setActivePanel] = useState<ActivePanel>('none');
  const [inventoryDetent, setInventoryDetent] = useState<'compact' | 'expanded'>('compact');
  const [hotbarPullHeightPx, setHotbarPullHeightPx] = useState<number | null>(null);
  const hotbarPullRef = useRef<{
    pointerId: number;
    startY: number;
    lastY: number;
    lastTime: number;
    velocity: number;
    moved: boolean;
    opened: boolean;
  } | null>(null);

  const handleHotbarPullDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (e.pointerType === 'mouse' && e.button !== 0) return;
    try {
      e.currentTarget.setPointerCapture(e.pointerId);
    } catch {
      // Ignore synthetic capture failures
    }
    hotbarPullRef.current = {
      pointerId: e.pointerId,
      startY: e.clientY,
      lastY: e.clientY,
      lastTime: performance.now(),
      velocity: 0,
      moved: false,
      opened: false,
    };
  };

  const handleHotbarPullMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const st = hotbarPullRef.current;
    if (!st || st.pointerId !== e.pointerId) return;
    const dyUp = st.startY - e.clientY;
    const now = performance.now();
    const dt = Math.max(1, now - st.lastTime);
    const stepVel = (st.lastY - e.clientY) / dt;
    st.velocity = st.velocity * 0.45 + stepVel * 0.55;
    st.lastY = e.clientY;
    st.lastTime = now;

    if (!st.moved && isDragGestureBeyondThreshold(dyUp)) {
      if (dyUp > 0) {
        st.moved = true;
        st.opened = true;
        setInventoryDetent('compact');
        setActivePanel('backpack');
      }
    }
    if (st.opened) {
      const heights = getInventoryDetentHeights(
        typeof window !== 'undefined' ? window.innerHeight : 768,
        isPortrait
      );
      setHotbarPullHeightPx(clampInventoryDrawerHeight(Math.max(72, dyUp + 84), heights));
    }
  };

  const finishHotbarPull = (e: React.PointerEvent<HTMLDivElement>, cancelled = false) => {
    const st = hotbarPullRef.current;
    if (!st || st.pointerId !== e.pointerId) return;
    try {
      e.currentTarget.releasePointerCapture(e.pointerId);
    } catch {
      // Ignore
    }
    const dyUp = st.startY - e.clientY;
    hotbarPullRef.current = null;
    setHotbarPullHeightPx(null);
    if (cancelled) {
      if (st.opened) setActivePanel('none');
      return;
    }
    if (!st.moved) {
      // Quick tap opens directly to compact peek mode
      setInventoryDetent('compact');
      setActivePanel('backpack');
      return;
    }
    if (st.opened) {
      const heights = getInventoryDetentHeights(
        typeof window !== 'undefined' ? window.innerHeight : 768,
        isPortrait
      );
      const finalHeight = clampInventoryDrawerHeight(Math.max(0, dyUp + 84), heights);
      const next = resolveInventorySnapDetent({
        heightPx: finalHeight,
        heightVelocityPxPerMs: st.velocity,
        heights,
        startDetent: 'collapsed',
      });
      if (next === 'collapsed') {
        setActivePanel('none');
      } else {
        setInventoryDetent(next);
        setActivePanel('backpack');
      }
    }
  };

  const [profileWarmMounted, setProfileWarmMounted] = useState<boolean>(false);
  useEffect(() => {
    if (activePanel === 'profile') {
      setProfileWarmMounted(true);
    }
  }, [activePanel]);
  const [pressedMove, setPressedMove] = useState<{ left: boolean; right: boolean; jump: boolean }>({
    left: false,
    right: false,
    jump: false,
  });

  const onTouchMoveRef = useRef(onTouchMove);
  onTouchMoveRef.current = onTouchMove;
  const onTouchJumpRef = useRef(onTouchJump);
  onTouchJumpRef.current = onTouchJump;
  const onTouchPunchStickRef = useRef(onTouchPunchStick);
  onTouchPunchStickRef.current = onTouchPunchStick;
  const onDismissPublicProfileRef = useRef(onDismissPublicProfile);
  onDismissPublicProfileRef.current = onDismissPublicProfile;
  const onDismissInspectRef = useRef(onDismissInspect);
  onDismissInspectRef.current = onDismissInspect;

  // Release any held touch movement/jump/punch states when fishing starts and hides nav controls
  useEffect(() => {
    if (!isFishingActive) return;
    onTouchMoveRef.current('left', false);
    onTouchMoveRef.current('right', false);
    onTouchJumpRef.current(false);
    onTouchPunchStickRef.current(false, 0, 0);
  }, [isFishingActive]);

  // Clear unrelated overlays/panels as soon as a live fish encounter enters macro focus
  useEffect(() => {
    if (!isMacroFishing) return;
    setZoomOpen((cur) => (cur ? false : cur));
    setActivePanel((cur) => (cur !== 'none' ? 'none' : cur));
    if (publicProfile && onDismissPublicProfileRef.current) {
      onDismissPublicProfileRef.current();
    }
    if (inspectInfo) {
      onDismissInspectRef.current();
    }
  }, [isMacroFishing, publicProfile, inspectInfo]);

  const [showPanelView, setShowPanelView] = useState<boolean>(true);
  const [zoomOpen, setZoomOpen] = useState<boolean>(false);
  const zoomContainerRef = useRef<HTMLDivElement | null>(null);
  const [, setTextureRev] = useState<number>(0);
  const [assignSlot, setAssignSlot] = useState<number>(1);
  void _onSpliceSeeds;
  const [nowMs, setNowMs] = useState(() => Date.now());
  const [isFullscreen, setIsFullscreen] = useState(false);

  const topLeftTriggerRef = useRef<HTMLButtonElement | null>(null);
  const topRightControlsRef = useRef<HTMLDivElement | null>(null);
  const drawerShellRef = useRef<HTMLDivElement | null>(null);
  const centerObstaclesRef = useRef<HTMLDivElement | null>(null);

  const handleInspectMastery = useCallback((_kind: MasteryCoinDisciplineKind) => {}, []);

  const [trackerState, setTrackerState] = useState(() =>
    createInitialReactiveHudTrackerState({
      gems,
      alterbits,
      pixobytes,
      level,
      xp,
      cropMasteryLevel,
      cropMasteryXp,
      farmablockMasteryLevel,
      farmablockMasteryXp,
      playerXpCurve: gameConfig?.datasets?.playerMainXp,
      cropMasteryCurve: gameConfig?.datasets?.cropMastery,
      farmablockMasteryCurve: gameConfig?.datasets?.farmablockMastery,
    })
  );

  // Always-active reactive diffing across currency balances, Account Legacy XP, and Mastery XP
  useEffect(() => {
    const now = Date.now();
    setNowMs(now);
    setTrackerState((prev) =>
      diffTopHudValues(
        prev,
        {
          gems,
          alterbits,
          pixobytes,
          level,
          xp,
          cropMasteryLevel,
          cropMasteryXp,
          farmablockMasteryLevel,
          farmablockMasteryXp,
          playerXpCurve: gameConfig?.datasets?.playerMainXp,
          cropMasteryCurve: gameConfig?.datasets?.cropMastery,
          farmablockMasteryCurve: gameConfig?.datasets?.farmablockMastery,
        },
        now
      )
    );
  }, [
    gems,
    alterbits,
    pixobytes,
    level,
    xp,
    cropMasteryLevel,
    cropMasteryXp,
    farmablockMasteryLevel,
    farmablockMasteryXp,
    gameConfig?.datasets?.playerMainXp,
    gameConfig?.datasets?.cropMastery,
    gameConfig?.datasets?.farmablockMastery,
  ]);

  const activeReactiveIndicators = getActiveReactiveIndicatorsList(trackerState, nowMs);
  const xpPulseActive = trackerState.xpPulseExpiresAtMs > nowMs;
  const playerLevelUpActive = trackerState.playerLevelUpExpiresAtMs > nowMs;

  useEffect(() => {
    if (activeReactiveIndicators.length === 0 && !xpPulseActive && !playerLevelUpActive) return;
    const timer = window.setInterval(() => {
      const t = Date.now();
      setNowMs(t);
      setTrackerState((prev) => pruneExpiredReactiveIndicators(prev, t));
    }, 100);
    return () => window.clearInterval(timer);
  }, [activeReactiveIndicators.length, xpPulseActive, playerLevelUpActive]);

  const primaryHoldEligible = isPrimaryHoldUnequipEligible(equipped.hand, selectedItemId);
  const primaryHoldEligibleRef = useRef<boolean>(primaryHoldEligible);
  primaryHoldEligibleRef.current = primaryHoldEligible;
  const equippedHandRef = useRef<number | undefined>(equipped.hand);
  equippedHandRef.current = equipped.hand;
  const primaryHoldStateRef = useRef<PrimaryHoldState>(createInitialPrimaryHoldState());
  const primaryHoldRafRef = useRef<number>(0);
  const primaryHoldTimerRef = useRef<number>(0);
  const [primaryHoldProgress, setPrimaryHoldProgress] = useState<PrimaryHoldProgress>(() =>
    computePrimaryHoldProgress(0, false)
  );

  const stopPrimaryHoldTimers = () => {
    if (primaryHoldRafRef.current) {
      window.cancelAnimationFrame(primaryHoldRafRef.current);
      primaryHoldRafRef.current = 0;
    }
    if (primaryHoldTimerRef.current) {
      window.clearTimeout(primaryHoldTimerRef.current);
      primaryHoldTimerRef.current = 0;
    }
  };

  useEffect(() => {
    if (primaryHoldEligible && !isFishingActive) return;
    stopPrimaryHoldTimers();
    primaryHoldStateRef.current = createInitialPrimaryHoldState();
    setPrimaryHoldProgress((prev) =>
      !prev.active && prev.ratio === 0 ? prev : computePrimaryHoldProgress(0, false)
    );
  }, [primaryHoldEligible, isFishingActive]);

  useEffect(() => {
    return () => {
      stopPrimaryHoldTimers();
    };
  }, []);

  void systemLogs;

  useEffect(() => {
    preloadEnhancedGeneratorSprites();
    return subscribeTextureUpdates(() => setTextureRev((rev) => rev + 1));
  }, []);

  useEffect(() => {
    if (!zoomOpen) return;
    const handleOutside = (e: Event) => {
      if (zoomContainerRef.current && !zoomContainerRef.current.contains(e.target as Node)) {
        setZoomOpen(false);
      }
    };
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setZoomOpen(false);
    };
    document.addEventListener('pointerdown', handleOutside, true);
    document.addEventListener('mousedown', handleOutside, true);
    window.addEventListener('keydown', handleKey);
    return () => {
      document.removeEventListener('pointerdown', handleOutside, true);
      document.removeEventListener('mousedown', handleOutside, true);
      window.removeEventListener('keydown', handleKey);
    };
  }, [zoomOpen]);

  useEffect(() => {
    const syncFullscreenState = () => setIsFullscreen(Boolean(document.fullscreenElement));
    document.addEventListener('fullscreenchange', syncFullscreenState);
    syncFullscreenState();
    return () => document.removeEventListener('fullscreenchange', syncFullscreenState);
  }, []);

  const toggleFullscreen = async () => {
    try {
      if (document.fullscreenElement) await document.exitFullscreen();
      else await document.documentElement.requestFullscreen();
    } catch {
      // The browser/device may deny fullscreen; reflect the actual state.
      setIsFullscreen(Boolean(document.fullscreenElement));
    }
  };

  useEffect(() => {
    if (
      worldKind !== 'mine_shaft' &&
      worldKind !== 'rift' &&
      activeBuffs.length === 0 &&
      !inspectInfo?.matteragenEngine &&
      !inspectInfo?.atmMachine
    ) {
      return;
    }
    const id = window.setInterval(() => setNowMs(Date.now()), 500);
    return () => window.clearInterval(id);
  }, [worldKind, activeBuffs.length, inspectInfo?.matteragenEngine, inspectInfo?.atmMachine]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement | null)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
      if (e.key === 'Escape') {
        if (globalOverlayStack.hasAny()) {
          return;
        }
        if (mode === 'paused') {
          return;
        }
        if (publicProfile && onDismissPublicProfile) {
          e.preventDefault();
          onDismissPublicProfile();
          return;
        }
        if (inspectInfo) {
          e.preventDefault();
          onDismissInspect();
          return;
        }
        if (activePanel !== 'none') {
          e.preventDefault();
          setActivePanel('none');
          return;
        }
      }
      if (mode !== 'playing') return;
      if (
        activePanel === 'profile' &&
        (e.code === 'ArrowLeft' ||
          e.code === 'ArrowRight' ||
          e.code === 'ArrowUp' ||
          e.code === 'KeyA' ||
          e.code === 'KeyD' ||
          e.code === 'KeyW' ||
          e.code === 'Space')
      ) {
        setActivePanel('none');
      }
      if (e.code === 'KeyB' || e.code === 'KeyI') {
        if (dungeonSnapshot) return;
        e.preventDefault();
        setActivePanel((cur) => (cur === 'backpack' ? 'none' : 'backpack'));
        return;
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [
    mode,
    role,
    publicProfile,
    onDismissPublicProfile,
    inspectInfo,
    onDismissInspect,
    activePanel,
    onRefreshEntities,
    onRefreshWorlds,
    dungeonSnapshot,
  ]);

  const isInDungeon = Boolean(dungeonSnapshot);
  const liveBuffs = activeBuffs.filter((b) => b.expiresAt > nowMs);
  const selectedDef = getItemDef(selectedItemId);
  const nextXp = xpForNextLevel(level);
  const levelXpPct = nextXp > 0 ? Math.max(0, Math.min(100, (xp / nextXp) * 100)) : 100;

  const togglePanel = (panel: ActivePanel) => {
    setActivePanel((cur) => (cur === panel ? 'none' : panel));
  };

  const getQty = (itemId: number) => inventory.find((s) => s.itemId === itemId)?.qty ?? 0;

  const myRealms = worlds.filter((world) => world.ownerId === playerId);

  const topPerimeterPresence = useAnimatedPresence(!isMacroFishing && !isInDungeon, { exitMs: 250 });
  const bottomPerimeterPresence = useAnimatedPresence(!isFishingActive, { exitMs: 260 });
  const zoomPopoverPresence = useAnimatedPresence(zoomOpen, { exitMs: 155 });
  const buffsPresence = useAnimatedPresence(liveBuffs.length > 0 ? liveBuffs : null, {
    exitMs: 155,
  });
  const toastPresence = useAnimatedPresence(toastMessage ?? null, { exitMs: 155 });
  const inventoryPresence = useAnimatedPresence(activePanel === 'backpack', { exitMs: 185 });
  const pausePresence = useAnimatedPresence(mode === 'paused', { exitMs: 175 });
  const inspectPresence = useAnimatedPresence(inspectInfo ?? null, { exitMs: 175 });
  const publicProfilePresence = useAnimatedPresence(publicProfile ?? null, { exitMs: 175 });
  const vaultboxBannerPresence = useAnimatedPresence(Boolean(vaultboxPlacementActive), {
    exitMs: 155,
  });
  const relocateBannerPresence = useAnimatedPresence(Boolean(matteragenRelocateActive), {
    exitMs: 155,
  });
  const wateringPillPresence = useAnimatedPresence(
    selectedItemId === ITEM_IDS.POND_WATERING_CAN && mode === 'playing',
    { exitMs: 155 }
  );
  const baitPillPresence = useAnimatedPresence(
    isPondRodItemId(selectedItemId) &&
      mode === 'playing' &&
      (!fishingSnapshot || fishingSnapshot.phase === 'IDLE_READY') &&
      !caughtFishSummary,
    { exitMs: 155 }
  );
  const pondCatchPresence = useAnimatedPresence(
    !caughtFishSummary && pondCatchCard && onDismissPondCatchCard ? pondCatchCard : null,
    { exitMs: 175 }
  );
  const contextPillPresence = useAnimatedPresence(
    mode === 'playing' &&
      !isFishingActive &&
      !isInDungeon &&
      activePanel === 'none' &&
      !inspectInfo &&
      nearbyPrompt
      ? nearbyPrompt
      : null,
    { exitMs: 155 }
  );
  const activeBuffList = buffsPresence.renderedValue ?? liveBuffs;
  const activeInspectInfo = inspectPresence.renderedValue;
  const activePublicProfile = publicProfilePresence.renderedValue;
  const activePondCatch = pondCatchPresence.renderedValue;
  const activeContextPrompt = contextPillPresence.renderedValue;

  return (
    <div
      data-testid="game-hud-root"
      data-orientation={activeOrientation}
      style={{
        paddingTop: isPortrait
          ? 'max(0.375rem, env(safe-area-inset-top))'
          : 'max(0.625rem, env(safe-area-inset-top))',
        paddingBottom: isPortrait
          ? 'max(0.375rem, env(safe-area-inset-bottom))'
          : 'max(0.625rem, env(safe-area-inset-bottom))',
        paddingLeft: isPortrait
          ? 'max(0.375rem, env(safe-area-inset-left))'
          : 'max(0.625rem, env(safe-area-inset-left))',
        paddingRight: isPortrait
          ? 'max(0.375rem, env(safe-area-inset-right))'
          : 'max(0.625rem, env(safe-area-inset-right))',
      }}
      className="fixed inset-0 z-10 pointer-events-none flex flex-col justify-between"
    >
      {/* Top Perimeter Bar (Cleared smoothly during live-fish macro encounter & temporary Void Dungeon) */}
      {topPerimeterPresence.mounted ? (
      <div
        aria-hidden={topPerimeterPresence.isExiting}
        className={`hud-perimeter-bar flex items-start justify-between ${
          isPortrait ? 'gap-1.5' : 'gap-2'
        } ${
          topPerimeterPresence.isExiting
            ? '-translate-y-16 scale-[0.97] opacity-0 pointer-events-none'
            : 'translate-y-0 scale-100 opacity-100 hud-subview-enter'
        }`}
      >
        {/* Top-left Column: Customized 2.5D Graphical Player Card Banner */}
        <div className="flex flex-col items-start gap-1 min-w-0 shrink">
          {showPanelView && (
            <PixelPlayerCardBanner
              triggerRef={topLeftTriggerRef}
              playerName={playerName}
              level={level}
              levelXpPct={levelXpPct}
              isAdmin={role === 'admin'}
              isPortrait={isPortrait}
              xpPulseActive={xpPulseActive}
              playerLevelUpActive={playerLevelUpActive}
              onClick={() => togglePanel('profile')}
            />
          )}
        </div>

        {/* Top-right: Status + Minimal Zoom Drag Control + Menu Button (+ stacked FPS/Hz chip in Portrait) */}
        <div
          ref={topRightControlsRef}
          className={`${topPerimeterPresence.isExiting ? 'pointer-events-none' : 'pointer-events-auto'} flex shrink-0 ${
            isPortrait ? 'flex-col items-end gap-1' : 'flex-row items-center gap-1.5'
          }`}
        >
          <div className="flex items-center gap-1.5 shrink-0">
            {!connected && (
              <button
                type="button"
                onClick={onReconnectNow}
                className="hud-glass-surface hud-glass-surface--rose !h-9 !px-2.5 !text-[10px] font-display font-bold whitespace-nowrap cursor-pointer"
              >
                Retry
              </button>
            )}

            {/* Upper-Right Minimal Zoom Icon & Continuous Drag Bar */}
            <div
              ref={zoomContainerRef}
              className="relative flex items-center justify-end shrink-0"
            >
              {!zoomPopoverPresence.mounted ? (
                <button
                  type="button"
                  tabIndex={-1}
                  data-testid="hud-zoom-toggle"
                  aria-label="Zoom"
                  aria-expanded={false}
                  title={`Zoom (${Math.round(zoomMultiplier * 100)}%)`}
                  onClick={(e) => {
                    e.currentTarget.blur();
                    setZoomOpen(true);
                  }}
                  className="hud-glass-btn hud-glass-btn--cyan touch-hit-expand relative w-[42px] h-[42px] text-[#ecf6ff] cursor-pointer shrink-0 hud-pill-enter"
                >
                  <PixelZoomIcon className="w-4 h-4 shrink-0" />
                </button>
              ) : (
                <div
                  data-testid="hud-zoom-popover"
                  className={`hud-glass-surface hud-glass-surface--cyan h-[42px] px-2.5 flex items-center gap-2 shrink-0 ${
                    zoomPopoverPresence.isExiting
                      ? 'hud-popover-exit pointer-events-none'
                      : 'hud-popover-enter'
                  }`}
                >
                  <button
                    type="button"
                    tabIndex={-1}
                    aria-label="Collapse Zoom"
                    onClick={() => setZoomOpen(false)}
                    className="text-[#ecf6ff] hover:text-[#38bdf8] cursor-pointer shrink-0 flex items-center justify-center"
                  >
                    <PixelZoomIcon className="w-3.5 h-3.5" />
                  </button>
                  <input
                    type="range"
                    data-testid="hud-zoom-slider"
                    aria-label="Camera Zoom"
                    min={MIN_ZOOM_MULTIPLIER}
                    max={MAX_ZOOM_MULTIPLIER}
                    step={0.01}
                    value={zoomMultiplier}
                    onChange={(e) => onChangeZoomMultiplier?.(clampZoomMultiplier(e.target.value))}
                    className="hud-zoom-slider"
                  />
                  <button
                    type="button"
                    tabIndex={-1}
                    data-testid="hud-zoom-reset"
                    title="Reset zoom to 100%"
                    onClick={() => onChangeZoomMultiplier?.(DEFAULT_ZOOM_MULTIPLIER)}
                    className="text-[10px] font-mono-num font-bold text-[#96b7d8] hover:text-[#ecf6ff] cursor-pointer shrink-0 min-w-[30px] text-right"
                  >
                    {Math.round(zoomMultiplier * 100)}%
                  </button>
                </div>
              )}
            </div>

            {!isPortrait && showFpsHz && (
              <div
                className="hud-glass-surface hud-glass-surface--cyan h-[42px] px-2.5 flex items-center text-[10px] font-mono-num font-bold text-[#9be7ff] shrink-0 select-none"
                title="Frame rate and detected display refresh rate"
              >
                <span ref={fpsHzDisplayRef} data-testid="hud-fps-hz-display">
                  60 FPS · 60Hz
                </span>
              </div>
            )}

            {role === 'admin' && onOpenDeveloperTools && (
              <button
                type="button"
                tabIndex={-1}
                data-testid="hud-dev-tools-button"
                aria-label="Developer Tool Panel"
                title={adminWorldEdit ? 'Developer Tools (SysEdit Active)' : 'Developer Tool Panel'}
                onClick={(e) => {
                  e.currentTarget.blur();
                  onOpenDeveloperTools();
                }}
                className={`hud-glass-btn hud-glass-btn--gold touch-hit-expand relative w-[42px] h-[42px] cursor-pointer shrink-0 ${
                  adminWorldEdit ? 'is-active' : ''
                }`}
              >
                <img
                  src={
                    adminWorldEdit
                      ? '/assets/ui/hud/hud-icon-admin-active.png'
                      : '/assets/ui/hud/hud-icon-admin.png'
                  }
                  alt=""
                  aria-hidden="true"
                  draggable={false}
                  className="hud-pixel-art w-6 h-6 shrink-0 select-none"
                />
              </button>
            )}

            {onOpenMarketplace && (
              <button
                type="button"
                tabIndex={-1}
                data-testid="hud-quick-shop-btn"
                aria-label="Marketplace"
                title="Marketplace (M)"
                onClick={(e) => {
                  e.currentTarget.blur();
                  onOpenMarketplace();
                }}
                className="hud-glass-btn hud-glass-btn--cyan touch-hit-expand relative w-[42px] h-[42px] cursor-pointer shrink-0 flex items-center justify-center"
              >
                <Store className="w-5 h-5 text-[#7dd3fc] shrink-0" />
              </button>
            )}

            <button
              type="button"
              tabIndex={-1}
              data-testid="hud-menu-button"
              aria-label="Menu"
              title="Menu & Guide (Esc / ?)"
              onClick={(e) => {
                e.currentTarget.blur();
                setPauseInitialSection('main');
                onPause();
              }}
              className="hud-glass-btn hud-glass-btn--cyan touch-hit-expand relative w-[42px] h-[42px] cursor-pointer shrink-0"
            >
              <img
                src="/assets/ui/hud/hud-icon-menu.png"
                alt=""
                aria-hidden="true"
                draggable={false}
                className="hud-pixel-art w-6 h-6 shrink-0 select-none"
              />
              {incomingRequests.length > 0 && (
                <span className="pointer-events-none absolute -top-2.5 -right-2.5 w-5 h-5 flex items-center justify-center">
                  <img
                    src="/assets/ui/hud/hud-notif-badge.png"
                    alt=""
                    aria-hidden="true"
                    draggable={false}
                    className="hud-pixel-art absolute inset-0 w-full h-full select-none"
                  />
                  <span className="relative z-10 text-[9px] font-mono-num font-black text-white leading-none hud-pixel-text-shadow">
                    {incomingRequests.length}
                  </span>
                </span>
              )}
            </button>
          </div>

          {isPortrait && showFpsHz && (
            <div
              className="alteria-wallet-frame h-6 px-2 flex items-center text-[9.5px] font-mono-num font-bold text-[#9be7ff] shrink-0 select-none"
              title="Frame rate and detected display refresh rate"
            >
              <span ref={fpsHzDisplayRef} data-testid="hud-fps-hz-display">
                60 FPS · 60Hz
              </span>
            </div>
          )}
        </div>
      </div>
      ) : (
        <div aria-hidden="true" />
      )}

      {/* 3-Zone Temporary HUD Value Indicators Overlay (Mastery Coin Dock, Legacy XP Ribbon, Treasury Balance Rail) */}
      <HudValueIndicatorsOverlay
        trackerState={trackerState}
        nowMs={nowMs}
        isPortrait={isPortrait}
        isAdmin={role === 'admin'}
        isMacroFishing={isMacroFishing}
        profileExpanded={activePanel === 'profile'}
        zoomOpen={zoomOpen}
        worldKind={worldKind}
        connected={connected}
        topLeftTriggerRef={topLeftTriggerRef}
        topRightControlsRef={topRightControlsRef}
        drawerShellRef={drawerShellRef}
        centerObstaclesRef={centerObstaclesRef}
        onInspectMastery={handleInspectMastery}
      />

      {/* Active Timed Culinary Buffs + Toast + Inspector */}
      <div
        ref={centerObstaclesRef}
        className="mb-auto mt-2 sm:mt-3 flex flex-col items-center gap-2 pointer-events-none"
      >
        {buffsPresence.mounted && activeBuffList.length > 0 && (
          <div
            className={`hud-glass-surface hud-glass-surface--emerald flex flex-wrap items-center justify-center gap-1.5 px-2.5 py-1 text-[10px] font-mono-num text-[#6ee7b7] ${
              buffsPresence.isExiting ? 'hud-pill-exit' : 'hud-pill-enter'
            }`}
          >
            {activeBuffList.map((b) => {
              const remSec = Math.max(0, Math.ceil((b.expiresAt - nowMs) / 1000));
              const m = Math.floor(remSec / 60);
              const s = String(remSec % 60).padStart(2, '0');
              return (
                <span key={b.buffType} className="font-bold">
                  {b.label} +{b.bonusPct}% ({m}:{s})
                </span>
              );
            })}
          </div>
        )}

        {toastPresence.mounted && toastPresence.renderedValue && (
          <div
            className={`hud-glass-surface hud-glass-surface--gold text-[#fde68a] text-xs font-semibold px-3.5 py-1.5 ${
              toastPresence.isExiting ? 'hud-pill-exit' : 'hud-pill-enter'
            }`}
          >
            {toastPresence.renderedValue}
          </div>
        )}
      </div>

      {/* Bottom Perimeter: Temporarily hidden during active fishing (WAITING -> LAND_READY) to clear space for fishing controls.
          - Portrait Mode: Toolbar anchored at the bottom (order-2) retaining full Landscape scaling; Touch Controls elevated directly on top of the toolbar (order-1, tight 4px gap).
          - Landscape Mode: Single bottom row [Left Controls (order-1)] — [Center Toolbar (order-2)] — [Right Controls (order-3)]. */}
      {bottomPerimeterPresence.mounted && (
      <div
        data-testid="hud-bottom-perimeter"
        data-orientation={activeOrientation}
        aria-hidden={bottomPerimeterPresence.isExiting}
        className={`hud-perimeter-bar ${
          isPortrait
            ? 'flex flex-col items-stretch justify-end gap-1'
            : 'flex flex-row items-end justify-between gap-2'
        } ${
          bottomPerimeterPresence.isExiting
            ? 'translate-y-20 scale-[0.97] opacity-0 pointer-events-none'
            : 'translate-y-0 scale-100 opacity-100 hud-subview-enter'
        }`}
      >
        {/* Center Hotbar / Toolbar (hidden inside temporary Void Dungeon where only the 3-slot Potion Bar shows) */}
        {!isInDungeon && (
        <div
          data-testid="hud-toolbar-container"
          className="pointer-events-auto order-2 flex flex-col items-center gap-1 self-center max-w-full"
        >
          {(selectedDef || (role === 'admin' && adminWorldEdit)) && (
            <div className="alteria-wallet-frame !rounded-[7px] text-[10px] font-bold text-[#ecf6ff] px-2.5 py-[3px] whitespace-nowrap max-w-[92vw] truncate">
              {selectedDef ? selectedDef.name : 'System Edit Mode'}
              {role === 'admin' && adminWorldEdit && (
                <span className="text-[#fde68a] font-bold">
                  {' '}
                  · SysEdit Active
                </span>
              )}
            </div>
          )}
          <div className="flex flex-col items-center max-w-full">
            {(activePanel !== 'backpack' || hotbarPullHeightPx !== null) && (
              <div
                role="button"
                tabIndex={0}
                aria-label="Pull up inventory"
                data-testid="inventory-pull-handle"
                title="Drag up or click to open Inventory"
                onPointerDown={handleHotbarPullDown}
                onPointerMove={handleHotbarPullMove}
                onPointerUp={(e) => finishHotbarPull(e, false)}
                onPointerCancel={(e) => finishHotbarPull(e, true)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ' || e.key === 'ArrowUp') {
                    e.preventDefault();
                    setInventoryDetent('compact');
                    setActivePanel('backpack');
                  }
                }}
                className={`group relative -mb-[2px] z-10 px-5 pt-1 pb-[3px] rounded-t-[8px] border border-b-0 border-[#38bdf8]/45 bg-[#061226]/88 hover:bg-[#0b2140]/95 shadow-[0_-4px_12px_rgba(4,12,26,0.55)] flex items-center justify-center gap-1.5 touch-none select-none cursor-grab active:cursor-grabbing transition-colors ${
                  hotbarPullHeightPx !== null ? 'opacity-0' : 'opacity-100'
                }`}
              >
                <ChevronUp className="w-3 h-3 text-[#38bdf8]/80 group-hover:text-[#bae6fd] transition-transform group-hover:-translate-y-0.5" />
                <span className="block w-10 h-[4px] rounded-[2px] bg-[#38bdf8]/75 border border-[#bae6fd]/60 group-hover:bg-[#7dd3fc] transition-colors" />
              </div>
            )}
            <div
              data-testid="hud-hotbar"
              className="alteria-hotbar-tray hud-hotbar-tray flex items-center gap-1 p-1.5 max-w-full overflow-x-auto"
            >
            {hotbarItemIds.map((itemId, idx) => {
              const isPrimarySlot = idx === 0;
              const primaryBaseToolId = isWearableHandTool(equipped.hand)
                ? equipped.hand!
                : ITEM_IDS.FIST;
              const effectiveId = isPrimarySlot
                ? selectedItemId === ITEM_IDS.WRENCH
                  ? ITEM_IDS.WRENCH
                  : primaryBaseToolId
                : itemId;
              const def = getItemDef(effectiveId);
              const invSlot = inventory.find((s) => s.itemId === effectiveId);
              const isExemptTool =
                isPrimarySlot ||
                effectiveId === ITEM_IDS.FIST ||
                effectiveId === ITEM_IDS.WRENCH;
              const qty = isExemptTool ? null : getQty(effectiveId);
              const active = isPrimarySlot
                ? selectedItemId === primaryBaseToolId || selectedItemId === ITEM_IDS.WRENCH
                : selectedItemId === effectiveId;
              const hasDurability =
                typeof invSlot?.maxDurability === 'number' && invSlot.maxDurability > 0;
              const durRatio = hasDurability
                ? Math.max(
                    0,
                    Math.min(
                      1,
                      (invSlot!.durability ?? invSlot!.maxDurability!) / invSlot!.maxDurability!
                    )
                  )
                : 1;
              const primaryToolLabel = getItemDef(primaryBaseToolId)?.name ?? 'Fist';
              return (
                <button
                  key={`${idx}-${effectiveId}`}
                  type="button"
                  tabIndex={-1}
                  data-testid={`hotbar-slot-${idx + 1}`}
                  aria-label={
                    isPrimarySlot
                      ? `Slot 1: ${
                          selectedItemId === ITEM_IDS.WRENCH
                            ? `Wrench (Tap again for ${primaryToolLabel})`
                            : `${primaryToolLabel} (Tap again for Wrench)`
                        }`
                      : `Slot ${idx + 1}: ${def?.name ?? 'Empty'}`
                  }
                  title={
                    isPrimarySlot
                      ? `${def?.name ?? primaryToolLabel} · Tap while active to toggle ${primaryToolLabel}/Wrench`
                      : def
                        ? `${def.name}${qty !== null ? ` (${formatHudNumber(qty)})` : ''}`
                        : `Slot ${idx + 1}: Empty`
                  }
                  onPointerDown={(e) => {
                    if (!isPrimarySlot) return;
                    if (e.pointerType === 'mouse' && e.button !== 0) return;
                    const eligible = primaryHoldEligibleRef.current;
                    if (!eligible || !equippedHandRef.current) return;
                    if (
                      primaryHoldStateRef.current.activePointerId !== null &&
                      primaryHoldStateRef.current.activePointerId !== e.pointerId
                    ) {
                      return;
                    }
                    const started = beginPrimaryHold(
                      primaryHoldStateRef.current,
                      e.pointerId,
                      performance.now(),
                      true
                    );
                    primaryHoldStateRef.current = started;
                    setPrimaryHoldProgress(computePrimaryHoldProgress(0, true));

                    stopPrimaryHoldTimers();
                    const tickHold = () => {
                      const res = advancePrimaryHold(
                        primaryHoldStateRef.current,
                        performance.now(),
                        primaryHoldEligibleRef.current
                      );
                      primaryHoldStateRef.current = res.state;
                      if (res.triggeredUnequip && equippedHandRef.current) {
                        stopPrimaryHoldTimers();
                        setPrimaryHoldProgress(computePrimaryHoldProgress(0, false));
                        onEquipWearable(equippedHandRef.current);
                        return;
                      }
                      if (res.state.activePointerId !== null && !res.state.completed) {
                        setPrimaryHoldProgress(computePrimaryHoldProgress(res.state.elapsedMs, true));
                        primaryHoldRafRef.current = window.requestAnimationFrame(tickHold);
                      }
                    };
                    primaryHoldRafRef.current = window.requestAnimationFrame(tickHold);
                    primaryHoldTimerRef.current = window.setTimeout(() => {
                      tickHold();
                    }, HOTBAR_PRIMARY_HOLD_MS + 4);
                  }}
                  onPointerUp={(e) => {
                    if (!isPrimarySlot) return;
                    if (primaryHoldStateRef.current.activePointerId !== e.pointerId) return;
                    stopPrimaryHoldTimers();
                    const rel = releasePrimaryHold(
                      primaryHoldStateRef.current,
                      e.pointerId,
                      performance.now(),
                      primaryHoldEligibleRef.current
                    );
                    primaryHoldStateRef.current = rel.state;
                    setPrimaryHoldProgress(computePrimaryHoldProgress(0, false));
                    if (rel.triggeredUnequip && equippedHandRef.current) {
                      onEquipWearable(equippedHandRef.current);
                    }
                  }}
                  onPointerLeave={(e) => {
                    if (!isPrimarySlot) return;
                    if (primaryHoldStateRef.current.activePointerId !== e.pointerId) return;
                    stopPrimaryHoldTimers();
                    primaryHoldStateRef.current = cancelPrimaryHold(
                      primaryHoldStateRef.current,
                      e.pointerId
                    );
                    setPrimaryHoldProgress(computePrimaryHoldProgress(0, false));
                  }}
                  onPointerCancel={(e) => {
                    if (!isPrimarySlot) return;
                    if (primaryHoldStateRef.current.activePointerId !== e.pointerId) return;
                    stopPrimaryHoldTimers();
                    primaryHoldStateRef.current = cancelPrimaryHold(
                      primaryHoldStateRef.current,
                      e.pointerId
                    );
                    setPrimaryHoldProgress(computePrimaryHoldProgress(0, false));
                  }}
                  onClick={(e) => {
                    e.currentTarget.blur();
                    if (isPrimarySlot) {
                      const { suppressed, state: nextHoldState } = consumePrimaryClickSuppression(
                        primaryHoldStateRef.current
                      );
                      primaryHoldStateRef.current = nextHoldState;
                      if (suppressed) {
                        return;
                      }
                      if (onTapPrimarySlot) onTapPrimarySlot();
                      else
                        onSelectItem(
                          selectedItemId === primaryBaseToolId ? ITEM_IDS.WRENCH : primaryBaseToolId
                        );
                      return;
                    }
                    setAssignSlot(idx);
                    if (effectiveId !== ITEM_IDS.AIR) onSelectItem(effectiveId);
                  }}
                  className={`pixel-slot ${resolvePixelSlotStateClass({
                    isEmpty: effectiveId === ITEM_IDS.AIR,
                    isActive: active,
                    isWrench: effectiveId === ITEM_IDS.WRENCH,
                  })} relative w-[44px] h-[44px] sm:w-[51px] sm:h-[51px] shrink-0 flex flex-col items-center justify-center touch-none select-none cursor-pointer transition-transform ${
                    active ? '-translate-y-0.5' : ''
                  }`}
                >
                  {isPrimarySlot && primaryHoldEligible && primaryHoldProgress.active && (
                    <svg
                      viewBox="0 0 24 24"
                      shapeRendering="crispEdges"
                      data-testid="hotbar-slot-1-unequip-ring"
                      data-progress={primaryHoldProgress.pct}
                      data-segments={primaryHoldProgress.activeSegments}
                      className="pointer-events-none absolute inset-0 w-full h-full z-20"
                      aria-hidden="true"
                    >
                      {PRIMARY_HOLD_RADIAL_SEGMENTS.map((seg, sIdx) => {
                        const lit = sIdx < primaryHoldProgress.activeSegments;
                        const isLead = lit && sIdx === primaryHoldProgress.activeSegments - 1;
                        const fill = !lit
                          ? 'rgba(6, 13, 27, 0.72)'
                          : primaryHoldProgress.phaseColor === 'gold' || sIdx >= 6
                            ? isLead
                              ? '#fef08a'
                              : '#facc15'
                            : isLead
                              ? '#bae6fd'
                              : '#38bdf8';
                        return (
                          <rect
                            key={sIdx}
                            x={seg.x}
                            y={seg.y}
                            width={seg.w}
                            height={seg.h}
                            fill={fill}
                          />
                        );
                      })}
                    </svg>
                  )}
                  {effectiveId !== ITEM_IDS.AIR && (
                    <img
                      src={getItemIconUrl(effectiveId)}
                      alt={def?.name ?? 'Item'}
                      className="pixelated shrink-0 w-[29px] h-[29px]"
                      referrerPolicy="no-referrer"
                    />
                  )}
                  {isPondRodItemId(effectiveId) && (() => {
                    const rodLv = Math.max(1, Math.min(10, invSlot?.rodLevel ?? 1));
                    const rodMk = Math.max(1, Math.min(5, invSlot?.rodUpgradeRank ?? 1)) as RodMkRank;
                    const roman = ['I', 'II', 'III', 'IV', 'V'][rodMk - 1] ?? 'I';
                    const ready = isRodUpgradeReady(rodLv, rodMk);
                    return (
                      <>
                        <span
                          className={`pointer-events-none absolute bottom-[2px] left-[2px] px-[3px] py-[0.5px] rounded-[2px] text-[6.5px] font-mono-num font-black leading-none border ${
                            rodMk >= 5
                              ? 'bg-[#3b2905]/95 text-[#fde047] border-[#facc15]/80'
                              : 'bg-[#081224]/92 text-[#7dd3fc] border-[#38bdf8]/55'
                          }`}
                        >
                          Mk {roman}
                        </span>
                        <span className="pointer-events-none absolute top-[2px] right-[2px] px-[2.5px] py-[0.5px] rounded-[2px] bg-[#081224]/90 text-[6.5px] font-mono-num font-bold text-[#cbd5e1] leading-none">
                          L{rodLv}
                        </span>
                        {ready && (
                          <span
                            title="Masterwork Upgrade Ready at Fishing Station!"
                            className="pointer-events-none absolute top-[2px] left-[2px] w-2 h-2 rounded-full bg-[#34d399] border border-[#052e16] animate-pulse shadow-[0_0_6px_rgba(52,211,153,0.9)]"
                          />
                        )}
                      </>
                    );
                  })()}
                  {qty !== null && !hasDurability && (
                    <span
                      data-testid={`hotbar-item-qty-${idx + 1}`}
                      className="alteria-qty-tag absolute bottom-[2px] right-[2px] px-[4px] py-[1px] text-[8px] font-mono-num font-bold text-[#ecf6ff] leading-none"
                    >
                      {formatHudNumber(qty)}x
                    </span>
                  )}
                  {hasDurability && (
                    <div className="absolute inset-x-1 bottom-0.5 h-1 rounded-[3px] bg-[#060d1b] border border-[#284a70]/60 overflow-hidden">
                      <div
                        className={`h-full ${
                          durRatio > 0.4 ? 'bg-[#34d399]' : durRatio > 0.15 ? 'bg-[#f5b942]' : 'bg-[#f87171]'
                        }`}
                        style={{ width: `${Math.round(durRatio * 100)}%` }}
                      />
                    </div>
                  )}
                </button>
              );
            })}
            <div className="h-7 w-[2px] rounded-[2px] bg-[#38bdf8]/25 mx-0.5 shrink-0" />
            <PixelBackpackBannerButton
              active={activePanel === 'backpack'}
              onClick={(e) => {
                e.currentTarget.blur();
                if (activePanel === 'backpack') {
                  setActivePanel('none');
                } else {
                  setInventoryDetent('compact');
                  setActivePanel('backpack');
                }
              }}
            />
            </div>
          </div>
        </div>
        )}

        {/* Touch Controls: Elevated directly on top of the toolbar in Portrait (order-1); split left/right of Hotbar in Landscape */}
        <div
          data-testid="hud-touch-controls-row"
          className={
            isPortrait
              ? 'order-1 w-full flex items-end justify-between gap-2'
              : 'contents'
          }
        >
          {/* Left Touch Movement Controls */}
          <div className={`${isPortrait ? '' : 'order-1'} flex-1 flex items-end justify-start`}>
            {touchEnabled && (
              <div
                className={`pointer-events-auto flex items-center ${
                  isPortrait ? 'gap-1.5' : 'gap-2'
                }`}
                data-testid="touch-left-controls"
              >
                <button
                  type="button"
                  aria-label="Move Left"
                  onPointerDown={(e) => {
                    try {
                      e.currentTarget.setPointerCapture(e.pointerId);
                    } catch {
                      // Ignore synthetic pointer capture failure
                    }
                    if (activePanel === 'profile') setActivePanel('none');
                    setPressedMove((prev) => ({ ...prev, left: true }));
                    onTouchMove('left', true);
                  }}
                  onPointerUp={() => {
                    setPressedMove((prev) => ({ ...prev, left: false }));
                    onTouchMove('left', false);
                  }}
                  onPointerCancel={() => {
                    setPressedMove((prev) => ({ ...prev, left: false }));
                    onTouchMove('left', false);
                  }}
                  className={`${
                    isPortrait ? 'w-14 h-14' : 'w-[66px] h-[66px]'
                  } flex items-center justify-center touch-none select-none cursor-pointer transition-transform active:scale-[0.96]`}
                >
                  <PixelMoveArrowTexture direction="left" pressed={pressedMove.left} />
                </button>
                <button
                  type="button"
                  aria-label="Move Right"
                  onPointerDown={(e) => {
                    try {
                      e.currentTarget.setPointerCapture(e.pointerId);
                    } catch {
                      // Ignore synthetic pointer capture failure
                    }
                    if (activePanel === 'profile') setActivePanel('none');
                    setPressedMove((prev) => ({ ...prev, right: true }));
                    onTouchMove('right', true);
                  }}
                  onPointerUp={() => {
                    setPressedMove((prev) => ({ ...prev, right: false }));
                    onTouchMove('right', false);
                  }}
                  onPointerCancel={() => {
                    setPressedMove((prev) => ({ ...prev, right: false }));
                    onTouchMove('right', false);
                  }}
                  className={`${
                    isPortrait ? 'w-14 h-14' : 'w-[66px] h-[66px]'
                  } flex items-center justify-center touch-none select-none cursor-pointer transition-transform active:scale-[0.96]`}
                >
                  <PixelMoveArrowTexture direction="right" pressed={pressedMove.right} />
                </button>
              </div>
            )}
          </div>

          {/* Right Touch Punch Joystick & Jump Button */}
          <div className={`${isPortrait ? '' : 'order-3'} flex-1 flex items-end justify-end`}>
            {touchEnabled && (
              <div
                className={`pointer-events-auto flex items-end ${
                  isPortrait ? 'gap-1.5' : 'gap-2'
                }`}
                data-testid="touch-right-controls"
              >
                <PunchJoystick
                  selectedItemId={selectedItemId}
                  isPortrait={isPortrait}
                  onChange={(active, dx, dy) => {
                    if (active && activePanel === 'profile') setActivePanel('none');
                    onTouchPunchStick(active, dx, dy);
                  }}
                />
                <button
                  type="button"
                  aria-label="Jump"
                  onPointerDown={(e) => {
                    try {
                      e.currentTarget.setPointerCapture(e.pointerId);
                    } catch {
                      // Ignore synthetic pointer capture failure
                    }
                    if (activePanel === 'profile') setActivePanel('none');
                    setPressedMove((prev) => ({ ...prev, jump: true }));
                    onTouchJump(true);
                  }}
                  onPointerUp={() => {
                    setPressedMove((prev) => ({ ...prev, jump: false }));
                    onTouchJump(false);
                  }}
                  onPointerCancel={() => {
                    setPressedMove((prev) => ({ ...prev, jump: false }));
                    onTouchJump(false);
                  }}
                  className={`${
                    isPortrait ? 'w-14 h-14' : 'w-[66px] h-[66px]'
                  } flex items-center justify-center touch-none select-none cursor-pointer transition-transform active:scale-[0.96]`}
                >
                  <PixelJumpActionTexture pressed={pressedMove.jump} />
                </button>
              </div>
            )}
          </div>
        </div>
      </div>
      )}

      {/* Connected Inventory UI: Backpack Layer <-> Player Wardrobe Panel */}
      {inventoryPresence.mounted && (
        <Suspense fallback={<div className="pointer-events-auto fixed inset-0 z-30 flex items-center justify-center bg-[#040814]/50"><HudLazyFallback label="Loading Inventory..." /></div>}>
          <InventoryDrawerModal
            exiting={inventoryPresence.isExiting}
            isPortrait={isPortrait}
            touchEnabled={touchEnabled}
            role={role}
            gems={gems}
            gameConfig={gameConfig}
            inventory={inventory}
            equipped={equipped}
            hotbarItemIds={hotbarItemIds}
            selectedItemId={selectedItemId}
            assignSlot={assignSlot}
            maxInventorySlots={maxInventorySlots}
            onSelectItem={onSelectItem}
            onAssignHotbar={onAssignHotbar}
            onChangeAssignSlot={setAssignSlot}
            onEquipWearable={onEquipWearable}
            onUseConsumable={onUseConsumable}
            onDropInventoryItem={onDropInventoryItem}
            onUpgradeInventorySlots={onUpgradeInventorySlots}
            onAdminAction={onAdminAction}
            detent={inventoryDetent}
            externalDragHeightPx={hotbarPullHeightPx}
            onDetentChange={(next: InventorySheetDetent) => {
              if (next === 'collapsed') {
                setActivePanel('none');
              } else {
                setInventoryDetent(next);
              }
            }}
            onClose={() => setActivePanel('none')}
          />
        </Suspense>
      )}

      {/* Player Profile Drawer Modal (kept mounted once opened for bidirectional collapse morph into nameplate) */}
      {profileWarmMounted && (
        <Suspense fallback={activePanel === 'profile' ? <div className="pointer-events-auto fixed inset-0 z-30 flex items-center justify-center bg-[#040814]/50"><HudLazyFallback label="Loading Profile..." /></div> : null}>
          <ProfileDrawerModal
            hideTrigger={true}
            expanded={activePanel === 'profile'}
            onToggleExpand={() => togglePanel('profile')}
            isPortrait={isPortrait}
            playerId={playerId}
            playerName={playerName}
            role={role}
            worldOwner={worldOwner}
            level={level}
            xp={xp}
            nextXp={nextXp}
            gems={gems}
            alterbits={alterbits ?? 0}
            pixobytes={pixobytes ?? 0}
            cropMasteryXp={cropMasteryXp ?? 0}
            cropMasteryLevel={cropMasteryLevel ?? 1}
            farmablockMasteryXp={farmablockMasteryXp ?? 0}
            farmablockMasteryLevel={farmablockMasteryLevel ?? 1}
            gameConfig={gameConfig}
            inventory={inventory}
            equipped={equipped}
            stats={stats}
            claimedAchievements={claimedAchievements}
            onClaimAchievement={onClaimAchievement}
            onEquipWearable={onEquipWearable}
            onClose={() => setActivePanel('none')}
            drawerShellRef={drawerShellRef}
          />
        </Suspense>
      )}

      {/* Tile & Station Inspector Layer (hoisted outside pointer-events-none obstacle container) */}
      {inspectPresence.mounted && activeInspectInfo && (
        <div className="pointer-events-none fixed inset-0 z-40 flex items-start justify-center pt-14 sm:pt-16">
          <Suspense fallback={null}>
            <TileInspectModal
              exiting={inspectPresence.isExiting}
              inspectInfo={activeInspectInfo}
              playerId={playerId}
              role={role}
              adminWorldEdit={adminWorldEdit}
              worldName={worldName}
              worldOwnerId={worldOwnerId}
              worldXp={worldXp}
              worldLevel={worldLevel}
              worldCoreTokens={worldCoreTokens}
              worldHasVaultboxExpansion={worldHasVaultboxExpansion}
              playerCount={playerCount}
              coords={coords}
              alterbits={alterbits}
              pixobytes={pixobytes}
              nowMs={nowMs}
              gameConfig={gameConfig}
              inventory={inventory}
              onDismissInspect={onDismissInspect}
              currentWorld={currentWorld}
              onStartWorldCoreVaultboxPlacement={onStartWorldCoreVaultboxPlacement}
              onInspectTileCoords={onInspectTileCoords}
              onStartMatteragenRelocatePick={onStartMatteragenRelocatePick}
            />
          </Suspense>
        </div>
      )}

      {/* Public Player Profile Modal (opened via Wrench click on nearby player) */}
      {publicProfilePresence.mounted && activePublicProfile && (
        <div
          data-testid="public-profile-modal"
          onClick={(e) => {
            if (!publicProfilePresence.isExiting && e.target === e.currentTarget) {
              onDismissPublicProfile?.();
            }
          }}
          className={`fixed inset-0 z-30 bg-[#040814]/76 flex items-center justify-center p-3 ${
            publicProfilePresence.isExiting
              ? 'hud-backdrop-exit pointer-events-none'
              : 'hud-backdrop-enter pointer-events-auto'
          }`}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className={`w-full max-w-xs pixel-box p-3 flex flex-col gap-2.5 text-[#ecf6ff] ${
              activePublicProfile.role === 'admin' ? 'hud-admin-frame' : ''
            } ${publicProfilePresence.isExiting ? 'hud-window-exit' : 'hud-window-enter'}`}
          >
            <div
              className={`-mx-3 -mt-3 px-3 py-2 flex items-center justify-between gap-2 rounded-t-[8px] border-b ${
                activePublicProfile.role === 'admin'
                  ? 'border-[#f5b942]/45 bg-[#2a1a08]/75'
                  : 'pixel-box-header'
              }`}
            >
              <div
                className={`rounded-[7px] px-2.5 py-1 flex-1 min-w-0 flex items-center justify-between gap-1.5 ${
                  activePublicProfile.role === 'admin' ? 'hud-admin-namebox' : 'hud-metallic-player'
                }`}
              >
                <div className="flex items-center gap-1.5 min-w-0">
                  <RoleBadgeIcon
                    kind={activePublicProfile.role === 'admin' ? 'admin' : 'guest'}
                    className="w-6 h-6 shrink-0"
                  />
                  <h2
                    className={`hud-nameplate-text text-[18px] font-bold tracking-tight leading-none truncate ${
                      activePublicProfile.role === 'admin' ? 'text-[#fde047]' : 'text-[#ffffff]'
                    }`}
                  >
                    {activePublicProfile.playerName}
                  </h2>
                </div>
                <span className="px-1.5 py-0.5 rounded-[5px] bg-[#060d1b]/90 border border-[#38bdf8]/45 text-[9px] font-bold text-[#ecf6ff] shrink-0">
                  {activePublicProfile.role === 'admin' ? 'ADMIN' : 'EXPLORER'}
                </span>
              </div>
              <WindowCloseButton
                size="sm"
                testId="public-profile-close-btn"
                ariaLabel="Close Player Profile"
                onClick={() => onDismissPublicProfile?.()}
              />
            </div>

            <div className="grid grid-cols-2 gap-1.5 text-[11px]">
              <div className="pixel-slot p-2">
                <div className="text-[9px] text-[#7dd3fc] uppercase font-bold">Player Level</div>
                <div className="font-mono-num font-bold text-[#ecf6ff]">
                  LVL {formatHudNumber(activePublicProfile.level)}
                </div>
              </div>
              <div className="pixel-slot p-2">
                <div className="text-[9px] text-[#7dd3fc] uppercase font-bold">Achievements</div>
                <div className="font-mono-num font-bold text-[#fde68a]">
                  {activePublicProfile.claimedAchievementsCount}/{activePublicProfile.totalAchievementsCount}
                </div>
              </div>
              <div className="pixel-slot p-2">
                <div className="text-[9px] text-[#6ee7b7] uppercase font-bold">Crop Mastery</div>
                <div className="font-mono-num font-bold text-[#6ee7b7]">
                  LVL {formatHudNumber(activePublicProfile.cropMasteryLevel)}
                </div>
              </div>
              <div className="pixel-slot p-2">
                <div className="text-[9px] text-[#7dd3fc] uppercase font-bold">Farmablock Mastery</div>
                <div className="font-mono-num font-bold text-[#7dd3fc]">
                  LVL {formatHudNumber(activePublicProfile.farmablockMasteryLevel)}
                </div>
              </div>
            </div>

            {activePublicProfile.ownedWorldName && (
              <div className="pixel-slot p-2 flex items-center justify-between gap-2 text-xs">
                <div className="min-w-0">
                  <div className="text-[9px] text-[#96b7d8] uppercase">Personal World</div>
                  <div className="font-bold text-[#fde68a] truncate">
                    {activePublicProfile.ownedWorldName}
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    onJoinWorld(activePublicProfile.ownedWorldName!);
                    onDismissPublicProfile?.();
                  }}
                  className="pixel-btn pixel-btn-primary !py-1 !px-2.5 !text-[10px] shrink-0"
                >
                  Visit
                </button>
              </div>
            )}

            {activePublicProfile.playerId !== playerId &&
              !friends.some((f) => f.id === activePublicProfile.playerId) && (
                <button
                  type="button"
                  onClick={() => {
                    onFriendAction('send_request', activePublicProfile.playerName);
                  }}
                  className="pixel-btn pixel-btn-emerald w-full !py-1.5 !text-[10px]"
                >
                  Add Friend
                </button>
              )}
          </div>
        </div>
      )}



      {/* Redesigned In-Game Menu Modal (Memoized Sub-Panel) */}
      {pausePresence.mounted && (
        <Suspense fallback={<div className="pointer-events-auto fixed inset-0 z-30 flex items-center justify-center bg-[#040814]/50"><HudLazyFallback label="Loading Menu..." /></div>}>
          <PauseMenuModal
            exiting={pausePresence.isExiting}
            initialSection={pauseInitialSection}
            worldName={worldName}
            ownedWorldName={ownedWorldName}
            playerId={playerId}
            playerName={playerName}
            worldOwner={worldOwner}
            playerCount={playerCount}
            level={level}
            xp={xp}
            gems={gems}
            alterbits={alterbits}
            pixobytes={pixobytes}
            cropMasteryXp={cropMasteryXp}
            cropMasteryLevel={cropMasteryLevel}
            farmablockMasteryXp={farmablockMasteryXp}
            farmablockMasteryLevel={farmablockMasteryLevel}
            gameConfig={gameConfig}
            inventory={inventory}
            equipped={equipped}
            stats={stats}
            claimedAchievements={claimedAchievements}
            friends={friends}
            incomingRequests={incomingRequests}
            role={role}
            adminWorldEdit={Boolean(adminWorldEdit)}
            friendsCount={friends.length}
            incomingRequestsCount={incomingRequests.length}
            showPanelView={showPanelView}
            touchEnabled={touchEnabled}
            muted={muted}
            hapticsEnabled={hapticsEnabled}
            isFullscreen={isFullscreen}
            showGhostPreview={Boolean(showGhostPreview)}
            showReachRing={Boolean(showReachRing)}
            onResume={onResume}
            onRespawn={onRespawn}
            onOpenPanel={(panel) => {
              if (panel === 'admin') {
                onOpenDeveloperTools?.();
              } else {
                setActivePanel(panel);
              }
            }}
            onOpenMarketplace={onOpenMarketplace}
            onClaimAchievement={onClaimAchievement}
            onEquipWearable={onEquipWearable}
            onFriendAction={onFriendAction}
            onJoinWorld={onJoinWorld}
            onEnterMyWorld={onEnterMyWorld}
            onTogglePanelView={() => setShowPanelView((v) => !v)}
            onToggleTouch={onToggleTouch}
            onToggleMute={onToggleMute}
            onToggleHaptics={onToggleHaptics}
            onToggleFullscreen={() => void toggleFullscreen()}
            onToggleGhostPreview={onToggleGhostPreview}
            onToggleReachRing={onToggleReachRing}
            onToggleAdminWorldEdit={onToggleAdminWorldEdit}
            onOpenLeaderboard={onOpenLeaderboard}
            onReturnToHub={onReturnToHub}
            onLeaveWorld={onLeaveWorld}
          />
        </Suspense>
      )}

      {/* WorldCore Lv.7 Vaultbox Interactive Placement Prompt */}
      {vaultboxBannerPresence.mounted && (
        <div
          data-testid="vaultbox-placement-banner"
          className={`fixed top-16 left-1/2 -translate-x-1/2 z-30 hud-glass-surface hud-glass-surface--emerald px-3.5 py-2 flex items-center gap-3 ${
            vaultboxBannerPresence.isExiting
              ? 'hud-pill-exit pointer-events-none'
              : 'hud-pill-enter pointer-events-auto'
          }`}
        >
          <span className="text-xs font-bold text-[#6ee7b7]">
            {currentWorld && isHomeworldV2(currentWorld)
              ? 'Tap any highlighted green tile inside your Homeworld building area to place Vaultbox'
              : 'Tap any highlighted green tile within 5 tiles of WorldCore to place Vaultbox'}
          </span>
          <button
            type="button"
            data-testid="vaultbox-placement-cancel"
            onClick={() => onCancelWorldCoreVaultboxPlacement?.()}
            className="pixel-btn pixel-btn-danger !py-1 !px-2.5 !text-[10px] shrink-0"
          >
            Cancel
          </button>
        </div>
      )}



      {/* Matteragen Atomic Relocation Interactive Prompt */}
      {relocateBannerPresence.mounted && (
        <div
          data-testid="matteragen-relocate-banner"
          className={`fixed top-16 left-1/2 -translate-x-1/2 z-30 hud-glass-surface hud-glass-surface--emerald px-3.5 py-2 flex items-center gap-3 ${
            relocateBannerPresence.isExiting
              ? 'hud-pill-exit pointer-events-none'
              : 'hud-pill-enter pointer-events-auto'
          }`}
        >
          <span className="text-xs font-bold text-[#5eead4]">
            Tap any highlighted emerald tile to relocate Matteragen (preserves all upgrades)
          </span>
          <button
            type="button"
            data-testid="matteragen-relocate-cancel"
            onClick={() => onCancelMatteragenRelocate?.()}
            className="pixel-btn pixel-btn-danger !py-1 !px-2.5 !text-[10px] shrink-0"
          >
            Cancel
          </button>
        </div>
      )}

      {/* Watering Can Charge Pill */}
      {wateringPillPresence.mounted && (
        <div
          data-testid="watering-can-pill"
          className={`pointer-events-none fixed bottom-24 left-1/2 -translate-x-1/2 z-30 hud-glass-surface hud-glass-surface--cyan flex items-center gap-1.5 px-3 py-1 text-xs font-bold text-[#e0f2fe] ${
            wateringPillPresence.isExiting ? 'hud-pill-exit' : 'hud-pill-enter'
          }`}
        >
          <PixelWaterDropIcon className="w-3.5 h-3.5 shrink-0" />
          <span className="font-mono-num tabular-nums">
            {wateringCanCharges} / {WATERING_CAN_MAX_CHARGES}
          </span>
          <span className="text-[10px] font-normal text-[#93c5fd]">
            {wateringCanCharges > 0 ? 'Tap soil to water' : 'Tap Pond Water to fill'}
          </span>
        </div>
      )}

      {/* Pond Rod Bait Selector Pill */}
      {baitPillPresence.mounted && (
          <div
            data-testid="rod-bait-pill"
            className={`fixed bottom-24 left-1/2 -translate-x-1/2 z-30 hud-glass-surface hud-glass-surface--cyan flex items-center gap-1.5 px-2.5 py-1.5 max-w-[94vw] overflow-x-auto text-[11px] font-bold text-[#e0f2fe] ${
              baitPillPresence.isExiting
                ? 'hud-pill-exit pointer-events-none'
                : 'hud-pill-enter pointer-events-auto'
            }`}
          >
            <span className="text-[10px] uppercase tracking-wider text-cyan-200/80 pr-1 shrink-0">
              Bait:
            </span>
            <button
              type="button"
              data-testid="rod-bait-none"
              onClick={() => onSelectPondBait?.(null)}
              className={`px-2 py-0.5 rounded border text-[10px] font-bold shrink-0 cursor-pointer transition-colors ${
                !(selectedBaitItemId ?? selectedBaitId)
                  ? 'border-cyan-300 bg-cyan-500/30 text-white'
                  : 'border-white/15 bg-black/30 text-slate-300 hover:bg-white/10'
              }`}
            >
              No Bait
            </button>
            {POND_BAIT_SPECS.map((bait) => {
              const slot = inventory.find((s) => s.itemId === bait.itemId);
              const qty = slot?.qty ?? 0;
              if (qty <= 0) return null;
              const isSelected = (selectedBaitItemId ?? selectedBaitId) === bait.itemId;
              return (
                <button
                  key={bait.itemId}
                  type="button"
                  data-testid={`rod-bait-${bait.itemId}`}
                  onClick={() => onSelectPondBait?.(bait.itemId)}
                  className={`flex items-center gap-1 px-2 py-0.5 rounded border text-[10px] font-bold shrink-0 cursor-pointer transition-colors ${
                    isSelected
                      ? 'border-emerald-300 bg-emerald-500/30 text-white'
                      : 'border-white/15 bg-black/30 text-cyan-100 hover:bg-white/10'
                  }`}
                  title={bait.name}
                >
                  <img
                    src={getItemIconUrl(bait.itemId)}
                    alt={bait.name}
                    className="w-3.5 h-3.5 object-contain"
                    style={{ imageRendering: 'pixelated' }}
                  />
                  <span className="font-mono-num tabular-nums">×{qty}</span>
                </button>
              );
            })}
          </div>
        )}

      {/* Full Fishing Minigame HUD (Stamina Drain Slide Lever + Daze Rotary Reeler + Strike/Land) */}
      {fishingSnapshot && (
        <FishingMinigameHud
          snapshot={fishingSnapshot}
          rodEquipped={Boolean(
            isPondRodItemId(selectedItemId) ||
              selectedDef?.toolKind === 'rod' ||
              (equipped.hand &&
                (isPondRodItemId(equipped.hand) || getItemDef(equipped.hand)?.toolKind === 'rod'))
          )}
          inventory={inventory}
          selectedBaitId={selectedBaitId ?? selectedBaitItemId}
          fishingSystem={undefined}
          isPortrait={isPortrait}
          touchEnabled={touchEnabled}
          onSelectBait={onSelectBait ?? (() => {})}
          onInputLeftChange={onFishingInputLeft ?? (() => {})}
          onInputRightChange={onFishingInputRight ?? (() => {})}
          onSteerAxisChange={onFishingSteerAxis}
          onReticlePullTarget={onFishingPullTarget}
          onReelerDragBegin={onFishingReelerDragBegin}
          onReelerPointerSample={onFishingReelerPointer}
          onReelerDragEnd={onFishingReelerDragEnd}
          onReelerHoldKeyChange={onFishingReelerHoldKeyChange}
          onActionPress={onFishingActionPress ?? (() => {})}
          onCancelWaiting={onFishingCancelWaiting ?? (() => {})}
          onJig={onFishingJig}
          onSubscribeFrame={onSubscribeFishingFrame}
          caughtFishSummary={caughtFishSummary}
          onDismissCaughtFish={onDismissCaughtFish}
        />
      )}

      {/* Compact Leap-Apex Catch Card (fallback only when rich showcase modal is not active) */}
      {pondCatchPresence.mounted && activePondCatch && onDismissPondCatchCard && (
        <FishingCatchCard
          data={activePondCatch}
          exiting={pondCatchPresence.isExiting}
          onDismiss={onDismissPondCatchCard}
        />
      )}

      {/* Smart Context Pill (zero-jitter proximity hint for nearby machines/World Core) */}
      {contextPillPresence.mounted && activeContextPrompt && (
          <div
            data-testid="hud-context-pill"
            className={`fixed bottom-[calc(88px+env(safe-area-inset-bottom))] left-1/2 -translate-x-1/2 z-20 pointer-events-none px-3.5 py-1.5 rounded-full hud-glass-surface flex items-center gap-2 shadow-lg whitespace-nowrap ${
              contextPillPresence.isExiting ? 'hud-pill-exit' : 'hud-pill-enter'
            } ${
              activeContextPrompt.tone === 'emerald'
                ? 'border-[#34d399]/70 text-[#ecfdf5]'
                : activeContextPrompt.tone === 'amber'
                  ? 'border-[#fbbf24]/70 text-[#fef3c7]'
                  : activeContextPrompt.tone === 'violet'
                    ? 'border-[#c084fc]/70 text-[#f3e8ff]'
                    : 'border-[#38bdf8]/70 text-[#e0f2fe]'
            }`}
          >
            <span className="w-2 h-2 rounded-full bg-current shrink-0" />
            <span className="text-[11px] font-pixel font-bold uppercase tracking-wider">
              {activeContextPrompt.label}
            </span>
            <span className="text-[11px] text-white/75">· {activeContextPrompt.action}</span>
          </div>
        )}
      {dungeonSnapshot && (
        <DungeonHud
          snapshot={dungeonSnapshot}
          onUsePotion={(idx) => onUseDungeonPotion?.(idx)}
          onRetreat={() => onRetreatDungeon?.()}
          onFinishSummary={() => onFinishDungeonSummary?.()}
        />
      )}
    </div>
  );
};
