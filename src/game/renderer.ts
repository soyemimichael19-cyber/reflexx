import type {
  Coin,
  Obstacle,
  PowerUpItem,
  ThemePalette,
  TrailNode,
} from './types'

export function roundRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number,
) {
  const rad = Math.min(r, w / 2, h / 2)
  ctx.beginPath()
  ctx.moveTo(x + rad, y)
  ctx.arcTo(x + w, y, x + w, y + h, rad)
  ctx.arcTo(x + w, y + h, x, y + h, rad)
  ctx.arcTo(x, y + h, x, y, rad)
  ctx.arcTo(x, y, x + w, y, rad)
  ctx.closePath()
}

export function drawPlayerSkin(
  ctx: CanvasRenderingContext2D,
  skinId: string,
  size: number,
  theme: ThemePalette,
  time: number,
  dashActive: boolean,
  isFever: boolean,
) {
  const primary = dashActive ? '#ffffff' : isFever ? theme.coin : theme.player
  const accent = theme.playerAccent
  const glow = dashActive ? '#ffffff' : isFever ? theme.coin : theme.player

  ctx.save()
  ctx.shadowColor = glow
  ctx.shadowBlur = dashActive ? 26 : 16

  // Subtle thruster flame underneath
  const flameH = size * (0.55 + Math.sin(time * 38) * 0.18 + (dashActive ? 0.85 : 0))
  const grad = ctx.createLinearGradient(0, size * 0.35, 0, size * 0.35 + flameH)
  grad.addColorStop(0, accent)
  grad.addColorStop(0.35, primary)
  grad.addColorStop(1, 'rgba(0,0,0,0)')
  ctx.fillStyle = grad
  ctx.beginPath()
  ctx.moveTo(-size * 0.28, size * 0.36)
  ctx.lineTo(0, size * 0.36 + flameH)
  ctx.lineTo(size * 0.28, size * 0.36)
  ctx.closePath()
  ctx.fill()

  switch (skinId) {
    case 'orb': {
      // Orbiting gyro rings
      ctx.save()
      ctx.strokeStyle = primary
      ctx.lineWidth = Math.max(1.8, size * 0.085)
      ctx.globalAlpha = 0.72
      ctx.rotate(time * 3.1)
      ctx.beginPath()
      ctx.ellipse(0, 0, size * 0.88, size * 0.34, 0, 0, Math.PI * 2)
      ctx.stroke()
      ctx.rotate(-time * 6.2 + Math.PI / 2)
      ctx.beginPath()
      ctx.ellipse(0, 0, size * 0.82, size * 0.3, 0, 0, Math.PI * 2)
      ctx.stroke()
      ctx.restore()

      const orbGrad = ctx.createRadialGradient(-size * 0.18, -size * 0.18, size * 0.08, 0, 0, size * 0.62)
      orbGrad.addColorStop(0, '#ffffff')
      orbGrad.addColorStop(0.45, primary)
      orbGrad.addColorStop(1, theme.bgBottom)
      ctx.fillStyle = orbGrad
      ctx.beginPath()
      ctx.arc(0, 0, size * 0.56, 0, Math.PI * 2)
      ctx.fill()

      ctx.strokeStyle = accent
      ctx.lineWidth = Math.max(1.5, size * 0.06)
      ctx.stroke()
      break
    }

    case 'viper': {
      // Sleek twin-fin cyber car
      ctx.fillStyle = theme.bgTop
      ctx.beginPath()
      ctx.moveTo(0, -size * 0.96)
      ctx.lineTo(size * 0.5, -size * 0.22)
      ctx.lineTo(size * 0.68, size * 0.45)
      ctx.lineTo(size * 0.42, size * 0.68)
      ctx.lineTo(-size * 0.42, size * 0.68)
      ctx.lineTo(-size * 0.68, size * 0.45)
      ctx.lineTo(-size * 0.5, -size * 0.22)
      ctx.closePath()
      ctx.fill()
      ctx.strokeStyle = primary
      ctx.lineWidth = Math.max(2, size * 0.09)
      ctx.stroke()

      // Canopy strip
      ctx.fillStyle = primary
      ctx.beginPath()
      ctx.moveTo(0, -size * 0.64)
      ctx.lineTo(size * 0.24, -size * 0.05)
      ctx.lineTo(size * 0.16, size * 0.38)
      ctx.lineTo(-size * 0.16, size * 0.38)
      ctx.lineTo(-size * 0.24, -size * 0.05)
      ctx.closePath()
      ctx.fill()

      // Headlights
      ctx.fillStyle = '#ffffff'
      ctx.fillRect(-size * 0.38, -size * 0.35, size * 0.16, size * 0.12)
      ctx.fillRect(size * 0.22, -size * 0.35, size * 0.16, size * 0.12)
      break
    }

    case 'prism': {
      // Rotating faceted crystal diamond
      ctx.save()
      ctx.rotate(Math.sin(time * 2.5) * 0.08)
      const h = size * 0.88
      const w = size * 0.66
      // Outer shell
      ctx.fillStyle = primary
      ctx.beginPath()
      ctx.moveTo(0, -h)
      ctx.lineTo(w, 0)
      ctx.lineTo(0, h * 0.85)
      ctx.lineTo(-w, 0)
      ctx.closePath()
      ctx.fill()

      // Bright facet left
      ctx.fillStyle = '#ffffff'
      ctx.globalAlpha = 0.65
      ctx.beginPath()
      ctx.moveTo(0, -h)
      ctx.lineTo(-w, 0)
      ctx.lineTo(0, -h * 0.05)
      ctx.closePath()
      ctx.fill()

      // Deep facet bottom right
      ctx.fillStyle = theme.bgTop
      ctx.globalAlpha = 0.45
      ctx.beginPath()
      ctx.moveTo(0, -h * 0.05)
      ctx.lineTo(w, 0)
      ctx.lineTo(0, h * 0.85)
      ctx.closePath()
      ctx.fill()

      ctx.globalAlpha = 1
      ctx.strokeStyle = '#ffffff'
      ctx.lineWidth = Math.max(1.6, size * 0.07)
      ctx.beginPath()
      ctx.moveTo(0, -h)
      ctx.lineTo(w, 0)
      ctx.lineTo(0, h * 0.85)
      ctx.lineTo(-w, 0)
      ctx.closePath()
      ctx.stroke()
      ctx.restore()
      break
    }

    case 'phantom': {
      // Stealth delta wing craft
      ctx.fillStyle = theme.bgTop
      ctx.beginPath()
      ctx.moveTo(0, -size * 0.98)
      ctx.lineTo(size * 0.88, size * 0.56)
      ctx.lineTo(size * 0.34, size * 0.38)
      ctx.lineTo(0, size * 0.72)
      ctx.lineTo(-size * 0.34, size * 0.38)
      ctx.lineTo(-size * 0.88, size * 0.56)
      ctx.closePath()
      ctx.fill()
      ctx.strokeStyle = primary
      ctx.lineWidth = Math.max(2, size * 0.09)
      ctx.stroke()

      // Inner chevron ribs
      ctx.strokeStyle = accent
      ctx.lineWidth = Math.max(1.4, size * 0.06)
      ctx.beginPath()
      ctx.moveTo(-size * 0.42, size * 0.25)
      ctx.lineTo(0, -size * 0.45)
      ctx.lineTo(size * 0.42, size * 0.25)
      ctx.stroke()

      // Center core
      ctx.fillStyle = primary
      ctx.beginPath()
      ctx.moveTo(0, -size * 0.22)
      ctx.lineTo(size * 0.14, size * 0.14)
      ctx.lineTo(0, size * 0.34)
      ctx.lineTo(-size * 0.14, size * 0.14)
      ctx.closePath()
      ctx.fill()
      break
    }

    case 'apex': {
      // Elite nova crest with halo ring
      ctx.save()
      ctx.strokeStyle = isFever ? '#ffffff' : theme.coin
      ctx.lineWidth = Math.max(1.6, size * 0.07)
      ctx.setLineDash([size * 0.28, size * 0.2])
      ctx.rotate(time * 2.4)
      ctx.beginPath()
      ctx.arc(0, 0, size * 0.88, 0, Math.PI * 2)
      ctx.stroke()
      ctx.setLineDash([])
      ctx.restore()

      // Crowned blades
      ctx.fillStyle = primary
      ctx.beginPath()
      ctx.moveTo(0, -size * 0.98)
      ctx.lineTo(size * 0.28, -size * 0.28)
      ctx.lineTo(size * 0.84, size * 0.22)
      ctx.lineTo(size * 0.28, size * 0.38)
      ctx.lineTo(0, size * 0.72)
      ctx.lineTo(-size * 0.28, size * 0.38)
      ctx.lineTo(-size * 0.84, size * 0.22)
      ctx.lineTo(-size * 0.28, -size * 0.28)
      ctx.closePath()
      ctx.fill()

      ctx.strokeStyle = '#ffffff'
      ctx.lineWidth = Math.max(1.5, size * 0.06)
      ctx.stroke()

      ctx.fillStyle = '#ffffff'
      ctx.beginPath()
      ctx.arc(0, -size * 0.08, size * 0.22, 0, Math.PI * 2)
      ctx.fill()
      break
    }

    case 'vector':
    default: {
      // Iconic sharp cyber-dart
      ctx.fillStyle = primary
      ctx.beginPath()
      ctx.moveTo(0, -size * 0.94)
      ctx.lineTo(size * 0.72, size * 0.62)
      ctx.lineTo(0, size * 0.28)
      ctx.lineTo(-size * 0.72, size * 0.62)
      ctx.closePath()
      ctx.fill()

      ctx.fillStyle = '#ffffff'
      ctx.globalAlpha = 0.82
      ctx.beginPath()
      ctx.moveTo(0, -size * 0.64)
      ctx.lineTo(size * 0.24, size * 0.16)
      ctx.lineTo(0, size * 0.02)
      ctx.lineTo(-size * 0.24, size * 0.16)
      ctx.closePath()
      ctx.fill()
      ctx.globalAlpha = 1

      ctx.strokeStyle = '#ffffff'
      ctx.lineWidth = Math.max(1.4, size * 0.06)
      ctx.beginPath()
      ctx.moveTo(0, -size * 0.94)
      ctx.lineTo(size * 0.72, size * 0.62)
      ctx.lineTo(0, size * 0.28)
      ctx.lineTo(-size * 0.72, size * 0.62)
      ctx.closePath()
      ctx.stroke()
      break
    }
  }

  ctx.restore()
}

