import { useState } from 'react';
import { createPortal } from 'react-dom';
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

  const guideModal =
    showGuide && typeof document !== 'undefined'
      ? createPortal(
          <div
            className="fixed inset-0 z-[100] flex items-center justify-center bg-[#1f2429]/55 p-4 pointer-events-auto"
            onClick={() => setShowGuide(false)}
          >
            <div
              role="dialog"
              aria-modal="true"
              aria-label={t.installMobileGuideTitle}
              onClick={(e) => e.stopPropagation()}
              className="surface-panel w-full max-w-md rounded-xl overflow-hidden"
            >
              <div className="flex items-center justify-between gap-3 px-5 py-4 border-b border-[#1f2429]/20 bg-[#ecebe3]">
                <div className="flex items-center gap-2.5 min-w-0">
                  <div className="w-9 h-9 rounded-lg bg-[#f6f5ef] border border-[#1f2429] flex items-center justify-center shrink-0">
                    <Smartphone className="w-4 h-4 text-[#2563eb]" />
                  </div>
                  <h3 className="font-display text-xl font-bold text-[#1f2429] truncate">
                    {t.installMobileGuideTitle}
                  </h3>
                </div>
                <button
                  type="button"
                  onClick={() => setShowGuide(false)}
                  aria-label={t.close}
                  className="btn-ink-paper min-h-[44px] min-w-[44px] flex items-center justify-center rounded-lg text-[#1f2429] cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <div className="p-5 space-y-3.5 text-sm text-[#353d45]">
                <div
                  className={`rounded-lg p-4 border-[1.5px] ${
                    isIOS
                      ? 'bg-[#eef4ff] border-[#2563eb]'
                      : 'bg-[#f8f7f2] border-[#1f2429]/30'
                  }`}
                >
                  <div className="text-xs font-bold text-[#1d4ed8] mb-1.5">
                    iPhone / iPad (Safari)
                  </div>
                  <p className="text-xs leading-relaxed text-[#1f2429] font-medium">
                    {t.installIOSLine1}
                  </p>
                  <p className="text-xs leading-relaxed text-[#4f5963] mt-1.5">
                    {t.installIOSLine2}
                  </p>
                </div>

                <div
                  className={`rounded-lg p-4 border-[1.5px] ${
                    !isIOS
                      ? 'bg-[#edf7f2] border-[#059669]'
                      : 'bg-[#f8f7f2] border-[#1f2429]/30'
                  }`}
                >
                  <div className="text-xs font-bold text-[#047857] mb-1.5">
                    Android (Chrome / Edge)
                  </div>
                  <p className="text-xs leading-relaxed text-[#1f2429] font-medium">
                    {t.installAndroidLine1}
                  </p>
                  <p className="text-xs leading-relaxed text-[#4f5963] mt-1.5">
                    {t.installAndroidLine2}
                  </p>
                </div>
              </div>

              <div className="px-5 py-3.5 border-t border-[#1f2429]/20 bg-[#ecebe3] flex justify-end">
                <button
                  type="button"
                  onClick={() => setShowGuide(false)}
                  className="btn-ink-primary min-h-[44px] px-5 rounded-lg text-sm font-semibold cursor-pointer transition-all"
                >
                  {t.close}
                </button>
              </div>
            </div>
          </div>,
          document.body
        )
      : null;

  return (
    <>
      <button
        type="button"
        onClick={handleClick}
        className={`btn-ink-paper flex items-center justify-center gap-1.5 sm:gap-2 font-semibold transition-all duration-150 whitespace-nowrap cursor-pointer ${
          compact
            ? 'min-h-[40px] sm:min-h-[44px] px-2.5 sm:px-3.5 rounded-xl sm:rounded-lg text-[11px] sm:text-xs'
            : 'min-h-[46px] px-4 rounded-xl sm:rounded-lg text-sm w-full'
        }`}
      >
        <Download className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-[#2563eb] shrink-0" />
        <span className="sm:hidden">{language === 'vi' ? 'Tải app' : 'Install'}</span>
        <span className="hidden sm:inline">{t.installApp}</span>
      </button>

      {guideModal}
    </>
  );
}

export function OfflineStatusBanner({ language }: { language: Language }) {
  const isOnline = useOnlineStatus();
  const t = I18N[language];

  if (isOnline) return null;

  return (
    <div className="fixed bottom-[max(0.75rem,env(safe-area-inset-bottom))] left-1/2 -translate-x-1/2 z-50 pointer-events-none">
      <div className="surface-hud px-3.5 py-2 rounded-lg flex items-center gap-2 text-xs font-semibold text-[#92400e]">
        <WifiOff className="w-3.5 h-3.5 shrink-0 text-[#d97706]" />
        <span className="whitespace-nowrap">{t.offlineReady}</span>
      </div>
    </div>
  );
}
