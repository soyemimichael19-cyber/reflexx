/**
 * Synthesized Web Audio API arcade sound engine.
 * Zero external files required — works 100% offline.
 */
class SynthAudio {
  private ctx: AudioContext | null = null
  private muted = false
  private noiseBuffer: AudioBuffer | null = null
  private coinPitchIdx = 0
  private lastCoinAt = 0
  private stepFlip = false
  private beatTimer: number | null = null
  private beatStep = 0
  private currentTier = 1
  private slowmoFactor = 1

  setMuted(muted: boolean) {
    this.muted = muted
    if (muted) {
      this.stopBeat()
    }
  }

  isMuted(): boolean {
    return this.muted
  }

  unlock() {
    if (typeof window === 'undefined') return
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext
      if (!AudioCtx) return
      try {
        this.ctx = new AudioCtx()
        this.buildNoiseBuffer()
      } catch {
        return
      }
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {})
    }
  }

  private buildNoiseBuffer() {
    if (!this.ctx) return
    const len = this.ctx.sampleRate * 0.5
    const buf = this.ctx.createBuffer(1, len, this.ctx.sampleRate)
    const data = buf.getChannelData(0)
    for (let i = 0; i < len; i++) {
      data[i] = Math.random() * 2 - 1
    }
    this.noiseBuffer = buf
  }

  private ready(): AudioContext | null {
    if (this.muted) return null
    if (!this.ctx || this.ctx.state !== 'running') return null
    return this.ctx
  }

  updateMusicState(tier: number, slowmo: boolean) {
    this.currentTier = tier
    this.slowmoFactor = slowmo ? 0.65 : 1
  }

  startBeat() {
    this.stopBeat()
    if (this.muted) return
    const tick = () => {
      const ctx = this.ready()
      if (ctx) {
        this.playBeatStep(ctx, this.beatStep++)
      }
      const baseBpm = Math.min(168, 118 + (this.currentTier - 1) * 9)
      const effectiveBpm = baseBpm * this.slowmoFactor
      const stepMs = (60 / effectiveBpm / 2) * 1000 // eighth notes
      this.beatTimer = window.setTimeout(tick, stepMs)
    }
    tick()
  }

  stopBeat() {
    if (this.beatTimer !== null) {
      window.clearTimeout(this.beatTimer)
      this.beatTimer = null
    }
    this.beatStep = 0
  }

  private playBeatStep(ctx: AudioContext, step: number) {
    const t = ctx.currentTime
    const s = step % 8
    // Subtle synth bass pulse (low volume so SFX cut through crisply)
    if (s === 0 || s === 4) {
      const osc = ctx.createOscillator()
      const gain = ctx.createGain()
      osc.type = 'sine'
      osc.frequency.setValueAtTime(102 * this.slowmoFactor, t)
      osc.frequency.exponentialRampToValueAtTime(38, t + 0.11)
      gain.gain.setValueAtTime(0.065, t)
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.12)
      osc.connect(gain).connect(ctx.destination)
      osc.start(t)
      osc.stop(t + 0.13)
    }
    // Soft offbeat tick
    if ((s === 2 || s === 6 || (this.currentTier >= 3 && s % 2 === 1)) && this.noiseBuffer) {
      const src = ctx.createBufferSource()
      src.buffer = this.noiseBuffer
      const filter = ctx.createBiquadFilter()
      filter.type = 'highpass'
      filter.frequency.value = s % 2 === 0 ? 6800 : 8800
      const gain = ctx.createGain()
      gain.gain.setValueAtTime(s % 2 === 0 ? 0.018 : 0.01, t)
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.03)
      src.connect(filter).connect(gain).connect(ctx.destination)
      src.start(t)
      src.stop(t + 0.035)
    }
    // Subtle arp note at tier 2+
    if (this.currentTier >= 2 && (s === 0 || s === 3 || s === 5 || s === 7)) {
      const notes = [110, 130.81, 146.83, 164.81, 196]
      const f = notes[(step >> 1) % notes.length] * (this.currentTier >= 4 ? 1.5 : 1) * this.slowmoFactor
      const osc = ctx.createOscillator()
      const filter = ctx.createBiquadFilter()
      const gain = ctx.createGain()
      osc.type = 'sawtooth'
      osc.frequency.setValueAtTime(f, t)
      filter.type = 'lowpass'
      filter.frequency.setValueAtTime(420, t)
      gain.gain.setValueAtTime(0.016, t)
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.09)
      osc.connect(filter).connect(gain).connect(ctx.destination)
      osc.start(t)
      osc.stop(t + 0.095)
    }
  }

  playSwitch() {
    const ctx = this.ready()
    if (!ctx) return
    const t = ctx.currentTime
    this.stepFlip = !this.stepFlip
    const osc = ctx.createOscillator()
    const gain = ctx.createGain()
    osc.type = 'triangle'
    const base = this.stepFlip ? 340 : 390
    osc.frequency.setValueAtTime(base, t)
    osc.frequency.exponentialRampToValueAtTime(base * 1.45, t + 0.045)
    gain.gain.setValueAtTime(0.08, t)
    gain.gain.exponentialRampToValueAtTime(0.001, t + 0.065)
    osc.connect(gain).connect(ctx.destination)
    osc.start(t)
    osc.stop(t + 0.07)
  }

  playJump() {
    const ctx = this.ready()
    if (!ctx) return
    const t = ctx.currentTime
    const osc = ctx.createOscillator()
    const gain = ctx.createGain()
    osc.type = 'sine'
    osc.frequency.setValueAtTime(220, t)
    osc.frequency.exponentialRampToValueAtTime(680, t + 0.14)
    gain.gain.setValueAtTime(0.11, t)
    gain.gain.exponentialRampToValueAtTime(0.001, t + 0.16)
    osc.connect(gain).connect(ctx.destination)
    osc.start(t)
    osc.stop(t + 0.17)
  }

  playLand() {
    const ctx = this.ready()
    if (!ctx) return
    const t = ctx.currentTime
    const osc = ctx.createOscillator()
    const gain = ctx.createGain()
    osc.type = 'triangle'
    osc.frequency.setValueAtTime(140, t)
    osc.frequency.exponentialRampToValueAtTime(52, t + 0.07)
    gain.gain.setValueAtTime(0.07, t)
    gain.gain.exponentialRampToValueAtTime(0.001, t + 0.08)
    osc.connect(gain).connect(ctx.destination)
    osc.start(t)
    osc.stop(t + 0.085)
  }

  playDash() {
    const ctx = this.ready()
    if (!ctx) return
    const t = ctx.currentTime
    if (this.noiseBuffer) {
      const src = ctx.createBufferSource()
      src.buffer = this.noiseBuffer
      const filter = ctx.createBiquadFilter()
      filter.type = 'bandpass'
      filter.frequency.setValueAtTime(2600, t)
      filter.frequency.exponentialRampToValueAtTime(380, t + 0.22)
      filter.Q.value = 1.6
      const gain = ctx.createGain()
      gain.gain.setValueAtTime(0.15, t)
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.23)
      src.connect(filter).connect(gain).connect(ctx.destination)
      src.start(t)
      src.stop(t + 0.24)
    }
    const osc = ctx.createOscillator()
    const g2 = ctx.createGain()
    osc.type = 'sawtooth'
    osc.frequency.setValueAtTime(290, t)
    osc.frequency.exponentialRampToValueAtTime(75, t + 0.18)
    g2.gain.setValueAtTime(0.07, t)
    g2.gain.exponentialRampToValueAtTime(0.001, t + 0.19)
    osc.connect(g2).connect(ctx.destination)
    osc.start(t)
    osc.stop(t + 0.2)
  }

  playCoin(isSuper = false) {
    const ctx = this.ready()
    if (!ctx) return
    const t = ctx.currentTime
    if (t - this.lastCoinAt > 0.65) {
      this.coinPitchIdx = 0
    } else {
      this.coinPitchIdx = Math.min(7, this.coinPitchIdx + 1)
    }
    this.lastCoinAt = t
    const scale = [587.33, 659.25, 783.99, 880, 1046.5, 1174.66, 1318.51, 1567.98]
    const f1 = scale[this.coinPitchIdx]
    const osc = ctx.createOscillator()
    const gain = ctx.createGain()
    osc.type = isSuper ? 'triangle' : 'sine'
    osc.frequency.setValueAtTime(f1, t)
    osc.frequency.setValueAtTime(f1 * 1.25, t + 0.045)
    gain.gain.setValueAtTime(isSuper ? 0.13 : 0.095, t)
    gain.gain.exponentialRampToValueAtTime(0.001, t + (isSuper ? 0.22 : 0.13))
    osc.connect(gain).connect(ctx.destination)
    osc.start(t)
    osc.stop(t + (isSuper ? 0.23 : 0.14))

    if (isSuper) {
      const o2 = ctx.createOscillator()
      const g2 = ctx.createGain()
      o2.type = 'sine'
      o2.frequency.setValueAtTime(f1 * 1.5, t + 0.07)
      g2.gain.setValueAtTime(0.1, t + 0.07)
      g2.gain.exponentialRampToValueAtTime(0.001, t + 0.28)
      o2.connect(g2).connect(ctx.destination)
      o2.start(t + 0.07)
      o2.stop(t + 0.29)
    }
  }

  playNearMiss() {
    const ctx = this.ready()
    if (!ctx) return
    const t = ctx.currentTime
    const osc = ctx.createOscillator()
    const gain = ctx.createGain()
    osc.type = 'sine'
    osc.frequency.setValueAtTime(980, t)
    osc.frequency.exponentialRampToValueAtTime(1640, t + 0.08)
    gain.gain.setValueAtTime(0.075, t)
    gain.gain.exponentialRampToValueAtTime(0.001, t + 0.1)
    osc.connect(gain).connect(ctx.destination)
    osc.start(t)
    osc.stop(t + 0.11)
  }

  playPowerUp(type: 'shield' | 'magnet' | 'slowmo') {
    const ctx = this.ready()
    if (!ctx) return
    const t = ctx.currentTime
    const chords = {
      shield: [523.25, 659.25, 783.99, 1046.5],
      magnet: [440, 554.37, 659.25, 880],
      slowmo: [783.99, 659.25, 523.25, 392],
    }
    const notes = chords[type]
    notes.forEach((f, i) => {
      const start = t + i * 0.048
      const osc = ctx.createOscillator()
      const gain = ctx.createGain()
      osc.type = 'triangle'
      osc.frequency.setValueAtTime(f, start)
      gain.gain.setValueAtTime(0.1, start)
      gain.gain.exponentialRampToValueAtTime(0.001, start + 0.22)
      osc.connect(gain).connect(ctx.destination)
      osc.start(start)
      osc.stop(start + 0.23)
    })
  }

  playShieldBreak() {
    const ctx = this.ready()
    if (!ctx) return
    const t = ctx.currentTime
    if (this.noiseBuffer) {
      const src = ctx.createBufferSource()
      src.buffer = this.noiseBuffer
      const filter = ctx.createBiquadFilter()
      filter.type = 'bandpass'
      filter.frequency.setValueAtTime(3800, t)
      filter.frequency.exponentialRampToValueAtTime(420, t + 0.28)
      const gain = ctx.createGain()
      gain.gain.setValueAtTime(0.18, t)
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.3)
      src.connect(filter).connect(gain).connect(ctx.destination)
      src.start(t)
      src.stop(t + 0.32)
    }
    ;[880, 587.33, 392].forEach((f, i) => {
      const start = t + i * 0.035
      const osc = ctx.createOscillator()
      const gain = ctx.createGain()
      osc.type = 'sine'
      osc.frequency.setValueAtTime(f, start)
      osc.frequency.exponentialRampToValueAtTime(f * 0.65, start + 0.14)
      gain.gain.setValueAtTime(0.11, start)
      gain.gain.exponentialRampToValueAtTime(0.001, start + 0.15)
      osc.connect(gain).connect(ctx.destination)
      osc.start(start)
      osc.stop(start + 0.16)
    })
  }

  playTierUp() {
    const ctx = this.ready()
    if (!ctx) return
    const t = ctx.currentTime
    ;[440, 587.33, 880].forEach((f, i) => {
      const start = t + i * 0.075
      const osc = ctx.createOscillator()
      const gain = ctx.createGain()
      osc.type = 'sawtooth'
      const filter = ctx.createBiquadFilter()
      filter.type = 'lowpass'
      filter.frequency.setValueAtTime(2200, start)
      osc.frequency.setValueAtTime(f, start)
      gain.gain.setValueAtTime(0.085, start)
      gain.gain.exponentialRampToValueAtTime(0.001, start + 0.28)
      osc.connect(filter).connect(gain).connect(ctx.destination)
      osc.start(start)
      osc.stop(start + 0.3)
    })
  }

  playCrash() {
    const ctx = this.ready()
    if (!ctx) return
    const t = ctx.currentTime
    // Heavy sub drop
    const osc = ctx.createOscillator()
    const gain = ctx.createGain()
    osc.type = 'sawtooth'
    osc.frequency.setValueAtTime(160, t)
    osc.frequency.exponentialRampToValueAtTime(28, t + 0.38)
    const filter = ctx.createBiquadFilter()
    filter.type = 'lowpass'
    filter.frequency.setValueAtTime(900, t)
    filter.frequency.exponentialRampToValueAtTime(120, t + 0.38)
    gain.gain.setValueAtTime(0.24, t)
    gain.gain.exponentialRampToValueAtTime(0.001, t + 0.42)
    osc.connect(filter).connect(gain).connect(ctx.destination)
    osc.start(t)
    osc.stop(t + 0.44)

    // Crackle noise
    if (this.noiseBuffer) {
      const src = ctx.createBufferSource()
      src.buffer = this.noiseBuffer
      const nGain = ctx.createGain()
      nGain.gain.setValueAtTime(0.2, t)
      nGain.gain.exponentialRampToValueAtTime(0.001, t + 0.34)
      src.connect(nGain).connect(ctx.destination)
      src.start(t)
      src.stop(t + 0.35)
    }
  }

  playUi(success = false) {
    const ctx = this.ready()
    if (!ctx) return
    const t = ctx.currentTime
    const notes = success ? [523.25, 783.99, 1046.5] : [620]
    notes.forEach((f, i) => {
      const start = t + i * 0.045
      const osc = ctx.createOscillator()
      const gain = ctx.createGain()
      osc.type = 'triangle'
      osc.frequency.setValueAtTime(f, start)
      gain.gain.setValueAtTime(0.08, start)
      gain.gain.exponentialRampToValueAtTime(0.001, start + (success ? 0.16 : 0.055))
      osc.connect(gain).connect(ctx.destination)
      osc.start(start)
      osc.stop(start + (success ? 0.17 : 0.06))
    })
  }
}

export const audio = new SynthAudio()
