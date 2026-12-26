import React, { useEffect, useMemo, useState } from 'react';
import {
  GAME_ANNOUNCEMENTS,
  getSortedAnnouncements,
  markLatestAnnouncementSeen,
  type AnnouncementCategory,
} from '@data/visuals/announcements.ts';
import { WindowCloseButton } from '@ui/theme/WindowCloseButton.tsx';
import { PLAZA_TEXTURES } from '@ui/hud/plazaTextures.ts';

export interface AnnouncementsBoardModalProps {
  onClose: () => void;
}

type FilterOption = {
  id: AnnouncementCategory | 'all';
  label: string;
};

const FILTER_OPTIONS: readonly FilterOption[] = [
  { id: 'all', label: 'All' },
  { id: 'update', label: 'Update' },
  { id: 'event', label: 'Event' },
  { id: 'tip', label: 'Tip' },
];

const CATEGORY_LABEL: Record<AnnouncementCategory, string> = {
  update: 'Update',
  event: 'Event',
  tip: 'Tip',
};

const CATEGORY_TEXT_CLASS: Record<AnnouncementCategory, string> = {
  update: 'text-sky-300',
  event: 'text-amber-300',
  tip: 'text-emerald-300',
};

export const AnnouncementsBoardModal: React.FC<AnnouncementsBoardModalProps> = ({
  onClose,
}) => {
  const [activeFilter, setActiveFilter] = useState<AnnouncementCategory | 'all'>('all');

  useEffect(() => {
    markLatestAnnouncementSeen();
  }, []);

  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.preventDefault();
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [onClose]);

  const entries = useMemo(
    () => getSortedAnnouncements(activeFilter),
    [activeFilter]
  );

  return (
    <div
      data-testid="announcements-board-modal"
      role="dialog"
      aria-modal="true"
      aria-labelledby="announcements-board-title"
      onClick={onClose}
      className="pointer-events-auto fixed inset-0 z-50 flex items-center justify-center bg-[#040812]/78 p-3 sm:p-5"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="relative flex max-h-[86vh] w-full max-w-2xl flex-col overflow-hidden rounded-xl border border-[#c8a84b]/60 bg-[#14171c] p-5 text-slate-100 shadow-[0_24px_70px_rgba(0,0,0,0.85)] sm:p-7"
      >
        {/* Full-frame custom pixel-art brass & obsidian slate frame */}
        <img
          src={PLAZA_TEXTURES.announcementsModalBg}
          alt=""
          aria-hidden="true"
          referrerPolicy="no-referrer"
          className="pointer-events-none absolute inset-0 h-full w-full object-fill [image-rendering:pixelated]"
        />

        {/* Inner reading frame inset cleanly inside the brass corner brackets */}
        <div className="relative z-10 flex min-h-0 flex-1 flex-col overflow-hidden rounded-lg border border-[#c8a84b]/25 bg-[#0c111a]/72">
          {/* Header */}
          <div className="flex items-center justify-between gap-3 border-b border-[#c8a84b]/30 bg-[#0b1019]/75 px-4 py-3 sm:px-5">
            <div className="flex min-w-0 items-center gap-3">
              <div className="h-11 w-11 shrink-0 overflow-hidden rounded-lg border border-[#c8a84b]/65 bg-[#0d172a] shadow-inner">
                <img
                  src={PLAZA_TEXTURES.noticeBoardProp}
                  alt="WorldCore Announcements Board emblem"
                  referrerPolicy="no-referrer"
                  className="h-full w-full scale-110 object-cover [image-rendering:pixelated]"
                />
              </div>
              <div className="min-w-0">
                <h2
                  id="announcements-board-title"
                  className="truncate text-base font-bold tracking-tight text-slate-50 sm:text-lg"
                >
                  Game Design Announcements
                </h2>
                <p className="truncate text-xs text-slate-300/85">
                  WorldCore Sanctuary Dispatch · Patch Notes &amp; Gameplay Bulletins
                </p>
              </div>
            </div>
            <WindowCloseButton onClick={onClose} />
          </div>

          {/* Category filter bar */}
          <div
            role="tablist"
            aria-label="Filter announcements by category"
            className="flex items-center gap-2 overflow-x-auto border-b border-slate-700/55 bg-[#090e17]/75 px-4 py-2.5 sm:px-5"
          >
            {FILTER_OPTIONS.map((option) => {
              const isActive = activeFilter === option.id;
              const count =
                option.id === 'all'
                  ? GAME_ANNOUNCEMENTS.length
                  : GAME_ANNOUNCEMENTS.filter((item) => item.category === option.id).length;
              return (
                <button
                  key={option.id}
                  type="button"
                  role="tab"
                  aria-selected={isActive}
                  data-active={isActive ? 'true' : 'false'}
                  data-testid={`announcements-filter-${option.id}`}
                  onClick={() => setActiveFilter(option.id)}
                  className={
                    isActive
                      ? 'min-h-[40px] shrink-0 whitespace-nowrap rounded-lg border border-amber-300 bg-amber-400/20 px-3.5 py-1.5 text-xs font-bold text-amber-200 transition-colors'
                      : 'min-h-[40px] shrink-0 whitespace-nowrap rounded-lg border border-slate-700/80 bg-[#0d1524]/85 px-3.5 py-1.5 text-xs font-semibold text-slate-300 transition-colors hover:border-slate-500 hover:text-white'
                  }
                >
                  {option.label}{' '}
                  <span className="ml-1 tabular-nums opacity-80">{count}</span>
                </button>
              );
            })}
          </div>

          {/* Scrollable announcement feed */}
          <div className="flex-1 space-y-3 overflow-y-auto px-4 py-3.5 sm:px-5 sm:py-4">
            {entries.length === 0 ? (
              <div className="rounded-xl border border-slate-700/60 bg-[#0a111d]/90 px-5 py-8 text-center">
                <p className="text-sm font-semibold text-slate-200">
                  No announcements in this category yet
                </p>
                <p className="mt-1 text-xs text-slate-400">
                  Switch back to All to view every recent sanctuary bulletin.
                </p>
              </div>
            ) : (
              entries.map((entry) => (
                <article
                  key={entry.id}
                  data-testid={`announcement-card-${entry.id}`}
                  className={`rounded-xl border border-[#2c3f5e]/75 bg-[#0a1220]/90 p-4 ${
                    entry.pinned ? 'border-l-2 border-l-amber-300' : ''
                  }`}
                >
                  <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                    {entry.pinned && (
                      <>
                        <span className="text-amber-300">Pinned</span>
                        <span aria-hidden="true" className="text-slate-600">
                          ·
                        </span>
                      </>
                    )}
                    <span className={CATEGORY_TEXT_CLASS[entry.category]}>
                      {CATEGORY_LABEL[entry.category]}
                    </span>
                    {entry.version && (
                      <>
                        <span aria-hidden="true" className="text-slate-600">
                          ·
                        </span>
                        <span className="tabular-nums text-slate-300">{entry.version}</span>
                      </>
                    )}
                    <span aria-hidden="true" className="text-slate-600">
                      ·
                    </span>
                    <time dateTime={entry.date} className="tabular-nums text-slate-400">
                      {entry.date}
                    </time>
                  </div>

                  <h3 className="mt-1.5 text-base font-bold leading-snug text-slate-50">
                    {entry.title}
                  </h3>
                  <p className="mt-1 text-sm leading-relaxed text-slate-200/90">
                    {entry.summary}
                  </p>

                  {entry.body.length > 0 && (
                    <ul className="mt-3 space-y-1.5 border-t border-slate-700/55 pt-2.5 text-[13px] leading-relaxed text-slate-300">
                      {entry.body.map((line, index) => (
                        <li key={index} className="flex items-start gap-2">
                          <span
                            aria-hidden="true"
                            className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-sky-400/80"
                          />
                          <span>{line}</span>
                        </li>
                      ))}
                    </ul>
                  )}
                </article>
              ))
            )}
          </div>

          {/* Footer */}
          <div className="flex items-center justify-between gap-3 border-t border-slate-700/55 bg-[#080d16]/85 px-4 py-3 sm:px-5">
            <p className="text-xs tabular-nums text-slate-400">
              Showing {entries.length} of {GAME_ANNOUNCEMENTS.length} dispatches
            </p>
            <button
              type="button"
              onClick={onClose}
              className="min-h-[40px] rounded-lg border border-amber-300/55 bg-[#162238] px-4 py-1.5 text-xs font-semibold text-slate-100 transition-colors hover:border-amber-300 hover:bg-[#1e2d4a]"
            >
              Close
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
