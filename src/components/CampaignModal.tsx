import { useMemo, useState } from 'react';
import {
  X,
  Star,
  Play,
  Map,
  Waves,
  Globe,
  Compass,
  RefreshCw,
  RotateCw,
  Search,
  ChevronLeft,
  ChevronRight,
  Award,
  Shuffle,
  Infinity as InfinityIcon,
  Mountain,
  Plus,
  Sparkles,
} from 'lucide-react';
import { OrientationPreference } from '../game/deviceProfile';
import { I18N, formatTime } from '../game/i18n';
import {
  applyFlexibleTerrainToSector,
  generateEndlessSector,
} from '../game/mapGenerator';
import {
  ALL_SECTORS,
  CAMPAIGN_SECTORS,
  CONQUEST_SECTORS,
  RIVER_SECTORS,
  WORLD_HEIGHT,
  WORLD_SECTORS,
  WORLD_WIDTH,
} from '../game/maps';
import {
  CampaignSector,
  FlexibleTerrainOption,
  Language,
  MapCategory,
  OfflineSaveData,
  getBattlefieldBiome,
  resolveFactionVisual,
} from '../game/types';

interface CampaignModalProps {
  save: OfflineSaveData;
  language: Language;
  updateAvailable?: boolean;
  orientationPreference?: OrientationPreference;
  onCycleOrientation?: () => void;
  onApplyUpdate?: () => void;
  onSelectSector: (
    sector: CampaignSector,
    flexTerrain?: FlexibleTerrainOption,
    customSeed?: number
  ) => void;
  onClose: () => void;
}

const PAGE_SIZE = 24;

type SectorFilterMode = 'all' | 'unfinished' | 'missing3' | 'multi';
type SectorSortMode = 'unfinishedFirst' | 'index' | 'easiest';

