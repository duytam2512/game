import { CalendarCheck2, CheckCircle2, Coins, X } from 'lucide-react';
import { I18N } from '../game/i18n';
import { DailyMissionsState, Language } from '../game/types';

interface DailyMissionsModalProps {
  language: Language;
  dailyState: DailyMissionsState;
  gold: number;
  onClaimMission: (missionId: string) => void;
  onClose: () => void;
}

export function DailyMissionsModal({
  language,
  dailyState,
  gold,
  onClaimMission,
  onClose,
}: DailyMissionsModalProps) {
  const t = I18N[language];
  const completedCount = dailyState.missions.filter((m) => m.claimed).length;

  return (
    <div className="fixed inset-0 z-30 flex items-end sm:items-center justify-center bg-[#1f2429]/55 modal-backdrop-safe">
      <div
        role="dialog"
        aria-modal="true"
        aria-label={t.dailyMissionsTitle}
        className="surface-panel w-full max-w-lg max-h-full sm:max-h-[92dvh] flex flex-col rounded-2xl sm:rounded-xl overflow-hidden"
      >
        <div className="flex items-center justify-between gap-3 px-4 sm:px-6 py-3.5 sm:py-4 border-b border-[#1f2429]/20 bg-[#ecebe3]">
          <div className="min-w-0">
            <h2 className="font-display text-xl sm:text-2xl font-bold text-[#1f2429] tracking-tight truncate">
              {t.dailyMissionsTitle}
            </h2>
            <p className="text-[11px] sm:text-xs text-[#4f5963] mt-0.5 sm:mt-1 line-clamp-2">
              {t.dailyMissionsSubtitle}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label={t.close}
            className="btn-ink-paper min-h-[42px] min-w-[42px] sm:min-h-[44px] sm:min-w-[44px] flex items-center justify-center rounded-xl sm:rounded-lg text-[#1f2429] transition-all shrink-0 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="px-4 sm:px-6 py-2.5 border-b border-[#1f2429]/15 bg-[#f7f6f0] flex items-center justify-between gap-3 text-xs">
          <div className="flex items-center gap-2 text-[#4f5963] font-mono-num">
            <CalendarCheck2 className="w-4 h-4 text-[#2563eb] shrink-0" />
            <span>{dailyState.dateKey}</span>
            <span className="text-[#8a939c]" aria-hidden="true">·</span>
            <strong className="text-[#1f2429]">
              {completedCount}/{dailyState.missions.length}
            </strong>
          </div>
          <div className="flex items-center gap-1.5 font-mono-num font-bold text-[#b45309]">
            <Coins className="w-4 h-4 text-[#d97706] shrink-0" />
            <span>{gold.toLocaleString()}</span>
          </div>
        </div>

        <div className="flex-1 overflow-y-auto war-scroll p-4 sm:p-6 space-y-3">
          {dailyState.missions.map((mission) => {
            const title = language === 'vi' ? mission.titleVi : mission.titleEn;
            const desc = language === 'vi' ? mission.descVi : mission.descEn;
            const progress = Math.min(mission.target, mission.progress);
            const pct = Math.max(0, Math.min(100, (progress / Math.max(1, mission.target)) * 100));
            const readyToClaim = !mission.claimed && progress >= mission.target;

            return (
              <div
                key={mission.id}
                className={`rounded-xl p-3.5 sm:p-4 border-[1.5px] transition-colors ${
                  mission.claimed
                    ? 'bg-[#ecebe3]/80 border-[#1f2429]/25 opacity-80'
                    : readyToClaim
                      ? 'bg-[#fcfbf7] border-[#1f2429] shadow-[2px_2px_0_#d97706]'
                      : 'bg-[#f7f6f0] border-[#1f2429]/45'
                }`}
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <div className="font-bold text-sm text-[#1f2429] leading-snug">
                      {title}
                    </div>
                    <p className="text-xs text-[#4f5963] mt-0.5 leading-relaxed">
                      {desc}
                    </p>
                  </div>
                  <div className="flex items-center gap-1 font-mono-num text-xs font-bold text-[#b45309] shrink-0">
                    <Coins className="w-3.5 h-3.5 text-[#d97706]" />
                    <span>+{mission.rewardGold}</span>
                  </div>
                </div>

                <div className="mt-3 flex items-center justify-between gap-3">
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center justify-between text-[11px] font-mono-num mb-1">
                      <span className="text-[#4f5963] font-semibold">
                        {t.dailyProgressLabel}
                      </span>
                      <span className="font-bold text-[#1f2429]">
                        {progress}/{mission.target}
                      </span>
                    </div>
                    <div className="h-2 w-full bg-[#dcdcd2] rounded-sm overflow-hidden border border-[#1f2429]/45">
                      <div
                        className={`h-full transition-[width] duration-200 ${
                          mission.claimed
                            ? 'bg-[#059669]'
                            : readyToClaim
                              ? 'bg-[#f59e0b]'
                              : 'bg-[#2563eb]'
                        }`}
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                  </div>

                  {mission.claimed ? (
                    <span className="min-h-[38px] px-3 rounded-lg border border-[#059669]/40 bg-[#ecfdf5] text-[#047857] text-xs font-bold flex items-center gap-1.5 whitespace-nowrap shrink-0">
                      <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
                      {t.dailyClaimedBtn}
                    </span>
                  ) : readyToClaim ? (
                    <button
                      type="button"
                      onClick={() => onClaimMission(mission.id)}
                      className="btn-ink-primary min-h-[40px] px-3.5 rounded-lg text-xs font-bold flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer"
                    >
                      <Coins className="w-3.5 h-3.5 shrink-0" />
                      {t.dailyClaimBtn} +{mission.rewardGold}
                    </button>
                  ) : (
                    <span className="min-h-[38px] px-3 rounded-lg border border-[#1f2429]/20 bg-[#ecebe3] text-[#64748b] text-xs font-bold flex items-center whitespace-nowrap shrink-0">
                      {t.dailyInProgressTag}
                    </span>
                  )}
                </div>
              </div>
            );
          })}
        </div>

        <div className="px-4 sm:px-6 py-3.5 border-t border-[#1f2429]/20 bg-[#ecebe3] flex items-center justify-between gap-3">
          <p className="text-[11px] sm:text-xs text-[#4f5963] leading-snug">
            {t.dailyFooterHint}
          </p>
          <button
            type="button"
            onClick={onClose}
            className="btn-ink-paper min-h-[44px] px-5 rounded-xl sm:rounded-lg text-sm font-bold whitespace-nowrap shrink-0 cursor-pointer"
          >
            {t.close}
          </button>
        </div>
      </div>
    </div>
  );
}
