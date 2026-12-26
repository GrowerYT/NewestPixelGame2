/**
 * Alteria Solo Offline Local Engine.
 *
 * Single-profile, single-unique-Homeworld-v2 local host backed by IndexedDB
 * (`alteria_offline_local_v1`) with legacy multi-account save migration,
 * retired-item sanitization, and portable JSON backup/restore.
 */


import {
  ATM_MIN_INTERVAL_MS,
  CATALOG,
  GEM_STORE_LISTINGS,
  ITEM_IDS,
  RETIRED_ITEM_IDS,
  getCoreTokenSpawnChance,
  getCropSpec,
  getFertilizerSpec,
  getItemDef,
  isCropBlock,
  isCropItem,
  isCropSeed,
  isFertilizerItem,
  isShifterOrbItem,
  AQUA_BYTE_CONVERSION_RATE,
  FISHING_STATION_DIGIBITS_PRICE,
  HYDRATED_GROWTH_SPEED_MULT,
  HYDRATED_HARVEST_BAIT_DROP_CHANCE,
  MAX_ANGLER_MASTERY_LEVEL,
  MAX_ROD_MK_RANK,
  MAX_ROD_PERSONAL_LEVEL,
  OVERCLOCK_REMAINING_REDUCTION,
  POND_CODEX_MILESTONES,
  POND_STARTER_KIT_GRANTS,
  POND_WATER_DIGIBITS_PRICE,
  ROD_MK_LABELS,
  TACKLE_BOX_POWER_MILLI_UNITS,
  WATERING_CAN_MAX_CHARGES,
  anglerXpForNextLevel,
  computeRodXpGain,
  getPerfectCatchAquabitBonus,
  getPondBaitSpec,
  getPondFishSpec,
  getPondRodSpec,
  getRodMkUpgradeRecipe,
  isPondFishItemId,
  isPondRodItemId,
  isPondWaterItemId,
  isRodUpgradeReady,
  rodXpForNextLevel,
  rollAtmGems,
  rollAtmIntervalMs,
  rollPondFishCatch,
  rollStoreRandomPool,
  rollTackleBoxBaits,
  rollTackleBoxIntervalMs,
  type RodMkRank,
} from '@data/items/index.ts';
import { measurePondInfo, stepFluidFrontier } from '@authority/kernel/FluidSimulation.ts';
import {
  reconcileTileGemDrops,
  rollGemDropPositionInTile,
  rollItemDropPositionInTile,
} from '@data/constants/gems.ts';
import { ACHIEVEMENTS, getSceneryThemeForOrb, type PlayerStatKey } from '@data/items/store.ts';
import {
  DEFAULT_GAME_CONFIG,
  cloneGameConfig,
  sanitizeGameConfig,
  type GameConfig,
} from '@data/config/mechanicsConfig.ts';
import { MAX_UPGRADED_INVENTORY_SLOTS, MAX_WARDROBE_SLOTS, TILE_SIZE } from '@data/constants/index.ts';
import {
  ATM_POWER_MILLI_UNITS,
  FERTILITY_LEVELS,
  HOMEWORLD_LEGACY_V2_SYSTEM_STRIP_WIDTH,
  HOMEWORLD_LEGACY_V3_SYSTEM_STRIP_WIDTH,
  HOMEWORLD_SCHEMA_VERSION,
  MAX_MATTERAGEN_CYCLE_LEVEL,
  MAX_MATTERAGEN_ENERGETIC_LEVEL,
  MAX_MATTERAGEN_YIELD_LEVEL,
  POWER_CAPACITY_LEVELS,
  WORLD_SIZE_TIERS,
  createMatteragenInstanceId,
  expandHomeworldGrid,
  getEffectiveMatteragenCycleMs,
  getEffectiveMatteragenPowerMilliUnits,
  getFertilityLevelSpec,
  getHomeworldLayoutForWorld,
  getHomeworldPowerSummary,
  getMatteragenCycleLevel,
  getMatteragenEnergeticLevel,
  getMatteragenTrackUpgradeCost,
  getMatteragenYieldLevel,
  getPowerCapacitySpec,
  getProviderStatus,
  getWorldSizeTierSpec,
  isHomeworldProtectedSystemTile,
  isHomeworldV2,
  isInHomeworldBuildArea,
  isMatteragenItemId,
  migrateHomeworldToV4,
  normalizeAtmRecord,
  normalizeMatteragenRecord,
  rollMatteragenYieldV2,
  shiftHomeworldEntities,
  type MatteragenUpgradeTrack,
} from '@authority/kernel/HomeworldService.ts';
import { voidMasteryXpForNextLevel } from '@data/items/dungeon.ts';
import {
  GATEWAY_KEY_SPECS,
  formatGatewayDuration,
  getActiveGatewayState,
  getGatewayKeySpec,
  type GatewayKeySpec,
} from '@data/items/gateway.ts';
import type {
  AuthUserProfile,
  ClientMessage,
  ExchangeSnapshot,
  InventorySlot,
  RemotePlayerState,
  ServerMessage,
  UserRole,
  WorldDrop,
  WorldSummary,
} from '@bridge/Protocol.ts';
import type { EquippedWearables } from '@data/items/ids.ts';
import {
  addMasteryXp,
  addXp,
  canPlaceTile,
  canPlaceWorldCoreVaultbox,
  canPlowTile,
  countStandardBackpackSlots,
  countWardrobeSlots,
  getCropMasteryRequiredLevel,
  getEntrancePortalAt,
  getPlantGrowthState,
  getWardrobeSlotForItem,
  hasEditPermission,
  hasPlacementSupport,
  inBoundsWorld,
  isBedrockRowWorld,
  isDoorBlock,
  isIndestructiblePregenTile,
  isStandardBackpackItem,
  isSystemWorld,
  isWardrobeItem,
  tileIndexIn,
  worldXpForNextLevel,
} from '@authority/kernel/WorldRules.ts';
import {
  APP_VERSION,
  createFullAdminPermissions,
  type ServerIdentityInfo,
} from '@data/constants/version.ts';
import {
  VAULTBOX_SLOT_COUNT,
  generateWorld,
  type WorldState,
} from '@authority/generators/StandardWorldGenerator.ts';
import { IndexedDbOfflineStore, type OfflineKvStore } from '@authority/persistence/StorageAdapter.ts';

