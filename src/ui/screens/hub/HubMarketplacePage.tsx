import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  ArrowLeft,
  Backpack,
  ChevronRight,
  Clock,
  Minus,
  Plus,
} from 'lucide-react';
import {
  CROP_SPECS,
  FERTILIZER_SPECS,
  GEM_STORE_LISTINGS,
  getItemDef,
  ITEM_IDS,
  type GemStoreListing,
} from '@data/items/index.ts';
import type { GameConfig } from '@data/config/mechanicsConfig.ts';
import { formatHudNumber } from '@data/constants/format.ts';
import type { InventorySlot } from '@bridge/Protocol.ts';
import { getItemIconUrl } from '@client/assets/pixelArt.ts';
import {
  countStandardBackpackSlots,
  getCropMasteryRequiredLevel,
} from '@bridge/sharedContracts.ts';
import { AnimatedCurrencyValue } from '@ui/theme/AnimatedCurrencyValue.tsx';
import { DigiBitsIcon } from '@ui/theme/DigiBitsIcon.tsx';
import { RedGemIcon } from '@ui/theme/RedGemIcon.tsx';
import {
  computePurchasePreview,
  getCategoryMeta,
  getListingsForMarketplaceCategory,
  getListingsForMarketplaceStore,
  getStoreCategories,
  getStoreSupportedCurrencies,
  MARKETPLACE_CURRENCY_META,
  MARKETPLACE_STORES,
  normalizePurchaseQty,
  type MarketplaceCategoryId,
  type MarketplaceCurrency,
  type MarketplaceStoreId,
} from '@ui/screens/hub/hubLogic.ts';
import {
  CATEGORY_PIXEL_PALETTES,
  MARKETPLACE_HEADER_PALETTE,
  PixelCornerRivetsSvg,
  PixelIconPedestal,
  PixelOutlinedText,
  STORE_PIXEL_PALETTES,
  STORE_THEMES,
  StoreProductCard,
  type PixelOutlinePalette,
  type StoreThemeTokens,
} from '@ui/screens/hub/marketplaceTheme.tsx';

import {
  CurrencyGlyph,
  CustomAmountControls,
  EMPTY_STORE_QTYS,
  formatGrowthTimeShort,
  GemListingProductCard,
  loadSavedStoreQtys,
  QTY_STORAGE_KEY,
  STORE_ART,
  type StoreQuantityMap,
  type VendorActionPayload,
} from "@ui/screens/hub/marketplace/marketplaceWidgets.tsx";
import { staggerStyle } from '@ui/theme/MotionPrimitives.tsx';
export type { VendorActionPayload };
export interface HubMarketplacePageProps {
  gems: number;
  alterbits: number;
  cropMasteryLevel: number;
  inventory: InventorySlot[];
  maxInventorySlots: number;
  gameConfig: GameConfig;
  compactLandscape?: boolean;
  compactWidth?: boolean;
  onExitMarketplace?: () => void;
  onVendorAction: (payload: VendorActionPayload) => void;
  onBuyGemStore: (listingId: string, qty?: number) => void;
  onUpgradeInventorySlots: () => void;
  onUiClick: () => void;
}

