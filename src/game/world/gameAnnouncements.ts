export type AnnouncementCategory = 'update' | 'event' | 'tip';

export interface GameAnnouncement {
  id: string;
  title: string;
  summary: string;
  body: string[];
  category: AnnouncementCategory;
  date: string;
  version?: string;
  pinned?: boolean;
}

export const GAME_ANNOUNCEMENTS: GameAnnouncement[] = [
  {
    id: 'ann_aquarium_ecosystem_v1',
    title: 'Aquamint Press, Aquabits & Aqua Bytes',
    summary: 'Press pond catches into teal-mint Aquabit coins (1–50 each) and condense 100 Aquabits into heavy sapphire-gold Aqua Bytes!',
    body: [
      'Pond fish now press into physical Aquabit coins scaled by rarity and weight class (1–50 Aquabits per species).',
      'Use the Aquamint Press Density Forge to condense 100 Aquabits into 1 Aqua Byte — or split an Aqua Byte back into 100 Aquabits anytime.',
      'Display favorite catches in Aquarium Tanks and feed bait directly to accelerate habitat vitality.',
    ],
    category: 'update',
    date: '2026-12-25',
    version: 'v4.2',
    pinned: true,
  },
  {
    id: 'ann_fishing_hotspots_v2',
    title: 'Fishing Phase 2: Shimmering Hotspots & Masterwork Rods',
    summary: 'Cast into shimmering surface water ripples for guaranteed rare catches and reduced wait times.',
    body: [
      'Water bodies now dynamically spawn shimmering hotspot rings that reduce wait times by 40% and boost rare fish drop rates.',
      'Masterwork Fishing Rods (Mk I–V) feature live rod tip shimmer VFX and active tension meters during tension runs.',
      'Equip premium bait from Tackle Boxes to secure legendary catches.',
    ],
    category: 'update',
    date: '2026-12-24',
    version: 'v4.1',
  },
  {
    id: 'ann_worldcore_plaza_expansion',
    title: 'WorldCore Plaza & Announcements Board',
    summary: 'Your sanctuary spawn plaza has expanded to 13 tiles wide with dedicated infrastructure and patch notes!',
    body: [
      'The Sanctuary spawn platform has been widened to 13 tiles to comfortably house the WorldCore, Entrance Portal, Starter Lootbox, and this Game Design Announcements Board.',
      'Protected sanctuary infrastructure remains indestructible and securely anchored against accidental removal.',
    ],
    category: 'event',
    date: '2026-12-23',
    version: 'v4.0',
  },
  {
    id: 'ann_rod_upgrade_tip',
    title: 'Tip: Masterwork Rod Upgrading',
    summary: 'Visit the Fishing Station modal to level up your rods and unlock high-tier tensile power.',
    body: [
      'Combine Aquabits, condensed Aqua Bytes, and DigiBits at the Fishing Station to upgrade your rod tier and line tension strength.',
      'Higher rod ranks are required to reel in deep-sea and abyssal giants without snapping the line.',
    ],
    category: 'tip',
    date: '2026-12-22',
  },
];

export function getSortedAnnouncements(category?: AnnouncementCategory | 'all'): GameAnnouncement[] {
  const filtered = !category || category === 'all'
    ? GAME_ANNOUNCEMENTS
    : GAME_ANNOUNCEMENTS.filter((a) => a.category === category);

  return [...filtered].sort((a, b) => {
    if (Boolean(a.pinned) !== Boolean(b.pinned)) {
      return a.pinned ? -1 : 1;
    }
    return new Date(b.date).getTime() - new Date(a.date).getTime();
  });
}

export function getLatestAnnouncementId(): string | null {
  const sorted = getSortedAnnouncements('all');
  return sorted.length > 0 ? sorted[0].id : null;
}

export const LAST_SEEN_ANNOUNCEMENT_STORAGE_KEY = 'pixel_game_last_seen_announcement';

export function getLastSeenAnnouncementId(
  storage?: Pick<Storage, 'getItem'> | null
): string | null {
  try {
    const store = storage ?? (typeof localStorage !== 'undefined' ? localStorage : null);
    if (!store) return null;
    return store.getItem(LAST_SEEN_ANNOUNCEMENT_STORAGE_KEY);
  } catch {
    return null;
  }
}

export function markLatestAnnouncementSeen(
  storage?: Pick<Storage, 'setItem'> | null
): string | null {
  const latestId = getLatestAnnouncementId();
  if (!latestId) return null;
  try {
    const store = storage ?? (typeof localStorage !== 'undefined' ? localStorage : null);
    store?.setItem(LAST_SEEN_ANNOUNCEMENT_STORAGE_KEY, latestId);
  } catch {
    // Ignore storage errors in sandboxed/private contexts
  }
  return latestId;
}

export function hasUnreadAnnouncements(
  storage?: Pick<Storage, 'getItem'> | null
): boolean {
  const latestId = getLatestAnnouncementId();
  if (!latestId) return false;
  return getLastSeenAnnouncementId(storage) !== latestId;
}