import {
  KEY_CONFIG,
  KEY_SOLO_PROFILE,
  KEY_SOLO_WORLD,
  LEGACY_KEY_ACCOUNTS,
  LEGACY_KEY_SESSIONS,
  LEGACY_KEY_WORLD_INDEX,
  LEGACY_KEY_WORLD_PREFIX,
  SOLO_PROFILE_TOKEN,
  buildEmptyExchange,
  buildFreshHomeworld,
  createEmptyStats,
  defaultInventory,
  hydrateAndSanitizeWorld,
  isRetainedItemId,
  normalizeSoloProfileFromLegacy,
  pickLegacyWorld,
  pickPrimaryLegacyAccount,
  randomId,
  sanitizeEquipped,
  sanitizeExplorerName,
  sanitizeInventorySlots,
  sanitizeWorldName,
  type AlteriaSoloBackupV1,
  type BackupPreviewSummary,
  type LegacyOfflineAccountRecord,
  type LegacyOfflineBackupV1,
  type SoloProfileRecord,
  type VirtualServerHost,
} from "@authority/handlers/typesAndHydration.ts";
import { handleAdminAction } from "@authority/handlers/adminHandlers.ts";
import {
  handleClaimMatteragen,
  handleHomeworldUpgrade,
  handleRelocateMatteragen,
  handleToggleGeneratorActive,
  handleUpgradeMatteragenTrack,
} from "@authority/handlers/homeworldHandlers.ts";
import { handleStoreVendorMessage } from "@authority/handlers/storeVendorHandlers.ts";
import { handleTileActionMessage } from "@authority/handlers/tileActionHandlers.ts";
import { handleWorldTileMessage } from "@authority/handlers/worldTileHandlers.ts";

export {
  SOLO_PROFILE_TOKEN,
  sanitizeExplorerName,
  sanitizeWorldName,
  type AlteriaSoloBackupV1,
  type BackupPreviewSummary,
  type SoloProfileRecord,
};

export class LocalVirtualServer {
  private kv: OfflineKvStore;
  private initialized = false;
  private initPromise: Promise<void> | null = null;

  private profile: SoloProfileRecord | null = null;
  private world: WorldState | null = null;
  private worldDamage = new Map<string, number>();
  private worldDrops = new Map<string, WorldDrop>();
  private gameConfig: GameConfig = cloneGameConfig(DEFAULT_GAME_CONFIG);
  private inWorld = false;

  // Active local socket connection
  private activeEmitter: ((msg: ServerMessage) => void) | null = null;
  private activePlayerPose: RemotePlayerState | null = null;
  private tickTimer: ReturnType<typeof setInterval> | null = null;
  private processedTxIds = new Set<string>();
  private gatewayKeySpecs: Readonly<Record<number, GatewayKeySpec>> = GATEWAY_KEY_SPECS;

  constructor(store?: OfflineKvStore) {
    this.kv = store ?? new IndexedDbOfflineStore();
  }

  public setGatewayKeySpecs(specs: Readonly<Record<number, GatewayKeySpec>>): void {
    this.gatewayKeySpecs = specs;
  }

  async initialize(): Promise<void> {
    return this.ensureInitialized();
  }

  async ensureInitialized(): Promise<void> {
    if (this.initialized) return;
    if (this.initPromise) return this.initPromise;
    this.initPromise = (async () => {
      const savedConfig = await this.kv.get<GameConfig>(KEY_CONFIG);
      if (savedConfig) {
        this.gameConfig = sanitizeGameConfig(savedConfig);
      }

      const savedProfile = await this.kv.get<SoloProfileRecord>(KEY_SOLO_PROFILE);
      const savedWorld = await this.kv.get<WorldState>(KEY_SOLO_WORLD);

      if (savedProfile && savedProfile.id) {
        savedProfile.inventory = sanitizeInventorySlots(savedProfile.inventory);
        savedProfile.equipped = sanitizeEquipped(savedProfile.equipped);
        savedProfile.claimedAchievements = (savedProfile.claimedAchievements ?? []).filter((id) =>
          ACHIEVEMENTS.some((a) => a.id === id)
        );
        savedProfile.ownedWorldName =
          sanitizeWorldName(savedProfile.ownedWorldName || savedWorld?.name || '') || 'SANCTUARY';
        savedProfile.developerModeEnabled = Boolean(savedProfile.developerModeEnabled);
        savedProfile.role = savedProfile.developerModeEnabled ? 'admin' : 'player';
        this.profile = savedProfile;
        if (savedWorld && savedWorld.name) {
          const prevSchema = savedWorld.homeworldSchemaVersion ?? 1;
          this.world = hydrateAndSanitizeWorld(savedWorld, savedProfile);
          if ((this.world.homeworldSchemaVersion ?? 1) !== prevSchema) {
            await this.persistWorld();
          }
        } else {
          this.world = buildFreshHomeworld(savedProfile, savedProfile.ownedWorldName);
          await this.persistWorld();
        }
        this.initialized = true;
        return;
      }

      // Auto-migrate legacy multi-account IndexedDB saves if present
      const legacyAccounts = await this.kv.get<LegacyOfflineAccountRecord[]>(LEGACY_KEY_ACCOUNTS);
      const primary = Array.isArray(legacyAccounts) ? pickPrimaryLegacyAccount(legacyAccounts) : null;
      if (primary) {
        const legacyWorldNames = (await this.kv.get<string[]>(LEGACY_KEY_WORLD_INDEX)) ?? [];
        const legacyWorlds: WorldState[] = [];
        for (const rawName of legacyWorldNames) {
          const w = await this.kv.get<WorldState>(LEGACY_KEY_WORLD_PREFIX + rawName);
          if (w && w.name) legacyWorlds.push(w);
        }
        const chosenWorld = pickLegacyWorld(legacyWorlds, primary.ownedWorldName);
        const worldName =
          sanitizeWorldName(chosenWorld?.name || primary.ownedWorldName || '') || 'SANCTUARY';
        const migratedProfile = normalizeSoloProfileFromLegacy(primary, worldName);
        const migratedWorld = chosenWorld
          ? hydrateAndSanitizeWorld(chosenWorld, migratedProfile)
          : buildFreshHomeworld(migratedProfile, worldName);
        migratedProfile.ownedWorldName = migratedWorld.name;

        // Clean legacy multi-account/NEXUS keys and store solo records
        await this.kv.clear();
        this.profile = migratedProfile;
        this.world = migratedWorld;
        await this.kv.set(KEY_CONFIG, this.gameConfig);
        await this.persistProfile();
        await this.persistWorld();
      }

      this.initialized = true;
    })();
    return this.initPromise;
  }

  private async persistProfile(): Promise<void> {
    if (!this.profile) return;
    this.profile.updatedAt = Date.now();
    await this.kv.set(KEY_SOLO_PROFILE, this.profile);
  }

  private async persistWorld(): Promise<void> {
    if (!this.world) return;
    await this.kv.set(KEY_SOLO_WORLD, this.world);
  }

  async flush(): Promise<void> {
    await this.ensureInitialized();
    await Promise.all([this.persistProfile(), this.persistWorld()]);
  }

  async hasSave(): Promise<boolean> {
    await this.ensureInitialized();
    return Boolean(this.profile && this.world);
  }

  async getSnapshot(): Promise<{
    profile: SoloProfileRecord | null;
    world: WorldState | null;
    gameConfig: GameConfig;
  }> {
    await this.ensureInitialized();
    return {
      profile: this.profile ? structuredClone(this.profile) : null,
      world: this.world ? structuredClone(this.world) : null,
      gameConfig: cloneGameConfig(this.gameConfig),
    };
  }