const DIFFICULTY_RANK: Record<CampaignSector['difficulty'], number> = {
  easy: 0,
  normal: 1,
  hard: 2,
  grandmaster: 3,
};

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
  const [searchQuery, setSearchQuery] = useState('');
  const [filterMode, setFilterMode] = useState<SectorFilterMode>('all');
  const [sortMode, setSortMode] = useState<SectorSortMode>('unfinishedFirst');
  const [flexTerrain, setFlexTerrain] = useState<FlexibleTerrainOption>('original');
  const [endlessSeedOffset, setEndlessSeedOffset] = useState<number>(0);
  const [endlessBatchLimit, setEndlessBatchLimit] = useState<number>(24);
  const [page, setPage] = useState(1);

  const endlessUnlockedFloor = Math.max(1, save.profile.endlessUnlockedFloor ?? 1);
  const endlessBestFloor = Math.max(0, save.profile.endlessBestFloor ?? 0);
  const endlessTotalDisplayed = Math.max(endlessUnlockedFloor, endlessBatchLimit);

  const endlessSectors = useMemo(() => {
    const list: CampaignSector[] = [];
    const endlessFlex: FlexibleTerrainOption =
      flexTerrain === 'original' ? 'auto_flex' : flexTerrain;
    for (let floor = 1; floor <= endlessTotalDisplayed; floor++) {
      const seed =
        endlessSeedOffset > 0
          ? (((floor * 2654435761) ^ (endlessSeedOffset * 1597334677)) >>> 0)
          : undefined;
      list.push(generateEndlessSector(floor, seed, endlessFlex));
    }
    return list;
  }, [endlessTotalDisplayed, endlessSeedOffset, flexTerrain]);

  const sectorsByCategory: Record<MapCategory, CampaignSector[]> = {
    campaign: CAMPAIGN_SECTORS,
    river: RIVER_SECTORS,
    world: WORLD_SECTORS,
    conquest: CONQUEST_SECTORS,
    endless: endlessSectors,
  };

  const filteredSectors = useMemo(() => {
    const list = sectorsByCategory[category];
    const q = searchQuery.trim().toLowerCase();
    const matched = list.filter((sector) => {
      const rec = save.mapRecords[sector.id];
      if (filterMode === 'unfinished' && rec && rec.stars > 0) return false;
      if (filterMode === 'missing3' && rec && rec.stars >= 3) return false;
      if (filterMode === 'multi' && sector.factionsCount < 3) return false;

      if (!q) return true;
      const idxStr = String(sector.index);
      const name = (language === 'vi' ? sector.nameVi : sector.nameEn).toLowerCase();
      const sub = (language === 'vi' ? sector.subtitleVi : sector.subtitleEn).toLowerCase();
      const diff = t.difficulties[sector.difficulty].toLowerCase();
      return (
        idxStr.includes(q) ||
        name.includes(q) ||
        sub.includes(q) ||
        diff.includes(q)
      );
    });

    if (category === 'endless' && sortMode === 'unfinishedFirst') {
      return [...matched].sort((a, b) => {
        const aCleared = save.mapRecords[a.id] ? 1 : 0;
        const bCleared = save.mapRecords[b.id] ? 1 : 0;
        if (aCleared !== bCleared) return aCleared - bCleared;
        return a.index - b.index;
      });
    }

    return [...matched].sort((a, b) => {
      if (sortMode === 'index') {
        return a.index - b.index;
      }
      if (sortMode === 'easiest') {
        const dDiff = DIFFICULTY_RANK[a.difficulty] - DIFFICULTY_RANK[b.difficulty];
        if (dDiff !== 0) return dDiff;
        return a.index - b.index;
      }
      const aDone3 = (save.mapRecords[a.id]?.stars ?? 0) >= 3 ? 1 : 0;
      const bDone3 = (save.mapRecords[b.id]?.stars ?? 0) >= 3 ? 1 : 0;
      if (aDone3 !== bDone3) return aDone3 - bDone3;
      return a.index - b.index;
    });
  }, [category, sectorsByCategory, searchQuery, filterMode, sortMode, language, t.difficulties, save.mapRecords]);

  const totalPages = Math.max(1, Math.ceil(filteredSectors.length / PAGE_SIZE));
  const safePage = Math.min(page, totalPages);
  const pageSectors = useMemo(() => {
    const start = (safePage - 1) * PAGE_SIZE;
    const rawSlice = filteredSectors.slice(start, start + PAGE_SIZE);
    if (category === 'endless' || flexTerrain === 'original') {
      return rawSlice;
    }
    return rawSlice.map((s) => {
      const applied = applyFlexibleTerrainToSector(s, flexTerrain);
      return {
        ...s,
        nodes: applied.nodes,
        terrain: applied.terrain,
      };
    });
  }, [filteredSectors, safePage, category, flexTerrain]);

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

  const handleSelectCategory = (next: MapCategory) => {
    setCategory(next);
    setPage(1);
  };

  const launchResolvedSector = (sector: CampaignSector) => {
    if (category === 'endless') {
      const seed =
        endlessSeedOffset > 0
          ? (((sector.index * 2654435761) ^ (endlessSeedOffset * 1597334677)) >>> 0)
          : undefined;
      onSelectSector(sector, flexTerrain === 'original' ? 'auto_flex' : flexTerrain, seed);
    } else {
      onSelectSector(sector, flexTerrain);
    }
  };

  const handleLaunchRandom = () => {
    if (category === 'endless') {
      const randomFloor = 1 + Math.floor(Math.random() * Math.max(30, endlessUnlockedFloor + 12));
      const randomSeed = Math.floor(Math.random() * 900000) + 100000;
      const sector = generateEndlessSector(
        randomFloor,
        randomSeed,
        flexTerrain === 'original' ? 'auto_flex' : flexTerrain
      );
      onSelectSector(
        sector,
        flexTerrain === 'original' ? 'auto_flex' : flexTerrain,
        randomSeed
      );
      return;
    }
    const pool = filteredSectors.length > 0 ? filteredSectors : sectorsByCategory[category];
    if (pool.length === 0) return;
    const pick = pool[Math.floor(Math.random() * pool.length)];
    launchResolvedSector(pick);
  };

  const categorySectors = sectorsByCategory[category];
  const categoryCleared = categorySectors.filter((s) => Boolean(save.mapRecords[s.id])).length;
  const categoryStars = categorySectors.reduce(
    (sum, s) => sum + (save.mapRecords[s.id]?.stars ?? 0),
    0
  );
  const nextUnclearedInCategory = useMemo(
    () =>
      category === 'endless'
        ? endlessSectors.find((s) => s.index === endlessUnlockedFloor) ?? endlessSectors[0] ?? null
        : categorySectors.find((s) => !save.mapRecords[s.id]) ?? null,
    [category, categorySectors, endlessSectors, endlessUnlockedFloor, save.mapRecords]
  );

  const theaterMeta: Record<
    MapCategory,
    {
      bg: string;
      accent: string;
      titleVi: string;
      titleEn: string;
      descVi: string;
      descEn: string;
      Icon: typeof Map;
    }
  > = {
    campaign: {
      bg: 'linear-gradient(125deg, #fbf8ee 0%, #ebe3cc 100%)',
      accent: '#b45309',
      titleVi: 'Chiến Trường Cổ Điển — 70 Chiến Dịch',
      titleEn: 'Classic Frontlines — 70 Operations',
      descVi: 'Từ đồng bằng, đô thị, biển, đại dương đến trạm vũ trụ và hành tinh ngoại lai.',
      descEn: 'From plains, cities, seas, and oceans to deep space and exoplanet battlegrounds.',
      Icon: Map,
    },
    river: {
      bg: 'linear-gradient(125deg, #f2f9fc 0%, #d4eaf2 100%)',
      accent: '#0369a1',
      titleVi: 'Mặt Trận Sông Ngòi & Cầu Chiến Lược',
      titleEn: 'River & Strategic Bridge Crossings',
      descVi: 'Chiếm giữ đầu cầu vượt sông tốc độ cao trên nhiều địa hình thung lũng khác nhau.',
      descEn: 'Seize fortified river bridges across shifting valley, desert, and alpine banks.',
      Icon: Waves,
    },
    world: {
      bg: 'linear-gradient(125deg, #ecf8f8 0%, #c6e6eb 100%)',
      accent: '#0f766e',
      titleVi: 'Bản Đồ 50 Quốc Gia & Eo Biển',
      titleEn: '50 Sovereign Nations & Straits',
      descVi: 'Đổ bộ qua eo biển ngọc và đại dương xanh để chinh phục từng quốc gia.',
      descEn: 'Cross cerulean seas and emerald lagoons to capture historic nation strongholds.',
      Icon: Globe,
    },
    conquest: {
      bg: 'linear-gradient(125deg, #f3f6fa 0%, #d9e2ec 100%)',
      accent: '#334155',
      titleVi: 'Đại Chiến Dịch Chinh Phạt — 1250 Chiến Trường',
      titleEn: 'Grand Conquest — 1250 Procedural Theaters',
      descVi: 'Bao gồm đô thị, biển duyên hải, đại dương, vũ trụ, hành tinh, sông núi và cao nguyên.',
      descEn: 'Spans urban grids, coastal seas, oceans, deep space, exoplanets, rivers, and highlands.',
      Icon: Compass,
    },
    endless: {
      bg: 'linear-gradient(125deg, #fff5e6 0%, #ead8b8 100%)',
      accent: '#9a3412',
      titleVi: t.endlessBannerTitle,
      titleEn: t.endlessBannerTitle,
      descVi: t.endlessBannerDesc,
      descEn: t.endlessBannerDesc,
      Icon: InfinityIcon,
    },
  };
  const activeTheater = theaterMeta[category];
  const TheaterIcon = activeTheater.Icon;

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

        {/* Category Tabs + Search Filter */}
        <div className="px-3 sm:px-6 py-2.5 sm:py-3 [@media(max-height:500px)]:py-1.5 border-b border-[#1f2429]/15 bg-[#e6e7df] flex flex-col gap-2">
          <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-2 sm:gap-3">
            <div className="flex items-center gap-1 p-1 bg-[#f5f4ee] border-[1.5px] border-[#1f2429] rounded-xl sm:rounded-lg overflow-x-auto scrollbar-none w-full lg:w-auto">
              {(
                [
                  ['campaign', t.tabClassic, Map],
                  ['river', t.tabRiver, Waves],
                  ['world', t.tabWorld, Globe],
                  ['conquest', t.tabConquest, Compass],
                  ['endless', t.tabEndless, InfinityIcon],
                ] as [MapCategory, string, typeof Map][]
              ).map(([key, label, Icon]) => (
                <button
                  key={key}
                  type="button"
                  onClick={() => handleSelectCategory(key)}
                  className={`flex-1 lg:flex-initial min-h-[38px] px-2.5 sm:px-3 text-[11px] sm:text-xs font-bold rounded-lg sm:rounded-md flex items-center justify-center gap-1.5 transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    category === key
                      ? key === 'endless'
                        ? 'bg-[#9a3412] text-[#fffbeb]'
                        : 'bg-[#1f2429] text-[#f5f4ee]'
                      : 'text-[#4b5560] hover:text-[#1f2429]'
                  }`}
                >
                  <Icon className="w-3.5 h-3.5 shrink-0" />
                  {label}
                </button>
              ))}
            </div>

            <div className="flex items-center justify-between gap-2 w-full lg:w-auto">
              <div className="relative flex-1 lg:w-52">
                <Search className="w-3.5 h-3.5 text-[#68737e] absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => {
                    setSearchQuery(e.target.value);
                    setPage(1);
                  }}
                  placeholder={
                    language === 'vi' ? 'Tìm số map hoặc tên...' : 'Search map # or name...'
                  }
                  className="w-full min-h-[36px] pl-8 pr-3 rounded-lg bg-[#f7f6f0] border-[1.5px] border-[#1f2429]/50 focus:border-[#2563eb] text-xs font-medium text-[#1f2429] placeholder:text-[#7c8791] outline-none"
                />
              </div>

              <button
                type="button"
                onClick={handleLaunchRandom}
                className="btn-ink-primary min-h-[36px] px-2.5 sm:px-3 rounded-lg text-xs font-bold flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer"
              >
                <Shuffle className="w-3.5 h-3.5 shrink-0" />
                <span>{t.randomMapBtn}</span>
              </button>

              {totalPages > 1 && (
                <div className="flex items-center gap-1 shrink-0">
                  <button
                    type="button"
                    disabled={safePage <= 1}
                    onClick={() => setPage((p) => Math.max(1, p - 1))}
                    aria-label="Previous page"
                    className="btn-ink-paper min-h-[36px] min-w-[34px] rounded-lg flex items-center justify-center disabled:opacity-40 cursor-pointer"
                  >
                    <ChevronLeft className="w-4 h-4" />
                  </button>
                  <span className="font-mono-num text-xs font-bold text-[#1f2429] px-1.5 whitespace-nowrap">
                    {safePage}/{totalPages}
                  </span>
                  <button
                    type="button"
                    disabled={safePage >= totalPages}
                    onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                    aria-label="Next page"
                    className="btn-ink-paper min-h-[36px] min-w-[34px] rounded-lg flex items-center justify-center disabled:opacity-40 cursor-pointer"
                  >
                    <ChevronRight className="w-4 h-4" />
                  </button>
                </div>
              )}
            </div>
          </div>

          {/* Filter & Sort Strip */}
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-1 overflow-x-auto scrollbar-none">
              {(
                [
                  ['all', language === 'vi' ? 'Tất cả' : 'All'],
                  ['unfinished', language === 'vi' ? 'Chưa qua' : 'Unfinished'],
                  ['missing3', language === 'vi' ? 'Chưa 3★' : 'Missing 3★'],
                  ['multi', language === 'vi' ? '3–4 Phe' : '3–4P'],
                ] as [SectorFilterMode, string][]
              ).map(([mode, label]) => (
                <button
                  key={mode}
                  type="button"
                  onClick={() => {
                    setFilterMode(mode);
                    setPage(1);
                  }}
                  className={`px-2.5 py-1 rounded-md text-[11px] font-bold border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    filterMode === mode
                      ? 'bg-[#2563eb] text-white border-[#1f2429]'
                      : 'bg-[#f7f6f0] text-[#4b5560] border-[#1f2429]/25 hover:text-[#1f2429]'
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>

            <div className="flex items-center gap-1">
              {(
                [
                  ['unfinishedFirst', language === 'vi' ? 'Ưu tiên chưa 3★' : 'Priority'],
                  ['index', language === 'vi' ? 'Theo số #' : 'Order #'],
                  ['easiest', language === 'vi' ? 'Dễ → Khó' : 'Easiest'],
                ] as [SectorSortMode, string][]
              ).map(([mode, label]) => (
                <button
                  key={mode}
                  type="button"
                  onClick={() => {
                    setSortMode(mode);
                    setPage(1);
                  }}
                  className={`px-2 py-1 rounded-md text-[11px] font-semibold border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    sortMode === mode
                      ? 'bg-[#1f2429] text-white border-[#1f2429]'
                      : 'bg-[#f5f4ee] text-[#4b5560] border-[#1f2429]/20 hover:text-[#1f2429]'
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>
          </div>
          {/* Flexible Terrain Overlay Bar */}
          <div className="flex flex-wrap items-center justify-between gap-2 pt-1.5 border-t border-[#1f2429]/12">
            <div className="flex items-center gap-1.5 overflow-x-auto scrollbar-none w-full sm:w-auto">
              <span className="text-[11px] font-bold text-[#4f5963] flex items-center gap-1 whitespace-nowrap shrink-0">
                <Mountain className="w-3.5 h-3.5 text-[#0369a1]" />
                {t.flexTerrainLabel}:
              </span>
              {(
                [
                  'original',
                  'auto_flex',
                  'urban',
                  'river_cross',
                  'sea',
                  'archipelago',
                  'highland_ridge',
                  'space',
                  'planet',
                ] as FlexibleTerrainOption[]
              )
                .filter((opt) => (category === 'endless' ? opt !== 'original' : true))
                .map((opt) => {
                  const effectiveSelected =
                    category === 'endless' && flexTerrain === 'original'
                      ? opt === 'auto_flex'
                      : flexTerrain === opt;
                  return (
                    <button
                      key={opt}
                      type="button"
                      onClick={() => setFlexTerrain(opt)}
                      className={`px-2.5 py-1 rounded-md text-[11px] font-bold border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                        effectiveSelected
                          ? opt === 'space'
                            ? 'bg-[#0f172a] text-[#e0f2fe] border-[#1f2429]'
                            : opt === 'planet'
                              ? 'bg-[#9a3412] text-[#fff7ed] border-[#1f2429]'
                              : opt === 'urban'
                                ? 'bg-[#334155] text-white border-[#1f2429]'
                                : 'bg-[#0369a1] text-white border-[#1f2429]'
                          : 'bg-[#f7f6f0] text-[#4b5560] border-[#1f2429]/25 hover:text-[#1f2429]'
                      }`}
                    >
                      {t.flexTerrainOptions[opt]}
                    </button>
                  );
                })}
            </div>

            {category === 'endless' && (
              <div className="flex items-center gap-1.5 shrink-0">
                <button
                  type="button"
                  onClick={() => setEndlessSeedOffset((n) => n + 1)}
                  className="btn-ink-paper min-h-[30px] px-2.5 rounded-md text-[11px] font-bold flex items-center gap-1.5 shrink-0 cursor-pointer"
                >
                  <RefreshCw className="w-3 h-3 text-[#b45309]" />
                  <span>{t.endlessRerollSeedBtn}</span>
                </button>
                <button
                  type="button"
                  onClick={handleLaunchRandom}
                  className="btn-ink-primary min-h-[30px] px-2.5 rounded-md text-[11px] font-bold flex items-center gap-1.5 shrink-0 cursor-pointer"
                >
                  <Sparkles className="w-3 h-3" />
                  <span>{t.endlessQuickLaunchBtn}</span>
                </button>
              </div>
            )}
          </div>
        </div>

        {/* Sector Grid */}
        <div className="flex-1 overflow-y-auto war-scroll p-3 sm:p-6">
          {/* Distinctive Theater Header Banner per Campaign Tab */}
          <div
            className="mb-3.5 sm:mb-5 rounded-xl border-[1.5px] border-[#1f2429] p-3 sm:p-4 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2.5 shadow-[2px_2px_0_rgba(31,36,41,0.75)]"
            style={{ background: activeTheater.bg }}
          >
            <div className="flex items-start sm:items-center gap-3 min-w-0">
              <div
                className="w-10 h-10 rounded-lg border-[1.5px] border-[#1f2429] bg-[#fbfaf5] flex items-center justify-center shrink-0"
                style={{ color: activeTheater.accent }}
              >
                <TheaterIcon className="w-5 h-5" />
              </div>
              <div className="min-w-0">
                <div className="font-display text-lg sm:text-xl font-bold text-[#1f2429] leading-tight truncate">
                  {language === 'vi' ? activeTheater.titleVi : activeTheater.titleEn}
                </div>
                <div className="text-xs text-[#4b5560] mt-0.5 line-clamp-1">
                  {language === 'vi' ? activeTheater.descVi : activeTheater.descEn}
                </div>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2.5 sm:gap-3 font-mono-num text-xs font-bold shrink-0">
              {category === 'endless' ? (
                <>
                  <span className="text-[#9a3412]">
                    {t.endlessBestFloorLabel}: #{endlessBestFloor}
                  </span>
                  <span aria-hidden="true" className="text-[#68737e]">·</span>
                  <span className="text-[#4b5560]">
                    {endlessSectors.length} ∞
                  </span>
                  <span aria-hidden="true" className="text-[#68737e]">·</span>
                  {nextUnclearedInCategory && (
                    <button
                      type="button"
                      onClick={() => launchResolvedSector(nextUnclearedInCategory)}
                      className="btn-ink-primary min-h-[36px] px-3 rounded-lg font-sans text-xs font-bold flex items-center gap-1.5 whitespace-nowrap cursor-pointer"
                    >
                      <Play className="w-3.5 h-3.5 fill-current shrink-0" />
                      <span>
                        {t.endlessPlayFloorBtn} #{nextUnclearedInCategory.index}
                      </span>
                    </button>
                  )}
                </>
              ) : (
                <>
                  <span className="text-[#1f2429]">
                    {categoryCleared}/{categorySectors.length}{' '}
                    {language === 'vi' ? 'đã qua' : 'cleared'}
                  </span>
                  <span aria-hidden="true" className="text-[#68737e]">·</span>
                  <span className="flex items-center gap-1 text-[#b45309]">
                    <Star className="w-3.5 h-3.5 fill-[#f59e0b] text-[#d97706]" />
                    {categoryStars}/{categorySectors.length * 3}
                  </span>
                  {nextUnclearedInCategory ? (
                    <button
                      type="button"
                      onClick={() => launchResolvedSector(nextUnclearedInCategory)}
                      className="btn-ink-primary min-h-[36px] px-3 rounded-lg font-sans text-xs font-bold flex items-center gap-1.5 whitespace-nowrap cursor-pointer"
                    >
                      <Play className="w-3.5 h-3.5 fill-current shrink-0" />
                      <span>
                        {t.continueSectorBtn} #{nextUnclearedInCategory.index}
                      </span>
                    </button>
                  ) : (
                    <span className="font-sans text-[11px] font-bold text-[#047857]">
                      {t.allSectorsCleared}
                    </span>
                  )}
                </>
              )}
            </div>
          </div>

          {pageSectors.length === 0 ? (
            <div className="py-12 text-center text-sm text-[#525c66]">
              {language === 'vi'
                ? 'Không tìm thấy bản đồ phù hợp.'
                : 'No matching maps found.'}
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 sm:gap-4">
              {pageSectors.map((sector) => {
                const record = save.mapRecords[sector.id];
                const name = language === 'vi' ? sector.nameVi : sector.nameEn;
                const subtitle = language === 'vi' ? sector.subtitleVi : sector.subtitleEn;
                const biome = getBattlefieldBiome({
                  sectorId: sector.id,
                  index: sector.index,
                  category: sector.category,
                  terrain: sector.terrain,
                });
                const padLen = sector.category === 'conquest' ? 3 : 2;
                const isCleared = Boolean(record && record.stars > 0);
                const isThreeStars = Boolean(record && record.stars >= 3);
                const biomeLabel = language === 'vi' ? biome.nameVi : biome.nameEn;
                const cardSurface =
                  biome.id === 'space'
                    ? 'linear-gradient(160deg, #fcfbf7 0%, #e7eef8 100%)'
                    : biome.id === 'planet'
                      ? 'linear-gradient(160deg, #fcfbf7 0%, #f5eae4 100%)'
                      : `linear-gradient(160deg, #fcfbf7 0%, ${biome.bgInner} 100%)`;
                const isSpacePreview = biome.id === 'space';
                const isPlanetPreview = biome.id === 'planet';
                const isUrbanPreview = biome.id === 'urban';
                const hasUrbanCanalPreview =
                  isUrbanPreview && Boolean(sector.terrain?.landmasses?.length);

                return (
                  <button
                    key={sector.id}
                    type="button"
                    onClick={() => launchResolvedSector(sector)}
                    style={{
                      background: cardSurface,
                    }}
                    className={`group text-left border-[1.5px] border-[#1f2429] shadow-[2px_2px_0_rgba(31,36,41,0.82)] sm:shadow-[3px_3px_0_rgba(31,36,41,0.82)] hover:shadow-[4px_4px_0_#1f2429] hover:-translate-x-0.5 hover:-translate-y-0.5 rounded-xl sm:rounded-lg p-3 sm:p-3.5 flex flex-col justify-between transition-all duration-150 cursor-pointer ${
                      isThreeStars ? 'opacity-80 hover:opacity-100' : ''
                    }`}
                  >
                    <div>
                      {/* Sector Header Strip with Distinct Biome Stamp */}
                      <div className="flex items-center justify-between gap-2 mb-2">
                        <div className="flex items-center gap-1.5 min-w-0">
                          <span
                            className="font-mono-num text-[11px] font-bold px-1.5 py-0.5 rounded text-white shrink-0 border border-[#1f2429]"
                            style={{ backgroundColor: biome.accent }}
                          >
                            {sector.category === 'endless'
                              ? `F${sector.index}`
                              : `#${String(sector.index).padStart(padLen, '0')}`}
                          </span>
                          <span className="text-[11px] font-semibold text-[#4b5560] truncate">
                            {biomeLabel}
                          </span>
                        </div>

                        <div
                          className="flex items-center gap-0.5 shrink-0"
                          aria-label={`${record?.stars ?? 0} / 3`}
                        >
                          {isCleared && (
                            <Award className="w-3.5 h-3.5 text-[#b45309] mr-0.5" />
                          )}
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

                      {/* Biome-Matched Mini Map Preview */}
                      <div
                        className="relative h-32 sm:h-28 [@media(max-height:500px)]:h-24 w-full rounded-lg sm:rounded-md border border-[#1f2429]/65 mb-2.5 sm:mb-3 overflow-hidden"
                        style={{
                          background: hasUrbanCanalPreview
                            ? 'radial-gradient(circle at 50% 45%, #6a9ab0 0%, #4f7d94 60%, #365b6e 100%)'
                            : `radial-gradient(circle at 50% 45%, ${biome.bgInner} 0%, ${biome.bgMid} 60%, ${biome.bgOuter} 100%)`,
                        }}
                      >
                        <svg
                          viewBox={`0 0 ${WORLD_WIDTH} ${WORLD_HEIGHT}`}
                          className="w-full h-full"
                          aria-hidden="true"
                        >
                          {/* Biome-Specific Background Cartography Motif */}
                          {biome.motif === 'contours' && (
                            <g fill="none" stroke={biome.inkTint} strokeWidth={5}>
                              <ellipse cx={240} cy={180} rx={220} ry={140} />
                              <ellipse cx={240} cy={180} rx={360} ry={230} />
                              <ellipse cx={980} cy={520} rx={210} ry={130} />
                              <ellipse cx={980} cy={520} rx={340} ry={220} />
                            </g>
                          )}
                          {biome.motif === 'dunes' && (
                            <g fill="none" stroke={biome.inkTint} strokeWidth={6}>
                              <path d="M 0 160 Q 300 90 600 160 T 1200 160" />
                              <path d="M 0 340 Q 300 270 600 340 T 1200 340" />
                              <path d="M 0 520 Q 300 450 600 520 T 1200 520" />
                            </g>
                          )}
                          {(biome.motif === 'grid' || (biome.motif === 'city' && !hasUrbanCanalPreview)) && (
                            <g fill="none" stroke={biome.inkTint} strokeWidth={5}>
                              <line x1={300} y1={0} x2={300} y2={680} />
                              <line x1={600} y1={0} x2={600} y2={680} />
                              <line x1={900} y1={0} x2={900} y2={680} />
                              <line x1={0} y1={226} x2={1200} y2={226} />
                              <line x1={0} y1={453} x2={1200} y2={453} />
                            </g>
                          )}
                          {biome.motif === 'waves' && (
                            <g fill="none" stroke="rgba(255,255,255,0.45)" strokeWidth={5} strokeLinecap="round">
                              <path d="M 120 140 Q 170 120 220 140 T 320 140" />
                              <path d="M 860 190 Q 910 170 960 190 T 1060 190" />
                              <path d="M 180 540 Q 230 520 280 540 T 380 540" />
                              <path d="M 820 510 Q 870 490 920 510 T 1020 510" />
                            </g>
                          )}
                          {biome.motif === 'rings' && (
                            <g fill="none" stroke={biome.inkTint} strokeWidth={5}>
                              <circle cx={600} cy={340} r={160} />
                              <circle cx={600} cy={340} r={290} />
                            </g>
                          )}
                          {biome.motif === 'space' && (
                            <g>
                              <circle cx={600} cy={340} r={215} fill="none" stroke="rgba(125, 211, 252, 0.22)" strokeWidth={4} strokeDasharray="16 12" />
                              <circle cx={140} cy={120} r={4} fill="#e0f2fe" />
                              <circle cx={340} cy={80} r={3} fill="#bae6fd" />
                              <circle cx={960} cy={130} r={4.5} fill="#7dd3fc" />
                              <circle cx={1060} cy={520} r={4} fill="#f8fafc" />
                              <circle cx={210} cy={560} r={3.5} fill="#cbd5e1" />
                              <circle cx={780} cy={580} r={3} fill="#93c5fd" />
                            </g>
                          )}
                          {biome.motif === 'planet' && (
                            <g fill="none" stroke="rgba(251, 146, 60, 0.26)" strokeWidth={5}>
                              <path d="M 80 650 Q 600 480 1120 650" strokeWidth={8} />
                              <ellipse cx={260} cy={190} rx={110} ry={72} />
                              <ellipse cx={940} cy={220} rx={125} ry={82} />
                            </g>
                          )}

                          {/* Landmasses / Urban Blocks / Orbital Decks / Exoplanet Plateaus */}
                          {sector.terrain?.landmasses?.map((land, lIdx) => (
                            <g key={`land-${lIdx}`}>
                              <polygon
                                transform="translate(0, 14)"
                                points={land.points.map((p) => `${p.x},${p.y}`).join(' ')}
                                fill={
                                  isSpacePreview
                                    ? '#162038'
                                    : isPlanetPreview
                                      ? '#2b1624'
                                      : isUrbanPreview
                                        ? '#94a3b8'
                                        : '#b5aa93'
                                }
                                stroke={isSpacePreview ? '#0f172a' : '#1f2429'}
                                strokeWidth={6}
                                strokeLinejoin="round"
                              />
                              <polygon
                                points={land.points.map((p) => `${p.x},${p.y}`).join(' ')}
                                fill={land.fill ?? biome.landFill}
                                stroke={
                                  isSpacePreview
                                    ? '#38bdf8'
                                    : isPlanetPreview
                                      ? '#f97316'
                                      : '#1f2429'
                                }
                                strokeWidth={10}
                                strokeLinejoin="round"
                              />
                            </g>
                          ))}

                          {/* Terrain Zones (Highlands, Forests, Marshes) */}
                          {sector.terrain?.zones?.map((zone, zIdx) => {
                            const zoneFill =
                              zone.kind === 'highland'
                                ? 'rgba(180, 120, 48, 0.25)'
                                : zone.kind === 'forest'
                                  ? 'rgba(22, 163, 74, 0.24)'
                                  : 'rgba(15, 118, 110, 0.26)';
                            const zoneStroke =
                              zone.kind === 'highland'
                                ? 'rgba(146, 64, 14, 0.45)'
                                : zone.kind === 'forest'
                                  ? 'rgba(21, 128, 61, 0.42)'
                                  : 'rgba(15, 118, 110, 0.45)';
                            return (
                              <ellipse
                                key={`zone-${zIdx}`}
                                cx={zone.x}
                                cy={zone.y}
                                rx={zone.rx}
                                ry={zone.ry}
                                fill={zoneFill}
                                stroke={zoneStroke}
                                strokeWidth={5}
                                strokeDasharray={zone.kind === 'highland' ? '14 8' : undefined}
                                transform={`rotate(${(zone.angle * 180) / Math.PI} ${zone.x} ${zone.y})`}
                              />
                            );
                          })}

                          {/* Hand-inked Rivers / Canals / Plasma Rifts / Magma Rifts */}
                          {sector.terrain?.rivers?.map((river, rIdx) => (
                            <g key={`river-${rIdx}`}>
                              <polyline
                                points={river.points.map((p) => `${p.x},${p.y}`).join(' ')}
                                fill="none"
                                stroke={
                                  isPlanetPreview
                                    ? '#1a0a10'
                                    : isSpacePreview
                                      ? '#020617'
                                      : '#1f2429'
                                }
                                strokeWidth={river.width + 12}
                                strokeLinecap="round"
                                strokeLinejoin="round"
                              />
                              <polyline
                                points={river.points.map((p) => `${p.x},${p.y}`).join(' ')}
                                fill="none"
                                stroke={
                                  isPlanetPreview
                                    ? '#fb923c'
                                    : isSpacePreview
                                      ? '#38bdf8'
                                      : isUrbanPreview
                                        ? '#679bb3'
                                        : '#7cbcd6'
                                }
                                strokeWidth={river.width * 0.88}
                                strokeLinecap="round"
                                strokeLinejoin="round"
                              />
                            </g>
                          ))}

                          {/* Biome-Matched Bridges */}
                          {sector.terrain?.bridges?.map((br, bIdx) => (
                            <line
                              key={`bridge-${bIdx}`}
                              x1={br.x1}
                              y1={br.y1}
                              x2={br.x2}
                              y2={br.y2}
                              stroke={
                                isSpacePreview
                                  ? '#38bdf8'
                                  : isPlanetPreview
                                    ? '#f97316'
                                    : isUrbanPreview
                                      ? '#64748b'
                                      : '#d1984d'
                              }
                              strokeWidth={(br.width ?? 28) * 0.72}
                              strokeLinecap="butt"
                            />
                          ))}

                          {/* Mini Football Club Crest Nodes */}
                          {sector.nodes.map((node, idx) => {
                            const c = resolveFactionVisual(node.owner, save.profile.playerColorId).color;
                            const s =
                              node.kind === 'citadel' ||
                              node.kind === 'bastion' ||
                              node.kind === 'bunker'
                                ? 34
                                : 28;
                            const isRound =
                              node.kind === 'citadel' ||
                              node.kind === 'forge' ||
                              node.kind === 'sanctuary' ||
                              node.kind === 'laser' ||
                              node.kind === 'mortar';
                            return (
                              <g key={idx} transform={`translate(${node.x},${node.y})`}>
                                {isRound ? (
                                  <>
                                    <circle
                                      cx={0}
                                      cy={0}
                                      r={s * 0.78}
                                      fill={c}
                                      stroke="#1f2429"
                                      strokeWidth={7}
                                    />
                                    <circle
                                      cx={0}
                                      cy={0}
                                      r={s * 0.36}
                                      fill="#f7f6f0"
                                      stroke="#1f2429"
                                      strokeWidth={4}
                                    />
                                  </>
                                ) : (
                                  <>
                                    <path
                                      d={`M ${-s * 0.72},${-s * 0.65} Q 0,${-s * 0.82} ${s * 0.72},${-s * 0.65} L ${s * 0.66},${s * 0.12} Q 0,${s * 0.92} 0,${s * 0.92} Q ${-s * 0.56},${s * 0.52} ${-s * 0.66},${s * 0.12} Z`}
                                      fill={c}
                                      stroke="#1f2429"
                                      strokeWidth={7}
                                      strokeLinejoin="round"
                                    />
                                    <line
                                      x1={0}
                                      y1={-s * 0.65}
                                      x2={0}
                                      y2={s * 0.76}
                                      stroke="#f7f6f0"
                                      strokeWidth={7}
                                    />
                                  </>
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

                      {/* Title */}
                      <h3 className="text-sm font-bold text-[#1f2429] group-hover:text-[#2563eb] transition-colors leading-snug">
                        {name}
                      </h3>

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
                      <Play className="w-3.5 h-3.5 shrink-0 group-hover:translate-x-0.5 transition-transform" style={{ color: biome.accent }} />
                    </div>
                  </button>
                );
              })}
            </div>
          )}

          {/* Bottom Pagination & Infinite Endless Generator Bar */}
          {(totalPages > 1 || category === 'endless') && (
            <div className="mt-5 flex flex-wrap items-center justify-center gap-2">
              {totalPages > 1 && (
                <>
                  <button
                    type="button"
                    disabled={safePage <= 1}
                    onClick={() => setPage((p) => Math.max(1, p - 1))}
                    className="btn-ink-paper min-h-[38px] px-3 rounded-lg text-xs font-bold flex items-center gap-1 disabled:opacity-40 cursor-pointer"
                  >
                    <ChevronLeft className="w-4 h-4" />
                    <span>{language === 'vi' ? 'Trước' : 'Prev'}</span>
                  </button>
                  <span className="font-mono-num text-xs font-bold text-[#1f2429] px-2">
                    {language === 'vi' ? 'Trang' : 'Page'} {safePage} / {totalPages} ({filteredSectors.length})
                  </span>
                  <button
                    type="button"
                    disabled={safePage >= totalPages}
                    onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                    className="btn-ink-paper min-h-[38px] px-3 rounded-lg text-xs font-bold flex items-center gap-1 disabled:opacity-40 cursor-pointer"
                  >
                    <span>{language === 'vi' ? 'Sau' : 'Next'}</span>
                    <ChevronRight className="w-4 h-4" />
                  </button>
                </>
              )}

              {category === 'endless' && (
                <button
                  type="button"
                  onClick={() => {
                    setEndlessBatchLimit((c) => c + 24);
                    setPage((p) => p + 1);
                  }}
                  className="btn-ink-primary min-h-[38px] px-3.5 rounded-lg text-xs font-bold flex items-center gap-1.5 cursor-pointer"
                >
                  <Plus className="w-4 h-4" />
                  <span>{t.endlessLoadMoreBtn}</span>
                </button>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

