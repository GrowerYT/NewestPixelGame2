import React from 'react';
import type { WorldState } from '@bridge/sharedContracts.ts';
import {
  type EmbossedTextPalette,
  HubVisualBannerButton,
  PixelEmbossedSignWord,
} from '@ui/screens/hub/hubProfileBanners.tsx';

export interface HubWorldsPageProps {
  world: WorldState | null;
  playerName: string;
  readyAchievementsCount?: number;
  compactLandscape?: boolean;
  compactWidth?: boolean;
  onEnterWorld: (worldName: string) => void;
  onRenameWorld: (nextName: string) => Promise<{ ok: boolean; error?: string }>;
  onSelectMarketplace: () => void;
  onSelectProfile: () => void;
  onUiClick: () => void;
}

const HOMEWORLD_PALETTE = {
  accent: '#fef08a',
  rim: '#d97706',
  mid: '#b45309',
  dark: '#261405',
  bgTop: '#381f08',
  bgBot: '#150a02',
  plaqueTop: '#2b1605',
  plaqueBot: '#140902',
  plaqueGroove: '#0d0601',
  textPalette: {
    top: '#fefce8',
    mid: '#fde047',
    bot: '#f59e0b',
    extrude: '#92400e',
    shadow: '#050201',
  } satisfies EmbossedTextPalette,
};

const ENTER_BUTTON_PALETTE = {
  accent: '#6ee7b7',
  rim: '#10b981',
  mid: '#059669',
  dark: '#042419',
  plaqueTop: '#0b4a34',
  plaqueBot: '#04261a',
  plaqueGroove: '#02140d',
  textPalette: {
    top: '#ffffff',
    mid: '#fef08a',
    bot: '#fde047',
    extrude: '#065f46',
    shadow: '#010a06',
  } satisfies EmbossedTextPalette,
};

