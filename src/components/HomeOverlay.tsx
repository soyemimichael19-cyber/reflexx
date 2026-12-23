import { Coins, Play, ShoppingBag, Trophy, Volume2, VolumeX } from 'lucide-react'
import { getTheme } from '../game/catalog'
import type { SaveData } from '../game/types'

interface HomeOverlayProps {
  save: SaveData
  onPlay: () => void
  onOpenShop: () => void
  onOpenRanks: () => void
  onToggleMute: () => void
}

function formatShortTime(sec: number): string {
  const m = Math.floor(sec / 60)
  const s = Math.floor(sec % 60)
  return m > 0 ? `${m}:${s.toString().padStart(2, '0')}` : `${s}s`
}

export function HomeOverlay({
  save,
  onPlay,
  onOpenShop,
  onOpenRanks,
  onToggleMute,
}: HomeOverlayProps) {
  const theme = getTheme(save.equippedTheme)

  return (
    <div className="fixed inset-0 z-20 flex flex-col justify-between p-5 sm:p-8 pointer-events-none">
      {/* Top Bar */}
      <div className="flex items-center justify-between pointer-events-auto">
        <div className="glass-pill rounded-full px-3.5 py-1.5 flex items-center gap-2">
          <Coins className="w-4 h-4 text-amber-300" />
          <span className="font-mono-num text-sm font-black text-white">
            {save.coins}
          </span>
        </div>

        <button
          id="home-mute-btn"
          onClick={onToggleMute}
          className="glass-pill p-2.5 rounded-full text-white/85 hover:text-white transition cursor-pointer"
          aria-label={save.muted ? 'Unmute audio' : 'Mute audio'}
        >
          {save.muted ? <VolumeX className="w-5 h-5" /> : <Volume2 className="w-5 h-5" />}
        </button>
      </div>

      {/* Center Hero */}
      <div className="flex flex-col items-center text-center my-auto px-2">
        <h1
          className="font-display text-6xl sm:text-7xl font-black tracking-[0.06em] text-white leading-none select-none"
          style={{
            textShadow: `0 0 38px rgba(${theme.glowRgb}, 0.55), 0 8px 24px rgba(0,0,0,0.65)`,
          }}
        >
          REFLEXX
        </h1>
        <p
          className="mt-3 text-xs sm:text-sm font-bold uppercase tracking-[0.34em]"
          style={{ color: theme.player }}
        >
          Dodge • Leap • Overdrive
        </p>

        {/* Compact Best Strip */}
        <div className="mt-7 glass-pill rounded-2xl px-5 py-2.5 flex items-center gap-5 sm:gap-7">
          <div className="text-center">
            <div className="font-mono-num text-base sm:text-lg font-black text-white leading-none">
              {save.bestScore.toLocaleString()}
            </div>
            <div className="text-[9px] font-bold uppercase tracking-[0.2em] text-white/50 mt-1">
              Best
            </div>
          </div>
          <div className="w-px h-7 bg-white/12" />
          <div className="text-center">
            <div className="font-mono-num text-base sm:text-lg font-black text-white leading-none">
              {formatShortTime(save.longestRun)}
            </div>
            <div className="text-[9px] font-bold uppercase tracking-[0.2em] text-white/50 mt-1">
              Longest
            </div>
          </div>
          <div className="w-px h-7 bg-white/12" />
          <div className="text-center">
            <div className="font-mono-num text-base sm:text-lg font-black text-white leading-none">
              x{Math.max(1, save.bestCombo)}
            </div>
            <div className="text-[9px] font-bold uppercase tracking-[0.2em] text-white/50 mt-1">
              Streak
            </div>
          </div>
        </div>

        {/* Action Buttons */}
        <div className="mt-8 flex flex-col items-center gap-3 w-full max-w-[260px] pointer-events-auto">
          <button
            id="play-btn"
            onClick={onPlay}
            className="w-full py-4 rounded-2xl font-display font-black text-lg tracking-[0.14em] uppercase flex items-center justify-center gap-2.5 transition-transform active:scale-95 hover:scale-[1.03] cursor-pointer text-slate-950 animate-pulse-glow"
            style={{
              backgroundColor: theme.player,
              boxShadow: `0 0 32px rgba(${theme.glowRgb}, 0.55), 0 10px 26px rgba(0,0,0,0.4)`,
            }}
          >
            <Play className="w-5 h-5 fill-slate-950" />
            PLAY
          </button>

          <div className="grid grid-cols-2 gap-2.5 w-full">
            <button
              id="open-shop-btn"
              onClick={onOpenShop}
              className="glass-pill py-3 rounded-2xl text-xs font-extrabold uppercase tracking-[0.14em] text-white/90 hover:text-white hover:bg-white/12 flex items-center justify-center gap-1.5 transition cursor-pointer"
            >
              <ShoppingBag className="w-4 h-4" />
              Shop
            </button>
            <button
              id="open-ranks-btn"
              onClick={onOpenRanks}
              className="glass-pill py-3 rounded-2xl text-xs font-extrabold uppercase tracking-[0.14em] text-white/90 hover:text-white hover:bg-white/12 flex items-center justify-center gap-1.5 transition cursor-pointer"
            >
              <Trophy className="w-4 h-4" />
              Ranks
            </button>
          </div>
        </div>
      </div>

      {/* Subtle Bottom Control Legend & Producer Credit */}
      <div className="flex flex-col items-center gap-2">
        <div className="glass-pill rounded-full px-4 py-1.5 text-[10px] sm:text-[11px] font-semibold tracking-wider text-white/55 uppercase">
          Tap / ←→ Steer • Swipe Up / Space Jump • Swipe Down / Shift Dash
        </div>
        <div className="text-[10px] sm:text-[11px] font-bold uppercase tracking-[0.2em] text-white/45 text-center">
          Produced by <span className="text-white/85">Soyemi Michael</span>{' '}
          <span className="text-white/30">•</span>{' '}
          <span style={{ color: theme.player }}>P.K.A Aepx</span>
        </div>
      </div>
    </div>
  )
}
