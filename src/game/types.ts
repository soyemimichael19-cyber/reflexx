export type GamePhase = 'home' | 'playing' | 'paused' | 'gameover'

export type PowerUpType = 'shield' | 'magnet' | 'slowmo'

export type ObstacleKind = 'block' | 'gate' | 'sweeper' | 'wall'

export interface ThemePalette {
  id: string
  name: string
  price: number
  bgTop: string
  bgBottom: string
  trackBg: string
  trackEdge: string
  laneLine: string
  player: string
  playerAccent: string
  hazard: string
  hazardAlt: string
  gate: string
  coin: string
  shield: string
  magnet: string
  slowmo: string
  glowRgb: string
  hazardRgb: string
}

export interface SkinDef {
  id: string
  name: string
  price: number
  tag: string
}

export interface TrailDef {
  id: string
  name: string
  price: number
  tag: string
}

export interface LeaderboardEntry {
  id: string
  name: string
  score: number
  time: number
  tier: number
  date: number
  isRival?: boolean
}

export interface SaveData {
  coins: number
  totalCoinsEarned: number
  bestScore: number
  longestRun: number
  totalRuns: number
  bestCombo: number
  ownedSkins: string[]
  ownedTrails: string[]
  ownedThemes: string[]
  equippedSkin: string
  equippedTrail: string
  equippedTheme: string
  muted: boolean
  lastPlayerName: string
  leaderboard: LeaderboardEntry[]
}

export interface HudSnapshot {
  phase: GamePhase
  score: number
  bestScore: number
  coinsThisRun: number
  totalCoins: number
  elapsed: number
  tier: number
  combo: number
  comboTimer: number // 0..1
  dashReady: number // 0..1
  shieldActive: boolean
  magnetTimer: number // 0..1 remaining
  slowmoTimer: number // 0..1 remaining
  tierFlash: number // 0..1 banner flash
  speedPct: number
  isFever: boolean
  controlsHint: boolean
}

export interface RunResult {
  score: number
  isNewBest: boolean
  coinsEarned: number
  elapsed: number
  tier: number
  bestCombo: number
  madeLeaderboard: boolean
  entryId: string
  rank: number | null
}

export interface Obstacle {
  id: number
  kind: ObstacleKind
  lane: number // visual floating lane position
  targetLane: number
  startLane: number
  span: number // number of lanes occupied (1 for block/sweeper, 1..4 for gate)
  y: number
  height: number
  passed: boolean
  nearMissed: boolean
  hit: boolean
  moveTimer: number
  moveDir: -1 | 0 | 1
  telegraphed: boolean
  pulsePhase: number
}

export interface Coin {
  id: number
  lane: number
  xOffset: number
  y: number
  value: number // 1 = normal, 3 = super
  collected: boolean
  magnetized: boolean
  spin: number
}

export interface PowerUpItem {
  id: number
  type: PowerUpType
  lane: number
  y: number
  collected: boolean
  bobPhase: number
}

export interface Particle {
  x: number
  y: number
  vx: number
  vy: number
  size: number
  life: number
  maxLife: number
  color: string
  shape: 'circle' | 'shard' | 'ring' | 'spark'
  rot: number
  vrot: number
  glow?: boolean
}

export interface FloatingText {
  x: number
  y: number
  vy: number
  text: string
  subtext?: string
  color: string
  life: number
  maxLife: number
  scale: number
}

export interface TrailNode {
  x: number
  y: number
  life: number
  maxLife: number
  size: number
  jumpHeight: number
  laneTilt: number
  dash: boolean
}

export interface Shockwave {
  x: number
  y: number
  radius: number
  maxRadius: number
  life: number
  maxLife: number
  color: string
  lineWidth: number
}
