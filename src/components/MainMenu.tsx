import type { CSSProperties } from 'react'
import { FONT_OPTIONS, type MarqueePreset } from '../types'
import { sanitizeMarqueeText } from '../utils/sanitizeText'
import { Icon } from './Icon'

type Props = {
  presets: MarqueePreset[]
  onCreate: () => void
  onEdit: (preset: MarqueePreset) => void
  onStart: (preset: MarqueePreset) => void
}

export function MainMenu({ presets, onCreate, onEdit, onStart }: Props) {
  return (
    <main className="menu-shell flex h-full w-full flex-col overflow-hidden">
      <div className="menu-list" aria-label="Сохранённые пресеты">
        {presets.length === 0 ? (
          <div className="empty-state">
            <div className="empty-mark" aria-hidden="true"><span /><span /><span /></div>
            <p>Нет пресетов</p>
            <span>Создайте первый, чтобы запустить ленту</span>
          </div>
        ) : (
          presets.map((preset) => {
            const font = FONT_OPTIONS.find((item) => item.id === preset.fontFamily)!
            const previewText = sanitizeMarqueeText(preset.text)
            const previewStyle = {
              '--preview-bg': preset.backgroundColor,
              '--preview-text': preset.textColor,
              fontFamily: `'${font.family}', sans-serif`,
              fontWeight: font.weight,
              fontSize: `${Math.max(18, preset.fontSize * 0.42)}px`,
            } as CSSProperties

            return (
              <article className="preset-card" key={preset.id}>
                <div className="preset-preview" style={previewStyle}>
                  <span>{previewText}</span>
                </div>
                <div className="preset-actions">
                  <button className="button button-secondary" onClick={() => onEdit(preset)}>
                    <Icon name="edit" />
                    <span>Редактировать</span>
                  </button>
                  <button className="button button-primary" onClick={() => onStart(preset)}>
                    <span>Начать</span>
                    <Icon name="arrow" />
                  </button>
                </div>
              </article>
            )
          })
        )}
      </div>

      <div className="menu-footer">
        <button className="button button-create" onClick={onCreate}>
          <span className="create-plus" aria-hidden="true">+</span>
          <span>Новый пресет</span>
        </button>
      </div>
    </main>
  )
}
