import React from 'react';
import { Heart, Shield, Sparkles, Swords, Zap } from 'lucide-react';
import { DUNGEON_POTION_SPECS } from '../../game/dungeon/dungeonCatalog.ts';
import type { DungeonHudSnapshot } from '../../game/dungeon/dungeonSimulation.ts';

export interface DungeonHudProps {
  snapshot: DungeonHudSnapshot;
  onUsePotion: (slotIndex: number) => void;
  onRetreat: () => void;
  onFinishSummary: () => void;
}

export const DungeonHud: React.FC<DungeonHudProps> = ({
  snapshot,
  onUsePotion,
  onRetreat,
  onFinishSummary,
}) => {
  const hpPct = Math.max(0, Math.min(100, Math.round((snapshot.hp / Math.max(1, snapshot.maxHp)) * 100)));

  return (
    <>
      {/* Top Void Dungeon Status Bar */}
      <div
        data-testid="dungeon-hud-bar"
        className="fixed top-[calc(10px+env(safe-area-inset-top))] left-1/2 -translate-x-1/2 z-30 pointer-events-auto hud-glass-surface px-3.5 py-2 flex flex-wrap items-center justify-center gap-3 max-w-[96vw] bg-[#07090d]/90 border-slate-400/50"
      >
        <div className="flex items-center gap-2">
          <span className="font-pixel text-[11px] uppercase tracking-wider text-slate-100 whitespace-nowrap">
            Room {snapshot.currentRoom}/{snapshot.totalRooms}
          </span>
          <span
            className={`px-1.5 py-0.5 rounded border text-[10px] font-mono-num whitespace-nowrap ${
              snapshot.roomCleared
                ? 'bg-cyan-950/75 border-cyan-300/55 text-cyan-100'
                : 'bg-[#12161f] border-slate-500/50 text-slate-200'
            }`}
          >
            {snapshot.roomCleared ? 'CLEAR' : `${snapshot.roomEnemiesRemaining} Left`}
          </span>
        </div>

        {/* Persistent Run Health Bar */}
        <div className="flex items-center gap-1.5">
          <Heart className="w-3.5 h-3.5 text-rose-400 shrink-0" />
          <div className="relative w-24 sm:w-28 h-3 rounded-full bg-[#140a0f] border border-rose-400/45 overflow-hidden">
            <div
              className="h-full bg-gradient-to-r from-rose-600 to-rose-400 transition-[width] duration-100"
              style={{ width: `${hpPct}%` }}
            />
          </div>
          <span className="text-[10px] font-mono-num font-bold text-rose-100 whitespace-nowrap">
            {snapshot.hp}/{snapshot.maxHp}
          </span>
        </div>

        {/* Active Combat Stats & Temporary Buffs (Knight Gear + Potions) */}
        <div className="flex items-center gap-1.5 text-[10px] font-mono-num">
          <span
            data-testid="dungeon-hud-damage"
            className="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded bg-orange-950/80 border border-orange-400/50 text-orange-200"
            title={snapshot.gearBonusDamage > 0 ? `Includes +${snapshot.gearBonusDamage} Knight Sword DMG` : 'Base Attack Damage'}
          >
            <Swords className="w-3 h-3" />
            {snapshot.effectiveDamage}
          </span>
          {snapshot.armorPct > 0 && (
            <span
              data-testid="dungeon-hud-armor"
              className="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded bg-sky-950/80 border border-sky-400/50 text-sky-200"
              title={snapshot.gearBonusArmorPct > 0 ? `Includes +${snapshot.gearBonusArmorPct}% Knight Armor` : 'Armor Mitigation'}
            >
              <Shield className="w-3 h-3" />{snapshot.armorPct}%
            </span>
          )}
          {snapshot.speedBonusPct > 0 && (
            <span className="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded bg-emerald-950/80 border border-emerald-400/50 text-emerald-200">
              <Zap className="w-3 h-3" />+{snapshot.speedBonusPct}%
            </span>
          )}
        </div>

        {/* Pooled Rewards */}
        <div className="flex items-center gap-2 text-[10.5px] font-mono-num text-slate-100">
          <span className="inline-flex items-center gap-1">
            <Sparkles className="w-3 h-3 text-cyan-200" />
            {snapshot.pooledVoidCoins} Coins
          </span>
          <span className="text-slate-300">{snapshot.pooledVoidXp} XP</span>
        </div>

        <button
          type="button"
          data-testid="dungeon-retreat-btn"
          onClick={onRetreat}
          className="px-2 py-1 rounded bg-rose-950/85 border border-rose-400/55 text-[10px] font-pixel uppercase text-rose-100 hover:brightness-110 cursor-pointer"
        >
          Retreat
        </button>
      </div>

      {/* Live Dungeon Event Banner */}
      {snapshot.status === 'active' && snapshot.lastEventMessage && (
        <div
          data-testid="dungeon-event-pill"
          className="fixed top-[calc(62px+env(safe-area-inset-top))] left-1/2 -translate-x-1/2 z-30 pointer-events-none px-3 py-1 rounded-full bg-[#090b10]/92 border border-slate-400/50 text-[10.5px] font-pixel tracking-wide text-slate-100 shadow-lg whitespace-nowrap max-w-[92vw] truncate"
        >
          {snapshot.lastEventMessage}
        </div>
      )}

      {/* Temporary 3-Slot Dungeon Potion Bar (anchored cleanly at bottom center while default hotbar is hidden) */}
      {snapshot.status === 'active' && (
        <div
          data-testid="dungeon-potion-bar"
          className="fixed bottom-[calc(18px+env(safe-area-inset-bottom))] left-1/2 -translate-x-1/2 z-30 pointer-events-auto flex flex-col items-center gap-1.5"
        >
          <div className="flex items-center gap-2">
            {snapshot.potions.map((ptype, idx) => {
              const spec = ptype ? DUNGEON_POTION_SPECS[ptype] : null;
              return (
                <button
                  key={idx}
                  type="button"
                  data-testid={`dungeon-potion-slot-${idx}`}
                  disabled={!spec}
                  onClick={() => onUsePotion(idx)}
                  title={spec ? `${spec.label} (${spec.shortLabel})` : `Empty Potion Slot ${idx + 1}`}
                  className={`relative w-16 h-13 rounded-lg hud-glass-surface bg-[#090c12]/92 flex flex-col items-center justify-center gap-0.5 text-[9.5px] font-pixel transition-transform ${
                    spec
                      ? 'cursor-pointer hover:brightness-115 active:scale-95 border-cyan-300/75'
                      : 'opacity-45 cursor-default border-slate-600/50'
                  }`}
                >
                  <span className="absolute top-0.5 left-1.5 text-[8px] font-mono-num text-slate-400">
                    {idx + 1}
                  </span>
                  {spec ? (
                    <>
                      <span
                        className="w-3 h-3 rounded-full border border-white/75"
                        style={{ backgroundColor: spec.colorHex }}
                      />
                      <span className="text-[8.5px] text-white whitespace-nowrap">{spec.shortLabel}</span>
                    </>
                  ) : (
                    <span className="text-[8px] text-slate-500">Empty</span>
                  )}
                </button>
              );
            })}
          </div>
          <span className="hidden sm:inline text-[9px] font-mono-num tracking-wide text-slate-400/90">
            Click: Slash · 1–3: Potion · E: Exit Portal
          </span>
        </div>
      )}

      {/* Victory / Defeat Summary Modal */}
      {snapshot.status !== 'active' && (
        <div
          data-testid="dungeon-summary-modal"
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 pointer-events-auto flex items-center justify-center bg-[#030406]/88 p-4"
        >
          <div className="w-full max-w-sm rounded-xl hud-glass-surface bg-[#090c12]/95 p-6 text-center flex flex-col gap-4 border-slate-400/60 shadow-2xl">
            <h2
              className={`font-pixel text-lg uppercase tracking-wider ${
                snapshot.status === 'victory' ? 'text-cyan-200' : 'text-rose-400'
              }`}
            >
              {snapshot.status === 'victory' ? 'Void Dungeon Cleared!' : 'Dungeon Failed'}
            </h2>
            <div className="grid grid-cols-2 gap-2 text-xs font-mono-num text-slate-100">
              <div className="p-2 rounded bg-[#0e121a] border border-slate-700/70">
                <div className="text-[10px] text-slate-400">Rooms Cleared</div>
                <div className="text-sm font-bold">{snapshot.roomsClearedCount}/{snapshot.totalRooms}</div>
              </div>
              <div className="p-2 rounded bg-[#0e121a] border border-slate-700/70">
                <div className="text-[10px] text-slate-400">Enemies Defeated</div>
                <div className="text-sm font-bold">{snapshot.enemiesDefeated}</div>
              </div>
              <div className="p-2 rounded bg-[#0e121a] border border-cyan-400/40">
                <div className="text-[10px] text-cyan-200">Void Coins</div>
                <div className="text-sm font-bold text-slate-100">
                  {snapshot.status === 'victory' ? `+${snapshot.pooledVoidCoins}` : '0'}
                </div>
              </div>
              <div className="p-2 rounded bg-[#0e121a] border border-slate-500/50">
                <div className="text-[10px] text-slate-300">Void XP</div>
                <div className="text-sm font-bold text-slate-100">
                  {snapshot.status === 'victory' ? `+${snapshot.pooledVoidXp}` : '0'}
                </div>
              </div>
            </div>
            <p className="text-[11px] text-slate-300">
              {snapshot.status === 'victory'
                ? 'Your collected Void Coins and Void Mastery XP have been saved. Temporary dungeon stats and potions have expired.'
                : 'No rewards were kept. Temporary dungeon stats and potions have expired.'}
            </p>
            <button
              type="button"
              data-testid="dungeon-return-home-btn"
              onClick={onFinishSummary}
              className="hud-glass-btn hud-glass-btn--cyan w-full py-2.5 font-pixel text-xs uppercase tracking-wider cursor-pointer"
            >
              Return to Homeworld
            </button>
          </div>
        </div>
      )}
    </>
  );
};

