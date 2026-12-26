import React, { useMemo } from 'react';
import { ChevronUp, Lock } from 'lucide-react';
import {
  computePixelWordLayout,
  type EmbossedTextPalette,
} from '@ui/screens/hub/hubProfileBanners.tsx';
import type {
  MarketplaceCategoryId,
  MarketplaceStoreId,
} from '@ui/screens/hub/hubLogic.ts';

export interface PixelOutlinePalette {
  outer: string;
  accent: string;
  rim: string;
  mid: string;
  dark: string;
  bgTop: string;
  bgBot: string;
  borderHex: string;
  slotBgHex: string;
  text: EmbossedTextPalette;
}

export const STORE_PIXEL_PALETTES: Record<MarketplaceStoreId, PixelOutlinePalette> = {
  farmers_market: {
    outer: '#020605',
    accent: '#6ee7b7',
    rim: '#10b981',
    mid: '#059669',
    dark: '#05261a',
    bgTop: '#0b3826',
    bgBot: '#051a12',
    borderHex: '#10b981',
    slotBgHex: '#04120c',
    text: {
      top: '#fefce8',
      mid: '#fde047',
      bot: '#f59e0b',
      extrude: '#065f46',
      shadow: '#010805',
    },
  },
  world_construction: {
    outer: '#02050d',
    accent: '#bae6fd',
    rim: '#38bdf8',
    mid: '#0284c7',
    dark: '#061a36',
    bgTop: '#0c2f59',
    bgBot: '#05142a',
    borderHex: '#38bdf8',
    slotBgHex: '#040e1d',
    text: {
      top: '#f0fdff',
      mid: '#7dd3fc',
      bot: '#0ea5e9',
      extrude: '#0c4a6e',
      shadow: '#01040a',
    },
  },
  special_wardrobe: {
    outer: '#0a0402',
    accent: '#fef08a',
    rim: '#f59e0b',
    mid: '#b45309',
    dark: '#241206',
    bgTop: '#3a1f0b',
    bgBot: '#180c04',
    borderHex: '#f59e0b',
    slotBgHex: '#120903',
    text: {
      top: '#fffbeb',
      mid: '#fde047',
      bot: '#d97706',
      extrude: '#78350f',
      shadow: '#050201',
    },
  },
};

