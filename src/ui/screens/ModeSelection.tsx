import React, { useMemo, useState } from 'react';
import { ACHIEVEMENTS, type PlayerStatKey } from '@data/items/index.ts';
import { soundEngine } from '@client/audio/soundEngine.ts';
import { DEFAULT_GAME_CONFIG, type GameConfig } from '@data/config/mechanicsConfig.ts';
import type { InventorySlot, UserRole } from '@bridge/Protocol.ts';
import type { BackupPreviewSummary } from '@authority/kernel/AuthorityKernel.ts';
import { useViewportOrientation } from '@ui/hooks/useViewportHooks.ts';
import type { EquippedWearables } from '@client/assets/pixelArt.ts';
import type { VisualSettings } from '@client/rendering/postfx/qualityConfig.ts';
import { xpForNextLevel } from '@bridge/sharedContracts.ts';
import { APP_NAME } from '@data/constants/version.ts';
import type { WorldState } from '@bridge/sharedContracts.ts';
import { PlayExploreBackdrop } from '@ui/screens/PlayExploreBackdrop.tsx';
import {
  countReadyAchievements,
  HUB_PAGE_ORDER,
  resolveSlideDirection,
  type HubPageId,
  type SlideDirection,
} from '@ui/screens/hub/hubLogic.ts';
import {
  HubMarketplacePage,
  type VendorActionPayload,
} from '@ui/screens/hub/HubMarketplacePage.tsx';
import { HubProfilePage } from '@ui/screens/hub/HubProfilePage.tsx';
import { computePixelWordLayout } from '@ui/screens/hub/hubProfileBanners.tsx';
import { HubWorldsPage } from '@ui/screens/hub/HubWorldsPage.tsx';
import { useHubViewportBudgets } from '@ui/screens/hub/useHubViewport.ts';
import { useAnimatedPresence } from '@ui/theme/useAnimatedPresence.ts';

export interface ModeSelectionProps {
  playerName: string;
  role: UserRole;
  level: number;
  xp?: number;
  gems: number;
  alterbits?: number;
  pixobytes?: number;
  world: WorldState | null;
  cropMasteryXp?: number;
  cropMasteryLevel?: number;
  farmablockMasteryXp?: number;
  farmablockMasteryLevel?: number;
  gameConfig?: GameConfig;
  inventory?: InventorySlot[];
  maxInventorySlots?: number;
  equipped?: EquippedWearables;
  stats?: Record<PlayerStatKey, number>;
  claimedAchievements?: string[];
  muted?: boolean;
  hapticsEnabled?: boolean;
  touchEnabled?: boolean;
  developerModeEnabled?: boolean;
  showFpsHz?: boolean;
  toastMessage?: string | null;
  onEnterWorld: (worldName: string) => void;
  onRenameProfile: (nextName: string) => Promise<{ ok: boolean; error?: string }>;
  onRenameWorld: (nextName: string) => Promise<{ ok: boolean; error?: string }>;
  onResetWorld: () => Promise<{ ok: boolean; error?: string }>;
  onExportBackup: () => Promise<void>;
  onPreviewBackup: (
    jsonText: string
  ) => { ok: true; summary: BackupPreviewSummary } | { ok: false; error: string };
  onImportBackup: (jsonText: string) => Promise<{ ok: boolean; message: string }>;
  onResetEverything: () => Promise<void>;
  initialTab?: HubPageId;
  onEquipWearable?: (itemId: number) => void;
  onClaimAchievement?: (achievementId: string) => void;
  onVendorAction?: (payload: VendorActionPayload) => void;
  onBuyGemStore?: (listingId: string, qty?: number) => void;
  onUpgradeInventorySlots?: () => void;
  onToggleMute?: () => void;
  onToggleHaptics?: () => void;
  onToggleTouch?: () => void;
  onToggleDeveloperMode?: () => void;
  onToggleShowFpsHz?: () => void;
  onVisualSettingsChange?: (settings: VisualSettings) => void;
  onOpenDeveloperTools?: () => void;
}

