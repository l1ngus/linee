import { useEffect, useState } from 'react';
import { MarqueePlayer } from './components/MarqueePlayer';
import { PresetEditorView } from './components/PresetEditorView';
import { PresetListView } from './components/PresetListView';
import type { MarqueePreset } from './types/marquee';
import {
  createEmptyPresetDraft,
  deletePresetById,
  generatePresetId,
  loadPresets,
  savePresets,
  upsertPreset,
} from './utils/storage';

type AppView =
  | { kind: 'list' }
  | {
      kind: 'editor';
      isEditing: boolean;
      draft: Omit<MarqueePreset, 'id'> & { id?: string };
    }
  | { kind: 'playback'; preset: MarqueePreset };

export default function App() {
  const [presets, setPresets] = useState<MarqueePreset[]>(() => loadPresets());
  const [view, setView] = useState<AppView>(() => {
    const initial = loadPresets();
    if (
      typeof window !== 'undefined' &&
      new URLSearchParams(window.location.search).get('autostart') === '1' &&
      initial.length > 0
    ) {
      return { kind: 'playback', preset: initial[0] };
    }
    return { kind: 'list' };
  });

  useEffect(() => {
    savePresets(presets);
  }, [presets]);

  if (view.kind === 'playback') {
    return (
      <MarqueePlayer
        preset={view.preset}
        onExit={() => setView({ kind: 'list' })}
      />
    );
  }

  if (view.kind === 'editor') {
    return (
      <PresetEditorView
        initialPreset={view.draft}
        isEditing={view.isEditing}
        onCancel={() => setView({ kind: 'list' })}
        onSave={(savedDraft) => {
          const nextPreset: MarqueePreset = {
            ...savedDraft,
            id: savedDraft.id ?? generatePresetId(),
            text: savedDraft.text.trim(),
          };
          setPresets((prev) => upsertPreset(prev, nextPreset));
          setView({ kind: 'list' });
        }}
        onDelete={
          view.isEditing && view.draft.id
            ? () => {
                const targetId = view.draft.id!;
                setPresets((prev) => deletePresetById(prev, targetId));
                setView({ kind: 'list' });
              }
            : undefined
        }
      />
    );
  }

  return (
    <PresetListView
      presets={presets}
      onStart={(preset) => setView({ kind: 'playback', preset })}
      onEdit={(preset) =>
        setView({
          kind: 'editor',
          isEditing: true,
          draft: { ...preset },
        })
      }
      onCreate={() =>
        setView({
          kind: 'editor',
          isEditing: false,
          draft: createEmptyPresetDraft(),
        })
      }
    />
  );
}
