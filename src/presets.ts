import { DEFAULT_DRAFT, FONT_OPTIONS, type MarqueePreset } from './types'

const STORAGE_KEY = 'linee_presets_v1'
const HEX_COLOR = /^#[\da-f]{6}$/i
const VALID_FONTS = new Set<string>(FONT_OPTIONS.map(({ id }) => id))

export const STARTER_PRESETS: MarqueePreset[] = [
  {
    id: 'starter-meeting',
    text: 'ВСТРЕТИМСЯ У ВХОДА',
    backgroundColor: '#08090B',
    textColor: '#C8FF48',
    fontFamily: 'montserrat',
    fontSize: 72,
    speed: 42,
  },
  {
    id: 'starter-birthday',
    text: 'С ДНЁМ РОЖДЕНИЯ! 🎉',
    backgroundColor: '#541B2A',
    textColor: '#FFF4D6',
    fontFamily: 'oswald',
    fontSize: 82,
    speed: 32,
  },
]

function isPreset(value: unknown): value is MarqueePreset {
  if (!value || typeof value !== 'object') return false
  const preset = value as Partial<MarqueePreset>
  return (
    typeof preset.id === 'string' &&
    typeof preset.text === 'string' &&
    typeof preset.backgroundColor === 'string' &&
    HEX_COLOR.test(preset.backgroundColor) &&
    typeof preset.textColor === 'string' &&
    HEX_COLOR.test(preset.textColor) &&
    typeof preset.fontFamily === 'string' &&
    VALID_FONTS.has(preset.fontFamily) &&
    typeof preset.fontSize === 'number' &&
    preset.fontSize >= 20 &&
    preset.fontSize <= 100 &&
    typeof preset.speed === 'number' &&
    preset.speed >= 1 &&
    preset.speed <= 100
  )
}

export function readPresets(): MarqueePreset[] {
  try {
    const stored = localStorage.getItem(STORAGE_KEY)
    if (stored === null) {
      const starters = STARTER_PRESETS.map((preset) => ({ ...preset }))
      localStorage.setItem(STORAGE_KEY, JSON.stringify(starters))
      return starters
    }

    const parsed: unknown = JSON.parse(stored)
    return Array.isArray(parsed) ? parsed.filter(isPreset) : []
  } catch {
    return STARTER_PRESETS.map((preset) => ({ ...preset }))
  }
}

export function writePresets(presets: MarqueePreset[]) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(presets))
  } catch {
    // Keep the current session usable if browser storage is unavailable.
  }
}

export function makePresetId() {
  return globalThis.crypto?.randomUUID?.() ?? `linee-${Date.now()}-${Math.random().toString(36).slice(2)}`
}

export function createDraft() {
  return { ...DEFAULT_DRAFT }
}
