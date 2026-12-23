import { useEffect, useRef, useState } from 'react'
import { Check, Coins, Lock, Palette, Sparkles, X, Zap } from 'lucide-react'
import { getTheme, SKINS, THEMES, TRAILS } from '../game/catalog'
import { drawPlayerSkin, drawTrail } from '../game/renderer'
import type { SaveData, TrailNode } from '../game/types'

type ShopTab = 'skins' | 'trails' | 'themes'

interface ShopModalProps {
  save: SaveData
  onClose: () => void
  onBuyOrEquip: (category: ShopTab, id: string, price: number) => void
}

function LivePreviewCanvas({
  skinId,
  trailId,
  themeId,
}: {
  skinId: string
  trailId: string
  themeId: string
}) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null)

  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return
    const ctx = canvas.getContext('2d')
    if (!ctx) return

    let rafId = 0
    let t = 0
    let last = performance.now()
    const trail: TrailNode[] = []
    let emit = 0

    const render = (now: number) => {
      const dt = Math.min(0.05, Math.max(0.001, (now - last) / 1000))
      last = now
      t += dt

      const w = canvas.width / (window.devicePixelRatio || 1)
      const h = canvas.height / (window.devicePixelRatio || 1)
      const theme = getTheme(themeId)

      const dpr = Math.min(2, window.devicePixelRatio || 1)
      const targetW = Math.round(canvas.clientWidth * dpr)
      const targetH = Math.round(canvas.clientHeight * dpr)
      if (canvas.width !== targetW || canvas.height !== targetH) {
        canvas.width = targetW
        canvas.height = targetH
      }
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0)

      const cw = canvas.clientWidth
      const ch = canvas.clientHeight

      // Track backdrop
      const bg = ctx.createLinearGradient(0, 0, 0, ch)
      bg.addColorStop(0, theme.bgTop)
      bg.addColorStop(1, theme.bgBottom)
      ctx.fillStyle = bg
      ctx.fillRect(0, 0, cw, ch)

      // Scrolling lane lines
      ctx.strokeStyle = theme.laneLine
      ctx.lineWidth = 2
      const offset = (t * 210) % 44
      for (const frac of [0.25, 0.5, 0.75]) {
        const lx = cw * frac
        ctx.beginPath()
        for (let y = offset - 44; y < ch + 44; y += 44) {
          ctx.moveTo(lx, y)
          ctx.lineTo(lx, y + 22)
        }
        ctx.stroke()
      }

      // Glowing side accents
      ctx.strokeStyle = theme.trackEdge
      ctx.lineWidth = 2
      ctx.globalAlpha = 0.65
      ctx.beginPath()
      ctx.moveTo(6, 0)
      ctx.lineTo(6, ch)
      ctx.moveTo(cw - 6, 0)
      ctx.lineTo(cw - 6, ch)
      ctx.stroke()
      ctx.globalAlpha = 1

      // Smooth figure-8 weave
      const px = cw * 0.5 + Math.sin(t * 2.1) * Math.min(68, cw * 0.24)
      const py = ch * 0.48
      const tilt = Math.cos(t * 2.1) * 0.85

      emit += dt
      if (emit >= 0.016) {
        emit = 0
        for (const n of trail) {
          n.y += 140 * 0.016 * 1.4
        }
        trail.push({
          x: px,
          y: py + 10,
          life: 0.36,
          maxLife: 0.36,
          size: 21,
          jumpHeight: 0,
          laneTilt: tilt,
          dash: false,
        })
        if (trail.length > 26) trail.shift()
      } else {
        for (const n of trail) {
          n.y += 220 * dt
        }
      }

      for (let i = trail.length - 1; i >= 0; i--) {
        trail[i].life -= dt
        if (trail[i].life <= 0) trail.splice(i, 1)
      }

      drawTrail(ctx, trail, trailId, skinId, theme, t, false)

      ctx.save()
      ctx.translate(px, py)
      ctx.rotate(tilt * 0.25)
      drawPlayerSkin(ctx, skinId, 24, theme, t, false, false)
      ctx.restore()

      // Keep lint calm for unused vars
      void w
      void h

      rafId = requestAnimationFrame(render)
    }

    rafId = requestAnimationFrame(render)
    return () => cancelAnimationFrame(rafId)
  }, [skinId, trailId, themeId])

  return (
    <canvas
      ref={canvasRef}
      className="w-full h-32 rounded-2xl border border-white/10"
    />
  )
}

