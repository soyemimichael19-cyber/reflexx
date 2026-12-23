import { useState } from 'react'
import {
  Check,
  Coins,
  Home,
  RotateCcw,
  ShoppingBag,
  Trophy,
} from 'lucide-react'
import { getTheme } from '../game/catalog'
import type { RunResult, SaveData } from '../game/types'

interface GameOverCardProps {
  result: RunResult
  save: SaveData
  onRestart: () => void
  onHome: () => void
  onOpenShop: () => void
  onOpenRanks: () => void
  onSaveTag: (name: string) => void
}

export function GameOverCard({
  result,
  save,
  onRestart,
  onHome,
  onOpenShop,
  onOpenRanks,
  onSaveTag,
}: GameOverCardProps) {
  const theme = getTheme(save.equippedTheme)
  const [name, setName] = useState(save.lastPlayerName || 'PLAYER')
  const [saved, setSaved] = useState(false)

  const handleSaveName = (e: React.FormEvent) => {
    e.preventDefault()
    const clean = name.trim().toUpperCase().slice(0, 10) || 'PLAYER'
    setName(clean)
    onSaveTag(clean)
    setSaved(true)
  }

  return (
    <div className="fixed inset-0 z-30 flex items-center justify-center p-4 bg-black/52 backdrop-blur-sm">
      <div className="glass-panel w-full max-w-sm rounded-3xl p-6 animate-pop-in text-center">
        {/* Badge */}
        <div className="flex items-center justify-center gap-2 mb-1">
          {result.isNewBest ? (
            <span
              className="px-2.5 py-0.5 rounded-full text-[10px] font-black uppercase tracking-[0.2em] text-slate-950"
              style={{ backgroundColor: theme.coin }}
            >
              New Best!
            </span>
          ) : (
            <span className="text-[11px] font-bold uppercase tracking-[0.24em] text-white/45">
              Run Over
            </span>
          )}
        </div>

        {/* Big Score */}
        <div
          className="font-mono-num text-5xl sm:text-6xl font-black tracking-tight text-white my-1"
          style={{
            textShadow: result.isNewBest
              ? `0 0 28px rgba(${theme.glowRgb}, 0.5)`
              : undefined,
          }}
        >
          {result.score.toLocaleString()}
        </div>

        {/* Compact Run Stats */}
        <div className="grid grid-cols-4 gap-2 my-5">
          <div className="rounded-2xl bg-white/[0.045] border border-white/8 py-2 px-1">
            <div className="font-mono-num text-sm font-black text-amber-300 flex items-center justify-center gap-0.5">
              <Coins className="w-3 h-3" />+{result.coinsEarned}
            </div>
            <div className="text-[9px] font-bold uppercase tracking-wider text-white/45 mt-0.5">
              Coins
            </div>
          </div>
          <div className="rounded-2xl bg-white/[0.045] border border-white/8 py-2 px-1">
            <div className="font-mono-num text-sm font-black text-white">
              {result.elapsed.toFixed(1)}s
            </div>
            <div className="text-[9px] font-bold uppercase tracking-wider text-white/45 mt-0.5">
              Time
            </div>
          </div>
          <div className="rounded-2xl bg-white/[0.045] border border-white/8 py-2 px-1">
            <div className="font-mono-num text-sm font-black text-white">
              x{result.bestCombo}
            </div>
            <div className="text-[9px] font-bold uppercase tracking-wider text-white/45 mt-0.5">
              Combo
            </div>
          </div>
          <div className="rounded-2xl bg-white/[0.045] border border-white/8 py-2 px-1">
            <div
              className="font-mono-num text-sm font-black"
              style={{ color: theme.player }}
            >
              T{result.tier}
            </div>
            <div className="text-[9px] font-bold uppercase tracking-wider text-white/45 mt-0.5">
              Tier
            </div>
          </div>
        </div>

        {/* Pass-the-phone Leaderboard Tag Input */}
        {result.madeLeaderboard && (
          <form
            onSubmit={handleSaveName}
            className="mb-4 rounded-2xl bg-white/[0.05] border border-white/12 p-2.5 flex items-center gap-2"
          >
            <div className="text-[10px] font-black uppercase tracking-wider text-amber-300 px-1.5 shrink-0">
              #{result.rank}
            </div>
            <input
              id="player-tag-input"
              type="text"
              maxLength={10}
              value={name}
              onChange={(e) => {
                setName(e.target.value.toUpperCase())
                setSaved(false)
              }}
              placeholder="YOUR TAG"
              className="flex-1 min-w-0 bg-transparent text-sm font-display font-bold uppercase tracking-wider text-white outline-none placeholder:text-white/30"
            />
            <button
              id="save-tag-btn"
              type="submit"
              className="px-2.5 py-1.5 rounded-xl bg-white/12 hover:bg-white/20 text-[11px] font-bold uppercase tracking-wider text-white flex items-center gap-1 transition cursor-pointer shrink-0"
            >
              <Check className="w-3.5 h-3.5" />
              {saved ? 'Saved' : 'Tag'}
            </button>
          </form>
        )}

        {/* Instant Restart CTA */}
        <button
          id="restart-btn"
          onClick={onRestart}
          className="w-full py-4 rounded-2xl font-display font-black text-base tracking-[0.14em] uppercase flex items-center justify-center gap-2 text-slate-950 transition-transform active:scale-95 hover:scale-[1.02] cursor-pointer"
          style={{
            backgroundColor: theme.player,
            boxShadow: `0 0 28px rgba(${theme.glowRgb}, 0.5)`,
          }}
        >
          <RotateCcw className="w-5 h-5 stroke-[2.5]" />
          Play Again
        </button>

        {/* Secondary Icon Row */}
        <div className="grid grid-cols-3 gap-2 mt-3">
          <button
            id="gameover-shop-btn"
            onClick={onOpenShop}
            className="py-2.5 rounded-xl bg-white/[0.06] hover:bg-white/[0.12] border border-white/8 text-[11px] font-bold uppercase tracking-wider text-white/80 flex items-center justify-center gap-1.5 transition cursor-pointer"
          >
            <ShoppingBag className="w-3.5 h-3.5" />
            Shop
          </button>
          <button
            id="gameover-ranks-btn"
            onClick={onOpenRanks}
            className="py-2.5 rounded-xl bg-white/[0.06] hover:bg-white/[0.12] border border-white/8 text-[11px] font-bold uppercase tracking-wider text-white/80 flex items-center justify-center gap-1.5 transition cursor-pointer"
          >
            <Trophy className="w-3.5 h-3.5" />
            Ranks
          </button>
          <button
            id="gameover-home-btn"
            onClick={onHome}
            className="py-2.5 rounded-xl bg-white/[0.06] hover:bg-white/[0.12] border border-white/8 text-[11px] font-bold uppercase tracking-wider text-white/80 flex items-center justify-center gap-1.5 transition cursor-pointer"
          >
            <Home className="w-3.5 h-3.5" />
            Home
          </button>
        </div>

        <p className="mt-3 text-[10px] font-semibold tracking-wider uppercase text-white/35">
          Press Space or R for instant retry
        </p>
      </div>
    </div>
  )
}