  async getLocalSummary(): Promise<{
    hasSave: boolean;
    explorerName: string | null;
    worldName: string | null;
    level: number;
    worldLevel: number;
  }> {
    await this.ensureInitialized();
    return {
      hasSave: Boolean(this.profile && this.world),
      explorerName: this.profile?.username ?? null,
      worldName: this.world?.name ?? null,
      level: this.profile?.level ?? 1,
      worldLevel: this.world?.worldLevel ?? 1,
    };
  }

  async createInitialProfileAndWorld(
    rawExplorerName: string,
    rawWorldName: string
  ): Promise<
    | { ok: true; profile: SoloProfileRecord; world: WorldState; gameConfig: GameConfig }
    | { ok: false; error: string }
  > {
    await this.ensureInitialized();
    const explorerName = sanitizeExplorerName(rawExplorerName);
    const worldName = sanitizeWorldName(rawWorldName);
    if (explorerName.length < 3 || explorerName.length > 16) {
      return { ok: false, error: 'Explorer Name must be 3–16 characters.' };
    }
    if (worldName.length < 3 || worldName.length > 20) {
      return { ok: false, error: 'World Name must be 3–20 letters, numbers, _ or -.' };
    }
    if (isSystemWorld(worldName)) {
      return { ok: false, error: 'Choose a personal world name (system names are reserved).' };
    }

    const now = Date.now();
    const profile: SoloProfileRecord = {
      id: randomId('solo'),
      username: explorerName,
      role: 'player',
      gems: 0,
      alterbits: 0,
      pixobytes: 0,
      xp: 0,
      level: 1,
      cropMasteryXp: 0,
      cropMasteryLevel: 1,
      farmablockMasteryXp: 0,
      farmablockMasteryLevel: 1,
      inventory: defaultInventory(),
      equipped: {},
      stats: createEmptyStats(),
      claimedAchievements: [],
      unclaimedWl: 0,
      hasClaimedStarterLootbox: false,
      maxInventorySlots: 24,
      ownedWorldName: worldName,
      createdAt: now,
      updatedAt: now,
    };
    const world = buildFreshHomeworld(profile, worldName);
    this.profile = profile;
    this.world = world;
    this.worldDamage.clear();
    this.worldDrops.clear();
    await this.kv.set(KEY_CONFIG, this.gameConfig);
    await this.persistProfile();
    await this.persistWorld();
    return {
      ok: true,
      profile: structuredClone(profile),
      world: structuredClone(world),
      gameConfig: cloneGameConfig(this.gameConfig),
    };
  }

  async renameProfile(
    rawName: string
  ): Promise<{ ok: true; profile: SoloProfileRecord } | { ok: false; error: string }> {
    await this.ensureInitialized();
    if (!this.profile) return { ok: false, error: 'No local profile found.' };
    const clean = sanitizeExplorerName(rawName);
    if (clean.length < 3 || clean.length > 16) {
      return { ok: false, error: 'Explorer Name must be 3–16 characters.' };
    }
    this.profile.username = clean;
    if (this.world?.worldLock) {
      this.world.worldLock.ownerName = clean;
      await this.persistWorld();
    }
    await this.persistProfile();
    this.emitProfile(`Renamed explorer to ${clean}.`);
    return { ok: true, profile: structuredClone(this.profile) };
  }

  async setDeveloperMode(
    enabled: boolean
  ): Promise<{ ok: true; profile: SoloProfileRecord } | { ok: false; error: string }> {
    await this.ensureInitialized();
    if (!this.profile) return { ok: false, error: 'No local profile found.' };
    this.profile.developerModeEnabled = Boolean(enabled);
    this.profile.role = enabled ? 'admin' : 'player';
    if (this.activePlayerPose) {
      this.activePlayerPose.role = this.profile.role;
    }
    await this.persistProfile();
    this.emitProfile(
      enabled
        ? 'Developer Tool Panel enabled — Admin Power Tools unlocked.'
        : 'Developer Tool Panel disabled.'
    );
    return { ok: true, profile: structuredClone(this.profile) };
  }

  async renameWorld(
    rawName: string
  ): Promise<{ ok: true; world: WorldState } | { ok: false; error: string }> {
    await this.ensureInitialized();
    if (!this.profile || !this.world) return { ok: false, error: 'No local world found.' };
    const clean = sanitizeWorldName(rawName);
    if (clean.length < 3 || clean.length > 20) {
      return { ok: false, error: 'World Name must be 3–20 letters, numbers, _ or -.' };
    }
    if (isSystemWorld(clean)) {
      return { ok: false, error: 'Choose a personal world name (system names are reserved).' };
    }
    this.world.name = clean;
    this.world.revision += 1;
    this.profile.ownedWorldName = clean;
    await this.persistProfile();
    await this.persistWorld();
    this.emit({ type: 'worlds_list', worlds: this.listWorldSummaries() });
    this.emitProfile(`Renamed world to ${clean}.`);
    return { ok: true, world: structuredClone(this.world) };
  }

  async resetWorld(): Promise<
    { ok: true; world: WorldState } | { ok: false; error: string }
  > {
    await this.ensureInitialized();
    if (!this.profile || !this.world) return { ok: false, error: 'No local world found.' };
    const fresh = buildFreshHomeworld(this.profile, this.world.name);
    this.world = fresh;
    this.worldDamage.clear();
    this.worldDrops.clear();
    await this.persistWorld();
    this.emit({ type: 'worlds_list', worlds: this.listWorldSummaries() });
    return { ok: true, world: structuredClone(fresh) };
  }

  async resetEverything(): Promise<void> {
    this.stopTickLoop();
    this.inWorld = false;
    this.activePlayerPose = null;
    this.profile = null;
    this.world = null;
    this.worldDamage.clear();
    this.worldDrops.clear();
    this.gameConfig = cloneGameConfig(DEFAULT_GAME_CONFIG);
    await this.kv.delete(KEY_SOLO_PROFILE);
    await this.kv.delete(KEY_SOLO_WORLD);
    await this.kv.delete(KEY_CONFIG);
    await this.kv.delete(LEGACY_KEY_ACCOUNTS);
    await this.kv.delete(LEGACY_KEY_SESSIONS);
    await this.kv.delete(LEGACY_KEY_WORLD_INDEX);
    await this.kv.clear();
    this.initialized = true;
    this.initPromise = null;
  }

  // ---------------------------------------------------------------------------
  // Portable JSON Backup Export / Preview / Import
  // ---------------------------------------------------------------------------

  async exportSoloBackup(): Promise<string> {
    await this.ensureInitialized();
    if (!this.profile || !this.world) {
      throw new Error('Create a profile and world before exporting a backup.');
    }
    const payload: AlteriaSoloBackupV1 = {
      format: 'alteria-solo-backup-v1',
      appVersion: APP_VERSION,
      exportedAt: Date.now(),
      profile: structuredClone(this.profile),
      world: structuredClone(this.world),
      gameConfig: cloneGameConfig(this.gameConfig),
    };
    return JSON.stringify(payload, null, 2);
  }