export function drawTrail(
  ctx: CanvasRenderingContext2D,
  trail: TrailNode[],
  trailId: string,
  skinId: string,
  theme: ThemePalette,
  time: number,
  isFever: boolean,
) {
  if (trail.length < 2) return
  ctx.save()

  if (trailId === 'ghost') {
    for (let i = 0; i < trail.length; i += 2) {
      const n = trail[i]
      const a = n.life / n.maxLife
      ctx.save()
      ctx.translate(n.x, n.y - n.jumpHeight * 0.55)
      ctx.rotate(n.laneTilt * 0.26)
      const s = n.size * (0.72 + a * 0.28 + n.jumpHeight * 0.004)
      ctx.globalAlpha = a * 0.34
      drawPlayerSkin(ctx, skinId, s, theme, time, n.dash, isFever)
      ctx.restore()
    }
    ctx.restore()
    return
  }

  if (trailId === 'pulse') {
    for (let i = 0; i < trail.length; i += 3) {
      const n = trail[i]
      const a = n.life / n.maxLife
      const r = n.size * (1.25 - a * 0.65)
      ctx.strokeStyle = n.dash ? '#ffffff' : isFever ? theme.coin : theme.player
      ctx.globalAlpha = a * 0.55
      ctx.lineWidth = Math.max(1, 2.6 * a)
      ctx.beginPath()
      ctx.arc(n.x, n.y - n.jumpHeight * 0.4, r, 0, Math.PI * 2)
      ctx.stroke()
    }
    ctx.restore()
    return
  }

  if (trailId === 'prism_beam') {
    const colors = [theme.player, theme.coin, theme.hazardAlt]
    for (let c = 0; c < 3; c++) {
      const offset = (c - 1) * 7
      for (let i = 1; i < trail.length; i++) {
        const p0 = trail[i - 1]
        const p1 = trail[i]
        const a = p1.life / p1.maxLife
        ctx.strokeStyle = p1.dash ? '#ffffff' : colors[(c + Math.floor(time * 4)) % colors.length]
        ctx.globalAlpha = a * 0.68
        ctx.lineWidth = Math.max(1, p1.size * 0.34 * a)
        ctx.lineCap = 'round'
        ctx.beginPath()
        ctx.moveTo(p0.x + offset * a, p0.y - p0.jumpHeight * 0.5)
        ctx.lineTo(p1.x + offset * a, p1.y - p1.jumpHeight * 0.5)
        ctx.stroke()
      }
    }
    ctx.restore()
    return
  }

  if (trailId === 'sparks') {
    for (let i = 0; i < trail.length; i++) {
      const n = trail[i]
      const a = n.life / n.maxLife
      const jitter = Math.sin(i * 19.3 + time * 14) * (1 - a) * 14
      ctx.fillStyle = n.dash ? '#ffffff' : i % 2 === 0 ? theme.player : theme.coin
      ctx.globalAlpha = a * 0.85
      const s = Math.max(1.5, n.size * 0.22 * a)
      ctx.save()
      ctx.translate(n.x + jitter, n.y - n.jumpHeight * 0.4)
      ctx.rotate(i * 0.7 + time * 6)
      ctx.fillRect(-s, -s, s * 2, s * 2)
      ctx.restore()
    }
    ctx.restore()
    return
  }

  // Default: sleek tapered ribbon
  for (let i = 1; i < trail.length; i++) {
    const p0 = trail[i - 1]
    const p1 = trail[i]
    const a = p1.life / p1.maxLife
    ctx.strokeStyle = p1.dash ? '#ffffff' : isFever ? theme.coin : theme.player
    ctx.globalAlpha = a * 0.58
    ctx.lineWidth = Math.max(1.5, p1.size * 0.82 * a)
    ctx.lineCap = 'round'
    ctx.beginPath()
    ctx.moveTo(p0.x, p0.y - p0.jumpHeight * 0.45)
    ctx.lineTo(p1.x, p1.y - p1.jumpHeight * 0.45)
    ctx.stroke()
  }

  ctx.restore()
}

