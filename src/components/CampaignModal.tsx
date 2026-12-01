import { useState } from 'react';
import { X, Star, Play, Map, Waves, Globe } from 'lucide-react';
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
  onSelectSector: (sector: CampaignSector) => void;
  onClose: () => void;
}

export function CampaignModal({
  save,
  language,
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

  return (
    <div className="fixed inset-0 z-30 flex items-center justify-center bg-[#060b12]/80 p-3 sm:p-6">
      <div
        role="dialog"
        aria-modal="true"
        aria-label={t.campaignTitle}
        className="surface-panel w-full max-w-5xl max-h-[90vh] flex flex-col rounded-2xl overflow-hidden"
      >
        {/* Header */}
        <div className="flex items-center justify-between gap-4 px-5 sm:px-6 py-4 border-b border-[#25384f]">
          <div className="min-w-0">
            <h2 className="font-display text-2xl sm:text-3xl font-bold text-white tracking-tight">
              {t.campaignTitle}
            </h2>
            <div className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-0.5 text-xs text-[#9ab0c7]">
              <span>{t.campaignSubtitle}</span>
              <span aria-hidden="true">·</span>
              <span className="font-mono-num text-[#e6f0fa]">
                {clearedCount}/{ALL_SECTORS.length} {t.sectorCleared}
              </span>
              <span aria-hidden="true">·</span>
              <span className="font-mono-num text-[#fbbf24]">
                {totalStars}/{maxStars} {t.totalStars}
              </span>
            </div>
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

        {/* Category Tabs: Classic Campaign / River & Bridges / World Countries */}
        <div className="px-5 sm:px-6 py-3 border-b border-[#25384f] bg-[#101a27] flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-1 p-1 bg-[#162334] border border-[#273c55] rounded-xl overflow-x-auto max-w-full">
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
                className={`min-h-[38px] px-3.5 text-xs font-semibold rounded-lg flex items-center gap-2 transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  category === key
                    ? 'bg-[#2563eb] text-white shadow-sm'
                    : 'text-[#9ab0c7] hover:text-white'
                }`}
              >
                <Icon className="w-3.5 h-3.5 shrink-0" />
                {label}
              </button>
            ))}
          </div>

          {(category === 'river' || category === 'world') && (
            <div className="text-xs text-[#7dd3fc] flex items-center gap-1.5">
              <Waves className="w-3.5 h-3.5 shrink-0" />
              <span>{t.riverHint}</span>
            </div>
          )}
        </div>

        {/* Sector Grid */}
        <div className="flex-1 overflow-y-auto war-scroll p-4 sm:p-6">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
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
                  className="group text-left bg-[#162334] hover:bg-[#1c2d43] border border-[#273c55] hover:border-[#60a5fa]/70 rounded-xl p-4 flex flex-col justify-between transition-all duration-150 hover:-translate-y-0.5 cursor-pointer"
                >
                  <div>
                    {/* Mini Terrain + House Map Preview */}
                    <div
                      className={`relative h-28 w-full rounded-lg border border-[#22354c] mb-3 overflow-hidden ${
                        isOcean ? 'bg-[#0e4a73]' : 'bg-[#122230]'
                      }`}
                    >
                      <svg
                        viewBox={`0 0 ${WORLD_WIDTH} ${WORLD_HEIGHT}`}
                        className="w-full h-full"
                        aria-hidden="true"
                      >
                        {/* Country landmasses */}
                        {sector.terrain?.landmasses?.map((land, lIdx) => (
                          <polygon
                            key={`land-${lIdx}`}
                            points={land.points.map((p) => `${p.x},${p.y}`).join(' ')}
                            fill={land.fill ?? '#2f6647'}
                            stroke="#c9bc8c"
                            strokeWidth={12}
                            strokeLinejoin="round"
                          />
                        ))}

                        {/* Rivers */}
                        {sector.terrain?.rivers?.map((river, rIdx) => (
                          <polyline
                            key={`river-${rIdx}`}
                            points={river.points.map((p) => `${p.x},${p.y}`).join(' ')}
                            fill="none"
                            stroke="#2894cf"
                            strokeWidth={river.width * 0.92}
                            strokeLinecap="round"
                            strokeLinejoin="round"
                          />
                        ))}

                        {/* Bridges */}
                        {sector.terrain?.bridges?.map((br, bIdx) => (
                          <line
                            key={`bridge-${bIdx}`}
                            x1={br.x1}
                            y1={br.y1}
                            x2={br.x2}
                            y2={br.y2}
                            stroke="#e4c590"
                            strokeWidth={(br.width ?? 28) * 0.72}
                            strokeLinecap="butt"
                          />
                        ))}

                        {/* Mini House & Artillery Nodes */}
                        {sector.nodes.map((node, idx) => {
                          const c = FACTION_VISUALS[node.owner].color;
                          const s = node.kind === 'citadel' ? 32 : 26;
                          return (
                            <g key={idx} transform={`translate(${node.x},${node.y})`}>
                              <rect
                                x={-s * 0.55}
                                y={-s * 0.15}
                                width={s * 1.1}
                                height={s * 0.8}
                                rx={4}
                                fill={node.owner === 'neutral' ? '#64748b' : '#e2e8f0'}
                                fillOpacity={node.owner === 'neutral' ? 0.7 : 0.96}
                              />
                              {node.kind === 'artillery' ? (
                                <>
                                  <circle cx={0} cy={-s * 0.25} r={s * 0.45} fill={c} />
                                  <line
                                    x1={0}
                                    y1={-s * 0.25}
                                    x2={s * 0.85}
                                    y2={-s * 0.85}
                                    stroke="#fbbf24"
                                    strokeWidth={9}
                                    strokeLinecap="round"
                                  />
                                </>
                              ) : (
                                <polygon
                                  points={`0,${-s * 0.95} ${s * 0.8},${-s * 0.1} ${-s * 0.8},${-s * 0.1}`}
                                  fill={c}
                                  fillOpacity={node.owner === 'neutral' ? 0.85 : 1}
                                />
                              )}
                            </g>
                          );
                        })}
                      </svg>

                      {sector.terrain?.countryCode && (
                        <div className="absolute top-1.5 left-2 font-mono-num text-[11px] font-bold text-[#7dd3fc]">
                          {sector.terrain.countryCode}
                        </div>
                      )}

                      <div className="absolute bottom-1.5 right-2 font-mono-num text-[11px] text-[#c7d7e8] drop-shadow">
                        {sector.factionsCount}P · {sector.nodes.length}{' '}
                        {language === 'vi' ? 'căn cứ' : 'bases'}
                      </div>
                    </div>

                    {/* Title & Stars */}
                    <div className="flex items-start justify-between gap-2">
                      <h3 className="text-sm font-semibold text-white group-hover:text-[#93c5fd] transition-colors leading-snug">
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
                                ? 'text-[#fbbf24] fill-[#fbbf24]'
                                : 'text-[#2e4259]'
                            }`}
                          />
                        ))}
                      </div>
                    </div>

                    <p className="mt-1 text-xs text-[#91a7be] line-clamp-2 leading-relaxed">
                      {subtitle}
                    </p>
                  </div>

                  {/* Unboxed Metadata Footer */}
                  <div className="mt-3 pt-2.5 border-t border-[#22354c] flex items-center justify-between gap-2 text-[11px] text-[#9ab0c7]">
                    <div className="flex items-center gap-2 font-mono-num min-w-0 truncate">
                      <span className="text-[#dce7f4] font-medium">
                        {t.difficulties[sector.difficulty]}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span>
                        {record
                          ? `${formatTime(record.bestTimeSec)} / ${formatTime(sector.parTimeSec)}`
                          : `${t.parTime} ${formatTime(sector.parTimeSec)}`}
                      </span>
                    </div>
                    <Play className="w-3.5 h-3.5 text-[#60a5fa] shrink-0 group-hover:translate-x-0.5 transition-transform" />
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