  previewBackupJson(
    rawJson: string
  ): { ok: true; summary: BackupPreviewSummary } | { ok: false; error: string } {
    try {
      const parsed = JSON.parse(rawJson) as Record<string, unknown>;
      if (!parsed || typeof parsed !== 'object') {
        return { ok: false, error: 'Backup file is empty or unreadable.' };
      }
      if (parsed.format === 'alteria-solo-backup-v1') {
        const p = parsed.profile as Partial<SoloProfileRecord> | undefined;
        const w = parsed.world as Partial<WorldState> | undefined;
        if (!p || !w || typeof p.username !== 'string' || typeof w.name !== 'string') {
          return { ok: false, error: 'Solo backup is missing profile or world data.' };
        }
        return {
          ok: true,
          summary: {
            format: 'alteria-solo-backup-v1',
            explorerName: p.username,
            worldName: w.name,
            level: Math.max(1, Math.floor(p.level ?? 1)),
            worldLevel: Math.max(1, Math.floor(w.worldLevel ?? 1)),
            exportedAt: typeof parsed.exportedAt === 'number' ? parsed.exportedAt : Date.now(),
          },
        };
      }
      if (parsed.format === 'alteria-offline-backup-v1') {
        const legacy = parsed as unknown as LegacyOfflineBackupV1;
        if (!Array.isArray(legacy.accounts) || !Array.isArray(legacy.worlds)) {
          return { ok: false, error: 'Legacy backup is missing accounts or worlds.' };
        }
        const primary = pickPrimaryLegacyAccount(legacy.accounts);
        if (!primary) {
          return { ok: false, error: 'Legacy backup contains no valid profile.' };
        }
        const chosenWorld = pickLegacyWorld(legacy.worlds, primary.ownedWorldName);
        return {
          ok: true,
          summary: {
            format: 'alteria-offline-backup-v1',
            explorerName: sanitizeExplorerName(primary.username ?? '') || 'Explorer',
            worldName:
              sanitizeWorldName(chosenWorld?.name || primary.ownedWorldName || '') || 'SANCTUARY',
            level: Math.max(1, Math.floor(primary.level ?? 1)),
            worldLevel: Math.max(1, Math.floor(chosenWorld?.worldLevel ?? 1)),
            exportedAt: typeof legacy.exportedAt === 'number' ? legacy.exportedAt : Date.now(),
          },
        };
      }
      return { ok: false, error: 'Unsupported backup format.' };
    } catch {
      return { ok: false, error: 'Could not parse backup JSON file.' };
    }
  }

  async importSoloBackup(
    rawJson: string
  ): Promise<
    | { ok: true; summary: BackupPreviewSummary; migratedFromLegacy: boolean }
    | { ok: false; error: string }
  > {
    const preview = this.previewBackupJson(rawJson);
    if (!preview.ok) return preview;

    try {
      const parsed = JSON.parse(rawJson) as AlteriaSoloBackupV1 | LegacyOfflineBackupV1;
      let nextProfile: SoloProfileRecord;
      let nextWorld: WorldState;
      let migratedFromLegacy = false;

      if (parsed.format === 'alteria-solo-backup-v1') {
        const p = parsed.profile;
        const w = parsed.world;
        nextProfile = {
          ...p,
          username: sanitizeExplorerName(p.username) || 'Explorer',
          role: 'player',
          inventory: sanitizeInventorySlots(p.inventory),
          equipped: sanitizeEquipped(p.equipped),
          stats: { ...createEmptyStats(), ...(p.stats ?? {}) },
          claimedAchievements: Array.isArray(p.claimedAchievements)
            ? p.claimedAchievements.filter((id) => ACHIEVEMENTS.some((a) => a.id === id))
            : [],
          ownedWorldName: sanitizeWorldName(p.ownedWorldName || w.name) || 'SANCTUARY',
          updatedAt: Date.now(),
        };
        nextWorld = hydrateAndSanitizeWorld(w, nextProfile);
        this.gameConfig = sanitizeGameConfig(parsed.gameConfig ?? DEFAULT_GAME_CONFIG);
      } else {
        migratedFromLegacy = true;
        const primary = pickPrimaryLegacyAccount(parsed.accounts);
        if (!primary) {
          return { ok: false, error: 'Legacy backup contains no valid profile.' };
        }
        const chosenWorld = pickLegacyWorld(parsed.worlds, primary.ownedWorldName);
        const worldName =
          sanitizeWorldName(chosenWorld?.name || primary.ownedWorldName || '') || 'SANCTUARY';
        nextProfile = normalizeSoloProfileFromLegacy(primary, worldName);
        nextWorld = chosenWorld
          ? hydrateAndSanitizeWorld(chosenWorld, nextProfile)
          : buildFreshHomeworld(nextProfile, worldName);
        nextProfile.ownedWorldName = nextWorld.name;
        this.gameConfig = sanitizeGameConfig(parsed.gameConfig ?? DEFAULT_GAME_CONFIG);
      }

      await this.kv.clear();
      this.profile = nextProfile;
      this.world = nextWorld;
      this.worldDamage.clear();
      this.worldDrops.clear();
      await this.kv.set(KEY_CONFIG, this.gameConfig);
      await this.persistProfile();
      await this.persistWorld();
      this.initialized = true;

      return {
        ok: true,
        migratedFromLegacy,
        summary: {
          format: parsed.format,
          explorerName: nextProfile.username,
          worldName: nextWorld.name,
          level: nextProfile.level,
          worldLevel: nextWorld.worldLevel ?? 1,
          exportedAt: typeof parsed.exportedAt === 'number' ? parsed.exportedAt : Date.now(),
        },
      };
    } catch {
      return { ok: false, error: 'Failed to import backup JSON file.' };
    }
  }

  // ---------------------------------------------------------------------------
  // Auth / Profile / World Summaries
  // ---------------------------------------------------------------------------

  private getServerInfo(): ServerIdentityInfo {
    return {
      serverId: 'solo_local',
      serverName: 'Local Device',
      serverType: 'offline_local',
      accessMode: 'public',
      ownerName: this.profile?.username ?? 'Explorer',
      isOwner: true,
      isServerAdmin: false,
      adminPermissions: createFullAdminPermissions(),
      maxPlayers: 1,
      motd: 'Offline single-player world saved on this device.',
    };
  }

