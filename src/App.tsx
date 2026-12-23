import { useCallback, useEffect, useRef, useState } from 'react'
import {
  ArrowUp,
  Coins,
  Hourglass,
  Magnet,
  Pause,
  Play,
  RotateCcw,
  Shield,
  Volume2,
  VolumeX,
  Zap,
  Home,
} from 'lucide-react'
import { GameOverCard } from './components/GameOverCard'
import { HomeOverlay } from './components/HomeOverlay'
import { LeaderboardModal } from './components/LeaderboardModal'
import { ShopModal } from './components/ShopModal'
import { audio } from './game/audio'
import { getTheme } from './game/catalog'
import { ReflexxEngine } from './game/engine'
import { loadSave, persistSave, sortAndTrimLeaderboard } from './game/storage'
import type { HudSnapshot, RunResult, SaveData } from './game/types'

const INITIAL_HUD: HudSnapshot = {
  phase: 'home',
  score: 0,
  bestScore: 0,
  coinsThisRun: 0,
  totalCoins: 0,
  elapsed: 0,
  tier: 1,
  combo: 1,
  comboTimer: 0,
  dashReady: 1,
  shieldActive: false,
  magnetTimer: 0,
  slowmoTimer: 0,
  tierFlash: 0,
  speedPct: 100,
  isFever: false,
  controlsHint: false,
}

