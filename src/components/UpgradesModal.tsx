import {
  X,
  Coins,
  Zap,
  Users,
  Shield,
  Home,
  ArrowUpCircle,
  Hammer,
  Check,
  Crosshair,
  Bomb,
  Radio,
} from 'lucide-react';
import { I18N } from '../game/i18n';
import {
  Language,
  OfflineSaveData,
  UPGRADE_DEFS,
  UpgradeKey,
} from '../game/types';

interface UpgradesModalProps {
  save: OfflineSaveData;
  language: Language;
  onPurchaseUpgrade: (key: UpgradeKey) => void;
  onClose: () => void;
}

const UPGRADE_ICON: Record<UpgradeKey, typeof Zap> = {
  speed: Zap,
  production: Users,
  garrison: Home,
  armor: Shield,
  capacity: ArrowUpCircle,
  discount: Hammer,
  artillery: Crosshair,
  weapons: Bomb,
  laserTech: Radio,
};

export function UpgradesModal({
  save,
  language,
  onPurchaseUpgrade,
  onClose,
}: UpgradesModalProps) {
  const t = I18N[language];
  const gold = save.profile.gold ?? 0;
  const totalLevels = Object.values(save.profile.upgrades).reduce((a, b) => a + b, 0);
  const maxTotalLevels = UPGRADE_DEFS.reduce((a, d) => a + d.maxLevel, 0);

  return (
    <div className="fixed inset-0 z-30 flex items-end sm:items-center justify-center bg-[#1f2429]/55 modal-backdrop-safe">
      <div
        role="dialog"
        aria-modal="true"
        aria-label={t.upgradesTitle}
        className="surface-panel w-full max-w-4xl max-h-full sm:max-h-[90dvh] flex flex-col rounded-2xl sm:rounded-xl overflow-hidden"
      >
        {/* Header */}
        <div className="flex items-center justify-between gap-2.5 sm:gap-4 px-4 sm:px-6 py-3 sm:py-4 border-b border-[#1f2429]/20 bg-[#ecebe3]">
          <div className="min-w-0">
            <h2 className="font-display text-xl sm:text-3xl font-bold text-[#1f2429] tracking-tight truncate">
              {t.upgradesTitle}
            </h2>
            <div className="mt-0.5 sm:mt-1 flex flex-wrap items-center gap-x-2.5 gap-y-0.5 text-[11px] sm:text-xs text-[#4f5963]">
              <span className="hidden sm:inline">{t.upgradesSubtitle}</span>
              <span className="hidden sm:inline" aria-hidden="true">·</span>
              <span className="font-mono-num font-bold text-[#1f2429]">
                {totalLevels}/{maxTotalLevels} {t.levelLabel}
              </span>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <div className="bg-[#f8f7f2] border-[1.5px] border-[#1f2429] rounded-xl sm:rounded-lg px-2.5 sm:px-3.5 h-10 sm:h-11 flex items-center gap-1.5 sm:gap-2 shadow-[2px_2px_0_rgba(31,36,41,0.75)]">
              <Coins className="w-4 h-4 text-[#d97706] shrink-0" />
              <span className="font-mono-num text-sm sm:text-base font-bold text-[#b45309]">
                {gold.toLocaleString()}
              </span>
              <span className="text-xs font-semibold text-[#525c66] hidden sm:inline">
                {t.goldLabel}
              </span>
            </div>

            <button
              type="button"
              onClick={onClose}
              aria-label={t.close}
              className="btn-ink-paper min-h-[40px] min-w-[40px] sm:min-h-[44px] sm:min-w-[44px] flex items-center justify-center rounded-xl sm:rounded-lg text-[#1f2429] transition-all shrink-0 cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Upgrades Grid */}
        <div className="flex-1 overflow-y-auto war-scroll p-3 sm:p-6">
          <div className="mb-3 flex items-center justify-between gap-2 text-xs font-bold uppercase tracking-wider text-[#4f5963]">
            <span>{t.buildingsSectionTitle}</span>
            <span className="font-mono-num text-[#1f2429]">{UPGRADE_DEFS.length}</span>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 sm:gap-4">
            {UPGRADE_DEFS.map((def) => {
              const Icon = UPGRADE_ICON[def.key];
              const level = save.profile.upgrades[def.key] ?? 0;
              const isMax = level >= def.maxLevel;
              const nextCost = isMax ? 0 : def.costs[level];
              const canAfford = !isMax && gold >= nextCost;
              const currentBonus = level * def.bonusPerLevel;
              const nextBonus = (level + 1) * def.bonusPerLevel;
              const name = language === 'vi' ? def.nameVi : def.nameEn;
              const desc = language === 'vi' ? def.descVi : def.descEn;
              const prefix = def.key === 'discount' ? '-' : '+';

              return (
                <div
                  key={def.key}
                  className="bg-[#f7f6f0] border-[1.5px] border-[#1f2429] shadow-[2px_2px_0_rgba(31,36,41,0.78)] sm:shadow-[3px_3px_0_rgba(31,36,41,0.78)] rounded-xl sm:rounded-lg p-3.5 sm:p-4 flex flex-col justify-between gap-3 sm:gap-4"
                >
                  <div>
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex items-center gap-3 min-w-0">
                        <div className="w-10 h-10 rounded-lg bg-[#ecebe3] border-[1.5px] border-[#1f2429] flex items-center justify-center shrink-0">
                          <Icon className="w-5 h-5 text-[#2563eb]" />
                        </div>
                        <div className="min-w-0">
                          <h3 className="text-sm font-bold text-[#1f2429] leading-tight truncate">
                            {name}
                          </h3>
                          <div className="mt-0.5 text-xs font-mono-num text-[#4f5963]">
                            {t.levelLabel} <strong className="text-[#1f2429]">{level}/{def.maxLevel}</strong>
                            <span className="text-[#8a939c] mx-1.5">·</span>
                            <span className="text-[#047857] font-bold">
                              {prefix}
                              {currentBonus}
                              {def.unitSuffix}
                            </span>
                            {!isMax && (
                              <span className="text-[#525c66]">
                                {' '}
                                → {prefix}
                                {nextBonus}
                                {def.unitSuffix}
                              </span>
                            )}
                          </div>
                        </div>
                      </div>
                    </div>

                    <p className="mt-2.5 text-xs text-[#4f5963] leading-relaxed">{desc}</p>

                    {/* 5-segment architectural progress bar */}
                    <div className="mt-3 grid grid-cols-5 gap-1.5">
                      {Array.from({ length: def.maxLevel }).map((_, idx) => (
                        <div
                          key={idx}
                          className={`h-2 rounded-sm border border-[#1f2429]/50 transition-colors ${
                            idx < level ? 'bg-[#2563eb]' : 'bg-[#e0e1d8]'
                          }`}
                        />
                      ))}
                    </div>
                  </div>

                  <div className="pt-2.5 border-t border-[#1f2429]/15 flex items-center justify-between gap-3">
                    {isMax ? (
                      <div className="w-full min-h-[44px] rounded-lg bg-[#e6f4ee] border-[1.5px] border-[#059669] text-[#047857] text-xs font-bold flex items-center justify-center gap-1.5">
                        <Check className="w-4 h-4" />
                        {t.maxLevel}
                      </div>
                    ) : (
                      <button
                        type="button"
                        disabled={!canAfford}
                        onClick={() => onPurchaseUpgrade(def.key)}
                        className={`w-full min-h-[44px] px-4 rounded-lg text-sm font-bold flex items-center justify-between transition-all ${
                          canAfford
                            ? 'btn-ink-primary cursor-pointer'
                            : 'bg-[#e6e7df] border-[1.5px] border-[#1f2429]/30 text-[#808a94] cursor-not-allowed'
                        }`}
                      >
                        <span>{t.upgradeBtn}</span>
                        <span className="font-mono-num flex items-center gap-1.5">
                          <Coins
                            className={`w-3.5 h-3.5 ${
                              canAfford ? 'text-[#fde047]' : 'text-[#8c959e]'
                            }`}
                          />
                          {nextCost}
                        </span>
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}
