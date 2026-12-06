import { useState } from 'react'
import { Editor } from './components/Editor'
import { MainMenu } from './components/MainMenu'
import { Playback } from './components/Playback'
import { createDraft, makePresetId, readPresets, writePresets } from './presets'
import type { MarqueePreset, PresetDraft } from './types'

type Screen = 'menu' | 'editor' | 'playback'

export default function App() {
  const [presets, setPresets] = useState<MarqueePreset[]>(readPresets)
  const [screen, setScreen] = useState<Screen>('menu')
  const [draft, setDraft] = useState<PresetDraft | null>(null)
  const [playing, setPlaying] = useState<MarqueePreset | null>(null)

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
    if (!nextDraft.text.trim()) return

    const preset: MarqueePreset = {
      ...nextDraft,
      id: nextDraft.id ?? makePresetId(),
      text: nextDraft.text.trim(),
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
    setPlaying({ ...preset })
    setScreen('playback')
  }

  if (screen === 'playback' && playing) {
    return <Playback preset={playing} onExit={() => setScreen('menu')} />
  }

  if (screen === 'editor' && draft) {
    return (
      <Editor
        initialDraft={draft}
        onSave={saveDraft}
        onCancel={cancelEditor}
        onDelete={deleteDraft}
      />
    )
  }

  return <MainMenu presets={presets} onCreate={createNew} onEdit={editPreset} onStart={startPlayback} />
}
