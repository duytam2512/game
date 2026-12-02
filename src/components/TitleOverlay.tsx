import { Volume2, VolumeX, Trophy, Crosshair, Swords, Coins, Wrench, RefreshCw } from 'lucide-react';
import { I18N } from '../game/i18n';
import { ALL_SECTORS } from '../game/maps';
import {
  Language,
  OfflineSaveData,
  UPGRADE_DEFS,
  getDivisionForRating,
} from '../game/types';
import { DevicePresetId, OrientationPreference } from '../game/deviceProfile';
import { getPlayerRank } from '../game/storage';
import { SyncCheckState } from '../hooks/useAppUpdateSync';
import { NodeKindIcon } from './CommanderEmblem';
import { PWAInstallButton } from './PWAInstallButton';

interface TitleOverlayProps {
  save: OfflineSaveData;
  language: Language;
  muted: boolean;
  syncState: SyncCheckState;
  updateAvailable: boolean;
  deviceProfile: DevicePresetId;
  orientationPreference: OrientationPreference;
  onApplyDeviceCompatibility: (
    presetId: DevicePresetId,
    orientationPref: OrientationPreference
  ) => void;
  onSyncNow: () => void;
  onApplyUpdate: () => void;
  onChangeLanguage: (lang: Language) => void;
  onToggleMute: () => void;
  onOpenCampaign: () => void;
  onOpenSkirmish: () => void;
  onOpenUpgrades: () => void;
  onOpenLeaderboard: () => void;
}