  toAuthUserProfile(): AuthUserProfile | null {
    if (!this.profile) return null;
    const p = this.profile;
    return {
      playerId: p.id,
      playerName: p.username,
      email: '',
      role: p.developerModeEnabled ? 'admin' : 'player',
      gems: p.gems,
      alterbits: p.alterbits,
      pixobytes: p.pixobytes,
      xp: p.xp,
      level: p.level,
      cropMasteryXp: p.cropMasteryXp,
      cropMasteryLevel: p.cropMasteryLevel,
      farmablockMasteryXp: p.farmablockMasteryXp,
      farmablockMasteryLevel: p.farmablockMasteryLevel,
      inventory: p.inventory.map((s) => ({ ...s })),
      equipped: { ...p.equipped },
      stats: { ...p.stats },
      claimedAchievements: [...p.claimedAchievements],
      friends: [],
      incomingRequests: [],
      favoriteWorlds: [p.ownedWorldName],
      recentWorlds: [p.ownedWorldName],
      activeBuffs: [],
      unclaimedWl: p.unclaimedWl,
      hasClaimedStarterLootbox: p.hasClaimedStarterLootbox,
      maxInventorySlots: p.maxInventorySlots,
      ownedWorldName: p.ownedWorldName,
      riftCompletions: {},
      riftPermits: {},
      fishingScore: 0,
      wateringCanCharges: p.wateringCanCharges ?? 0,
      anglerMasteryLevel: p.anglerMasteryLevel ?? 1,
      anglerMasteryXp: p.anglerMasteryXp ?? 0,
      voidMasteryLevel: p.voidMasteryLevel ?? 1,
      voidMasteryXp: p.voidMasteryXp ?? 0,
      serverInfo: this.getServerInfo(),
    };
  }

  listWorldSummaries(): WorldSummary[] {
    if (!this.world || !this.profile) return [];
    const w = this.world;
    return [
      {
        name: w.name,
        playerCount: this.inWorld ? 1 : 0,
        isPersonalRealm: true,
        accessKind: 'home',
        ownerName: this.profile.username,
        ownerId: this.profile.id,
        publicAccess: false,
        width: w.width,
        height: w.height,
        worldLevel: w.worldLevel ?? 1,
        worldXp: w.worldXp ?? 0,
      },
    ];
  }

  // ---------------------------------------------------------------------------
  // In-Memory Socket Channel (used by GameSocketClient)
  // ---------------------------------------------------------------------------

  connectSocket(emit: (msg: ServerMessage) => void): {
    send: (msg: ClientMessage) => void;
    close: () => void;
  } {
    this.activeEmitter = emit;
    this.startTickLoop();
    return {
      send: (msg: ClientMessage) => {
        void this.handleClientMessage(msg);
      },
      close: () => {
        if (this.activeEmitter === emit) {
          this.activeEmitter = null;
          this.inWorld = false;
          this.activePlayerPose = null;
          this.stopTickLoop();
          void this.flush();
        }
      },
    };
  }

  private emit(msg: ServerMessage): void {
    this.activeEmitter?.(msg);
  }

  private emitProfile(notice?: string): void {
    const p = this.toAuthUserProfile();
    if (!p) return;
    this.emit({
      type: 'profile_updated',
      gems: p.gems,
      alterbits: p.alterbits,
      pixobytes: p.pixobytes,
      xp: p.xp,
      level: p.level,
      cropMasteryXp: p.cropMasteryXp,
      cropMasteryLevel: p.cropMasteryLevel,
      farmablockMasteryXp: p.farmablockMasteryXp,
      farmablockMasteryLevel: p.farmablockMasteryLevel,
      role: p.role,
      email: p.email,
      inventory: p.inventory,
      equipped: p.equipped,
      stats: p.stats,
      claimedAchievements: p.claimedAchievements,
      friends: p.friends,
      incomingRequests: p.incomingRequests,
      favoriteWorlds: p.favoriteWorlds,
      recentWorlds: p.recentWorlds,
      activeBuffs: p.activeBuffs,
      unclaimedWl: p.unclaimedWl,
      hasClaimedStarterLootbox: p.hasClaimedStarterLootbox,
      maxInventorySlots: p.maxInventorySlots,
      ownedWorldName: p.ownedWorldName,
      riftCompletions: {},
      riftPermits: {},
      fishingScore: 0,
      wateringCanCharges: p.wateringCanCharges ?? 0,
      anglerMasteryLevel: p.anglerMasteryLevel ?? 1,
      anglerMasteryXp: p.anglerMasteryXp ?? 0,
      voidMasteryLevel: p.voidMasteryLevel ?? 1,
      voidMasteryXp: p.voidMasteryXp ?? 0,
      serverInfo: p.serverInfo,
      ...(notice ? { notice } : {}),
    });
  }

  private emitHomeworldState(world: WorldState, notice?: string): void {
    this.emit({
      type: 'homeworld_state_updated',
      worldName: world.name,
      homeworldSchemaVersion: world.homeworldSchemaVersion ?? HOMEWORLD_SCHEMA_VERSION,
      sizeTier: world.sizeTier ?? 1,
      buildWidth: world.buildWidth ?? world.width,
      buildHeight: world.buildHeight ?? world.height,
      fertilityLevel: world.fertilityLevel ?? 1,
      powerCapacityLevel: world.powerCapacityLevel ?? 1,
      coreTokens: world.coreTokens ?? 0,
      worldLevel: world.worldLevel ?? 1,
      worldXp: world.worldXp ?? 0,
      activeGateway: getActiveGatewayState(world, Date.now()),
      revision: world.revision,
      ...(notice ? { notice } : {}),
    });
  }

  private emitTileUpdate(world: WorldState, tx: number, ty: number): void {
    const idx = tileIndexIn(world, tx, ty);
    const key = `${tx},${ty}`;
    this.emit({
      type: 'tile_updated',
      tx,
      ty,
      fg: world.fg[idx],
      bg: world.bg[idx],
      plant: world.plants[key] ?? null,
      worldLock:
        world.worldLock && world.worldLock.x === tx && world.worldLock.y === ty
          ? world.worldLock
          : null,
      matteragenEngine: world.matteragenEngines?.[key] ?? null,
      atmMachine: world.atmMachines?.[key] ?? null,
      tackleBox: world.tackleBoxes?.[key] ?? null,
      vaultbox: world.vaultboxes?.[key] ?? null,
      displayBlock: world.displayBlocks?.[key] ?? null,
      mannequin: world.mannequinBlocks?.[key] ?? null,
      signText: world.signs?.[key] ?? null,
      doorLink: world.doorLinks?.[key] ?? null,
      revision: world.revision,
    });
  }