export function App() {
  const canvasRef = useRef<HTMLCanvasElement | null>(null)
  const engineRef = useRef<ReflexxEngine | null>(null)
  const saveRef = useRef<SaveData>(loadSave())

  const [save, setSave] = useState<SaveData>(saveRef.current)
  const [hud, setHud] = useState<HudSnapshot>(INITIAL_HUD)
  const [runResult, setRunResult] = useState<RunResult | null>(null)
  const [modal, setModal] = useState<'none' | 'shop' | 'ranks'>('none')

  const commitSave = useCallback((updater: (prev: SaveData) => SaveData) => {
    const next = updater(saveRef.current)
    saveRef.current = next
    setSave(next)
    persistSave(next)
    engineRef.current?.updateSave(next)
  }, [])

  const handleGameOver = useCallback(
    (result: RunResult) => {
      setRunResult(result)
      commitSave((prev) => {
        const nextCoins = prev.coins + result.coinsEarned
        const nextTotalCoins = prev.totalCoinsEarned + result.coinsEarned
        const nextBest = Math.max(prev.bestScore, result.score)
        const nextLongest = Math.max(prev.longestRun, result.elapsed)
        const nextBestCombo = Math.max(prev.bestCombo, result.bestCombo)
        let nextLeaderboard = prev.leaderboard
        if (result.madeLeaderboard) {
          nextLeaderboard = sortAndTrimLeaderboard([
            ...prev.leaderboard,
            {
              id: result.entryId,
              name: prev.lastPlayerName || 'PLAYER',
              score: result.score,
              time: result.elapsed,
              tier: result.tier,
              date: Date.now(),
            },
          ])
        }
        return {
          ...prev,
          coins: nextCoins,
          totalCoinsEarned: nextTotalCoins,
          bestScore: nextBest,
          longestRun: nextLongest,
          totalRuns: prev.totalRuns + 1,
          bestCombo: nextBestCombo,
          leaderboard: nextLeaderboard,
        }
      })
    },
    [commitSave],
  )

  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return
    const engine = new ReflexxEngine(canvas, saveRef.current, {
      onHud: setHud,
      onGameOver: handleGameOver,
    })
    engineRef.current = engine
    engine.startLoop()

    return () => {
      engine.destroy()
      engineRef.current = null
    }
  }, [handleGameOver])

  // Global mute shortcut (M)
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null
      if (target && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA')) return
      if (e.code === 'KeyM') {
        commitSave((prev) => ({ ...prev, muted: !prev.muted }))
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [commitSave])

  const toggleMute = useCallback(() => {
    audio.unlock()
    commitSave((prev) => {
      const nextMuted = !prev.muted
      engineRef.current?.setMuted(nextMuted)
      return { ...prev, muted: nextMuted }
    })
  }, [commitSave])

  const handlePlay = useCallback(() => {
    setModal('none')
    setRunResult(null)
    engineRef.current?.startGame()
  }, [])

  const handleHome = useCallback(() => {
    setModal('none')
    setRunResult(null)
    engineRef.current?.goHome()
  }, [])

  const handleBuyOrEquip = useCallback(
    (category: 'skins' | 'trails' | 'themes', id: string, price: number) => {
      audio.unlock()
      commitSave((prev) => {
        if (category === 'skins') {
          if (prev.ownedSkins.includes(id)) {
            audio.playUi(false)
            return { ...prev, equippedSkin: id }
          }
          if (prev.coins < price) return prev
          audio.playUi(true)
          return {
            ...prev,
            coins: prev.coins - price,
            ownedSkins: [...prev.ownedSkins, id],
            equippedSkin: id,
          }
        }
        if (category === 'trails') {
          if (prev.ownedTrails.includes(id)) {
            audio.playUi(false)
            return { ...prev, equippedTrail: id }
          }
          if (prev.coins < price) return prev
          audio.playUi(true)
          return {
            ...prev,
            coins: prev.coins - price,
            ownedTrails: [...prev.ownedTrails, id],
            equippedTrail: id,
          }
        }
        if (prev.ownedThemes.includes(id)) {
          audio.playUi(false)
          return { ...prev, equippedTheme: id }
        }
        if (prev.coins < price) return prev
        audio.playUi(true)
        return {
          ...prev,
          coins: prev.coins - price,
          ownedThemes: [...prev.ownedThemes, id],
          equippedTheme: id,
        }
      })
    },
    [commitSave],
  )

  const handleSaveTag = useCallback(
    (tag: string) => {
      if (!runResult) return
      audio.unlock()
      audio.playUi(true)
      commitSave((prev) => ({
        ...prev,
        lastPlayerName: tag,
        leaderboard: prev.leaderboard.map((entry) =>
          entry.id === runResult.entryId ? { ...entry, name: tag } : entry,
        ),
      }))
    },
    [commitSave, runResult],
  )

  const theme = getTheme(save.equippedTheme)

  return (
    <div
      className="relative w-full h-full overflow-hidden"
      style={{ backgroundColor: theme.bgTop }}
    >
      {/* Full-screen unobstructed 60fps Game Canvas */}
      <canvas
        ref={canvasRef}
        className="block w-full h-full touch-none"
      />

      {/* Home Screen Overlay (floats over live AI attract mode) */}
      {hud.phase === 'home' && modal === 'none' && (
        <HomeOverlay
          save={save}
          onPlay={handlePlay}
          onOpenShop={() => {
            audio.unlock()
            audio.playUi(false)
            setModal('shop')
          }}
          onOpenRanks={() => {
            audio.unlock()
            audio.playUi(false)
            setModal('ranks')
          }}
          onToggleMute={toggleMute}
        />
      )}

      {/* Minimal Active Gameplay HUD */}
      {(hud.phase === 'playing' || hud.phase === 'paused') && (
        <>
          <div className="fixed top-0 inset-x-0 z-20 flex items-start justify-between p-3.5 sm:p-5 pointer-events-none">
            {/* Score + Combo */}
            <div className="flex flex-col items-start gap-1">
              <div className="glass-pill rounded-2xl px-3.5 py-1.5 flex items-baseline gap-2.5">
                <span className="font-mono-num text-2xl sm:text-3xl font-black text-white leading-none">
                  {hud.score.toLocaleString()}
                </span>
                {hud.combo > 1 && (
                  <span
                    className="font-mono-num text-xs font-black px-1.5 py-0.5 rounded-md text-slate-950"
                    style={{
                      backgroundColor: hud.isFever ? theme.coin : theme.player,
                    }}
                  >
                    x{hud.combo}
                  </span>
                )}
              </div>
              {hud.combo > 1 && (
                <div className="w-24 h-1 rounded-full bg-white/15 overflow-hidden ml-1">
                  <div
                    className="h-full rounded-full transition-all duration-75"
                    style={{
                      width: `${Math.max(0, Math.min(100, hud.comboTimer * 100))}%`,
                      backgroundColor: hud.isFever ? theme.coin : theme.player,
                    }}
                  />
                </div>
              )}
            </div>

            {/* Center Tier & Active Power-Ups */}
            <div className="flex flex-col items-center gap-1.5">
              <div className="glass-pill rounded-full px-3 py-1 flex items-center gap-2 text-[11px] font-mono-num font-bold text-white/85">
                <span style={{ color: theme.player }}>T{hud.tier}</span>
                <span className="w-1 h-1 rounded-full bg-white/30" />
                <span>{hud.elapsed.toFixed(0)}s</span>
              </div>

              {(hud.shieldActive || hud.magnetTimer > 0 || hud.slowmoTimer > 0) && (
                <div className="flex items-center gap-1.5">
                  {hud.shieldActive && (
                    <div
                      className="glass-pill px-2 py-1 rounded-full flex items-center gap-1 text-[10px] font-bold"
                      style={{ color: theme.shield }}
                    >
                      <Shield className="w-3.5 h-3.5" />
                    </div>
                  )}
                  {hud.magnetTimer > 0 && (
                    <div className="glass-pill px-2 py-1 rounded-full flex items-center gap-1.5">
                      <Magnet className="w-3.5 h-3.5" style={{ color: theme.magnet }} />
                      <div className="w-9 h-1 rounded-full bg-white/15 overflow-hidden">
                        <div
                          className="h-full"
                          style={{
                            width: `${hud.magnetTimer * 100}%`,
                            backgroundColor: theme.magnet,
                          }}
                        />
                      </div>
                    </div>
                  )}
                  {hud.slowmoTimer > 0 && (
                    <div className="glass-pill px-2 py-1 rounded-full flex items-center gap-1.5">
                      <Hourglass className="w-3.5 h-3.5" style={{ color: theme.slowmo }} />
                      <div className="w-9 h-1 rounded-full bg-white/15 overflow-hidden">
                        <div
                          className="h-full"
                          style={{
                            width: `${hud.slowmoTimer * 100}%`,
                            backgroundColor: theme.slowmo,
                          }}
                        />
                      </div>
                    </div>
                  )}
                </div>
              )}
            </div>

            {/* Coins + Mute + Pause */}
            <div className="flex items-center gap-1.5 pointer-events-auto">
              <div className="glass-pill rounded-full px-3 py-1.5 flex items-center gap-1.5">
                <Coins className="w-3.5 h-3.5 text-amber-300" />
                <span className="font-mono-num text-xs sm:text-sm font-black text-white">
                  {hud.coinsThisRun}
                </span>
              </div>
              <button
                id="hud-mute-btn"
                onClick={toggleMute}
                className="glass-pill p-2 rounded-full text-white/80 hover:text-white transition cursor-pointer"
                aria-label={save.muted ? 'Unmute' : 'Mute'}
              >
                {save.muted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
              </button>
              <button
                id="hud-pause-btn"
                onClick={() => engineRef.current?.togglePause()}
                className="glass-pill p-2 rounded-full text-white/80 hover:text-white transition cursor-pointer"
                aria-label={hud.phase === 'paused' ? 'Resume' : 'Pause'}
              >
                {hud.phase === 'paused' ? (
                  <Play className="w-4 h-4 fill-white" />
                ) : (
                  <Pause className="w-4 h-4" />
                )}
              </button>
            </div>
          </div>

          {/* Unobtrusive First-Run Control Hint */}
          {hud.phase === 'playing' && hud.controlsHint && (
            <div className="fixed bottom-7 inset-x-0 z-10 flex justify-center pointer-events-none px-20">
              <div className="glass-pill rounded-full px-3.5 py-1.5 text-[10px] sm:text-[11px] font-bold uppercase tracking-widest text-white/80 animate-pulse text-center">
                Tap left / right to dodge
              </div>
            </div>
          )}

          {/* Thumb-Friendly Bottom Action Pills (Jump & Dash) */}
          {hud.phase === 'playing' && (
            <div className="fixed bottom-5 inset-x-0 z-20 px-5 flex items-center justify-between pointer-events-none max-w-2xl mx-auto">
              <button
                id="action-jump-btn"
                onPointerDown={(e) => {
                  e.stopPropagation()
                  engineRef.current?.triggerJump()
                }}
                className="pointer-events-auto glass-pill w-14 h-14 sm:w-12 sm:h-12 rounded-2xl flex flex-col items-center justify-center text-white/85 active:scale-90 transition cursor-pointer"
                aria-label="Jump"
              >
                <ArrowUp className="w-5 h-5" style={{ color: theme.gate }} />
                <span className="text-[8px] font-black tracking-wider uppercase opacity-70">
                  Jump
                </span>
              </button>

              <button
                id="action-dash-btn"
                onPointerDown={(e) => {
                  e.stopPropagation()
                  engineRef.current?.triggerDash()
                }}
                className="pointer-events-auto relative overflow-hidden glass-pill w-14 h-14 sm:w-12 sm:h-12 rounded-2xl flex flex-col items-center justify-center text-white/85 active:scale-90 transition cursor-pointer"
                aria-label="Phase Dash"
                style={{
                  borderColor:
                    hud.dashReady >= 1 ? `rgba(${theme.glowRgb}, 0.6)` : undefined,
                }}
              >
                {/* Live recharge fill */}
                <div
                  className="absolute inset-x-0 bottom-0 opacity-25 transition-all duration-100"
                  style={{
                    height: `${hud.dashReady * 100}%`,
                    backgroundColor: theme.player,
                  }}
                />
                <Zap
                  className="w-5 h-5 relative z-10"
                  style={{
                    color: hud.dashReady >= 1 ? theme.player : 'rgba(255,255,255,0.45)',
                  }}
                />
                <span className="text-[8px] font-black tracking-wider uppercase opacity-70 relative z-10">
                  Dash
                </span>
              </button>
            </div>
          )}
        </>
      )}

      {/* Pause Modal */}
      {hud.phase === 'paused' && (
        <div className="fixed inset-0 z-30 flex items-center justify-center p-4 bg-black/55 backdrop-blur-sm">
          <div className="glass-panel w-full max-w-xs rounded-3xl p-6 animate-pop-in text-center">
            <h2 className="font-display text-2xl font-black tracking-wider text-white">
              PAUSED
            </h2>
            <p className="text-xs font-mono-num text-white/50 mt-1">
              Score {hud.score.toLocaleString()} • Tier {hud.tier}
            </p>
            <div className="mt-5 flex flex-col gap-2.5">
              <button
                id="resume-btn"
                onClick={() => engineRef.current?.togglePause()}
                className="w-full py-3.5 rounded-2xl font-display font-black text-sm tracking-[0.14em] uppercase flex items-center justify-center gap-2 text-slate-950 cursor-pointer transition-transform active:scale-95"
                style={{ backgroundColor: theme.player }}
              >
                <Play className="w-4 h-4 fill-slate-950" />
                Resume
              </button>
              <button
                id="pause-restart-btn"
                onClick={handlePlay}
                className="w-full py-3 rounded-2xl bg-white/8 hover:bg-white/14 text-xs font-extrabold uppercase tracking-[0.14em] text-white flex items-center justify-center gap-2 cursor-pointer transition"
              >
                <RotateCcw className="w-4 h-4" />
                Restart
              </button>
              <button
                id="pause-home-btn"
                onClick={handleHome}
                className="w-full py-3 rounded-2xl bg-white/5 hover:bg-white/10 text-xs font-extrabold uppercase tracking-[0.14em] text-white/75 flex items-center justify-center gap-2 cursor-pointer transition"
              >
                <Home className="w-4 h-4" />
                Home
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Snappy Game Over Card */}
      {hud.phase === 'gameover' && runResult && modal === 'none' && (
        <GameOverCard
          result={runResult}
          save={save}
          onRestart={handlePlay}
          onHome={handleHome}
          onOpenShop={() => setModal('shop')}
          onOpenRanks={() => setModal('ranks')}
          onSaveTag={handleSaveTag}
        />
      )}

      {/* Shop Modal */}
      {modal === 'shop' && (
        <ShopModal
          save={save}
          onClose={() => setModal('none')}
          onBuyOrEquip={handleBuyOrEquip}
        />
      )}

      {/* Leaderboard Modal */}
      {modal === 'ranks' && (
        <LeaderboardModal save={save} onClose={() => setModal('none')} />
      )}
    </div>
  )
}

export default App
