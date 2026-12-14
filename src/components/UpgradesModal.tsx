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
  Lock,
  RotateCcw,
} from 'lucide-react';
import { I18N } from '../game/i18n';
import {
  getClearedSectorCount,
  getUpgradeRestrictionStatus,
  getWeaponUpgradePointsUsed,
} from '../game/storage';
import {
  Language,
  MAX_WEAPON_UPGRADE_POINTS,
  OfflineSaveData,
  UPGRADE_DEFS,
  UpgradeDefinition,
  UpgradeKey,
} from '../game/types';

interface UpgradesModalProps {
  save: OfflineSaveData;
  language: Language;
  onPurchaseUpgrade: (key: UpgradeKey) => void;
  onResetWeaponUpgrades?: () => void;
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
  onResetWeaponUpgrades,
  onClose,
}: UpgradesModalProps) {
  const t = I18N[language];
  const gold = save.profile.gold ?? 0;
  const armyDefs = UPGRADE_DEFS.filter((d) => d.category === 'army');
  const weaponDefs = UPGRADE_DEFS.filter((d) => d.category === 'weapon');
  const totalLevels = UPGRADE_DEFS.reduce(
    (sum, d) => sum + Math.min(d.maxLevel, save.profile.upgrades[d.key] ?? 0),
    0
  );
  const maxTotalLevels =
    armyDefs.reduce((a, d) => a + d.maxLevel, 0) + MAX_WEAPON_UPGRADE_POINTS;
  const weaponUsed = getWeaponUpgradePointsUsed(save.profile.upgrades);
  const clearedSectors = getClearedSectorCount(save);

  const renderUpgradeCard = (def: UpgradeDefinition) => {
    const Icon = UPGRADE_ICON[def.key];
    const level = Math.min(def.maxLevel, save.profile.upgrades[def.key] ?? 0);
    const isMax = level >= def.maxLevel;
    const nextCost = isMax ? 0 : def.costs[level];
    const status = getUpgradeRestrictionStatus(save, def.key);
    const canPurchase = status.allowed;
    const currentBonus = level * def.bonusPerLevel;
    const nextBonus = (level + 1) * def.bonusPerLevel;
    const name = language === 'vi' ? def.nameVi : def.nameEn;
    const desc = language === 'vi' ? def.descVi : def.descEn;
    const prefix = def.key === 'discount' ? '-' : '+';
    const isWeapon = def.category === 'weapon';

    const lockMessage =
      status.reason === 'sector_gate'
        ? t.weaponLockSectorHint
            .replace('{req}', String(status.requiredClears))
            .replace('{cur}', String(status.clearedCount))
        : status.reason === 'weapon_quota'
          ? t.weaponCapReached
          : null;

    return (
      <div
        key={def.key}
        className={`border-[1.5px] border-[#1f2429] shadow-[2px_2px_0_rgba(31,36,41,0.78)] sm:shadow-[3px_3px_0_rgba(31,36,41,0.78)] rounded-xl sm:rounded-lg p-3.5 sm:p-4 flex flex-col justify-between gap-3 sm:gap-4 ${
          isWeapon ? 'bg-[#faf7f0]' : 'bg-[#f7f6f0]'
        }`}
      >
        <div>
          <div className="flex items-start justify-between gap-3">
            <div className="flex items-center gap-3 min-w-0">
              <div className="w-10 h-10 rounded-lg bg-[#ecebe3] border-[1.5px] border-[#1f2429] flex items-center justify-center shrink-0">
                <Icon
                  className={`w-5 h-5 ${isWeapon ? 'text-[#b45309]' : 'text-[#2563eb]'}`}
                />
              </div>
              <div className="min-w-0">
                <h3 className="text-sm font-bold text-[#1f2429] leading-tight truncate">
                  {name}
                </h3>
                <div className="mt-0.5 text-xs font-mono-num text-[#4f5963]">
                  {t.levelLabel}{' '}
                  <strong className="text-[#1f2429]">
                    {level}/{def.maxLevel}
                  </strong>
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

          <div
            className={`mt-3 grid gap-1.5 ${
              def.maxLevel === 3 ? 'grid-cols-3' : 'grid-cols-5'
            }`}
          >
            {Array.from({ length: def.maxLevel }).map((_, idx) => (
              <div
                key={idx}
                className={`h-2 rounded-sm border border-[#1f2429]/50 transition-colors ${
                  idx < level
                    ? isWeapon
                      ? 'bg-[#d97706]'
                      : 'bg-[#2563eb]'
                    : 'bg-[#e0e1d8]'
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
          ) : lockMessage ? (
            <div className="w-full min-h-[44px] px-3 rounded-lg bg-[#e8e5dc] border-[1.5px] border-[#1f2429]/30 text-[#5c6670] text-xs font-bold flex items-center justify-center gap-1.5 text-center">
              <Lock className="w-3.5 h-3.5 shrink-0 text-[#b45309]" />
              <span className="truncate">{lockMessage}</span>
            </div>
          ) : (
            <button
              type="button"
              disabled={!canPurchase}
              onClick={() => onPurchaseUpgrade(def.key)}
              className={`w-full min-h-[44px] px-4 rounded-lg text-sm font-bold flex items-center justify-between transition-all ${
                canPurchase
                  ? 'btn-ink-primary cursor-pointer'
                  : 'bg-[#e6e7df] border-[1.5px] border-[#1f2429]/30 text-[#808a94] cursor-not-allowed'
              }`}
            >
              <span>{t.upgradeBtn}</span>
              <span className="font-mono-num flex items-center gap-1.5">
                <Coins
                  className={`w-3.5 h-3.5 ${
                    canPurchase ? 'text-[#fde047]' : 'text-[#8c959e]'
                  }`}
                />
                {nextCost}
              </span>
            </button>
          )}
        </div>
      </div>
    );
  };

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
              <span aria-hidden="true">·</span>
              <span className="font-mono-num font-bold text-[#b45309]">
                {t.sectorCleared}: {clearedSectors}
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
        <div className="flex-1 overflow-y-auto war-scroll p-3 sm:p-6 space-y-6">
          {/* Army & Building Upgrades */}
          <section>
            <div className="mb-3 flex items-center justify-between gap-2 text-xs font-bold uppercase tracking-wider text-[#4f5963]">
              <span>{t.buildingsSectionTitle}</span>
              <span className="font-mono-num text-[#1f2429]">{armyDefs.length}</span>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 sm:gap-4">
              {armyDefs.map(renderUpgradeCard)}
            </div>
          </section>

          {/* Restricted Tactical Weapon Tech Section */}
          <section className="pt-4 border-t border-[#1f2429]/15">
            <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-[#92400e]">
                <Lock className="w-3.5 h-3.5 shrink-0" />
                <span>{t.weaponSectionRestrictedTitle}</span>
              </div>

              <div className="flex items-center gap-2">
                <span className="font-mono-num text-xs font-bold text-[#1f2429] bg-[#f8f7f2] border border-[#1f2429]/45 px-2.5 py-1 rounded-md">
                  {t.weaponQuotaLabel}: {weaponUsed}/{MAX_WEAPON_UPGRADE_POINTS}
                </span>
                {onResetWeaponUpgrades && weaponUsed > 0 && (
                  <button
                    type="button"
                    onClick={onResetWeaponUpgrades}
                    className="btn-ink-paper min-h-[34px] px-2.5 rounded-lg text-[11px] font-bold flex items-center gap-1.5 text-[#1f2429] cursor-pointer"
                  >
                    <RotateCcw className="w-3.5 h-3.5 text-[#b45309]" />
                    <span>{t.weaponResetBtn}</span>
                  </button>
                )}
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 sm:gap-4">
              {weaponDefs.map(renderUpgradeCard)}
            </div>
          </section>
        </div>
      </div>
    </div>
  );
}