const DEFAULT_HUB_STATS: Record<PlayerStatKey, number> = {
  blocksBroken: 0,
  blocksPlaced: 0,
  treesHarvested: 0,
  seedsSpliced: 0,
  storePurchases: 0,
  vendingTrades: 0,
  locksPlaced: 0,
  friendsAdded: 0,
  oresMined: 0,
  fishCaught: 0,
  itemsSmelted: 0,
  exchangeTrades: 0,
};

interface TitleWordLayerProps {
  text: string;
  viewWidth: number;
  originY: number;
  scale: number;
  letterGap: number;
  faceColors: readonly [string, string, string, string, string, string, string];
  extrudeTop: string;
  extrudeBot: string;
  outline: string;
  specular: string;
}

const PixelTitleWordLayer: React.FC<TitleWordLayerProps> = React.memo(
  ({
    text,
    viewWidth,
    originY,
    scale,
    letterGap,
    faceColors,
    extrudeTop,
    extrudeBot,
    outline,
    specular,
  }) => {
    const layout = useMemo(
      () => computePixelWordLayout(text, scale, letterGap),
      [text, scale, letterGap]
    );
    const startX = Math.floor((viewWidth - layout.width) / 2);

    return (
      <g>
        {/* Stepped dark cosmic silhouette outline + deep drop shadow */}
        {layout.cells.map((cell, idx) => (
          <g key={`o-${idx}`}>
            <rect
              x={startX + cell.x - 2}
              y={originY + cell.y - 2}
              width={scale + 4}
              height={scale + 8}
              fill={outline}
            />
          </g>
        ))}

        {/* Deep lower extrusion bevel */}
        {layout.cells.map((cell, idx) => (
          <rect
            key={`eb-${idx}`}
            x={startX + cell.x}
            y={originY + cell.y + 4}
            width={scale}
            height={scale}
            fill={extrudeBot}
          />
        ))}

        {/* Mid extrusion bevel */}
        {layout.cells.map((cell, idx) => (
          <rect
            key={`et-${idx}`}
            x={startX + cell.x}
            y={originY + cell.y + 2}
            width={scale}
            height={scale}
            fill={extrudeTop}
          />
        ))}

        {/* Multi-row beveled metallic/crystalline pixel letter faces */}
        {layout.cells.map((cell, idx) => (
          <rect
            key={`f-${idx}`}
            x={startX + cell.x}
            y={originY + cell.y}
            width={scale}
            height={scale}
            fill={faceColors[Math.min(6, Math.max(0, cell.row))]}
          />
        ))}

        {/* Top-edge specular pixel glint on row 0 */}
        {layout.cells
          .filter((cell) => cell.row === 0)
          .map((cell, idx) => (
            <rect
              key={`sp-${idx}`}
              x={startX + cell.x}
              y={originY + cell.y}
              width={scale}
              height={1}
              fill={specular}
            />
          ))}
      </g>
    );
  }
);
PixelTitleWordLayer.displayName = 'PixelTitleWordLayer';

const PIXABYTE_FACE: readonly [string, string, string, string, string, string, string] = [
  '#f0fdff',
  '#a5f3fc',
  '#67e8f9',
  '#38bdf8',
  '#0ea5e9',
  '#0284c7',
  '#0369a1',
];

const REALMS_FACE: readonly [string, string, string, string, string, string, string] = [
  '#fef9c3',
  '#fde047',
  '#facc15',
  '#f59e0b',
  '#d97706',
  '#b45309',
  '#92400e',
];

/**
 * Enlarged, centered bespoke 2.5D pixel-art typographic title for the Overview screen.
 * Pure custom letterform artwork with zero icon/crest, transparent over the cosmic sky.
 */
