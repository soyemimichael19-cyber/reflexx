import { Clock, Coins, Flame, Trophy, X } from 'lucide-react'
import { getTheme } from '../game/catalog'
import type { SaveData } from '../game/types'

interface LeaderboardModalProps {
  save: SaveData
  onClose: () => void
}

function formatTime(sec: number): string {
  const m = Math.floor(sec / 60)
  const s = Math.floor(sec % 60)
  return m > 0 ? `${m}:${s.toString().padStart(2, '0')}` : `${sec.toFixed(1)}s`
}

export function LeaderboardModal({ save, onClose }: LeaderboardModalProps) {
  const theme = getTheme(save.equippedTheme)

  return (
    <div className="fixed inset-0 z-40 flex items-center justify-center p-4 bg-black/55 backdrop-blur-sm">
      <div className="glass-panel w-full max-w-md rounded-3xl p-5 animate-pop-in flex flex-col max-h-[90dvh]">
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-2.5">
            <div
              className="w-9 h-9 rounded-xl flex items-center justify-center"
              style={{
                backgroundColor: `rgba(${theme.glowRgb}, 0.16)`,
                color: theme.player,
              }}
            >
              <Trophy className="w-5 h-5" />
            </div>
            <div>
              <h2 className="font-display text-xl font-black tracking-wide text-white leading-none">
                HIGH SCORES
              </h2>
              <p className="text-[11px] uppercase tracking-widest text-white/45 mt-1">
                Pass-the-phone leaderboard
              </p>
            </div>
          </div>
          <button
            id="leaderboard-close-btn"
            onClick={onClose}
            className="p-2 rounded-full bg-white/8 hover:bg-white/16 text-white/80 transition cursor-pointer"
            aria-label="Close leaderboard"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Personal Stats Summary */}
        <div className="grid grid-cols-4 gap-2 mb-4">
          <div className="rounded-2xl bg-white/[0.04] border border-white/8 p-2.5 text-center">
            <div className="font-mono-num text-sm font-black text-white">
              {save.bestScore}
            </div>
            <div className="text-[9px] font-bold uppercase tracking-widest text-white/45 mt-0.5">
              Best
            </div>
          </div>
          <div className="rounded-2xl bg-white/[0.04] border border-white/8 p-2.5 text-center">
            <div className="font-mono-num text-sm font-black text-amber-300 flex items-center justify-center gap-1">
              <Coins className="w-3 h-3" />
              {save.totalCoinsEarned}
            </div>
            <div className="text-[9px] font-bold uppercase tracking-widest text-white/45 mt-0.5">
              Earned
            </div>
          </div>
          <div className="rounded-2xl bg-white/[0.04] border border-white/8 p-2.5 text-center">
            <div className="font-mono-num text-sm font-black text-white flex items-center justify-center gap-1">
              <Clock className="w-3 h-3 text-white/55" />
              {formatTime(save.longestRun)}
            </div>
            <div className="text-[9px] font-bold uppercase tracking-widest text-white/45 mt-0.5">
              Longest
            </div>
          </div>
          <div className="rounded-2xl bg-white/[0.04] border border-white/8 p-2.5 text-center">
            <div className="font-mono-num text-sm font-black text-orange-300 flex items-center justify-center gap-1">
              <Flame className="w-3 h-3" />x{Math.max(1, save.bestCombo)}
            </div>
            <div className="text-[9px] font-bold uppercase tracking-widest text-white/45 mt-0.5">
              Streak
            </div>
          </div>
        </div>

        {/* Rankings List */}
        <div className="flex-1 overflow-y-auto no-scrollbar space-y-1.5">
          {save.leaderboard.map((entry, idx) => {
            const rank = idx + 1
            const rankStyle =
              rank === 1
                ? 'bg-amber-400/20 text-amber-300 border-amber-400/35'
                : rank === 2
                  ? 'bg-slate-200/15 text-slate-200 border-slate-300/25'
                  : rank === 3
                    ? 'bg-orange-400/15 text-orange-300 border-orange-400/25'
                    : 'bg-white/5 text-white/55 border-white/10'

            return (
              <div
                key={entry.id}
                className="flex items-center justify-between rounded-2xl bg-white/[0.035] border border-white/[0.07] px-3 py-2.5"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <span
                    className={`w-7 h-7 rounded-lg border text-xs font-black font-mono-num flex items-center justify-center shrink-0 ${rankStyle}`}
                  >
                    {rank}
                  </span>
                  <div className="min-w-0">
                    <div className="flex items-center gap-1.5">
                      <span className="font-display font-bold text-sm text-white truncate">
                        {entry.name}
                      </span>
                      {entry.isRival && (
                        <span className="text-[9px] font-bold uppercase tracking-wider px-1.5 py-0.5 rounded bg-white/8 text-white/45">
                          BOT
                        </span>
                      )}
                    </div>
                    <div className="text-[10px] font-mono-num text-white/40">
                      {formatTime(entry.time)} • T{entry.tier}
                    </div>
                  </div>
                </div>
                <div
                  className="font-mono-num text-base font-black shrink-0"
                  style={{ color: rank === 1 ? theme.coin : '#ffffff' }}
                >
                  {entry.score.toLocaleString()}
                </div>
              </div>
            )
          })}
        </div>

        <div className="mt-3 pt-3 border-t border-white/8 flex items-center justify-between text-[10px] text-white/45 font-semibold gap-2">
          <span className="uppercase tracking-wider truncate">
            Produced by <span className="text-white/75">Soyemi Michael</span> •{' '}
            <span style={{ color: theme.player }}>P.K.A Apex</span>
          </span>
          <span className="font-mono-num text-white/80 shrink-0">
            {save.totalRuns} RUNS
          </span>
        </div>
      </div>
    </div>
  )
}
