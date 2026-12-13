import { MAX_SPEED, MIN_SPEED } from '../types/marquee';

export interface StageLayout {
  isPortraitRotated: boolean;
  rotationDeg: 0 | 90;
  stageWidth: number;
  stageHeight: number;
}

export interface SafeInsets {
  top: number;
  right: number;
  bottom: number;
  left: number;
}

export function computeStageSafeInsets(
  isPortraitRotated: boolean,
  insets: SafeInsets,
  orientationAngle: number = 0
): SafeInsets {
  if (isPortraitRotated) {
    return {
      left: insets.top,
      right: 0,
      top: insets.right,
      bottom: insets.left,
    };
  }

  // On iOS in landscape, safe-area-inset-left and safe-area-inset-right are
  // reported symmetrically even though the Dynamic Island / notch is only on one side.
  const normalizedAngle = ((orientationAngle % 360) + 360) % 360;
  const isNotchOnRight = normalizedAngle === 270;

  return {
    left: isNotchOnRight ? 0 : insets.left,
    right: isNotchOnRight ? insets.right : 0,
    top: insets.top,
    bottom: insets.bottom,
  };
}

export function computeStageLayout(
  viewportWidth: number,
  viewportHeight: number
): StageLayout {
  const safeW = Math.max(1, viewportWidth);
  const safeH = Math.max(1, viewportHeight);

  if (safeH > safeW) {
    return {
      isPortraitRotated: true,
      rotationDeg: 90,
      stageWidth: safeH,
      stageHeight: safeW,
    };
  }

  return {
    isPortraitRotated: false,
    rotationDeg: 0,
    stageWidth: safeW,
    stageHeight: safeH,
  };
}

export function computeMarqueeFontSizePx(
  stageHeight: number,
  safeVerticalInset: number,
  fontSizePercent: number
): number {
  const availableHeight = Math.max(48, stageHeight - Math.max(0, safeVerticalInset));
  const clampedPercent = Math.min(100, Math.max(20, fontSizePercent));
  return Math.round(availableHeight * (clampedPercent / 100) * 0.86);
}

export function computeSpeedPxPerSec(
  speed: number,
  stageWidth: number
): number {
  const clamped = Math.min(MAX_SPEED, Math.max(MIN_SPEED, speed));
  const minPx = 45;
  const baseMaxPx = Math.max(540, stageWidth * 0.95);
  const normalized = (clamped - MIN_SPEED) / (100 - MIN_SPEED);
  return minPx + Math.pow(normalized, 1.35) * (baseMaxPx - minPx);
}

export interface AdvanceMarqueeParams {
  currentX: number;
  trackWidth: number;
  textWidth: number;
  speedPxPerSec: number;
  deltaSec: number;
}

export function advanceMarqueeOffset({
  currentX,
  trackWidth,
  textWidth,
  speedPxPerSec,
  deltaSec,
}: AdvanceMarqueeParams): number {
  const safeDelta = Math.max(0, Math.min(0.1, deltaSec));
  const nextX = currentX - speedPxPerSec * safeDelta;
  const safeTextWidth = Math.max(1, textWidth);
  const safeTrackWidth = Math.max(1, trackWidth);

  if (nextX < -safeTextWidth) {
    const cycleDistance = safeTrackWidth + safeTextWidth;
    const overshoot = (-safeTextWidth - nextX) % cycleDistance;
    return safeTrackWidth - overshoot;
  }

  return nextX;
}

export function isLightHexColor(hex: string): boolean {
  const match = /^#?([0-9A-Fa-f]{6})$/.exec(hex.trim());
  if (!match) return false;
  const intVal = parseInt(match[1], 16);
  const r = (intVal >> 16) & 255;
  const g = (intVal >> 8) & 255;
  const b = intVal & 255;
  // Relative luminance approximation (sRGB)
  const luminance = (0.2126 * r + 0.7152 * g + 0.0722 * b) / 255;
  return luminance > 0.56;
}