export function drawObstacle(
  ctx: CanvasRenderingContext2D,
  obs: Obstacle,
  trackX: number,
  laneW: number,
  theme: ThemePalette,
  time: number,
) {
  const pad = Math.max(6, laneW * 0.1)
  const x = trackX + obs.lane * laneW + pad
  const w = obs.span * laneW - pad * 2
  const h = obs.height
  const y = obs.y - h / 2

  ctx.save()

  if (obs.kind === 'gate') {
    // Low jumpable laser barrier — unmistakable amber/gold scan beam with ^ chevrons
    const beamY = obs.y - h * 0.35
    const beamH = h * 0.7
    const pulse = 0.78 + Math.sin(time * 16 + obs.pulsePhase) * 0.22

    // Floor danger strip
    ctx.fillStyle = `${theme.gate}1a`
    roundRect(ctx, x - 2, obs.y - h * 0.7, w + 4, h * 1.4, 8)
    ctx.fill()

    // Glowing energy beam
    ctx.shadowColor = theme.gate
    ctx.shadowBlur = 18 * pulse
    const bGrad = ctx.createLinearGradient(0, beamY, 0, beamY + beamH)
    bGrad.addColorStop(0, '#fff7ed')
    bGrad.addColorStop(0.35, theme.gate)
    bGrad.addColorStop(1, theme.hazard)
    ctx.fillStyle = bGrad
    roundRect(ctx, x + 6, beamY + beamH * 0.18, w - 12, beamH * 0.64, 6)
    ctx.fill()

    // Side anchor pylons
    ctx.shadowBlur = 10
    ctx.fillStyle = '#0d1322'
    ctx.strokeStyle = theme.gate
    ctx.lineWidth = 2
    roundRect(ctx, x, beamY, 12, beamH, 4)
    ctx.fill()
    ctx.stroke()
    roundRect(ctx, x + w - 12, beamY, 12, beamH, 4)
    ctx.fill()
    ctx.stroke()

    // Jump chevrons indicating "HOP OVER"
    ctx.shadowBlur = 0
    ctx.strokeStyle = '#ffffff'
    ctx.lineWidth = 2.4
    ctx.lineCap = 'round'
    ctx.lineJoin = 'round'
    const chevronCount = Math.max(1, obs.span)
    for (let i = 0; i < chevronCount; i++) {
      const cx = trackX + (obs.lane + i + 0.5) * laneW
      const cy = obs.y - 1 + Math.sin(time * 10 + i) * 2.5
      ctx.beginPath()
      ctx.moveTo(cx - 8, cy + 4)
      ctx.lineTo(cx, cy - 5)
      ctx.lineTo(cx + 8, cy + 4)
      ctx.stroke()
    }

    ctx.restore()
    return
  }

  if (obs.kind === 'sweeper') {
    // Sliding drone with telegraph arrow when about to move
    const cx = x + w / 2
    const cy = obs.y
    const depth = 11

    // Ground shadow
    ctx.fillStyle = 'rgba(0, 0, 0, 0.45)'
    roundRect(ctx, x + 2, y + depth + 4, w - 4, h, 10)
    ctx.fill()

    // Telegraph chevron in target direction
    if (obs.telegraphed && obs.moveDir !== 0) {
      const arrowX = cx + obs.moveDir * (w * 0.62)
      const blink = Math.sin(time * 28) > 0 ? 1 : 0.35
      ctx.save()
      ctx.globalAlpha = blink
      ctx.strokeStyle = theme.coin
      ctx.lineWidth = 3
      ctx.lineCap = 'round'
      ctx.lineJoin = 'round'
      ctx.beginPath()
      ctx.moveTo(arrowX - obs.moveDir * 7, cy - 9)
      ctx.lineTo(arrowX + obs.moveDir * 5, cy)
      ctx.lineTo(arrowX - obs.moveDir * 7, cy + 9)
      ctx.stroke()
      ctx.restore()
    }

    // Extruded body
    ctx.fillStyle = '#3b0b1d'
    roundRect(ctx, x, y + depth, w, h, 10)
    ctx.fill()

    ctx.shadowColor = theme.coin
    ctx.shadowBlur = 14
    const grad = ctx.createLinearGradient(x, y, x, y + h)
    grad.addColorStop(0, theme.hazardAlt)
    grad.addColorStop(1, theme.hazard)
    ctx.fillStyle = grad
    roundRect(ctx, x, y, w, h, 10)
    ctx.fill()

    // Diagonal warning chevrons on top
    ctx.shadowBlur = 0
    ctx.strokeStyle = '#ffffff'
    ctx.lineWidth = 2.2
    ctx.beginPath()
    ctx.moveTo(cx - 12, cy)
    ctx.lineTo(cx, cy - 10)
    ctx.lineTo(cx + 12, cy)
    ctx.lineTo(cx, cy + 10)
    ctx.closePath()
    ctx.stroke()

    // Side glowing thrusters
    ctx.fillStyle = theme.coin
    ctx.fillRect(x - 3, cy - 8, 5, 16)
    ctx.fillRect(x + w - 2, cy - 8, 5, 16)

    ctx.restore()
    return
  }

  // Standard 3D extruded monolith block / wall
  const depth = 13

  // Ground cast shadow
  ctx.fillStyle = 'rgba(0, 0, 0, 0.45)'
  roundRect(ctx, x + 3, y + depth + 4, w - 4, h, 10)
  ctx.fill()

  // Front extruded bevel wall
  const frontGrad = ctx.createLinearGradient(0, y + h - 4, 0, y + h + depth)
  frontGrad.addColorStop(0, '#4c0f24')
  frontGrad.addColorStop(1, '#20050f')
  ctx.fillStyle = frontGrad
  roundRect(ctx, x, y + depth, w, h, 10)
  ctx.fill()

  // Top face
  ctx.shadowColor = theme.hazard
  ctx.shadowBlur = 14
  const topGrad = ctx.createLinearGradient(x, y, x + w, y + h)
  topGrad.addColorStop(0, theme.hazardAlt)
  topGrad.addColorStop(0.55, theme.hazard)
  topGrad.addColorStop(1, '#9d174d')
  ctx.fillStyle = topGrad
  roundRect(ctx, x, y, w, h, 10)
  ctx.fill()

  // Crisp top inner bevel rim
  ctx.shadowBlur = 0
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.45)'
  ctx.lineWidth = 1.6
  roundRect(ctx, x + 2, y + 2, w - 4, h - 4, 8)
  ctx.stroke()

  // Minimal geometric core cutout
  ctx.fillStyle = 'rgba(10, 6, 18, 0.36)'
  roundRect(ctx, x + w * 0.16, y + h * 0.24, w * 0.68, h * 0.52, 5)
  ctx.fill()

  // Center hazard bar
  ctx.fillStyle = 'rgba(255, 255, 255, 0.78)'
  roundRect(ctx, x + w * 0.3, y + h * 0.44, w * 0.4, Math.max(3, h * 0.12), 2)
  ctx.fill()

  ctx.restore()
}

