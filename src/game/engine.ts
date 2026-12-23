import { audio } from './audio'
import { getTheme } from './catalog'
import {
  drawCoin,
  drawObstacle,
  drawPlayerSkin,
  drawPowerUp,
  drawTrail,
} from './renderer'
import type {
  Coin,
  FloatingText,
  GamePhase,
  HudSnapshot,
  Obstacle,
  Particle,
  PowerUpItem,
  PowerUpType,
  RunResult,
  SaveData,
  Shockwave,
  ThemePalette,
  TrailNode,
} from './types'

const LANE_COUNT = 4
const TIER_INTERVAL = 15 // seconds per difficulty escalation
const DASH_DURATION = 0.3
const DASH_COOLDOWN = 3.0
const JUMP_DURATION = 0.48
const MAGNET_DURATION = 8.0
const SLOWMO_DURATION = 6.0
const COMBO_DURATION = 4.2

interface StreakLine {
  x: number
  y: number
  len: number
  speedMul: number
  alpha: number
  side: -1 | 1
}

export interface EngineCallbacks {
  onHud: (snapshot: HudSnapshot) => void
  onGameOver: (result: RunResult) => void
}

export class ReflexxEngine {
  private canvas: HTMLCanvasElement
  private ctx: CanvasRenderingContext2D
  private callbacks: EngineCallbacks
  private save: SaveData
  private theme: ThemePalette

  private rafId: number | null = null
  private lastFrameTs = 0
  private width = 390
  private height = 740
  private dpr = 1
  private trackX = 20
  private trackW = 350
  private laneW = 87.5
  private playerY = 600
  private playerSize = 24

  private phase: GamePhase = 'home'
  private time = 0
  private elapsed = 0
  private tier = 1
  private tierFlash = 0
  private score = 0
  private distanceScore = 0
  private coinsThisRun = 0
  private combo = 1
  private comboTimer = 0
  private bestComboRun = 1
  private controlsHint = true

  // Player state
  private targetLane = 1
  private lanePos = 1
  private laneVel = 0
  private laneTilt = 0
  private jumpTimer = 0
  private jumpHeight = 0
  private isJumping = false
  private dashTimer = 0
  private dashCooldown = 0
  private invulnTimer = 0
  private shieldActive = false
  private magnetTimer = 0
  private slowmoTimer = 0

  // Juice
  private shakeMag = 0
  private hitStopTimer = 0
  private flashAlpha = 0
  private flashColor = '#ffffff'
  private scrollOffset = 0
  private highwaySway = 0

  // World entities
  private nextId = 1
  private obstacles: Obstacle[] = []
  private coins: Coin[] = []
  private powerUps: PowerUpItem[] = []
  private particles: Particle[] = []
  private floatingTexts: FloatingText[] = []
  private trail: TrailNode[] = []
  private shockwaves: Shockwave[] = []
  private streaks: StreakLine[] = []
  private spawnTimer = 0.7
  private powerUpSpawnTimer = 9.5
  private coinWaveTimer = 1.6
  private lastSafeLane = 1
  private hudEmitTimer = 0
  private trailEmitTimer = 0

  // Gesture tracking
  private pointerDown = false
  private pointerStartX = 0
  private pointerStartY = 0
  private pointerStartTime = 0
  private pointerSwiped = false

  // Bound listeners
  private handleResizeBound: () => void
  private handleKeyDownBound: (e: KeyboardEvent) => void
  private handlePointerDownBound: (e: PointerEvent) => void
  private handlePointerMoveBound: (e: PointerEvent) => void
  private handlePointerUpBound: (e: PointerEvent) => void

  constructor(
    canvas: HTMLCanvasElement,
    initialSave: SaveData,
    callbacks: EngineCallbacks,
  ) {
    this.canvas = canvas
    const ctx = canvas.getContext('2d')
    if (!ctx) throw new Error('Canvas 2D context unavailable')
    this.ctx = ctx
    this.save = initialSave
    this.theme = getTheme(initialSave.equippedTheme)
    this.callbacks = callbacks

    audio.setMuted(initialSave.muted)

    this.handleResizeBound = this.handleResize.bind(this)
    this.handleKeyDownBound = this.handleKeyDown.bind(this)
    this.handlePointerDownBound = this.handlePointerDown.bind(this)
    this.handlePointerMoveBound = this.handlePointerMove.bind(this)
    this.handlePointerUpBound = this.handlePointerUp.bind(this)

    this.initStreaks()
    this.handleResize()
    this.attachEvents()
    this.resetWorld('home')
  }

  private initStreaks() {
    this.streaks = []
    for (let i = 0; i < 28; i++) {
      this.streaks.push({
        x: Math.random(),
        y: Math.random(),
        len: 40 + Math.random() * 110,
        speedMul: 0.45 + Math.random() * 1.15,
        alpha: 0.1 + Math.random() * 0.25,
        side: i % 2 === 0 ? -1 : 1,
      })
    }
  }

  private attachEvents() {
    window.addEventListener('resize', this.handleResizeBound)
    window.addEventListener('keydown', this.handleKeyDownBound, { passive: false })
    this.canvas.addEventListener('pointerdown', this.handlePointerDownBound)
    window.addEventListener('pointermove', this.handlePointerMoveBound)
    window.addEventListener('pointerup', this.handlePointerUpBound)
    window.addEventListener('pointercancel', this.handlePointerUpBound)
  }

  destroy() {
    if (this.rafId !== null) {
      cancelAnimationFrame(this.rafId)
      this.rafId = null
    }
    audio.stopBeat()
    window.removeEventListener('resize', this.handleResizeBound)
    window.removeEventListener('keydown', this.handleKeyDownBound)
    this.canvas.removeEventListener('pointerdown', this.handlePointerDownBound)
    window.removeEventListener('pointermove', this.handlePointerMoveBound)
    window.removeEventListener('pointerup', this.handlePointerUpBound)
    window.removeEventListener('pointercancel', this.handlePointerUpBound)
  }

  startLoop() {
    if (this.rafId !== null) return
    this.lastFrameTs = performance.now()
    const loop = (now: number) => {
      const rawDt = (now - this.lastFrameTs) / 1000
      this.lastFrameTs = now
      const dt = Math.min(0.05, Math.max(0.001, rawDt))
      this.update(dt)
      this.render()
      this.rafId = requestAnimationFrame(loop)
    }
    this.rafId = requestAnimationFrame(loop)
  }

  updateSave(nextSave: SaveData) {
    this.save = nextSave
    this.theme = getTheme(nextSave.equippedTheme)
    audio.setMuted(nextSave.muted)
    if (this.phase === 'playing' && !nextSave.muted) {
      audio.unlock()
    }
    this.emitHud(true)
  }

  setMuted(muted: boolean) {
    audio.setMuted(muted)
    if (!muted && this.phase === 'playing') {
      audio.unlock()
      audio.startBeat()
    }
  }

  private handleResize() {
    const parent = this.canvas.parentElement
    const w = parent ? parent.clientWidth : window.innerWidth
    const h = parent ? parent.clientHeight : window.innerHeight
    this.dpr = Math.min(2, window.devicePixelRatio || 1)
    this.width = Math.max(280, w)
    this.height = Math.max(420, h)
    this.canvas.width = Math.round(this.width * this.dpr)
    this.canvas.height = Math.round(this.height * this.dpr)
    this.ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0)

