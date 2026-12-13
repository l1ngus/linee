import {
  BUNDLED_FONTS,
  type MarqueePreset,
  MAX_SPEED,
  MIN_SPEED,
} from '../types/marquee';

export const STORAGE_KEY = 'linee_presets_v1';
const DEFAULTS_REMOVED_KEY = 'linee_defaults_removed_v1';

const LEGACY_DEFAULT_PRESETS: MarqueePreset[] = [
  {
    id: 'starter-1',
    text: 'ВСТРЕЧАЕМ У ВЫХОДА А · ТАКСИ УЖЕ ЖДЁТ',
    backgroundColor: '#000000',
    textColor: '#FDE047',
    fontFamily: 'Russo One',
    fontSize: 78,
    speed: 52,
  },
  {
    id: 'starter-2',
    text: 'СРОЧНО ПОЗВОНИ МНЕ 📱',
    backgroundColor: '#7F1D1D',
    textColor: '#FAFAFA',
    fontFamily: 'Montserrat',
    fontSize: 72,
    speed: 60,
  },
];

function isUntouchedLegacyDefault(preset: MarqueePreset): boolean {
  return LEGACY_DEFAULT_PRESETS.some(
    (legacy) =>
      legacy.id === preset.id &&
      legacy.text === preset.text &&
      legacy.backgroundColor === preset.backgroundColor &&
      legacy.textColor === preset.textColor &&
      legacy.fontFamily === preset.fontFamily &&
      legacy.fontSize === preset.fontSize &&
      legacy.speed === preset.speed
  );
}

interface StorageLike {
  getItem: (key: string) => string | null;
  setItem: (key: string, value: string) => void;
}

const VALID_HEX = /^#[0-9A-Fa-f]{6}$/;

export function clampNumber(value: number, min: number, max: number): number {
  if (!Number.isFinite(value)) return min;
  return Math.min(max, Math.max(min, value));
}

export function sanitizePreset(raw: unknown): MarqueePreset | null {
  if (!raw || typeof raw !== 'object') return null;
  const candidate = raw as Record<string, unknown>;
  if (typeof candidate.id !== 'string' || !candidate.id.trim()) return null;
  if (typeof candidate.text !== 'string' || !candidate.text.trim()) return null;

  const fontExists = BUNDLED_FONTS.some((f) => f.id === candidate.fontFamily);
  const fontFamily = fontExists
    ? (candidate.fontFamily as string)
    : BUNDLED_FONTS[0].id;

  const backgroundColor =
    typeof candidate.backgroundColor === 'string' &&
    VALID_HEX.test(candidate.backgroundColor)
      ? candidate.backgroundColor.toUpperCase()
      : '#000000';

  const textColor =
    typeof candidate.textColor === 'string' &&
    VALID_HEX.test(candidate.textColor)
      ? candidate.textColor.toUpperCase()
      : '#FAFAFA';

  const fontSize = clampNumber(Number(candidate.fontSize ?? 75), 20, 100);
  const speed = clampNumber(
    Number(candidate.speed ?? 50),
    MIN_SPEED,
    MAX_SPEED
  );

  return {
    id: candidate.id,
    text: candidate.text,
    backgroundColor,
    textColor,
    fontFamily,
    fontSize,
    speed,
  };
}

function getDefaultStorage(): StorageLike | null {
  if (typeof window === 'undefined') return null;
  try {
    return window.localStorage;
  } catch {
    return null;
  }
}

export function loadPresets(storage: StorageLike | null = getDefaultStorage()): MarqueePreset[] {
  if (!storage) {
    return [];
  }

  try {
    const raw = storage.getItem(STORAGE_KEY);
    if (raw === null) {
      return [];
    }

    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) {
      return [];
    }

    const sanitized = parsed
      .map(sanitizePreset)
      .filter((item): item is MarqueePreset => item !== null);

    if (storage.getItem(DEFAULTS_REMOVED_KEY) !== '1') {
      const cleaned = sanitized.filter(
        (preset) => !isUntouchedLegacyDefault(preset)
      );
      storage.setItem(DEFAULTS_REMOVED_KEY, '1');
      if (cleaned.length !== sanitized.length) {
        savePresets(cleaned, storage);
      }
      return cleaned;
    }

    return sanitized;
  } catch {
    return [];
  }
}

export function savePresets(
  presets: MarqueePreset[],
  storage: StorageLike | null = getDefaultStorage()
): void {
  if (!storage) return;
  try {
    storage.setItem(STORAGE_KEY, JSON.stringify(presets));
  } catch {
    // Ignore storage quota errors gracefully
  }
}

export function upsertPreset(
  presets: MarqueePreset[],
  nextPreset: MarqueePreset
): MarqueePreset[] {
  const index = presets.findIndex((p) => p.id === nextPreset.id);
  if (index === -1) {
    return [nextPreset, ...presets];
  }
  const updated = [...presets];
  updated[index] = nextPreset;
  return updated;
}

export function deletePresetById(
  presets: MarqueePreset[],
  id: string
): MarqueePreset[] {
  return presets.filter((p) => p.id !== id);
}

export function generatePresetId(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  return `preset-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
}

export function createEmptyPresetDraft(): Omit<MarqueePreset, 'id'> {
  return {
    text: '',
    backgroundColor: '#000000',
    textColor: '#FAFAFA',
    fontFamily: 'Russo One',
    fontSize: 76,
    speed: 55,
  };
}