export function drawCoin(
  ctx: CanvasRenderingContext2D,
  coin: Coin,
  x: number,
  theme: ThemePalette,
  time: number,
) {
  const isSuper = coin.value >= 3
  const baseR = isSuper ? 14 : 10
  const spinW = 0.42 + Math.abs(Math.cos(time * 4.8 + coin.spin)) * 0.58

  ctx.save()
  ctx.translate(x, coin.y)

  if (isSuper) {
    ctx.shadowColor = '#ff7b00'
    ctx.shadowBlur = 18
  } else {
    ctx.shadowColor = theme.coin
    ctx.shadowBlur = 12
  }

  ctx.scale(spinW, 1)

  if (isSuper) {
    // Octagonal ruby-gold super coin
    ctx.fillStyle = '#ff9f1c'
    ctx.beginPath()
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2 - Math.PI / 2
      const px = Math.cos(a) * baseR
      const py = Math.sin(a) * baseR
      if (i === 0) ctx.moveTo(px, py)
      else ctx.lineTo(px, py)
    }
    ctx.closePath()
    ctx.fill()
    ctx.strokeStyle = '#fff9db'
    ctx.lineWidth = 2
    ctx.stroke()

    ctx.fillStyle = '#fff3bf'
    ctx.beginPath()
    ctx.arc(0, 0, baseR * 0.4, 0, Math.PI * 2)
    ctx.fill()
  } else {
    // Crisp glowing coin diamond/disc
    ctx.fillStyle = theme.coin
    ctx.beginPath()
    ctx.arc(0, 0, baseR, 0, Math.PI * 2)
    ctx.fill()

    ctx.strokeStyle = '#fff9db'
    ctx.lineWidth = 1.8
    ctx.stroke()

    ctx.fillStyle = 'rgba(255,255,255,0.65)'
    ctx.beginPath()
    ctx.moveTo(0, -baseR * 0.5)
    ctx.lineTo(baseR * 0.34, 0)
    ctx.lineTo(0, baseR * 0.5)
    ctx.lineTo(-baseR * 0.34, 0)
    ctx.closePath()
    ctx.fill()
  }

  ctx.restore()
}