  private spawnHarvestDrops(
    _world: WorldState,
    profileId: string,
    tx: number,
    ty: number,
    entries: ReadonlyArray<{ itemId: number; qty: number; isGem?: boolean }>
  ): WorldDrop[] {
    const now = Date.now();
    const valid = entries.filter((e) => Number.isFinite(e.qty) && e.qty > 0);
    const spawned: WorldDrop[] = [];
    let incomingGems = 0;

    // Collect existing coordinates in the origin tile so newly spawned drops separate cleanly
    const occupiedInTile: Array<{ x: number; y: number }> = [];
    for (const d of this.worldDrops.values()) {
      if (Math.floor(d.x / TILE_SIZE) === tx && Math.floor(d.y / TILE_SIZE) === ty) {
        occupiedInTile.push({ x: d.x, y: d.y });
      }
    }

    // 1. Handle non-gem item drops (stack same itemId within origin tile; bound 30x30 frame strictly inside tile)
    for (const e of valid) {
      const qty = Math.max(1, Math.floor(e.qty));
      if (e.isGem) {
        incomingGems += qty;
        continue;
      }

      let existing: WorldDrop | undefined;
      for (const d of this.worldDrops.values()) {
        const dTx = Math.floor(d.x / TILE_SIZE);
        const dTy = Math.floor(d.y / TILE_SIZE);
        if (dTx === tx && dTy === ty && !d.isGem && d.itemId === e.itemId) {
          existing = d;
          break;
        }
      }

      if (existing) {
        existing.qty += qty;
        existing.pickupUnlockAt = now + 160;
        this.emit({ type: 'drop_spawned', drop: existing });
        spawned.push(existing);
        continue;
      }

      const pos = rollItemDropPositionInTile(tx, ty, occupiedInTile);
      occupiedInTile.push(pos);

      const drop: WorldDrop = {
        id: randomId('drop'),
        itemId: e.itemId,
        qty,
        x: pos.x,
        y: pos.y,
        droppedByPlayerId: profileId,
        pickupUnlockAt: now + 160,
      };
      this.worldDrops.set(drop.id, drop);
      this.emit({ type: 'drop_spawned', drop });
      spawned.push(drop);
    }

    // 2. Handle gem drops via denomination combining (never stack with count badges)
    if (incomingGems > 0) {
      const existingTileGems: WorldDrop[] = [];
      for (const d of this.worldDrops.values()) {
        const dTx = Math.floor(d.x / TILE_SIZE);
        const dTy = Math.floor(d.y / TILE_SIZE);
        if (dTx === tx && dTy === ty && d.isGem) {
          existingTileGems.push(d);
        }
      }

      const plan = reconcileTileGemDrops(existingTileGems, incomingGems);

      // Remove lower-tier gems consumed by denomination upgrade (silent merge reason)
      for (const removedId of plan.removedIds) {
        this.worldDrops.delete(removedId);
        this.emit({ type: 'drop_removed', dropId: removedId, reason: 'merge' });
      }

      // Build current occupied points in tile after removals
      const gemOccupied: Array<{ x: number; y: number }> = [];
      for (const d of this.worldDrops.values()) {
        if (Math.floor(d.x / TILE_SIZE) === tx && Math.floor(d.y / TILE_SIZE) === ty) {
          gemOccupied.push({ x: d.x, y: d.y });
        }
      }

      for (const denom of plan.newDenominations) {
        const pos = rollGemDropPositionInTile(tx, ty, gemOccupied);
        gemOccupied.push(pos);
        const gemDrop: WorldDrop = {
          id: randomId('drop'),
          itemId: 0,
          qty: denom,
          x: pos.x,
          y: pos.y,
          isGem: true,
          droppedByPlayerId: profileId,
          pickupUnlockAt: now + 160,
        };
        this.worldDrops.set(gemDrop.id, gemDrop);
        this.emit({ type: 'drop_spawned', drop: gemDrop });
        spawned.push(gemDrop);
      }
    }

    return spawned;
  }

  private startTickLoop(): void {
    this.stopTickLoop();
    if (typeof setInterval === 'undefined') return;
    this.tickTimer = setInterval(() => {
      void this.tickActiveWorld(Date.now());
    }, 1000);
    const maybeTimer = this.tickTimer as unknown as { unref?: () => void };
    if (typeof maybeTimer.unref === 'function') {
      maybeTimer.unref();
    }
  }

  private stopTickLoop(): void {
    if (this.tickTimer !== null) {
      clearInterval(this.tickTimer);
      this.tickTimer = null;
    }
  }

  async tickActiveWorld(now = Date.now()): Promise<void> {
    if (!this.inWorld || !this.world) return;
    const world = this.world;
    let changed = false;
    const updatedCoords: Array<{ tx: number; ty: number }> = [];

    if (world.matteragenEngines) {
      for (const eng of Object.values(world.matteragenEngines)) {
        if (getProviderStatus(eng) !== 'active') continue;
        const cycleLv = getMatteragenCycleLevel(eng);
        const yieldLv = getMatteragenYieldLevel(eng);
        const interval = getEffectiveMatteragenCycleMs(eng.typeId, cycleLv);
        const startedAt = eng.cycleStartedAtMs || eng.lastHarvestMs || eng.placedAtMs || now;
        if (now - startedAt >= interval) {
          eng.status = 'ready';
          eng.isReady = true;
          eng.active = false;
          eng.reservedPowerMilliUnits = 0;
          eng.storedDrops = rollMatteragenYieldV2(eng.typeId, yieldLv);
          changed = true;
          updatedCoords.push({ tx: eng.x, ty: eng.y });
        }
      }
    }

    if (world.atmMachines) {
      for (const atm of Object.values(world.atmMachines)) {
        if (getProviderStatus(atm) !== 'active') continue;
        const interval = atm.intervalMs || ATM_MIN_INTERVAL_MS;
        const startedAt = atm.cycleStartedAtMs || atm.lastHarvestMs || atm.placedAtMs || now;
        if (now - startedAt >= interval) {
          atm.status = 'ready';
          atm.isReady = true;
          atm.active = false;
          atm.reservedPowerMilliUnits = 0;
          atm.storedGems = rollAtmGems();
          changed = true;
          updatedCoords.push({ tx: atm.x, ty: atm.y });
        }
      }
    }

    if (world.tackleBoxes) {
      for (const tb of Object.values(world.tackleBoxes)) {
        if (getProviderStatus(tb) !== 'active') continue;
        const interval = tb.intervalMs || 60 * 60 * 1000;
        const startedAt = tb.cycleStartedAtMs || tb.lastHarvestMs || tb.placedAtMs || now;
        if (now - startedAt >= interval) {
          tb.status = 'ready';
          tb.isReady = true;
          tb.active = false;
          tb.reservedPowerMilliUnits = 0;
          tb.storedBaits = rollTackleBoxBaits();
          changed = true;
          updatedCoords.push({ tx: tb.x, ty: tb.y });
        }
      }
    }

    if (changed) {
      world.revision += 1;
      await this.persistWorld();
      for (const c of updatedCoords) {
        this.emitTileUpdate(world, c.tx, c.ty);
      }
      this.emitHomeworldState(world);
    }
  }

  private isDuplicateTxId(txId?: string): boolean {
    if (typeof txId !== 'string') return false;
    const clean = txId.trim();
    return clean.length > 0 && this.processedTxIds.has(clean);
  }

  private recordTxId(txId?: string): void {
    if (typeof txId !== 'string') return;
    const clean = txId.trim();
    if (!clean) return;
    this.processedTxIds.add(clean);
    if (this.processedTxIds.size > 500) {
      const oldest = this.processedTxIds.values().next().value;
      if (oldest !== undefined) this.processedTxIds.delete(oldest);
    }
  }

