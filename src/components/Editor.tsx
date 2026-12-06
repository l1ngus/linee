import { useState, type CSSProperties } from 'react'
import { DEFAULT_DRAFT, FONT_OPTIONS, type FontId, type PresetDraft } from '../types'
import { sanitizeLiveInput, sanitizeMarqueeText } from '../utils/sanitizeText'
import {
  clampSpeed,
  MAX_SPEED,
  MIN_SPEED,
  SLIDER_MAX_SPEED,
  SLIDER_MIN_SPEED,
} from '../utils/speed'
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
      <div className="swatch-grid">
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
  const initialSpeed = clampSpeed(initialDraft.speed)
  const [draft, setDraft] = useState<PresetDraft>({
    ...DEFAULT_DRAFT,
    ...initialDraft,
    speed: initialSpeed,
    text: sanitizeLiveInput(initialDraft.text),
  })
  const [speedInput, setSpeedInput] = useState(String(initialSpeed))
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

  function updateSpeed(speed: number) {
    const nextSpeed = clampSpeed(speed)
    setDraft((current) => ({ ...current, speed: nextSpeed }))
    setSpeedInput(String(nextSpeed))
  }

  function handleSpeedInput(value: string) {
    const digits = value.replace(/\D/g, '')
    setSpeedInput(digits)

    if (digits.length === 0) return

    const parsedSpeed = Number(digits)
    if (Number.isFinite(parsedSpeed) && parsedSpeed >= MIN_SPEED && parsedSpeed <= MAX_SPEED) {
      setDraft((current) => ({ ...current, speed: parsedSpeed }))
    }
  }

  function commitSpeedInput() {
    if (speedInput.length === 0) {
      setSpeedInput(String(draft.speed))
      return
    }

    const parsedSpeed = Number(speedInput)
    const nextSpeed = Number.isFinite(parsedSpeed) ? clampSpeed(parsedSpeed) : MAX_SPEED
    setDraft((current) => ({ ...current, speed: nextSpeed }))
    setSpeedInput(String(nextSpeed))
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
          <div className="range-control">
            <input
              type="range"
              min="20"
              max="100"
              value={draft.fontSize}
              onChange={(event) => update('fontSize', Number(event.target.value))}
              aria-label="Размер текста"
            />
          </div>
          <div className="range-ends"><span>Меньше</span><span>Больше</span></div>
        </fieldset>

        <fieldset className="setting-group slider-setting speed-setting">
          <legend>
            <span>Скорость</span>
            <span className="speed-value">
              <input
                className="speed-input"
                type="text"
                inputMode="numeric"
                pattern="[0-9]*"
                enterKeyHint="done"
                value={speedInput}
                onChange={(event) => handleSpeedInput(event.target.value)}
                onBlur={commitSpeedInput}
                onKeyDown={(event) => {
                  if (event.key === 'Enter') event.currentTarget.blur()
                }}
                aria-label="Скорость прокрутки в пикселях в секунду"
                autoComplete="off"
              />
              <span>px/s</span>
            </span>
          </legend>
          <div className="range-control">
            <input
              type="range"
              min={SLIDER_MIN_SPEED}
              max={SLIDER_MAX_SPEED}
              value={Math.min(SLIDER_MAX_SPEED, Math.max(SLIDER_MIN_SPEED, draft.speed))}
              onChange={(event) => updateSpeed(Number(event.target.value))}
              aria-label="Скорость прокрутки"
              aria-valuetext={`${draft.speed} пикселей в секунду`}
            />
          </div>
          <div className="range-ends"><span>Медленно</span><span>Быстро</span></div>
        </fieldset>
      </div>

      <footer
        className="w-full shrink-0 border-t border-[#242424] bg-[#000000] px-4 pt-3"
        style={{ paddingBottom: 'max(14px, calc(env(safe-area-inset-bottom, 0px) + 6px))' }}
      >
        {confirmDelete ? (
          <div className="flex min-w-0 w-full items-center gap-2" role="group" aria-label="Подтверждение удаления">
            <span className="min-w-0 flex-1 truncate text-sm font-medium text-[#e5e5e5]">
              Удалить пресет?
            </span>
            <div className="flex shrink-0 items-center gap-2">
              <button
                type="button"
                className="inline-flex h-11 shrink-0 items-center justify-center whitespace-nowrap rounded-lg border border-[#262626] bg-[#141414] px-3.5 text-sm font-medium text-[#e5e5e5] active:bg-[#1f1f1f]"
                onClick={() => setConfirmDelete(false)}
              >
                Оставить
              </button>
              <button
                type="button"
                className="inline-flex h-11 shrink-0 items-center justify-center whitespace-nowrap rounded-lg border border-[#2a1616] bg-[#141414] px-3.5 text-sm font-semibold text-[#ef4444] active:bg-[#221111]"
                onClick={onDelete}
              >
                Удалить
              </button>
            </div>
          </div>
        ) : (
          <div className="flex w-full min-w-0 items-center gap-2">
            {draft.id && (
              <button
                type="button"
                className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-lg border border-[#2a1616] bg-[#141414] text-[#ef4444] active:bg-[#221111]"
                aria-label="Удалить пресет"
                onClick={() => setConfirmDelete(true)}
              >
                <Icon name="trash" width={18} height={18} />
              </button>
            )}
            <button
              type="button"
              className={`inline-flex h-11 min-w-0 items-center justify-center gap-1.5 whitespace-nowrap rounded-lg border border-[#262626] bg-[#141414] px-3.5 text-sm font-medium text-[#e5e5e5] active:bg-[#1f1f1f] ${draft.id ? 'shrink-0' : 'flex-1'}`}
              onClick={onCancel}
            >
              <Icon name="close" width={16} height={16} />
              <span>Отмена</span>
            </button>
            <button
              type="button"
              className="inline-flex h-11 min-w-0 flex-1 items-center justify-center gap-1.5 whitespace-nowrap rounded-lg bg-[#f5f5f5] px-4 text-sm font-semibold text-[#0a0a0a] active:bg-[#d4d4d4] disabled:cursor-not-allowed disabled:opacity-40"
              onClick={() => onSave({ ...draft, text: previewText })}
              disabled={!canSave}
            >
              <Icon name="check" width={16} height={16} />
              <span>Сохранить</span>
            </button>
          </div>
        )}
      </footer>
    </main>
  )
}
