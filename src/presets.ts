import { DEFAULT_DRAFT, FONT_OPTIONS, type MarqueePreset } from './types'
import { sanitizeMarqueeText } from './utils/sanitizeText'
import { clampSpeed } from './utils/speed'

const STORAGE_KEY = 'linee_presets_v1'
const HEX_COLOR = /^#[\da-f]{6}$/i
const VALID_FONTS = new Set<string>(FONT_OPTIONS.map(({ id }) => id))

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
    Number.isFinite(preset.speed)
  )
}

export function readPresets(): MarqueePreset[] {
  try {
    const stored = localStorage.getItem(STORAGE_KEY)
    if (stored === null) return []

    const parsed: unknown = JSON.parse(stored)
    if (!Array.isArray(parsed)) return []

    const presets = parsed
      .filter(isPreset)
      .map((preset) => ({
        ...preset,
        speed: clampSpeed(preset.speed),
        text: sanitizeMarqueeText(preset.text),
      }))
      .filter((preset) => preset.text.length > 0)
    writePresets(presets)
    return presets
  } catch {
    return []
  }
}

export function writePresets(presets: MarqueePreset[]) {
  try {
    const sanitized = presets.map((preset) => ({
      ...preset,
      speed: clampSpeed(preset.speed),
      text: sanitizeMarqueeText(preset.text),
    }))
    localStorage.setItem(STORAGE_KEY, JSON.stringify(sanitized))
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