export const CATEGORY_PIXEL_PALETTES: Record<MarketplaceCategoryId, PixelOutlinePalette> = {
  crop_seeds: {
    outer: '#020705',
    accent: '#a7f3d0',
    rim: '#34d399',
    mid: '#059669',
    dark: '#05291c',
    bgTop: '#0c3d29',
    bgBot: '#051c13',
    borderHex: '#34d399',
    slotBgHex: '#04140d',
    text: {
      top: '#ecfdf5',
      mid: '#6ee7b7',
      bot: '#10b981',
      extrude: '#065f46',
      shadow: '#010704',
    },
  },
  farming_toolshed: {
    outer: '#090502',
    accent: '#fde68a',
    rim: '#f59e0b',
    mid: '#b45309',
    dark: '#261405',
    bgTop: '#3a2008',
    bgBot: '#180c03',
    borderHex: '#f59e0b',
    slotBgHex: '#120902',
    text: {
      top: '#fefce8',
      mid: '#fcd34d',
      bot: '#d97706',
      extrude: '#78350f',
      shadow: '#050201',
    },
  },
  consumable_boosting: {
    outer: '#020708',
    accent: '#99f6e4',
    rim: '#2dd4bf',
    mid: '#0d9488',
    dark: '#062626',
    bgTop: '#0b3c3b',
    bgBot: '#041c1b',
    borderHex: '#2dd4bf',
    slotBgHex: '#031414',
    text: {
      top: '#f0fdfa',
      mid: '#5eead4',
      bot: '#14b8a6',
      extrude: '#115e59',
      shadow: '#010607',
    },
  },
  provider_facilities: {
    outer: '#04040f',
    accent: '#c7d2fe',
    rim: '#818cf8',
    mid: '#4f46e5',
    dark: '#141338',
    bgTop: '#1f1d52',
    bgBot: '#0c0b24',
    borderHex: '#818cf8',
    slotBgHex: '#09081c',
    text: {
      top: '#eef2ff',
      mid: '#a5b4fc',
      bot: '#6366f1',
      extrude: '#312e81',
      shadow: '#020208',
    },
  },
  workstation_facilities: {
    outer: '#090402',
    accent: '#fed7aa',
    rim: '#fb923c',
    mid: '#c2410c',
    dark: '#2a1207',
    bgTop: '#401c0b',
    bgBot: '#1c0c04',
    borderHex: '#fb923c',
    slotBgHex: '#120703',
    text: {
      top: '#fff7ed',
      mid: '#fdba74',
      bot: '#ea580c',
      extrude: '#7c2d12',
      shadow: '#050201',
    },
  },
  world_utilities: {
    outer: '#02060e',
    accent: '#bae6fd',
    rim: '#38bdf8',
    mid: '#0284c7',
    dark: '#061c36',
    bgTop: '#0b325c',
    bgBot: '#041428',
    borderHex: '#38bdf8',
    slotBgHex: '#030e1c',
    text: {
      top: '#f0f9ff',
      mid: '#7dd3fc',
      bot: '#0ea5e9',
      extrude: '#075985',
      shadow: '#010409',
    },
  },
  decorating: {
    outer: '#0c030a',
    accent: '#fbcfe8',
    rim: '#f472b6',
    mid: '#be185d',
    dark: '#2a0a1e',
    bgTop: '#42122f',
    bgBot: '#1c0714',
    borderHex: '#f472b6',
    slotBgHex: '#14050e',
    text: {
      top: '#fdf2f8',
      mid: '#f9a8d4',
      bot: '#ec4899',
      extrude: '#831843',
      shadow: '#070205',
    },
  },
};

export const MARKETPLACE_HEADER_PALETTE: EmbossedTextPalette = {
  top: '#f0f9ff',
  mid: '#7dd3fc',
  bot: '#38bdf8',
  extrude: '#0369a1',
  shadow: '#020612',
};

/**
 * Custom crisp 7-row bitmap pixel text with stepped dark outline, 2.5D extrusion,
 * and 3-tone vertical bevel shading strictly following the Marketplace/Overview signboard style.
 */
export const PixelOutlinedText: React.FC<{
  text: string;
  palette: EmbossedTextPalette;
  outlineColor?: string;
  scale?: number;
  letterGap?: number;
  className?: string;
  align?: 'left' | 'center';
}> = React.memo(
  ({
    text,
    palette,
    outlineColor = '#020612',
    scale = 2,
    letterGap = 2,
    className = 'h-[18px] sm:h-[22px] w-auto',
    align = 'left',
  }) => {
    const pad = 2;
    const layout = useMemo(
      () => computePixelWordLayout(text, scale, letterGap),
      [text, scale, letterGap]
    );
    const viewW = Math.max(12, layout.width + pad * 2);
    const viewH = layout.height + pad * 2 + 2;

    return (
      <svg
        viewBox={`0 0 ${viewW} ${viewH}`}
        preserveAspectRatio={align === 'center' ? 'xMidYMid meet' : 'xMinYMid meet'}
        shapeRendering="crispEdges"
        aria-hidden="true"
        className={`pixelated shrink-0 max-w-full overflow-visible ${className}`}
      >
        {/* Pass 1: Stepped pixel outer outline + drop shadow */}
        {layout.cells.map((cell, idx) => (
          <rect
            key={`o-${idx}`}
            x={pad + cell.x - 1}
            y={pad + cell.y - 1}
            width={scale + 2}
            height={scale + 4}
            fill={outlineColor}
          />
        ))}
        {/* Pass 2: Deep underside shadow */}
        {layout.cells.map((cell, idx) => (
          <rect
            key={`s-${idx}`}
            x={pad + cell.x}
            y={pad + cell.y + 2}
            width={scale}
            height={scale}
            fill={palette.shadow}
          />
        ))}
        {/* Pass 3: 2.5D extrusion thickness */}
        {layout.cells.map((cell, idx) => (
          <rect
            key={`e-${idx}`}
            x={pad + cell.x}
            y={pad + cell.y + 1}
            width={scale}
            height={scale}
            fill={palette.extrude}
          />
        ))}
        {/* Pass 4: Multi-tone beveled letter face */}
        {layout.cells.map((cell, idx) => (
          <rect
            key={`f-${idx}`}
            x={pad + cell.x}
            y={pad + cell.y}
            width={scale}
            height={scale}
            fill={cell.row <= 1 ? palette.top : cell.row <= 4 ? palette.mid : palette.bot}
          />
        ))}
      </svg>
    );
  }
);
PixelOutlinedText.displayName = 'PixelOutlinedText';