export function TitleOverlay({
  save,
  language,
  muted,
  syncState,
  updateAvailable,
  deviceProfile,
  orientationPreference,
  onApplyDeviceCompatibility,
  onSyncNow,
  onApplyUpdate,
  onChangeLanguage,
  onToggleMute,
  onOpenCampaign,
  onOpenSkirmish,
  onOpenUpgrades,
  onOpenLeaderboard,
}: TitleOverlayProps) {
  const t = I18N[language];
  const div = getDivisionForRating(save.profile.rating);
  const rank = getPlayerRank(save);
  const totalMatches = save.profile.wins + save.profile.losses;
  const winRate = totalMatches > 0 ? Math.round((save.profile.wins / totalMatches) * 100) : 0;
  const clearedSectors = Object.keys(save.mapRecords).length;
  const gold = save.profile.gold ?? 0;

  const affordableUpgrades = UPGRADE_DEFS.filter((def) => {
    const lvl = save.profile.upgrades[def.key] ?? 0;
    return lvl < def.maxLevel && gold >= def.costs[lvl];
  }).length;

  const syncLabel = updateAvailable
    ? t.syncApplyNow
    : syncState === 'checking'
      ? t.syncChecking
      : syncState === 'updating'
        ? t.syncUpdating
        : syncState === 'up-to-date'
          ? t.syncUpToDate
          : syncState === 'offline'
            ? t.syncOffline
            : t.syncCheck;

  const syncLabelShort = updateAvailable
    ? language === 'vi'
      ? 'Cập nhật'
      : 'Update'
    : syncState === 'checking'
      ? language === 'vi'
        ? 'Đang kiểm'
        : 'Checking'
      : syncState === 'updating'
        ? language === 'vi'
          ? 'Đang tải'
          : 'Updating'
        : syncState === 'up-to-date'
          ? language === 'vi'
            ? 'Mới nhất'
            : 'Synced'
          : syncState === 'offline'
            ? 'Offline'
            : language === 'vi'
              ? 'Đồng bộ'
              : 'Sync';

  return (
    <div className="fixed inset-0 z-10 flex flex-col justify-between pointer-events-none overflow-y-auto war-scroll">
      {/* Subtle architectural paper scrim: bottom-up on portrait phones so top live demo stays crisp, left-to-right on wider screens */}
      <div
        className="fixed inset-0 pointer-events-none md:hidden"
        style={{
          background:
            'linear-gradient(180deg, rgba(229,230,223,0.0) 0%, rgba(229,230,223,0.12) 40%, rgba(229,230,223,0.78) 68%, rgba(229,230,223,0.92) 100%)',
        }}
      />
      <div
        className="fixed inset-0 pointer-events-none hidden md:block"
        style={{
          background:
            'linear-gradient(96deg, rgba(229,230,223,0.92) 0%, rgba(229,230,223,0.72) 38%, rgba(229,230,223,0.18) 64%, rgba(229,230,223,0.0) 100%)',
        }}
      />

      {/* Dedicated Single-Row Mobile / Desktop Top Utility Bar */}
      <header className="relative z-20 flex-none flex items-center justify-between gap-1.5 sm:gap-2 pt-[max(0.6rem,env(safe-area-inset-top),var(--app-min-safe-top,0px))] pb-1.5 sm:pb-2 pl-[max(0.625rem,env(safe-area-inset-left),var(--app-min-safe-side,0px))] pr-[max(0.625rem,env(safe-area-inset-right),var(--app-min-safe-side,0px))] sm:pl-[max(1.5rem,env(safe-area-inset-left),var(--app-min-safe-side,0px))] sm:pr-[max(1.5rem,env(safe-area-inset-right),var(--app-min-safe-side,0px))] pointer-events-none">
        <div className="flex items-center gap-1.5 sm:gap-2 pointer-events-auto min-w-0">
          <PWAInstallButton
            language={language}
            compact
            deviceProfile={deviceProfile}
            orientationPreference={orientationPreference}
            onApplyDeviceCompatibility={onApplyDeviceCompatibility}
          />
          <button
            type="button"
            onClick={updateAvailable ? onApplyUpdate : onSyncNow}
            disabled={syncState === 'checking' || syncState === 'updating'}
            title={syncLabel}
            className={`min-h-[40px] sm:min-h-[44px] px-2.5 sm:px-3 rounded-xl sm:rounded-lg text-[11px] sm:text-xs font-semibold flex items-center gap-1.5 transition-all whitespace-nowrap cursor-pointer disabled:opacity-70 ${
              updateAvailable ? 'btn-ink-primary' : 'btn-ink-paper'
            }`}
          >
            <RefreshCw
              className={`w-3.5 h-3.5 shrink-0 ${
                syncState === 'checking' || syncState === 'updating'
                  ? 'animate-spin'
                  : updateAvailable
                    ? 'text-white'
                    : syncState === 'up-to-date'
                      ? 'text-[#059669]'
                      : 'text-[#2563eb]'
              }`}
            />
            <span className="sm:hidden">{syncLabelShort}</span>
            <span className="hidden sm:inline">{syncLabel}</span>
          </button>
        </div>

        <div className="flex items-center gap-1.5 sm:gap-2 pointer-events-auto shrink-0">
          <div className="surface-hud flex items-center rounded-xl sm:rounded-lg p-0.5 sm:p-1">
            <button
              type="button"
              onClick={() => onChangeLanguage('vi')}
              className={`min-h-[34px] sm:min-h-[36px] px-2.5 sm:px-3 text-[11px] sm:text-xs font-bold rounded-lg sm:rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                language === 'vi'
                  ? 'bg-[#1f2429] text-[#f5f4ee]'
                  : 'text-[#4f5963] hover:text-[#1f2429]'
              }`}
            >
              VI
            </button>
            <button
              type="button"
              onClick={() => onChangeLanguage('en')}
              className={`min-h-[34px] sm:min-h-[36px] px-2.5 sm:px-3 text-[11px] sm:text-xs font-bold rounded-lg sm:rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                language === 'en'
                  ? 'bg-[#1f2429] text-[#f5f4ee]'
                  : 'text-[#4f5963] hover:text-[#1f2429]'
              }`}
            >
              EN
            </button>
          </div>

          <button
            type="button"
            onClick={onToggleMute}
            aria-label={muted ? t.soundOff : t.soundOn}
            title={muted ? t.soundOff : t.soundOn}
            className="btn-ink-paper min-h-[40px] min-w-[40px] sm:min-h-[44px] sm:min-w-[44px] flex items-center justify-center rounded-xl sm:rounded-lg text-[#1f2429] transition-all cursor-pointer"
          >
            {muted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
          </button>
        </div>
      </header>

      {/* Main Architectural Sketchbook Drafting Card */}
      <div className="relative z-10 flex-1 flex items-end sm:items-center pl-[max(0.75rem,env(safe-area-inset-left),var(--app-min-safe-side,0px))] pr-[max(0.75rem,env(safe-area-inset-right),var(--app-min-safe-side,0px))] sm:pl-[max(2.5rem,env(safe-area-inset-left),var(--app-min-safe-side,0px))] sm:pr-[max(2.5rem,env(safe-area-inset-right),var(--app-min-safe-side,0px))] lg:pl-[max(3.5rem,env(safe-area-inset-left),var(--app-min-safe-side,0px))] py-2 sm:py-3 [@media(max-height:500px)]:py-1">
        <div className="surface-panel max-w-[460px] w-full rounded-2xl sm:rounded-xl p-4 sm:p-6 [@media(max-height:500px)]:p-3.5 pointer-events-auto">
          {/* Pen-and-Ink Emblem + Title Lockup */}
          <div className="flex items-center gap-3 sm:gap-3.5">
            <svg
              viewBox="0 0 60 60"
              fill="none"
              aria-hidden="true"
              className="w-11 h-11 sm:w-14 sm:h-14 shrink-0"
            >
              <rect
                x="3"
                y="3"
                width="54"
                height="54"
                rx="10"
                fill="#ecebe3"
                stroke="#1f2429"
                strokeWidth="2"
              />
              {/* Architectural corner ticks */}
              <path d="M9 14V9H14M46 9H51V14M9 46V51H14M46 51H51V46" stroke="#1f2429" strokeWidth="1.2" strokeOpacity="0.45" />
              {/* Hand-inked House Base */}
              <rect
                x="19"
                y="29"
                width="22"
                height="15"
                fill="#f8f7f2"
                stroke="#1f2429"
                strokeWidth="1.8"
              />
              <rect x="30" y="29" width="11" height="15" fill="#dfddd3" />
              {/* Vertical ink hatching on shaded wall */}
              <path d="M33 30V43M36 30V43M39 30V43" stroke="#1f2429" strokeWidth="0.9" strokeOpacity="0.45" />
              <rect x="27" y="34" width="6" height="10" rx="2" fill="#1f2429" />
              <polygon
                points="30,14 45,30 15,30"
                fill="#2563eb"
                stroke="#1f2429"
                strokeWidth="1.8"
                strokeLinejoin="round"
              />
              {/* Colored tactical marching dots */}
              <circle cx="12" cy="43" r="4.2" fill="#dc2626" stroke="#1f2429" strokeWidth="1.5" />
              <circle cx="48" cy="43" r="4.2" fill="#d97706" stroke="#1f2429" strokeWidth="1.5" />
              <circle cx="47" cy="18" r="3.6" fill="#059669" stroke="#1f2429" strokeWidth="1.4" />
            </svg>
            <div className="min-w-0">
              <h1 className="font-display text-3xl sm:text-5xl font-bold tracking-tight text-[#1f2429] leading-none">
                POINT WAR
              </h1>
              <p className="text-[11px] sm:text-sm text-[#4e5862] mt-1 leading-snug line-clamp-2">
                {t.subtitle}
              </p>
            </div>
          </div>

          {/* Unboxed Offline Standing Metadata Line */}
          <div className="mt-3 sm:mt-4 mb-3.5 sm:mb-5 py-2 sm:py-2.5 border-y border-[#1f2429]/20 flex flex-wrap items-center gap-x-2 sm:gap-x-2.5 gap-y-1 text-[11px] sm:text-xs text-[#46505a]">
            <span className="font-bold text-[#1f2429]">{save.profile.callsign}</span>
            <span className="text-[#8a939c]" aria-hidden="true">·</span>
            <span className="font-mono-num font-bold" style={{ color: div.accent }}>
              {language === 'vi' ? div.nameVi : div.nameEn}
            </span>
            <span className="text-[#8a939c]" aria-hidden="true">·</span>
            <span className="font-mono-num">
              {t.offlineRank} <strong className="text-[#1f2429]">#{rank}</strong>/25
            </span>
            <span className="text-[#8a939c]" aria-hidden="true">·</span>
            <span className="font-mono-num">
              <strong className="text-[#1f2429]">{save.profile.rating.toLocaleString()}</strong> RP
            </span>
            <span className="text-[#8a939c]" aria-hidden="true">·</span>
            <span className="font-mono-num text-[#b45309] font-bold inline-flex items-center gap-1">
              <Coins className="w-3.5 h-3.5 text-[#d97706]" />
              {gold.toLocaleString()}
            </span>
            {totalMatches > 0 && (
              <>
                <span className="text-[#8a939c]" aria-hidden="true">·</span>
                <span className="font-mono-num">
                  {t.winRate} <strong className="text-[#1f2429]">{winRate}%</strong>
                </span>
              </>
            )}
          </div>

          {/* Primary + Secondary CTAs (>= 44px touch targets) */}
          <div className="flex flex-col gap-2 sm:gap-2.5">
            <button
              type="button"
              onClick={onOpenCampaign}
              className="btn-ink-primary w-full min-h-[48px] sm:min-h-[50px] px-4 rounded-xl sm:rounded-lg font-semibold text-[15px] sm:text-base flex items-center justify-between transition-all duration-150 cursor-pointer"
            >
              <span className="flex items-center gap-2.5 whitespace-nowrap">
                <Crosshair className="w-4 h-4 shrink-0" />
                {t.playCampaign}
              </span>
              <span className="font-mono-num text-xs text-blue-100 font-bold whitespace-nowrap">
                {clearedSectors}/{ALL_SECTORS.length}
              </span>
            </button>

            <button
              type="button"
              onClick={onOpenUpgrades}
              className="btn-ink-paper w-full min-h-[44px] sm:min-h-[46px] px-4 rounded-xl sm:rounded-lg font-semibold text-sm flex items-center justify-between transition-all duration-150 cursor-pointer"
            >
              <span className="flex items-center gap-2.5 whitespace-nowrap">
                <Wrench className="w-4 h-4 text-[#d97706] shrink-0" />
                {t.upgrades}
              </span>
              <span className="font-mono-num text-xs flex items-center gap-2 whitespace-nowrap">
                <span className="text-[#b45309] font-bold">{gold.toLocaleString()}</span>
                {affordableUpgrades > 0 && (
                  <span className="text-[#047857] font-bold">+{affordableUpgrades}</span>
                )}
              </span>
            </button>

            <div className="grid grid-cols-2 gap-2 sm:gap-2.5">
              <button
                type="button"
                onClick={onOpenSkirmish}
                className="btn-ink-paper min-h-[44px] sm:min-h-[46px] px-3 sm:px-3.5 rounded-xl sm:rounded-lg font-semibold text-xs sm:text-sm flex items-center justify-center gap-1.5 sm:gap-2 transition-all duration-150 whitespace-nowrap cursor-pointer"
              >
                <Swords className="w-4 h-4 text-[#2563eb] shrink-0" />
                {t.quickSkirmish}
              </button>

              <button
                type="button"
                onClick={onOpenLeaderboard}
                className="btn-ink-paper min-h-[44px] sm:min-h-[46px] px-3 sm:px-3.5 rounded-xl sm:rounded-lg font-semibold text-xs sm:text-sm flex items-center justify-center gap-1.5 sm:gap-2 transition-all duration-150 whitespace-nowrap cursor-pointer"
              >
                <Trophy className="w-4 h-4 text-[#d97706] shrink-0" />
                {t.leaderboards}
              </button>
            </div>
          </div>

          {/* Mobile & Compact Landscape 8-Base Strip */}
          <div className="mt-3.5 pt-3 border-t border-[#1f2429]/15 grid grid-cols-4 gap-x-1.5 gap-y-2 sm:hidden [@media(max-height:500px)]:hidden">
            {(['outpost', 'citadel', 'forge', 'spire', 'artillery', 'bastion', 'sanctuary', 'arsenal'] as const).map((kind) => (
              <div
                key={kind}
                className="flex flex-col items-center text-center gap-0.5"
                title={t.nodeDescs[kind]}
              >
                <div className="w-7 h-7 rounded-lg bg-[#ecebe3] border border-[#1f2429]/60 flex items-center justify-center">
                  <NodeKindIcon kind={kind} size={15} />
                </div>
                <span className="text-[9.5px] font-bold text-[#1f2429] leading-tight line-clamp-1">
                  {t.nodeNames[kind].split(' (')[0]}
                </span>
              </div>
            ))}
          </div>

          {/* Desktop/Tablet Full Architectural Legend */}
          <div className="hidden sm:grid [@media(max-height:500px)]:hidden mt-4 pt-3.5 border-t border-[#1f2429]/15 sm:grid-cols-2 lg:grid-cols-4 gap-x-3 gap-y-2 text-xs">
            {(['outpost', 'citadel', 'forge', 'spire', 'artillery', 'bastion', 'sanctuary', 'arsenal'] as const).map((kind) => (
              <div key={kind} className="flex items-start gap-2">
                <div className="mt-0.5 w-7 h-7 rounded-md bg-[#ecebe3] border border-[#1f2429]/60 flex items-center justify-center shrink-0">
                  <NodeKindIcon kind={kind} size={17} />
                </div>
                <div className="min-w-0">
                  <div className="text-[#1f2429] font-bold leading-tight">
                    {t.nodeNames[kind]}
                  </div>
                  <div className="text-[11px] text-[#525c66] leading-snug mt-0.5">
                    {t.nodeDescs[kind]}
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Quiet Ink Footer Hint (Touch hint on mobile, keyboard hint on desktop) */}
      <footer className="relative z-10 flex-none pl-[max(0.75rem,env(safe-area-inset-left),var(--app-min-safe-side,0px))] pr-[max(0.75rem,env(safe-area-inset-right),var(--app-min-safe-side,0px))] sm:pl-[max(2.5rem,env(safe-area-inset-left),var(--app-min-safe-side,0px))] sm:pr-[max(2.5rem,env(safe-area-inset-right),var(--app-min-safe-side,0px))] lg:pl-[max(3.5rem,env(safe-area-inset-left),var(--app-min-safe-side,0px))] pb-[max(0.65rem,env(safe-area-inset-bottom),var(--app-min-safe-bottom,0px))] pt-1 [@media(max-height:500px)]:hidden pointer-events-none">
        <p className="inline-block bg-[#f4f3ed]/90 border border-[#1f2429]/25 rounded-lg sm:rounded-md px-2.5 sm:px-3 py-1 text-[11px] sm:text-xs text-[#3b444d] font-medium">
          <span className="sm:hidden">{t.controlsHintMobile}</span>
          <span className="hidden sm:inline">{t.controlsHint}</span>
        </p>
      </footer>
    </div>
  );
}
