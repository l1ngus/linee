import { useState, type CSSProperties } from 'react'
import { DEFAULT_DRAFT, FONT_OPTIONS, type FontId, type PresetDraft } from '../types'
import { sanitizeLiveInput, sanitizeMarqueeText } from '../utils/sanitizeText'
import { Icon } from './Icon'

type Props = {
  initialDraft: PresetDraft
  onSave: (draft: PresetDraft) => void
  onCancel: () => void
  onDelete: () => void
}

const BACKGROUND_SWATCHES = ['#000000', '#101827', '#75243A', '#174335', '#E0A91B', '#F3F4F6']
const TEXT_SWATCHES = ['#FFFFFF', '#D4FF61', '#FFE17A', '#72E5C5', '#FF7285', '#101114']

const fontPreviewNames: Record<FontId, string> = {
  montserrat: 'Монсеррат',
  oswald: 'Освальд',
  'russo-one': 'Руссо',
  rubik: 'Рубик',
  'jetbrains-mono': 'ДжетБрейнс',
}

function FontStack({ id }: { id: FontId }) {
  const font = FONT_OPTIONS.find((item) => item.id === id)!
  return <span style={{ fontFamily: `'${font.family}', sans-serif`, fontWeight: font.weight }}>{fontPreviewNames[id]}</span>
}

function ColorField({
  label,
  value,
  swatches,
  onChange,
}: {
  label: string
  value: string
  swatches: string[]
  onChange: (value: string) => void
}) {
  return (
    <fieldset className="setting-group color-field">
      <legend>{label}</legend>
      <div className="swatch-row">
        {swatches.map((color) => (
          <button
            className={`color-swatch${value.toLowerCase() === color.toLowerCase() ? ' is-selected' : ''}`}
            key={color}
            style={{ '--swatch-color': color } as CSSProperties}
            aria-label={`${label}: ${color}`}
            aria-pressed={value.toLowerCase() === color.toLowerCase()}
            onClick={() => onChange(color)}
            type="button"
          />
        ))}
        <label
          className={`color-swatch custom-swatch${!swatches.includes(value.toUpperCase()) && !swatches.includes(value.toLowerCase()) ? ' is-selected' : ''}`}
          style={{ '--swatch-color': value } as CSSProperties}
          aria-label={`${label}: свой цвет`}
          title="Свой цвет"
        >
          <span className="custom-plus" aria-hidden="true">+</span>
          <input
            type="color"
            value={value}
            aria-label={`${label}: выбрать свой цвет`}
            onChange={(event) => onChange(event.target.value.toUpperCase())}
          />
        </label>
      </div>
    </fieldset>
  )
}