/**
 * Reusable 4-corner crisp pixel rivets matching the Overview Market/Profile outer frame edges.
 */
export const PixelCornerRivetsSvg: React.FC<{
  palette: Pick<PixelOutlinePalette, 'outer' | 'accent' | 'rim' | 'mid'>;
  inset?: '1' | '1.5';
}> = React.memo(({ palette, inset = '1' }) => {
  const pos =
    inset === '1.5'
      ? {
          tl: 'top-1.5 left-1.5',
          tr: 'top-1.5 right-1.5',
          bl: 'bottom-1.5 left-1.5',
          br: 'bottom-1.5 right-1.5',
        }
      : {
          tl: 'top-1 left-1',
          tr: 'top-1 right-1',
          bl: 'bottom-1 left-1',
          br: 'bottom-1 right-1',
        };
  return (
    <>
      <svg
        viewBox="0 0 6 6"
        className={`pointer-events-none absolute ${pos.tl} w-2 h-2 pixelated z-20`}
        shapeRendering="crispEdges"
        aria-hidden="true"
      >
        <rect x="0" y="0" width="5" height="5" fill={palette.outer} />
        <rect x="1" y="1" width="3" height="3" fill={palette.rim} />
        <rect x="1" y="1" width="2" height="1" fill={palette.accent} />
      </svg>
      <svg
        viewBox="0 0 6 6"
        className={`pointer-events-none absolute ${pos.tr} w-2 h-2 pixelated z-20`}
        shapeRendering="crispEdges"
        aria-hidden="true"
      >
        <rect x="1" y="0" width="5" height="5" fill={palette.outer} />
        <rect x="2" y="1" width="3" height="3" fill={palette.rim} />
        <rect x="2" y="1" width="2" height="1" fill={palette.accent} />
      </svg>
      <svg
        viewBox="0 0 6 6"
        className={`pointer-events-none absolute ${pos.bl} w-2 h-2 pixelated z-20`}
        shapeRendering="crispEdges"
        aria-hidden="true"
      >
        <rect x="0" y="1" width="5" height="5" fill={palette.outer} />
        <rect x="1" y="2" width="3" height="3" fill={palette.mid} />
        <rect x="1" y="2" width="2" height="1" fill={palette.rim} />
      </svg>
      <svg
        viewBox="0 0 6 6"
        className={`pointer-events-none absolute ${pos.br} w-2 h-2 pixelated z-20`}
        shapeRendering="crispEdges"
        aria-hidden="true"
      >
        <rect x="1" y="1" width="5" height="5" fill={palette.outer} />
        <rect x="2" y="2" width="3" height="3" fill={palette.mid} />
        <rect x="2" y="2" width="2" height="1" fill={palette.rim} />
      </svg>
    </>
  );
});
PixelCornerRivetsSvg.displayName = 'PixelCornerRivetsSvg';