    const maxTrack = Math.min(500, this.width * 0.92)
    const minTrack = Math.min(this.width - 20, 320)
    this.trackW = Math.max(minTrack, Math.min(maxTrack, this.width - 24))
    this.trackX = (this.width - this.trackW) / 2
    this.laneW = this.trackW / LANE_COUNT
    this.playerY = this.height * (this.height < 650 ? 0.77 : 0.8)
    this.playerSize = Math.max(20, Math.min(27, this.laneW * 0.27))
  }

  private resetWorld(nextPhase: GamePhase) {
    this.phase = nextPhase
    this.elapsed = 0
    this.tier = 1
    this.tierFlash = 0
    this.score = 0
    this.distanceScore = 0
    this.coinsThisRun = 0
    this.combo = 1
    this.comboTimer = 0
    this.bestComboRun = 1
    this.controlsHint = nextPhase === 'playing'

    this.targetLane = Math.floor(Math.random() * 2) + 1
    this.lanePos = this.targetLane
    this.laneVel = 0
    this.laneTilt = 0
    this.jumpTimer = 0
    this.jumpHeight = 0
    this.isJumping = false
    this.dashTimer = 0
    this.dashCooldown = 0
    this.invulnTimer = 0
    this.shieldActive = false
    this.magnetTimer = 0
    this.slowmoTimer = 0

    this.shakeMag = 0
    this.hitStopTimer = 0
    this.flashAlpha = 0
    this.highwaySway = 0

    this.obstacles = []
    this.coins = []
    this.powerUps = []
    this.particles = []
    this.floatingTexts = []
    this.trail = []
    this.shockwaves = []
    this.spawnTimer = nextPhase === 'home' ? 0.4 : 0.85
    this.powerUpSpawnTimer = 8.5 + Math.random() * 3.5
    this.coinWaveTimer = 1.1
    this.lastSafeLane = this.targetLane

    if (nextPhase === 'playing') {
      audio.unlock()
      audio.updateMusicState(1, false)
      audio.startBeat()
    } else {
      audio.stopBeat()
    }

    this.emitHud(true)
  }

  startGame() {
    audio.unlock()
    audio.playUi(false)
    this.resetWorld('playing')
  }

  goHome() {
    this.resetWorld('home')
  }

  togglePause() {
    if (this.phase === 'playing') {
      this.phase = 'paused'
      audio.stopBeat()
      this.emitHud(true)
    } else if (this.phase === 'paused') {
      this.phase = 'playing'
      audio.unlock()
      audio.startBeat()
      this.lastFrameTs = performance.now()
      this.emitHud(true)
    }
  }

  // Public player input actions (usable from touch buttons, gestures, keyboard)
  moveLane(dir: -1 | 1) {
    if (this.phase !== 'playing') return
    audio.unlock()
    const next = Math.max(0, Math.min(LANE_COUNT - 1, this.targetLane + dir))
    if (next !== this.targetLane) {
      this.targetLane = next
      this.controlsHint = false
      audio.playSwitch()
      const px = this.getPlayerX()
      this.spawnParticles(px, this.playerY, this.theme.player, 4, 'spark', 90)
    }
  }

  triggerJump() {
    if (this.phase !== 'playing') return
    audio.unlock()
    if (!this.isJumping) {
      this.isJumping = true
      this.jumpTimer = JUMP_DURATION
      this.controlsHint = false
      audio.playJump()
      const px = this.getPlayerX()
      this.shockwaves.push({
        x: px,
        y: this.playerY + 6,
        radius: 8,
        maxRadius: 42,
        life: 0.25,
        maxLife: 0.25,
        color: this.theme.player,
        lineWidth: 2.5,
      })
    }
  }

  triggerDash() {
    if (this.phase !== 'playing') return
    audio.unlock()
    if (this.dashCooldown <= 0 && this.dashTimer <= 0) {
      this.dashTimer = DASH_DURATION
      this.dashCooldown = DASH_COOLDOWN
      this.invulnTimer = Math.max(this.invulnTimer, DASH_DURATION + 0.14)
      this.controlsHint = false
      this.shakeMag = Math.max(this.shakeMag, 4)
      audio.playDash()
      const px = this.getPlayerX()
      this.shockwaves.push({
        x: px,
        y: this.playerY,
        radius: 12,
        maxRadius: 72,
        life: 0.3,
        maxLife: 0.3,
        color: '#ffffff',
        lineWidth: 3.5,
      })
      this.spawnParticles(px, this.playerY + 12, '#ffffff', 14, 'shard', 260)
    }
  }

  private handleKeyDown(e: KeyboardEvent) {
    // Do not steal keyboard events from inputs (like name entry on Game Over)
    const target = e.target as HTMLElement | null
    if (target && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA')) {
      return
    }

    if (e.code === 'ArrowLeft' || e.code === 'KeyA') {
      e.preventDefault()
      this.moveLane(-1)
    } else if (e.code === 'ArrowRight' || e.code === 'KeyD') {
      e.preventDefault()
      this.moveLane(1)
    } else if (e.code === 'Space' || e.code === 'ArrowUp' || e.code === 'KeyW') {
      e.preventDefault()
      if (this.phase === 'playing') {
        this.triggerJump()
      } else if (this.phase === 'gameover') {
        this.startGame()
      }
    } else if (
      e.code === 'ShiftLeft' ||
      e.code === 'ShiftRight' ||
      e.code === 'ArrowDown' ||
      e.code === 'KeyS'
    ) {
      e.preventDefault()
      this.triggerDash()
    } else if (e.code === 'KeyR' && this.phase === 'gameover') {
      e.preventDefault()
      this.startGame()
    } else if (e.code === 'KeyP' || e.code === 'Escape') {
      if (this.phase === 'playing' || this.phase === 'paused') {
        e.preventDefault()
        this.togglePause()
      }
    }
  }

  private handlePointerDown(e: PointerEvent) {
    if (this.phase !== 'playing') return
    audio.unlock()
    this.pointerDown = true
    this.pointerStartX = e.clientX
    this.pointerStartY = e.clientY
    this.pointerStartTime = performance.now()
    this.pointerSwiped = false
  }

  private handlePointerMove(e: PointerEvent) {
    if (!this.pointerDown || this.pointerSwiped || this.phase !== 'playing') return
    const dx = e.clientX - this.pointerStartX
    const dy = e.clientY - this.pointerStartY
    const absX = Math.abs(dx)
    const absY = Math.abs(dy)
    const threshold = 28

    if (absX > threshold || absY > threshold) {
      this.pointerSwiped = true
      if (absX > absY) {
        this.moveLane(dx > 0 ? 1 : -1)
      } else if (dy < 0) {
        this.triggerJump()
      } else {
        this.triggerDash()
      }
    }
  }

  private handlePointerUp(e: PointerEvent) {
    if (!this.pointerDown) return
    const wasSwiped = this.pointerSwiped
    const dt = performance.now() - this.pointerStartTime
    this.pointerDown = false
    this.pointerSwiped = false

    if (this.phase !== 'playing' || wasSwiped || dt > 360) return

    // Quick tap: left half moves left, right half moves right
    const rect = this.canvas.getBoundingClientRect()
    const relX = e.clientX - rect.left
    if (relX < rect.width * 0.5) {
      this.moveLane(-1)
    } else {
      this.moveLane(1)
    }
  }

  private getBaseSpeed(): number {
    // Scale proportionally with height for consistent feel across phone & desktop
    const hScale = Math.max(0.76, Math.min(1.18, this.height / 760))
    const tierRamp = Math.min(5, this.tier - 1) * 76
    const intraTier = Math.min(55, (this.elapsed % TIER_INTERVAL) * 2.1)
    const extraTier = Math.max(0, this.tier - 6) * 26
    return (390 + tierRamp + intraTier + extraTier) * hScale
  }

  private getEffectiveTrackX(): number {
    return this.trackX + this.highwaySway
  }

  private getPlayerX(): number {
    return this.getEffectiveTrackX() + (this.lanePos + 0.5) * this.laneW
  }

  private update(dt: number) {
    this.time += dt

    if (this.phase === 'paused') return

    // Hit-stop micro-freeze for juicy impact feel
    if (this.hitStopTimer > 0) {
      this.hitStopTimer -= dt
      this.shakeMag *= Math.pow(0.08, dt)
      return
    }

    const slowFactor = this.slowmoTimer > 0 ? 0.52 : 1
    const dashBoost = this.dashTimer > 0 ? 1.55 : 1
    const worldSpeed =
      this.phase === 'gameover'
        ? 42
        : this.getBaseSpeed() * slowFactor * dashBoost

    const worldDt = dt * slowFactor

    // Decay flashes & shake
    this.shakeMag *= Math.pow(0.002, dt)
    if (this.shakeMag < 0.2) this.shakeMag = 0
    this.flashAlpha = Math.max(0, this.flashAlpha - dt * 2.8)
    this.tierFlash = Math.max(0, this.tierFlash - dt * 0.65)

    // Scroll track & background streaks
    this.scrollOffset += worldSpeed * dt
    for (const s of this.streaks) {
      s.y += (worldSpeed / this.height) * s.speedMul * dt * 1.35
      if (s.y > 1.25) {
        s.y = -0.2
        s.x = Math.random()
      }
    }

    // Subtle highway sway in Tier 5+ (purely atmospheric + thrilling)
    if (this.phase === 'playing' && this.tier >= 5) {
      const swayAmp = Math.min(20, (this.tier - 4) * 6)
      this.highwaySway = Math.sin(this.elapsed * 1.1) * swayAmp
    } else {
      this.highwaySway *= Math.pow(0.05, dt)
    }

    // Update particles / shockwaves / floating texts even on gameover
    this.updateEffects(dt)

    if (this.phase === 'gameover') return

    // Active run progression
    if (this.phase === 'playing') {
      this.elapsed += worldDt
      const newTier = 1 + Math.floor(this.elapsed / TIER_INTERVAL)
      if (newTier > this.tier) {
        this.tier = newTier
        this.tierFlash = 1
        this.score += 100 * (this.tier - 1)
        this.flashAlpha = 0.22
        this.flashColor = this.theme.player
        audio.playTierUp()
        audio.updateMusicState(this.tier, this.slowmoTimer > 0)
        this.spawnFloatingText(
          this.width / 2,
          this.playerY - 110,
          `TIER ${this.tier}`,
          'SPEED UP!',
          this.theme.coin,
          1.25,
        )
      }

      // Distance score climbs smoothly with tier & combo
      this.distanceScore += (worldSpeed / 46) * dt * (1 + (this.combo - 1) * 0.15)
      this.score = Math.floor(this.distanceScore)
    } else if (this.phase === 'home') {
      // Gentle attract-mode loop tier variety
      this.elapsed = (this.elapsed + dt) % 45
      this.tier = 1 + Math.floor(this.elapsed / 15)
    }

    // Timers
    if (this.dashTimer > 0) this.dashTimer = Math.max(0, this.dashTimer - dt)
    if (this.dashCooldown > 0) this.dashCooldown = Math.max(0, this.dashCooldown - dt)
    if (this.invulnTimer > 0) this.invulnTimer = Math.max(0, this.invulnTimer - dt)
    if (this.magnetTimer > 0) this.magnetTimer = Math.max(0, this.magnetTimer - dt)
    if (this.slowmoTimer > 0) {
      this.slowmoTimer = Math.max(0, this.slowmoTimer - dt)
      if (this.slowmoTimer === 0) {
        audio.updateMusicState(this.tier, false)
      }
    }

    if (this.comboTimer > 0) {
      this.comboTimer = Math.max(0, this.comboTimer - dt)
      if (this.comboTimer === 0) {
        this.combo = 1
      }
    }

    // AI autopilot during home screen attract mode
    if (this.phase === 'home') {
      this.runAttractAI()
    }

    // Spring-interpolate player lane position for ultra-snappy feel
    const stiffness = 240
    const damping = 26
    const force = (this.targetLane - this.lanePos) * stiffness
    this.laneVel += (force - this.laneVel * damping) * dt
    this.lanePos += this.laneVel * dt
    this.laneTilt = Math.max(-1, Math.min(1, this.laneVel * 0.085))

    // Jump arc physics
    if (this.isJumping) {
      this.jumpTimer -= dt
      if (this.jumpTimer <= 0) {
        this.jumpTimer = 0
        this.jumpHeight = 0
        this.isJumping = false
        if (this.phase === 'playing') {
          audio.playLand()
          this.spawnParticles(
            this.getPlayerX(),
            this.playerY + 12,
            this.theme.player,
            5,
            'circle',
            85,
          )
        }
      } else {
        const p = 1 - this.jumpTimer / JUMP_DURATION
        this.jumpHeight = Math.sin(p * Math.PI) * 38
      }
    }

    // Trail emission
    this.trailEmitTimer += dt
    if (this.trailEmitTimer >= 0.014) {
      this.trailEmitTimer = 0
      const px = this.getPlayerX()
      this.trail.push({
        x: px,
        y: this.playerY + 8,
        life: 0.28,
        maxLife: 0.28,
        size: this.playerSize * 0.85,
        jumpHeight: this.jumpHeight,
        laneTilt: this.laneTilt,
        dash: this.dashTimer > 0,
      })
      if (this.trail.length > 24) this.trail.shift()
    }

    // Spawners
    this.spawnTimer -= worldDt
    if (this.spawnTimer <= 0) {
      this.spawnWave()
      const baseInterval = Math.max(0.56, 1.32 - (this.tier - 1) * 0.12)
      const jitter = 0.08 + Math.random() * 0.22
      this.spawnTimer = baseInterval + jitter
    }

    this.coinWaveTimer -= worldDt
    if (this.coinWaveTimer <= 0) {
      this.spawnCoinArc()
      this.coinWaveTimer = 2.1 + Math.random() * 1.4
    }

    if (this.phase === 'playing') {
      this.powerUpSpawnTimer -= worldDt
      if (this.powerUpSpawnTimer <= 0) {
        this.spawnPowerUp()
        this.powerUpSpawnTimer = 10.5 + Math.random() * 5.0
      }
    }

    // Update obstacles
    this.updateObstacles(worldSpeed, dt)

    // Update coins & magnet pull
    this.updateCoins(worldSpeed, dt)

    // Update power-ups
    this.updatePowerUps(worldSpeed, dt)

    // Emit throttled HUD snapshot to React
    this.hudEmitTimer += dt
    if (this.hudEmitTimer >= 0.05) {
      this.hudEmitTimer = 0
      this.emitHud(false)
    }
  }

  private runAttractAI() {
    // Simple smart pilot so the home screen looks alive and awesome
    const danger = new Array<number>(LANE_COUNT).fill(0)
    let shouldJump = false

    for (const obs of this.obstacles) {
      const dist = this.playerY - obs.y
      if (dist > -30 && dist < 240) {
        const urgency = 1 / Math.max(0.1, dist / 140)
        for (let l = obs.lane; l < obs.lane + obs.span; l++) {
          const laneIdx = Math.round(l)
          if (laneIdx >= 0 && laneIdx < LANE_COUNT) {
            if (obs.kind === 'gate' && dist < 115 && dist > 35 && laneIdx === this.targetLane) {
              shouldJump = true
            } else {
              danger[laneIdx] += urgency * 2
            }
          }
        }
        if (obs.kind === 'sweeper' && obs.moveDir !== 0) {
          const target = Math.round(obs.targetLane)
          if (target >= 0 && target < LANE_COUNT) {
            danger[target] += urgency * 1.8
          }
        }
      }
    }

    if (shouldJump && !this.isJumping) {
      this.isJumping = true
      this.jumpTimer = JUMP_DURATION
    }

    if (danger[this.targetLane] > 0.6) {
      let bestLane = this.targetLane
      let bestScore = danger[this.targetLane]
      for (let i = 0; i < LANE_COUNT; i++) {
        const d = danger[i] + Math.abs(i - this.targetLane) * 0.08
        if (d < bestScore) {
          bestScore = d
          bestLane = i
        }
      }
      this.targetLane = bestLane
    } else {
      // Opportunistically grab nearby coin
      for (const c of this.coins) {
        const dist = this.playerY - c.y
        if (dist > 60 && dist < 210 && danger[c.lane] < 0.25) {
          this.targetLane = c.lane
          break
        }
      }
    }
  }

  private spawnWave() {
    const startY = -80
    const tier = this.tier
    const r = Math.random()

    // Guarantee at least one safe lane near lastSafeLane for fairness
    const shiftChoices = [-1, 0, 1].filter(
      (d) => this.lastSafeLane + d >= 0 && this.lastSafeLane + d < LANE_COUNT,
    )
    const safeLane =
      this.lastSafeLane + shiftChoices[Math.floor(Math.random() * shiftChoices.length)]
    this.lastSafeLane = safeLane

    // Tier 2+: Low Jumpable Laser Gate
    if (tier >= 2 && r < (tier >= 4 ? 0.3 : 0.24)) {
      const span = r < 0.14 ? LANE_COUNT : 2 + Math.floor(Math.random() * 2)
      const lane = span === LANE_COUNT ? 0 : Math.floor(Math.random() * (LANE_COUNT - span + 1))
      this.obstacles.push({
        id: this.nextId++,
        kind: 'gate',
        lane,
        startLane: lane,
        targetLane: lane,
        span,
        y: startY,
        height: 28,
        passed: false,
        nearMissed: false,
        hit: false,
        moveTimer: 0,
        moveDir: 0,
        telegraphed: false,
        pulsePhase: Math.random() * Math.PI * 2,
      })
      // Put a coin line right above the gate to reward jumping!
      const coinLane = lane + Math.floor(Math.random() * span)
      this.coins.push({
        id: this.nextId++,
        lane: coinLane,
        xOffset: 0,
        y: startY - 46,
        value: tier >= 4 ? 3 : 1,
        collected: false,
        magnetized: false,
        spin: Math.random() * Math.PI * 2,
      })
      return
    }

    // Tier 3+: Sliding Sweeper Drone
    if (tier >= 3 && r < 0.5) {
      const lane = Math.floor(Math.random() * LANE_COUNT)
      const moveDir: -1 | 1 =
        lane === 0 ? 1 : lane === LANE_COUNT - 1 ? -1 : Math.random() < 0.5 ? -1 : 1
      this.obstacles.push({
        id: this.nextId++,
        kind: 'sweeper',
        lane,
        startLane: lane,
        targetLane: lane + moveDir,
        span: 1,
        y: startY,
        height: 44,
        passed: false,
        nearMissed: false,
        hit: false,
        moveTimer: 0.45 + Math.random() * 0.25,
        moveDir,
        telegraphed: false,
        pulsePhase: Math.random() * Math.PI * 2,
      })
      // Add an extra static block away from sweeper's path at higher tiers
      if (tier >= 4) {
        const blocked = new Set([lane, lane + moveDir])
        const candidates = [0, 1, 2, 3].filter((l) => !blocked.has(l))
        if (candidates.length >= 2) {
          const bLane = candidates[Math.floor(Math.random() * candidates.length)]
          this.obstacles.push({
            id: this.nextId++,
            kind: 'block',
            lane: bLane,
            startLane: bLane,
            targetLane: bLane,
            span: 1,
            y: startY,
            height: 46,
            passed: false,
            nearMissed: false,
            hit: false,
            moveTimer: 0,
            moveDir: 0,
            telegraphed: false,
            pulsePhase: Math.random() * Math.PI * 2,
          })
        }
      }
      return
    }

    // Tier 4+: 3-lane wall with 1 guaranteed glowing safe gap
    if (tier >= 4 && r < 0.78) {
      for (let l = 0; l < LANE_COUNT; l++) {
        if (l === safeLane) continue
        this.obstacles.push({
          id: this.nextId++,
          kind: 'wall',
          lane: l,
          startLane: l,
          targetLane: l,
          span: 1,
          y: startY,
          height: 48,
          passed: false,
          nearMissed: false,
          hit: false,
          moveTimer: 0,
          moveDir: 0,
          telegraphed: false,
          pulsePhase: l * 0.6,
        })
      }
      // Guiding coin inside the safe lane
      this.coins.push({
        id: this.nextId++,
        lane: safeLane,
        xOffset: 0,
        y: startY,
        value: Math.random() < 0.35 ? 3 : 1,
        collected: false,
        magnetized: false,
        spin: Math.random() * Math.PI * 2,
      })
      return
    }

    // Classic 1 or 2-lane blocks (never blocking safeLane)
    const count = tier === 1 ? (Math.random() < 0.55 ? 1 : 2) : 2
    const pool = [0, 1, 2, 3].filter((l) => l !== safeLane)
    // Shuffle
    for (let i = pool.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1))
      ;[pool[i], pool[j]] = [pool[j], pool[i]]
    }
    const chosen = pool.slice(0, Math.min(count, pool.length))
    for (const l of chosen) {
      this.obstacles.push({
        id: this.nextId++,
        kind: 'block',
        lane: l,
        startLane: l,
        targetLane: l,
        span: 1,
        y: startY,
        height: 46,
        passed: false,
        nearMissed: false,
        hit: false,
        moveTimer: 0,
        moveDir: 0,
        telegraphed: false,
        pulsePhase: l * 0.4,
      })
    }
  }

  private spawnCoinArc() {
    const lane = this.lastSafeLane
    const count = 3 + (Math.random() < 0.45 ? 1 : 0)
    const superChance = this.tier >= 3 ? 0.16 : 0.08
    for (let i = 0; i < count; i++) {
      const y = -50 - i * 48
      // Avoid spawning coin straight inside a solid block
      const blocked = this.obstacles.some(
        (o) =>
          o.kind !== 'gate' &&
          Math.abs(o.y - y) < 38 &&
          lane >= o.lane &&
          lane < o.lane + o.span,
      )
      if (blocked) continue
      this.coins.push({
        id: this.nextId++,
        lane,
        xOffset: 0,
        y,
        value: Math.random() < superChance ? 3 : 1,
        collected: false,
        magnetized: false,
        spin: i * 0.55,
      })
    }
  }

  private spawnPowerUp() {
    const types: PowerUpType[] = ['shield', 'magnet', 'slowmo']
    // Prefer shield slightly if player doesn't have one
    let pick: PowerUpType
    if (!this.shieldActive && Math.random() < 0.4) {
      pick = 'shield'
    } else {
      pick = types[Math.floor(Math.random() * types.length)]
    }
    const lane = Math.floor(Math.random() * LANE_COUNT)
    this.powerUps.push({
      id: this.nextId++,
      type: pick,
      lane,
      y: -140,
      collected: false,
      bobPhase: Math.random() * Math.PI * 2,
    })
  }

  private updateObstacles(worldSpeed: number, dt: number) {
    const tx = this.getEffectiveTrackX()
    const px = this.getPlayerX()
    const pHitX = this.playerSize * 0.62
    const pHitY = this.playerSize * 0.68

    for (let i = this.obstacles.length - 1; i >= 0; i--) {
      const obs = this.obstacles[i]
      obs.y += worldSpeed * dt

      // Sweeper telegraph + slide logic
      if (obs.kind === 'sweeper' && obs.moveDir !== 0 && obs.y > 40) {
        if (!obs.telegraphed) {
          obs.telegraphed = true
        } else if (obs.moveTimer > 0) {
          obs.moveTimer -= dt
        } else {
          // Smooth slide to targetLane
          const diff = obs.targetLane - obs.lane
          obs.lane += diff * Math.min(1, dt * 8.5)
        }
      }

      if (obs.hit) {
        this.obstacles.splice(i, 1)
        continue
      }

      // Obstacle box
      const ox = tx + obs.lane * this.laneW + Math.max(8, this.laneW * 0.13)
      const ow = obs.span * this.laneW - Math.max(16, this.laneW * 0.26)
      const oh = obs.height * 0.78
      const oy = obs.y - oh / 2

      // Collision check (only during active gameplay)
      if (this.phase === 'playing') {
        const overlapX = px + pHitX > ox && px - pHitX < ox + ow
        const overlapY = this.playerY + pHitY > oy && this.playerY - pHitY < oy + oh

        if (overlapX && overlapY) {
          // Airborne cleanly clears low laser gates!
          if (obs.kind === 'gate' && this.jumpHeight > 12) {
            if (!obs.nearMissed) {
              obs.nearMissed = true
              this.rewardNearMiss('OVER!', 40, this.theme.gate)
            }
          } else if (this.dashTimer > 0) {
            // Phase Dash shatters obstacle for bonus!
            obs.hit = true
            this.distanceScore += 60
            this.shakeMag = Math.max(this.shakeMag, 8)
            this.hitStopTimer = 0.032
            audio.playShieldBreak()
            this.spawnParticles(px, obs.y, '#ffffff', 18, 'shard', 290)
            this.spawnFloatingText(px, obs.y - 20, 'SMASH!', '+60', '#ffffff', 1.1)
            this.obstacles.splice(i, 1)
            continue
          } else if (this.invulnTimer > 0) {
            // Recovery invuln ignores hit
          } else if (this.shieldActive) {
            // Shield absorbs hit and clears nearby threats
            this.shieldActive = false
            this.invulnTimer = 1.15
            this.hitStopTimer = 0.06
            this.shakeMag = 14
            this.flashAlpha = 0.45
            this.flashColor = this.theme.shield
            audio.playShieldBreak()
            this.shockwaves.push({
              x: px,
              y: this.playerY,
              radius: 18,
              maxRadius: 190,
              life: 0.42,
              maxLife: 0.42,
              color: this.theme.shield,
              lineWidth: 5,
            })
            this.spawnParticles(px, this.playerY, this.theme.shield, 30, 'shard', 340)
            this.spawnFloatingText(px, this.playerY - 40, 'SAVED!', undefined, this.theme.shield, 1.2)
            // Clear nearby obstacles inside shockwave
            this.obstacles = this.obstacles.filter((o) => Math.abs(o.y - this.playerY) > 130)
            this.emitHud(true)
            return
          } else {
            this.triggerGameOver()
            return
          }
        }

        // Near-miss bonus for grazing adjacent lane right beside a passing obstacle
        if (!obs.passed && obs.y > this.playerY + oh * 0.45) {
          obs.passed = true
          if (!obs.nearMissed && obs.kind !== 'gate') {
            const obsCenter = obs.lane + obs.span / 2 - 0.5
            const laneGap = Math.abs(this.lanePos - obsCenter)
            if (laneGap > 0.65 && laneGap < 1.25) {
              obs.nearMissed = true
              this.rewardNearMiss('CLOSE!', 25, this.theme.player)
            }
          }
        }
      }

      if (obs.y > this.height + 120) {
        this.obstacles.splice(i, 1)
      }
    }
  }

  private rewardNearMiss(label: string, basePoints: number, color: string) {
    this.combo = Math.min(5, this.combo + 1)
    this.bestComboRun = Math.max(this.bestComboRun, this.combo)
    this.comboTimer = COMBO_DURATION
    const bonus = basePoints * this.combo
    this.distanceScore += bonus
    // Trims dash cooldown!
    this.dashCooldown = Math.max(0, this.dashCooldown - 0.55)
    this.shakeMag = Math.max(this.shakeMag, 3)
    audio.playNearMiss()
    const px = this.getPlayerX()
    this.spawnParticles(px, this.playerY, color, 8, 'spark', 180)
    this.spawnFloatingText(px, this.playerY - 38, label, `+${bonus}`, color, 1.05)
  }

  private updateCoins(worldSpeed: number, dt: number) {
    const tx = this.getEffectiveTrackX()
    const px = this.getPlayerX()
    const py = this.playerY - this.jumpHeight * 0.5
    const magnetActive = this.magnetTimer > 0

    for (let i = this.coins.length - 1; i >= 0; i--) {
      const c = this.coins[i]
      c.y += worldSpeed * dt

      const cx = tx + (c.lane + 0.5) * this.laneW + c.xOffset
      const dx = px - cx
      const dy = py - c.y
      const dist = Math.hypot(dx, dy)

      if (this.phase === 'playing' && magnetActive && dist < 320) {
        c.magnetized = true
        const pull = Math.min(1, dt * 13)
        c.xOffset += dx * pull
        c.y += dy * pull
      }

      const pickupRadius = this.phase === 'playing' ? 36 : 28
      if (dist < pickupRadius) {
        if (this.phase === 'playing') {
          const feverMul = this.combo >= 5 ? 2 : 1
          const gained = c.value * feverMul
          this.coinsThisRun += gained
          this.distanceScore += 15 * c.value * this.combo
          this.comboTimer = Math.min(COMBO_DURATION, this.comboTimer + 0.45)
          audio.playCoin(c.value >= 3)
          if (c.value >= 3) {
            this.spawnFloatingText(cx, c.y - 16, `+${gained}`, 'SUPER', '#ff9f1c', 1.1)
          }
        }
        this.spawnParticles(
          cx,
          c.y,
          c.value >= 3 ? '#ff9f1c' : this.theme.coin,
          c.value >= 3 ? 14 : 7,
          'spark',
          150,
        )
        this.coins.splice(i, 1)
        continue
      }

      if (c.y > this.height + 60) {
        this.coins.splice(i, 1)
      }
    }
  }

  private updatePowerUps(worldSpeed: number, dt: number) {
    const tx = this.getEffectiveTrackX()
    const px = this.getPlayerX()

    for (let i = this.powerUps.length - 1; i >= 0; i--) {
      const p = this.powerUps[i]
      p.y += worldSpeed * dt * 0.92
      const ix = tx + (p.lane + 0.5) * this.laneW
      const dist = Math.hypot(px - ix, this.playerY - p.y)

      if (this.phase === 'playing' && dist < 44) {
        this.activatePowerUp(p.type, ix, p.y)
        this.powerUps.splice(i, 1)
        continue
      }

      if (p.y > this.height + 80) {
        this.powerUps.splice(i, 1)
      }
    }
  }

  private activatePowerUp(type: PowerUpType, x: number, y: number) {
    audio.playPowerUp(type)
    const color =
      type === 'shield'
        ? this.theme.shield
        : type === 'magnet'
          ? this.theme.magnet
          : this.theme.slowmo

    if (type === 'shield') {
      this.shieldActive = true
      this.spawnFloatingText(x, y - 24, 'SHIELD', '1 HIT SAFE', color, 1.15)
    } else if (type === 'magnet') {
      this.magnetTimer = MAGNET_DURATION
      this.spawnFloatingText(x, y - 24, 'MAGNET', '8s PULL', color, 1.15)
    } else {
      this.slowmoTimer = SLOWMO_DURATION
      audio.updateMusicState(this.tier, true)
      this.spawnFloatingText(x, y - 24, 'SLOW-MO', 'TIME WARP', color, 1.15)
    }

    this.distanceScore += 50
    this.shockwaves.push({
      x,
      y,
      radius: 10,
      maxRadius: 110,
      life: 0.36,
      maxLife: 0.36,
      color,
      lineWidth: 3.5,
    })
    this.spawnParticles(x, y, color, 18, 'shard', 230)
    this.emitHud(true)
  }

  private triggerGameOver() {
    this.phase = 'gameover'
    audio.stopBeat()
    audio.playCrash()
    this.hitStopTimer = 0.08
    this.shakeMag = 20
    this.flashAlpha = 0.55
    this.flashColor = this.theme.hazard

    const px = this.getPlayerX()
    this.shockwaves.push({
      x: px,
      y: this.playerY,
      radius: 12,
      maxRadius: 170,
      life: 0.5,
      maxLife: 0.5,
      color: this.theme.hazard,
      lineWidth: 5,
    })
    this.spawnParticles(px, this.playerY, this.theme.player, 26, 'shard', 360)
    this.spawnParticles(px, this.playerY, this.theme.hazard, 24, 'circle', 310)

    const finalScore = Math.max(0, Math.floor(this.score))
    const isNewBest = finalScore > this.save.bestScore
    const entryId = `run-${Date.now()}-${Math.floor(Math.random() * 999)}`

    // Determine if score qualifies for Top 10
    const lb = this.save.leaderboard
    const qualifies =
      finalScore > 0 &&
      (lb.length < 10 || finalScore > (lb[lb.length - 1]?.score ?? 0))

    let rank: number | null = null
    if (qualifies) {
      rank = 1 + lb.filter((e) => e.score > finalScore).length
    }

    const result: RunResult = {
      score: finalScore,
      isNewBest,
      coinsEarned: this.coinsThisRun,
      elapsed: this.elapsed,
      tier: this.tier,
      bestCombo: this.bestComboRun,
      madeLeaderboard: qualifies,
      entryId,
      rank,
    }

    this.emitHud(true)
    this.callbacks.onGameOver(result)
  }

  private updateEffects(dt: number) {
    // Trail nodes
    for (let i = this.trail.length - 1; i >= 0; i--) {
      this.trail[i].life -= dt
      if (this.trail[i].life <= 0) this.trail.splice(i, 1)
    }

    // Particles
    for (let i = this.particles.length - 1; i >= 0; i--) {
      const p = this.particles[i]
      p.life -= dt
      if (p.life <= 0) {
        this.particles.splice(i, 1)
        continue
      }
      p.x += p.vx * dt
      p.y += p.vy * dt
      p.vx *= Math.pow(0.25, dt)
      p.vy *= Math.pow(0.25, dt)
      p.rot += p.vrot * dt
    }

    // Shockwaves
    for (let i = this.shockwaves.length - 1; i >= 0; i--) {
      const s = this.shockwaves[i]
      s.life -= dt
      if (s.life <= 0) {
        this.shockwaves.splice(i, 1)
        continue
      }
      const p = 1 - s.life / s.maxLife
      s.radius = s.maxRadius * (1 - Math.pow(1 - p, 2.5))
    }

    // Floating texts
    for (let i = this.floatingTexts.length - 1; i >= 0; i--) {
      const ft = this.floatingTexts[i]
      ft.life -= dt
      if (ft.life <= 0) {
        this.floatingTexts.splice(i, 1)
        continue
      }
      ft.y += ft.vy * dt
      ft.vy *= Math.pow(0.35, dt)
    }
  }

  private spawnParticles(
    x: number,
    y: number,
    color: string,
    count: number,
    shape: Particle['shape'],
    speed: number,
  ) {
    for (let i = 0; i < count; i++) {
      const angle = Math.random() * Math.PI * 2
      const v = (0.35 + Math.random() * 0.85) * speed
      this.particles.push({
        x,
        y,
        vx: Math.cos(angle) * v,
        vy: Math.sin(angle) * v,
        size: 3 + Math.random() * 4.5,
        life: 0.28 + Math.random() * 0.34,
        maxLife: 0.62,
        color,
        shape,
        rot: Math.random() * Math.PI * 2,
        vrot: (Math.random() - 0.5) * 14,
        glow: true,
      })
    }
  }

  private spawnFloatingText(
    x: number,
    y: number,
    text: string,
    subtext: string | undefined,
    color: string,
    scale = 1,
  ) {
    this.floatingTexts.push({
      x,
      y,
      vy: -92,
      text,
      subtext,
      color,
      life: 0.78,
      maxLife: 0.78,
      scale,
    })
  }

  private emitHud(force: boolean) {
    if (!force && this.phase === 'home') return
    this.callbacks.onHud({
      phase: this.phase,
      score: Math.floor(this.score),
      bestScore: Math.max(this.save.bestScore, Math.floor(this.score)),
      coinsThisRun: this.coinsThisRun,
      totalCoins: this.save.coins + (this.phase === 'playing' ? this.coinsThisRun : 0),
      elapsed: this.elapsed,
      tier: this.tier,
      combo: this.combo,
      comboTimer: this.comboTimer / COMBO_DURATION,
      dashReady: Math.max(0, Math.min(1, 1 - this.dashCooldown / DASH_COOLDOWN)),
      shieldActive: this.shieldActive,
      magnetTimer: this.magnetTimer / MAGNET_DURATION,
      slowmoTimer: this.slowmoTimer / SLOWMO_DURATION,
      tierFlash: this.tierFlash,
      speedPct: Math.min(200, Math.round(100 + (this.tier - 1) * 18)),
      isFever: this.combo >= 5,
      controlsHint: this.controlsHint,
    })
  }

  private render() {
    const ctx = this.ctx
    const w = this.width
    const h = this.height
    const theme = this.theme
    const tx = this.getEffectiveTrackX()
    const isFever = this.combo >= 5 && this.phase === 'playing'

    ctx.save()

    // Apply micro screen shake
    if (this.shakeMag > 0.2) {
      const sx = (Math.random() - 0.5) * this.shakeMag * 1.8
      const sy = (Math.random() - 0.5) * this.shakeMag * 1.8
      ctx.translate(sx, sy)
    }

    // 1. Deep dark gradient backdrop
    const bg = ctx.createLinearGradient(0, 0, 0, h)
    bg.addColorStop(0, theme.bgTop)
    bg.addColorStop(1, theme.bgBottom)
    ctx.fillStyle = bg
    ctx.fillRect(-30, -30, w + 60, h + 60)

    // 2. Outer speed-lines / parallax atmosphere
    const sideWidth = tx
    for (const s of this.streaks) {
      const sx =
        s.side < 0
          ? s.x * Math.max(10, sideWidth - 10)
          : tx + this.trackW + 10 + s.x * Math.max(10, w - (tx + this.trackW) - 10)
      const sy = s.y * h
      ctx.strokeStyle = isFever ? theme.coin : theme.trackEdge
      ctx.globalAlpha = s.alpha * (0.65 + Math.min(0.6, (this.tier - 1) * 0.14))
      ctx.lineWidth = s.speedMul > 1.2 ? 2.2 : 1.2
      ctx.beginPath()
      ctx.moveTo(sx, sy)
      ctx.lineTo(sx, sy + s.len * (this.dashTimer > 0 ? 1.8 : 1))
      ctx.stroke()
    }
    ctx.globalAlpha = 1

    // 3. Highway surface
    ctx.fillStyle = theme.trackBg
    ctx.fillRect(tx, 0, this.trackW, h)

    // Subtle highlight glow along active player lane
    if (this.phase === 'playing' || this.phase === 'home') {
      const laneGlowX = tx + this.lanePos * this.laneW
      const lg = ctx.createLinearGradient(0, this.playerY + 60, 0, Math.max(0, this.playerY - 460))
      lg.addColorStop(0, `rgba(${theme.glowRgb}, ${isFever ? 0.19 : 0.13})`)
      lg.addColorStop(1, 'rgba(0,0,0,0)')
      ctx.fillStyle = lg
      ctx.fillRect(laneGlowX, 0, this.laneW, h)
    }

    // Horizontal pulse scan bars moving down the track
    const barSpacing = 128
    const barOffset = this.scrollOffset % barSpacing
    ctx.strokeStyle = `rgba(${theme.glowRgb}, 0.055)`
    ctx.lineWidth = 1.5
    for (let y = barOffset - barSpacing; y < h + barSpacing; y += barSpacing) {
      ctx.beginPath()
      ctx.moveTo(tx, y)
      ctx.lineTo(tx + this.trackW, y)
      ctx.stroke()
    }

    // Scrolling dashed lane dividers
    const dashLen = 38
    const gapLen = 46
    const cycle = dashLen + gapLen
    const offset = this.scrollOffset % cycle
    ctx.strokeStyle = theme.laneLine
    ctx.lineWidth = 2
    for (let l = 1; l < LANE_COUNT; l++) {
      const lx = tx + l * this.laneW
      ctx.beginPath()
      for (let y = offset - cycle; y < h + cycle; y += cycle) {
        ctx.moveTo(lx, y)
        ctx.lineTo(lx, y + dashLen)
      }
      ctx.stroke()
    }

    // Glowing highway side rails
    ctx.save()
    ctx.shadowColor = isFever ? theme.coin : theme.trackEdge
    ctx.shadowBlur = isFever ? 22 : 14
    ctx.strokeStyle = isFever ? theme.coin : theme.trackEdge
    ctx.lineWidth = 3.5
    ctx.beginPath()
    ctx.moveTo(tx, 0)
    ctx.lineTo(tx, h)
    ctx.moveTo(tx + this.trackW, 0)
    ctx.lineTo(tx + this.trackW, h)
    ctx.stroke()
    ctx.restore()

    // 4. Shockwaves underneath entities
    for (const s of this.shockwaves) {
      const a = Math.max(0, s.life / s.maxLife)
      ctx.save()
      ctx.strokeStyle = s.color
      ctx.globalAlpha = a * 0.85
      ctx.lineWidth = s.lineWidth * a
      ctx.shadowColor = s.color
      ctx.shadowBlur = 12
      ctx.beginPath()
      ctx.arc(s.x, s.y, s.radius, 0, Math.PI * 2)
      ctx.stroke()
      ctx.restore()
    }

    // 5. Magnet tether beams connecting player to pulled coins
    const px = this.getPlayerX()
    const py = this.playerY - this.jumpHeight * 0.65
    if (this.magnetTimer > 0 && this.phase === 'playing') {
      ctx.save()
      ctx.strokeStyle = theme.magnet
      ctx.lineWidth = 1.6
      ctx.globalAlpha = 0.45
      for (const c of this.coins) {
        if (!c.magnetized) continue
        const cx = tx + (c.lane + 0.5) * this.laneW + c.xOffset
        ctx.beginPath()
        ctx.moveTo(px, py)
        ctx.lineTo(cx, c.y)
        ctx.stroke()
      }
      ctx.restore()
    }

    // 6. Coins & Power-Ups
    for (const c of this.coins) {
      const cx = tx + (c.lane + 0.5) * this.laneW + c.xOffset
      drawCoin(ctx, c, cx, theme, this.time)
    }

    for (const p of this.powerUps) {
      const ix = tx + (p.lane + 0.5) * this.laneW
      drawPowerUp(ctx, p, ix, theme, this.time)
    }

    // 7. Obstacles
    for (const obs of this.obstacles) {
      drawObstacle(ctx, obs, tx, this.laneW, theme, this.time)
    }

    // 8. Player trail
    if (this.phase !== 'gameover') {
      drawTrail(
        ctx,
        this.trail,
        this.save.equippedTrail,
        this.save.equippedSkin,
        theme,
        this.time,
        isFever,
      )
    }

    // 9. Player character + dash cooldown arc + shield dome
    if (this.phase !== 'gameover') {
      const invulnBlink = this.invulnTimer > 0 && Math.floor(this.time * 22) % 2 === 0 && this.dashTimer <= 0

      // Grounded shadow beneath player (stays on ground when jumping!)
      const shadowScale = Math.max(0.45, 1 - this.jumpHeight / 95)
      ctx.fillStyle = `rgba(0, 0, 0, ${0.48 * shadowScale})`
      ctx.beginPath()
      ctx.ellipse(
        px,
        this.playerY + 14,
        this.playerSize * 0.72 * shadowScale,
        this.playerSize * 0.28 * shadowScale,
        0,
        0,
        Math.PI * 2,
      )
      ctx.fill()

      // Subtle dash recharge ring under player on ground
      if (this.phase === 'playing') {
        const dashPct = Math.max(0, Math.min(1, 1 - this.dashCooldown / DASH_COOLDOWN))
        ctx.save()
        ctx.translate(px, this.playerY + 4)
        ctx.strokeStyle = dashPct >= 1 ? `rgba(${theme.glowRgb}, 0.55)` : 'rgba(255,255,255,0.16)'
        ctx.lineWidth = dashPct >= 1 ? 2.2 : 2
        ctx.beginPath()
        ctx.arc(0, 0, this.playerSize * 1.18, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * dashPct)
        ctx.stroke()
        ctx.restore()
      }

      if (!invulnBlink) {
        ctx.save()
        ctx.translate(px, this.playerY - this.jumpHeight)
        ctx.rotate(this.laneTilt * 0.28)
        const scale = 1 + this.jumpHeight * 0.0085 + (this.dashTimer > 0 ? 0.14 : 0)
        ctx.scale(scale, scale)
        drawPlayerSkin(
          ctx,
          this.save.equippedSkin,
          this.playerSize,
          theme,
          this.time,
          this.dashTimer > 0,
          isFever,
        )
        ctx.restore()
      }

      // Active Shield Hex Ring
      if (this.shieldActive) {
        ctx.save()
        ctx.translate(px, this.playerY - this.jumpHeight)
        ctx.rotate(this.time * 1.8)
        ctx.strokeStyle = theme.shield
        ctx.shadowColor = theme.shield
        ctx.shadowBlur = 16
        ctx.lineWidth = 2.6
        const r = this.playerSize * 1.48
        ctx.beginPath()
        for (let i = 0; i < 6; i++) {
          const a = (i / 6) * Math.PI * 2
          const sx = Math.cos(a) * r
          const sy = Math.sin(a) * r
          if (i === 0) ctx.moveTo(sx, sy)
          else ctx.lineTo(sx, sy)
        }
        ctx.closePath()
        ctx.stroke()
        ctx.restore()
      }

      // Magnet aura ring
      if (this.magnetTimer > 0) {
        ctx.save()
        ctx.translate(px, this.playerY - this.jumpHeight)
        const pulse = (this.time * 1.6) % 1
        ctx.strokeStyle = theme.magnet
        ctx.globalAlpha = (1 - pulse) * 0.45
        ctx.lineWidth = 2
        ctx.beginPath()
        ctx.arc(0, 0, this.playerSize * (1.2 + pulse * 1.9), 0, Math.PI * 2)
        ctx.stroke()
        ctx.restore()
      }
    }

    // 10. Particles
    for (const p of this.particles) {
      const a = Math.max(0, p.life / p.maxLife)
      ctx.save()
      ctx.globalAlpha = a
      ctx.fillStyle = p.color
      if (p.glow) {
        ctx.shadowColor = p.color
        ctx.shadowBlur = 10
      }
      ctx.translate(p.x, p.y)
      ctx.rotate(p.rot)
      if (p.shape === 'shard') {
        ctx.beginPath()
        ctx.moveTo(0, -p.size)
        ctx.lineTo(p.size * 0.65, 0)
        ctx.lineTo(0, p.size)
        ctx.lineTo(-p.size * 0.65, 0)
        ctx.closePath()
        ctx.fill()
      } else if (p.shape === 'spark') {
        ctx.fillRect(-p.size * 1.1, -p.size * 0.32, p.size * 2.2, p.size * 0.64)
      } else {
        ctx.beginPath()
        ctx.arc(0, 0, p.size * a, 0, Math.PI * 2)
        ctx.fill()
      }
      ctx.restore()
    }

    // 11. Floating score/callout text
    for (const ft of this.floatingTexts) {
      const a = Math.max(0, Math.min(1, (ft.life / ft.maxLife) * 1.4))
      ctx.save()
      ctx.globalAlpha = a
      ctx.textAlign = 'center'
      ctx.textBaseline = 'middle'
      ctx.font = `800 ${Math.round(18 * ft.scale)}px ui-sans-serif, system-ui, sans-serif`
      ctx.shadowColor = ft.color
      ctx.shadowBlur = 12
      ctx.fillStyle = '#ffffff'
      ctx.fillText(ft.text, ft.x, ft.y)
      if (ft.subtext) {
        ctx.font = `700 ${Math.round(12 * ft.scale)}px ui-monospace, monospace`
        ctx.fillStyle = ft.color
        ctx.fillText(ft.subtext, ft.x, ft.y + 18 * ft.scale)
      }
      ctx.restore()
    }

    // 12. Slow-mo atmospheric edge tint
    if (this.slowmoTimer > 0 && this.phase === 'playing') {
      const vig = ctx.createRadialGradient(w / 2, h / 2, Math.min(w, h) * 0.25, w / 2, h / 2, Math.max(w, h) * 0.72)
      vig.addColorStop(0, 'rgba(0,0,0,0)')
      vig.addColorStop(1, 'rgba(45, 212, 191, 0.22)')
      ctx.fillStyle = vig
      ctx.fillRect(0, 0, w, h)
    }

    // 13. Home screen subtle readability scrim
    if (this.phase === 'home') {
      const scrim = ctx.createLinearGradient(0, 0, 0, h)
      scrim.addColorStop(0, 'rgba(4, 8, 18, 0.5)')
      scrim.addColorStop(0.45, 'rgba(4, 8, 18, 0.28)')
      scrim.addColorStop(1, 'rgba(4, 8, 18, 0.68)')
      ctx.fillStyle = scrim
      ctx.fillRect(0, 0, w, h)
    }

    // 14. Screen impact flash
    if (this.flashAlpha > 0.01) {
      ctx.fillStyle = this.flashColor
      ctx.globalAlpha = this.flashAlpha
      ctx.fillRect(-30, -30, w + 60, h + 60)
      ctx.globalAlpha = 1
    }

    ctx.restore()
  }
}
