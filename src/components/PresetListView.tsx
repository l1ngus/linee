import { Pencil, Play, Plus } from 'lucide-react';
import { getFontOption, type MarqueePreset } from '../types/marquee';
import { PWAInstallBanner } from './PWAInstallBanner';

interface PresetListViewProps {
  presets: MarqueePreset[];
  onStart: (preset: MarqueePreset) => void;
  onEdit: (preset: MarqueePreset) => void;
  onCreate: () => void;
}

export function PresetListView({
  presets,
  onStart,
  onEdit,
  onCreate,
}: PresetListViewProps) {
  return (
    <div className="flex h-[100dvh] w-full justify-center overflow-hidden bg-[#0A0A0C] md:bg-black">
      <main
        className="flex h-full w-full max-w-[430px] flex-col overflow-hidden bg-[#0A0A0C] md:border-x md:border-[#232329]"
        style={{
          paddingTop: 'max(20px, calc(env(safe-area-inset-top, 0px) + 18px))',
          paddingLeft: 'env(safe-area-inset-left, 0px)',
          paddingRight: 'env(safe-area-inset-right, 0px)',
        }}
      >
        {presets.length === 0 ? (
          <div
            className="flex flex-1 flex-col items-center justify-center px-6 text-center"
            style={{
              paddingBottom: 'max(16px, env(safe-area-inset-bottom, 0px))',
            }}
          >
            <p className="text-lg font-semibold text-zinc-100">
              Список пресетов пуст
            </p>
            <p className="mt-2 max-w-[260px] text-sm leading-relaxed text-zinc-400">
              Создайте бегущую строку с нужным текстом, цветами и скоростью.
            </p>
            <button
              type="button"
              onClick={onCreate}
              className="mt-6 inline-flex min-h-[48px] items-center justify-center gap-2 rounded-xl bg-white px-6 py-3 text-sm font-semibold text-black transition-transform duration-150 ease-out active:scale-[0.97]"
            >
              <Plus className="h-4 w-4" aria-hidden="true" />
              <span>Создать пресет</span>
            </button>
          </div>
        ) : (
          <>
            <ul
              className="min-h-0 flex-1 space-y-3 overflow-y-auto overscroll-contain px-4 pt-1 pb-4"
              aria-label="Сохранённые пресеты"
            >
              {presets.map((preset) => {
                const font = getFontOption(preset.fontFamily);
                return (
                  <li
                    key={preset.id}
                    className="rounded-2xl border border-[#232329] bg-[#141417] p-3"
                  >
                    <div
                      className="flex h-16 items-center overflow-hidden rounded-xl border border-white/10 px-4"
                      style={{ backgroundColor: preset.backgroundColor }}
                    >
                      <span
                        className="block w-full truncate text-2xl leading-none tracking-tight"
                        style={{
                          color: preset.textColor,
                          fontFamily: `'${font.id}', sans-serif`,
                          fontWeight: font.weight,
                        }}
                      >
                        {preset.text}
                      </span>
                    </div>

                    <div className="mt-3 flex items-center gap-2.5">
                      <button
                        type="button"
                        onClick={() => onEdit(preset)}
                        aria-label={`Редактировать «${preset.text}»`}
                        className="flex min-h-[44px] flex-1 items-center justify-center gap-2 rounded-xl border border-[#232329] bg-[#1B1B20] px-3.5 py-2.5 text-sm font-medium text-zinc-200 transition-transform duration-150 ease-out hover:border-zinc-600 hover:text-white active:scale-[0.97]"
                      >
                        <Pencil className="h-4 w-4 shrink-0 text-zinc-400" aria-hidden="true" />
                        <span className="whitespace-nowrap">Редактировать</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => onStart(preset)}
                        aria-label={`Начать показ «${preset.text}»`}
                        className="flex min-h-[44px] flex-1 items-center justify-center gap-2 rounded-xl bg-white px-3.5 py-2.5 text-sm font-semibold text-black transition-transform duration-150 ease-out hover:bg-zinc-200 active:scale-[0.97]"
                      >
                        <Play className="h-4 w-4 shrink-0 fill-current" aria-hidden="true" />
                        <span className="whitespace-nowrap">Начать</span>
                      </button>
                    </div>
                  </li>
                );
              })}
            </ul>

            <div
              className="shrink-0 bg-[#0A0A0C] px-4 pt-3"
              style={{
                paddingBottom:
                  'max(16px, calc(env(safe-area-inset-bottom, 0px) * 0.65))',
              }}
            >
              <PWAInstallBanner />
              <button
                type="button"
                onClick={onCreate}
                className="flex min-h-[50px] w-full items-center justify-center gap-2 rounded-xl border border-[#2D2D36] bg-[#18181C] px-4 py-3 text-sm font-semibold text-zinc-100 shadow-lg transition-transform duration-150 ease-out hover:border-zinc-500 hover:bg-[#202026] active:scale-[0.97]"
              >
                <Plus className="h-4 w-4 shrink-0" aria-hidden="true" />
                <span>Новый пресет</span>
              </button>
            </div>
          </>
        )}
      </main>
    </div>
  );
}
