import { ArrowLeft, Pause, Play } from 'lucide-react';
import { useCallback, useEffect, useRef, useState } from 'react';
import { useWakeLock } from '../hooks/useWakeLock';
import { getFontOption, type MarqueePreset } from '../types/marquee';
import {
  advanceMarqueeOffset,
  computeMarqueeFontSizePx,
  computeSpeedPxPerSec,
  computeStageLayout,
  computeStageSafeInsets,
  isLightHexColor,
  type SafeInsets,
} from '../utils/marqueeMath';

interface MarqueePlayerProps {
  preset: MarqueePreset;
  onExit: () => void;
}

const AUTO_HIDE_MS = 2500;

function readOrientationAngle(): number {
  if (typeof window === 'undefined') return 0;
  const screenOrientation = window.screen?.orientation;
  if (screenOrientation && typeof screenOrientation.angle === 'number') {
    if (
      screenOrientation.angle === 0 &&
      screenOrientation.type === 'landscape-secondary'
    ) {
      return 270;
    }
    return screenOrientation.angle;
  }
  const legacyOrientation = (window as Window & { orientation?: number })
    .orientation;
  return typeof legacyOrientation === 'number' ? legacyOrientation : 0;
}

export function MarqueePlayer({ preset, onExit }: MarqueePlayerProps) {
  useWakeLock(true);

  const [viewport, setViewport] = useState(() => ({
    width: typeof window !== 'undefined' ? window.innerWidth : 390,
    height: typeof window !== 'undefined' ? window.innerHeight : 844,
  }));
  const [safeInsets, setSafeInsets] = useState<SafeInsets>({
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
  });
  const [orientationAngle, setOrientationAngle] = useState<number>(() =>
    readOrientationAngle()
  );
  const [controlsVisible, setControlsVisible] = useState(true);
  const [isPaused, setIsPaused] = useState(false);

  const safeProbeRef = useRef<HTMLDivElement | null>(null);
  const trackRef = useRef<HTMLDivElement | null>(null);
  const textRef = useRef<HTMLSpanElement | null>(null);
  const xRef = useRef<number>(0);
  const isPausedRef = useRef<boolean>(false);
  const hideTimerRef = useRef<number | null>(null);

  useEffect(() => {
    isPausedRef.current = isPaused;
  }, [isPaused]);

  const measureViewportAndSafeArea = useCallback(() => {
    const probe = safeProbeRef.current;
    setViewport({
      width: probe?.clientWidth || window.innerWidth,
      height: probe?.clientHeight || window.innerHeight,
    });
    setOrientationAngle(readOrientationAngle());
    if (probe) {
      const style = window.getComputedStyle(probe);
      setSafeInsets({
        top: parseFloat(style.paddingTop) || 0,
        right: parseFloat(style.paddingRight) || 0,
        bottom: parseFloat(style.paddingBottom) || 0,
        left: parseFloat(style.paddingLeft) || 0,
      });
    }
  }, []);

  useEffect(() => {
    measureViewportAndSafeArea();
    window.addEventListener('resize', measureViewportAndSafeArea);
    window.addEventListener('orientationchange', measureViewportAndSafeArea);
    window.visualViewport?.addEventListener('resize', measureViewportAndSafeArea);
    window.screen?.orientation?.addEventListener?.(
      'change',
      measureViewportAndSafeArea
    );
    return () => {
      window.removeEventListener('resize', measureViewportAndSafeArea);
      window.removeEventListener(
        'orientationchange',
        measureViewportAndSafeArea
      );
      window.visualViewport?.removeEventListener(
        'resize',
        measureViewportAndSafeArea
      );
      window.screen?.orientation?.removeEventListener?.(
        'change',
        measureViewportAndSafeArea
      );
    };
  }, [measureViewportAndSafeArea]);

  const clearHideTimer = useCallback(() => {
    if (hideTimerRef.current !== null) {
      window.clearTimeout(hideTimerRef.current);
      hideTimerRef.current = null;
    }
  }, []);

  const scheduleHideControls = useCallback(() => {
    clearHideTimer();
    hideTimerRef.current = window.setTimeout(() => {
      setControlsVisible(false);
    }, AUTO_HIDE_MS);
  }, [clearHideTimer]);

  useEffect(() => {
    scheduleHideControls();
    return clearHideTimer;
  }, [scheduleHideControls, clearHideTimer]);

  const layout = computeStageLayout(viewport.width, viewport.height);

  // Map physical safe-area insets to the stage coordinate space:
  // keeps Dynamic Island inset on its physical side, lets marquee run edge-to-edge on the free side
  const {
    left: stageSafeLeft,
    right: stageSafeRight,
    top: stageSafeTop,
    bottom: stageSafeBottom,
  } = computeStageSafeInsets(
    layout.isPortraitRotated,
    safeInsets,
    orientationAngle
  );
  const controlsSafeLeft = layout.isPortraitRotated
    ? stageSafeLeft
    : Math.max(stageSafeLeft, safeInsets.left);
  const controlsSafeRight = layout.isPortraitRotated
    ? Math.max(stageSafeRight, safeInsets.bottom)
    : Math.max(stageSafeRight, safeInsets.right);

  const fontOption = getFontOption(preset.fontFamily);
  const fontSizePx = computeMarqueeFontSizePx(
    layout.stageHeight,
    stageSafeTop + stageSafeBottom,
    preset.fontSize
  );

  // Smooth GPU-accelerated requestAnimationFrame scroll loop
  useEffect(() => {
    const trackEl = trackRef.current;
    const textEl = textRef.current;
    if (!trackEl || !textEl) return;

    let rafId = 0;
    let lastTime: number | null = null;
    let trackW = trackEl.clientWidth || layout.stageWidth;
    let textW = textEl.offsetWidth || 200;

    xRef.current = trackW;
    textEl.style.transform = `translate3d(${xRef.current}px, 0, 0)`;

    const updateMeasurements = () => {
      if (!trackRef.current || !textRef.current) return;
      trackW = trackRef.current.clientWidth || layout.stageWidth;
      textW = textRef.current.offsetWidth || 200;
    };

    void document.fonts?.ready.then(updateMeasurements);

    const tick = (now: number) => {
      if (lastTime === null) {
        lastTime = now;
      }
      const deltaSec = (now - lastTime) / 1000;
      lastTime = now;

      if (!isPausedRef.current) {
        updateMeasurements();
        const speedPxPerSec = computeSpeedPxPerSec(
          preset.speed,
          layout.stageWidth
        );
        xRef.current = advanceMarqueeOffset({
          currentX: xRef.current,
          trackWidth: trackW,
          textWidth: textW,
          speedPxPerSec,
          deltaSec,
        });
        textEl.style.transform = `translate3d(${xRef.current}px, 0, 0)`;
      }

      rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [
    preset.text,
    preset.fontFamily,
    preset.speed,
    fontSizePx,
    layout.stageWidth,
  ]);

  const handleStageTap = () => {
    if (!controlsVisible) {
      setControlsVisible(true);
      scheduleHideControls();
    } else {
      clearHideTimer();
      setControlsVisible(false);
    }
  };

  const handleTogglePause = (e: React.MouseEvent<HTMLButtonElement>) => {
    e.stopPropagation();
    if (!controlsVisible) return;
    setIsPaused((prev) => !prev);
    scheduleHideControls();
  };

  const handleExit = (e: React.MouseEvent<HTMLButtonElement>) => {
    e.stopPropagation();
    if (!controlsVisible) return;
    clearHideTimer();
    onExit();
  };

  const lightBg = isLightHexColor(preset.backgroundColor);
  const buttonSurfaceClass = lightBg
    ? 'bg-black/45 text-white border-black/20 hover:bg-black/60'
    : 'bg-white/15 text-white border-white/20 hover:bg-white/25';

  return (
    <div
      data-testid="playback-stage"
      data-orientation={
        layout.isPortraitRotated ? 'portrait-rotated' : 'landscape'
      }
      data-controls-visible={controlsVisible ? 'true' : 'false'}
      data-paused={isPaused ? 'true' : 'false'}
      onClick={handleStageTap}
      className="fixed inset-0 z-50 overflow-hidden select-none"
      style={{ backgroundColor: preset.backgroundColor }}
    >
      {/* Hidden safe-area inset probe */}
      <div
        ref={safeProbeRef}
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 invisible"
        style={{
          paddingTop: 'env(safe-area-inset-top, 0px)',
          paddingRight: 'env(safe-area-inset-right, 0px)',
          paddingBottom: 'env(safe-area-inset-bottom, 0px)',
          paddingLeft: 'env(safe-area-inset-left, 0px)',
        }}
      />

      {/* Oriented Marquee Stage */}
      <div
        className="fixed top-1/2 left-1/2 overflow-hidden"
        style={{
          width: `${layout.stageWidth}px`,
          height: `${layout.stageHeight}px`,
          transform: layout.isPortraitRotated
            ? 'translate(-50%, -50%) rotate(90deg)'
            : 'translate(-50%, -50%)',
          paddingTop: `${stageSafeTop}px`,
          paddingRight: `${stageSafeRight}px`,
          paddingBottom: `${stageSafeBottom}px`,
          paddingLeft: `${stageSafeLeft}px`,
        }}
      >
        <div
          ref={trackRef}
          className="relative flex h-full w-full items-center overflow-hidden"
        >
          <span
            ref={textRef}
            data-testid="marquee-text"
            className="inline-block whitespace-nowrap leading-none will-change-transform"
            style={{
              color: preset.textColor,
              fontFamily: `'${fontOption.id}', sans-serif`,
              fontWeight: fontOption.weight,
              fontSize: `${fontSizePx}px`,
            }}
          >
            {preset.text}
          </span>
        </div>

        {/* Auto-Hiding Floating Controls (Strictly Unclickable When Hidden) */}
        <div
          aria-hidden={!controlsVisible}
          className={`absolute inset-0 flex items-start justify-between transition-opacity duration-200 ease-out ${
            controlsVisible
              ? 'pointer-events-none opacity-100'
              : 'pointer-events-none opacity-0'
          }`}
          style={{
            paddingTop: `${Math.max(14, stageSafeTop + 10)}px`,
            paddingLeft: `${Math.max(16, controlsSafeLeft + 14)}px`,
            paddingRight: `${Math.max(16, controlsSafeRight + 14)}px`,
          }}
        >
          <button
            type="button"
            disabled={!controlsVisible}
            tabIndex={controlsVisible ? 0 : -1}
            aria-label="Назад к списку"
            onClick={handleExit}
            className={`flex h-12 w-12 items-center justify-center rounded-full border backdrop-blur-md transition-transform duration-150 active:scale-[0.94] ${
              controlsVisible ? 'pointer-events-auto' : 'pointer-events-none'
            } ${buttonSurfaceClass}`}
          >
            <ArrowLeft className="h-5 w-5" aria-hidden="true" />
          </button>

          <button
            type="button"
            disabled={!controlsVisible}
            tabIndex={controlsVisible ? 0 : -1}
            aria-label={isPaused ? 'Продолжить' : 'Пауза'}
            onClick={handleTogglePause}
            className={`flex h-12 w-12 items-center justify-center rounded-full border backdrop-blur-md transition-transform duration-150 active:scale-[0.94] ${
              controlsVisible ? 'pointer-events-auto' : 'pointer-events-none'
            } ${buttonSurfaceClass}`}
          >
            {isPaused ? (
              <Play className="h-5 w-5 fill-current" aria-hidden="true" />
            ) : (
              <Pause className="h-5 w-5 fill-current" aria-hidden="true" />
            )}
          </button>
        </div>
      </div>
    </div>
  );
}