/**
 * Stepped pixel-outlined icon pedestal frame inheriting the category/store palette.
 */
export const PixelIconPedestal: React.FC<{
  palette: Pick<PixelOutlinePalette, 'outer' | 'accent' | 'rim' | 'mid' | 'slotBgHex'>;
  sizeClass?: string;
  children: React.ReactNode;
}> = ({ palette, sizeClass = 'w-12 h-12', children }) => (
  <div
    className={`relative shrink-0 ${sizeClass} rounded-[8px] flex items-center justify-center border-2 p-1`}
    style={{
      backgroundColor: palette.slotBgHex,
      borderColor: palette.rim,
      boxShadow: `0 0 0 2px ${palette.outer}, inset 0 1px 0 ${palette.accent}55, inset 0 -2px 0 ${palette.outer}`,
    }}
  >
    {/* Tiny corner pixel highlights */}
    <span
      aria-hidden="true"
      className="pointer-events-none absolute top-[2px] left-[2px] w-[3px] h-[3px]"
      style={{ backgroundColor: palette.accent }}
    />
    <span
      aria-hidden="true"
      className="pointer-events-none absolute top-[2px] right-[2px] w-[3px] h-[3px]"
      style={{ backgroundColor: palette.accent }}
    />
    <span
      aria-hidden="true"
      className="pointer-events-none absolute bottom-[2px] left-[2px] w-[3px] h-[3px]"
      style={{ backgroundColor: palette.mid }}
    />
    <span
      aria-hidden="true"
      className="pointer-events-none absolute bottom-[2px] right-[2px] w-[3px] h-[3px]"
      style={{ backgroundColor: palette.mid }}
    />
    {children}
  </div>
);

export interface StoreThemeTokens {
  pageBg: string;
  pageBackdropStyle?: React.CSSProperties;
  headerBorder: string;
  bannerBorder: string;
  bannerTitleShadow: string;
  emblemBorder: string;
  cardBg: string;
  cardBorder: string;
  cardExpandedBorder: string;
  cardExpandedBg: string;
  slotBg: string;
  accentText: string;
  buyBtn: string;
  presetActive: string;
}

