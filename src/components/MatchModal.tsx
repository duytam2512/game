import { useEffect, useState, type CSSProperties } from 'react';
import { Play, RotateCcw, Home, Trophy, ArrowRight, Star, Coins, Wrench, Lightbulb, RefreshCw, BookOpen, Film } from 'lucide-react';
import { I18N, formatTime } from '../game/i18n';
import { getTacticalAdvice } from '../game/tacticalAdvice';
import {
  ActiveMatchMeta,
  GameScreenState,
  Language,
  MatchOutcome,
  getDivisionForRating,
  getPlayerTeamVisual,
} from '../game/types';
import { ALL_SECTORS } from '../game/maps';
import { AudioSettingsControl } from './AudioSettingsPopover';
import { ClubCrestBadge } from './CommanderEmblem';
import { VictoryCelebrationCanvas } from './VictoryCelebrationCanvas';

interface MatchModalProps {
  screen: GameScreenState;
  meta: ActiveMatchMeta | null;
  outcome: MatchOutcome | null;
  language: Language;
  playerCallsign?: string;
  clubLogoIndex?: number;
  playerColorId?: string;
  batterySaver?: boolean;
  muted?: boolean;
  musicMuted?: boolean;
  radioMuted?: boolean;
  updateAvailable?: boolean;
  onApplyUpdate?: () => void;
  onToggleMute?: () => void;
  onToggleMusic?: () => void;
  onToggleRadio?: () => void;
  onResume: () => void;
  onRestart: () => void;
  onNextSector: () => void;
  onOpenUpgrades: () => void;
  onOpenLeaderboard: () => void;
  onWatchReplay?: (matchId: string) => void;
  onOpenGuide?: () => void;
  onReturnMenu: () => void;
}

interface BurstParticleSpec {
  id: number;
  cxEnd: number;
  cyPeak: number;
  cyEnd: number;
  rot: number;
  delay: number;
  dur: number;
  shape: 'rect' | 'dot' | 'ribbon' | 'diamond';
  paletteIdx: number;
}

interface ShowerParticleSpec {
  id: number;
  leftPct: number;
  sway: number;
  rot: number;
  delay: number;
  dur: number;
  shape: 'rect' | 'dot' | 'ribbon' | 'diamond';
  paletteIdx: number;
}

const STAR_BURST_PARTICLES: BurstParticleSpec[] = [
  { id: 0, cxEnd: -128, cyPeak: -36, cyEnd: 62, rot: -260, delay: 0.08, dur: 1.25, shape: 'ribbon', paletteIdx: 0 },
  { id: 1, cxEnd: -96, cyPeak: -52, cyEnd: 78, rot: 310, delay: 0.14, dur: 1.35, shape: 'rect', paletteIdx: 1 },
  { id: 2, cxEnd: -72, cyPeak: -44, cyEnd: 92, rot: -195, delay: 0.2, dur: 1.18, shape: 'diamond', paletteIdx: 2 },
  { id: 3, cxEnd: -44, cyPeak: -56, cyEnd: 68, rot: 240, delay: 0.1, dur: 1.28, shape: 'dot', paletteIdx: 3 },
  { id: 4, cxEnd: -18, cyPeak: -48, cyEnd: 88, rot: -320, delay: 0.25, dur: 1.4, shape: 'ribbon', paletteIdx: 0 },
  { id: 5, cxEnd: 14, cyPeak: -54, cyEnd: 74, rot: 280, delay: 0.18, dur: 1.22, shape: 'rect', paletteIdx: 4 },
  { id: 6, cxEnd: 38, cyPeak: -42, cyEnd: 95, rot: -210, delay: 0.3, dur: 1.36, shape: 'diamond', paletteIdx: 1 },
  { id: 7, cxEnd: 56, cyPeak: -30, cyEnd: 64, rot: 195, delay: 0.12, dur: 1.2, shape: 'dot', paletteIdx: 2 },
  { id: 8, cxEnd: -145, cyPeak: -22, cyEnd: 96, rot: -340, delay: 0.34, dur: 1.42, shape: 'rect', paletteIdx: 1 },
  { id: 9, cxEnd: -84, cyPeak: -60, cyEnd: 108, rot: 265, delay: 0.28, dur: 1.38, shape: 'ribbon', paletteIdx: 2 },
  { id: 10, cxEnd: -54, cyPeak: -38, cyEnd: 82, rot: -175, delay: 0.38, dur: 1.3, shape: 'dot', paletteIdx: 0 },
  { id: 11, cxEnd: -6, cyPeak: -62, cyEnd: 104, rot: 330, delay: 0.32, dur: 1.44, shape: 'diamond', paletteIdx: 3 },
  { id: 12, cxEnd: 26, cyPeak: -46, cyEnd: 86, rot: -285, delay: 0.22, dur: 1.26, shape: 'ribbon', paletteIdx: 0 },
  { id: 13, cxEnd: 48, cyPeak: -26, cyEnd: 78, rot: 225, delay: 0.36, dur: 1.34, shape: 'rect', paletteIdx: 4 },
  { id: 14, cxEnd: -112, cyPeak: -40, cyEnd: 84, rot: 215, delay: 0.42, dur: 1.32, shape: 'diamond', paletteIdx: 3 },
  { id: 15, cxEnd: -30, cyPeak: -45, cyEnd: 98, rot: -250, delay: 0.44, dur: 1.38, shape: 'rect', paletteIdx: 1 },
];

