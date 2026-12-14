import { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import {
  BatteryCharging,
  Check,
  Download,
  Monitor,
  RotateCw,
  SlidersHorizontal,
  Smartphone,
  Sparkles,
  WifiOff,
  X,
} from 'lucide-react';
import {
  DEVICE_PRESETS,
  DevicePresetId,
  OrientationPreference,
  detectRecommendedDevicePreset,
  getDevicePreset,
} from '../game/deviceProfile';
import { I18N } from '../game/i18n';
import { Language } from '../game/types';
import { useOnlineStatus, usePWAInstall } from '../hooks/usePWAInstall';

interface PWAInstallButtonProps {
  language: Language;
  compact?: boolean;
  deviceProfile: DevicePresetId;
  orientationPreference: OrientationPreference;
  batterySaver?: boolean;
  onApplyDeviceCompatibility: (
    presetId: DevicePresetId,
    orientationPref: OrientationPreference
  ) => void;
  onToggleBatterySaver?: () => void;
}

export function PWAInstallButton({
  language,
  compact = false,
  deviceProfile,
  orientationPreference,
  batterySaver = false,
  onApplyDeviceCompatibility,
  onToggleBatterySaver,
}: PWAInstallButtonProps) {
  const t = I18N[language];
  const { canNativeInstall, isInstalled, isIOS, install } = usePWAInstall();
  const [showGuide, setShowGuide] = useState(false);
  const [draftPreset, setDraftPreset] = useState<DevicePresetId>(deviceProfile);
  const [draftOrientation, setDraftOrientation] =
    useState<OrientationPreference>(orientationPreference);
  const [justOptimized, setJustOptimized] = useState(false);
  const [viewportInfo, setViewportInfo] = useState(() =>
    typeof window !== 'undefined'
      ? { w: window.innerWidth, h: window.innerHeight }
      : { w: 393, h: 852 }
  );

  useEffect(() => {
    setDraftPreset(deviceProfile);
  }, [deviceProfile]);

  useEffect(() => {
    setDraftOrientation(orientationPreference);
  }, [orientationPreference]);

  useEffect(() => {
    if (!showGuide || typeof window === 'undefined') return;
    const syncViewport = () => {
      setViewportInfo({ w: window.innerWidth, h: window.innerHeight });
    };
    syncViewport();
    window.addEventListener('resize', syncViewport);
    window.addEventListener('orientationchange', syncViewport);
    return () => {
      window.removeEventListener('resize', syncViewport);
      window.removeEventListener('orientationchange', syncViewport);
    };
  }, [showGuide]);

  const recommendedId = detectRecommendedDevicePreset();
  const selectedPreset = getDevicePreset(draftPreset);
  const effectivePlatform =
    selectedPreset.platform === 'ios'
      ? 'ios'
      : selectedPreset.platform === 'android'
        ? 'android'
        : isIOS
          ? 'ios'
          : 'android';

  const isDirty =
    draftPreset !== deviceProfile || draftOrientation !== orientationPreference;

  const handleOpen = () => {
    setDraftPreset(deviceProfile);
    setDraftOrientation(orientationPreference);
    setJustOptimized(false);
    setShowGuide(true);
  };

  const handleOptimizeNow = () => {
    onApplyDeviceCompatibility(draftPreset, draftOrientation);
    setJustOptimized(true);
    window.setTimeout(() => setJustOptimized(false), 2400);
  };

  const handleSelectPresetAndPreview = (presetId: DevicePresetId) => {
    setDraftPreset(presetId);
    setJustOptimized(false);
  };

  const handleNativeInstall = async () => {
    if (!canNativeInstall) return;
    await install();
  };

  const guideModal =
    showGuide && typeof document !== 'undefined'
      ? createPortal(
          <div
            className="fixed inset-0 z-[100] flex items-end sm:items-center justify-center bg-[#1f2429]/55 modal-backdrop-safe pointer-events-auto"
            onClick={() => setShowGuide(false)}
          >
            <div
              role="dialog"
              aria-modal="true"
              aria-label={t.installMobileGuideTitle}
              onClick={(e) => e.stopPropagation()}
              className="surface-panel w-full max-w-lg max-h-full sm:max-h-[92dvh] flex flex-col rounded-2xl sm:rounded-xl overflow-hidden"
            >
              {/* Header */}
              <div className="flex items-center justify-between gap-3 px-4 sm:px-5 py-3.5 sm:py-4 border-b border-[#1f2429]/20 bg-[#ecebe3]">
                <div className="flex items-center gap-2.5 min-w-0">
                  <div className="w-9 h-9 rounded-lg bg-[#f6f5ef] border border-[#1f2429] flex items-center justify-center shrink-0">
                    <Smartphone className="w-4 h-4 text-[#2563eb]" />
                  </div>
                  <div className="min-w-0">
                    <h3 className="font-display text-lg sm:text-xl font-bold text-[#1f2429] truncate leading-tight">
                      {isInstalled ? t.deviceCompatTitle : t.installMobileGuideTitle}
                    </h3>
                    <p className="text-[11px] font-mono-num text-[#4f5963] truncate">
                      {t.detectedScreen}: {viewportInfo.w}×{viewportInfo.h} ·{' '}
                      {viewportInfo.w > viewportInfo.h
                        ? language === 'vi'
                          ? 'Ngang'
                          : 'Landscape'
                        : language === 'vi'
                          ? 'Dọc'
                          : 'Portrait'}
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setShowGuide(false)}
                  aria-label={t.close}
                  className="btn-ink-paper min-h-[40px] min-w-[40px] sm:min-h-[44px] sm:min-w-[44px] flex items-center justify-center rounded-xl sm:rounded-lg text-[#1f2429] shrink-0 cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              {/* Body */}
              <div className="flex-1 overflow-y-auto war-scroll p-4 sm:p-5 space-y-4 text-sm text-[#353d45]">
                {/* Device Compatibility Picker + Instant Optimize */}
                <div className="rounded-xl bg-[#f7f6f0] border-[1.5px] border-[#1f2429] p-3.5 sm:p-4 space-y-3">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <div className="flex items-center gap-1.5 text-xs font-bold text-[#1f2429]">
                        <SlidersHorizontal className="w-3.5 h-3.5 text-[#2563eb]" />
                        <span>{t.deviceCompatTitle}</span>
                      </div>
                      <p className="text-[11px] text-[#525c66] mt-0.5 leading-snug">
                        {t.deviceCompatHint}
                      </p>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 min-[380px]:grid-cols-2 gap-2">
                    {DEVICE_PRESETS.map((preset) => {
                      const active = draftPreset === preset.id;
                      const isRec = preset.id === recommendedId;
                      return (
                        <button
                          key={preset.id}
                          type="button"
                          onClick={() => handleSelectPresetAndPreview(preset.id)}
                          className={`text-left rounded-lg p-2.5 border-[1.5px] transition-all cursor-pointer ${
                            active
                              ? 'bg-[#1f2429] border-[#1f2429] text-[#f5f4ee] shadow-[2px_2px_0_#2563eb]'
                              : 'bg-[#fcfbf7] border-[#1f2429]/35 text-[#1f2429] hover:border-[#1f2429]'
                          }`}
                        >
                          <div className="flex items-center justify-between gap-1.5">
                            <span className="text-xs font-bold leading-tight flex items-center gap-1.5 min-w-0 truncate">
                              {preset.platform === 'desktop' ? (
                                <Monitor className="w-3.5 h-3.5 shrink-0 opacity-80" />
                              ) : (
                                <Smartphone className="w-3.5 h-3.5 shrink-0 opacity-80" />
                              )}
                              <span className="truncate">
                                {language === 'vi' ? preset.nameVi : preset.nameEn}
                              </span>
                            </span>
                            {isRec && (
                              <span
                                className={`text-[9px] font-bold uppercase px-1.5 py-0.5 rounded shrink-0 ${
                                  active
                                    ? 'bg-[#2563eb] text-white'
                                    : 'bg-[#dbeafe] text-[#1d4ed8]'
                                }`}
                              >
                                {language === 'vi' ? 'Gợi ý' : 'Rec'}
                              </span>
                            )}
                          </div>
                          <div
                            className={`mt-1 text-[10px] font-mono-num truncate ${
                              active ? 'text-[#cbd5e1]' : 'text-[#525c66]'
                            }`}
                          >
                            {preset.specLabel}
                          </div>
                        </button>
                      );
                    })}
                  </div>

                  {/* Campaign Orientation Preference */}
                  <div className="pt-1">
                    <div className="flex items-center justify-between gap-2 mb-1.5">
                      <label className="text-xs font-bold text-[#1f2429] flex items-center gap-1.5">
                        <RotateCw className="w-3.5 h-3.5 text-[#2563eb]" />
                        <span>{t.orientationLabel}</span>
                      </label>
                    </div>
                    <div className="grid grid-cols-3 gap-1.5">
                      {(
                        [
                          ['auto', t.orientationAuto],
                          ['landscape', t.orientationLandscape],
                          ['portrait', t.orientationPortrait],
                        ] as [OrientationPreference, string][]
                      ).map(([mode, label]) => {
                        const selected = draftOrientation === mode;
                        return (
                          <button
                            key={mode}
                            type="button"
                            onClick={() => {
                              setDraftOrientation(mode);
                              setJustOptimized(false);
                            }}
                            className={`min-h-[38px] px-2 rounded-lg text-[11px] font-bold border-[1.5px] transition-all cursor-pointer ${
                              selected
                                ? 'bg-[#2563eb] border-[#1f2429] text-white'
                                : 'bg-[#fcfbf7] border-[#1f2429]/35 text-[#46505a] hover:text-[#1f2429]'
                            }`}
                          >
                            {label}
                          </button>
                        );
                      })}
                    </div>
                    <p className="mt-1.5 text-[11px] text-[#525c66] leading-snug">
                      {t.landscapeSupportNote}
                    </p>
                  </div>

                  {/* Battery Saver Mode Toggle */}
                  {onToggleBatterySaver && (
                    <button
                      type="button"
                      onClick={onToggleBatterySaver}
                      aria-pressed={batterySaver}
                      className={`w-full text-left rounded-lg p-2.5 border-[1.5px] transition-all flex items-center justify-between gap-2.5 cursor-pointer ${
                        batterySaver
                          ? 'bg-[#ecfdf5] border-[#059669] text-[#065f46] shadow-[2px_2px_0_#059669]'
                          : 'bg-[#fcfbf7] border-[#1f2429]/35 text-[#1f2429] hover:border-[#1f2429]'
                      }`}
                    >
                      <div className="flex items-start gap-2 min-w-0">
                        <BatteryCharging
                          className={`w-4 h-4 mt-0.5 shrink-0 ${
                            batterySaver ? 'text-[#059669]' : 'text-[#2563eb]'
                          }`}
                        />
                        <div className="min-w-0">
                          <div className="text-xs font-bold leading-tight">
                            {batterySaver ? t.batterySaverOn : t.batterySaverOff}
                          </div>
                          <p className="mt-0.5 text-[10.5px] opacity-80 leading-snug">
                            {t.batterySaverHint}
                          </p>
                        </div>
                      </div>
                      <span
                        className={`px-2 py-0.5 rounded text-[10px] font-bold uppercase shrink-0 ${
                          batterySaver
                            ? 'bg-[#059669] text-white'
                            : 'bg-[#e2e8f0] text-[#475569]'
                        }`}
                      >
                        {batterySaver ? 'ON' : 'OFF'}
                      </span>
                    </button>
                  )}

                  {/* Optimize Now Action */}
                  <button
                    type="button"
                    onClick={handleOptimizeNow}
                    className={`w-full min-h-[44px] px-4 rounded-xl sm:rounded-lg text-xs sm:text-sm font-bold flex items-center justify-center gap-2 transition-all cursor-pointer ${
                      justOptimized && !isDirty
                        ? 'bg-[#059669] border-[1.5px] border-[#1f2429] text-white shadow-[2px_2px_0_#1f2429]'
                        : 'btn-ink-primary'
                    }`}
                  >
                    {justOptimized && !isDirty ? (
                      <>
                        <Check className="w-4 h-4 shrink-0" />
                        <span>
                          {t.optimizedDone} ·{' '}
                          {language === 'vi' ? selectedPreset.nameVi : selectedPreset.nameEn}
                        </span>
                      </>
                    ) : (
                      <>
                        <Sparkles className="w-4 h-4 shrink-0" />
                        <span>
                          {t.optimizeNow} (
                          {language === 'vi' ? selectedPreset.nameVi : selectedPreset.nameEn})
                        </span>
                      </>
                    )}
                  </button>
                </div>

                {/* Native Install Trigger when available */}
                {!isInstalled && canNativeInstall && (
                  <button
                    type="button"
                    onClick={handleNativeInstall}
                    className="btn-ink-paper w-full min-h-[44px] px-4 rounded-xl sm:rounded-lg text-xs sm:text-sm font-bold flex items-center justify-center gap-2 text-[#1d4ed8] cursor-pointer"
                  >
                    <Download className="w-4 h-4 shrink-0" />
                    <span>{t.installApp}</span>
                  </button>
                )}

                {/* Platform Install Instructions */}
                {!isInstalled && (
                  <div className="space-y-2.5">
                    <div
                      className={`rounded-lg p-3.5 border-[1.5px] ${
                        effectivePlatform === 'ios'
                          ? 'bg-[#eef4ff] border-[#2563eb]'
                          : 'bg-[#f8f7f2] border-[#1f2429]/30'
                      }`}
                    >
                      <div className="text-xs font-bold text-[#1d4ed8] mb-1">
                        iPhone / iPad (Safari)
                      </div>
                      <p className="text-xs leading-relaxed text-[#1f2429] font-medium">
                        {t.installIOSLine1}
                      </p>
                      <p className="text-xs leading-relaxed text-[#4f5963] mt-1">
                        {t.installIOSLine2}
                      </p>
                    </div>

                    <div
                      className={`rounded-lg p-3.5 border-[1.5px] ${
                        effectivePlatform === 'android'
                          ? 'bg-[#edf7f2] border-[#059669]'
                          : 'bg-[#f8f7f2] border-[#1f2429]/30'
                      }`}
                    >
                      <div className="text-xs font-bold text-[#047857] mb-1">
                        Android (Chrome / Edge)
                      </div>
                      <p className="text-xs leading-relaxed text-[#1f2429] font-medium">
                        {t.installAndroidLine1}
                      </p>
                      <p className="text-xs leading-relaxed text-[#4f5963] mt-1">
                        {t.installAndroidLine2}
                      </p>
                    </div>
                  </div>
                )}
              </div>

              {/* Footer */}
              <div className="px-4 sm:px-5 py-3 border-t border-[#1f2429]/20 bg-[#ecebe3] flex justify-end">
                <button
                  type="button"
                  onClick={() => setShowGuide(false)}
                  className="btn-ink-paper min-h-[42px] px-5 rounded-xl sm:rounded-lg text-sm font-semibold cursor-pointer transition-all"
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
        onClick={handleOpen}
        title={isInstalled ? t.deviceCompatTitle : t.installApp}
        className={`btn-ink-paper flex items-center justify-center gap-1.5 sm:gap-2 font-semibold transition-all duration-150 whitespace-nowrap cursor-pointer ${
          compact
            ? 'min-h-[40px] sm:min-h-[44px] px-2.5 sm:px-3.5 rounded-xl sm:rounded-lg text-[11px] sm:text-xs'
            : 'min-h-[46px] px-4 rounded-xl sm:rounded-lg text-sm w-full'
        }`}
      >
        {isInstalled ? (
          <>
            <Smartphone className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-[#2563eb] shrink-0" />
            <span>{t.deviceCompatBtn}</span>
          </>
        ) : (
          <>
            <Download className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-[#2563eb] shrink-0" />
            <span className="sm:hidden">{language === 'vi' ? 'Tải & Máy' : 'Install'}</span>
            <span className="hidden sm:inline">{t.installApp}</span>
          </>
        )}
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