export const STORE_THEMES: Record<MarketplaceStoreId, StoreThemeTokens> = {
  farmers_market: {
    pageBg: 'bg-[#06140e]',
    pageBackdropStyle: {
      backgroundImage:
        'repeating-linear-gradient(0deg, rgba(16,185,129,0.03) 0px, rgba(16,185,129,0.03) 1px, transparent 1px, transparent 22px), radial-gradient(circle at 20% 0%, rgba(16,185,129,0.12), transparent 55%)',
    },
    headerBorder: 'border-[#10b981]/60',
    bannerBorder: 'border-[#10b981]/80 hover:border-[#6ee7b7]',
    bannerTitleShadow: 'drop-shadow-[0_2px_10px_rgba(3,18,12,0.95)]',
    emblemBorder: 'border-[#6ee7b7]/80 bg-[#07241a]',
    cardBg: 'bg-gradient-to-b from-[#0d271c] via-[#081b13] to-[#05120d]',
    cardBorder: 'border-[#0f764e] hover:border-[#34d399]',
    cardExpandedBorder: 'border-[#6ee7b7]',
    cardExpandedBg: 'bg-gradient-to-b from-[#0e2d20] via-[#091f16] to-[#05120d]',
    slotBg: 'bg-[#04100b] border-[#10b981]/65',
    accentText: 'text-emerald-300',
    buyBtn:
      'border-[#6ee7b7] bg-gradient-to-b from-[#10b981] to-[#047857] hover:brightness-110 text-[#fefce8] shadow-[0_3px_0_#022c22,inset_0_1px_0_rgba(255,255,255,0.35)]',
    presetActive: 'bg-emerald-500/25 border-emerald-400 text-emerald-50',
  },
  world_construction: {
    pageBg: 'bg-[#040d1e]',
    pageBackdropStyle: {
      backgroundImage:
        'linear-gradient(rgba(56,189,248,0.055) 1px, transparent 1px), linear-gradient(90deg, rgba(56,189,248,0.055) 1px, transparent 1px), radial-gradient(circle at 80% 0%, rgba(56,189,248,0.14), transparent 55%)',
      backgroundSize: '28px 28px, 28px 28px, 100% 100%',
    },
    headerBorder: 'border-[#38bdf8]/60',
    bannerBorder: 'border-[#38bdf8]/80 hover:border-[#bae6fd]',
    bannerTitleShadow: 'drop-shadow-[0_2px_10px_rgba(4,14,32,0.95)]',
    emblemBorder: 'border-[#bae6fd]/80 bg-[#061b38]',
    cardBg: 'bg-gradient-to-b from-[#0a1e3b] via-[#07152b] to-[#040c1a]',
    cardBorder: 'border-[#0c4a6e] hover:border-[#38bdf8]',
    cardExpandedBorder: 'border-[#7dd3fc]',
    cardExpandedBg: 'bg-gradient-to-b from-[#0d264a] via-[#081933] to-[#040d1c]',
    slotBg: 'bg-[#040b18] border-[#38bdf8]/65',
    accentText: 'text-sky-300',
    buyBtn:
      'border-[#bae6fd] bg-gradient-to-b from-[#0ea5e9] to-[#0369a1] hover:brightness-110 text-white shadow-[0_3px_0_#082f49,inset_0_1px_0_rgba(255,255,255,0.35)]',
    presetActive: 'bg-sky-500/25 border-sky-400 text-sky-50',
  },
  special_wardrobe: {
    pageBg: 'bg-[#140905]',
    pageBackdropStyle: {
      backgroundImage:
        'repeating-linear-gradient(135deg, rgba(245,158,11,0.035) 0px, rgba(245,158,11,0.035) 2px, transparent 2px, transparent 18px), radial-gradient(circle at 50% 0%, rgba(245,158,11,0.14), transparent 60%)',
    },
    headerBorder: 'border-[#f59e0b]/65',
    bannerBorder: 'border-[#f59e0b]/80 hover:border-[#fef08a]',
    bannerTitleShadow: 'drop-shadow-[0_2px_10px_rgba(24,12,5,0.95)]',
    emblemBorder: 'border-[#fef08a]/80 bg-[#261509]',
    cardBg: 'bg-gradient-to-b from-[#29170b] via-[#1c0f07] to-[#120803]',
    cardBorder: 'border-[#92400e] hover:border-[#f59e0b]',
    cardExpandedBorder: 'border-[#fde047]',
    cardExpandedBg: 'bg-gradient-to-b from-[#331c0d] via-[#211208] to-[#120803]',
    slotBg: 'bg-[#0e0703] border-[#f59e0b]/65',
    accentText: 'text-amber-300',
    buyBtn:
      'border-[#fef08a] bg-gradient-to-b from-[#f59e0b] to-[#b45309] hover:brightness-110 text-[#1c0b02] font-bold shadow-[0_3px_0_#451a03,inset_0_1px_0_rgba(255,255,255,0.45)]',
    presetActive: 'bg-amber-500/25 border-amber-400 text-amber-50',
  },
};

export interface StoreProductCardProps {
  storeId: MarketplaceStoreId;
  categoryPalette: PixelOutlinePalette;
  testId: string;
  expanded: boolean;
  onToggleExpand: () => void;
  icon: React.ReactNode;
  name: string;
  unitPriceNode: React.ReactNode;
  ownedBadge?: string;
  locked?: boolean;
  theme: StoreThemeTokens;
  children: React.ReactNode;
}

/**
 * Store-customized Product Presentation Card:
 * - Farmer's Market: Harvest Crate tray with warm notched top beam and botanical bottom rail
 * - World & Construction: Blueprint Schematic spec card with engineering drafting grid + corner brackets
 * - Special Wardrobe: Velvet Showcase pedestal card with golden arch spotlight behind the wearable icon
 */
