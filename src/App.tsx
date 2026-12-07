import { useEffect, useState, type CSSProperties } from 'react'
import { Editor } from './components/Editor'
import { MainMenu } from './components/MainMenu'
import { Playback } from './components/Playback'
import { createDraft, makePresetId, readPresets, writePresets } from './presets'
import type { MarqueePreset, PresetDraft } from './types'
import { sanitizeMarqueeText } from './utils/sanitizeText'

type Screen = 'menu' | 'editor' | 'playback'

export default function App() {
  const [presets, setPresets] = useState<MarqueePreset[]>(readPresets)
  const [screen, setScreen] = useState<Screen>('menu')
  const [draft, setDraft] = useState<PresetDraft | null>(null)
  const [playing, setPlaying] = useState<MarqueePreset | null>(null)
  const [keyboardInset, setKeyboardInset] = useState<number | null>(null)

  useEffect(() => {
    const viewport = window.visualViewport
    const standalone = window.matchMedia('(display-mode: standalone)')
    let fullStandaloneHeight = standalone.matches ? window.innerHeight : 0
    let keyboardWasOpen = false
    let restoreTimer: number | undefined

    function isTextEntry(target: EventTarget | null): target is HTMLInputElement | HTMLTextAreaElement {
      return target instanceof HTMLTextAreaElement || (
        target instanceof HTMLInputElement && target.type !== 'range' && target.type !== 'color'
      )
    }

    function resetWindowScroll() {
      if (window.scrollX !== 0 || window.scrollY !== 0) window.scrollTo(0, 0)
    }

    function isKeyboardOpen() {
      return (
        viewport != null
        && isTextEntry(document.activeElement)
        && viewport.height < window.innerHeight - 120
      )
    }

    function forceRootReflow() {
      if (!standalone.matches || window.innerHeight >= fullStandaloneHeight) return

      const root = document.getElementById('root')
      if (!root) return

      const previousHeight = root.style.height
      root.style.height = '99.99%'
      void root.offsetHeight
      root.style.height = previousHeight
      void root.offsetHeight
    }

    function scheduleViewportRestore() {
      if (restoreTimer !== undefined) window.clearTimeout(restoreTimer)
      restoreTimer = window.setTimeout(() => {
        if (isKeyboardOpen()) return
        setKeyboardInset(null)
        window.scrollTo(0, 0)
        forceRootReflow()
      }, 250)
    }

    function updateViewport() {
      const keyboardOpen = isKeyboardOpen()

      if (standalone.matches && !keyboardOpen) {
        fullStandaloneHeight = Math.max(fullStandaloneHeight, window.innerHeight)
      }

      if (keyboardOpen && viewport != null) {
        const inset = Math.max(0, Math.round(window.innerHeight - viewport.height - viewport.offsetTop))
        setKeyboardInset(inset)
      } else {
        setKeyboardInset(null)
      }

      if (keyboardWasOpen && !keyboardOpen) {
        window.scrollTo(0, 0)
        scheduleViewportRestore()
      }
      keyboardWasOpen = keyboardOpen
      resetWindowScroll()
    }

    function handleFocusOut(event: FocusEvent) {
      if (!isTextEntry(event.target)) return
      setKeyboardInset(null)
      window.scrollTo(0, 0)
      scheduleViewportRestore()
      requestAnimationFrame(() => {
        setKeyboardInset(null)
        window.scrollTo(0, 0)
      })
    }

    function handleScroll() {
      resetWindowScroll()
      updateViewport()
    }

    viewport?.addEventListener('resize', updateViewport)
    viewport?.addEventListener('scroll', handleScroll)
    window.addEventListener('resize', updateViewport)
    window.addEventListener('scroll', handleScroll, { passive: true })
    document.addEventListener('focusin', updateViewport)
    document.addEventListener('focusout', handleFocusOut)

    return () => {
      if (restoreTimer !== undefined) window.clearTimeout(restoreTimer)
      viewport?.removeEventListener('resize', updateViewport)
      viewport?.removeEventListener('scroll', handleScroll)
      window.removeEventListener('resize', updateViewport)
      window.removeEventListener('scroll', handleScroll)
      document.removeEventListener('focusin', updateViewport)
      document.removeEventListener('focusout', handleFocusOut)
    }
  }, [])

  useEffect(() => {
    setKeyboardInset(null)
    if (document.activeElement instanceof HTMLElement) document.activeElement.blur()
    window.scrollTo(0, 0)
  }, [screen])

  function updatePresets(next: MarqueePreset[]) {
    writePresets(next)
    setPresets(next)
  }

  function createNew() {
    setDraft(createDraft())
    setScreen('editor')
  }

  function editPreset(preset: MarqueePreset) {
    setDraft({ ...preset })
    setScreen('editor')
  }

  function saveDraft(nextDraft: PresetDraft) {
    const text = sanitizeMarqueeText(nextDraft.text)
    if (!text) return

    const preset: MarqueePreset = {
      ...nextDraft,
      id: nextDraft.id ?? makePresetId(),
      text,
    }
    const next = nextDraft.id
      ? presets.map((item) => (item.id === preset.id ? preset : item))
      : [preset, ...presets]
    updatePresets(next)
    setDraft(null)
    setScreen('menu')
  }

  function deleteDraft() {
    if (draft?.id) updatePresets(presets.filter((preset) => preset.id !== draft.id))
    setDraft(null)
    setScreen('menu')
  }

  function cancelEditor() {
    setDraft(null)
    setScreen('menu')
  }

  function startPlayback(preset: MarqueePreset) {
    setPlaying({ ...preset, text: sanitizeMarqueeText(preset.text) })
    setScreen('playback')
  }

  const appShellStyle = keyboardInset === null
    ? undefined
    : ({ '--keyboard-inset': `${keyboardInset}px` } as CSSProperties)

  return (
    <div className={`app-shell${keyboardInset === null ? '' : ' is-keyboard-open'}`} style={appShellStyle}>
      {screen === 'playback' && playing ? (
        <Playback preset={playing} onExit={() => setScreen('menu')} />
      ) : screen === 'editor' && draft ? (
        <Editor
          initialDraft={draft}
          onSave={saveDraft}
          onCancel={cancelEditor}
          onDelete={deleteDraft}
        />
      ) : (
        <MainMenu presets={presets} onCreate={createNew} onEdit={editPreset} onStart={startPlayback} />
      )}
    </div>
  )
}
