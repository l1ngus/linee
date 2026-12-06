export const MIN_SPEED = 10
export const MAX_SPEED = 3000
export const SLIDER_MIN_SPEED = 20
export const SLIDER_MAX_SPEED = 1500
export const DEFAULT_SPEED = 300

export function clampSpeed(speed: number): number {
  if (!Number.isFinite(speed)) return DEFAULT_SPEED
  return Math.min(MAX_SPEED, Math.max(MIN_SPEED, Math.round(speed)))
}
