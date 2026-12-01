import { Play, RotateCcw, Home, Trophy, ArrowRight, Star, Coins, Wrench } from 'lucide-react';
import { I18N, formatTime } from '../game/i18n';
import {
  ActiveMatchMeta,
  GameScreenState,
  Language,
  MatchOutcome,
  getDivisionForRating,
} from '../game/types';
import { ALL_SECTORS } from '../game/maps';

interface MatchModalProps {
  screen: GameScreenState;
  meta: ActiveMatchMeta | null;
  outcome: MatchOutcome | null;
  language: Language;
  onResume: () => void;
  onRestart: () => void;
  onNextSector: () => void;
  onOpenUpgrades: () => void;
  onOpenLeaderboard: () => void;
  onReturnMenu: () => void;
}

export function MatchModal({
  screen,
  meta,
  outcome,
  language,
  onResume,
  onRestart,
  onNextSector,
  onOpenUpgrades,
  onOpenLeaderboard,
  onReturnMenu,
}: MatchModalProps) {
  const t = I18N[language];

  if (screen === 'PAUSED' && meta) {
    const title = language === 'vi' ? meta.titleVi : meta.titleEn;
    return (
      <div className="fixed inset-0 z-30 flex items-center justify-center bg-[#060b12]/78 p-4">
        <div
          role="dialog"
          aria-modal="true"
          aria-label={t.pauseTitle}
          className="surface-panel w-full max-w-sm rounded-2xl p-6"
        >
          <h2 className="font-display text-3xl font-bold text-white tracking-tight">
            {t.pauseTitle}
          </h2>
          <p className="mt-1 text-xs text-[#9ab0c7]">
            {title} · {t.difficulties[meta.difficulty]}
          </p>

          <div className="mt-6 flex flex-col gap-2.5">
            <button
              type="button"
              onClick={onResume}
              className="min-h-[46px] px-4 rounded-xl bg-gradient-to-b from-[#3b82f6] to-[#2563eb] hover:from-[#4f91ff] hover:to-[#2b6df0] border border-[#93c5fd]/30 text-white font-semibold text-sm flex items-center justify-center gap-2 transition-colors cursor-pointer"
            >
              <Play className="w-4 h-4" />
              {t.resume}
            </button>
            <button
              type="button"
              onClick={onRestart}
              className="min-h-[44px] px-4 rounded-xl bg-[#182638] hover:bg-[#22344d] border border-[#2d445f] text-[#e5eff9] font-medium text-sm flex items-center justify-center gap-2 transition-colors cursor-pointer"
            >
              <RotateCcw className="w-4 h-4" />
              {t.restart}
            </button>
            <button
              type="button"
              onClick={onReturnMenu}
              className="min-h-[44px] px-4 rounded-xl bg-[#142030] hover:bg-[#1c2d42] border border-[#25384f] text-[#a6bad0] hover:text-white font-medium text-sm flex items-center justify-center gap-2 transition-colors cursor-pointer"
            >
              <Home className="w-4 h-4" />
              {t.mainMenu}
            </button>
          </div>
        </div>
      </div>
    );
  }

  if ((screen === 'VICTORY' || screen === 'DEFEAT') && outcome) {
    const isWin = outcome.won;
    const title = language === 'vi' ? outcome.meta.titleVi : outcome.meta.titleEn;
    const currentCategory = outcome.meta.category ?? 'campaign';
    const hasNextCampaign =
      isWin &&
      outcome.meta.mode === 'campaign' &&
      typeof outcome.meta.sectorIndex === 'number' &&
      ALL_SECTORS.some(
        (s) =>
          s.category === currentCategory &&
          s.index === outcome.meta.sectorIndex! + 1
      );

    const newDiv = getDivisionForRating(outcome.newRating);
    const promoted = isWin && outcome.newDivision !== outcome.previousDivision;
    const rankGain = outcome.previousRank - outcome.newRank;

    return (
      <div className="fixed inset-0 z-30 flex items-center justify-center bg-[#060b12]/80 p-3 sm:p-4">
        <div
          role="dialog"
          aria-modal="true"
          aria-label={isWin ? t.victoryTitle : t.defeatTitle}
          className="surface-panel w-full max-w-md max-h-[92vh] overflow-y-auto war-scroll rounded-2xl"
        >
          {/* Header Banner */}
          <div className="px-5 sm:px-6 pt-5 sm:pt-6 pb-4 border-b border-[#25384f]">
            <div className="flex items-start justify-between gap-4">
              <div>
                <h2
                  className={`font-display text-4xl font-bold tracking-tight leading-none ${
                    isWin ? 'text-[#60a5fa]' : 'text-[#f87171]'
                  }`}
                >
                  {isWin ? t.victoryTitle : t.defeatTitle}
                </h2>
                <p className="mt-1.5 text-xs text-[#90a4ba]">
                  {title} · {t.difficulties[outcome.meta.difficulty]}
                </p>
              </div>

              {isWin && (
                <div className="flex items-center gap-1 pt-1" aria-label={`${outcome.stars} / 3`}>
                  {[1, 2, 3].map((s) => (
                    <Star
                      key={s}
                      className={`w-6 h-6 ${
                        outcome.stars >= s
                          ? 'text-[#fbbf24] fill-[#fbbf24]'
                          : 'text-[#253649]'
                      }`}
                    />
                  ))}
                </div>
              )}
            </div>

            {promoted && (
              <div className="mt-3 pt-2.5 border-t border-[#1d2b3b] text-xs font-semibold flex items-center justify-between">
                <span className="text-[#fbbf24]">{t.promoted}</span>
                <span className="font-mono-num" style={{ color: newDiv.color }}>
                  {language === 'vi' ? newDiv.nameVi : newDiv.nameEn}
                </span>
              </div>
            )}
          </div>

          {/* Metrics Grid */}
          <div className="p-5 sm:p-6">
            <div className="grid grid-cols-3 gap-2.5">
              <div className="bg-[#121c27] border border-[#1f2f40] rounded-lg p-3">
                <div className="text-[11px] text-[#8297ad]">{t.score}</div>
                <div className="mt-1 font-mono-num text-lg font-bold text-white">
                  {outcome.score.toLocaleString()}
                </div>
                {outcome.isNewBestScore && (
                  <div className="mt-0.5 text-[10px] font-semibold text-[#fbbf24]">
                    {t.newRecord}
                  </div>
                )}
              </div>

              <div className="bg-[#121c27] border border-[#1f2f40] rounded-lg p-3">
                <div className="text-[11px] text-[#8297ad]">{t.coinsEarned}</div>
                <div className="mt-1 font-mono-num text-lg font-bold text-[#fde68a] flex items-center gap-1">
                  <Coins className="w-4 h-4 text-[#fbbf24] shrink-0" />
                  +{outcome.coinsEarned}
                </div>
                <div className="mt-0.5 text-[10px] text-[#9ab0c7]">{t.goldLabel}</div>
              </div>

              <div className="bg-[#121c27] border border-[#1f2f40] rounded-lg p-3">
                <div className="text-[11px] text-[#8297ad]">{t.ratingChange}</div>
                <div
                  className={`mt-1 font-mono-num text-lg font-bold ${
                    outcome.ratingDelta >= 0 ? 'text-[#34d399]' : 'text-[#f87171]'
                  }`}
                >
                  {outcome.ratingDelta >= 0 ? `+${outcome.ratingDelta}` : outcome.ratingDelta}
                </div>
                <div className="mt-0.5 font-mono-num text-[10px] text-[#8ea2b8]">
                  #{outcome.newRank}
                  {rankGain > 0 ? ` (+${rankGain})` : ''}
                </div>
              </div>
            </div>

            {/* Secondary Unboxed Breakdown */}
            <div className="mt-4 pt-4 border-t border-[#1c2a3a] grid grid-cols-3 gap-3 text-center">
              <div>
                <div className="text-[11px] text-[#7f95ab]">{t.clearTime}</div>
                <div className="mt-0.5 font-mono-num text-sm font-semibold text-white">
                  {formatTime(outcome.elapsedSec)}
                </div>
                <div className="text-[10px] font-mono-num text-[#687f96]">
                  {t.parTime} {formatTime(outcome.meta.parTimeSec)}
                </div>
              </div>
              <div>
                <div className="text-[11px] text-[#7f95ab]">{t.nodesCaptured}</div>
                <div className="mt-0.5 font-mono-num text-sm font-semibold text-white">
                  {outcome.nodesCaptured}
                </div>
              </div>
              <div>
                <div className="text-[11px] text-[#7f95ab]">{t.unitsSent}</div>
                <div className="mt-0.5 font-mono-num text-sm font-semibold text-white">
                  {outcome.unitsSent}
                </div>
              </div>
            </div>

            {/* Actions */}
            <div className="mt-6 flex flex-col gap-2.5">
              {hasNextCampaign ? (
                <button
                  type="button"
                  onClick={onNextSector}
                  className="min-h-[46px] px-4 rounded-xl bg-gradient-to-b from-[#3b82f6] to-[#2563eb] hover:from-[#4f91ff] hover:to-[#2b6df0] border border-[#93c5fd]/30 text-white font-semibold text-sm flex items-center justify-center gap-2 transition-colors cursor-pointer"
                >
                  {t.nextSector}
                  <ArrowRight className="w-4 h-4" />
                </button>
              ) : (
                <button
                  type="button"
                  onClick={onRestart}
                  className="min-h-[46px] px-4 rounded-xl bg-gradient-to-b from-[#3b82f6] to-[#2563eb] hover:from-[#4f91ff] hover:to-[#2b6df0] border border-[#93c5fd]/30 text-white font-semibold text-sm flex items-center justify-center gap-2 transition-colors cursor-pointer"
                >
                  <RotateCcw className="w-4 h-4" />
                  {t.playAgain}
                </button>
              )}

              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={onOpenUpgrades}
                  className="min-h-[44px] px-3 rounded-xl bg-[#19283b] hover:bg-[#22364f] border border-[#fbbf24]/45 text-[#fef08a] text-xs font-semibold flex items-center justify-center gap-1.5 transition-colors whitespace-nowrap cursor-pointer"
                >
                  <Wrench className="w-3.5 h-3.5 text-[#fbbf24]" />
                  {t.upgrades}
                </button>

                <button
                  type="button"
                  onClick={onOpenLeaderboard}
                  className="min-h-[44px] px-3 rounded-xl bg-[#14202d] hover:bg-[#1c2c3d] border border-[#283a4f] text-[#dce7f3] text-xs font-medium flex items-center justify-center gap-1.5 transition-colors whitespace-nowrap cursor-pointer"
                >
                  <Trophy className="w-3.5 h-3.5 text-[#eab308]" />
                  {t.leaderboards}
                </button>
              </div>

              <div className="grid grid-cols-2 gap-2">
                {hasNextCampaign && (
                  <button
                    type="button"
                    onClick={onRestart}
                    className="min-h-[44px] px-3 rounded-xl bg-[#14202d] hover:bg-[#1c2c3d] border border-[#283a4f] text-[#dce7f3] text-xs font-medium flex items-center justify-center gap-1.5 transition-colors whitespace-nowrap cursor-pointer"
                  >
                    <RotateCcw className="w-3.5 h-3.5" />
                    {t.restart}
                  </button>
                )}

                <button
                  type="button"
                  onClick={onReturnMenu}
                  className={`min-h-[44px] px-3 rounded-xl bg-[#111b26] hover:bg-[#192736] border border-[#1f2f40] text-[#9eb2c7] hover:text-white text-xs font-medium flex items-center justify-center gap-1.5 transition-colors whitespace-nowrap cursor-pointer ${
                    hasNextCampaign ? '' : 'col-span-2'
                  }`}
                >
                  <Home className="w-3.5 h-3.5" />
                  {t.mainMenu}
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>
    );
  }

  return null;
}