const SHOWER_PARTICLES: ShowerParticleSpec[] = [
  { id: 0, leftPct: 5, sway: 22, rot: 340, delay: 0.05, dur: 3.1, shape: 'ribbon', paletteIdx: 0 },
  { id: 1, leftPct: 11, sway: -18, rot: -290, delay: 0.7, dur: 3.4, shape: 'rect', paletteIdx: 2 },
  { id: 2, leftPct: 17, sway: 28, rot: 410, delay: 0.3, dur: 2.9, shape: 'diamond', paletteIdx: 1 },
  { id: 3, leftPct: 23, sway: -24, rot: -320, delay: 1.1, dur: 3.2, shape: 'dot', paletteIdx: 3 },
  { id: 4, leftPct: 29, sway: 16, rot: 260, delay: 0.45, dur: 3.5, shape: 'rect', paletteIdx: 0 },
  { id: 5, leftPct: 35, sway: -26, rot: 380, delay: 1.4, dur: 2.85, shape: 'ribbon', paletteIdx: 4 },
  { id: 6, leftPct: 41, sway: 20, rot: -350, delay: 0.2, dur: 3.3, shape: 'diamond', paletteIdx: 1 },
  { id: 7, leftPct: 47, sway: -15, rot: 300, delay: 0.9, dur: 3.05, shape: 'rect', paletteIdx: 2 },
  { id: 8, leftPct: 53, sway: 24, rot: -280, delay: 0.55, dur: 3.45, shape: 'dot', paletteIdx: 0 },
  { id: 9, leftPct: 59, sway: -22, rot: 360, delay: 1.25, dur: 2.95, shape: 'ribbon', paletteIdx: 3 },
  { id: 10, leftPct: 65, sway: 18, rot: -310, delay: 0.15, dur: 3.25, shape: 'rect', paletteIdx: 1 },
  { id: 11, leftPct: 71, sway: -28, rot: 390, delay: 0.8, dur: 3.15, shape: 'diamond', paletteIdx: 2 },
  { id: 12, leftPct: 77, sway: 22, rot: -340, delay: 1.5, dur: 2.9, shape: 'ribbon', paletteIdx: 0 },
  { id: 13, leftPct: 83, sway: -19, rot: 290, delay: 0.4, dur: 3.35, shape: 'dot', paletteIdx: 4 },
  { id: 14, leftPct: 89, sway: 25, rot: -370, delay: 1.0, dur: 3.0, shape: 'rect', paletteIdx: 1 },
  { id: 15, leftPct: 94, sway: -20, rot: 330, delay: 0.65, dur: 3.2, shape: 'diamond', paletteIdx: 0 },
];

function getConfettiShapeClass(shape: BurstParticleSpec['shape']): string {
  switch (shape) {
    case 'ribbon':
      return 'w-1.5 h-3.5 rounded-[1px]';
    case 'diamond':
      return 'w-2.5 h-2.5 rotate-45 rounded-[1px]';
    case 'dot':
      return 'w-2 h-2 rounded-full';
    case 'rect':
    default:
      return 'w-2.5 h-1.5 rounded-[1px]';
  }
}