export const HubWorldsPage: React.FC<HubWorldsPageProps> = ({
  world,
  playerName: _playerName,
  readyAchievementsCount = 0,
  compactLandscape = false,
  compactWidth: _compactWidth = false,
  onEnterWorld,
  onRenameWorld: _onRenameWorld,
  onSelectMarketplace,
  onSelectProfile,
  onUiClick,
}) => {
  void _playerName;
  void _compactWidth;
  void _onRenameWorld;

  const selectorGrid = (
    <section
      aria-label="Menu Destinations"
      data-testid="hub-overview-selector-grid"
      className="hub-stagger-3 grid grid-cols-2 gap-2.5 sm:gap-3 shrink-0"
    >
      <HubVisualBannerButton
        kind="marketplace"
        label="Market"
        testId="hub-grid-marketplace"
        ariaLabel="Open Market"
        compact={compactLandscape}
        onClick={() => {
          onUiClick();
          onSelectMarketplace();
        }}
      />
      <HubVisualBannerButton
        kind="profile"
        label="Profile"
        testId="hub-grid-profile"
        ariaLabel="Open Profile"
        badgeCount={readyAchievementsCount}
        compact={compactLandscape}
        onClick={() => {
          onUiClick();
          onSelectProfile();
        }}
      />
    </section>
  );

  if (!world) {
    return (
      <div className="flex-1 min-h-0 flex flex-col justify-center gap-3 p-4 max-w-2xl mx-auto w-full">
        <div className="rounded-[10px] border-2 border-[#d97706]/70 bg-gradient-to-b from-[#381f08] via-[#261405] to-[#150a02] px-5 py-4 text-center text-xs text-[#fde68a] shadow-[0_4px_16px_rgba(0,0,0,0.65),inset_0_1px_0_rgba(255,255,255,0.2)]">
          Loading world...
        </div>
        {selectorGrid}
      </div>
    );
  }

  return (
    <div
      data-testid="hub-world-page"
      className={`flex-1 min-h-0 flex flex-col justify-center max-w-3xl w-full mx-auto ${
        compactLandscape ? 'gap-2.5 px-3 py-1.5' : 'gap-3 sm:gap-3.5 px-3.5 py-2 sm:px-5 sm:py-4'
      } overflow-y-auto no-scrollbar`}
    >
      {/* Full-Width Custom Pixel-Art "My Homeworld" Signboard Banner with Integrated Pixel "ENTER" Button */}
      <section
        data-testid="hub-world-container"
        data-banner-label="My Homeworld"
        aria-label="My Homeworld"
        className={`hub-stagger-2 hub-launch-card relative w-full ${
          compactLandscape ? 'h-[66px] sm:h-[74px]' : 'h-[78px] sm:h-[94px]'
        } rounded-[10px] overflow-hidden flex items-center select-none border-2 border-[#d97706]/85 bg-gradient-to-b from-[#3a2008] via-[#221204] to-[#100802] shadow-[0_6px_22px_rgba(0,0,0,0.72),0_0_24px_rgba(245,158,11,0.16),inset_0_1px_0_rgba(255,255,255,0.24),inset_0_-3px_0_rgba(0,0,0,0.52)]`}
      >
        <h2 data-testid="hub-world-name" className="sr-only">
          My Homeworld
        </h2>

        {/* Full-Bleed Architectural Pixel Plate Highlight & Specular Glass Sheen */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 top-0 h-[2px] opacity-85"
          style={{
            background: `linear-gradient(90deg, transparent 0%, ${HOMEWORLD_PALETTE.accent} 20%, #ffffff 50%, ${HOMEWORLD_PALETTE.accent} 80%, transparent 100%)`,
          }}
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-2 top-1/2 -translate-y-1/2 h-[2px] opacity-25"
          style={{ backgroundColor: HOMEWORLD_PALETTE.rim }}
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 opacity-[0.07]"
          style={{
            background:
              'linear-gradient(112deg, transparent 14%, #ffffff 14%, #ffffff 22%, transparent 22%, transparent 74%, #ffffff 74%, #ffffff 80%, transparent 80%)',
          }}
        />

        {/* Crisp Corner Pixel Rivets pinned cleanly to the outer frame (exact match to Market & Profile) */}
        <svg
          viewBox="0 0 6 6"
          className="pointer-events-none absolute top-1 left-1 w-2 h-2 pixelated z-20"
          shapeRendering="crispEdges"
          aria-hidden="true"
        >
          <rect x="0" y="0" width="5" height="5" fill="#02050e" />
          <rect x="1" y="1" width="3" height="3" fill={HOMEWORLD_PALETTE.rim} />
          <rect x="1" y="1" width="2" height="1" fill={HOMEWORLD_PALETTE.accent} />
        </svg>
        <svg
          viewBox="0 0 6 6"
          className="pointer-events-none absolute top-1 right-1 w-2 h-2 pixelated z-20"
          shapeRendering="crispEdges"
          aria-hidden="true"
        >
          <rect x="1" y="0" width="5" height="5" fill="#02050e" />
          <rect x="2" y="1" width="3" height="3" fill={HOMEWORLD_PALETTE.rim} />
          <rect x="2" y="1" width="2" height="1" fill={HOMEWORLD_PALETTE.accent} />
        </svg>
        <svg
          viewBox="0 0 6 6"
          className="pointer-events-none absolute bottom-1 left-1 w-2 h-2 pixelated z-20"
          shapeRendering="crispEdges"
          aria-hidden="true"
        >
          <rect x="0" y="1" width="5" height="5" fill="#02050e" />
          <rect x="1" y="2" width="3" height="3" fill={HOMEWORLD_PALETTE.mid} />
          <rect x="1" y="2" width="2" height="1" fill={HOMEWORLD_PALETTE.rim} />
        </svg>
        <svg
          viewBox="0 0 6 6"
          className="pointer-events-none absolute bottom-1 right-1 w-2 h-2 pixelated z-20"
          shapeRendering="crispEdges"
          aria-hidden="true"
        >
          <rect x="1" y="1" width="5" height="5" fill="#02050e" />
          <rect x="2" y="2" width="3" height="3" fill={HOMEWORLD_PALETTE.mid} />
          <rect x="2" y="2" width="2" height="1" fill={HOMEWORLD_PALETTE.rim} />
        </svg>

        {/* Left + Center Artwork (Medallion + Struts + "MY HOMEWORLD" Signboard) */}
        <div className="relative z-10 flex h-full w-full items-center gap-1 sm:gap-1.5 px-2 sm:px-2.5 py-1">
          <svg
            viewBox="0 0 186 38"
            preserveAspectRatio="xMidYMid meet"
            className="h-full min-w-0 flex-[186] pixelated pointer-events-none"
            shapeRendering="crispEdges"
            aria-hidden="true"
          >
            {/* Left 2.5D Beveled Emblem Medallion Pedestal */}
            <rect x="1" y="2" width="34" height="34" fill="#020612" />
            <rect x="2" y="3" width="32" height="32" fill={HOMEWORLD_PALETTE.bgTop} />
            <rect x="2" y="19" width="32" height="16" fill={HOMEWORLD_PALETTE.bgBot} />
            <rect x="3" y="3" width="30" height="1" fill={HOMEWORLD_PALETTE.accent} opacity="0.95" />
            <rect x="3" y="4" width="30" height="1" fill="#ffffff" opacity="0.28" />
            {/* Lower-right 2.5D thickness shadow */}
            <rect x="2" y="33" width="32" height="2" fill={HOMEWORLD_PALETTE.dark} />
            <rect x="33" y="4" width="1" height="30" fill={HOMEWORLD_PALETTE.dark} />
            <rect x="2" y="34" width="32" height="1" fill={HOMEWORLD_PALETTE.rim} opacity="0.8" />
            {/* Medallion corner studs */}
            <rect x="1" y="2" width="2" height="2" fill={HOMEWORLD_PALETTE.accent} />
            <rect x="33" y="2" width="2" height="2" fill={HOMEWORLD_PALETTE.accent} />
            <rect x="1" y="34" width="2" height="2" fill={HOMEWORLD_PALETTE.rim} />
            <rect x="33" y="34" width="2" height="2" fill={HOMEWORLD_PALETTE.rim} />

            {/* Hand-Crafted Sanctuary Homeworld Island & Portal Emblem */}
            {/* Night sky stars inside medallion */}
            <rect x="5" y="7" width="1" height="1" fill="#fef08a" />
            <rect x="28" y="6" width="2" height="2" fill="#bae6fd" />
            <rect x="29" y="6" width="1" height="1" fill="#ffffff" />
            <rect x="9" y="10" width="1" height="1" fill="#7dd3fc" opacity="0.9" />
            <rect x="25" y="11" width="1" height="1" fill="#fef08a" opacity="0.8" />
            {/* Subtle blue twilight sky backdrop patch */}
            <rect x="4" y="6" width="28" height="16" fill="#071d38" opacity="0.72" />
            <rect x="4" y="13" width="28" height="9" fill="#0c2d52" opacity="0.55" />
            {/* Floating Sanctuary Island Grass & Rock Base */}
            <rect x="6" y="22" width="24" height="3" fill="#10b981" />
            <rect x="7" y="22" width="22" height="1" fill="#6ee7b7" />
            <rect x="8" y="25" width="20" height="3" fill="#78350f" />
            <rect x="10" y="28" width="16" height="2" fill="#57534e" />
            <rect x="13" y="30" width="10" height="2" fill="#44403c" />
            <rect x="16" y="32" width="4" height="1" fill="#292524" />
            {/* Glowing Core Crystal Beneath Island */}
            <rect x="17" y="29" width="2" height="2" fill="#38bdf8" />
            <rect x="17" y="29" width="1" height="1" fill="#e0f2fe" />
            {/* Sanctuary Cottage / WorldCore Shrine */}
            <rect x="9" y="15" width="9" height="7" fill="#d97706" />
            <rect x="10" y="16" width="7" height="6" fill="#92400e" />
            {/* Pitched Slate-Gold Roof */}
            <rect x="8" y="14" width="11" height="2" fill="#0284c7" />
            <rect x="10" y="12" width="7" height="2" fill="#38bdf8" />
            <rect x="12" y="11" width="3" height="1" fill="#bae6fd" />
            {/* Warm Golden Window */}
            <rect x="12" y="18" width="3" height="4" fill="#fef08a" />
            <rect x="13" y="18" width="1" height="2" fill="#ffffff" />
            {/* Right Mini Entrance Portal Arch */}
            <rect x="20" y="15" width="7" height="7" fill="#0f172a" />
            <rect x="21" y="14" width="5" height="1" fill="#fde047" />
            <rect x="20" y="15" width="1" height="7" fill="#d97706" />
            <rect x="26" y="15" width="1" height="7" fill="#d97706" />
            <rect x="21" y="16" width="5" height="6" fill="#06b6d4" />
            <rect x="22" y="17" width="3" height="4" fill="#67e8f9" />
            <rect x="23" y="17" width="1" height="2" fill="#ffffff" />
            {/* Tiny Emerald Sapling */}
            <rect x="6" y="20" width="1" height="2" fill="#78350f" />
            <rect x="5" y="18" width="3" height="2" fill="#34d399" />
            <rect x="6" y="17" width="1" height="1" fill="#a7f3d0" />

            {/* Riveted Architectural Connector Struts linking Medallion -> Signboard */}
            <rect x="35" y="10" width="4" height="3" fill="#020612" />
            <rect x="35" y="11" width="4" height="1" fill={HOMEWORLD_PALETTE.rim} />
            <rect x="35" y="25" width="4" height="3" fill="#020612" />
            <rect x="35" y="26" width="4" height="1" fill={HOMEWORLD_PALETTE.rim} />

            {/* Center Texture-Incorporated 2.5D Signboard Plaque ("MY HOMEWORLD") */}
            <rect x="39" y="3" width="142" height="32" fill="#020612" />
            {/* Raised metallic bezel */}
            <rect x="40" y="4" width="140" height="30" fill={HOMEWORLD_PALETTE.rim} />
            <rect x="40" y="4" width="140" height="1" fill={HOMEWORLD_PALETTE.accent} />
            <rect x="40" y="5" width="1" height="28" fill={HOMEWORLD_PALETTE.accent} opacity="0.8" />
            <rect x="40" y="33" width="140" height="1" fill="#020612" opacity="0.85" />
            <rect x="179" y="5" width="1" height="28" fill="#020612" opacity="0.7" />
            {/* Recessed engraved signboard well */}
            <rect x="42" y="6" width="136" height="26" fill={HOMEWORLD_PALETTE.plaqueTop} />
            <rect x="42" y="19" width="136" height="13" fill={HOMEWORLD_PALETTE.plaqueBot} />
            {/* Subtle horizontal fluted surface texture lines */}
            <rect x="42" y="9" width="136" height="1" fill={HOMEWORLD_PALETTE.plaqueGroove} opacity="0.32" />
            <rect x="42" y="13" width="136" height="1" fill={HOMEWORLD_PALETTE.plaqueGroove} opacity="0.28" />
            <rect x="42" y="17" width="136" height="1" fill={HOMEWORLD_PALETTE.plaqueGroove} opacity="0.32" />
            <rect x="42" y="21" width="136" height="1" fill={HOMEWORLD_PALETTE.plaqueGroove} opacity="0.28" />
            <rect x="42" y="25" width="136" height="1" fill={HOMEWORLD_PALETTE.plaqueGroove} opacity="0.35" />
            {/* Inner recess top shadow & lower catchlight */}
            <rect x="42" y="6" width="136" height="1" fill="#01040a" opacity="0.7" />
            <rect x="42" y="7" width="1" height="24" fill="#01040a" opacity="0.45" />
            <rect x="42" y="31" width="136" height="1" fill={HOMEWORLD_PALETTE.accent} opacity="0.3" />

            {/* 4 Corner Mounting Nails inside Plaque */}
            <rect x="43" y="7" width="2" height="2" fill="#f59e0b" />
            <rect x="43" y="7" width="1" height="1" fill="#ffffff" opacity="0.8" />
            <rect x="175" y="7" width="2" height="2" fill="#f59e0b" />
            <rect x="175" y="7" width="1" height="1" fill="#ffffff" opacity="0.8" />
            <rect x="43" y="29" width="2" height="2" fill="#b45309" />
            <rect x="175" y="29" width="2" height="2" fill="#b45309" />

            {/* 2.5D Embossed Pixel-Art Word Etched Directly Into Signboard */}
            <PixelEmbossedSignWord
              text="My Homeworld"
              plaqueX={42}
              plaqueWidth={136}
              originY={9}
              scale={2}
              letterGap={1}
              palette={HOMEWORLD_PALETTE.textPalette}
            />

            {/* Thematic Inlaid Pixel Filigree Underline with Golden Star Clasp */}
            <g>
              <rect x="52" y="27" width="50" height="1" fill="#f59e0b" opacity="0.85" />
              <rect x="58" y="28" width="42" height="1" fill="#92400e" opacity="0.72" />
              <rect x="118" y="27" width="50" height="1" fill="#f59e0b" opacity="0.85" />
              <rect x="120" y="28" width="42" height="1" fill="#92400e" opacity="0.72" />
              {/* Centered Astral-Gold Clasp */}
              <rect x="107" y="27" width="6" height="1" fill="#fde047" />
              <rect x="109" y="26" width="2" height="3" fill="#fef08a" />
              <rect x="109" y="27" width="2" height="1" fill="#ffffff" />
            </g>

            {/* Right Riveted Architectural Connector Struts linking Signboard -> ENTER Button */}
            <rect x="181" y="10" width="5" height="3" fill="#020612" />
            <rect x="181" y="11" width="5" height="1" fill={HOMEWORLD_PALETTE.rim} />
            <rect x="181" y="25" width="5" height="3" fill="#020612" />
            <rect x="181" y="26" width="5" height="1" fill={HOMEWORLD_PALETTE.rim} />
          </svg>

          {/* Integrated Matching Pixel-Art "ENTER" Action Plaque Button */}
          <button
            type="button"
            data-testid="hub-enter-world-btn"
            aria-label="Enter My Homeworld"
            onClick={() => {
              onUiClick();
              onEnterWorld(world.name);
            }}
            className="hub-press-btn group relative h-full min-h-[44px] flex-[78] shrink-0 cursor-pointer rounded-[6px] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#6ee7b7] focus-visible:ring-offset-1 focus-visible:ring-offset-[#100802] transition-transform duration-150 hover:brightness-110 active:translate-y-[1px] active:scale-[0.98]"
          >
            <span className="sr-only">Enter</span>
            <svg
              viewBox="0 0 78 38"
              preserveAspectRatio="xMidYMid meet"
              className="h-full w-full pixelated pointer-events-none drop-shadow-[0_2px_6px_rgba(0,0,0,0.65)]"
              shapeRendering="crispEdges"
              aria-hidden="true"
            >
              {/* Outer dark frame matching plaque height (y=3..35) */}
              <rect x="0" y="3" width="78" height="32" fill="#020612" />
              {/* Raised Emerald Metallic Bezel */}
              <rect x="1" y="4" width="76" height="30" fill={ENTER_BUTTON_PALETTE.rim} />
              <rect x="1" y="4" width="76" height="1" fill={ENTER_BUTTON_PALETTE.accent} />
              <rect x="1" y="5" width="1" height="28" fill={ENTER_BUTTON_PALETTE.accent} opacity="0.85" />
              <rect x="1" y="33" width="76" height="1" fill="#020612" opacity="0.85" />
              <rect x="76" y="5" width="1" height="28" fill="#020612" opacity="0.72" />
              {/* Inner Emerald Beveled Face Well */}
              <rect x="3" y="6" width="72" height="26" fill={ENTER_BUTTON_PALETTE.plaqueTop} />
              <rect x="3" y="19" width="72" height="13" fill={ENTER_BUTTON_PALETTE.plaqueBot} />
              {/* Subtle Fluted Horizontal Texture Grooves */}
              <rect x="3" y="9" width="72" height="1" fill={ENTER_BUTTON_PALETTE.plaqueGroove} opacity="0.28" />
              <rect x="3" y="13" width="72" height="1" fill={ENTER_BUTTON_PALETTE.plaqueGroove} opacity="0.24" />
              <rect x="3" y="17" width="72" height="1" fill={ENTER_BUTTON_PALETTE.plaqueGroove} opacity="0.28" />
              <rect x="3" y="21" width="72" height="1" fill={ENTER_BUTTON_PALETTE.plaqueGroove} opacity="0.26" />
              <rect x="3" y="25" width="72" height="1" fill={ENTER_BUTTON_PALETTE.plaqueGroove} opacity="0.32" />
              {/* Top Specular Gloss & Lower Rim Catchlight */}
              <rect x="3" y="6" width="72" height="1" fill="#a7f3d0" opacity="0.45" />
              <rect x="3" y="31" width="72" height="1" fill="#34d399" opacity="0.35" />

              {/* 4 Corner Mounting Nails inside Button */}
              <rect x="4" y="7" width="2" height="2" fill="#fde047" />
              <rect x="4" y="7" width="1" height="1" fill="#ffffff" opacity="0.85" />
              <rect x="72" y="7" width="2" height="2" fill="#fde047" />
              <rect x="72" y="7" width="1" height="1" fill="#ffffff" opacity="0.85" />
              <rect x="4" y="29" width="2" height="2" fill="#10b981" />
              <rect x="72" y="29" width="2" height="2" fill="#10b981" />

              {/* Crisp Pixel Play Chevron on the left of ENTER */}
              <g>
                <rect x="8" y="12" width="1" height="10" fill="#010a06" />
                <rect x="9" y="13" width="1" height="8" fill="#010a06" />
                <rect x="10" y="14" width="1" height="6" fill="#010a06" />
                <rect x="11" y="15" width="1" height="4" fill="#010a06" />

                <rect x="7" y="11" width="1" height="9" fill="#fde047" />
                <rect x="8" y="12" width="1" height="7" fill="#fef08a" />
                <rect x="9" y="13" width="1" height="5" fill="#fde047" />
                <rect x="10" y="14" width="1" height="3" fill="#f59e0b" />
                <rect x="11" y="15" width="1" height="1" fill="#ffffff" />
              </g>

              {/* 2.5D Embossed Pixel-Art "ENTER" Label */}
              <PixelEmbossedSignWord
                text="Enter"
                plaqueX={14}
                plaqueWidth={58}
                originY={10}
                scale={2}
                letterGap={2}
                palette={ENTER_BUTTON_PALETTE.textPalette}
              />

              {/* Bottom Gold-Emerald Trim Accent Bar */}
              <rect x="18" y="27" width="42" height="1" fill="#34d399" opacity="0.85" />
              <rect x="26" y="28" width="26" height="1" fill="#065f46" opacity="0.8" />
            </svg>
          </button>
        </div>
      </section>

      {/* 2-Button Visual Pixel-Art Selector Grid: Market & Profile */}
      {selectorGrid}
    </div>
  );
};