export function Editor({ initialDraft, onSave, onCancel, onDelete }: Props) {
  const [draft, setDraft] = useState<PresetDraft>({
    ...DEFAULT_DRAFT,
    ...initialDraft,
    text: sanitizeLiveInput(initialDraft.text),
  })
  const [confirmDelete, setConfirmDelete] = useState(false)
  const previewText = sanitizeMarqueeText(draft.text)
  const canSave = previewText.length > 0
  const selectedFont = FONT_OPTIONS.find((font) => font.id === draft.fontFamily)!
  const previewStyle = {
    '--preview-bg': draft.backgroundColor,
    '--preview-text': draft.textColor,
    fontFamily: `'${selectedFont.family}', sans-serif`,
    fontSize: `${Math.max(15, draft.fontSize * 0.45)}px`,
    fontWeight: selectedFont.weight,
  } as CSSProperties

  function update<K extends keyof PresetDraft>(key: K, value: PresetDraft[K]) {
    setDraft((current) => ({ ...current, [key]: value }))
  }

  return (
    <main className="editor-shell">
      <div className="editor-content">
        <div className="editor-preview" style={previewStyle} aria-label="Предпросмотр ленты">
          <span>{previewText || 'ВАШ ТЕКСТ'}</span>
        </div>

        <section className="setting-group text-setting">
          <label htmlFor="marquee-text">Текст</label>
          <textarea
            id="marquee-text"
            value={draft.text}
            onChange={(event) => update('text', sanitizeLiveInput(event.target.value))}
            onKeyDown={(event) => {
              if (event.key === 'Enter') {
                event.preventDefault()
                event.currentTarget.blur()
              }
            }}
            onPaste={(event) => {
              event.preventDefault()
              const target = event.currentTarget
              const pastedText = sanitizeLiveInput(event.clipboardData.getData('text/plain'))
              const before = draft.text.slice(0, target.selectionStart)
              const after = draft.text.slice(target.selectionEnd)
              const insertedPrefix = sanitizeLiveInput(`${before}${pastedText}`)
              const nextText = sanitizeLiveInput(`${insertedPrefix}${after}`).slice(0, 240)
              const cursor = Math.min(insertedPrefix.length, nextText.length)
              update('text', nextText)
              requestAnimationFrame(() => target.setSelectionRange(cursor, cursor))
            }}
            placeholder="Введите сообщение"
            maxLength={240}
            rows={2}
            enterKeyHint="done"
            autoComplete="off"
            spellCheck="false"
          />
        </section>

        <ColorField
          label="Цвет фона"
          value={draft.backgroundColor}
          swatches={BACKGROUND_SWATCHES}
          onChange={(value) => update('backgroundColor', value)}
        />

        <ColorField
          label="Цвет текста"
          value={draft.textColor}
          swatches={TEXT_SWATCHES}
          onChange={(value) => update('textColor', value)}
        />

        <fieldset className="setting-group font-setting">
          <legend>Шрифт</legend>
          <div className="font-grid">
            {FONT_OPTIONS.map((font) => (
              <button
                className={`font-option${draft.fontFamily === font.id ? ' is-selected' : ''}`}
                key={font.id}
                type="button"
                aria-pressed={draft.fontFamily === font.id}
                onClick={() => update('fontFamily', font.id)}
              >
                <FontStack id={font.id} />
              </button>
            ))}
          </div>
        </fieldset>

        <fieldset className="setting-group slider-setting">
          <legend><span>Размер текста</span><output>{draft.fontSize}%</output></legend>
          <input
            type="range"
            min="20"
            max="100"
            value={draft.fontSize}
            onChange={(event) => update('fontSize', Number(event.target.value))}
            aria-label="Размер текста"
          />
          <div className="range-ends"><span>Меньше</span><span>Больше</span></div>
        </fieldset>

        <fieldset className="setting-group slider-setting speed-setting">
          <legend><span>Скорость</span><output>{draft.speed}%</output></legend>
          <input
            type="range"
            min="1"
            max="100"
            value={draft.speed}
            onChange={(event) => update('speed', Number(event.target.value))}
            aria-label="Скорость прокрутки"
          />
          <div className="range-ends"><span>Медленно</span><span>Быстро</span></div>
        </fieldset>
      </div>

      <footer className="editor-footer">
        {confirmDelete ? (
          <div className="delete-confirm" role="group" aria-label="Подтверждение удаления">
            <span>Удалить этот пресет?</span>
            <div>
              <button className="button button-secondary" onClick={() => setConfirmDelete(false)}>Оставить</button>
              <button className="button button-danger" onClick={onDelete}>Удалить</button>
            </div>
          </div>
        ) : (
          <>
            <div className="editor-actions">
              <button
                className="button button-primary save-button"
                onClick={() => onSave({ ...draft, text: previewText })}
                disabled={!canSave}
              >
                Сохранить
                <Icon name="arrow" />
              </button>
              <button className="button button-secondary cancel-button" onClick={onCancel}>Отмена</button>
            </div>
            {draft.id && (
              <button className="delete-button" onClick={() => setConfirmDelete(true)}>Удалить пресет</button>
            )}
          </>
        )}
      </footer>
    </main>
  )
}