const OverviewGameTitleArt: React.FC<{ compactLandscape: boolean }> = React.memo(
  ({ compactLandscape }) => {
    const viewW = 240;
    const viewH = 68;

    return (
      <div
        data-testid="overview-game-title-art"
        className={`relative mx-auto flex flex-col items-center justify-center select-none pointer-events-none ${
          compactLandscape ? 'w-[250px] sm:w-[300px]' : 'w-[300px] sm:w-[440px] md:w-[500px]'
        }`}
      >
        <h1 className="sr-only">{APP_NAME}</h1>
        <svg
          viewBox={`0 0 ${viewW} ${viewH}`}
          shapeRendering="crispEdges"
          aria-hidden="true"
          className="w-full h-auto overflow-visible drop-shadow-[0_6px_18px_rgba(3,9,24,0.92)]"
        >
          {/* Subtle cosmic star-glints flanking the typography (pure sky shimmer, no icon) */}
          <g opacity="0.92">
            {/* Upper-left cyan pixel star */}
            <rect x="14" y="13" width="2" height="6" fill="#67e8f9" />
            <rect x="12" y="15" width="6" height="2" fill="#67e8f9" />
            <rect x="14" y="15" width="2" height="2" fill="#ffffff" />
            {/* Upper-right gold pixel star */}
            <rect x="224" y="10" width="2" height="6" fill="#fde047" />
            <rect x="222" y="12" width="6" height="2" fill="#fde047" />
            <rect x="224" y="12" width="2" height="2" fill="#ffffff" />
            {/* Lower accents */}
            <rect x="34" y="51" width="2" height="2" fill="#38bdf8" />
            <rect x="204" y="51" width="2" height="2" fill="#facc15" />
            <rect x="40" y="45" width="1" height="1" fill="#e0f2fe" />
            <rect x="199" y="44" width="1" height="1" fill="#fef08a" />
          </g>

          {/* Line 1: PIXABYTE (Crystalline Cyan-Ice 2.5D Pixel Lettering) */}
          <PixelTitleWordLayer
            text="PIXABYTE"
            viewWidth={viewW}
            originY={6}
            scale={4}
            letterGap={4}
            faceColors={PIXABYTE_FACE}
            extrudeTop="#0c4a6e"
            extrudeBot="#082f49"
            outline="#020612"
            specular="#ffffff"
          />

          {/* Thin ornamental stepped pixel divider rule */}
          <g>
            <rect x="44" y="38" width="152" height="3" fill="#020612" />
            <rect x="46" y="39" width="44" height="1" fill="#0284c7" />
            <rect x="90" y="39" width="60" height="1" fill="#67e8f9" />
            <rect x="150" y="39" width="44" height="1" fill="#0284c7" />
            <rect x="116" y="38" width="8" height="3" fill="#020612" />
            <rect x="117" y="39" width="6" height="1" fill="#fde047" />
          </g>

          {/* Line 2: REALMS (Sunforged Gold 2.5D Pixel Lettering) */}
          <PixelTitleWordLayer
            text="REALMS"
            viewWidth={viewW}
            originY={44}
            scale={3}
            letterGap={5}
            faceColors={REALMS_FACE}
            extrudeTop="#78350f"
            extrudeBot="#451a03"
            outline="#020612"
            specular="#ffffff"
          />
        </svg>
      </div>
    );
  }
);
OverviewGameTitleArt.displayName = 'OverviewGameTitleArt';

