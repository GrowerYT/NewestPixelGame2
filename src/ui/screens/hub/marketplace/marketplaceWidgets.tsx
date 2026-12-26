import React from "react";
import { Minus, Plus } from "lucide-react";
import { getItemDef, type GemStoreListing } from "@data/items/index.ts";
import { formatHudNumber } from "@data/constants/format.ts";
import { getItemIconUrl } from "@client/assets/pixelArt.ts";
import { AnimatedCurrencyValue } from "@ui/theme/AnimatedCurrencyValue.tsx";
import { DigiBitsIcon } from "@ui/theme/DigiBitsIcon.tsx";
import { RedGemIcon } from "@ui/theme/RedGemIcon.tsx";
import {
  computePurchasePreview,
  MARKETPLACE_CURRENCY_META,
  normalizePurchaseQty,
  type MarketplaceCurrency,
  type MarketplaceStoreId,
} from "@ui/screens/hub/hubLogic.ts";
import {
  StoreProductCard,
  type PixelOutlinePalette,
  type StoreThemeTokens,
} from "@ui/screens/hub/marketplaceTheme.tsx";

export type StoreQuantityMap = Record<MarketplaceStoreId, Record<string, number>>;

export type VendorActionPayload = {
  action:
    | 'reclaim_hoe'
    | 'buy_hoe'
    | 'buy_seed'
    | 'buy_fertilizer'
    | 'buy_pond_water'
    | 'buy_fishing_station'
    | 'sell_crop'
    | 'sell_all_crops';
  itemId?: number;
  qty?: number;
};


export const QTY_STORAGE_KEY = 'alteria_marketplace_store_qtys_v2';

export const EMPTY_STORE_QTYS: StoreQuantityMap = {
  farmers_market: {},
  world_construction: {},
  special_wardrobe: {},
};

export const STORE_ART: Record<
  MarketplaceStoreId,
  { banner: string; icon: string; bannerPos: string }
> = {
  farmers_market: {
    banner: new URL(
      '../../../assets/images/farmers_market_pixel_banner_1798133723786.jpg',
      import.meta.url
    ).href,
    icon: new URL(
      '../../../assets/images/farmers_market_pixel_icon_1798133728056.jpg',
      import.meta.url
    ).href,
    bannerPos: 'object-[center_62%]',
  },
  world_construction: {
    banner: new URL(
      '../../../assets/images/world_construction_pixel_banner_1798133724868.jpg',
      import.meta.url
    ).href,
    icon: new URL(
      '../../../assets/images/world_construction_pixel_icon_1798133727876.jpg',
      import.meta.url
    ).href,
    bannerPos: 'object-[center_62%]',
  },
  special_wardrobe: {
    banner: new URL(
      '../../../assets/images/equipment_adventure_pixel_banner_1798133727815.jpg',
      import.meta.url
    ).href,
    icon: new URL(
      '../../../assets/images/equipment_adventure_pixel_icon_1798133728396.jpg',
      import.meta.url
    ).href,
    bannerPos: 'object-center',
  },
};

export function loadSavedStoreQtys(): StoreQuantityMap {
  try {
    const raw = window.sessionStorage.getItem(QTY_STORAGE_KEY);
    if (!raw) return { ...EMPTY_STORE_QTYS };
    const parsed = JSON.parse(raw) as Partial<StoreQuantityMap>;
    return {
      farmers_market: { ...(parsed.farmers_market ?? {}) },
      world_construction: { ...(parsed.world_construction ?? {}) },
      special_wardrobe: { ...(parsed.special_wardrobe ?? {}) },
    };
  } catch {
    return { ...EMPTY_STORE_QTYS };
  }
}

export function formatGrowthTimeShort(seconds: number): string {
  if (seconds < 60) return `${seconds}s`;
  const mins = Math.floor(seconds / 60);
  const rem = seconds % 60;
  if (mins < 60) return rem > 0 ? `${mins}m ${rem}s` : `${mins}m`;
  const hrs = Math.floor(mins / 60);
  const mRem = mins % 60;
  return mRem > 0 ? `${hrs}h ${mRem}m` : `${hrs}h`;
}

