import { useEffect, useLayoutEffect, useRef, useState, type CSSProperties } from 'react'
import { FONT_OPTIONS, type MarqueePreset } from '../types'
import { sanitizeMarqueeText } from '../utils/sanitizeText'
import { clampSpeed } from '../utils/speed'
import { Icon } from './Icon'

type Props = { preset: MarqueePreset; onExit: () => void }

type WakeLockSentinel = { release: () => Promise<void> }
type NavigatorWithWakeLock = Navigator & {
  wakeLock?: { request: (type: 'screen') => Promise<WakeLockSentinel> }
}

export function Playback({ preset, onExit }: Props) {
  const marqueeText = sanitizeMarqueeText(preset.text)
  const [backdropSize, setBackdropSize] = useState(() => ({
    width: window.innerWidth,
    height: window.innerHeight,
  }))
  const isPortrait = backdropSize.height > backdropSize.width
  const stageWidth = isPortrait ? backdropSize.height : backdropSize.width
  const stageHeight = isPortrait ? backdropSize.width : backdropSize.height
  const [isPaused, setIsPaused] = useState(false)
  const [controlsVisible, setControlsVisible] = useState(true)
  const isPausedRef = useRef(false)
  const backdropRef = useRef<HTMLElement>(null)
  const viewportRef = useRef<HTMLDivElement>(null)
  const trackRef = useRef<HTMLDivElement>(null)
  const firstCopyRef = useRef<HTMLSpanElement>(null)
  const secondCopyRef = useRef<HTMLSpanElement>(null)
  const positionRef = useRef(0)
  const widthRef = useRef({ viewport: 0, cycle: 0, initialized: false })
  const hideTimerRef = useRef<number | null>(null)
  const font = FONT_OPTIONS.find((item) => item.id === preset.fontFamily)!
  const playbackStyle = {
    '--play-background': preset.backgroundColor,
    '--play-text': preset.textColor,
    '--play-font': `'${font.family}', sans-serif`,
    '--play-font-weight': font.weight,
  } as CSSProperties

  useLayoutEffect(() => {
    const backdrop = backdropRef.current
    if (!backdrop) return

    const measure = () => {
      const width = backdrop.clientWidth
      const height = backdrop.clientHeight
      setBackdropSize((current) => (
        current.width === width && current.height === height
          ? current
          : { width, height }
      ))
    }

    measure()
    const observer = new ResizeObserver(measure)
    observer.observe(backdrop)
    window.addEventListener('resize', measure)
    window.addEventListener('orientationchange', measure)

    return () => {
      observer.disconnect()
      window.removeEventListener('resize', measure)
      window.removeEventListener('orientationchange', measure)
    }
  }, [])

  useEffect(() => {
    const viewport = viewportRef.current
    const track = trackRef.current
    const first = firstCopyRef.current
    const second = secondCopyRef.current
    if (!viewport || !track || !first || !second) return

    const measure = () => {
      const nextWidth = viewport.clientWidth
      // These offsets are unscaled track-layout coordinates; the copy-to-copy distance
      // includes the full max-content text width and the flex gap.
      const cycleWidth = second.offsetLeft - first.offsetLeft
      if (widthRef.current.initialized) {
        positionRef.current += nextWidth - widthRef.current.viewport
      } else {
        positionRef.current = nextWidth
        widthRef.current.initialized = true
      }
      widthRef.current.viewport = nextWidth
      widthRef.current.cycle = cycleWidth
      track.style.transform = `translate3d(${positionRef.current}px, -50%, 0)`
    }

    measure()
    const observer = new ResizeObserver(measure)
    observer.observe(viewport)
    observer.observe(first)
    return () => observer.disconnect()
  }, [isPortrait, marqueeText, preset.fontFamily, preset.fontSize])

  useEffect(() => {
    const viewport = viewportRef.current
    const track = trackRef.current
    if (!viewport || !track) return

    const availableHeight = viewport.clientHeight
    viewport.style.setProperty('--marquee-font-size', `${availableHeight * (preset.fontSize / 100)}px`)
  }, [isPortrait, preset.fontSize, backdropSize.width, backdropSize.height])

  useEffect(() => {
    if (isPaused) return
    let frameId = 0
    let previousTime: number | null = null
    const pixelsPerSecond = clampSpeed(preset.speed)

    const frame = (time: number) => {
      if (!isPausedRef.current && previousTime !== null) {
        const dt = Math.min((time - previousTime) / 1000, 0.05)
        positionRef.current -= pixelsPerSecond * dt
        const cycle = widthRef.current.cycle
        if (cycle > 0 && positionRef.current < -cycle) {
          positionRef.current = ((positionRef.current + cycle) % cycle + cycle) % cycle - cycle
        }
        if (trackRef.current) {
          trackRef.current.style.transform = `translate3d(${positionRef.current}px, -50%, 0)`
        }
      }
      previousTime = time
      frameId = requestAnimationFrame(frame)
    }

    frameId = requestAnimationFrame(frame)
    return () => cancelAnimationFrame(frameId)
  }, [isPaused, preset.speed])

  useEffect(() => {
    let disposed = false
    let sentinel: WakeLockSentinel | null = null
    const wakeLock = (navigator as NavigatorWithWakeLock).wakeLock

    async function acquire() {
      if (!wakeLock || document.visibilityState !== 'visible') return
      try {
        const lock = await wakeLock.request('screen')
        if (disposed || document.visibilityState !== 'visible') {
          await lock.release()
        } else {
          sentinel = lock
        }
      } catch {
        // Wake Lock is optional; playback remains available without it.
      }
    }

    const onVisibilityChange = () => {
      if (document.visibilityState === 'visible') void acquire()
      else if (sentinel) {
        void sentinel.release().catch(() => undefined)
        sentinel = null
      }
    }

    void acquire()
    document.addEventListener('visibilitychange', onVisibilityChange)
    return () => {
      disposed = true
      document.removeEventListener('visibilitychange', onVisibilityChange)
      if (sentinel) void sentinel.release().catch(() => undefined)
    }
  }, [])

  function clearHideTimer() {
    if (hideTimerRef.current !== null) {
      window.clearTimeout(hideTimerRef.current)
      hideTimerRef.current = null
    }
  }

  function scheduleHide(delay = 2500) {
    clearHideTimer()
    hideTimerRef.current = window.setTimeout(() => {
      setControlsVisible(false)
      hideTimerRef.current = null
    }, delay)
  }

  useEffect(() => {
    scheduleHide(2100)
    return clearHideTimer
    // The timer is intentionally started once on entry to playback.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  function handleSurfaceClick() {
    if (!controlsVisible) {
      setControlsVisible(true)
      scheduleHide()
      return
    }
    clearHideTimer()
    setControlsVisible(false)
  }

  function handleTogglePause(event: React.MouseEvent<HTMLButtonElement>) {
    event.stopPropagation()
    if (!controlsVisible) return
    const nextPaused = !isPausedRef.current
    isPausedRef.current = nextPaused
    setIsPaused(nextPaused)
    scheduleHide()
  }

  function handleExit(event: React.MouseEvent<HTMLButtonElement>) {
    event.stopPropagation()
    if (!controlsVisible) return
    clearHideTimer()
    onExit()
  }

  const controlClass = `play-controls${controlsVisible ? ' is-visible' : ''}`

  return (
    <main
      className="playback-shell"
      style={playbackStyle}
      onClick={handleSurfaceClick}
      aria-label="Режим ленты"
      ref={backdropRef}
    >
      <div
        className={`play-stage${isPortrait ? ' is-portrait' : ' is-landscape'}`}
        style={{ width: stageWidth, height: stageHeight }}
      >
        <div className="marquee-viewport" ref={viewportRef}>
          <div className="marquee-track" ref={trackRef}>
            <span className="marquee-copy" ref={firstCopyRef}>{marqueeText}</span>
            <span className="marquee-copy" ref={secondCopyRef} aria-hidden="true">{marqueeText}</span>
          </div>
        </div>
      </div>

      <div
        className={controlClass}
        aria-hidden={!controlsVisible}
      >
        <button
          className="play-control"
          type="button"
          aria-label={isPaused ? 'Продолжить прокрутку' : 'Приостановить прокрутку'}
          aria-hidden={!controlsVisible}
          disabled={!controlsVisible}
          tabIndex={controlsVisible ? 0 : -1}
          onClick={handleTogglePause}
        >
          <Icon name={isPaused ? 'play' : 'pause'} />
        </button>
        <button
          className="play-control"
          type="button"
          aria-label="Выйти из режима ленты"
          aria-hidden={!controlsVisible}
          disabled={!controlsVisible}
          tabIndex={controlsVisible ? 0 : -1}
          onClick={handleExit}
        >
          <Icon name="back" />
        </button>
      </div>
    </main>
  )
}
