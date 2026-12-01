import { useState } from 'react';
import { Download, Smartphone, WifiOff, X } from 'lucide-react';
import { I18N } from '../game/i18n';
import { Language } from '../game/types';
import { useOnlineStatus, usePWAInstall } from '../hooks/usePWAInstall';

interface PWAInstallButtonProps {
  language: Language;
  compact?: boolean;
}

export function PWAInstallButton({ language, compact = false }: PWAInstallButtonProps) {
  const t = I18N[language];
  const { canNativeInstall, isInstalled, isIOS, install } = usePWAInstall();
  const [showGuide, setShowGuide] = useState(false);

  if (isInstalled) return null;

  const handleClick = async () => {
    if (canNativeInstall) {
      const result = await install();
      if (result === 'manual') {
        setShowGuide(true);
      }
    } else {
      setShowGuide(true);
    }
  };

  return (
    <>
      <button
        type="button"
        onClick={handleClick}
        className={`surface-hud flex items-center justify-center gap-2 rounded-xl border border-[#38bdf8]/40 hover:border-[#38bdf8] text-[#e0f2fe] hover:text-white font-semibold transition-all duration-150 whitespace-nowrap cursor-pointer ${
          compact ? 'min-h-[44px] px-3.5 text-xs' : 'min-h-[44px] px-4 text-sm w-full'
        }`}
      >
        <Download className="w-4 h-4 text-[#38bdf8] shrink-0" />
        <span>{t.installApp}</span>
      </button>

      {showGuide && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#060b12]/80 p-4 pointer-events-auto"
          onClick={() => setShowGuide(false)}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-label={t.installMobileGuideTitle}
            onClick={(e) => e.stopPropagation()}
            className="surface-panel w-full max-w-md rounded-2xl overflow-hidden"
          >
            <div className="flex items-center justify-between gap-3 px-5 py-4 border-b border-[#25384f]">
              <div className="flex items-center gap-2.5 min-w-0">
                <div className="w-9 h-9 rounded-xl bg-[#16273c] border border-[#2f4b6c] flex items-center justify-center shrink-0">
                  <Smartphone className="w-4 h-4 text-[#38bdf8]" />
                </div>
                <h3 className="font-display text-xl font-bold text-white truncate">
                  {t.installMobileGuideTitle}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setShowGuide(false)}
                aria-label={t.close}
                className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-xl bg-[#19283b] hover:bg-[#233750] border border-[#2e445f] text-[#b4c8dc] hover:text-white cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-5 space-y-4 text-sm text-[#c7d7e8]">
              <div
                className={`rounded-xl p-4 border ${
                  isIOS
                    ? 'bg-[#172940] border-[#38bdf8]/60'
                    : 'bg-[#142030] border-[#25384f]'
                }`}
              >
                <div className="text-xs font-bold text-[#7dd3fc] mb-1.5">
                  iPhone / iPad (Safari)
                </div>
                <p className="text-xs leading-relaxed text-[#dce8f5]">{t.installIOSLine1}</p>
                <p className="text-xs leading-relaxed text-[#a8bdd3] mt-1.5">{t.installIOSLine2}</p>
              </div>

              <div
                className={`rounded-xl p-4 border ${
                  !isIOS
                    ? 'bg-[#172940] border-[#38bdf8]/60'
                    : 'bg-[#142030] border-[#25384f]'
                }`}
              >
                <div className="text-xs font-bold text-[#6ee7b7] mb-1.5">
                  Android (Chrome / Edge)
                </div>
                <p className="text-xs leading-relaxed text-[#dce8f5]">{t.installAndroidLine1}</p>
                <p className="text-xs leading-relaxed text-[#a8bdd3] mt-1.5">
                  {t.installAndroidLine2}
                </p>
              </div>
            </div>

            <div className="px-5 py-3.5 border-t border-[#25384f] flex justify-end">
              <button
                type="button"
                onClick={() => setShowGuide(false)}
                className="min-h-[44px] px-5 rounded-xl bg-[#2563eb] hover:bg-[#3b82f6] text-white text-sm font-semibold cursor-pointer"
              >
                {t.close}
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}

export function OfflineStatusBanner({ language }: { language: Language }) {
  const isOnline = useOnlineStatus();
  const t = I18N[language];

  if (isOnline) return null;

  return (
    <div className="fixed bottom-[max(0.75rem,env(safe-area-inset-bottom))] left-1/2 -translate-x-1/2 z-40 pointer-events-none">
      <div className="surface-hud px-3.5 py-2 rounded-xl border border-[#f59e0b]/45 flex items-center gap-2 text-xs text-[#fde68a]">
        <WifiOff className="w-3.5 h-3.5 shrink-0" />
        <span className="whitespace-nowrap">{t.offlineReady}</span>
      </div>
    </div>
  );
}
