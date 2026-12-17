import { useState } from 'react';
import {
  X,
  Swords,
  Waves,
  Mountain,
  Zap,
  Package,
  Shuffle,
  Globe,
  Compass,
  Building2,
  Anchor,
  Sparkles,
  CircleDot,
} from 'lucide-react';
import { I18N } from '../game/i18n';
import {
  COMMANDER_DOCTRINES,
  CommanderDoctrineId,
  Difficulty,
  Language,
  MapSize,
  MapStyle,
  SkirmishConfig,
  SkirmishTerrainPreset,
} from '../game/types';

interface SkirmishModalProps {
  language: Language;
  initialConfig: SkirmishConfig;
  activeDoctrine: CommanderDoctrineId;
  onSelectDoctrine: (id: CommanderDoctrineId) => void;
  onStartSkirmish: (config: SkirmishConfig) => void;
  onClose: () => void;
}

export function SkirmishModal({
  language,
  initialConfig,
  activeDoctrine,
  onSelectDoctrine,
  onStartSkirmish,
  onClose,
}: SkirmishModalProps) {
  const t = I18N[language];
  const [config, setConfig] = useState<SkirmishConfig>(() => ({
    ...initialConfig,
    terrainPreset:
      initialConfig.terrainPreset ?? (initialConfig.hasRiver ? 'river' : 'tactical'),
    startingEnergy: initialConfig.startingEnergy ?? 'standard',
    enableCrates: initialConfig.enableCrates ?? true,
  }));
  const activePreset: SkirmishTerrainPreset =
    config.terrainPreset ?? (config.hasRiver ? 'river' : 'plains');
  const startingEnergy = config.startingEnergy ?? 'standard';
  const enableCrates = config.enableCrates ?? true;

  return (
    <div className="fixed inset-0 z-30 flex items-end sm:items-center justify-center bg-[#1f2429]/55 modal-backdrop-safe">
      <div
        role="dialog"
        aria-modal="true"
        aria-label={t.skirmishTitle}
        className="surface-panel w-full max-w-lg max-h-full sm:max-h-[92dvh] flex flex-col rounded-2xl sm:rounded-xl overflow-hidden"
      >
        <div className="flex items-center justify-between gap-3 px-4 sm:px-6 py-3.5 sm:py-4 border-b border-[#1f2429]/20 bg-[#ecebe3]">
          <div className="min-w-0">
            <h2 className="font-display text-xl sm:text-2xl font-bold text-[#1f2429] tracking-tight truncate">
              {t.skirmishTitle}
            </h2>
            <p className="text-[11px] sm:text-xs text-[#4f5963] mt-0.5 sm:mt-1 line-clamp-2">{t.skirmishSubtitle}</p>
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

        <div className="flex-1 overflow-y-auto war-scroll p-4 sm:p-6 space-y-4 sm:space-y-5">
          {/* Factions */}
          <div>
            <label className="block text-xs font-bold text-[#1f2429] mb-2">
              {t.factions}
            </label>
            <div className="grid grid-cols-3 gap-2">
              {([2, 3, 4] as const).map((count) => (
                <button
                  key={count}
                  type="button"
                  onClick={() => setConfig((c) => ({ ...c, factionsCount: count }))}
                  className={`min-h-[44px] rounded-xl sm:rounded-lg text-sm font-mono-num font-bold border-[1.5px] transition-all whitespace-nowrap cursor-pointer ${
                    config.factionsCount === count
                      ? 'bg-[#1f2429] border-[#1f2429] text-[#f5f4ee] shadow-[2px_2px_0_#2563eb]'
                      : 'bg-[#f7f6f0] border-[#1f2429]/45 text-[#4b5560] hover:text-[#1f2429] hover:border-[#1f2429]'
                  }`}
                >
                  {count === 2 ? '1v1' : count === 3 ? '1v1v1' : '4-Way'}
                </button>
              ))}
            </div>
          </div>

          {/* Map Size */}
          <div>
            <label className="block text-xs font-bold text-[#1f2429] mb-2">
              {t.mapSize}
            </label>
            <div className="grid grid-cols-3 gap-2">
              {(['small', 'medium', 'large'] as MapSize[]).map((size) => (
                <button
                  key={size}
                  type="button"
                  onClick={() => setConfig((c) => ({ ...c, mapSize: size }))}
                  className={`min-h-[44px] px-1.5 sm:px-2 rounded-xl sm:rounded-lg text-[11px] sm:text-xs font-bold border-[1.5px] transition-all truncate cursor-pointer ${
                    config.mapSize === size
                      ? 'bg-[#1f2429] border-[#1f2429] text-[#f5f4ee] shadow-[2px_2px_0_#2563eb]'
                      : 'bg-[#f7f6f0] border-[#1f2429]/45 text-[#4b5560] hover:text-[#1f2429] hover:border-[#1f2429]'
                  }`}
                >
                  {t.mapSizes[size]}
                </button>
              ))}
            </div>
          </div>

          {/* Difficulty */}
          <div>
            <label className="block text-xs font-bold text-[#1f2429] mb-2">
              {t.difficulty}
            </label>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
              {(['easy', 'normal', 'hard', 'grandmaster'] as Difficulty[]).map((diff) => (
                <button
                  key={diff}
                  type="button"
                  onClick={() => setConfig((c) => ({ ...c, difficulty: diff }))}
                  className={`min-h-[44px] px-2 rounded-lg text-xs font-bold border-[1.5px] transition-all whitespace-nowrap cursor-pointer ${
                    config.difficulty === diff
                      ? 'bg-[#1f2429] border-[#1f2429] text-[#f5f4ee] shadow-[2px_2px_0_#2563eb]'
                      : 'bg-[#f7f6f0] border-[#1f2429]/45 text-[#4b5560] hover:text-[#1f2429] hover:border-[#1f2429]'
                  }`}
                >
                  {t.difficulties[diff]}
                </button>
              ))}
            </div>
          </div>

          {/* Arena Style */}
          <div>
            <label className="block text-xs font-bold text-[#1f2429] mb-2">
              {t.mapStyle}
            </label>
            <div className="grid grid-cols-3 gap-2">
              {(['balanced', 'fortress', 'blitz'] as MapStyle[]).map((style) => (
                <button
                  key={style}
                  type="button"
                  onClick={() => setConfig((c) => ({ ...c, mapStyle: style }))}
                  className={`min-h-[44px] px-2 rounded-lg text-xs font-bold border-[1.5px] transition-all whitespace-nowrap cursor-pointer ${
                    config.mapStyle === style
                      ? 'bg-[#1f2429] border-[#1f2429] text-[#f5f4ee] shadow-[2px_2px_0_#2563eb]'
                      : 'bg-[#f7f6f0] border-[#1f2429]/45 text-[#4b5560] hover:text-[#1f2429] hover:border-[#1f2429]'
                  }`}
                >
                  {t.mapStyles[style]}
                </button>
              ))}
            </div>
          </div>

          {/* Battlefield Terrain Preset */}
          <div>
            <label className="block text-xs font-bold text-[#1f2429] mb-2">
              {t.skirmishTerrainLabel}
            </label>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
              {(
                [
                  'auto_flex',
                  'urban',
                  'sea',
                  'archipelago',
                  'river',
                  'tactical',
                  'space',
                  'planet',
                  'all',
                  'plains',
                ] as SkirmishTerrainPreset[]
              ).map((preset) => {
                const selected = activePreset === preset;
                const isWaterLike =
                  preset === 'river' ||
                  preset === 'all' ||
                  preset === 'archipelago' ||
                  preset === 'sea' ||
                  preset === 'urban' ||
                  preset === 'space' ||
                  preset === 'planet';
                const selectedStyle =
                  preset === 'auto_flex'
                    ? 'bg-[#b45309] border-[#1f2429] text-white shadow-[2px_2px_0_#1f2429]'
                    : preset === 'space'
                      ? 'bg-[#0f172a] border-[#1f2429] text-[#e0f2fe] shadow-[2px_2px_0_#0284c7]'
                      : preset === 'planet'
                        ? 'bg-[#9a3412] border-[#1f2429] text-[#fff7ed] shadow-[2px_2px_0_#1f2429]'
                        : preset === 'urban'
                          ? 'bg-[#334155] border-[#1f2429] text-white shadow-[2px_2px_0_#1f2429]'
                          : isWaterLike
                            ? 'bg-[#2563eb] border-[#1f2429] text-white shadow-[2px_2px_0_#1f2429]'
                            : 'bg-[#1f2429] border-[#1f2429] text-[#f5f4ee] shadow-[2px_2px_0_#2563eb]';
                return (
                  <button
                    key={preset}
                    type="button"
                    onClick={() =>
                      setConfig((c) => ({
                        ...c,
                        terrainPreset: preset,
                        hasRiver: isWaterLike,
                      }))
                    }
                    className={`min-h-[44px] px-2.5 rounded-lg text-[11px] font-bold border-[1.5px] flex items-center justify-center gap-1.5 transition-all cursor-pointer ${
                      selected
                        ? selectedStyle
                        : 'bg-[#f7f6f0] border-[#1f2429]/45 text-[#4b5560] hover:text-[#1f2429] hover:border-[#1f2429]'
                    }`}
                  >
                    {preset === 'auto_flex' ? (
                      <Shuffle className="w-3.5 h-3.5 shrink-0" />
                    ) : preset === 'urban' ? (
                      <Building2 className="w-3.5 h-3.5 shrink-0" />
                    ) : preset === 'sea' ? (
                      <Anchor className="w-3.5 h-3.5 shrink-0" />
                    ) : preset === 'archipelago' ? (
                      <Globe className="w-3.5 h-3.5 shrink-0" />
                    ) : preset === 'river' ? (
                      <Waves className="w-3.5 h-3.5 shrink-0" />
                    ) : preset === 'space' ? (
                      <Sparkles className="w-3.5 h-3.5 shrink-0" />
                    ) : preset === 'planet' ? (
                      <CircleDot className="w-3.5 h-3.5 shrink-0" />
                    ) : preset === 'all' ? (
                      <Compass className="w-3.5 h-3.5 shrink-0" />
                    ) : preset === 'tactical' ? (
                      <Mountain className="w-3.5 h-3.5 shrink-0" />
                    ) : null}
                    <span className="truncate">{t.skirmishTerrains[preset]}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Starting Energy & Battlefield Supply Drops */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            <div>
              <label className="block text-xs font-bold text-[#1f2429] mb-2">
                {t.skirmishEnergyLabel}
              </label>
              <div className="grid grid-cols-2 gap-1.5">
                {(['standard', 'high'] as const).map((tier) => (
                  <button
                    key={tier}
                    type="button"
                    onClick={() => setConfig((c) => ({ ...c, startingEnergy: tier }))}
                    className={`min-h-[42px] px-2 rounded-lg text-[11px] font-bold border-[1.5px] flex items-center justify-center gap-1 transition-all cursor-pointer ${
                      startingEnergy === tier
                        ? 'bg-[#1f2429] border-[#1f2429] text-[#f5f4ee] shadow-[2px_2px_0_#f59e0b]'
                        : 'bg-[#f7f6f0] border-[#1f2429]/45 text-[#4b5560] hover:text-[#1f2429] hover:border-[#1f2429]'
                    }`}
                  >
                    <Zap className="w-3.5 h-3.5 text-[#f59e0b] shrink-0" />
                    <span className="truncate">
                      {tier === 'high' ? t.skirmishEnergyHigh : t.skirmishEnergyStandard}
                    </span>
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold text-[#1f2429] mb-2">
                {t.skirmishCratesLabel}
              </label>
              <div className="grid grid-cols-2 gap-1.5">
                {([true, false] as const).map((enabled) => (
                  <button
                    key={String(enabled)}
                    type="button"
                    onClick={() => setConfig((c) => ({ ...c, enableCrates: enabled }))}
                    className={`min-h-[42px] px-2 rounded-lg text-[11px] font-bold border-[1.5px] flex items-center justify-center gap-1 transition-all cursor-pointer ${
                      enableCrates === enabled
                        ? enabled
                          ? 'bg-[#2563eb] border-[#1f2429] text-white shadow-[2px_2px_0_#1f2429]'
                          : 'bg-[#1f2429] border-[#1f2429] text-[#f5f4ee]'
                        : 'bg-[#f7f6f0] border-[#1f2429]/45 text-[#4b5560] hover:text-[#1f2429] hover:border-[#1f2429]'
                    }`}
                  >
                    {enabled && <Package className="w-3.5 h-3.5 shrink-0" />}
                    <span className="truncate">{enabled ? t.cratesOn : t.cratesOff}</span>
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* Commander Doctrine Quick Selector */}
          <div>
            <label className="block text-xs font-bold text-[#1f2429] mb-2">
              {t.doctrineLabelShort}
            </label>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-1.5">
              {COMMANDER_DOCTRINES.map((doc) => {
                const selected = activeDoctrine === doc.id;
                const label = language === 'vi' ? doc.shortVi : doc.shortEn;
                const desc = language === 'vi' ? doc.summaryVi : doc.summaryEn;
                return (
                  <button
                    key={doc.id}
                    type="button"
                    onClick={() => onSelectDoctrine(doc.id)}
                    title={desc}
                    className={`min-h-[42px] px-2 rounded-lg text-[11px] font-bold border-[1.5px] transition-all truncate cursor-pointer ${
                      selected
                        ? 'bg-[#1f2429] border-[#1f2429] text-[#f5f4ee]'
                        : 'bg-[#f7f6f0] border-[#1f2429]/45 text-[#4b5560] hover:text-[#1f2429] hover:border-[#1f2429]'
                    }`}
                    style={selected ? { boxShadow: `2px 2px 0 ${doc.accent}` } : undefined}
                  >
                    {label}
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        <div className="px-4 sm:px-6 py-3.5 sm:py-4 border-t border-[#1f2429]/20 bg-[#ecebe3] grid grid-cols-2 sm:flex items-center sm:justify-end gap-2.5 sm:gap-3">
          <button
            type="button"
            onClick={onClose}
            className="btn-ink-paper min-h-[46px] sm:min-h-[44px] px-4 rounded-xl sm:rounded-lg text-sm font-semibold whitespace-nowrap cursor-pointer transition-all flex items-center justify-center"
          >
            {t.cancel}
          </button>
          <button
            type="button"
            onClick={() => onStartSkirmish(config)}
            className="btn-ink-primary min-h-[46px] sm:min-h-[44px] px-4 sm:px-5 rounded-xl sm:rounded-lg text-sm font-bold flex items-center justify-center gap-2 whitespace-nowrap cursor-pointer transition-all"
          >
            <Swords className="w-4 h-4" />
            {t.startMatch}
          </button>
        </div>
      </div>
    </div>
  );
}
