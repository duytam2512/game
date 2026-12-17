import { Trophy, Crosshair, Swords, Coins, Wrench, RefreshCw, Palette, BookOpen, Compass, CalendarCheck2 } from 'lucide-react';
import { I18N } from '../game/i18n';
import { ALL_SECTORS } from '../game/maps';
import {
  Language,
  OfflineSaveData,
  UPGRADE_DEFS,
  getCommanderDoctrine,
  getDivisionForRating,
  getPlayerTeamVisual,
} from '../game/types';
import { DevicePresetId, OrientationPreference } from '../game/deviceProfile';
import {
  getClaimableDailyCount,
  getPlayerRank,
  getUpgradeRestrictionStatus,
} from '../game/storage';
import { SyncCheckState } from '../hooks/useAppUpdateSync';
import { AudioSettingsControl } from './AudioSettingsPopover';
import { ClubCrestBadge, NodeKindIcon } from './CommanderEmblem';
import { PWAInstallButton } from './PWAInstallButton';

interface TitleOverlayProps {
  save: OfflineSaveData;
  language: Language;
  muted: boolean;
  musicMuted: boolean;
  radioMuted: boolean;
  syncState: SyncCheckState;
  updateAvailable: boolean;
  deviceProfile: DevicePresetId;
  orientationPreference: OrientationPreference;
  batterySaver: boolean;
  onApplyDeviceCompatibility: (
    presetId: DevicePresetId,
    orientationPref: OrientationPreference
  ) => void;
  onToggleBatterySaver: () => void;
  onSyncNow: () => void;
  onApplyUpdate: () => void;
  onChangeLanguage: (lang: Language) => void;
  onToggleMute: () => void;
  onToggleMusic: () => void;
  onToggleRadio: () => void;
  onOpenCampaign: () => void;
  onOpenSkirmish: () => void;
  onOpenUpgrades: () => void;
  onOpenLeaderboard: () => void;
  onOpenClubCustomize: () => void;
  onOpenDoctrine: () => void;
  onOpenDailyMissions: () => void;
  onOpenGuide: () => void;
}

