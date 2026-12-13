import { Download, Share, X } from 'lucide-react';
import { useState } from 'react';
import { usePWAInstall } from '../hooks/usePWAInstall';

export function PWAInstallBanner() {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [showIOSGuide, setShowIOSGuide] = useState(false);

  if (isInstalled) return null;
  if (!isInstallable && !isIOS) return null;

  return (
    <>
      <div className="mb-2 flex justify-center">
        <button
          type="button"
          onClick={() => {
            if (isInstallable) {
              void install();
            } else {
              setShowIOSGuide(true);
            }
          }}
          className="inline-flex min-h-[40px] items-center gap-2 rounded-xl border border-[#232329] bg-[#141417] px-3.5 py-2 text-xs font-medium text-zinc-300 transition-transform duration-150 ease-out hover:border-zinc-600 hover:text-white active:scale-[0.97]"
        >
          {isInstallable ? (
            <Download className="h-3.5 w-3.5 text-zinc-400" aria-hidden="true" />
          ) : (
            <Share className="h-3.5 w-3.5 text-zinc-400" aria-hidden="true" />
          )}
          <span>Установить приложение</span>
        </button>
      </div>

      {showIOSGuide && (
        <div
          className="fixed inset-0 z-50 flex items-end justify-center bg-black/75 p-4 backdrop-blur-sm sm:items-center"
          role="dialog"
          aria-modal="true"
          aria-labelledby="ios-install-title"
          onClick={() => setShowIOSGuide(false)}
        >
          <div
            className="w-full max-w-[400px] rounded-2xl border border-[#232329] bg-[#141417] p-5 text-zinc-100 shadow-2xl"
            style={{
              marginBottom: 'max(0px, env(safe-area-inset-bottom))',
            }}
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-3">
              <h2
                id="ios-install-title"
                className="text-base font-semibold text-white"
              >
                Добавить Linee на экран «Домой»
              </h2>
              <button
                type="button"
                aria-label="Закрыть инструкцию"
                onClick={() => setShowIOSGuide(false)}
                className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg text-zinc-400 transition-colors hover:bg-[#232329] hover:text-white active:scale-[0.97]"
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>
            <ol className="mt-3 space-y-2 text-sm leading-relaxed text-zinc-300">
              <li>
                1. Нажмите кнопку <strong className="text-white">«Поделиться»</strong> на нижней панели Safari.
              </li>
              <li>
                2. Пролистайте вниз и выберите <strong className="text-white">«На экран «Домой»»</strong>.
              </li>
              <li>
                3. Нажмите <strong className="text-white">«Добавить»</strong> — приложение будет работать офлайн на весь экран.
              </li>
            </ol>
            <button
              type="button"
              onClick={() => setShowIOSGuide(false)}
              className="mt-5 flex min-h-[44px] w-full items-center justify-center rounded-xl bg-white px-4 py-2.5 text-sm font-semibold text-black transition-transform duration-150 active:scale-[0.97]"
            >
              Понятно
            </button>
          </div>
        </div>
      )}
    </>
  );
}