export const CurrencyGlyph: React.FC<{ currency: MarketplaceCurrency; className?: string }> = ({
  currency,
  className = 'w-3.5 h-3.5 shrink-0',
}) => {
  if (currency === 'alterbits') return <DigiBitsIcon className={className} />;
  return <RedGemIcon className={className} />;
};

export const CustomAmountControls: React.FC<{
  qty: number;
  maxQty: number;
  presets: readonly number[];
  theme: StoreThemeTokens;
  disabled?: boolean;
  testIdPrefix: string;
  onChangeQty: (nextQty: number) => void;
}> = ({ qty, maxQty, presets, theme, disabled = false, testIdPrefix, onChangeQty }) => {
  const safeQty = normalizePurchaseQty(qty, maxQty);
  return (
    <div
      className="flex flex-wrap items-center justify-between gap-2"
      onClick={(e) => e.stopPropagation()}
    >
      <div className="inline-flex items-center rounded-[7px] border-2 border-[#020612] bg-black/55 overflow-hidden shadow-[inset_0_1px_0_rgba(255,255,255,0.12)]">
        <button
          type="button"
          data-testid={`${testIdPrefix}-dec`}
          disabled={disabled || safeQty <= 1}
          onClick={() => onChangeQty(safeQty - 1)}
          aria-label="Decrease quantity"
          className="w-8 h-8 flex items-center justify-center text-white/75 hover:text-white hover:bg-white/10 disabled:opacity-30 cursor-pointer"
        >
          <Minus className="w-3.5 h-3.5" />
        </button>
        <input
          type="number"
          min={1}
          max={maxQty}
          step={1}
          disabled={disabled}
          data-testid={`${testIdPrefix}-qty`}
          aria-label="Purchase quantity"
          value={safeQty}
          onChange={(e) => {
            const parsed = Number.parseInt(e.target.value, 10);
            onChangeQty(Number.isFinite(parsed) ? parsed : 1);
          }}
          className="w-12 h-8 bg-transparent text-center font-mono-num tabular-nums text-xs font-bold text-white focus:outline-none [appearance:textfield] [&::-webkit-outer-spin-button]:appearance-none [&::-webkit-inner-spin-button]:appearance-none"
        />
        <button
          type="button"
          data-testid={`${testIdPrefix}-inc`}
          disabled={disabled || safeQty >= maxQty}
          onClick={() => onChangeQty(safeQty + 1)}
          aria-label="Increase quantity"
          className="w-8 h-8 flex items-center justify-center text-white/75 hover:text-white hover:bg-white/10 disabled:opacity-30 cursor-pointer"
        >
          <Plus className="w-3.5 h-3.5" />
        </button>
      </div>

      <div className="flex items-center gap-1">
        {presets.map((preset) => {
          const active = safeQty === preset;
          return (
            <button
              key={preset}
              type="button"
              disabled={disabled || preset > maxQty}
              onClick={() => onChangeQty(preset)}
              className={`px-2 h-7 rounded-[6px] border font-mono-num tabular-nums text-[11px] font-bold cursor-pointer transition-colors disabled:opacity-30 ${
                active
                  ? theme.presetActive
                  : 'bg-black/40 border-white/15 text-white/70 hover:text-white'
              }`}
            >
              ×{preset}
            </button>
          );
        })}
      </div>
    </div>
  );
};

