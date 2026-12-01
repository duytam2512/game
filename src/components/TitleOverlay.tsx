import { Volume2, VolumeX, Trophy, Crosshair, Swords, Coins, Wrench } from 'lucide-react';
import { I18N } from '../game/i18n';
import { ALL_SECTORS } from '../game/maps';
import {
  Language,
  OfflineSaveData,
  UPGRADE_DEFS,
  getDivisionForRating,
} from '../game/types';
import { getPlayerRank } from '../game/storage';
import { NodeKindIcon } from './CommanderEmblem';
import { PWAInstallButton } from './PWAInstallButton';

interface TitleOverlayProps {
  save: OfflineSaveData;
  language: Language;
  muted: boolean;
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

  return (
    <div className="fixed inset-0 z-10 flex flex-col justify-between pointer-events-none overflow-y-auto">
      {/* Warm twilight left-to-right scrim keeping live house battle vivid on right */}
      <div
        className="fixed inset-0 pointer-events-none"
        style={{
          background:
            'linear-gradient(96deg, rgba(13,21,33,0.96) 0%, rgba(16,27,42,0.88) 40%, rgba(16,27,42,0.34) 68%, rgba(16,27,42,0.1) 100%)',
        }}
      />

      {/* Top right utility cluster */}
      <div className="relative z-10 flex items-center justify-end flex-wrap gap-2.5 px-4 sm:px-6 pt-[max(1rem,env(safe-area-inset-top))] pointer-events-none">
        <div className="pointer-events-auto">
          <PWAInstallButton language={language} compact />
        </div>

        <div className="surface-hud flex items-center rounded-xl p-1 pointer-events-auto">
          <button
            type="button"
            onClick={() => onChangeLanguage('vi')}
            className={`min-h-[36px] px-3 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              language === 'vi'
                ? 'bg-[#2563eb] text-white shadow-sm'
                : 'text-[#9bb0c7] hover:text-white'
            }`}
          >
            VI
          </button>
          <button
            type="button"
            onClick={() => onChangeLanguage('en')}
            className={`min-h-[36px] px-3 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              language === 'en'
                ? 'bg-[#2563eb] text-white shadow-sm'
                : 'text-[#9bb0c7] hover:text-white'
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
          className="surface-hud min-h-[44px] min-w-[44px] flex items-center justify-center rounded-xl text-[#b3c6da] hover:text-white hover:border-[#60a5fa]/60 transition-colors pointer-events-auto cursor-pointer"
        >
          {muted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
        </button>
      </div>

      {/* Main Left Hero Focal Anchor */}
      <div className="relative z-10 flex-1 flex items-center px-5 sm:px-12 lg:px-16 py-4">
        <div className="max-w-lg w-full pointer-events-auto">
          {/* Bespoke inline SVG Title Lockup featuring House Base + Colored Dots */}
          <div className="flex items-center gap-4 mb-3">
            <svg
              width="58"
              height="58"
              viewBox="0 0 60 60"
              fill="none"
              aria-hidden="true"
              className="shrink-0 drop-shadow-[0_8px_18px_rgba(37,99,235,0.35)]"
            >
              <circle cx="30" cy="30" r="27" fill="#152336" stroke="#3b82f6" strokeWidth="2.4" />
              <circle
                cx="30"
                cy="30"
                r="22.5"
                stroke="#60a5fa"
                strokeOpacity="0.35"
                strokeWidth="1.2"
                strokeDasharray="4 4"
              />
              {/* Mini Illustrated House */}
              <rect
                x="20"
                y="29"
                width="20"
                height="14"
                rx="1.5"
                fill="#e2ecf7"
                stroke="#0f172a"
                strokeWidth="1.4"
              />
              <rect x="30" y="29" width="10" height="14" fill="#c7d6e8" />
              <rect x="27.5" y="34" width="5" height="9" rx="2" fill="#1d4ed8" />
              <polygon
                points="30,15 44,30 16,30"
                fill="#3b82f6"
                stroke="#93c5fd"
                strokeWidth="1.8"
                strokeLinejoin="round"
              />
              {/* Marching Colored Unit Dots */}
              <circle cx="11" cy="41" r="4.2" fill="#f43f5e" stroke="#0f172a" strokeWidth="1.4" />
              <circle cx="49" cy="41" r="4.2" fill="#f59e0b" stroke="#0f172a" strokeWidth="1.4" />
              <circle cx="47" cy="18" r="3.6" fill="#10b981" stroke="#0f172a" strokeWidth="1.3" />
            </svg>
            <div>
              <h1 className="font-display text-4xl sm:text-6xl font-bold tracking-tight text-white leading-none drop-shadow-[0_2px_12px_rgba(15,23,42,0.7)]">
                POINT WAR
              </h1>
              <p className="text-xs sm:text-sm text-[#a6bad0] mt-1.5 leading-snug">
                {t.subtitle}
              </p>
            </div>
          </div>

          {/* Unboxed Offline Standing Summary */}
          <div className="mt-4 mb-6 py-3 border-y border-[#2a3f59]/80 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs sm:text-sm text-[#c5d5e6]">
            <span className="font-semibold text-white">{save.profile.callsign}</span>
            <span className="text-[#56708c]" aria-hidden="true">·</span>
            <span className="font-mono-num font-semibold" style={{ color: div.color }}>
              {language === 'vi' ? div.nameVi : div.nameEn}
            </span>
            <span className="text-[#56708c]" aria-hidden="true">·</span>
            <span className="font-mono-num">
              {t.offlineRank} <strong className="text-white">#{rank}</strong>/25
            </span>
            <span className="text-[#56708c]" aria-hidden="true">·</span>
            <span className="font-mono-num">
              <strong className="text-white">{save.profile.rating.toLocaleString()}</strong> RP
            </span>
            <span className="text-[#56708c]" aria-hidden="true">·</span>
            <span className="font-mono-num text-[#fde68a] inline-flex items-center gap-1">
              <Coins className="w-3.5 h-3.5 text-[#fbbf24]" />
              <strong>{gold.toLocaleString()}</strong>
            </span>
            {totalMatches > 0 && (
              <>
                <span className="text-[#56708c]" aria-hidden="true">·</span>
                <span className="font-mono-num">
                  {t.winRate} <strong className="text-white">{winRate}%</strong>
                </span>
              </>
            )}
          </div>

          {/* Primary + Secondary CTAs (>= 44px mobile touch ergonomics) */}
          <div className="flex flex-col gap-3 max-w-sm">
            <button
              type="button"
              onClick={onOpenCampaign}
              className="w-full min-h-[50px] px-5 rounded-xl bg-gradient-to-b from-[#3b82f6] to-[#2563eb] hover:from-[#4f91ff] hover:to-[#2b6df0] border border-[#93c5fd]/30 shadow-[0_10px_24px_rgba(37,99,235,0.38)] hover:-translate-y-0.5 active:translate-y-0 text-white font-semibold text-base flex items-center justify-between transition-all duration-150 cursor-pointer"
            >
              <span className="flex items-center gap-2.5 whitespace-nowrap">
                <Crosshair className="w-4 h-4 shrink-0" />
                {t.playCampaign}
              </span>
              <span className="font-mono-num text-xs text-blue-100 whitespace-nowrap">
                {clearedSectors}/{ALL_SECTORS.length}
              </span>
            </button>

            <button
              type="button"
              onClick={onOpenUpgrades}
              className="surface-hud w-full min-h-[46px] px-5 rounded-xl hover:border-[#fbbf24]/70 hover:-translate-y-0.5 active:translate-y-0 text-[#f1f6fc] font-semibold text-sm flex items-center justify-between transition-all duration-150 cursor-pointer"
            >
              <span className="flex items-center gap-2.5 whitespace-nowrap">
                <Wrench className="w-4 h-4 text-[#fbbf24] shrink-0" />
                {t.upgrades}
              </span>
              <span className="font-mono-num text-xs flex items-center gap-2 whitespace-nowrap">
                <span className="text-[#fde68a] font-bold">{gold.toLocaleString()}</span>
                {affordableUpgrades > 0 && (
                  <span className="text-[#6ee7b7] font-bold">
                    +{affordableUpgrades}
                  </span>
                )}
              </span>
            </button>

            <div className="grid grid-cols-2 gap-3">
              <button
                type="button"
                onClick={onOpenSkirmish}
                className="surface-hud min-h-[46px] px-4 rounded-xl hover:border-[#60a5fa]/60 hover:-translate-y-0.5 active:translate-y-0 text-[#ebf3fb] font-medium text-sm flex items-center justify-center gap-2 transition-all duration-150 whitespace-nowrap cursor-pointer"
              >
                <Swords className="w-4 h-4 text-[#60a5fa] shrink-0" />
                {t.quickSkirmish}
              </button>

              <button
                type="button"
                onClick={onOpenLeaderboard}
                className="surface-hud min-h-[46px] px-4 rounded-xl hover:border-[#fbbf24]/60 hover:-translate-y-0.5 active:translate-y-0 text-[#ebf3fb] font-medium text-sm flex items-center justify-center gap-2 transition-all duration-150 whitespace-nowrap cursor-pointer"
              >
                <Trophy className="w-4 h-4 text-[#fbbf24] shrink-0" />
                {t.leaderboards}
              </button>
            </div>
          </div>

          {/* Compact House Legend */}
          <div className="mt-6 grid grid-cols-2 sm:grid-cols-3 gap-x-4 gap-y-2.5 max-w-lg text-xs text-[#9eb4ca]">
            {(['outpost', 'citadel', 'forge', 'spire', 'artillery'] as const).map((kind) => (
              <div key={kind} className="flex items-start gap-2">
                <div className="mt-0.5 w-7 h-7 rounded-lg bg-[#162436] border border-[#2a3f59] flex items-center justify-center shrink-0">
                  <NodeKindIcon kind={kind} size={17} />
                </div>
                <div className="min-w-0">
                  <div className="text-[#edf4fb] font-semibold leading-tight">
                    {t.nodeNames[kind]}
                  </div>
                  <div className="text-[11px] text-[#8ba2b9] leading-snug mt-0.5">
                    {t.nodeDescs[kind]}
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Flat Control Hint Footer */}
      <div className="relative z-10 px-5 sm:px-12 lg:px-16 pb-[max(1rem,env(safe-area-inset-bottom))] pointer-events-none">
        <p className="text-xs text-[#8ea4bc] font-medium tracking-wide">
          {t.controlsHint}
        </p>
      </div>
    </div>
  );
}