export function ShopModal({ save, onClose, onBuyOrEquip }: ShopModalProps) {
  const [tab, setTab] = useState<ShopTab>('skins')
  const [previewSkin, setPreviewSkin] = useState(save.equippedSkin)
  const [previewTrail, setPreviewTrail] = useState(save.equippedTrail)
  const [previewTheme, setPreviewTheme] = useState(save.equippedTheme)

  const theme = getTheme(previewTheme)

  const items =
    tab === 'skins'
      ? SKINS.map((s) => ({
          ...s,
          owned: save.ownedSkins.includes(s.id),
          equipped: save.equippedSkin === s.id,
        }))
      : tab === 'trails'
        ? TRAILS.map((tr) => ({
            ...tr,
            owned: save.ownedTrails.includes(tr.id),
            equipped: save.equippedTrail === tr.id,
          }))
        : THEMES.map((th) => ({
            ...th,
            tag: 'THEME',
            owned: save.ownedThemes.includes(th.id),
            equipped: save.equippedTheme === th.id,
          }))

  return (
    <div className="fixed inset-0 z-40 flex items-center justify-center p-4 bg-black/55 backdrop-blur-sm">
      <div className="glass-panel w-full max-w-md rounded-3xl p-5 animate-pop-in flex flex-col max-h-[90dvh]">
        {/* Header */}
        <div className="flex items-center justify-between mb-3">
          <div>
            <h2 className="font-display text-xl font-black tracking-wide text-white">
              ARMORY
            </h2>
            <p className="text-[11px] uppercase tracking-widest text-white/45">
              Customize your runner
            </p>
          </div>
          <div className="flex items-center gap-2">
            <div className="flex items-center gap-1.5 rounded-full bg-amber-400/15 border border-amber-400/30 px-3 py-1.5">
              <Coins className="w-4 h-4 text-amber-300" />
              <span className="font-mono-num text-sm font-bold text-amber-200">
                {save.coins}
              </span>
            </div>
            <button
              id="shop-close-btn"
              onClick={onClose}
              className="p-2 rounded-full bg-white/8 hover:bg-white/16 text-white/80 transition cursor-pointer"
              aria-label="Close shop"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Live Animated Preview */}
        <div className="relative mb-3">
          <LivePreviewCanvas
            skinId={previewSkin}
            trailId={previewTrail}
            themeId={previewTheme}
          />
          <div className="absolute bottom-2 left-2.5 px-2 py-0.5 rounded-md bg-black/55 text-[10px] font-bold tracking-widest uppercase text-white/75">
            Live Preview
          </div>
        </div>

        {/* Tabs */}
        <div className="grid grid-cols-3 gap-1.5 p-1 rounded-2xl bg-white/5 mb-3">
          {[
            { id: 'skins' as const, label: 'Skins', icon: Zap },
            { id: 'trails' as const, label: 'Trails', icon: Sparkles },
            { id: 'themes' as const, label: 'Themes', icon: Palette },
          ].map(({ id, label, icon: Icon }) => {
            const active = tab === id
            return (
              <button
                key={id}
                id={`shop-tab-${id}`}
                onClick={() => setTab(id)}
                className={`flex items-center justify-center gap-1.5 py-2 rounded-xl text-xs font-bold uppercase tracking-wider transition cursor-pointer ${
                  active
                    ? 'bg-white text-slate-950 shadow-sm'
                    : 'text-white/60 hover:text-white hover:bg-white/5'
                }`}
              >
                <Icon className="w-3.5 h-3.5" />
                {label}
              </button>
            )
          })}
        </div>

        {/* Item Grid */}
        <div className="grid grid-cols-2 gap-2.5 overflow-y-auto no-scrollbar pr-0.5">
          {items.map((item) => {
            const canAfford = save.coins >= item.price
            const isPreviewed =
              (tab === 'skins' && previewSkin === item.id) ||
              (tab === 'trails' && previewTrail === item.id) ||
              (tab === 'themes' && previewTheme === item.id)
            const palette = tab === 'themes' ? getTheme(item.id) : null

            return (
              <button
                key={item.id}
                id={`shop-item-${item.id}`}
                onClick={() => {
                  if (tab === 'skins') setPreviewSkin(item.id)
                  if (tab === 'trails') setPreviewTrail(item.id)
                  if (tab === 'themes') setPreviewTheme(item.id)
                  if (item.owned || canAfford) {
                    onBuyOrEquip(tab, item.id, item.price)
                  }
                }}
                className={`text-left rounded-2xl p-3 border transition-all cursor-pointer flex flex-col justify-between gap-2 ${
                  item.equipped
                    ? 'bg-white/12 border-white/45'
                    : isPreviewed
                      ? 'bg-white/8 border-white/25'
                      : 'bg-white/[0.04] border-white/8 hover:bg-white/[0.08]'
                }`}
              >
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <div className="text-sm font-bold text-white leading-tight">
                      {item.name}
                    </div>
                    <div className="text-[10px] font-bold tracking-widest text-white/45 uppercase mt-0.5">
                      {item.tag}
                    </div>
                  </div>
                  {palette && (
                    <div className="flex -space-x-1 shrink-0 pt-0.5">
                      <span
                        className="w-3.5 h-3.5 rounded-full border border-white/30"
                        style={{ backgroundColor: palette.player }}
                      />
                      <span
                        className="w-3.5 h-3.5 rounded-full border border-white/30"
                        style={{ backgroundColor: palette.hazard }}
                      />
                    </div>
                  )}
                </div>

                <div className="flex items-center justify-between">
                  {item.equipped ? (
                    <span
                      className="inline-flex items-center gap-1 text-[11px] font-extrabold uppercase tracking-wider"
                      style={{ color: theme.player }}
                    >
                      <Check className="w-3.5 h-3.5" />
                      Active
                    </span>
                  ) : item.owned ? (
                    <span className="text-[11px] font-bold uppercase tracking-wider text-white/70">
                      Equip
                    </span>
                  ) : (
                    <span
                      className={`inline-flex items-center gap-1 font-mono-num text-xs font-bold ${
                        canAfford ? 'text-amber-300' : 'text-white/35'
                      }`}
                    >
                      {!canAfford && <Lock className="w-3 h-3" />}
                      <Coins className="w-3 h-3" />
                      {item.price}
                    </span>
                  )}
                </div>
              </button>
            )
          })}
        </div>
      </div>
    </div>
  )
}
