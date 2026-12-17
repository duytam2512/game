import { Zap, Shield, Flame, Plane, Check, X } from 'lucide-react';
import { I18N } from '../game/i18n';
import {
  COMMANDER_DOCTRINES,
  CommanderDoctrineId,
  Language,
} from '../game/types';

interface DoctrineModalProps {
  language: Language;
  activeDoctrine: CommanderDoctrineId;
  onSelectDoctrine: (id: CommanderDoctrineId) => void;
  onClose: () => void;
}

const DOCTRINE_ICON: Record<CommanderDoctrineId, typeof Zap> = {
  blitz: Zap,
  fortress: Shield,
  artillery: Flame,
  logistics: Plane,
};

export function DoctrineModal({
  language,
  activeDoctrine,
  onSelectDoctrine,
  onClose,
}: DoctrineModalProps) {
  const t = I18N[language];

  return (
    <div className="fixed inset-0 z-30 flex items-end sm:items-center justify-center bg-[#1f2429]/55 modal-backdrop-safe">
      <div
        role="dialog"
        aria-modal="true"
        aria-label={t.doctrineTitle}
        className="surface-panel w-full max-w-2xl max-h-full sm:max-h-[92dvh] flex flex-col rounded-2xl sm:rounded-xl overflow-hidden"
      >
        <div className="flex items-center justify-between gap-3 px-4 sm:px-6 py-3.5 sm:py-4 border-b border-[#1f2429]/20 bg-[#ecebe3]">
          <div className="min-w-0">
            <h2 className="font-display text-xl sm:text-2xl font-bold text-[#1f2429] tracking-tight truncate">
              {t.doctrineTitle}
            </h2>
            <p className="text-[11px] sm:text-xs text-[#4f5963] mt-0.5 sm:mt-1 line-clamp-2">
              {t.doctrineSubtitle}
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

        <div className="flex-1 overflow-y-auto war-scroll p-4 sm:p-6 grid grid-cols-1 sm:grid-cols-2 gap-3.5">
          {COMMANDER_DOCTRINES.map((doc) => {
            const Icon = DOCTRINE_ICON[doc.id];
            const selected = activeDoctrine === doc.id;
            const name = language === 'vi' ? doc.nameVi : doc.nameEn;
            const summary = language === 'vi' ? doc.summaryVi : doc.summaryEn;
            const perks = language === 'vi' ? doc.perksVi : doc.perksEn;

            return (
              <button
                key={doc.id}
                type="button"
                onClick={() => onSelectDoctrine(doc.id)}
                aria-pressed={selected}
                className={`text-left rounded-xl p-4 border-[1.5px] flex flex-col justify-between gap-3 transition-all cursor-pointer touch-manipulation ${
                  selected
                    ? 'bg-[#fcfbf7] border-[#1f2429] shadow-[3px_3px_0_#1f2429] ring-2 ring-[#2563eb]'
                    : 'bg-[#f7f6f0] border-[#1f2429]/45 hover:border-[#1f2429] hover:bg-[#fcfbf7]'
                }`}
              >
                <div>
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex items-center gap-2.5 min-w-0">
                      <div
                        className="w-9 h-9 rounded-lg border-[1.5px] border-[#1f2429] flex items-center justify-center shrink-0"
                        style={{ backgroundColor: `${doc.accent}18` }}
                      >
                        <Icon className="w-4.5 h-4.5" style={{ color: doc.accent }} />
                      </div>
                      <div className="min-w-0">
                        <div className="font-bold text-sm sm:text-[15px] text-[#1f2429] leading-tight">
                          {name}
                        </div>
                        <div className="text-[11px] font-bold uppercase tracking-wider mt-0.5" style={{ color: doc.accent }}>
                          {selected ? t.doctrineActiveTag : t.doctrineSelectAction}
                        </div>
                      </div>
                    </div>

                    {selected && (
                      <span className="w-6 h-6 rounded-md bg-[#2563eb] text-white border border-[#1f2429] flex items-center justify-center shrink-0">
                        <Check className="w-3.5 h-3.5" />
                      </span>
                    )}
                  </div>

                  <p className="text-xs text-[#4f5963] mt-2.5 leading-relaxed">
                    {summary}
                  </p>
                </div>

                <ul className="pt-2.5 border-t border-[#1f2429]/12 space-y-1.5 text-[11px] sm:text-xs text-[#1f2429]">
                  {perks.map((perk) => (
                    <li key={perk} className="flex items-start gap-1.5 leading-snug">
                      <span
                        className="mt-1.5 w-1.5 h-1.5 rounded-xs shrink-0"
                        style={{ backgroundColor: doc.accent }}
                        aria-hidden="true"
                      />
                      <span>{perk}</span>
                    </li>
                  ))}
                </ul>
              </button>
            );
          })}
        </div>

        <div className="px-4 sm:px-6 py-3.5 border-t border-[#1f2429]/20 bg-[#ecebe3] flex items-center justify-between gap-3">
          <p className="text-[11px] sm:text-xs text-[#4f5963] leading-snug">
            {t.doctrineFooterHint}
          </p>
          <button
            type="button"
            onClick={onClose}
            className="btn-ink-primary min-h-[44px] px-5 rounded-xl sm:rounded-lg text-sm font-bold whitespace-nowrap shrink-0 cursor-pointer"
          >
            {t.close}
          </button>
        </div>
      </div>
    </div>
  );
}
