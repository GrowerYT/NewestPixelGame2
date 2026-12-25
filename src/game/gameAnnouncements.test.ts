import assert from 'node:assert/strict';
import test from 'node:test';
import {
  GAME_ANNOUNCEMENTS,
  LAST_SEEN_ANNOUNCEMENT_STORAGE_KEY,
  getLastSeenAnnouncementId,
  getLatestAnnouncementId,
  getSortedAnnouncements,
  hasUnreadAnnouncements,
  markLatestAnnouncementSeen,
} from './gameAnnouncements.ts';

test('Game Design Announcements data and sorting logic work correctly', () => {
  assert.ok(GAME_ANNOUNCEMENTS.length >= 4, 'Expected at least 4 announcements');

  const allSorted = getSortedAnnouncements('all');
  assert.equal(allSorted.length, GAME_ANNOUNCEMENTS.length);

  // Pinned items must appear first
  assert.equal(Boolean(allSorted[0].pinned), true);
  assert.equal(Boolean(allSorted[1].pinned), false);

  const tips = getSortedAnnouncements('tip');
  assert.ok(tips.length >= 1, 'Expected at least 1 tip announcement');
  for (const tip of tips) {
    assert.equal(tip.category, 'tip');
  }

  const latestId = getLatestAnnouncementId();
  assert.ok(typeof latestId === 'string' && latestId.length > 0);
  assert.equal(latestId, allSorted[0].id);
});

test('Unread announcement tracking marks latest seen and safely handles storage failures', () => {
  const backing = new Map<string, string>();
  const mockStorage: Pick<Storage, 'getItem' | 'setItem'> = {
    getItem: (key) => backing.get(key) ?? null,
    setItem: (key, value) => {
      backing.set(key, value);
    },
  };

  assert.equal(hasUnreadAnnouncements(mockStorage), true);
  assert.equal(getLastSeenAnnouncementId(mockStorage), null);

  const marked = markLatestAnnouncementSeen(mockStorage);
  assert.equal(marked, getLatestAnnouncementId());
  assert.equal(backing.get(LAST_SEEN_ANNOUNCEMENT_STORAGE_KEY), marked);
  assert.equal(hasUnreadAnnouncements(mockStorage), false);

  // Throwing storage (e.g. sandboxed iframe/private mode) must never crash
  const throwingStorage: Pick<Storage, 'getItem' | 'setItem'> = {
    getItem: () => {
      throw new Error('SecurityError');
    },
    setItem: () => {
      throw new Error('QuotaExceededError');
    },
  };
  assert.equal(getLastSeenAnnouncementId(throwingStorage), null);
  assert.equal(hasUnreadAnnouncements(throwingStorage), true);
  assert.equal(markLatestAnnouncementSeen(throwingStorage), getLatestAnnouncementId());
});