  private canFitInventoryGrants(
    profile: SoloProfileRecord,
    grants: ReadonlyArray<{ itemId: number; qty: number }>
  ): { ok: boolean; reason?: string } {
    const aggregated = new Map<number, number>();
    for (const g of grants) {
      if (
        !Number.isInteger(g.qty) ||
        g.qty <= 0 ||
        g.itemId === ITEM_IDS.AIR ||
        !isRetainedItemId(g.itemId) ||
        !getItemDef(g.itemId)
      ) {
        return { ok: false, reason: 'Invalid catalog item in purchase.' };
      }
      aggregated.set(g.itemId, (aggregated.get(g.itemId) ?? 0) + g.qty);
    }

    const existingIds = new Set<number>();
    for (const slot of profile.inventory) {
      if (slot.qty > 0) existingIds.add(slot.itemId);
    }

    let newStandardSlots = 0;
    let newWardrobeSlots = 0;
    for (const itemId of aggregated.keys()) {
      if (existingIds.has(itemId)) continue;
      if (isWardrobeItem(itemId)) {
        newWardrobeSlots += 1;
      } else if (isStandardBackpackItem(itemId)) {
        newStandardSlots += 1;
      }
    }

    const currentStandard = countStandardBackpackSlots(profile.inventory);
    if (currentStandard + newStandardSlots > profile.maxInventorySlots) {
      return {
        ok: false,
        reason: `Backpack needs ${newStandardSlots} free slot${newStandardSlots === 1 ? '' : 's'} (${currentStandard}/${profile.maxInventorySlots} used).`,
      };
    }

    const currentWardrobe = countWardrobeSlots(profile.inventory);
    if (currentWardrobe + newWardrobeSlots > MAX_WARDROBE_SLOTS) {
      return {
        ok: false,
        reason: `Wardrobe needs ${newWardrobeSlots} free slot${newWardrobeSlots === 1 ? '' : 's'} (${currentWardrobe}/${MAX_WARDROBE_SLOTS} used).`,
      };
    }

    return { ok: true };
  }

  private addInventory(profile: SoloProfileRecord, itemId: number, qty: number): boolean {
    if (qty <= 0 || itemId === ITEM_IDS.AIR || !isRetainedItemId(itemId)) return false;
    const existing = profile.inventory.find((s) => s.itemId === itemId);
    if (existing) {
      existing.qty += qty;
      return true;
    }
    if (isWardrobeItem(itemId)) {
      if (countWardrobeSlots(profile.inventory) >= MAX_WARDROBE_SLOTS) return false;
    } else if (isStandardBackpackItem(itemId)) {
      if (countStandardBackpackSlots(profile.inventory) >= profile.maxInventorySlots) return false;
    }
    profile.inventory.push({ itemId, qty });
    return true;
  }

  private consumeInventory(profile: SoloProfileRecord, itemId: number, qty: number): boolean {
    if (qty <= 0) return true;
    const idx = profile.inventory.findIndex((s) => s.itemId === itemId);
    if (idx < 0 || profile.inventory[idx].qty < qty) return false;
    profile.inventory[idx].qty -= qty;
    if (profile.inventory[idx].qty <= 0 && itemId !== ITEM_IDS.FIST && itemId !== ITEM_IDS.WRENCH) {
      profile.inventory.splice(idx, 1);
    }
    return true;
  }

  private awardXp(profile: SoloProfileRecord, world: WorldState, amount: number): void {
    const res = addXp(profile.xp, profile.level, amount);
    profile.xp = res.xp;
    profile.level = res.level;
    world.worldXp = (world.worldXp ?? 0) + amount;
    let nextReq = worldXpForNextLevel(world.worldLevel ?? 1, this.gameConfig.datasets?.worldCoreXp);
    while (world.worldXp >= nextReq) {
      world.worldXp -= nextReq;
      world.worldLevel = (world.worldLevel ?? 1) + 1;
      world.coreTokens = (world.coreTokens ?? 0) + 2;
      nextReq = worldXpForNextLevel(world.worldLevel, this.gameConfig.datasets?.worldCoreXp);
    }
  }

  private sendAck(msg: ClientMessage, ok: boolean, errorMessage?: string): void {
    const meta = msg as ClientMessage & { ackId?: string };
    if (!meta.ackId) return;
    this.emit({
      type: 'action_ack',
      ackId: meta.ackId,
      actionType: msg.type,
      ok,
      serverTime: Date.now(),
      worldName: this.world?.name ?? null,
      worldRevision: this.world?.revision ?? null,
      ...(errorMessage ? { errorMessage } : {}),
    });
  }

