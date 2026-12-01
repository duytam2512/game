import { useState } from 'react';
import { X, Swords, Waves } from 'lucide-react';
import { I18N } from '../game/i18n';
import { Difficulty, Language, MapSize, MapStyle, SkirmishConfig } from '../game/types';

interface SkirmishModalProps {
  language: Language;
  initialConfig: SkirmishConfig;
  onStartSkirmish: (config: SkirmishConfig) => void;
  onClose: () => void;
}

export function SkirmishModal({
  language,
  initialConfig,
  onStartSkirmish,
  onClose,
}: SkirmishModalProps) {
  const t = I18N[language];
  const [config, setConfig] = useState<SkirmishConfig>(initialConfig);

  return (
    <div className="fixed inset-0 z-30 flex items-center justify-center bg-[#060b12]/80 p-3 sm:p-4">
      <div
        role="dialog"
        aria-modal="true"
        aria-label={t.skirmishTitle}
        className="surface-panel w-full max-w-lg max-h-[92vh] flex flex-col rounded-2xl overflow-hidden"
      >
        <div className="flex items-center justify-between gap-4 px-5 sm:px-6 py-4 border-b border-[#25384f]">
          <div>
            <h2 className="font-display text-2xl font-bold text-white tracking-tight">
              {t.skirmishTitle}
            </h2>
            <p className="text-xs text-[#9ab0c7] mt-1">{t.skirmishSubtitle}</p>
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

        <div className="flex-1 overflow-y-auto war-scroll p-5 sm:p-6 space-y-5">
          {/* Factions */}
          <div>
            <label className="block text-xs font-semibold text-[#c6d6e7] mb-2">
              {t.factions}
            </label>
            <div className="grid grid-cols-3 gap-2">
              {([2, 3, 4] as const).map((count) => (
                <button
                  key={count}
                  type="button"
                  onClick={() => setConfig((c) => ({ ...c, factionsCount: count }))}
                  className={`min-h-[44px] rounded-xl text-sm font-mono-num font-semibold border transition-colors whitespace-nowrap cursor-pointer ${
                    config.factionsCount === count
                      ? 'bg-[#2563eb] border-[#60a5fa] text-white shadow-sm'
                      : 'bg-[#162334] border-[#293f59] text-[#a5bad0] hover:text-white hover:border-[#3e5b7d]'
                  }`}
                >
                  {count === 2 ? '1v1' : count === 3 ? '1v1v1' : '4-Way'}
                </button>
              ))}
            </div>
          </div>

          {/* Map Size */}
          <div>
            <label className="block text-xs font-semibold text-[#c6d6e7] mb-2">
              {t.mapSize}
            </label>
            <div className="grid grid-cols-3 gap-2">
              {(['small', 'medium', 'large'] as MapSize[]).map((size) => (
                <button
                  key={size}
                  type="button"
                  onClick={() => setConfig((c) => ({ ...c, mapSize: size }))}
                  className={`min-h-[44px] px-2 rounded-xl text-xs font-semibold border transition-colors whitespace-nowrap cursor-pointer ${
                    config.mapSize === size
                      ? 'bg-[#2563eb] border-[#60a5fa] text-white shadow-sm'
                      : 'bg-[#162334] border-[#293f59] text-[#a5bad0] hover:text-white hover:border-[#3e5b7d]'
                  }`}
                >
                  {t.mapSizes[size]}
                </button>
              ))}
            </div>
          </div>

          {/* Difficulty */}
          <div>
            <label className="block text-xs font-semibold text-[#c6d6e7] mb-2">
              {t.difficulty}
            </label>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
              {(['easy', 'normal', 'hard', 'grandmaster'] as Difficulty[]).map((diff) => (
                <button
                  key={diff}
                  type="button"
                  onClick={() => setConfig((c) => ({ ...c, difficulty: diff }))}
                  className={`min-h-[44px] px-2 rounded-xl text-xs font-semibold border transition-colors whitespace-nowrap cursor-pointer ${
                    config.difficulty === diff
                      ? 'bg-[#2563eb] border-[#60a5fa] text-white shadow-sm'
                      : 'bg-[#162334] border-[#293f59] text-[#a5bad0] hover:text-white hover:border-[#3e5b7d]'
                  }`}
                >
                  {t.difficulties[diff]}
                </button>
              ))}
            </div>
          </div>

          {/* Arena Style */}
          <div>
            <label className="block text-xs font-semibold text-[#c6d6e7] mb-2">
              {t.mapStyle}
            </label>
            <div className="grid grid-cols-3 gap-2">
              {(['balanced', 'fortress', 'blitz'] as MapStyle[]).map((style) => (
                <button
                  key={style}
                  type="button"
                  onClick={() => setConfig((c) => ({ ...c, mapStyle: style }))}
                  className={`min-h-[44px] px-2 rounded-xl text-xs font-semibold border transition-colors whitespace-nowrap cursor-pointer ${
                    config.mapStyle === style
                      ? 'bg-[#2563eb] border-[#60a5fa] text-white shadow-sm'
                      : 'bg-[#162334] border-[#293f59] text-[#a5bad0] hover:text-white hover:border-[#3e5b7d]'
                  }`}
                >
                  {t.mapStyles[style]}
                </button>
              ))}
            </div>
          </div>

          {/* River & Bridges Toggle */}
          <div>
            <label className="block text-xs font-semibold text-[#c6d6e7] mb-2">
              {t.riverToggle}
            </label>
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => setConfig((c) => ({ ...c, hasRiver: false }))}
                className={`min-h-[44px] px-3 rounded-xl text-xs font-semibold border transition-colors whitespace-nowrap cursor-pointer ${
                  !config.hasRiver
                    ? 'bg-[#2563eb] border-[#60a5fa] text-white shadow-sm'
                    : 'bg-[#162334] border-[#293f59] text-[#a5bad0] hover:text-white hover:border-[#3e5b7d]'
                }`}
              >
                {t.riverOff}
              </button>
              <button
                type="button"
                onClick={() => setConfig((c) => ({ ...c, hasRiver: true }))}
                className={`min-h-[44px] px-3 rounded-xl text-xs font-semibold border flex items-center justify-center gap-1.5 transition-colors whitespace-nowrap cursor-pointer ${
                  config.hasRiver
                    ? 'bg-[#0284c7] border-[#38bdf8] text-white shadow-sm'
                    : 'bg-[#162334] border-[#293f59] text-[#a5bad0] hover:text-white hover:border-[#3e5b7d]'
                }`}
              >
                <Waves className="w-3.5 h-3.5 shrink-0" />
                {t.riverOn}
              </button>
            </div>
          </div>
        </div>

        <div className="px-5 sm:px-6 py-4 border-t border-[#25384f] flex items-center justify-end gap-3">
          <button
            type="button"
            onClick={onClose}
            className="min-h-[44px] px-4 rounded-xl bg-[#182638] hover:bg-[#22344d] border border-[#2d445f] text-sm font-medium text-[#c5d5e6] whitespace-nowrap cursor-pointer"
          >
            {t.cancel}
          </button>
          <button
            type="button"
            onClick={() => onStartSkirmish(config)}
            className="min-h-[44px] px-5 rounded-xl bg-gradient-to-b from-[#3b82f6] to-[#2563eb] hover:from-[#4f91ff] hover:to-[#2b6df0] border border-[#93c5fd]/30 shadow-[0_6px_16px_rgba(37,99,235,0.35)] text-sm font-semibold text-white flex items-center gap-2 whitespace-nowrap cursor-pointer"
          >
            <Swords className="w-4 h-4" />
            {t.startMatch}
          </button>
        </div>
      </div>
    </div>
  );
}