export function TitleOverlay({
  save,
  language,
  muted,
  musicMuted,
  radioMuted,
  syncState,
  updateAvailable,
  deviceProfile,
  orientationPreference,
  batterySaver,
  onApplyDeviceCompatibility,
  onToggleBatterySaver,
  onSyncNow,
  onApplyUpdate,
  onChangeLanguage,
  onToggleMute,
  onToggleMusic,
  onToggleRadio,
  onOpenCampaign,
  onOpenSkirmish,
  onOpenUpgrades,
  onOpenLeaderboard,
  onOpenClubCustomize,
  onOpenDoctrine,
  onOpenDailyMissions,
  onOpenGuide,
}: TitleOverlayProps) {
  const t = I18N[language];
  const div = getDivisionForRating(save.profile.rating);
  const teamVis = getPlayerTeamVisual(save.profile.playerColorId);
  const clubLogoIndex = save.profile.clubLogoIndex ?? 0;
  const activeDoctrine = getCommanderDoctrine(save.profile.doctrine);
  const rank = getPlayerRank(save);
  const totalMatches = save.profile.wins + save.profile.losses;
  const winRate = totalMatches > 0 ? Math.round((save.profile.wins / totalMatches) * 100) : 0;
  const clearedSectors = Object.keys(save.mapRecords).length;
  const gold = save.profile.gold ?? 0;
  const claimableDaily = getClaimableDailyCount(save);
  const completedDaily = (save.dailyState?.missions ?? []).filter((m) => m.claimed).length;
  const totalDaily = save.dailyState?.missions.length ?? 3;

  const affordableUpgrades = UPGRADE_DEFS.filter(
    (def) => getUpgradeRestrictionStatus(save, def.key).allowed
  ).length;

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
              ? 'Tải mới'
              : 'Update';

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
            batterySaver={batterySaver}
            onApplyDeviceCompatibility={onApplyDeviceCompatibility}
            onToggleBatterySaver={onToggleBatterySaver}
          />
          <button
            type="button"
            onClick={updateAvailable ? onApplyUpdate : onSyncNow}
            disabled={syncState === 'checking' || syncState === 'updating'}
            title={`${syncLabel} — ${t.syncOneWayHint}`}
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

          <AudioSettingsControl
            language={language}
            muted={muted}
            musicMuted={musicMuted}
            radioMuted={radioMuted}
            onToggleMute={onToggleMute}
            onToggleMusic={onToggleMusic}
            onToggleRadio={onToggleRadio}
          />
        </div>
      </header>

      {/* Main Architectural Sketchbook Drafting Card */}
      <div className="relative z-10 flex-1 flex items-end sm:items-center pl-[max(0.75rem,env(safe-area-inset-left),var(--app-min-safe-side,0px))] pr-[max(0.75rem,env(safe-area-inset-right),var(--app-min-safe-side,0px))] sm:pl-[max(2.5rem,env(safe-area-inset-left),var(--app-min-safe-side,0px))] sm:pr-[max(2.5rem,env(safe-area-inset-right),var(--app-min-safe-side,0px))] lg:pl-[max(3.5rem,env(safe-area-inset-left),var(--app-min-safe-side,0px))] py-2 sm:py-3 [@media(max-height:500px)]:py-1">
        <div className="surface-panel max-w-[460px] w-full rounded-2xl sm:rounded-xl p-4 sm:p-6 [@media(max-height:500px)]:p-3.5 pointer-events-auto">
          {/* Live Football Club Crest Emblem + Title Lockup */}
          <div className="flex items-center justify-between gap-2.5 sm:gap-3.5">
            <div className="flex items-center gap-3 sm:gap-3.5 min-w-0">
              <button
                type="button"
                onClick={onOpenClubCustomize}
                title={t.customizeClub}
                className="w-12 h-12 sm:w-14 sm:h-14 rounded-xl bg-[#ecebe3] border-[1.5px] border-[#1f2429] shadow-[2px_2px_0_#1f2429] flex items-center justify-center shrink-0 hover:scale-[1.03] transition-transform cursor-pointer"
              >
                <ClubCrestBadge
                  index={clubLogoIndex}
                  size={44}
                  color={teamVis.color}
                  dark={teamVis.dark}
                  bright={teamVis.bright}
                />
              </button>
              <div className="min-w-0">
                <h1 className="font-display text-3xl sm:text-5xl font-bold tracking-tight text-[#1f2429] leading-none">
                  POINT WAR
                </h1>
                <p className="text-[11px] sm:text-sm text-[#4e5862] mt-1 leading-snug line-clamp-2">
                  {t.subtitle}
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={onOpenClubCustomize}
              className="btn-ink-paper min-h-[36px] px-2.5 rounded-xl sm:rounded-lg text-[11px] font-bold flex items-center gap-1.5 shrink-0 cursor-pointer"
            >
              <span
                className="w-2.5 h-2.5 rounded-full border border-[#1f2429] shrink-0"
                style={{ backgroundColor: teamVis.color }}
              />
              <Palette className="w-3.5 h-3.5 text-[#2563eb] shrink-0 hidden sm:inline" />
              <span>{t.customizeClub}</span>
            </button>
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

            <div className="grid grid-cols-2 gap-2 sm:gap-2.5">
              <button
                type="button"
                onClick={onOpenDoctrine}
                className="btn-ink-paper min-h-[44px] sm:min-h-[46px] px-3 sm:px-3.5 rounded-xl sm:rounded-lg font-semibold text-xs sm:text-sm flex items-center justify-between gap-1.5 transition-all duration-150 cursor-pointer"
              >
                <span className="flex items-center gap-1.5 min-w-0">
                  <Compass className="w-4 h-4 shrink-0" style={{ color: activeDoctrine.accent }} />
                  <span className="truncate">{t.doctrineBtn}</span>
                </span>
                <span className="text-[10px] font-bold text-[#4f5963] truncate max-w-[68px] hidden min-[390px]:inline">
                  {language === 'vi' ? activeDoctrine.shortVi : activeDoctrine.shortEn}
                </span>
              </button>

              <button
                type="button"
                onClick={onOpenDailyMissions}
                className="btn-ink-paper min-h-[44px] sm:min-h-[46px] px-3 sm:px-3.5 rounded-xl sm:rounded-lg font-semibold text-xs sm:text-sm flex items-center justify-between gap-1.5 transition-all duration-150 cursor-pointer"
              >
                <span className="flex items-center gap-1.5 min-w-0">
                  <CalendarCheck2 className="w-4 h-4 text-[#0284c7] shrink-0" />
                  <span className="truncate">{t.dailyMissionsBtn}</span>
                </span>
                <span
                  className={`font-mono-num text-[11px] font-bold shrink-0 ${
                    claimableDaily > 0 ? 'text-[#d97706]' : 'text-[#525c66]'
                  }`}
                >
                  {claimableDaily > 0 ? `+${claimableDaily}` : `${completedDaily}/${totalDaily}`}
                </span>
              </button>
            </div>

            <button
              type="button"
              onClick={onOpenGuide}
              className="btn-ink-paper w-full min-h-[42px] sm:min-h-[44px] px-4 rounded-xl sm:rounded-lg font-semibold text-xs sm:text-sm flex items-center justify-between transition-all duration-150 cursor-pointer"
            >
              <span className="flex items-center gap-2 whitespace-nowrap">
                <BookOpen className="w-4 h-4 text-[#059669] shrink-0" />
                {t.guideBtn}
              </span>
              <span className="text-[11px] text-[#525c66] font-medium truncate">
                {language === 'vi' ? 'Cách chơi · 12 nhà · Vũ khí' : 'How to play · Bases · Weapons'}
              </span>
            </button>
          </div>

          {/* Mobile & Compact Landscape 12-Base Strip */}
          <div className="mt-3 pt-2.5 border-t border-[#1f2429]/15 grid grid-cols-4 gap-x-1 gap-y-1.5 sm:hidden [@media(max-height:500px)]:hidden">
            {(
              [
                'outpost',
                'citadel',
                'forge',
                'spire',
                'artillery',
                'bastion',
                'sanctuary',
                'arsenal',
                'laser',
                'mortar',
                'radar',
                'bunker',
              ] as const
            ).map((kind) => (
              <div
                key={kind}
                className="flex flex-col items-center text-center gap-0.5"
                title={t.nodeDescs[kind]}
              >
                <div className="w-6 h-6 rounded-md bg-[#ecebe3] border border-[#1f2429]/60 flex items-center justify-center">
                  <NodeKindIcon kind={kind} size={14} />
                </div>
                <span className="text-[9px] font-bold text-[#1f2429] leading-tight line-clamp-1">
                  {t.nodeNames[kind].split(' (')[0]}
                </span>
              </div>
            ))}
          </div>

          {/* Desktop/Tablet Full 12-Building Architectural Legend */}
          <div className="hidden sm:grid [@media(max-height:500px)]:hidden mt-3.5 pt-3 border-t border-[#1f2429]/15 sm:grid-cols-3 gap-x-2.5 gap-y-2 text-xs max-h-[210px] overflow-y-auto war-scroll pr-1">
            {(
              [
                'outpost',
                'citadel',
                'forge',
                'spire',
                'artillery',
                'bastion',
                'sanctuary',
                'arsenal',
                'laser',
                'mortar',
                'radar',
                'bunker',
              ] as const
            ).map((kind) => (
              <div key={kind} className="flex items-start gap-1.5">
                <div className="mt-0.5 w-6 h-6 rounded-md bg-[#ecebe3] border border-[#1f2429]/60 flex items-center justify-center shrink-0">
                  <NodeKindIcon kind={kind} size={15} />
                </div>
                <div className="min-w-0">
                  <div className="text-[#1f2429] font-bold leading-tight text-[11px] truncate">
                    {t.nodeNames[kind].split(' (')[0]}
                  </div>
                  <div className="text-[10px] text-[#525c66] leading-snug mt-0.5 line-clamp-2">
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
