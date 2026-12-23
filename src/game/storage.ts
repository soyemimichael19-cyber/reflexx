import { STARTER_LEADERBOARD, THEMES, SKINS, TRAILS } from './catalog'
import type { LeaderboardEntry, SaveData } from './types'

const STORAGE_KEY = 'reflexx_arcade_save_v1'

export function createDefaultSave(): SaveData {
  return {
    coins: 0,
    totalCoinsEarned: 0,
    bestScore: 0,
    longestRun: 0,
    totalRuns: 0,
    bestCombo: 0,
    ownedSkins: [SKINS[0].id],
    ownedTrails: [TRAILS[0].id],
    ownedThemes: [THEMES[0].id],
    equippedSkin: SKINS[0].id,
    equippedTrail: TRAILS[0].id,
    equippedTheme: THEMES[0].id,
    muted: false,
    lastPlayerName: 'PLAYER',
    leaderboard: [...STARTER_LEADERBOARD],
  }
}

export function loadSave(): SaveData {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY)
    if (!raw) return createDefaultSave()
    const parsed = JSON.parse(raw) as Partial<SaveData>
    const defaults = createDefaultSave()
    const ownedSkins = Array.isArray(parsed.ownedSkins) && parsed.ownedSkins.length > 0
      ? Array.from(new Set([SKINS[0].id, ...parsed.ownedSkins]))
      : defaults.ownedSkins
    const ownedTrails = Array.isArray(parsed.ownedTrails) && parsed.ownedTrails.length > 0
      ? Array.from(new Set([TRAILS[0].id, ...parsed.ownedTrails]))
      : defaults.ownedTrails
    const ownedThemes = Array.isArray(parsed.ownedThemes) && parsed.ownedThemes.length > 0
      ? Array.from(new Set([THEMES[0].id, ...parsed.ownedThemes]))
      : defaults.ownedThemes
    const leaderboard = Array.isArray(parsed.leaderboard) && parsed.leaderboard.length > 0
      ? parsed.leaderboard.slice(0, 10)
      : defaults.leaderboard

    return {
      coins: typeof parsed.coins === 'number' && parsed.coins >= 0 ? Math.floor(parsed.coins) : 0,
      totalCoinsEarned:
        typeof parsed.totalCoinsEarned === 'number' && parsed.totalCoinsEarned >= 0
          ? Math.floor(parsed.totalCoinsEarned)
          : 0,
      bestScore: typeof parsed.bestScore === 'number' ? Math.max(0, Math.floor(parsed.bestScore)) : 0,
      longestRun: typeof parsed.longestRun === 'number' ? Math.max(0, parsed.longestRun) : 0,
      totalRuns: typeof parsed.totalRuns === 'number' ? Math.max(0, Math.floor(parsed.totalRuns)) : 0,
      bestCombo: typeof parsed.bestCombo === 'number' ? Math.max(0, Math.floor(parsed.bestCombo)) : 0,
      ownedSkins,
      ownedTrails,
      ownedThemes,
      equippedSkin:
        typeof parsed.equippedSkin === 'string' && ownedSkins.includes(parsed.equippedSkin)
          ? parsed.equippedSkin
          : SKINS[0].id,
      equippedTrail:
        typeof parsed.equippedTrail === 'string' && ownedTrails.includes(parsed.equippedTrail)
          ? parsed.equippedTrail
          : TRAILS[0].id,
      equippedTheme:
        typeof parsed.equippedTheme === 'string' && ownedThemes.includes(parsed.equippedTheme)
          ? parsed.equippedTheme
          : THEMES[0].id,
      muted: Boolean(parsed.muted),
      lastPlayerName:
        typeof parsed.lastPlayerName === 'string' && parsed.lastPlayerName.trim().length > 0
          ? parsed.lastPlayerName.trim().slice(0, 10).toUpperCase()
          : 'PLAYER',
      leaderboard,
    }
  } catch {
    return createDefaultSave()
  }
}

export function persistSave(save: SaveData): void {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(save))
  } catch {
    // Ignore storage quota or private-mode failures
  }
}

export function sortAndTrimLeaderboard(entries: LeaderboardEntry[]): LeaderboardEntry[] {
  return [...entries]
    .sort((a, b) => {
      if (b.score !== a.score) return b.score - a.score
      return b.time - a.time
    })
    .slice(0, 10)
}