export const GemListingProductCard: React.FC<{
  storeId: MarketplaceStoreId;
  categoryPalette: PixelOutlinePalette;
  listing: GemStoreListing;
  gems: number;
  qty: number;
  expanded: boolean;
  theme: StoreThemeTokens;
  onToggleExpand: () => void;
  onChangeQty: (nextQty: number) => void;
  onBuy: (id: string, qty: number) => void;
}> = ({
  storeId,
  categoryPalette,
  listing,
  gems,
  qty,
  expanded,
  theme,
  onToggleExpand,
  onChangeQty,
  onBuy,
}) => {
  const preview = computePurchasePreview(listing.gemPrice, qty, gems, 99);
  const ctaLabel =
    storeId === 'world_construction'
      ? `Build ×${preview.qty}`
      : storeId === 'special_wardrobe'
        ? `Acquire ×${preview.qty}`
        : `Buy ×${preview.qty}`;

  return (
    <StoreProductCard
      storeId={storeId}
      categoryPalette={categoryPalette}
      testId={`market-listing-${listing.id}`}
      expanded={expanded}
      onToggleExpand={onToggleExpand}
      theme={theme}
      name={listing.name}
      icon={
        <img
          src={getItemIconUrl(listing.iconItemId)}
          alt={listing.name}
          className={
            storeId === 'special_wardrobe'
              ? 'w-10 h-10 pixelated'
              : 'w-9 h-9 pixelated'
          }
          referrerPolicy="no-referrer"
        />
      }
      unitPriceNode={
        <span className="inline-flex items-center gap-1 font-mono-num tabular-nums text-[11px] font-bold text-[#fca5a5]">
          <RedGemIcon className="w-3.5 h-3.5 shrink-0" />
          <span>{formatHudNumber(listing.gemPrice)}</span>
        </span>
      }
    >
      <p className="text-xs text-white/80 leading-relaxed">{listing.description}</p>

      {/* Included items manifest */}
      <div
        className="flex flex-wrap items-center gap-x-2 gap-y-1 rounded-[8px] border bg-black/35 px-2.5 py-2 text-[11px] text-white/85 font-mono-num"
        style={{ borderColor: `${categoryPalette.rim}35` }}
      >
        {listing.grants.map((g, idx) => {
          const def = getItemDef(g.itemId);
          return (
            <span
              key={`${listing.id}-${g.itemId}`}
              className="inline-flex items-center gap-1 text-[11px] text-white/90"
            >
              {idx > 0 && (
                <span aria-hidden="true" className="text-white/30 mr-0.5">
                  ·
                </span>
              )}
              <img
                src={getItemIconUrl(g.itemId)}
                alt={def?.name ?? 'Item'}
                className="w-4 h-4 pixelated shrink-0"
                referrerPolicy="no-referrer"
              />
              <span>
                {g.qty * preview.qty}× {def?.name ?? `#${g.itemId}`}
              </span>
            </span>
          );
        })}
        {listing.randomPool && listing.randomPool.entries.length > 0 && (
          <span className="text-violet-300">
            · +{listing.randomPool.rolls * preview.qty} bonus rolls
          </span>
        )}
      </div>

      <CustomAmountControls
        qty={preview.qty}
        maxQty={99}
        presets={[1, 2, 5, 10]}
        theme={theme}
        testIdPrefix={`market-${listing.id}`}
        onChangeQty={onChangeQty}
      />

      <div className="flex items-center justify-between gap-2 pt-1">
        <div className="min-w-0 font-mono-num tabular-nums">
          <div className="inline-flex items-center gap-1 text-xs font-bold text-[#fca5a5]">
            <RedGemIcon className="w-3.5 h-3.5 shrink-0" />
            <span>{formatHudNumber(preview.totalCost)}</span>
          </div>
          <div
            className={`text-[10.5px] ${
              preview.canAfford ? 'text-emerald-300/90' : 'text-rose-300'
            }`}
          >
            {preview.canAfford
              ? `After: ${formatHudNumber(preview.remainingBalance)}`
              : `Short ${formatHudNumber(Math.abs(preview.remainingBalance))}`}
          </div>
        </div>

        <button
          type="button"
          data-testid={`market-buy-${listing.id}`}
          disabled={!preview.canAfford}
          onClick={() => onBuy(listing.id, preview.qty)}
          className={`hub-press-btn min-h-[38px] px-4 rounded-[8px] border-2 font-pixel text-[11px] whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-40 disabled:pointer-events-none ${theme.buyBtn}`}
        >
          {preview.canAfford ? ctaLabel : 'Need Gems'}
        </button>
      </div>
    </StoreProductCard>
  );
};