export function drawPowerUp(
  ctx: CanvasRenderingContext2D,
  item: PowerUpItem,
  x: number,
  theme: ThemePalette,
  time: number,
) {
  const color =
    item.type === 'shield'
      ? theme.shield
      : item.type === 'magnet'
        ? theme.magnet
        : theme.slowmo
  const bob = Math.sin(time * 5 + item.bobPhase) * 4
  const r = 18

  ctx.save()
  ctx.translate(x, item.y + bob)

  // Rotating outer aura ring
  ctx.save()
  ctx.rotate(time * 2.2 + item.bobPhase)
  ctx.strokeStyle = color
  ctx.lineWidth = 2
  ctx.setLineDash([7, 5])
  ctx.globalAlpha = 0.85
  ctx.beginPath()
  ctx.arc(0, 0, r + 5, 0, Math.PI * 2)
  ctx.stroke()
  ctx.setLineDash([])
  ctx.restore()

  // Dark backing badge
  ctx.shadowColor = color
  ctx.shadowBlur = 20
  ctx.fillStyle = '#091120'
  ctx.beginPath()
  ctx.arc(0, 0, r, 0, Math.PI * 2)
  ctx.fill()
  ctx.strokeStyle = color
  ctx.lineWidth = 2.6
  ctx.stroke()

  // Distinct icon glyph
  ctx.shadowBlur = 0
  ctx.strokeStyle = '#ffffff'
  ctx.fillStyle = '#ffffff'
  ctx.lineWidth = 2.4
  ctx.lineCap = 'round'
  ctx.lineJoin = 'round'

  if (item.type === 'shield') {
    ctx.beginPath()
    ctx.moveTo(0, -9)
    ctx.lineTo(8, -5)
    ctx.lineTo(7, 3)
    ctx.lineTo(0, 9.5)
    ctx.lineTo(-7, 3)
    ctx.lineTo(-8, -5)
    ctx.closePath()
    ctx.stroke()
  } else if (item.type === 'magnet') {
    ctx.beginPath()
    ctx.arc(0, 1, 6.5, Math.PI, 0, false)
    ctx.lineTo(6.5, 8)
    ctx.moveTo(-6.5, 1)
    ctx.lineTo(-6.5, 8)
    ctx.stroke()
    ctx.fillStyle = color
    ctx.fillRect(-8.2, 6, 3.6, 3)
    ctx.fillRect(4.6, 6, 3.6, 3)
  } else {
    // Slow-mo hourglass
    ctx.beginPath()
    ctx.moveTo(-6.5, -7.5)
    ctx.lineTo(6.5, -7.5)
    ctx.lineTo(0, 0)
    ctx.lineTo(6.5, 7.5)
    ctx.lineTo(-6.5, 7.5)
    ctx.lineTo(0, 0)
    ctx.closePath()
    ctx.stroke()
  }

  ctx.restore()
}