export const StoreProductCard: React.FC<StoreProductCardProps> = ({
  storeId,
  categoryPalette,
  testId,
  expanded,
  onToggleExpand,
  icon,
  name,
  unitPriceNode,
  ownedBadge,
  locked = false,
  theme,
  children,
}) => {
  const isWardrobe = storeId === 'special_wardrobe';
  const isBlueprint = storeId === 'world_construction';
  const isHarvest = storeId === 'farmers_market';

  const cardSurfaceStyle: React.CSSProperties = isBlueprint
    ? {
        boxShadow: `0 0 0 2px ${categoryPalette.outer}, inset 0 1px 0 ${categoryPalette.accent}35, inset 0 -2px 0 #02050d`,
        backgroundImage:
          'linear-gradient(rgba(56,189,248,0.06) 1px, transparent 1px), linear-gradient(90deg, rgba(56,189,248,0.06) 1px, transparent 1px)',
        backgroundSize: '14px 14px',
      }
    : isWardrobe
      ? {
          boxShadow: `0 0 0 2px ${categoryPalette.outer}, 0 6px 18px rgba(0,0,0,0.55), inset 0 1px 0 ${categoryPalette.accent}45, inset 0 -3px 0 #0a0402`,
        }
      : {
          boxShadow: `0 0 0 2px ${categoryPalette.outer}, inset 0 1px 0 ${categoryPalette.accent}35, inset 0 -3px 0 #020705`,
        };

  if (!expanded) {
    return (
      <button
        type="button"
        data-testid={testId}
        aria-expanded={false}
        onClick={onToggleExpand}
        style={{
          ...cardSurfaceStyle,
          borderColor: categoryPalette.rim,
        }}
        className={`hub-press-btn group relative text-center rounded-[10px] border-2 transition-all duration-150 cursor-pointer overflow-hidden hover:brightness-110 active:translate-y-[1px] ${
          isWardrobe
            ? 'p-3.5 min-h-[156px] flex flex-col items-center justify-between gap-2.5'
            : isBlueprint
              ? 'p-3 min-h-[132px] flex flex-col items-center justify-between gap-2'
              : 'p-3 min-h-[132px] flex flex-col items-center justify-between gap-2'
        } ${locked ? 'opacity-65' : ''} ${theme.cardBg}`}
      >
        {/* Top Store-Identity Trim Accent */}
        {isHarvest && (
          <span
            aria-hidden="true"
            className="pointer-events-none absolute inset-x-0 top-0 h-[4px] opacity-85"
            style={{
              background: `repeating-linear-gradient(90deg, ${categoryPalette.rim} 0px, ${categoryPalette.rim} 8px, ${categoryPalette.mid} 8px, ${categoryPalette.mid} 16px)`,
            }}
          />
        )}
        {isBlueprint && (
          <>
            <span
              aria-hidden="true"
              className="pointer-events-none absolute top-1 left-1 w-2 h-2 border-t-2 border-l-2"
              style={{ borderColor: categoryPalette.accent }}
            />
            <span
              aria-hidden="true"
              className="pointer-events-none absolute top-1 right-1 w-2 h-2 border-t-2 border-r-2"
              style={{ borderColor: categoryPalette.accent }}
            />
            <span
              aria-hidden="true"
              className="pointer-events-none absolute bottom-1 left-1 w-2 h-2 border-b-2 border-l-2"
              style={{ borderColor: categoryPalette.rim }}
            />
            <span
              aria-hidden="true"
              className="pointer-events-none absolute bottom-1 right-1 w-2 h-2 border-b-2 border-r-2"
              style={{ borderColor: categoryPalette.rim }}
            />
          </>
        )}
        {isWardrobe && (
          <>
            <span
              aria-hidden="true"
              className="pointer-events-none absolute inset-x-0 top-0 h-[3px]"
              style={{
                background: `linear-gradient(90deg, transparent, ${categoryPalette.accent}, transparent)`,
              }}
            />
            <span
              aria-hidden="true"
              className="pointer-events-none absolute top-3 left-1/2 -translate-x-1/2 w-20 h-20 rounded-full opacity-20"
              style={{
                background: `radial-gradient(circle, ${categoryPalette.accent} 0%, transparent 70%)`,
              }}
            />
          </>
        )}

        {/* Icon Display Pedestal */}
        <div className="relative mt-1 z-10">
          <PixelIconPedestal
            palette={categoryPalette}
            sizeClass={isWardrobe ? 'w-14 h-14' : 'w-12 h-12'}
          >
            {icon}
          </PixelIconPedestal>
          {locked && (
            <span
              className="absolute -top-1.5 -right-1.5 w-5 h-5 rounded-[5px] bg-[#0a0402] border border-amber-400 flex items-center justify-center text-amber-300 shadow"
              title="Locked"
            >
              <Lock className="w-2.5 h-2.5" />
            </span>
          )}
          {ownedBadge && (
            <span
              className="absolute -bottom-1.5 -right-1.5 rounded-[4px] border px-1 py-0.5 font-mono-num text-[9px] font-bold text-white shadow"
              style={{
                backgroundColor: categoryPalette.mid,
                borderColor: categoryPalette.accent,
              }}
            >
              {ownedBadge}
            </span>
          )}
        </div>

        {/* Name & Unit Price Footer Plaque */}
        <div
          className="relative z-10 w-full min-w-0 pt-2 border-t"
          style={{ borderColor: `${categoryPalette.rim}45` }}
        >
          <div className="text-xs font-bold text-[#f4f8ff] leading-tight line-clamp-2 drop-shadow-[0_1px_0_rgba(0,0,0,0.9)]">
            {name}
          </div>
          <div className="mt-1.5 flex items-center justify-center">{unitPriceNode}</div>
        </div>
      </button>
    );
  }

  return (
    <div
      data-testid={testId}
      aria-expanded={true}
      style={{
        ...cardSurfaceStyle,
        borderColor: categoryPalette.accent,
      }}
      className={`hub-inline-morph relative col-span-2 sm:col-span-2 lg:col-span-2 rounded-[12px] border-2 p-3.5 sm:p-4 flex flex-col gap-3 overflow-hidden ${theme.cardExpandedBg}`}
    >
      <PixelCornerRivetsSvg palette={categoryPalette} inset="1" />

      <button
        type="button"
        onClick={onToggleExpand}
        className="relative z-10 w-full text-left flex items-center justify-between gap-3 cursor-pointer"
      >
        <div className="flex items-center gap-3 min-w-0">
          <PixelIconPedestal
            palette={categoryPalette}
            sizeClass={isWardrobe ? 'w-14 h-14' : 'w-12 h-12'}
          >
            {icon}
          </PixelIconPedestal>
          <div className="min-w-0">
            <div className="text-sm sm:text-[15px] font-bold text-white leading-snug truncate drop-shadow-[0_1px_0_rgba(0,0,0,0.9)]">
              {name}
            </div>
            <div className="mt-0.5 flex items-center gap-2">{unitPriceNode}</div>
          </div>
        </div>
        <span
          aria-label="Collapse product details"
          className="w-8 h-8 rounded-[7px] border-2 bg-black/45 flex items-center justify-center text-white/80 hover:text-white shrink-0"
          style={{ borderColor: `${categoryPalette.rim}99` }}
        >
          <ChevronUp className="w-4 h-4" />
        </span>
      </button>

      <div
        className="relative z-10 pt-2.5 border-t flex flex-col gap-2.5"
        style={{ borderColor: `${categoryPalette.rim}45` }}
      >
        {children}
      </div>
    </div>
  );
};
