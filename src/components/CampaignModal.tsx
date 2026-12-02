import { useState } from 'react';
import { X, Star, Play, Map, Waves, Globe, RefreshCw, RotateCw } from 'lucide-react';
import { OrientationPreference } from '../game/deviceProfile';
import { I18N, formatTime } from '../game/i18n';
import {
  ALL_SECTORS,
  CAMPAIGN_SECTORS,
  RIVER_SECTORS,
  WORLD_HEIGHT,
  WORLD_SECTORS,
  WORLD_WIDTH,
} from '../game/maps';
import {
  CampaignSector,
  FACTION_VISUALS,
  Language,
  MapCategory,
  OfflineSaveData,
} from '../game/types';

interface CampaignModalProps {
  save: OfflineSaveData;
  language: Language;
  updateAvailable?: boolean;
  orientationPreference?: OrientationPreference;
  onCycleOrientation?: () => void;
  onApplyUpdate?: () => void;
  onSelectSector: (sector: CampaignSector) => void;
  onClose: () => void;
}

export function CampaignModal({
  save,
  language,
  updateAvailable = false,
  orientationPreference = 'auto',
  onCycleOrientation,
  onApplyUpdate,
  onSelectSector,
  onClose,
}: CampaignModalProps) {
  const t = I18N[language];
  const [category, setCategory] = useState<MapCategory>('campaign');

  const sectorsByCategory: Record<MapCategory, CampaignSector[]> = {
    campaign: CAMPAIGN_SECTORS,
    river: RIVER_SECTORS,
    world: WORLD_SECTORS,
  };

  const activeSectors = sectorsByCategory[category];
  const totalStars = Object.values(save.mapRecords).reduce((sum, r) => sum + r.stars, 0);
  const maxStars = ALL_SECTORS.length * 3;
  const clearedCount = Object.keys(save.mapRecords).length;

  const orientationBadgeLabel =
    orientationPreference === 'landscape'
      ? language === 'vi'
        ? 'Ngang'
        : 'Wide'
      : orientationPreference === 'portrait'
        ? language === 'vi'
          ? 'Dọc'
          : 'Tall'
        : language === 'vi'
          ? 'Tự xoay'
          : 'Auto';

  return (
    <div className="fixed inset-0 z-30 flex items-end sm:items-center justify-center bg-[#1f2429]/55 modal-backdrop-safe">
      <div
        role="dialog"
        aria-modal="true"
        aria-label={t.campaignTitle}
        className="surface-panel w-full max-w-5xl max-h-full sm:max-h-[92dvh] flex flex-col rounded-2xl sm:rounded-xl overflow-hidden"
      >
        {/* Header */}
        <div className="flex items-center justify-between gap-2 sm:gap-3 px-4 sm:px-6 py-3 sm:py-4 [@media(max-height:500px)]:py-2 border-b border-[#1f2429]/20 bg-[#ecebe3]">
          <div className="min-w-0">
            <h2 className="font-display text-xl sm:text-3xl [@media(max-height:500px)]:text-xl font-bold text-[#1f2429] tracking-tight truncate">
              {t.campaignTitle}
            </h2>
            <div className="mt-0.5 sm:mt-1 flex flex-wrap items-center gap-x-2.5 gap-y-0.5 text-[11px] sm:text-xs text-[#4f5963]">
              <span className="hidden sm:inline [@media(max-height:500px)]:hidden">{t.campaignSubtitle}</span>
              <span className="hidden sm:inline [@media(max-height:500px)]:hidden" aria-hidden="true">·</span>
              <span className="font-mono-num font-bold text-[#1f2429]">
                {clearedCount}/{ALL_SECTORS.length} {t.sectorCleared}
              </span>
              <span aria-hidden="true">·</span>
              <span className="font-mono-num font-bold text-[#b45309]">
                {totalStars}/{maxStars} {t.totalStars}
              </span>
            </div>
          </div>

          <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
            {onCycleOrientation && (
              <button
                type="button"
                onClick={onCycleOrientation}
                title={t.orientationLabel}
                className="btn-ink-paper min-h-[40px] sm:min-h-[44px] px-2.5 sm:px-3 rounded-xl sm:rounded-lg text-[11px] sm:text-xs font-bold flex items-center gap-1.5 transition-all whitespace-nowrap cursor-pointer"
              >
                <RotateCw className="w-3.5 h-3.5 text-[#2563eb] shrink-0" />
                <span>{orientationBadgeLabel}</span>
              </button>
            )}

            {updateAvailable && onApplyUpdate && (
              <button
                type="button"
                onClick={onApplyUpdate}
                className="btn-ink-primary min-h-[40px] sm:min-h-[44px] px-2.5 sm:px-3 rounded-xl sm:rounded-lg text-[11px] sm:text-xs font-bold flex items-center gap-1.5 transition-all whitespace-nowrap cursor-pointer"
              >
                <RefreshCw className="w-3.5 h-3.5 shrink-0" />
                <span className="sm:hidden">{language === 'vi' ? 'Cập nhật' : 'Update'}</span>
                <span className="hidden sm:inline">{t.syncApplyNow}</span>
              </button>
            )}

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

        {/* Category Tabs: Classic Campaign / River & Bridges / World Countries */}
        <div className="px-3 sm:px-6 py-2.5 sm:py-3 [@media(max-height:500px)]:py-1.5 border-b border-[#1f2429]/15 bg-[#e6e7df] flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 sm:gap-3">
          <div className="flex items-center gap-1 p-1 bg-[#f5f4ee] border-[1.5px] border-[#1f2429] rounded-xl sm:rounded-lg overflow-x-auto scrollbar-none w-full sm:w-auto">
            {(
              [
                ['campaign', t.tabClassic, Map],
                ['river', t.tabRiver, Waves],
                ['world', t.tabWorld, Globe],
              ] as [MapCategory, string, typeof Map][]
            ).map(([key, label, Icon]) => (
              <button
                key={key}
                type="button"
                onClick={() => setCategory(key)}
                className={`flex-1 sm:flex-initial min-h-[38px] px-2.5 sm:px-3.5 text-[11px] sm:text-xs font-bold rounded-lg sm:rounded-md flex items-center justify-center gap-1.5 sm:gap-2 transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  category === key
                    ? 'bg-[#1f2429] text-[#f5f4ee]'
                    : 'text-[#4b5560] hover:text-[#1f2429]'
                }`}
              >
                <Icon className="w-3.5 h-3.5 shrink-0" />
                {label}
              </button>
            ))}
          </div>

          {(category === 'river' || category === 'world') && (
            <div className="text-[11px] sm:text-xs font-medium text-[#1d4ed8] flex items-center gap-1.5 px-1 sm:px-0">
              <Waves className="w-3.5 h-3.5 shrink-0" />
              <span>{t.riverHint}</span>
            </div>
          )}
        </div>

        {/* Sector Grid */}
        <div className="flex-1 overflow-y-auto war-scroll p-3 sm:p-6">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 sm:gap-4">
            {activeSectors.map((sector) => {
              const record = save.mapRecords[sector.id];
              const name = language === 'vi' ? sector.nameVi : sector.nameEn;
              const subtitle = language === 'vi' ? sector.subtitleVi : sector.subtitleEn;
              const isOcean = sector.terrain?.theme === 'ocean';

              return (
                <button
                  key={sector.id}
                  type="button"
                  onClick={() => onSelectSector(sector)}
                  className="group text-left bg-[#f7f6f0] hover:bg-[#efeee6] border-[1.5px] border-[#1f2429] shadow-[2px_2px_0_rgba(31,36,41,0.82)] sm:shadow-[3px_3px_0_rgba(31,36,41,0.82)] hover:shadow-[4px_4px_0_#1f2429] hover:-translate-x-0.5 hover:-translate-y-0.5 rounded-xl sm:rounded-lg p-3 sm:p-3.5 flex flex-col justify-between transition-all duration-150 cursor-pointer"
                >
                  <div>
                    {/* Architectural Pen-and-Ink Mini Map Preview */}
                    <div
                      className={`relative h-32 sm:h-28 [@media(max-height:500px)]:h-24 w-full rounded-lg sm:rounded-md border border-[#1f2429]/60 mb-2.5 sm:mb-3 overflow-hidden ${
                        isOcean ? 'bg-[#c9d4da]' : 'bg-[#e5e6df]'
                      }`}
                    >
                      <svg
                        viewBox={`0 0 ${WORLD_WIDTH} ${WORLD_HEIGHT}`}
                        className="w-full h-full"
                        aria-hidden="true"
                      >
                        {/* Country landmasses as inked raised paper plateaus */}
                        {sector.terrain?.landmasses?.map((land, lIdx) => (
                          <g key={`land-${lIdx}`}>
                            <polygon
                              transform="translate(0, 14)"
                              points={land.points.map((p) => `${p.x},${p.y}`).join(' ')}
                              fill="#9aa4a9"
                              stroke="#1f2429"
                              strokeWidth={6}
                              strokeLinejoin="round"
                            />
                            <polygon
                              points={land.points.map((p) => `${p.x},${p.y}`).join(' ')}
                              fill={land.fill ?? '#eaeae2'}
                              stroke="#1f2429"
                              strokeWidth={10}
                              strokeLinejoin="round"
                            />
                          </g>
                        ))}

                        {/* Hand-inked Rivers */}
                        {sector.terrain?.rivers?.map((river, rIdx) => (
                          <g key={`river-${rIdx}`}>
                            <polyline
                              points={river.points.map((p) => `${p.x},${p.y}`).join(' ')}
                              fill="none"
                              stroke="#1f2429"
                              strokeWidth={river.width + 12}
                              strokeLinecap="round"
                              strokeLinejoin="round"
                            />
                            <polyline
                              points={river.points.map((p) => `${p.x},${p.y}`).join(' ')}
                              fill="none"
                              stroke="#b6cbd6"
                              strokeWidth={river.width * 0.88}
                              strokeLinecap="round"
                              strokeLinejoin="round"
                            />
                          </g>
                        ))}

                        {/* Timber Ink Bridges */}
                        {sector.terrain?.bridges?.map((br, bIdx) => (
                          <line
                            key={`bridge-${bIdx}`}
                            x1={br.x1}
                            y1={br.y1}
                            x2={br.x2}
                            y2={br.y2}
                            stroke="#d8ccb3"
                            strokeWidth={(br.width ?? 28) * 0.72}
                            strokeLinecap="butt"
                          />
                        ))}

                        {/* Mini House & Artillery Nodes */}
                        {sector.nodes.map((node, idx) => {
                          const c = FACTION_VISUALS[node.owner].color;
                          const s = node.kind === 'citadel' || node.kind === 'bastion' ? 34 : 28;
                          return (
                            <g key={idx} transform={`translate(${node.x},${node.y})`}>
                              <rect
                                x={-s * 0.55}
                                y={-s * 0.15}
                                width={s * 1.1}
                                height={s * 0.8}
                                rx={4}
                                fill="#f7f6f0"
                                stroke="#1f2429"
                                strokeWidth={6}
                              />
                              {node.kind === 'artillery' ? (
                                <>
                                  <circle
                                    cx={0}
                                    cy={-s * 0.25}
                                    r={s * 0.45}
                                    fill={c}
                                    stroke="#1f2429"
                                    strokeWidth={6}
                                  />
                                  <line
                                    x1={0}
                                    y1={-s * 0.25}
                                    x2={s * 0.85}
                                    y2={-s * 0.85}
                                    stroke="#1f2429"
                                    strokeWidth={11}
                                    strokeLinecap="round"
                                  />
                                </>
                              ) : node.kind === 'bastion' ? (
                                <polygon
                                  points={`0,${-s * 1.0} ${s * 0.85},${-s * 0.2} 0,${s * 0.35} ${-s * 0.85},${-s * 0.2}`}
                                  fill={c}
                                  stroke="#1f2429"
                                  strokeWidth={6}
                                  strokeLinejoin="round"
                                />
                              ) : node.kind === 'sanctuary' ? (
                                <path
                                  d={`M ${-s * 0.85},${-s * 0.1} Q 0,${-s * 1.2} ${s * 0.85},${-s * 0.1} Z`}
                                  fill={c}
                                  stroke="#1f2429"
                                  strokeWidth={6}
                                  strokeLinejoin="round"
                                />
                              ) : (
                                <polygon
                                  points={`0,${-s * 0.95} ${s * 0.8},${-s * 0.1} ${-s * 0.8},${-s * 0.1}`}
                                  fill={c}
                                  stroke="#1f2429"
                                  strokeWidth={6}
                                  strokeLinejoin="round"
                                />
                              )}
                            </g>
                          );
                        })}
                      </svg>

                      {sector.terrain?.countryCode && (
                        <div className="absolute top-1.5 left-2 font-mono-num text-[11px] font-bold text-[#1f2429] bg-[#f4f3ed]/90 px-1.5 py-0.5 rounded border border-[#1f2429]/40">
                          {sector.terrain.countryCode}
                        </div>
                      )}

                      <div className="absolute bottom-1.5 right-2 font-mono-num text-[11px] font-semibold text-[#1f2429] bg-[#f4f3ed]/90 px-1.5 py-0.5 rounded border border-[#1f2429]/30">
                        {sector.factionsCount}P · {sector.nodes.length}{' '}
                        {language === 'vi' ? 'căn cứ' : 'bases'}
                      </div>
                    </div>

                    {/* Title & Stars */}
                    <div className="flex items-start justify-between gap-2">
                      <h3 className="text-sm font-bold text-[#1f2429] group-hover:text-[#2563eb] transition-colors leading-snug">
                        {String(sector.index).padStart(2, '0')}. {name}
                      </h3>
                      <div
                        className="flex items-center gap-0.5 shrink-0 pt-0.5"
                        aria-label={`${record?.stars ?? 0} / 3`}
                      >
                        {[1, 2, 3].map((s) => (
                          <Star
                            key={s}
                            className={`w-3.5 h-3.5 ${
                              record && record.stars >= s
                                ? 'text-[#d97706] fill-[#f59e0b]'
                                : 'text-[#c2c6be]'
                            }`}
                          />
                        ))}
                      </div>
                    </div>

                    <p className="mt-1 text-xs text-[#525c66] line-clamp-2 leading-relaxed">
                      {subtitle}
                    </p>
                  </div>

                  {/* Unboxed Metadata Footer */}
                  <div className="mt-3 pt-2.5 border-t border-[#1f2429]/15 flex items-center justify-between gap-2 text-[11px] text-[#525c66]">
                    <div className="flex items-center gap-2 font-mono-num min-w-0 truncate">
                      <span className="text-[#1f2429] font-bold">
                        {t.difficulties[sector.difficulty]}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span>
                        {record
                          ? `${formatTime(record.bestTimeSec)} / ${formatTime(sector.parTimeSec)}`
                          : `${t.parTime} ${formatTime(sector.parTimeSec)}`}
                      </span>
                    </div>
                    <Play className="w-3.5 h-3.5 text-[#2563eb] shrink-0 group-hover:translate-x-0.5 transition-transform" />
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}