export function MatchModal({
  screen,
  meta,
  outcome,
  language,
  playerCallsign = 'Commander',
  clubLogoIndex = 0,
  playerColorId = 'blue',
  batterySaver = false,
  muted = false,
  musicMuted = false,
  radioMuted = false,
  updateAvailable = false,
  onApplyUpdate,
  onToggleMute,
  onToggleMusic,
  onToggleRadio,
  onResume,
  onRestart,
  onNextSector,
  onOpenUpgrades,
  onOpenLeaderboard,
  onWatchReplay,
  onOpenGuide,
  onReturnMenu,
}: MatchModalProps) {
  const t = I18N[language];
  const teamVis = getPlayerTeamVisual(playerColorId);
  const [showAdvice, setShowAdvice] = useState(false);

  const activeSectorKey = `${screen}:${outcome?.meta.sectorId ?? meta?.sectorId ?? ''}`;
  useEffect(() => {
    setShowAdvice(false);
  }, [activeSectorKey]);

  if (screen === 'PAUSED' && meta) {
    const title = language === 'vi' ? meta.titleVi : meta.titleEn;
    const advice = showAdvice ? getTacticalAdvice(meta, language, null) : null;

    return (
      <div className="fixed inset-0 z-30 flex items-end sm:items-center justify-center bg-[#1f2429]/55 modal-backdrop-safe">
        <div
          role="dialog"
          aria-modal="true"
          aria-label={t.pauseTitle}
          className="surface-panel w-full max-w-sm max-h-full sm:max-h-[90dvh] overflow-y-auto war-scroll rounded-2xl sm:rounded-xl p-5 sm:p-6"
        >
          <h2 className="font-display text-3xl font-bold text-[#1f2429] tracking-tight">
            {t.pauseTitle}
          </h2>
          <p className="mt-1 text-xs text-[#4f5963] font-medium">
            {title} · {t.difficulties[meta.difficulty]}
          </p>

          <div className="mt-5 flex flex-col gap-2.5">
            {onToggleMute && onToggleMusic && onToggleRadio && (
              <AudioSettingsControl
                language={language}
                muted={muted}
                musicMuted={musicMuted}
                radioMuted={radioMuted}
                onToggleMute={onToggleMute}
                onToggleMusic={onToggleMusic}
                onToggleRadio={onToggleRadio}
                variant="inline"
              />
            )}

            <button
              type="button"
              onClick={onResume}
              className="btn-ink-primary min-h-[46px] px-4 rounded-lg font-bold text-sm flex items-center justify-center gap-2 transition-all cursor-pointer"
            >
              <Play className="w-4 h-4" />
              {t.resume}
            </button>

            <button
              type="button"
              onClick={() => setShowAdvice((prev) => !prev)}
              aria-expanded={showAdvice}
              className="btn-ink-paper min-h-[44px] px-4 rounded-lg font-semibold text-sm flex items-center justify-center gap-2 transition-all cursor-pointer"
            >
              <Lightbulb className="w-4 h-4 text-[#d97706]" />
              {showAdvice ? t.hideTacticalAdvice : t.showTacticalAdvice}
            </button>

            {advice && (
              <div className="bg-[#f7f6f0] border-[1.5px] border-[#1f2429]/70 rounded-lg p-3.5 text-left">
                <div className="flex flex-wrap items-center gap-1.5 text-[10px] font-bold uppercase tracking-wide text-[#4f5963]">
                  <span className="px-2 py-0.5 rounded bg-[#ecebe3] border border-[#1f2429]/25 text-[#1f2429]">
                    {advice.terrainTag}
                  </span>
                  <span className="px-2 py-0.5 rounded bg-[#eef4ff] border border-[#2563eb]/35 text-[#1d4ed8]">
                    {advice.difficultyTag}
                  </span>
                </div>
                <div className="mt-2 text-xs font-bold text-[#1f2429]">
                  {advice.headline}
                </div>
                <ul className="mt-1.5 space-y-1.5 text-xs text-[#353d45] leading-relaxed list-disc pl-4">
                  {advice.tips.map((tip, idx) => (
                    <li key={idx}>{tip}</li>
                  ))}
                </ul>
              </div>
            )}

            {onOpenGuide && (
              <button
                type="button"
                onClick={onOpenGuide}
                className="btn-ink-paper min-h-[44px] px-4 rounded-lg font-semibold text-sm flex items-center justify-center gap-2 transition-all cursor-pointer"
              >
                <BookOpen className="w-4 h-4 text-[#059669]" />
                {t.guideBtn}
              </button>
            )}

            <button
              type="button"
              onClick={onRestart}
              className="btn-ink-paper min-h-[44px] px-4 rounded-lg font-semibold text-sm flex items-center justify-center gap-2 transition-all cursor-pointer"
            >
              <RotateCcw className="w-4 h-4" />
              {t.restart}
            </button>
            <button
              type="button"
              onClick={onReturnMenu}
              className="btn-ink-paper min-h-[44px] px-4 rounded-lg font-semibold text-sm text-[#4f5963] hover:text-[#1f2429] flex items-center justify-center gap-2 transition-all cursor-pointer"
            >
              <Home className="w-4 h-4" />
              {t.mainMenu}
            </button>

            {updateAvailable && onApplyUpdate && (
              <button
                type="button"
                onClick={onApplyUpdate}
                className="btn-ink-primary min-h-[44px] px-4 rounded-lg font-bold text-xs flex items-center justify-center gap-2 transition-all cursor-pointer"
              >
                <RefreshCw className="w-3.5 h-3.5 shrink-0" />
                <span>{t.syncNewAvailable} · {t.syncApplyNow}</span>
              </button>
            )}
          </div>
        </div>
      </div>
    );
  }

  if ((screen === 'VICTORY' || screen === 'DEFEAT') && outcome) {
    const isWin = outcome.won;
    const title = language === 'vi' ? outcome.meta.titleVi : outcome.meta.titleEn;
    const currentCategory = outcome.meta.category ?? 'campaign';
    const isEndlessVictory = isWin && outcome.meta.mode === 'endless';
    const hasNextCampaign =
      isWin &&
      outcome.meta.mode === 'campaign' &&
      typeof outcome.meta.sectorIndex === 'number' &&
      ALL_SECTORS.some(
        (s) =>
          s.category === currentCategory &&
          s.index === outcome.meta.sectorIndex! + 1
      );
    const hasNextSector = hasNextCampaign || isEndlessVictory;

    const newDiv = getDivisionForRating(outcome.newRating);
    const promoted = isWin && outcome.newDivision !== outcome.previousDivision;
    const rankGain = outcome.previousRank - outcome.newRank;
    const advice = showAdvice ? getTacticalAdvice(outcome.meta, language, outcome) : null;

    const isCampaignVictory = isWin && (outcome.meta.mode === 'campaign' || outcome.meta.mode === 'endless');
    const isThreeStarCampaignVictory = isWin && outcome.meta.mode === 'campaign' && outcome.stars === 3;
    const confettiPalette = ['#f59e0b', '#fde047', teamVis.color, teamVis.bright, '#1f2429'];
    const celebrationKey = `${outcome.meta.sectorId}:${outcome.score}:${outcome.elapsedSec}`;

    return (
      <div className="fixed inset-0 z-30 flex items-end sm:items-center justify-center bg-[#1f2429]/55 modal-backdrop-safe">
        {isCampaignVictory && (
          <VictoryCelebrationCanvas
            teamVis={teamVis}
            activeKey={celebrationKey}
            batterySaver={batterySaver}
          />
        )}
        {isThreeStarCampaignVictory && (
          <div
            key={`css-shower-${celebrationKey}`}
            aria-hidden="true"
            className="fixed inset-0 overflow-hidden pointer-events-none z-[5]"
          >
            {SHOWER_PARTICLES.map((p) => {
              const pieceStyle = {
                left: `${p.leftPct}%`,
                backgroundColor: confettiPalette[p.paletteIdx],
                '--c-sway': `${p.sway}px`,
                '--c-rot': `${p.rot}deg`,
                '--c-delay': `${p.delay}s`,
                '--c-dur': `${p.dur}s`,
              } as CSSProperties;
              return (
                <span
                  key={p.id}
                  style={pieceStyle}
                  className={`css-confetti-shower-piece border border-[#1f2429]/25 ${getConfettiShapeClass(p.shape)}`}
                />
              );
            })}
          </div>
        )}
        <div
          key={`dialog-${isThreeStarCampaignVictory ? celebrationKey : outcome.meta.sectorId}`}
          role="dialog"
          aria-modal="true"
          aria-label={isWin ? t.victoryTitle : t.defeatTitle}
          className={`relative z-10 surface-panel w-full max-w-md max-h-full sm:max-h-[92dvh] overflow-y-auto war-scroll rounded-2xl sm:rounded-xl ${
            isThreeStarCampaignVictory ? 'animate-victory-panel-bounce' : ''
          }`}
        >
          {/* Header Banner */}
          <div className="relative overflow-hidden px-4 sm:px-6 pt-4 sm:pt-5 pb-3.5 sm:pb-4 border-b border-[#1f2429]/20 bg-[#ecebe3]">
            {isThreeStarCampaignVictory && (
              <div
                key={`css-burst-${celebrationKey}`}
                aria-hidden="true"
                className="pointer-events-none absolute right-14 top-7 z-20"
              >
                {STAR_BURST_PARTICLES.map((p) => {
                  const pieceStyle = {
                    backgroundColor: confettiPalette[p.paletteIdx],
                    '--cx-end': `${p.cxEnd}px`,
                    '--cy-peak': `${p.cyPeak}px`,
                    '--cy-end': `${p.cyEnd}px`,
                    '--c-rot': `${p.rot}deg`,
                    '--c-delay': `${p.delay}s`,
                    '--c-dur': `${p.dur}s`,
                  } as CSSProperties;
                  return (
                    <span
                      key={p.id}
                      style={pieceStyle}
                      className={`css-confetti-burst-piece border border-[#1f2429]/25 ${getConfettiShapeClass(p.shape)}`}
                    />
                  );
                })}
              </div>
            )}
            <div className="relative z-10 flex items-start justify-between gap-4">
              <div>
                <h2
                  className="font-display text-4xl font-bold tracking-tight leading-none"
                  style={{ color: isWin ? teamVis.dark : '#dc2626' }}
                >
                  {isWin ? t.victoryTitle : t.defeatTitle}
                </h2>
                <p className="mt-1.5 text-xs text-[#4f5963] font-medium">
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
                          ? 'text-[#d97706] fill-[#f59e0b]'
                          : 'text-[#c2c6be]'
                      } ${
                        isThreeStarCampaignVictory
                          ? `animate-victory-star-bounce victory-star-delay-${s}`
                          : ''
                      }`}
                    />
                  ))}
                </div>
              )}
            </div>

            {isWin && (
              <div
                className="relative z-10 mt-3.5 p-3 rounded-xl border-[1.5px] border-[#1f2429] flex items-center gap-3.5 shadow-[2px_2px_0_#1f2429]"
                style={{
                  background: `linear-gradient(125deg, #fbfaf5 0%, ${teamVis.bright}38 100%)`,
                }}
              >
                <div
                  className={`w-20 h-20 rounded-xl bg-[#f7f6f0] border-[1.5px] border-[#1f2429] flex items-center justify-center shrink-0 shadow-xs ${
                    isThreeStarCampaignVictory ? 'animate-victory-crest-bounce' : ''
                  }`}
                >
                  <ClubCrestBadge
                    index={clubLogoIndex}
                    size={72}
                    color={teamVis.color}
                    dark={teamVis.dark}
                    bright={teamVis.bright}
                    withLaurel
                  />
                </div>
                <div className="min-w-0 flex-1">
                  <div className="inline-flex items-center gap-1 text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded bg-[#1f2429] text-[#fde047]">
                    <Trophy className="w-3 h-3" />
                    <span>{t.victoryClubBadge}</span>
                  </div>
                  <div className="mt-1 font-display text-xl sm:text-2xl font-bold text-[#1f2429] truncate leading-tight">
                    {playerCallsign}
                  </div>
                  <div className="mt-0.5 flex items-center gap-1.5 text-xs font-bold" style={{ color: teamVis.dark }}>
                    <span
                      className="inline-block w-2.5 h-2.5 rounded-full border border-[#1f2429]"
                      style={{ backgroundColor: teamVis.color }}
                    />
                    <span>{language === 'vi' ? teamVis.nameVi : teamVis.nameEn}</span>
                    <span className="text-[#68737e]">·</span>
                    <span className="text-[#b45309]">{t.championLabel}</span>
                  </div>
                </div>
              </div>
            )}

            {promoted && (
              <div className="mt-3 pt-2.5 border-t border-[#1f2429]/15 text-xs font-bold flex items-center justify-between">
                <span className="text-[#b45309]">{t.promoted}</span>
                <span className="font-mono-num" style={{ color: newDiv.accent }}>
                  {language === 'vi' ? newDiv.nameVi : newDiv.nameEn}
                </span>
              </div>
            )}
          </div>

          {/* Metrics Grid */}
          <div className="p-4 sm:p-6">
            <div className="grid grid-cols-3 gap-2 sm:gap-2.5">
              <div className="bg-[#f7f6f0] border-[1.5px] border-[#1f2429]/60 rounded-xl sm:rounded-lg p-2.5 sm:p-3">
                <div className="text-[10px] sm:text-[11px] text-[#525c66] font-medium">{t.score}</div>
                <div className="mt-0.5 sm:mt-1 font-mono-num text-base sm:text-lg font-bold text-[#1f2429]">
                  {outcome.score.toLocaleString()}
                </div>
                {outcome.isNewBestScore && (
                  <div className="mt-0.5 text-[10px] font-bold text-[#b45309]">
                    {t.newRecord}
                  </div>
                )}
              </div>

              <div className="bg-[#f7f6f0] border-[1.5px] border-[#1f2429]/60 rounded-xl sm:rounded-lg p-2.5 sm:p-3">
                <div className="text-[10px] sm:text-[11px] text-[#525c66] font-medium">{t.coinsEarned}</div>
                <div className="mt-0.5 sm:mt-1 font-mono-num text-base sm:text-lg font-bold text-[#b45309] flex items-center gap-1">
                  <Coins className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-[#d97706] shrink-0" />
                  +{outcome.coinsEarned}
                </div>
                <div className="mt-0.5 text-[10px] text-[#525c66]">{t.goldLabel}</div>
              </div>

              <div className="bg-[#f7f6f0] border-[1.5px] border-[#1f2429]/60 rounded-xl sm:rounded-lg p-2.5 sm:p-3">
                <div className="text-[10px] sm:text-[11px] text-[#525c66] font-medium">{t.ratingChange}</div>
                <div
                  className={`mt-0.5 sm:mt-1 font-mono-num text-base sm:text-lg font-bold ${
                    outcome.ratingDelta >= 0 ? 'text-[#047857]' : 'text-[#dc2626]'
                  }`}
                >
                  {outcome.ratingDelta >= 0 ? `+${outcome.ratingDelta}` : outcome.ratingDelta}
                </div>
                <div className="mt-0.5 font-mono-num text-[10px] text-[#525c66]">
                  #{outcome.newRank}
                  {rankGain > 0 ? ` (+${rankGain})` : ''}
                </div>
              </div>
            </div>

            {/* Secondary Unboxed Breakdown */}
            <div className="mt-4 pt-4 border-t border-[#1f2429]/15 grid grid-cols-3 gap-3 text-center">
              <div>
                <div className="text-[11px] text-[#525c66]">{t.clearTime}</div>
                <div className="mt-0.5 font-mono-num text-sm font-bold text-[#1f2429]">
                  {formatTime(outcome.elapsedSec)}
                </div>
                <div className="text-[10px] font-mono-num text-[#68737e]">
                  {t.parTime} {formatTime(outcome.meta.parTimeSec)}
                </div>
              </div>
              <div>
                <div className="text-[11px] text-[#525c66]">{t.nodesCaptured}</div>
                <div className="mt-0.5 font-mono-num text-sm font-bold text-[#1f2429]">
                  {outcome.nodesCaptured}
                </div>
              </div>
              <div>
                <div className="text-[11px] text-[#525c66]">{t.unitsSent}</div>
                <div className="mt-0.5 font-mono-num text-sm font-bold text-[#1f2429]">
                  {outcome.unitsSent}
                </div>
              </div>
            </div>

            {/* Actions */}
            <div className="mt-6 flex flex-col gap-2.5">
              {hasNextSector ? (
                <button
                  type="button"
                  onClick={onNextSector}
                  className="btn-ink-primary min-h-[46px] px-4 rounded-lg font-bold text-sm flex items-center justify-center gap-2 transition-all cursor-pointer"
                >
                  <span>
                    {isEndlessVictory
                      ? `${t.endlessNextFloorBtn} (#${(outcome.meta.sectorIndex ?? 1) + 1})`
                      : t.nextSector}
                  </span>
                  <ArrowRight className="w-4 h-4" />
                </button>
              ) : (
                <button
                  type="button"
                  onClick={onRestart}
                  className="btn-ink-primary min-h-[46px] px-4 rounded-lg font-bold text-sm flex items-center justify-center gap-2 transition-all cursor-pointer"
                >
                  <RotateCcw className="w-4 h-4" />
                  {t.playAgain}
                </button>
              )}

              {outcome.hasReplay && outcome.matchId && onWatchReplay && (
                <button
                  type="button"
                  onClick={() => onWatchReplay(outcome.matchId!)}
                  className="btn-ink-paper min-h-[44px] px-4 rounded-lg text-xs font-bold flex items-center justify-center gap-2 transition-all cursor-pointer"
                >
                  <Film className="w-4 h-4 text-[#2563eb]" />
                  <span>{t.watchReplay}</span>
                  {(outcome.highlightCount ?? 0) > 0 && (
                    <span className="font-mono-num text-[11px] text-[#525c66]">
                      · {outcome.highlightCount} {language === 'vi' ? 'pha' : 'clips'}
                    </span>
                  )}
                </button>
              )}

              <button
                type="button"
                onClick={() => setShowAdvice((prev) => !prev)}
                aria-expanded={showAdvice}
                className="btn-ink-paper min-h-[44px] px-4 rounded-lg text-xs font-bold flex items-center justify-center gap-2 transition-all cursor-pointer"
              >
                <Lightbulb className="w-4 h-4 text-[#d97706]" />
                {showAdvice ? t.hideTacticalAdvice : t.showTacticalAdvice}
              </button>

              {advice && (
                <div className="bg-[#f7f6f0] border-[1.5px] border-[#1f2429]/70 rounded-lg p-3.5 text-left">
                  <div className="flex flex-wrap items-center gap-1.5 text-[10px] font-bold uppercase tracking-wide text-[#4f5963]">
                    <span className="px-2 py-0.5 rounded bg-[#ecebe3] border border-[#1f2429]/25 text-[#1f2429]">
                      {advice.terrainTag}
                    </span>
                    <span className="px-2 py-0.5 rounded bg-[#eef4ff] border border-[#2563eb]/35 text-[#1d4ed8]">
                      {advice.difficultyTag}
                    </span>
                  </div>
                  <div className="mt-2 text-xs font-bold text-[#1f2429]">
                    {advice.headline}
                  </div>
                  <ul className="mt-1.5 space-y-1.5 text-xs text-[#353d45] leading-relaxed list-disc pl-4">
                    {advice.tips.map((tip, idx) => (
                      <li key={idx}>{tip}</li>
                    ))}
                  </ul>
                </div>
              )}

              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={onOpenUpgrades}
                  className="btn-ink-paper min-h-[44px] px-3 rounded-lg text-xs font-bold flex items-center justify-center gap-1.5 transition-all whitespace-nowrap cursor-pointer"
                >
                  <Wrench className="w-3.5 h-3.5 text-[#d97706]" />
                  {t.upgrades}
                </button>

                <button
                  type="button"
                  onClick={onOpenLeaderboard}
                  className="btn-ink-paper min-h-[44px] px-3 rounded-lg text-xs font-bold flex items-center justify-center gap-1.5 transition-all whitespace-nowrap cursor-pointer"
                >
                  <Trophy className="w-3.5 h-3.5 text-[#d97706]" />
                  {t.leaderboards}
                </button>
              </div>

              <div className="grid grid-cols-2 gap-2">
                {hasNextSector && (
                  <button
                    type="button"
                    onClick={onRestart}
                    className="btn-ink-paper min-h-[44px] px-3 rounded-lg text-xs font-semibold flex items-center justify-center gap-1.5 transition-all whitespace-nowrap cursor-pointer"
                  >
                    <RotateCcw className="w-3.5 h-3.5" />
                    {t.restart}
                  </button>
                )}

                <button
                  type="button"
                  onClick={onReturnMenu}
                  className={`btn-ink-paper min-h-[44px] px-3 rounded-lg text-xs font-semibold text-[#4f5963] hover:text-[#1f2429] flex items-center justify-center gap-1.5 transition-all whitespace-nowrap cursor-pointer ${
                    hasNextSector ? '' : 'col-span-2'
                  }`}
                >
                  <Home className="w-3.5 h-3.5" />
                  {t.mainMenu}
                </button>
              </div>

              {updateAvailable && onApplyUpdate && (
                <button
                  type="button"
                  onClick={onApplyUpdate}
                  className="btn-ink-primary min-h-[44px] px-4 rounded-lg text-xs font-bold flex items-center justify-center gap-2 transition-all cursor-pointer"
                >
                  <RefreshCw className="w-3.5 h-3.5 shrink-0" />
                  <span>{t.syncNewAvailable} · {t.syncApplyNow}</span>
                </button>
              )}
            </div>
          </div>
        </div>
      </div>
    );
  }

  return null;
}