  async handleClientMessage(msg: ClientMessage): Promise<void> {
    await this.ensureInitialized();

    if (msg.type === 'hello') {
      const authProfile = this.toAuthUserProfile();
      if (!authProfile) {
        this.emit({ type: 'auth_error', message: 'Create your explorer profile to begin.' });
        return;
      }
      this.emit({
        type: 'welcome',
        ...authProfile,
        gameConfig: cloneGameConfig(this.gameConfig),
        exchange: buildEmptyExchange(),
        sessionToken: SOLO_PROFILE_TOKEN,
      });
      this.emit({ type: 'worlds_list', worlds: this.listWorldSummaries() });
      return;
    }

    if (msg.type === 'ping') {
      this.emit({
        type: 'pong',
        clientTime: msg.clientTime,
        serverTime: Date.now(),
        worldName: this.inWorld ? this.world?.name ?? null : null,
        worldRevision: this.world?.revision ?? null,
        playerCount: this.inWorld ? 1 : 0,
        authenticated: Boolean(this.profile),
      });
      return;
    }

    const profile = this.profile;
    const world = this.world;
    if (!profile || !world) {
      this.sendAck(msg, false, 'No local profile or world initialized.');
      return;
    }

    if (msg.type === 'list_worlds') {
      this.emit({ type: 'worlds_list', worlds: this.listWorldSummaries() });
      return;
    }

    if (msg.type === 'join_world') {
      this.inWorld = true;
      await this.persistWorld();

      const spawnX = msg.resumePosition?.x ?? world.spawnX * TILE_SIZE;
      const spawnY = msg.resumePosition?.y ?? (world.spawnY - 1) * TILE_SIZE;
      const pose: RemotePlayerState = {
        id: profile.id,
        name: profile.username,
        role: profile.developerModeEnabled ? 'admin' : 'player',
        level: profile.level,
        x: spawnX,
        y: spawnY,
        vx: 0,
        vy: 0,
        facing: 1,
        grounded: true,
        punching: false,
        shirtColor: '#38bdf8',
        equipped: { ...profile.equipped },
      };
      this.activePlayerPose = pose;
      this.emit({
        type: 'world_joined',
        world: structuredClone(world),
        players: [pose],
        drops: Array.from(this.worldDrops.values()),
        chatHistory: [],
      });
      this.sendAck(msg, true);
      return;
    }

    if (msg.type === 'leave_world') {
      this.inWorld = false;
      this.activePlayerPose = null;
      await this.flush();
      this.sendAck(msg, true);
      return;
    }

    if (msg.type === 'move') {
      if (this.activePlayerPose) {
        this.activePlayerPose.x = msg.x;
        this.activePlayerPose.y = msg.y;
        this.activePlayerPose.vx = msg.vx;
        this.activePlayerPose.vy = msg.vy;
        this.activePlayerPose.facing = msg.facing;
        this.activePlayerPose.grounded = msg.grounded;
      }
      return;
    }

    if (msg.type === 'equip_wearable') {
      const def = getItemDef(msg.itemId);
      const rawSlot = getWardrobeSlotForItem(msg.itemId);
      if (!def || !rawSlot) {
        this.emit({ type: 'world_error', message: 'This item cannot be equipped.' });
        this.sendAck(msg, false, 'Item is not equippable.');
        return;
      }
      const slot = rawSlot === 'hair' ? 'head' : rawSlot;
      const equippedRecord = profile.equipped as Record<string, number | undefined>;
      const cur = equippedRecord[slot];
      let notice: string;
      if (cur === msg.itemId) {
        delete equippedRecord[slot];
        if (slot === 'head') delete equippedRecord.hair;
        notice = `Unequipped ${def.name}.`;
      } else {
        const ownsItem = profile.inventory.some((s) => s.itemId === msg.itemId && s.qty > 0);
        if (!ownsItem) {
          this.emit({ type: 'world_error', message: `You do not own ${def.name}.` });
          this.sendAck(msg, false, 'Item not owned.');
          return;
        }
        equippedRecord[slot] = msg.itemId;
        if (slot === 'head') delete equippedRecord.hair;
        notice = `Equipped ${def.name}!`;
      }
      if (this.activePlayerPose) {
        this.activePlayerPose.equipped = { ...profile.equipped };
      }
      await this.persistProfile();
      this.emitProfile(notice);
      this.sendAck(msg, true);
      return;
    }

    if (msg.type === 'admin_action') {
      if (!profile.developerModeEnabled || profile.role !== 'admin') {
        this.emit({
          type: 'world_error',
          message: 'Enable Developer Tool Panel in Profile Settings to use Admin Power Tools.',
        });
        this.sendAck(msg, false, 'Developer mode disabled.');
        return;
      }
      await handleAdminAction(this.asHost(), profile, world, msg);
      return;
    }

    const host = this.asHost();

    if (await handleStoreVendorMessage(host, profile, world, msg)) {
      return;
    }

    if (await handleWorldTileMessage(host, profile, world, msg)) {
      return;
    }

    if (msg.type === "homeworld_upgrade") {
      await handleHomeworldUpgrade(host, profile, world, msg.track, msg);
      return;
    }
    if (msg.type === "toggle_generator_active") {
      await handleToggleGeneratorActive(host, profile, world, msg.kind, msg.tx, msg.ty, msg.active, msg);
      return;
    }
    if (msg.type === "upgrade_matteragen_track") {
      await handleUpgradeMatteragenTrack(host, profile, world, msg.tx, msg.ty, msg.track, msg);
      return;
    }
    if (msg.type === "relocate_matteragen") {
      await handleRelocateMatteragen(host, world, msg.tx, msg.ty, msg.targetTx, msg.targetTy, msg);
      return;
    }
    if (msg.type === "claim_matteragen") {
      await handleClaimMatteragen(host, profile, world, msg.tx, msg.ty, msg);
      return;
    }

    if (msg.type === 'complete_void_dungeon') {
      if (msg.victory && msg.voidCoins > 0) {
        let existingSlot = profile.inventory.find((s) => s.itemId === ITEM_IDS.VOID_COIN);
        if (existingSlot) {
          existingSlot.qty += msg.voidCoins;
        } else {
          const emptySlotIndex = profile.inventory.findIndex((s) => s.qty <= 0);
          if (emptySlotIndex >= 0) {
            profile.inventory[emptySlotIndex] = { itemId: ITEM_IDS.VOID_COIN, qty: msg.voidCoins };
          } else {
            profile.inventory.push({ itemId: ITEM_IDS.VOID_COIN, qty: msg.voidCoins });
          }
        }
      }
      if (msg.voidXp > 0) {
        profile.voidMasteryXp = (profile.voidMasteryXp ?? 0) + msg.voidXp;
        let vLevel = profile.voidMasteryLevel ?? 1;
        while (vLevel < 10 && profile.voidMasteryXp >= voidMasteryXpForNextLevel(vLevel)) {
          profile.voidMasteryXp -= voidMasteryXpForNextLevel(vLevel);
          vLevel += 1;
        }
        profile.voidMasteryLevel = vLevel;
      }
      await this.persistProfile();
      this.emitProfile(msg.victory ? `Cleared Void Tower! Earned ${msg.voidCoins} Void Coins & ${msg.voidXp} Void XP.` : 'Dungeon run ended.');
      this.sendAck(msg, true);
      return;
    }

    if (await handleTileActionMessage(host, profile, world, msg)) {
      return;
    }

    this.sendAck(msg, true);
  }

  private asHost(): VirtualServerHost {
    const self = this;
    return {
      get world() { return self.world; },
      set world(v) { self.world = v; },
      get profile() { return self.profile; },
      set profile(v) { self.profile = v; },
      get inWorld() { return self.inWorld; },
      set inWorld(v) { self.inWorld = v; },
      get activePlayerPose() { return self.activePlayerPose; },
      set activePlayerPose(v) { self.activePlayerPose = v; },
      get worldDamage() { return self.worldDamage; },
      set worldDamage(v) { self.worldDamage = v; },
      get worldDrops() { return self.worldDrops; },
      set worldDrops(v) { self.worldDrops = v; },
      get gameConfig() { return self.gameConfig; },
      get gatewayKeySpecs() { return self.gatewayKeySpecs; },
      persistProfile: () => self.persistProfile(),
      persistWorld: () => self.persistWorld(),
      emit: (m) => self.emit(m),
      emitProfile: (n) => self.emitProfile(n),
      emitHomeworldState: (w, n) => self.emitHomeworldState(w, n),
      emitTileUpdate: (w, tx, ty) => self.emitTileUpdate(w, tx, ty),
      listWorldSummaries: () => self.listWorldSummaries(),
      spawnHarvestDrops: (w, pid, tx, ty, d) => self.spawnHarvestDrops(w, pid, tx, ty, d),
      isDuplicateTxId: (id) => self.isDuplicateTxId(id),
      recordTxId: (id) => self.recordTxId(id),
      canFitInventoryGrants: (p, g) => self.canFitInventoryGrants(p, g),
      addInventory: (p, itemId, qty) => self.addInventory(p, itemId, qty),
      consumeInventory: (p, itemId, qty) => self.consumeInventory(p, itemId, qty),
      awardXp: (p, w, amt) => self.awardXp(p, w, amt),
      sendAck: (m, ok, err) => self.sendAck(m, ok, err),
      resetWorld: () => self.resetWorld(),
    };
  }
}

export const localVirtualServer = new LocalVirtualServer();
