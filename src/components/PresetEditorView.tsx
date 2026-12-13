import { Check, Palette, Trash2 } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import {
  BACKGROUND_SWATCHES,
  BUNDLED_FONTS,
  getFontOption,
  type MarqueePreset,
  MAX_SPEED,
  MIN_SPEED,
  TEXT_SWATCHES,
} from '../types/marquee';
import {
  advanceMarqueeOffset,
  computeMarqueeFontSizePx,
  computeSpeedPxPerSec,
  isLightHexColor,
} from '../utils/marqueeMath';

interface PresetEditorViewProps {
  initialPreset: Omit<MarqueePreset, 'id'> & { id?: string };
  isEditing: boolean;
  onSave: (draft: Omit<MarqueePreset, 'id'> & { id?: string }) => void;
  onCancel: () => void;
  onDelete?: () => void;
}

export function PresetEditorView({
  initialPreset,
  isEditing,
  onSave,
  onCancel,
  onDelete,
}: PresetEditorViewProps) {
  const [draft, setDraft] = useState(initialPreset);
  const [confirmingDelete, setConfirmingDelete] = useState(false);

  const previewTrackRef = useRef<HTMLDivElement | null>(null);
  const previewTextRef = useRef<HTMLSpanElement | null>(null);
  const xRef = useRef<number>(0);

  const selectedFont = getFontOption(draft.fontFamily);
  const previewHeight = 88;
  const previewFontSizePx = computeMarqueeFontSizePx(
    previewHeight,
    12,
    draft.fontSize
  );

  // Subtle live preview animation reflecting text, font, size, and speed
  useEffect(() => {
    const trackEl = previewTrackRef.current;
    const textEl = previewTextRef.current;
    if (!trackEl || !textEl) return;

    const prefersReducedMotion = window.matchMedia(
      '(prefers-reduced-motion: reduce)'
    ).matches;

    let rafId = 0;
    let lastTime: number | null = null;
    let trackW = trackEl.clientWidth || 320;
    let textW = textEl.offsetWidth || 160;

    if (prefersReducedMotion || !draft.text.trim()) {
      textEl.style.transform = 'translate3d(16px, 0, 0)';
      return;
    }

    xRef.current = trackW * 0.65;
    textEl.style.transform = `translate3d(${xRef.current}px, 0, 0)`;

    const measure = () => {
      trackW = trackEl.clientWidth || 320;
      textW = textEl.offsetWidth || 160;
    };

    void document.fonts?.ready.then(measure);

    const step = (now: number) => {
      if (lastTime === null) {
        lastTime = now;
      }
      const deltaSec = (now - lastTime) / 1000;
      lastTime = now;

      measure();
      const speedPx = computeSpeedPxPerSec(draft.speed, trackW) * 0.48;
      xRef.current = advanceMarqueeOffset({
        currentX: xRef.current,
        trackWidth: trackW,
        textWidth: textW,
        speedPxPerSec: speedPx,
        deltaSec,
      });
      textEl.style.transform = `translate3d(${xRef.current}px, 0, 0)`;
      rafId = requestAnimationFrame(step);
    };

    rafId = requestAnimationFrame(step);
    return () => cancelAnimationFrame(rafId);
  }, [draft.text, draft.fontFamily, draft.fontSize, draft.speed]);

  const canSave = draft.text.trim().length > 0;

  return (
    <div className="flex min-h-[100dvh] w-full justify-center bg-black">
      <main
        className="flex min-h-[100dvh] w-full max-w-[430px] flex-col bg-[#0A0A0C] md:border-x md:border-[#232329]"
        style={{
          paddingTop: 'max(16px, env(safe-area-inset-top))',
          paddingLeft: 'max(16px, env(safe-area-inset-left))',
          paddingRight: 'max(16px, env(safe-area-inset-right))',
        }}
      >
        {/* Live Preview Box */}
        <div
          className="rounded-2xl border border-[#232329] bg-[#141417] p-2"
          aria-label="Предпросмотр строки"
        >
          <div
            ref={previewTrackRef}
            className="relative flex items-center overflow-hidden rounded-xl border border-white/10"
            style={{
              height: `${previewHeight}px`,
              backgroundColor: draft.backgroundColor,
            }}
          >
            <span
              ref={previewTextRef}
              className="inline-block whitespace-nowrap leading-none will-change-transform"
              style={{
                color: draft.textColor,
                fontFamily: `'${selectedFont.id}', sans-serif`,
                fontWeight: selectedFont.weight,
                fontSize: `${previewFontSizePx}px`,
                opacity: draft.text.trim() ? 1 : 0.45,
              }}
            >
              {draft.text.trim() ? draft.text : 'ПРЕДПРОСМОТР'}
            </span>
          </div>
        </div>

        {/* Form Controls */}
        <div className="mt-3.5 flex-1 space-y-4 overflow-y-auto pb-6">
          {/* Text */}
          <div>
            <label
              htmlFor="marquee-text-input"
              className="mb-2 block text-xs font-medium text-zinc-400"
            >
              Текст
            </label>
            <textarea
              id="marquee-text-input"
              rows={2}
              value={draft.text}
              onChange={(e) =>
                setDraft((prev) => ({ ...prev, text: e.target.value }))
              }
              placeholder="Введите текст для бегущей строки..."
              className="w-full resize-none rounded-xl border border-[#232329] bg-[#141417] px-3.5 py-3 text-base text-white placeholder-zinc-500 transition-colors focus:border-zinc-400 focus:outline-none"
            />
          </div>

          {/* Background Color */}
          <div>
            <span className="mb-1.5 block text-xs font-medium text-zinc-400">
              Цвет фона
            </span>
            <div className="grid grid-cols-7 gap-1.5">
              {BACKGROUND_SWATCHES.map((swatch) => {
                const isSelected =
                  draft.backgroundColor.toUpperCase() ===
                  swatch.hex.toUpperCase();
                const isLight = isLightHexColor(swatch.hex);
                return (
                  <button
                    key={swatch.hex}
                    type="button"
                    aria-label={`Цвет фона: ${swatch.label}`}
                    aria-pressed={isSelected}
                    onClick={() =>
                      setDraft((prev) => ({
                        ...prev,
                        backgroundColor: swatch.hex,
                      }))
                    }
                    className={`flex h-11 w-full items-center justify-center rounded-xl border transition-transform duration-150 active:scale-[0.95] ${
                      isSelected
                        ? 'border-white ring-2 ring-white/40'
                        : 'border-[#2D2D36] hover:border-zinc-500'
                    }`}
                    style={{ backgroundColor: swatch.hex }}
                  >
                    {isSelected && (
                      <Check
                        className={`h-4 w-4 ${
                          isLight ? 'text-black' : 'text-white'
                        }`}
                        aria-hidden="true"
                      />
                    )}
                  </button>
                );
              })}

              <label
                aria-label="Свой цвет фона"
                className="relative flex h-11 w-full cursor-pointer items-center justify-center overflow-hidden rounded-xl border border-[#2D2D36] bg-[#141417] text-zinc-300 transition-transform duration-150 hover:border-zinc-500 active:scale-[0.95]"
              >
                <Palette className="h-4 w-4" aria-hidden="true" />
                <input
                  type="color"
                  aria-label="Выбрать произвольный цвет фона"
                  value={draft.backgroundColor}
                  onChange={(e) =>
                    setDraft((prev) => ({
                      ...prev,
                      backgroundColor: e.target.value.toUpperCase(),
                    }))
                  }
                  className="absolute inset-0 h-full w-full cursor-pointer opacity-0"
                />
              </label>
            </div>
          </div>

          {/* Text Color */}
          <div>
            <span className="mb-1.5 block text-xs font-medium text-zinc-400">
              Цвет текста
            </span>
            <div className="grid grid-cols-7 gap-1.5">
              {TEXT_SWATCHES.map((swatch) => {
                const isSelected =
                  draft.textColor.toUpperCase() === swatch.hex.toUpperCase();
                const isLight = isLightHexColor(swatch.hex);
                return (
                  <button
                    key={swatch.hex}
                    type="button"
                    aria-label={`Цвет текста: ${swatch.label}`}
                    aria-pressed={isSelected}
                    onClick={() =>
                      setDraft((prev) => ({ ...prev, textColor: swatch.hex }))
                    }
                    className={`flex h-11 w-full items-center justify-center rounded-xl border transition-transform duration-150 active:scale-[0.95] ${
                      isSelected
                        ? 'border-white ring-2 ring-white/40'
                        : 'border-[#2D2D36] hover:border-zinc-500'
                    }`}
                    style={{ backgroundColor: swatch.hex }}
                  >
                    {isSelected && (
                      <Check
                        className={`h-4 w-4 ${
                          isLight ? 'text-black' : 'text-white'
                        }`}
                        aria-hidden="true"
                      />
                    )}
                  </button>
                );
              })}

              <label
                aria-label="Свой цвет текста"
                className="relative flex h-11 w-full cursor-pointer items-center justify-center overflow-hidden rounded-xl border border-[#2D2D36] bg-[#141417] text-zinc-300 transition-transform duration-150 hover:border-zinc-500 active:scale-[0.95]"
              >
                <Palette className="h-4 w-4" aria-hidden="true" />
                <input
                  type="color"
                  aria-label="Выбрать произвольный цвет текста"
                  value={draft.textColor}
                  onChange={(e) =>
                    setDraft((prev) => ({
                      ...prev,
                      textColor: e.target.value.toUpperCase(),
                    }))
                  }
                  className="absolute inset-0 h-full w-full cursor-pointer opacity-0"
                />
              </label>
            </div>
          </div>

          {/* Font Selector */}
          <div>
            <span className="mb-2 block text-xs font-medium text-zinc-400">
              Шрифт
            </span>
            <div className="grid grid-cols-2 gap-2">
              {BUNDLED_FONTS.map((font) => {
                const isSelected = draft.fontFamily === font.id;
                return (
                  <button
                    key={font.id}
                    type="button"
                    aria-pressed={isSelected}
                    onClick={() =>
                      setDraft((prev) => ({ ...prev, fontFamily: font.id }))
                    }
                    className={`flex min-h-[46px] flex-col items-start justify-center rounded-xl border px-3 py-1.5 text-left transition-transform duration-150 active:scale-[0.97] ${
                      isSelected
                        ? 'border-white bg-[#1D1D22] text-white'
                        : 'border-[#232329] bg-[#141417] text-zinc-300 hover:border-zinc-600'
                    }`}
                  >
                    <span
                      className="text-base leading-tight"
                      style={{
                        fontFamily: `'${font.id}', sans-serif`,
                        fontWeight: font.weight,
                      }}
                    >
                      {font.sample}
                    </span>
                    <span className="mt-0.5 text-[11px] text-zinc-400">
                      {font.label}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Font Size Slider */}
          <div>
            <div className="mb-1 flex items-center justify-between">
              <label
                htmlFor="font-size-slider"
                className="text-xs font-medium text-zinc-400"
              >
                Размер текста
              </label>
              <span className="text-xs font-medium tabular-nums text-zinc-200">
                {draft.fontSize}%
              </span>
            </div>
            <input
              id="font-size-slider"
              type="range"
              min={20}
              max={100}
              step={1}
              value={draft.fontSize}
              onChange={(e) =>
                setDraft((prev) => ({
                  ...prev,
                  fontSize: Number(e.target.value),
                }))
              }
              className="linee-slider"
            />
          </div>

          {/* Speed Slider */}
          <div>
            <div className="mb-1 flex items-center justify-between">
              <label
                htmlFor="speed-slider"
                className="text-xs font-medium text-zinc-400"
              >
                Скорость
              </label>
              <span className="text-xs font-medium tabular-nums text-zinc-200">
                {draft.speed}
              </span>
            </div>
            <input
              id="speed-slider"
              type="range"
              min={MIN_SPEED}
              max={MAX_SPEED}
              step={1}
              value={draft.speed}
              onChange={(e) =>
                setDraft((prev) => ({
                  ...prev,
                  speed: Number(e.target.value),
                }))
              }
              className="linee-slider"
            />
          </div>

          {/* Delete Action (Only in Edit Mode) */}
          {isEditing && onDelete && (
            <div className="pt-1">
              {!confirmingDelete ? (
                <button
                  type="button"
                  onClick={() => setConfirmingDelete(true)}
                  className="flex min-h-[44px] w-full items-center justify-center gap-2 rounded-xl border border-red-950/60 bg-red-950/20 px-4 py-2.5 text-sm font-medium text-red-400 transition-transform duration-150 hover:bg-red-950/35 active:scale-[0.97]"
                >
                  <Trash2 className="h-4 w-4" aria-hidden="true" />
                  <span>Удалить</span>
                </button>
              ) : (
                <div className="rounded-xl border border-red-900/60 bg-red-950/25 p-3">
                  <p className="text-center text-xs font-medium text-red-200">
                    Удалить этот пресет?
                  </p>
                  <div className="mt-2.5 flex gap-2">
                    <button
                      type="button"
                      onClick={() => setConfirmingDelete(false)}
                      className="flex min-h-[44px] flex-1 items-center justify-center rounded-xl border border-[#2D2D36] bg-[#141417] px-3 py-2 text-sm font-medium text-zinc-200 active:scale-[0.97]"
                    >
                      Оставить
                    </button>
                    <button
                      type="button"
                      onClick={onDelete}
                      className="flex min-h-[44px] flex-1 items-center justify-center rounded-xl bg-red-600 px-3 py-2 text-sm font-semibold text-white active:scale-[0.97]"
                    >
                      Подтвердить
                    </button>
                  </div>
                </div>
              )}
            </div>
          )}
        </div>

        {/* Bottom Action Controls */}
        <div
          className="sticky bottom-0 -mx-4 mt-auto flex gap-2.5 border-t border-[#1C1C22] bg-[#0A0A0C]/95 px-4 pt-3 backdrop-blur-md"
          style={{
            paddingBottom: 'max(16px, env(safe-area-inset-bottom))',
          }}
        >
          <button
            type="button"
            onClick={onCancel}
            className="flex min-h-[48px] flex-1 items-center justify-center rounded-xl border border-[#232329] bg-[#141417] px-4 py-3 text-sm font-medium text-zinc-200 transition-transform duration-150 hover:border-zinc-600 active:scale-[0.97]"
          >
            Отмена
          </button>
          <button
            type="button"
            disabled={!canSave}
            onClick={() => canSave && onSave(draft)}
            className="flex min-h-[48px] flex-[1.5] items-center justify-center rounded-xl bg-white px-4 py-3 text-sm font-semibold text-black transition-transform duration-150 hover:bg-zinc-200 active:scale-[0.97] disabled:cursor-not-allowed disabled:opacity-40"
          >
            Сохранить
          </button>
        </div>
      </main>
    </div>
  );
}