export const HubMarketplacePage: React.FC<HubMarketplacePageProps> = ({
  gems,
  alterbits,
  cropMasteryLevel,
  inventory,
  maxInventorySlots,
  gameConfig,
  onExitMarketplace,
  onVendorAction,
  onBuyGemStore,
  onUpgradeInventorySlots,
  onUiClick,
}) => {
  const [selectedStore, setSelectedStore] = useState<MarketplaceStoreId | 'directory'>('directory');
  const [selectedCategory, setSelectedCategory] = useState<MarketplaceCategoryId | null>(null);
  const [navDir, setNavDir] = useState<'forward' | 'back'>('forward');
  const [storeQtys, setStoreQtys] = useState<StoreQuantityMap>(loadSavedStoreQtys);
  const [expandedProductKey, setExpandedProductKey] = useState<string | null>(null);

  useEffect(() => {
    try {
      window.sessionStorage.setItem(QTY_STORAGE_KEY, JSON.stringify(storeQtys));
    } catch {
      // Ignore storage quota errors in restricted frames
    }
  }, [storeQtys]);

  const getProductQty = useCallback(
    (storeId: MarketplaceStoreId, productKey: string, maxQty = 99): number => {
      const stored = storeQtys[storeId]?.[productKey];
      return normalizePurchaseQty(stored ?? 1, maxQty);
    },
    [storeQtys]
  );

  const setProductQty = useCallback(
    (storeId: MarketplaceStoreId, productKey: string, rawQty: number, maxQty = 99) => {
      const normalized = normalizePurchaseQty(rawQty, maxQty);
      setStoreQtys((prev) => ({
        ...prev,
        [storeId]: {
          ...prev[storeId],
          [productKey]: normalized,
        },
      }));
    },
    []
  );

  const toggleProductExpanded = (productKey: string) => {
    onUiClick();
    setExpandedProductKey((prev) => (prev === productKey ? null : productKey));
  };

  const openStore = (storeId: MarketplaceStoreId) => {
    onUiClick();
    setNavDir('forward');
    setExpandedProductKey(null);
    setSelectedCategory(null);
    setSelectedStore(storeId);
  };

  const openCategory = (categoryId: MarketplaceCategoryId) => {
    onUiClick();
    setNavDir('forward');
    setExpandedProductKey(null);
    setSelectedCategory(categoryId);
  };

  const exitCategoryToStoreHome = () => {
    onUiClick();
    setNavDir('back');
    setExpandedProductKey(null);
    setSelectedCategory(null);
  };

  const exitStoreToDirectory = () => {
    onUiClick();
    setNavDir('back');
    setExpandedProductKey(null);
    setSelectedCategory(null);
    setSelectedStore('directory');
  };

  const allListings = gameConfig.storeListings ?? GEM_STORE_LISTINGS;

  const qtyByItemId = useMemo(() => {
    const map = new Map<number, number>();
    for (const slot of inventory) {
      if (slot.qty > 0) {
        map.set(slot.itemId, (map.get(slot.itemId) ?? 0) + slot.qty);
      }
    }
    return map;
  }, [inventory]);

  const usedBackpackSlots = useMemo(() => countStandardBackpackSlots(inventory), [inventory]);
  const hasHoe = (qtyByItemId.get(ITEM_IDS.FARMING_HOE) ?? 0) > 0;

  const specialWardrobeListings = useMemo(
    () => getListingsForMarketplaceStore(allListings, 'special_wardrobe'),
    [allListings]
  );

  const getCategoryItemCount = useCallback(
    (categoryId: MarketplaceCategoryId): number => {
      if (categoryId === 'crop_seeds') return CROP_SPECS.length;
      if (categoryId === 'farming_toolshed') return 2;
      if (categoryId === 'consumable_boosting') return FERTILIZER_SPECS.length + 1;
      return getListingsForMarketplaceCategory(allListings, categoryId).length;
    },
    [allListings]
  );

  const handleBuyListing = (listingId: string, qty: number) => {
    onUiClick();
    onBuyGemStore(listingId, qty);
  };

  // ======================== MINIMAL VISUAL DIRECTORY (FULL-SCREEN) ========================
  if (selectedStore === 'directory') {
    return (
      <div
        key={`market-dir-${navDir}`}
        data-testid="hub-marketplace-directory"
        className={`flex-1 min-h-0 flex flex-col overflow-hidden bg-[#040a17] ${
          navDir === 'back' ? 'hub-subview-left' : 'hub-subview-right'
        }`}
        style={{
          backgroundImage:
            'radial-gradient(circle at 50% 0%, rgba(56,189,248,0.12), transparent 55%)',
        }}
      >
        {/* Marketplace Top Bar with Outlined Pixel Title */}
        <header className="shrink-0 h-15 px-3 sm:px-5 bg-[#040c1b]/95 border-b-2 border-[#0284c7]/45 flex items-center justify-between gap-4 shadow-[0_3px_0_#020612]">
          <div className="flex items-center gap-3 min-w-0">
            {onExitMarketplace && (
              <button
                type="button"
                data-testid="marketplace-exit-hub"
                onClick={() => {
                  onUiClick();
                  onExitMarketplace();
                }}
                className="hub-press-btn min-h-[38px] px-3 rounded-[8px] border-2 border-[#38bdf8]/75 bg-[#081934] hover:border-[#bae6fd] text-xs font-pixel text-[#ecf6ff] inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap shrink-0 shadow-[0_0_0_2px_#020612,inset_0_1px_0_rgba(255,255,255,0.2)]"
              >
                <ArrowLeft className="w-4 h-4 shrink-0" />
                <span>Back</span>
              </button>
            )}
            <h1 className="sr-only">Marketplace</h1>
            <PixelOutlinedText
              text="Marketplace"
              palette={MARKETPLACE_HEADER_PALETTE}
              scale={2}
              letterGap={2}
              className="h-[18px] sm:h-[22px] w-auto"
            />
          </div>
        </header>

        {/* 3 Full-Viewport Storefront Banners with Stepped Pixel Outlines, Rivets & Embossed Titles */}
        <div className="flex-1 min-h-0 flex flex-col gap-3.5 p-3 sm:p-5 overflow-y-auto">
          {MARKETPLACE_STORES.map((store, idx) => {
            const art = STORE_ART[store.id];
            const palette = STORE_PIXEL_PALETTES[store.id];
            return (
              <button
                key={store.id}
                type="button"
                data-testid={`marketplace-store-card-${store.id}`}
                onClick={() => openStore(store.id)}
                style={{
                  ...staggerStyle(idx, 36, 140),
                  borderColor: palette.rim,
                  boxShadow: `0 0 0 2px ${palette.outer}, 0 8px 24px rgba(0,0,0,0.68), inset 0 1px 0 ${palette.accent}55`,
                }}
                className="alteria-stagger-item group relative flex-1 min-h-[140px] w-full rounded-[12px] border-2 overflow-hidden text-left cursor-pointer transition-all duration-150 hover:brightness-110 active:translate-y-[1px] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#bae6fd]"
              >
                {/* Storefront Pixel Art Banner Texture */}
                <img
                  src={art.banner}
                  alt={store.title}
                  referrerPolicy="no-referrer"
                  className={`absolute inset-0 w-full h-full object-cover pixelated transition-[filter] duration-200 ${art.bannerPos}`}
                />
                {/* Measured Contrast Scrim for Crisp Title Legibility */}
                <div className="absolute inset-0 bg-gradient-to-r from-[#030712]/90 via-[#030712]/48 to-transparent" />

                <PixelCornerRivetsSvg palette={palette} inset="1.5" />

                {/* Outlined Pixel Emblem + Custom Embossed Store Title Artwork */}
                <div className="relative z-10 h-full px-5 sm:px-8 py-4 flex items-center gap-4 sm:gap-5">
                  <div
                    className="w-16 h-16 sm:w-20 sm:h-20 rounded-[12px] border-2 overflow-hidden shrink-0"
                    style={{
                      borderColor: palette.accent,
                      backgroundColor: palette.slotBgHex,
                      boxShadow: `0 0 0 2px ${palette.outer}, 0 6px 20px rgba(0,0,0,0.75)`,
                    }}
                  >
                    <img
                      src={art.icon}
                      alt=""
                      referrerPolicy="no-referrer"
                      className="w-full h-full object-cover pixelated"
                    />
                  </div>
                  <div className="min-w-0 flex-1">
                    <span className="sr-only">{store.title}</span>
                    <PixelOutlinedText
                      text={store.title}
                      palette={palette.text}
                      outlineColor={palette.outer}
                      scale={2}
                      letterGap={1}
                      className="h-[22px] sm:h-[30px] md:h-[34px] w-auto"
                    />
                  </div>
                </div>
              </button>
            );
          })}
        </div>
      </div>
    );
  }

  // ======================== INDIVIDUAL STOREFRONT & CATEGORY PAGES ========================
  const activeStoreMeta = MARKETPLACE_STORES.find((s) => s.id === selectedStore)!;
  const activeArt = STORE_ART[selectedStore];
  const theme = STORE_THEMES[selectedStore];
  const storePalette = STORE_PIXEL_PALETTES[selectedStore];
  const storeCategories = getStoreCategories(selectedStore);
  const activeCategoryMeta = selectedCategory ? getCategoryMeta(selectedCategory) ?? null : null;
  const activePalette = activeCategoryMeta
    ? CATEGORY_PIXEL_PALETTES[activeCategoryMeta.id]
    : storePalette;
  const isStoreHomepage = activeStoreMeta.hasCategories && !activeCategoryMeta;

  const headerCurrencies: readonly MarketplaceCurrency[] = activeCategoryMeta
    ? [activeCategoryMeta.currency]
    : getStoreSupportedCurrencies(selectedStore);

  const backpackUpgradeCost = 250;
  const backpackAtMax = maxInventorySlots >= 60;
  const backpackPct = Math.min(100, Math.round((usedBackpackSlots / Math.max(1, maxInventorySlots)) * 100));
  const backpackPreview = computePurchasePreview(backpackUpgradeCost, 1, gems, 1);

  return (
    <div
      key={`market-${selectedStore}-${selectedCategory ?? 'home'}-${navDir}`}
      data-testid={
        activeCategoryMeta
          ? `hub-marketplace-category-${activeCategoryMeta.id}`
          : `hub-marketplace-store-${selectedStore}`
      }
      className={`flex-1 min-h-0 flex flex-col overflow-hidden ${theme.pageBg} ${
        navDir === 'back' ? 'hub-subview-left' : 'hub-subview-right'
      }`}
      style={theme.pageBackdropStyle}
    >
      {/* Bespoke Storefront / Category Header */}
      <header
        className="relative shrink-0 h-16 sm:h-[74px] px-3 sm:px-5 border-b-2 overflow-hidden flex items-center justify-between gap-3"
        style={{
          borderColor: activePalette.rim,
          boxShadow: `0 3px 0 ${activePalette.outer}`,
        }}
      >
        <img
          src={activeArt.banner}
          alt=""
          referrerPolicy="no-referrer"
          className={`absolute inset-0 w-full h-full object-cover pixelated opacity-30 pointer-events-none ${activeArt.bannerPos}`}
        />
        <div className="absolute inset-0 bg-gradient-to-r from-black/82 via-black/62 to-black/82 pointer-events-none" />

        {/* Store-Unique Header Trim Strip */}
        {selectedStore === 'farmers_market' && (
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-x-0 bottom-0 h-[4px] opacity-85"
            style={{
              backgroundImage:
                'repeating-linear-gradient(90deg, #10b981 0px, #10b981 12px, #fef08a 12px, #fef08a 24px)',
            }}
          />
        )}
        {selectedStore === 'world_construction' && (
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-x-0 bottom-0 h-[2px]"
            style={{
              background: `linear-gradient(90deg, transparent, ${activePalette.accent}, #ffffff, ${activePalette.accent}, transparent)`,
            }}
          />
        )}
        {selectedStore === 'special_wardrobe' && (
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-x-0 bottom-0 h-[3px]"
            style={{
              background:
                'linear-gradient(90deg, #78350f, #fde047, #fefce8, #fde047, #78350f)',
            }}
          />
        )}

        {/* Left: Back Button + Outlined Icon + Custom Embossed Pixel Title */}
        <div className="relative z-10 flex items-center gap-2.5 sm:gap-3 min-w-0">
          {activeCategoryMeta ? (
            <button
              type="button"
              data-testid="marketplace-back-store-home"
              onClick={exitCategoryToStoreHome}
              aria-label={`Back to ${activeStoreMeta.title}`}
              style={{
                borderColor: storePalette.rim,
                boxShadow: `0 0 0 2px ${storePalette.outer}`,
              }}
              className="hub-press-btn min-h-[38px] px-3 rounded-[8px] border-2 bg-black/65 hover:bg-black/85 text-xs font-pixel text-white inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap shrink-0"
            >
              <ArrowLeft className="w-4 h-4 shrink-0" />
              <span className="hidden sm:inline">{activeStoreMeta.shortTitle}</span>
            </button>
          ) : (
            <button
              type="button"
              data-testid="marketplace-back-directory"
              onClick={exitStoreToDirectory}
              aria-label="Back to Marketplace"
              style={{
                borderColor: storePalette.rim,
                boxShadow: `0 0 0 2px ${storePalette.outer}`,
              }}
              className="hub-press-btn min-h-[38px] px-3 rounded-[8px] border-2 bg-black/65 hover:bg-black/85 text-xs font-pixel text-white inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap shrink-0"
            >
              <ArrowLeft className="w-4 h-4 shrink-0" />
              <span className="hidden sm:inline">Marketplace</span>
            </button>
          )}

          <PixelIconPedestal
            palette={activePalette}
            sizeClass="w-10 h-10 sm:w-11 sm:h-11"
          >
            {activeCategoryMeta ? (
              <img
                src={getItemIconUrl(activeCategoryMeta.iconItemId)}
                alt=""
                referrerPolicy="no-referrer"
                className="w-7 h-7 sm:w-8 sm:h-8 object-contain pixelated"
              />
            ) : (
              <img
                src={activeArt.icon}
                alt=""
                referrerPolicy="no-referrer"
                className="w-full h-full object-cover pixelated rounded-[4px]"
              />
            )}
          </PixelIconPedestal>

          <div className="min-w-0">
            <h1 className="sr-only">
              {activeCategoryMeta ? activeCategoryMeta.title : activeStoreMeta.title}
            </h1>
            <PixelOutlinedText
              text={activeCategoryMeta ? activeCategoryMeta.title : activeStoreMeta.title}
              palette={activePalette.text}
              outlineColor={activePalette.outer}
              scale={2}
              letterGap={1}
              className="h-[16px] sm:h-[20px] w-auto"
            />
            {activeCategoryMeta && (
              <div className="text-[10.5px] text-white/65 truncate mt-0.5">
                {activeStoreMeta.title}
              </div>
            )}
          </div>
        </div>

        {/* Right: Outlined Read-Only Currency Balances */}
        <div
          className="relative z-10 flex items-center gap-2 shrink-0"
          data-testid={`marketplace-currency-bar-${selectedStore}`}
        >
          {headerCurrencies.map((currency) => {
            const balance = currency === 'alterbits' ? alterbits : gems;
            return (
              <div
                key={currency}
                data-testid={`marketplace-currency-${selectedStore}-${currency}`}
                title={MARKETPLACE_CURRENCY_META[currency].label}
                style={{
                  borderColor: currency === 'gems' ? '#f43f5e' : '#38bdf8',
                  boxShadow: '0 0 0 2px #020612, inset 0 1px 0 rgba(255,255,255,0.18)',
                }}
                className="min-h-[36px] px-3 rounded-[8px] border-2 bg-black/70 inline-flex items-center gap-2 font-mono-num tabular-nums text-xs sm:text-sm font-bold text-white whitespace-nowrap"
              >
                <CurrencyGlyph currency={currency} className="w-4 h-4 shrink-0" />
                <AnimatedCurrencyValue value={balance} />
              </div>
            );
          })}
        </div>
      </header>

      {/* Main Store Body */}
      <div className="flex-1 min-h-0 overflow-y-auto px-3 sm:px-5 py-4 space-y-5">
        {/* ======================== STOREFRONT CATEGORY SELECTOR HOMEPAGE ======================== */}
        {isStoreHomepage && (
          <div className="max-w-4xl mx-auto space-y-4">
            {/* Store-Unique Intro Atmosphere Ribbon */}
            {selectedStore === 'farmers_market' && (
              <div
                className="rounded-[10px] border-2 border-[#10b981]/60 bg-[#082016]/90 px-4 py-2.5 flex items-center justify-between gap-3"
                style={{ boxShadow: '0 0 0 2px #020705' }}
              >
                <span className="text-xs text-emerald-100/90 font-medium">
                  Fresh harvest supplies, crop seeds, and farm tools — priced in Digibits.
                </span>
                <DigiBitsIcon className="w-4 h-4 shrink-0" />
              </div>
            )}
            {selectedStore === 'world_construction' && (
              <div
                className="rounded-[10px] border-2 border-[#38bdf8]/60 bg-[#071933]/90 px-4 py-2.5 flex items-center justify-between gap-3"
                style={{
                  boxShadow: '0 0 0 2px #02050d',
                  backgroundImage:
                    'linear-gradient(rgba(56,189,248,0.06) 1px, transparent 1px), linear-gradient(90deg, rgba(56,189,248,0.06) 1px, transparent 1px)',
                  backgroundSize: '18px 18px',
                }}
              >
                <span className="text-xs text-sky-100/90 font-medium">
                  Engineering modules, power engines, atmospheric rigs, and architectural kits.
                </span>
                <RedGemIcon className="w-4 h-4 shrink-0" />
              </div>
            )}

            <div
              data-testid={`marketplace-category-selector-${selectedStore}`}
              className="grid grid-cols-1 sm:grid-cols-2 gap-3.5"
            >
              {storeCategories.map((cat, idx) => {
                const count = getCategoryItemCount(cat.id);
                const currencyLabel = MARKETPLACE_CURRENCY_META[cat.currency].label;
                const catPalette = CATEGORY_PIXEL_PALETTES[cat.id];
                const isBlueprint = selectedStore === 'world_construction';

                return (
                  <button
                    key={cat.id}
                    type="button"
                    data-testid={`marketplace-category-card-${cat.id}`}
                    onClick={() => openCategory(cat.id)}
                    style={{
                      ...staggerStyle(idx, 28, 160),
                      borderColor: catPalette.rim,
                      background: `linear-gradient(180deg, ${catPalette.bgTop} 0%, ${catPalette.bgBot} 100%)`,
                      boxShadow: `0 0 0 2px ${catPalette.outer}, 0 6px 18px rgba(0,0,0,0.55), inset 0 1px 0 ${catPalette.accent}45`,
                    }}
                    className="alteria-stagger-item group hub-press-btn relative text-left rounded-[12px] border-2 p-4 flex items-center justify-between gap-4 transition-all duration-150 cursor-pointer min-h-[112px] overflow-hidden hover:brightness-110 active:translate-y-[1px]"
                  >
                    <PixelCornerRivetsSvg palette={catPalette} inset="1" />

                    {/* Store-Specific Surface Motif */}
                    {isBlueprint ? (
                      <div
                        aria-hidden="true"
                        className="pointer-events-none absolute inset-0 opacity-45"
                        style={{
                          backgroundImage: `linear-gradient(${catPalette.accent}18 1px, transparent 1px), linear-gradient(90deg, ${catPalette.accent}18 1px, transparent 1px)`,
                          backgroundSize: '18px 18px',
                        }}
                      />
                    ) : (
                      <div
                        aria-hidden="true"
                        className="pointer-events-none absolute inset-x-0 top-0 h-[4px] opacity-85"
                        style={{
                          background: `repeating-linear-gradient(90deg, ${catPalette.rim} 0px, ${catPalette.rim} 10px, ${catPalette.mid} 10px, ${catPalette.mid} 20px)`,
                        }}
                      />
                    )}

                    <div className="relative z-10 flex items-center gap-3.5 min-w-0">
                      <PixelIconPedestal palette={catPalette} sizeClass="w-14 h-14">
                        <img
                          src={getItemIconUrl(cat.iconItemId)}
                          alt={cat.title}
                          className="w-10 h-10 pixelated object-contain"
                          referrerPolicy="no-referrer"
                        />
                      </PixelIconPedestal>

                      <div className="min-w-0">
                        <span className="sr-only">{cat.title}</span>
                        <PixelOutlinedText
                          text={cat.title}
                          palette={catPalette.text}
                          outlineColor={catPalette.outer}
                          scale={2}
                          letterGap={1}
                          className="h-[16px] sm:h-[18px] w-auto"
                        />
                        <p className="text-xs text-white/75 line-clamp-2 mt-1.5 leading-snug">
                          {cat.subtitle}
                        </p>
                        <div className="mt-2 inline-flex items-center gap-1.5 font-mono-num text-[11px] font-bold text-white/85">
                          <CurrencyGlyph currency={cat.currency} className="w-3.5 h-3.5 shrink-0" />
                          <span>
                            {cat.comingSoon
                              ? `Coming Soon · ${currencyLabel}`
                              : `${count} ${count === 1 ? 'item' : 'items'} · ${currencyLabel}`}
                          </span>
                        </div>
                      </div>
                    </div>

                    <ChevronRight
                      className="relative z-10 w-5 h-5 shrink-0 transition-transform duration-150 group-hover:translate-x-0.5"
                      style={{ color: catPalette.accent }}
                    />
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {/* ======================== 1. FARMER'S MARKET CATEGORIES (DIGIBITS) ======================== */}
        {selectedStore === 'farmers_market' && activeCategoryMeta?.id === 'crop_seeds' && (
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-3 items-start">
            {CROP_SPECS.map((crop) => {
              const reqLv = getCropMasteryRequiredLevel(crop.seedId);
              const unlocked = cropMasteryLevel >= reqLv;
              const ownedSeeds = qtyByItemId.get(crop.seedId) ?? 0;
              const productKey = `seed_${crop.seedId}`;
              const selectedQty = getProductQty('farmers_market', productKey, 100);
              const preview = computePurchasePreview(
                crop.seedAlterbitPrice,
                selectedQty,
                alterbits,
                100
              );

              return (
                <StoreProductCard
                  key={crop.seedId}
                  storeId="farmers_market"
                  categoryPalette={CATEGORY_PIXEL_PALETTES.crop_seeds}
                  testId={`market-seed-${crop.seedId}`}
                  expanded={expandedProductKey === productKey}
                  onToggleExpand={() => toggleProductExpanded(productKey)}
                  theme={theme}
                  locked={!unlocked}
                  name={`${crop.name} Seed`}
                  icon={
                    <img
                      src={getItemIconUrl(crop.seedId)}
                      alt={crop.name}
                      className="w-9 h-9 pixelated"
                      referrerPolicy="no-referrer"
                    />
                  }
                  unitPriceNode={
                    <span className="inline-flex items-center gap-1 font-mono-num tabular-nums text-[11px] font-bold text-[#7dd3fc]">
                      <DigiBitsIcon className="w-3.5 h-3.5 shrink-0" />
                      <span>{formatHudNumber(crop.seedAlterbitPrice)}</span>
                    </span>
                  }
                >
                  <div className="flex items-center gap-2.5 rounded-[8px] border border-emerald-500/25 bg-black/35 px-2.5 py-2 text-xs text-white/85 font-mono-num flex-wrap">
                    <span className="inline-flex items-center gap-1">
                      <img
                        src={getItemIconUrl(crop.cropItemId)}
                        alt={crop.name}
                        className="w-4 h-4 pixelated"
                        referrerPolicy="no-referrer"
                      />
                      <span>Yields {crop.name}</span>
                    </span>
                    <span aria-hidden="true" className="text-white/30">
                      ·
                    </span>
                    <span>Grow {formatGrowthTimeShort(crop.growthTimeSec)}</span>
                    <span aria-hidden="true" className="text-white/30">
                      ·
                    </span>
                    <span>In Bag: {ownedSeeds}</span>
                  </div>

                  {!unlocked ? (
                    <div className="py-2 text-xs font-pixel text-amber-300">
                      Requires Crop Mastery Lv.{reqLv} (Current Lv.{cropMasteryLevel})
                    </div>
                  ) : (
                    <>
                      <CustomAmountControls
                        qty={preview.qty}
                        maxQty={100}
                        presets={[1, 5, 10, 25]}
                        theme={theme}
                        testIdPrefix={`seed-${crop.seedId}`}
                        onChangeQty={(n) => setProductQty('farmers_market', productKey, n, 100)}
                      />
                      <div className="flex items-center justify-between gap-2 pt-1">
                        <div className="font-mono-num tabular-nums">
                          <div className="inline-flex items-center gap-1 text-xs font-bold text-[#7dd3fc]">
                            <DigiBitsIcon className="w-3.5 h-3.5 shrink-0" />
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
                          data-testid={`buy-seed-${crop.seedId}`}
                          disabled={!preview.canAfford}
                          onClick={() => {
                            onUiClick();
                            onVendorAction({
                              action: 'buy_seed',
                              itemId: crop.seedId,
                              qty: preview.qty,
                            });
                          }}
                          className={`hub-press-btn min-h-[38px] px-4 rounded-[8px] border-2 font-pixel text-[11px] cursor-pointer disabled:opacity-40 ${theme.buyBtn}`}
                        >
                          {preview.canAfford ? `Buy ×${preview.qty}` : 'Need Digibits'}
                        </button>
                      </div>
                    </>
                  )}
                </StoreProductCard>
              );
            })}
          </div>
        )}

        {selectedStore === 'farmers_market' && activeCategoryMeta?.id === 'farming_toolshed' && (
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-3 items-start">
            {(() => {
              const hoeKey = 'farming_hoe';
              const hoeQty = getProductQty('farmers_market', hoeKey, 10);
              const hoePreview = computePurchasePreview(50, hoeQty, alterbits, 10);
              return (
                <StoreProductCard
                  storeId="farmers_market"
                  categoryPalette={CATEGORY_PIXEL_PALETTES.farming_toolshed}
                  testId="market-farming-hoe"
                  expanded={expandedProductKey === hoeKey}
                  onToggleExpand={() => toggleProductExpanded(hoeKey)}
                  theme={theme}
                  name="Farming Hoe"
                  icon={
                    <img
                      src={getItemIconUrl(ITEM_IDS.FARMING_HOE)}
                      alt="Farming Hoe"
                      className="w-9 h-9 pixelated"
                      referrerPolicy="no-referrer"
                    />
                  }
                  unitPriceNode={
                    !hasHoe ? (
                      <span className="font-mono-num text-[11px] font-bold text-emerald-300">
                        Free
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1 font-mono-num tabular-nums text-[11px] font-bold text-[#7dd3fc]">
                        <DigiBitsIcon className="w-3.5 h-3.5 shrink-0" />
                        <span>50</span>
                      </span>
                    )
                  }
                >
                  <p className="text-xs text-white/80 leading-relaxed">
                    Equip from your Wardrobe to till soil blocks into fertile farm plots.
                  </p>
                  <div className="text-[11px] font-mono-num text-white/65">
                    Owned: {qtyByItemId.get(ITEM_IDS.FARMING_HOE) ?? 0}
                  </div>
                  {!hasHoe ? (
                    <div className="flex items-center justify-end pt-1">
                      <button
                        type="button"
                        data-testid="market-reclaim-hoe"
                        onClick={() => {
                          onUiClick();
                          onVendorAction({ action: 'reclaim_hoe' });
                        }}
                        className={`hub-press-btn min-h-[38px] px-4 rounded-[8px] border-2 font-pixel text-[11px] cursor-pointer ${theme.buyBtn}`}
                      >
                        Reclaim Free
                      </button>
                    </div>
                  ) : (
                    <>
                      <CustomAmountControls
                        qty={hoePreview.qty}
                        maxQty={10}
                        presets={[1, 2, 5]}
                        theme={theme}
                        testIdPrefix="farming-hoe"
                        onChangeQty={(n) => setProductQty('farmers_market', hoeKey, n, 10)}
                      />
                      <div className="flex items-center justify-between gap-2 pt-1">
                        <div className="font-mono-num tabular-nums">
                          <div className="inline-flex items-center gap-1 text-xs font-bold text-[#7dd3fc]">
                            <DigiBitsIcon className="w-3.5 h-3.5 shrink-0" />
                            <span>{formatHudNumber(hoePreview.totalCost)}</span>
                          </div>
                          <div
                            className={`text-[10.5px] ${
                              hoePreview.canAfford ? 'text-emerald-300/90' : 'text-rose-300'
                            }`}
                          >
                            {hoePreview.canAfford
                              ? `After: ${formatHudNumber(hoePreview.remainingBalance)}`
                              : `Short ${formatHudNumber(Math.abs(hoePreview.remainingBalance))}`}
                          </div>
                        </div>
                        <button
                          type="button"
                          data-testid="market-buy-hoe"
                          disabled={!hoePreview.canAfford}
                          onClick={() => {
                            onUiClick();
                            onVendorAction({ action: 'buy_hoe', qty: hoePreview.qty });
                          }}
                          className={`hub-press-btn min-h-[38px] px-4 rounded-[8px] border-2 font-pixel text-[11px] cursor-pointer disabled:opacity-40 ${theme.buyBtn}`}
                        >
                          {hoePreview.canAfford ? `Buy ×${hoePreview.qty}` : 'Need Digibits'}
                        </button>
                      </div>
                    </>
                  )}
                </StoreProductCard>
              );
            })()}
            {(() => {
              const stationKey = 'fishing_station';
              const owned = qtyByItemId.get(ITEM_IDS.FISHING_STATION) ?? 0;
              const stationQty = getProductQty('farmers_market', stationKey, 5);
              const stationPreview = computePurchasePreview(250, stationQty, alterbits, 5);
              return (
                <StoreProductCard
                  storeId="farmers_market"
                  categoryPalette={CATEGORY_PIXEL_PALETTES.farming_toolshed}
                  testId="market-fishing-station"
                  expanded={expandedProductKey === stationKey}
                  onToggleExpand={() => toggleProductExpanded(stationKey)}
                  theme={theme}
                  name="Fishing Station"
                  icon={
                    <img
                      src={getItemIconUrl(ITEM_IDS.FISHING_STATION)}
                      alt="Fishing Station"
                      className="w-9 h-9 pixelated"
                      referrerPolicy="no-referrer"
                    />
                  }
                  unitPriceNode={
                    <span className="inline-flex items-center gap-1 font-mono-num tabular-nums text-[11px] font-bold text-[#7dd3fc]">
                      <DigiBitsIcon className="w-3.5 h-3.5 shrink-0" />
                      <span>250</span>
                    </span>
                  }
                  ownedBadge={`×${owned}`}
                >
                  <>
                    <p className="text-xs leading-relaxed text-[#cfe7ff]/85">
                      Angler workbench for upgrading leveled Pond Rods from Mk I to Mk V Masterwork
                      using Aquabits, Aqua Bytes, and DigiBits.
                    </p>
                    <CustomAmountControls
                      qty={stationPreview.qty}
                      maxQty={5}
                      presets={[1, 2]}
                      theme={theme}
                      testIdPrefix="fishing-station"
                      onChangeQty={(n) => setProductQty('farmers_market', stationKey, n, 5)}
                    />
                    <div className="mt-1 flex items-center justify-between gap-2">
                      <span className="inline-flex items-center gap-1 font-mono-num text-xs font-bold text-[#7dd3fc]">
                        <DigiBitsIcon className="w-3.5 h-3.5 shrink-0" />
                        <span>{formatHudNumber(stationPreview.totalCost)}</span>
                      </span>
                      <button
                        type="button"
                        data-testid="market-buy-fishing-station"
                        disabled={!stationPreview.canAfford}
                        onClick={() => {
                          onUiClick();
                          onVendorAction({ action: 'buy_fishing_station', qty: stationPreview.qty });
                        }}
                        className={`hub-press-btn min-h-[38px] px-4 rounded-[8px] border-2 font-pixel text-[11px] cursor-pointer disabled:opacity-40 ${theme.buyBtn}`}
                      >
                        {stationPreview.canAfford ? `Buy ×${stationPreview.qty}` : 'Need Digibits'}
                      </button>
                    </div>
                  </>
                </StoreProductCard>
              );
            })()}
          </div>
        )}

        {selectedStore === 'farmers_market' && activeCategoryMeta?.id === 'consumable_boosting' && (
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-3 items-start">
            {(() => {
              const pondKey = 'pond_water';
              const owned = qtyByItemId.get(ITEM_IDS.POND_WATER) ?? 0;
              const selectedQty = getProductQty('farmers_market', pondKey, 100);
              const preview = computePurchasePreview(15, selectedQty, alterbits, 100);
              return (
                <StoreProductCard
                  key="pond_water"
                  storeId="farmers_market"
                  categoryPalette={CATEGORY_PIXEL_PALETTES.consumable_boosting}
                  testId="market-pond-water"
                  expanded={expandedProductKey === pondKey}
                  onToggleExpand={() => toggleProductExpanded(pondKey)}
                  theme={theme}
                  name="Pond Water"
                  icon={
                    <img
                      src={getItemIconUrl(ITEM_IDS.POND_WATER)}
                      alt="Pond Water"
                      className="w-9 h-9 pixelated"
                      referrerPolicy="no-referrer"
                    />
                  }
                  unitPriceNode={
                    <span className="inline-flex items-center gap-1 font-mono-num tabular-nums text-[11px] font-bold text-[#7dd3fc]">
                      <DigiBitsIcon className="w-3.5 h-3.5 shrink-0" />
                      <span>15</span>
                    </span>
                  }
                  ownedBadge={`×${owned}`}
                >
                  <>
                    <p className="text-xs leading-relaxed text-[#cfe7ff]/85">
                      Clear spring water for building Private World ponds. Deeper pools unlock
                      rarer fish tiers and fill your Watering Can.
                    </p>
                    <CustomAmountControls
                      qty={preview.qty}
                      maxQty={100}
                      presets={[5, 10, 25]}
                      theme={theme}
                      testIdPrefix="pond-water"
                      onChangeQty={(n) => setProductQty('farmers_market', pondKey, n, 100)}
                    />
                    <div className="mt-1 flex items-center justify-between gap-2">
                      <span className="inline-flex items-center gap-1 font-mono-num text-xs font-bold text-[#7dd3fc]">
                        <DigiBitsIcon className="w-3.5 h-3.5 shrink-0" />
                        <span>{formatHudNumber(preview.totalCost)}</span>
                      </span>
                      <button
                        type="button"
                        data-testid="market-buy-pond-water"
                        disabled={!preview.canAfford}
                        onClick={() => {
                          onUiClick();
                          onVendorAction({ action: 'buy_pond_water', qty: preview.qty });
                        }}
                        className={`hub-press-btn min-h-[38px] px-4 rounded-[8px] border-2 font-pixel text-[11px] cursor-pointer disabled:opacity-40 ${theme.buyBtn}`}
                      >
                        {preview.canAfford ? `Buy ×${preview.qty}` : 'Need Digibits'}
                      </button>
                    </div>
                  </>
                </StoreProductCard>
              );
            })()}
            {FERTILIZER_SPECS.map((fert) => {
              const fertKey = `fert_${fert.id}`;
              const owned = qtyByItemId.get(fert.id) ?? 0;
              const selectedQty = getProductQty('farmers_market', fertKey, 100);
              const preview = computePurchasePreview(
                fert.cropAlterbitPrice,
                selectedQty,
                alterbits,
                100
              );
              return (
                <StoreProductCard
                  key={fert.id}
                  storeId="farmers_market"
                  categoryPalette={CATEGORY_PIXEL_PALETTES.consumable_boosting}
                  testId={`market-fertilizer-${fert.id}`}
                  expanded={expandedProductKey === fertKey}
                  onToggleExpand={() => toggleProductExpanded(fertKey)}
                  theme={theme}
                  name={fert.name}
                  icon={
                    <img
                      src={getItemIconUrl(fert.id)}
                      alt={fert.name}
                      className="w-9 h-9 pixelated"
                      referrerPolicy="no-referrer"
                    />
                  }
                  unitPriceNode={
                    <span className="inline-flex items-center gap-1 font-mono-num tabular-nums text-[11px] font-bold text-[#7dd3fc]">
                      <DigiBitsIcon className="w-3.5 h-3.5 shrink-0" />
                      <span>{formatHudNumber(fert.cropAlterbitPrice)}</span>
                    </span>
                  }
                >
                  <p className="text-xs text-white/80 leading-relaxed">{fert.description}</p>
                  <div className="text-[11px] font-mono-num text-white/65">In Bag: {owned}</div>
                  <CustomAmountControls
                    qty={preview.qty}
                    maxQty={100}
                    presets={[1, 5, 10, 25]}
                    theme={theme}
                    testIdPrefix={`fert-${fert.id}`}
                    onChangeQty={(n) => setProductQty('farmers_market', fertKey, n, 100)}
                  />
                  <div className="flex items-center justify-between gap-2 pt-1">
                    <div className="font-mono-num tabular-nums">
                      <div className="inline-flex items-center gap-1 text-xs font-bold text-[#7dd3fc]">
                        <DigiBitsIcon className="w-3.5 h-3.5 shrink-0" />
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
                      data-testid={`buy-fertilizer-${fert.id}`}
                      disabled={!preview.canAfford}
                      onClick={() => {
                        onUiClick();
                        onVendorAction({
                          action: 'buy_fertilizer',
                          itemId: fert.id,
                          qty: preview.qty,
                        });
                      }}
                      className={`hub-press-btn min-h-[38px] px-4 rounded-[8px] border-2 font-pixel text-[11px] cursor-pointer disabled:opacity-40 ${theme.buyBtn}`}
                    >
                      {preview.canAfford ? `Buy ×${preview.qty}` : 'Need Digibits'}
                    </button>
                  </div>
                </StoreProductCard>
              );
            })}
          </div>
        )}

        {/* ======================== 2. WORLD & CONSTRUCTION CATEGORIES (GEMS) ======================== */}
        {selectedStore === 'world_construction' && activeCategoryMeta && (
          activeCategoryMeta.comingSoon ? (
            <div
              data-testid={`marketplace-category-coming-soon-${activeCategoryMeta.id}`}
              style={{
                borderColor: CATEGORY_PIXEL_PALETTES[activeCategoryMeta.id].rim,
                background: `linear-gradient(180deg, ${CATEGORY_PIXEL_PALETTES[activeCategoryMeta.id].bgTop} 0%, ${CATEGORY_PIXEL_PALETTES[activeCategoryMeta.id].bgBot} 100%)`,
                boxShadow: `0 0 0 2px ${CATEGORY_PIXEL_PALETTES[activeCategoryMeta.id].outer}`,
              }}
              className="relative max-w-lg mx-auto mt-6 rounded-[14px] border-2 p-6 text-center flex flex-col items-center gap-3.5 overflow-hidden"
            >
              <PixelCornerRivetsSvg
                palette={CATEGORY_PIXEL_PALETTES[activeCategoryMeta.id]}
                inset="1.5"
              />
              <PixelIconPedestal
                palette={CATEGORY_PIXEL_PALETTES[activeCategoryMeta.id]}
                sizeClass="w-14 h-14"
              >
                <Clock
                  className="w-6 h-6"
                  style={{ color: CATEGORY_PIXEL_PALETTES[activeCategoryMeta.id].accent }}
                />
              </PixelIconPedestal>
              <PixelOutlinedText
                text={activeCategoryMeta.title}
                palette={CATEGORY_PIXEL_PALETTES[activeCategoryMeta.id].text}
                outlineColor={CATEGORY_PIXEL_PALETTES[activeCategoryMeta.id].outer}
                scale={2}
                letterGap={1}
                align="center"
                className="h-[18px] w-auto"
              />
              <p className="text-xs text-white/75 leading-relaxed max-w-sm">
                Coming Soon — dedicated crafting and processing workstations are in development for
                a future World &amp; Construction update.
              </p>
              <button
                type="button"
                onClick={exitCategoryToStoreHome}
                className={`hub-press-btn min-h-[40px] mt-1 px-4 rounded-[8px] border-2 font-pixel text-xs inline-flex items-center gap-1.5 cursor-pointer ${theme.buyBtn}`}
              >
                <ArrowLeft className="w-3.5 h-3.5" />
                <span>Back to Categories</span>
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-3 items-start">
              {getListingsForMarketplaceCategory(allListings, activeCategoryMeta.id).map(
                (listing) => (
                  <GemListingProductCard
                    key={listing.id}
                    storeId="world_construction"
                    categoryPalette={CATEGORY_PIXEL_PALETTES[activeCategoryMeta.id]}
                    listing={listing}
                    gems={gems}
                    qty={getProductQty('world_construction', listing.id, 99)}
                    expanded={expandedProductKey === listing.id}
                    theme={theme}
                    onToggleExpand={() => toggleProductExpanded(listing.id)}
                    onChangeQty={(n) => setProductQty('world_construction', listing.id, n, 99)}
                    onBuy={handleBuyListing}
                  />
                )
              )}
            </div>
          )
        )}

        {/* ======================== 3. SPECIAL WARDROBE (ATELIER SHOWCASE GALLERY) ======================== */}
        {selectedStore === 'special_wardrobe' && (
          <div className="max-w-5xl mx-auto space-y-4">
            {/* Featured Royal Atelier Trunk Banner for +5 Backpack Slots */}
            <div
              data-testid="market-backpack-expansion"
              aria-expanded={expandedProductKey === 'backpack_expansion'}
              style={{
                borderColor: storePalette.rim,
                background: 'linear-gradient(135deg, #3a1f0b 0%, #241206 55%, #160a04 100%)',
                boxShadow:
                  '0 0 0 2px #0a0402, 0 8px 24px rgba(0,0,0,0.6), inset 0 1px 0 rgba(254,240,138,0.4)',
              }}
              className="relative rounded-[12px] border-2 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4 overflow-hidden"
            >
              <PixelCornerRivetsSvg palette={storePalette} inset="1" />

              <div className="relative z-10 flex items-center gap-3.5 min-w-0 flex-1">
                <PixelIconPedestal palette={storePalette} sizeClass="w-14 h-14">
                  <Backpack className="w-7 h-7 text-amber-300" />
                </PixelIconPedestal>
                <div className="min-w-0 flex-1">
                  <span className="sr-only">+5 Backpack Slots</span>
                  <PixelOutlinedText
                    text="+5 Backpack Slots"
                    palette={storePalette.text}
                    outlineColor={storePalette.outer}
                    scale={2}
                    letterGap={1}
                    className="h-[15px] sm:h-[18px] w-auto"
                  />
                  <p className="text-xs text-amber-100/75 mt-1">
                    Capacity: <span className="font-mono-num font-bold text-white">{usedBackpackSlots} / {maxInventorySlots}</span> slots (Max 60)
                  </p>
                  <div className="mt-1.5 h-2 w-full max-w-[240px] rounded-[3px] bg-black/60 border border-amber-500/45 overflow-hidden">
                    <div
                      className="h-full bg-gradient-to-r from-amber-500 via-yellow-400 to-amber-200 transition-[width] duration-300"
                      style={{ width: `${backpackPct}%` }}
                    />
                  </div>
                </div>
              </div>

              <div className="relative z-10 flex sm:flex-col items-center sm:items-end justify-between gap-2 shrink-0">
                {!backpackAtMax ? (
                  <span className="inline-flex items-center gap-1 font-mono-num tabular-nums text-xs font-bold text-[#fca5a5]">
                    <RedGemIcon className="w-3.5 h-3.5 shrink-0" />
                    <span>{formatHudNumber(backpackUpgradeCost)}</span>
                  </span>
                ) : (
                  <span className="font-mono-num text-xs font-bold text-emerald-300">Maxed</span>
                )}
                <button
                  type="button"
                  data-testid="market-buy-backpack-expansion"
                  disabled={backpackAtMax || !backpackPreview.canAfford}
                  onClick={() => {
                    onUiClick();
                    onUpgradeInventorySlots();
                  }}
                  className={`hub-press-btn min-h-[40px] px-4 rounded-[8px] border-2 font-pixel text-[11px] whitespace-nowrap cursor-pointer disabled:opacity-40 ${theme.buyBtn}`}
                >
                  {backpackAtMax
                    ? 'Maxed'
                    : backpackPreview.canAfford
                      ? 'Expand +5'
                      : 'Need Gems'}
                </button>
              </div>
            </div>

            {/* Velvet Portrait Pedestal Gallery Grid */}
            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-3.5 items-start">
              {specialWardrobeListings.map((listing) => (
                <GemListingProductCard
                  key={listing.id}
                  storeId="special_wardrobe"
                  categoryPalette={storePalette}
                  listing={listing}
                  gems={gems}
                  qty={getProductQty('special_wardrobe', listing.id, 99)}
                  expanded={expandedProductKey === listing.id}
                  theme={theme}
                  onToggleExpand={() => toggleProductExpanded(listing.id)}
                  onChangeQty={(n) => setProductQty('special_wardrobe', listing.id, n, 99)}
                  onBuy={handleBuyListing}
                />
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