export const ModeSelection: React.FC<ModeSelectionProps> = ({
  playerName,
  role,
  level,
  xp = 0,
  gems,
  alterbits = 0,
  pixobytes = 0,
  world,
  cropMasteryXp = 0,
  cropMasteryLevel = 1,
  farmablockMasteryXp = 0,
  farmablockMasteryLevel = 1,
  gameConfig = DEFAULT_GAME_CONFIG,
  inventory = [],
  maxInventorySlots = 24,
  equipped = {},
  stats = DEFAULT_HUB_STATS,
  claimedAchievements = [],
  muted = false,
  hapticsEnabled = true,
  touchEnabled = false,
  developerModeEnabled = false,
  showFpsHz = true,
  toastMessage = null,
  onEnterWorld,
  onRenameProfile,
  onRenameWorld,
  onResetWorld: _onResetWorld,
  onExportBackup,
  onPreviewBackup,
  onImportBackup,
  onResetEverything,
  initialTab = 'overview',
  onEquipWearable = () => {},
  onClaimAchievement = () => {},
  onVendorAction = () => {},
  onBuyGemStore = () => {},
  onUpgradeInventorySlots = () => {},
  onToggleMute = () => {},
  onToggleHaptics = () => {},
  onToggleTouch = () => {},
  onToggleDeveloperMode,
  onToggleShowFpsHz,
  onVisualSettingsChange,
  onOpenDeveloperTools: _onOpenDeveloperTools,
}) => {
  void _onResetWorld;
  void _onOpenDeveloperTools;

  const [activeTab, setActiveTab] = useState<HubPageId>(initialTab);
  const [slideDir, setSlideDir] = useState<SlideDirection>('right');
  const orientation = useViewportOrientation();
  const budgets = useHubViewportBudgets();
  const isPortrait = orientation === 'portrait';

  const marketPresence = useAnimatedPresence(activeTab === 'marketplace', { exitMs: 200 });
  const profilePresence = useAnimatedPresence(activeTab === 'profile', { exitMs: 200 });
  const toastPresence = useAnimatedPresence(toastMessage, { exitMs: 155 });
  const overviewReceded = activeTab !== 'overview';

  const readyCount = useMemo(
    () => countReadyAchievements(ACHIEVEMENTS, stats, claimedAchievements),
    [stats, claimedAchievements]
  );

  const nextXp = xpForNextLevel(level);

  const selectTab = (next: HubPageId) => {
    if (next === activeTab) return;
    soundEngine.uiClick();
    setSlideDir(resolveSlideDirection(HUB_PAGE_ORDER, activeTab, next));
    setActiveTab(next);
  };

  return (
    <div
      data-testid="solo-hub-shell"
      className="fixed inset-0 flex flex-col overflow-hidden text-[#ecf6ff] alteria-screen-enter"
    >
      <PlayExploreBackdrop />

      {toastPresence.mounted && toastPresence.renderedValue && (
        <div
          className={`pointer-events-none fixed top-3 left-1/2 -translate-x-1/2 z-50 px-3.5 py-1.5 rounded-[8px] border border-[#38bdf8]/65 bg-[#061830]/95 shadow-lg text-xs text-[#e0f2fe] whitespace-nowrap ${
            toastPresence.isExiting ? 'hud-pill-exit' : 'hud-pill-enter'
          }`}
        >
          {toastPresence.renderedValue}
        </div>
      )}

      {/* Centered Enlarged Custom Pixel-Art Game Title (No Icon) */}
      <header
        className={`hub-overview-shell hub-stagger-1 relative z-10 shrink-0 flex items-center justify-center px-4 ${
          budgets.tightLandscape ? 'pt-2 pb-0.5' : 'pt-5 pb-1 sm:pt-8 sm:pb-2'
        } ${overviewReceded ? 'hub-overview-shell--receded' : ''}`}
      >
        <OverviewGameTitleArt compactLandscape={budgets.tightLandscape} />
      </header>

      <main
        className={`hub-overview-shell relative z-10 flex-1 min-w-0 min-h-0 flex flex-col overflow-hidden ${
          overviewReceded ? 'hub-overview-shell--receded' : ''
        }`}
      >
        <HubWorldsPage
          world={world}
          playerName={playerName}
          readyAchievementsCount={readyCount}
          compactLandscape={budgets.tightLandscape}
          compactWidth={budgets.compactWidth}
          onEnterWorld={onEnterWorld}
          onRenameWorld={onRenameWorld}
          onSelectMarketplace={() => selectTab('marketplace')}
          onSelectProfile={() => selectTab('profile')}
          onUiClick={() => soundEngine.uiClick()}
        />
      </main>

      {/* Full-Viewport Overlapping Scaled Marketplace Page */}
      {marketPresence.mounted && (
        <div
          data-testid="marketplace-fullscreen-shell"
          className={`fixed inset-0 z-30 flex flex-col overflow-hidden ${
            marketPresence.isExiting
              ? 'hub-page-exit-left'
              : slideDir === 'right'
                ? 'hub-page-enter-right'
                : 'hub-page-enter-left'
          }`}
        >
          <button
            type="button"
            data-testid="hub-return-world-btn"
            onClick={() => {
              soundEngine.uiClick();
              onEnterWorld(world?.name ?? 'HOME');
            }}
            className="fixed bottom-4 right-4 z-50 hud-glass-btn px-3.5 py-2 text-[11px] font-pixel font-bold uppercase tracking-wider text-[#ecfeff] cursor-pointer shadow-lg hover:brightness-110 active:scale-95"
          >
            Enter World →
          </button>
          <HubMarketplacePage
            gems={gems}
            alterbits={alterbits}
            cropMasteryLevel={cropMasteryLevel}
            inventory={inventory}
            maxInventorySlots={maxInventorySlots}
            gameConfig={gameConfig}
            compactLandscape={budgets.tightLandscape}
            compactWidth={budgets.compactWidth}
            onExitMarketplace={() => selectTab('overview')}
            onVendorAction={onVendorAction}
            onBuyGemStore={onBuyGemStore}
            onUpgradeInventorySlots={onUpgradeInventorySlots}
            onUiClick={() => soundEngine.uiClick()}
          />
        </div>
      )}

      {/* Full-Viewport Overlapping Scaled Profile Page */}
      {profilePresence.mounted && (
        <div
          data-testid="profile-fullscreen-shell"
          className={`fixed inset-0 z-30 flex flex-col overflow-hidden ${
            profilePresence.isExiting
              ? 'hub-page-exit-right'
              : slideDir === 'right'
                ? 'hub-page-enter-right'
                : 'hub-page-enter-left'
          }`}
        >
          <button
            type="button"
            data-testid="hub-return-world-btn"
            onClick={() => {
              soundEngine.uiClick();
              onEnterWorld(world?.name ?? 'HOME');
            }}
            className="fixed bottom-4 right-4 z-50 hud-glass-btn px-3.5 py-2 text-[11px] font-pixel font-bold uppercase tracking-wider text-[#ecfeff] cursor-pointer shadow-lg hover:brightness-110 active:scale-95"
          >
            Enter World →
          </button>
          <HubProfilePage
            playerName={playerName}
            role={role}
            level={level}
            xp={xp}
            nextXp={nextXp}
            gems={gems}
            alterbits={alterbits}
            pixobytes={pixobytes}
            ownedWorldName={world?.name ?? null}
            cropMasteryXp={cropMasteryXp}
            cropMasteryLevel={cropMasteryLevel}
            farmablockMasteryXp={farmablockMasteryXp}
            farmablockMasteryLevel={farmablockMasteryLevel}
            gameConfig={gameConfig}
            inventory={inventory}
            equipped={equipped}
            stats={stats}
            claimedAchievements={claimedAchievements}
            muted={muted}
            hapticsEnabled={hapticsEnabled}
            touchEnabled={touchEnabled}
            developerModeEnabled={developerModeEnabled}
            showFpsHz={showFpsHz}
            isPortrait={isPortrait}
            compactLandscape={budgets.tightLandscape}
            compactWidth={budgets.compactWidth}
            achievementsPageSize={budgets.achievementsPageSize}
            wardrobeAssignPageSize={budgets.wardrobeAssignPageSize}
            onExitProfile={() => selectTab('overview')}
            onRenameProfile={onRenameProfile}
            onEquipWearable={onEquipWearable}
            onClaimAchievement={onClaimAchievement}
            onToggleMute={onToggleMute}
            onToggleHaptics={onToggleHaptics}
            onToggleTouch={onToggleTouch}
            onToggleDeveloperMode={onToggleDeveloperMode}
            onToggleShowFpsHz={onToggleShowFpsHz}
            onVisualSettingsChange={onVisualSettingsChange}
            onExportBackup={onExportBackup}
            onPreviewBackup={onPreviewBackup}
            onImportBackup={onImportBackup}
            onResetEverything={onResetEverything}
            onUiClick={() => soundEngine.uiClick()}
          />
        </div>
      )}
    </div>
  );
};
