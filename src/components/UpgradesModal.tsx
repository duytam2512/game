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
    <div className="fixed inset-0 z-30 flex items-center justify-center bg-[#060b12]/80 p-3 sm:p-6">
      <div
        role="dialog"
        aria-modal="true"
        aria-label={t.upgradesTitle}
        className="surface-panel w-full max-w-4xl max-h-[90vh] flex flex-col rounded-2xl overflow-hidden"
      >
        {/* Header */}
        <div className="flex items-center justify-between gap-4 px-5 sm:px-6 py-4 border-b border-[#25384f]">
          <div className="min-w-0">
            <h2 className="font-display text-2xl sm:text-3xl font-bold text-white tracking-tight">
              {t.upgradesTitle}
            </h2>
            <div className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-0.5 text-xs text-[#9ab0c7]">
              <span>{t.upgradesSubtitle}</span>
              <span aria-hidden="true">·</span>
              <span className="font-mono-num text-[#e6f0fa]">
                {totalLevels}/{maxTotalLevels} {t.levelLabel}
              </span>
            </div>
          </div>

          <div className="flex items-center gap-3 shrink-0">
            <div className="bg-[#1b2738] border border-[#f59e0b]/45 rounded-xl px-3.5 h-11 flex items-center gap-2">
              <Coins className="w-4 h-4 text-[#fbbf24] shrink-0" />
              <span className="font-mono-num text-base font-bold text-[#fde68a]">
                {gold.toLocaleString()}
              </span>
              <span className="text-xs text-[#d6b66f] hidden sm:inline">{t.goldLabel}</span>
            </div>

            <button
              type="button"
              onClick={onClose}
              aria-label={t.close}
              className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-xl bg-[#19283b] hover:bg-[#233750] border border-[#2e445f] text-[#b4c8dc] hover:text-white transition-colors shrink-0 cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Upgrades Grid */}
        <div className="flex-1 overflow-y-auto war-scroll p-4 sm:p-6">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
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
                  className="bg-[#162334] border border-[#273c55] rounded-xl p-4 flex flex-col justify-between gap-4"
                >
                  <div>
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex items-center gap-3 min-w-0">
                        <div className="w-10 h-10 rounded-xl bg-[#1d3149] border border-[#325175] flex items-center justify-center shrink-0">
                          <Icon className="w-5 h-5 text-[#60a5fa]" />
                        </div>
                        <div className="min-w-0">
                          <h3 className="text-sm font-bold text-white leading-tight truncate">
                            {name}
                          </h3>
                          <div className="mt-0.5 text-xs font-mono-num text-[#93c5fd]">
                            {t.levelLabel} {level}/{def.maxLevel}
                            <span className="text-[#56708c] mx-1.5">·</span>
                            <span className="text-[#6ee7b7]">
                              {prefix}
                              {currentBonus}
                              {def.unitSuffix}
                            </span>
                            {!isMax && (
                              <span className="text-[#9bb0c7]">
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

                    <p className="mt-2.5 text-xs text-[#9cb2c8] leading-relaxed">{desc}</p>

                    {/* 5-segment progress bar */}
                    <div className="mt-3 grid grid-cols-5 gap-1.5">
                      {Array.from({ length: def.maxLevel }).map((_, idx) => (
                        <div
                          key={idx}
                          className={`h-2 rounded-full transition-colors ${
                            idx < level ? 'bg-[#3b82f6]' : 'bg-[#0e1724] border border-[#24374f]'
                          }`}
                        />
                      ))}
                    </div>
                  </div>

                  <div className="pt-2 border-t border-[#22354c] flex items-center justify-between gap-3">
                    {isMax ? (
                      <div className="w-full min-h-[44px] rounded-xl bg-[#132924] border border-[#10b981]/40 text-[#6ee7b7] text-xs font-semibold flex items-center justify-center gap-1.5">
                        <Check className="w-4 h-4" />
                        {t.maxLevel}
                      </div>
                    ) : (
                      <button
                        type="button"
                        disabled={!canAfford}
                        onClick={() => onPurchaseUpgrade(def.key)}
                        className={`w-full min-h-[44px] px-4 rounded-xl text-sm font-semibold flex items-center justify-between transition-all ${
                          canAfford
                            ? 'bg-gradient-to-b from-[#3b82f6] to-[#2563eb] hover:from-[#4f91ff] hover:to-[#2b6df0] border border-[#93c5fd]/30 text-white shadow-[0_6px_16px_rgba(37,99,235,0.3)] cursor-pointer'
                            : 'bg-[#121d2b] border border-[#22354c] text-[#60768d] cursor-not-allowed'
                        }`}
                      >
                        <span>{t.upgradeBtn}</span>
                        <span className="font-mono-num flex items-center gap-1.5">
                          <Coins
                            className={`w-3.5 h-3.5 ${
                              canAfford ? 'text-[#fde047]' : 'text-[#5b6f84]'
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
