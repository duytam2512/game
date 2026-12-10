import { useState } from 'react';
import {
  Pause,
  Volume2,
  VolumeX,
  Music,
  ArrowUpCircle,
  Layers,
  ZoomIn,
  ZoomOut,
  Flame,
  Zap,
  Sparkles,
  Crosshair,
  CloudRain,
  Snowflake,
  Bomb,
  Shield,
  Route,
  Unlink,
  ChevronUp,
  ChevronDown,
  Plane,
  Send,
  Map as MapIcon,
  Compass,
  RotateCw,
  Maximize2,
  Eye,
  EyeOff,
  Package,
  X,
} from 'lucide-react';
import { ClubCrestBadge } from './CommanderEmblem';
import { I18N, formatTime } from '../game/i18n';
import { getSectorSeed } from '../game/mapGenerator';
import {
  ActiveMatchMeta,
  DispatchRatio,
  GameSpeed,
  HudSnapshot,
  Language,
  MapRenderTheme,
  MarchFormation,
  NodeSizePreset,
  WEAPON_DEFS,
  WeaponId,
  resolveFactionClubLogoIndex,
  resolveFactionVisual,
} from '../game/types';

interface GameHudProps {
  meta: ActiveMatchMeta;
  hud: HudSnapshot;
  language: Language;
  playerColorId?: string;
  playerClubLogoIndex?: number;
  ratio: DispatchRatio;
  speed: GameSpeed;
  muted: boolean;
  musicMuted: boolean;
  showMinimap: boolean;
  zenHud: boolean;
  onToggleMinimap: () => void;
  onToggleZenHud: () => void;
  onChangeRatio: (r: DispatchRatio) => void;
  onToggleSpeed: () => void;
  onToggleMute: () => void;
  onToggleMusic: () => void;
  onPause: () => void;
  onSelectAll: () => void;
  onUpgradeSelected: () => void;
  onZoomIn: () => void;
  onZoomOut: () => void;
  onResetZoom: () => void;
  onSetMapTheme: (theme: MapRenderTheme) => void;
  onSetNodeSizePreset: (preset: NodeSizePreset) => void;
  onRotateMap: () => void;
  onFocusHome: () => void;
  onMinimapFocus: (wx: number, wy: number) => void;
  onSelectWeapon: (weapon: WeaponId) => void;
  onToggleRally: () => void;
  onClearRallies: () => void;
  onChangeFormation: (formation: MarchFormation) => void;
  onCycleFormation: () => void;
  onToggleAirMode: () => void;
  onLaunchFighter: () => void;
}

const FORMATIONS: MarchFormation[] = ['arrow', 'line', 'squad'];
const WEAPON_SHORT_KEYS = ['Q', 'W', 'E', 'R', 'T', 'Y'];

function FormationGlyph({
  formation,
  active,
}: {
  formation: MarchFormation;
  active?: boolean;
}) {
  const fill = active ? '#ffffff' : '#1f2429';
  return (
    <svg width="15" height="15" viewBox="0 0 18 18" aria-hidden="true" className="shrink-0">
      {formation === 'arrow' && (
        <>
          <circle cx="9" cy="3.2" r="2" fill={active ? '#fde047' : '#2563eb'} />
          <circle cx="5.4" cy="8" r="1.7" fill={fill} />
          <circle cx="12.6" cy="8" r="1.7" fill={fill} />
          <circle cx="2.5" cy="13.2" r="1.65" fill={fill} />
          <circle cx="15.5" cy="13.2" r="1.65" fill={fill} />
        </>
      )}
      {formation === 'line' && (
        <>
          <circle cx="9" cy="2.7" r="1.9" fill={active ? '#fde047' : '#2563eb'} />
          <circle cx="9" cy="6.9" r="1.65" fill={fill} />
          <circle cx="9" cy="11.1" r="1.65" fill={fill} />
          <circle cx="9" cy="15.3" r="1.65" fill={fill} />
        </>
      )}
      {formation === 'squad' && (
        <>
          <circle cx="4.2" cy="4.4" r="1.6" fill={fill} />
          <circle cx="9" cy="4.4" r="1.75" fill={active ? '#fde047' : '#2563eb'} />
          <circle cx="13.8" cy="4.4" r="1.6" fill={fill} />
          <circle cx="4.2" cy="9.2" r="1.6" fill={fill} />
          <circle cx="9" cy="9.2" r="1.6" fill={fill} />
          <circle cx="13.8" cy="9.2" r="1.6" fill={fill} />
          <circle cx="4.2" cy="14" r="1.6" fill={fill} />
          <circle cx="9" cy="14" r="1.6" fill={fill} />
          <circle cx="13.8" cy="14" r="1.6" fill={fill} />
        </>
      )}
    </svg>
  );
}

const WEAPON_ICON: Record<WeaponId, typeof Flame> = {
  airstrike: Flame,
  emp: Zap,
  orbital: Sparkles,
  paratroop: Crosshair,
  minefield: Bomb,
  frenzy: Shield,
};

function TacticalMinimap({
  hud,
  playerColorId,
  label,
  homeTitle,
  hideTitle,
  onFocusPoint,
  onFocusHome,
  onClose,
}: {
  hud: HudSnapshot;
  playerColorId: string;
  label: string;
  homeTitle: string;
  hideTitle: string;
  onFocusPoint: (wx: number, wy: number) => void;
  onFocusHome: () => void;
  onClose: () => void;
}) {
  const [dragging, setDragging] = useState(false);
  const { worldW, worldH, viewX, viewY, viewW, viewH, nodes, crates } = hud.minimap;
  const isPortraitMap = worldH > worldW;

  const palette =
    hud.mapTheme === 'night'
      ? {
          frame: 'bg-[#0b1420]/92 border-[#38bdf8] text-[#e2e8f0]',
          header: 'border-[#38bdf8]/25 text-[#93c5fd]',
          svgBg: '#09111b',
          gridStroke: 'rgba(56, 189, 248, 0.16)',
          viewStroke: '#fde047',
          viewFill: 'rgba(253, 224, 71, 0.10)',
          nodeOutline: '#09111b',
        }
      : hud.mapTheme === 'blueprint'
        ? {
            frame: 'bg-[#0c2d4d]/92 border-[#7dd3fc] text-[#e0f2fe]',
            header: 'border-[#7dd3fc]/25 text-[#bae6fd]',
            svgBg: '#0a2540',
            gridStroke: 'rgba(186, 230, 253, 0.18)',
            viewStroke: '#ffffff',
            viewFill: 'rgba(255, 255, 255, 0.12)',
            nodeOutline: '#0a2540',
          }
        : {
            frame: 'bg-[#f6f5ef]/95 border-[#1f2429] text-[#1f2429]',
            header: 'border-[#1f2429]/15 text-[#4f5963]',
            svgBg: '#ede9da',
            gridStroke: 'rgba(31, 36, 41, 0.12)',
            viewStroke: '#2563eb',
            viewFill: 'rgba(37, 99, 235, 0.10)',
            nodeOutline: '#f6f5ef',
          };

  const forwardPointer = (e: React.PointerEvent<SVGSVGElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) return;
    const nx = Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width));
    const ny = Math.max(0, Math.min(1, (e.clientY - rect.top) / rect.height));
    onFocusPoint(nx * worldW, ny * worldH);
  };

  const clampVx = Math.max(0, Math.min(worldW, viewX));
  const clampVy = Math.max(0, Math.min(worldH, viewY));
  const clampVw = Math.max(40, Math.min(worldW - clampVx, viewW));
  const clampVh = Math.max(40, Math.min(worldH - clampVy, viewH));
  const dotR = Math.max(18, Math.min(worldW, worldH) * 0.029);

  return (
    <div
      className={`pointer-events-auto rounded-xl border-[1.5px] shadow-[2px_2px_0_#1f2429] p-1.5 backdrop-blur-xs select-none ${palette.frame} ${
        isPortraitMap ? 'w-[84px] sm:w-[96px]' : 'w-[146px] sm:w-[178px]'
      }`}
    >
      <div className={`flex items-center justify-between gap-1 pb-1 mb-1 border-b text-[9px] font-bold ${palette.header}`}>
        <span className="truncate uppercase tracking-wider">{label}</span>
        <div className="flex items-center gap-0.5 shrink-0">
          {hud.supplyCrateCount > 0 && (
            <span className="inline-flex items-center gap-0.5 px-1 rounded bg-[#f59e0b]/25 text-[#f59e0b] font-mono-num">
              <Package className="w-2.5 h-2.5" />
              {hud.supplyCrateCount}
            </span>
          )}
          <button
            type="button"
            onClick={onFocusHome}
            title={homeTitle}
            className="w-4 h-4 rounded flex items-center justify-center hover:bg-black/10 cursor-pointer touch-manipulation"
          >
            <Compass className="w-2.5 h-2.5" />
          </button>
          <button
            type="button"
            onClick={onClose}
            title={hideTitle}
            className="w-4 h-4 rounded flex items-center justify-center hover:bg-black/10 cursor-pointer touch-manipulation"
          >
            <X className="w-2.5 h-2.5" />
          </button>
        </div>
      </div>

      <svg
        viewBox={`0 0 ${worldW} ${worldH}`}
        className={`w-full block rounded-md border border-black/20 cursor-crosshair touch-none ${
          isPortraitMap ? 'max-h-[144px]' : 'max-h-[104px]'
        }`}
        onPointerDown={(e) => {
          e.stopPropagation();
          e.currentTarget.setPointerCapture(e.pointerId);
          setDragging(true);
          forwardPointer(e);
        }}
        onPointerMove={(e) => {
          if (!dragging) return;
          forwardPointer(e);
        }}
        onPointerUp={(e) => {
          if (dragging) {
            setDragging(false);
            if (e.currentTarget.hasPointerCapture(e.pointerId)) {
              e.currentTarget.releasePointerCapture(e.pointerId);
            }
          }
        }}
        onPointerCancel={() => setDragging(false)}
      >
        <rect x={0} y={0} width={worldW} height={worldH} fill={palette.svgBg} />
        <line x1={worldW * 0.5} y1={0} x2={worldW * 0.5} y2={worldH} stroke={palette.gridStroke} strokeWidth={4} />
        <line x1={0} y1={worldH * 0.5} x2={worldW} y2={worldH * 0.5} stroke={palette.gridStroke} strokeWidth={4} />

        {nodes.map((n, idx) => {
          const vis = resolveFactionVisual(n.owner, playerColorId);
          return (
            <circle
              key={idx}
              cx={n.x}
              cy={n.y}
              r={dotR}
              fill={vis.color}
              stroke={palette.nodeOutline}
              strokeWidth={6}
            />
          );
        })}

        {crates.map((c, idx) => (
          <rect
            key={`crate-${idx}`}
            x={c.x - 16}
            y={c.y - 16}
            width={32}
            height={32}
            rx={4}
            fill="#fbbf24"
            stroke="#1f2429"
            strokeWidth={6}
            transform={`rotate(45 ${c.x} ${c.y})`}
          />
        ))}

        <rect
          x={clampVx}
          y={clampVy}
          width={clampVw}
          height={clampVh}
          fill={palette.viewFill}
          stroke={palette.viewStroke}
          strokeWidth={10}
          rx={10}
        />
      </svg>
    </div>
  );
}

const MAP_THEMES: MapRenderTheme[] = ['paper', 'night', 'blueprint'];
const NODE_SIZE_PRESETS: NodeSizePreset[] = ['compact', 'normal', 'large'];

export function GameHud({
  meta,
  hud,
  language,
  playerColorId = 'blue',
  playerClubLogoIndex = 0,
  ratio,
  speed,
  muted,
  musicMuted,
  showMinimap,
  zenHud,
  onToggleMinimap,
  onToggleZenHud,
  onChangeRatio,
  onToggleSpeed,
  onToggleMute,
  onToggleMusic,
  onPause,
  onSelectAll,
  onUpgradeSelected,
  onZoomIn,
  onZoomOut,
  onResetZoom,
  onSetMapTheme,
  onSetNodeSizePreset,
  onRotateMap,
  onFocusHome,
  onMinimapFocus,
  onSelectWeapon,
  onToggleRally,
  onClearRallies,
  onChangeFormation,
  onCycleFormation,
  onToggleAirMode,
  onLaunchFighter,
}: GameHudProps) {
  const [compactHud, setCompactHud] = useState(false);
  const [mapMenuOpen, setMapMenuOpen] = useState(false);
  const t = I18N[language];
  const title = language === 'vi' ? meta.titleVi : meta.titleEn;
  const sectorSeed = getSectorSeed(meta.sectorId);
  const airliftReady = hud.weaponEnergy >= 10 || hud.airMode;
  const fighterReady = hud.fighterCooldown <= 0.05 && hud.weaponEnergy >= 22;
  const hasWaterTerrain =
    meta.terrain?.theme === 'ocean' ||
    (meta.terrain?.rivers && meta.terrain.rivers.length > 0);

  if (zenHud) {
    return (
      <div className="fixed inset-0 z-20 pointer-events-none flex items-start justify-end hud-safe-inset">
        <div className="flex items-center gap-1.5 pointer-events-auto">
          <button
            type="button"
            onClick={onToggleZenHud}
            title={`${t.showHudBtn} (H)`}
            className="btn-ink-paper min-h-[38px] px-3 rounded-xl sm:rounded-lg text-xs font-bold flex items-center gap-1.5 cursor-pointer touch-manipulation"
          >
            <Eye className="w-3.5 h-3.5 text-[#2563eb]" />
            <span>{t.showHudBtn}</span>
            <span className="hidden sm:inline text-[#64748b] font-mono-num">(H)</span>
          </button>
          <button
            type="button"
            onClick={onPause}
            aria-label={t.pause}
            className="btn-ink-paper min-h-[38px] min-w-[38px] flex items-center justify-center rounded-xl sm:rounded-lg cursor-pointer touch-manipulation"
          >
            <Pause className="w-4 h-4" />
          </button>
        </div>
      </div>
    );
  }

  const totalForce = hud.activeFactions.reduce(
    (sum, f) => sum + (hud.factionUnits[f] ?? 0),
    0
  );
  const energyPct = Math.max(
    0,
    Math.min(100, (hud.weaponEnergy / Math.max(1, hud.maxWeaponEnergy)) * 100)
  );
  const moraleBonusPct =
    hud.moraleTier === 4
      ? 35
      : hud.moraleTier === 3
        ? 24
        : hud.moraleTier === 2
          ? 16
          : hud.moraleTier === 1
            ? 8
            : 0;
  const moraleStarsText =
    '★'.repeat(hud.moraleTier) + '☆'.repeat(4 - hud.moraleTier);
  const showMoraleRow = hud.morale > 0 || hud.moraleTier > 0;
  const showWeatherRow = hud.weatherType !== 'clear' && hud.weatherIntensity > 0.12;
  const weatherPenalty = Math.max(1, Math.round((1 - hud.weatherSpeedMultiplier) * 100));

  return (
    <div className="fixed inset-0 z-20 pointer-events-none flex flex-col justify-between hud-safe-inset">
      {/* Top Perimeter Bar (Compact & Collapsible so it never covers bases on phones) */}
      <div className="flex flex-col gap-1.5">
        <div className="flex items-start justify-between gap-2 sm:gap-3">
          {/* Top-Left: Sector, Force Counts & Compact Weather */}
          <div className="surface-hud rounded-xl sm:rounded-lg px-2 sm:px-3 py-1 sm:py-1.5 pointer-events-auto flex-1 min-w-0 max-w-[54vw] sm:max-w-[350px] sm:flex-initial sm:min-w-[244px]">
            <div className="flex items-center justify-between gap-1.5 text-[11px] sm:text-xs">
              <span className="font-bold text-[#1f2429] truncate">{title}</span>
              <div className="flex items-center gap-1 shrink-0">
                <span className="font-mono-num font-bold text-[#1d4ed8]">
                  {formatTime(hud.elapsedSec)}
                </span>
                <button
                  type="button"
                  onClick={() => setCompactHud((v) => !v)}
                  aria-label={compactHud ? t.expandHud : t.collapseHud}
                  title={compactHud ? t.expandHud : t.collapseHud}
                  className="w-5 h-5 rounded flex items-center justify-center text-[#4f5963] hover:text-[#1f2429] hover:bg-[#e2e1d8]/60 cursor-pointer touch-manipulation"
                >
                  {compactHud ? (
                    <ChevronDown className="w-3.5 h-3.5" />
                  ) : (
                    <ChevronUp className="w-3.5 h-3.5" />
                  )}
                </button>
              </div>
            </div>

            {!compactHud && (
              /* Segmented Force Tug-of-War Bar */
              <div className="mt-1 h-1.5 w-full bg-[#dcdcd2] rounded-sm overflow-hidden flex border border-[#1f2429]/60">
                {hud.activeFactions.map((f) => {
                  const count = hud.factionUnits[f] ?? 0;
                  const pct = totalForce > 0 ? (count / totalForce) * 100 : 0;
                  if (pct <= 0) return null;
                  return (
                    <div
                      key={f}
                      style={{
                        width: `${pct}%`,
                        backgroundColor: resolveFactionVisual(f, playerColorId).color,
                      }}
                      className="h-full transition-[width] duration-150"
                    />
                  );
                })}
              </div>
            )}

            {/* Compact Tabular Faction Counts (+ inline weather badge when collapsed) */}
            <div className="mt-1 flex items-center justify-between gap-1.5 text-[10px] sm:text-[11px] font-mono-num text-[#4f5963]">
              <div className="flex items-center flex-wrap gap-x-2 sm:gap-x-3 gap-y-0.5 min-w-0">
                {hud.activeFactions.map((f) => {
                  const vis = resolveFactionVisual(f, playerColorId);
                  const clubIdx = resolveFactionClubLogoIndex(f, playerClubLogoIndex, sectorSeed);
                  const count = hud.factionUnits[f] ?? 0;
                  const nodes = hud.factionNodes[f] ?? 0;
                  return (
                    <span key={f} className="flex items-center gap-0.5 sm:gap-1 whitespace-nowrap">
                      <ClubCrestBadge
                        index={clubIdx}
                        size={14}
                        color={vis.color}
                        dark={vis.dark}
                        bright={vis.bright}
                      />
                      <span className={count === 0 ? 'opacity-40' : 'text-[#1f2429] font-bold'}>
                        {count}
                      </span>
                      <span className="text-[#697480] hidden sm:inline">({nodes})</span>
                    </span>
                  );
                })}
              </div>
              {compactHud && showWeatherRow && (
                <span className="flex items-center gap-0.5 text-[10px] font-bold text-[#b45309] shrink-0">
                  {hud.weatherType === 'rain' ? (
                    <CloudRain className="w-3 h-3 text-[#0284c7]" />
                  ) : (
                    <Snowflake className="w-3 h-3 text-[#2563eb]" />
                  )}
                  <span>-{weatherPenalty}%</span>
                </span>
              )}
            </div>

            {/* Single Combined Morale, Overdrive & Weather Line (keeps vertical footprint tiny on mobile) */}
            {!compactHud && (showMoraleRow || showWeatherRow || hud.overdriveSec > 0) && (
              <div className="mt-0.5 pt-0.5 border-t border-[#1f2429]/12 flex items-center justify-between gap-2 text-[10px] sm:text-[11px] font-mono-num">
                <div className="flex items-center gap-1.5 min-w-0">
                  {showMoraleRow && (
                    <span className="text-[#4f5963] font-semibold truncate">
                      <span className={hud.moraleTier > 0 ? 'text-[#d97706]' : 'text-[#94a3b8]'}>
                        {moraleStarsText}
                      </span>{' '}
                      <strong className="text-[#1f2429]">
                        {moraleBonusPct > 0 ? `+${moraleBonusPct}%` : `${hud.morale}%`}
                      </strong>
                    </span>
                  )}
                  {hud.overdriveSec > 0 && (
                    <span className="inline-flex items-center gap-0.5 px-1.5 py-0.2 rounded bg-[#fef3c7] border border-[#d97706]/50 text-[#b45309] font-bold text-[10px] shrink-0">
                      <Zap className="w-2.5 h-2.5 fill-[#f59e0b]" />
                      {t.overdriveTag} {Math.ceil(hud.overdriveSec)}s
                    </span>
                  )}
                </div>

                {showWeatherRow && (
                  <span className="flex items-center gap-1 font-semibold text-[#1f2429] shrink-0">
                    {hud.weatherType === 'rain' ? (
                      <CloudRain className="w-3 h-3 text-[#0284c7] shrink-0" />
                    ) : (
                      <Snowflake className="w-3 h-3 text-[#2563eb] shrink-0" />
                    )}
                    <span className="hidden sm:inline">
                      {hud.weatherType === 'rain' ? t.weatherRain : t.weatherSnow}
                    </span>
                    <span className="text-[#b45309] font-bold">-{weatherPenalty}%</span>
                  </span>
                )}
              </div>
            )}
          </div>

          {/* Top-Right: Tactical Controls */}
          <div className="flex items-center gap-1.5 sm:gap-2 shrink-0 pointer-events-auto">
            {/* Send Ratio Segmented Control (Desktop/Tablet Top-Right) */}
            <div
              className="surface-hud hidden sm:flex items-center rounded-lg p-1"
              aria-label={t.sendRatio}
            >
              {([0.5, 0.75, 1] as DispatchRatio[]).map((r) => (
                <button
                  key={r}
                  type="button"
                  onClick={() => onChangeRatio(r)}
                  className={`px-2.5 min-h-[38px] text-xs font-mono-num font-bold rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer touch-manipulation ${
                    ratio === r
                      ? 'bg-[#2563eb] text-white shadow-xs'
                      : 'text-[#4f5963] hover:text-[#1f2429]'
                  }`}
                >
                  {Math.round(r * 100)}%
                </button>
              ))}
            </div>

            {/* Flexible Map View Controls Popover + Minimap Quick Toggle */}
            <div className="relative flex items-center gap-1 shrink-0">
              <button
                type="button"
                onClick={() => setMapMenuOpen((v) => !v)}
                aria-expanded={mapMenuOpen}
                title={t.mapViewBtn}
                className={`min-h-[42px] sm:min-h-[44px] px-2 sm:px-2.5 rounded-xl sm:rounded-lg border-[1.5px] border-[#1f2429] shadow-[2px_2px_0_#1f2429] text-xs font-bold flex items-center gap-1.5 transition-all whitespace-nowrap shrink-0 cursor-pointer touch-manipulation ${
                  mapMenuOpen ? 'bg-[#1f2429] text-white' : 'bg-[#f6f5ef] hover:bg-[#efeee6] text-[#1f2429]'
                }`}
              >
                <MapIcon className="w-3.5 h-3.5 shrink-0" />
                <span className="hidden md:inline">{t.mapViewBtn}</span>
              </button>

              {mapMenuOpen && (
                <div className="surface-hud absolute right-0 top-[calc(100%+8px)] w-[250px] sm:w-[272px] rounded-xl p-3 flex flex-col gap-2.5 z-30 shadow-[4px_4px_0_#1f2429]">
                  <div>
                    <div className="text-[10px] uppercase tracking-wider font-bold text-[#64748b] mb-1">
                      {t.mapThemeLabel}
                    </div>
                    <div className="grid grid-cols-3 gap-1">
                      {MAP_THEMES.map((theme) => (
                        <button
                          key={theme}
                          type="button"
                          onClick={() => onSetMapTheme(theme)}
                          className={`px-1.5 py-1.5 rounded-lg text-[11px] font-bold border transition-colors cursor-pointer touch-manipulation ${
                            hud.mapTheme === theme
                              ? 'bg-[#2563eb] text-white border-[#1f2429]'
                              : 'bg-[#f7f6f0] text-[#1f2429] border-[#1f2429]/25 hover:bg-[#eae8de]'
                          }`}
                        >
                          {t.mapThemes[theme]}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div>
                    <div className="text-[10px] uppercase tracking-wider font-bold text-[#64748b] mb-1">
                      {t.nodeSizeLabel}
                    </div>
                    <div className="grid grid-cols-3 gap-1">
                      {NODE_SIZE_PRESETS.map((preset) => (
                        <button
                          key={preset}
                          type="button"
                          onClick={() => onSetNodeSizePreset(preset)}
                          className={`px-1.5 py-1.5 rounded-lg text-[11px] font-bold border transition-colors cursor-pointer touch-manipulation ${
                            hud.nodeSizePreset === preset
                              ? 'bg-[#1f2429] text-white border-[#1f2429]'
                              : 'bg-[#f7f6f0] text-[#1f2429] border-[#1f2429]/25 hover:bg-[#eae8de]'
                          }`}
                        >
                          {t.nodeSizes[preset]}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-1.5 pt-1 border-t border-[#1f2429]/12">
                    <button
                      type="button"
                      onClick={onRotateMap}
                      className={`px-2 py-1.5 rounded-lg text-[11px] font-bold border flex items-center justify-center gap-1 cursor-pointer touch-manipulation ${
                        hud.isPortraitRotated
                          ? 'bg-[#0284c7] text-white border-[#1f2429]'
                          : 'bg-[#f7f6f0] text-[#1f2429] border-[#1f2429]/25 hover:bg-[#eae8de]'
                      }`}
                    >
                      <RotateCw className="w-3 h-3 shrink-0" />
                      <span className="truncate">{t.rotateMapBtn}</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        onFocusHome();
                        setMapMenuOpen(false);
                      }}
                      className="px-2 py-1.5 rounded-lg text-[11px] font-bold border bg-[#f7f6f0] text-[#1f2429] border-[#1f2429]/25 hover:bg-[#eae8de] flex items-center justify-center gap-1 cursor-pointer touch-manipulation"
                    >
                      <Compass className="w-3 h-3 shrink-0 text-[#2563eb]" />
                      <span className="truncate">{t.centerHomeBtn}</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        onResetZoom();
                        setMapMenuOpen(false);
                      }}
                      className="px-2 py-1.5 rounded-lg text-[11px] font-bold border bg-[#f7f6f0] text-[#1f2429] border-[#1f2429]/25 hover:bg-[#eae8de] flex items-center justify-center gap-1 cursor-pointer touch-manipulation"
                    >
                      <Maximize2 className="w-3 h-3 shrink-0" />
                      <span className="truncate">{t.fitMapBtn}</span>
                    </button>
                    <button
                      type="button"
                      onClick={onToggleMinimap}
                      className={`px-2 py-1.5 rounded-lg text-[11px] font-bold border flex items-center justify-center gap-1 cursor-pointer touch-manipulation ${
                        showMinimap
                          ? 'bg-[#2563eb] text-white border-[#1f2429]'
                          : 'bg-[#f7f6f0] text-[#1f2429] border-[#1f2429]/25 hover:bg-[#eae8de]'
                      }`}
                    >
                      <MapIcon className="w-3 h-3 shrink-0" />
                      <span className="truncate">{t.minimapToggleBtn}</span>
                    </button>
                  </div>

                  <button
                    type="button"
                    onClick={() => {
                      setMapMenuOpen(false);
                      onToggleZenHud();
                    }}
                    className="w-full px-2 py-1.5 rounded-lg text-[11px] font-bold border bg-[#eae8de] hover:bg-[#dfddd2] text-[#1f2429] border-[#1f2429]/25 flex items-center justify-center gap-1.5 cursor-pointer touch-manipulation"
                  >
                    <EyeOff className="w-3 h-3 shrink-0" />
                    <span>{t.zenHudBtn}</span>
                  </button>
                </div>
              )}
            </div>

            {/* Zoom Controls (- / 1.4x / +) */}
            <div className="surface-hud flex items-center rounded-xl sm:rounded-lg p-0.5 shrink-0">
              <button
                type="button"
                onClick={onZoomOut}
                disabled={hud.zoom <= 0.84}
                aria-label={language === 'vi' ? 'Thu nhỏ bản đồ' : 'Zoom out'}
                className="min-h-[38px] min-w-[32px] sm:min-h-[40px] sm:min-w-[36px] flex items-center justify-center rounded-lg text-[#1f2429] disabled:opacity-35 active:bg-[#e2e1d8] cursor-pointer touch-manipulation"
              >
                <ZoomOut className="w-3.5 h-3.5" />
              </button>
              {Math.abs(hud.zoom - 1) > 0.04 && (
                <button
                  type="button"
                  onClick={onResetZoom}
                  title={language === 'vi' ? 'Đặt lại thu phóng (1x)' : 'Reset zoom (1x)'}
                  className="min-h-[38px] sm:min-h-[40px] px-1.5 text-[11px] font-mono-num font-bold text-[#2563eb] cursor-pointer touch-manipulation"
                >
                  {hud.zoom.toFixed(1)}x
                </button>
              )}
              <button
                type="button"
                onClick={onZoomIn}
                disabled={hud.zoom >= 2.58}
                aria-label={language === 'vi' ? 'Phóng to bản đồ' : 'Zoom in'}
                className="min-h-[38px] min-w-[32px] sm:min-h-[40px] sm:min-w-[36px] flex items-center justify-center rounded-lg text-[#1f2429] disabled:opacity-35 active:bg-[#e2e1d8] cursor-pointer touch-manipulation"
              >
                <ZoomIn className="w-3.5 h-3.5" />
              </button>
            </div>

            {/* Speed Toggle (0.75x Slow / 1x / 1.5x / 2x) */}
            <button
              type="button"
              onClick={onToggleSpeed}
              title={`${t.speed} (S)`}
              className={`min-h-[42px] sm:min-h-[44px] px-2 sm:px-3.5 rounded-xl sm:rounded-lg border-[1.5px] border-[#1f2429] shadow-[2px_2px_0_#1f2429] text-xs font-mono-num font-bold transition-all whitespace-nowrap shrink-0 cursor-pointer touch-manipulation ${
                speed === 0.75
                  ? 'bg-[#0284c7] text-white'
                  : speed === 1
                    ? 'bg-[#f6f5ef] text-[#1f2429]'
                    : speed === 1.5
                      ? 'bg-[#f59e0b] text-[#1f2429]'
                      : 'bg-[#2563eb] text-white'
              }`}
            >
              {speed}x
            </button>

            {/* Music Toggle */}
            <button
              type="button"
              onClick={onToggleMusic}
              aria-label={musicMuted || muted ? t.musicOff : t.musicOn}
              title={musicMuted || muted ? t.musicOff : t.musicOn}
              className={`btn-ink-paper min-h-[42px] min-w-[40px] sm:min-h-[44px] sm:min-w-[44px] flex items-center justify-center rounded-xl sm:rounded-lg transition-all shrink-0 cursor-pointer touch-manipulation ${
                musicMuted || muted ? 'text-[#7c8791] opacity-75' : 'text-[#2563eb]'
              }`}
            >
              <Music className="w-4 h-4" />
            </button>

            {/* Mute Toggle */}
            <button
              type="button"
              onClick={onToggleMute}
              aria-label={muted ? t.soundOff : t.soundOn}
              className="btn-ink-paper min-h-[42px] min-w-[40px] sm:min-h-[44px] sm:min-w-[44px] flex items-center justify-center rounded-xl sm:rounded-lg transition-all shrink-0 cursor-pointer touch-manipulation"
            >
              {muted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
            </button>

            {/* Pause */}
            <button
              type="button"
              onClick={onPause}
              aria-label={t.pause}
              className="btn-ink-paper min-h-[42px] min-w-[40px] sm:min-h-[44px] sm:min-w-[44px] sm:px-3.5 flex items-center justify-center gap-1.5 rounded-xl sm:rounded-lg text-xs font-bold transition-all whitespace-nowrap shrink-0 cursor-pointer touch-manipulation"
            >
              <Pause className="w-4 h-4 sm:w-3.5 sm:h-3.5" />
              <span className="hidden sm:inline">{t.pause}</span>
            </button>
          </div>
        </div>

        {/* Armed Airlift Mode Banner */}
        {!hud.activeWeapon && hud.airMode && (
          <div className="flex justify-center pointer-events-none">
            <div className="pointer-events-auto bg-[#1f2429] text-[#f7f6f0] border-[1.5px] border-[#0ea5e9] shadow-[2px_2px_0_#1f2429] rounded-xl sm:rounded-lg px-2.5 sm:px-3 py-1 text-[11px] sm:text-xs font-bold flex items-center gap-2 max-w-[92vw]">
              <Plane className="w-3.5 h-3.5 shrink-0 text-[#38bdf8] animate-pulse" />
              <span className="truncate">
                <span className="text-[#7dd3fc]">{t.airliftBtn}:</span> {t.airModeHint}
              </span>
              <button
                type="button"
                onClick={onToggleAirMode}
                className="ml-1 px-2 py-0.5 rounded bg-[#38bdf8] hover:bg-[#7dd3fc] text-[#1f2429] text-[10px] sm:text-[11px] font-bold shrink-0 cursor-pointer touch-manipulation"
              >
                {t.cancel}
              </button>
            </div>
          </div>
        )}

        {/* Armed Rally Line Mode Banner */}
        {!hud.activeWeapon && !hud.airMode && hud.rallyArmed && (
          <div className="flex justify-center pointer-events-none">
            <div className="pointer-events-auto bg-[#1f2429] text-[#f7f6f0] border-[1.5px] border-[#38bdf8] shadow-[2px_2px_0_#1f2429] rounded-xl sm:rounded-lg px-2.5 sm:px-3 py-1 text-[11px] sm:text-xs font-bold flex items-center gap-2 max-w-[92vw]">
              <Route className="w-3.5 h-3.5 shrink-0 text-[#38bdf8] animate-pulse" />
              <span className="truncate">
                <span className="text-[#7dd3fc]">{t.rallyBtn}:</span> {t.rallyAimHint}
              </span>
              <button
                type="button"
                onClick={onToggleRally}
                className="ml-1 px-2 py-0.5 rounded bg-[#38bdf8] hover:bg-[#7dd3fc] text-[#1f2429] text-[10px] sm:text-[11px] font-bold shrink-0 cursor-pointer touch-manipulation"
              >
                {t.cancel}
              </button>
            </div>
          </div>
        )}

        {/* Armed Tactical Weapon Targeting Banner */}
        {hud.activeWeapon && (() => {
          const armedDef = WEAPON_DEFS.find((w) => w.id === hud.activeWeapon);
          const ArmedIcon = armedDef ? WEAPON_ICON[armedDef.id] : Crosshair;
          const armedName = armedDef
            ? language === 'vi'
              ? armedDef.nameVi
              : armedDef.nameEn
            : '';
          return (
            <div className="flex justify-center pointer-events-none">
              <div className="pointer-events-auto bg-[#1f2429] text-[#f7f6f0] border-[1.5px] border-[#f59e0b] shadow-[2px_2px_0_#1f2429] rounded-xl sm:rounded-lg px-2.5 sm:px-3 py-1 text-[11px] sm:text-xs font-bold flex items-center gap-2 max-w-[92vw]">
                <ArmedIcon
                  className="w-3.5 h-3.5 shrink-0 animate-pulse"
                  style={{ color: armedDef?.accent ?? '#f59e0b' }}
                />
                <span className="truncate">
                  <span className="text-[#fde047]">{armedName}:</span> {t.weaponSelectHint}
                </span>
                <button
                  type="button"
                  onClick={() => onSelectWeapon(hud.activeWeapon!)}
                  className="ml-1 px-2 py-0.5 rounded bg-[#f59e0b] hover:bg-[#fbbf24] text-[#1f2429] text-[10px] sm:text-[11px] font-bold shrink-0 cursor-pointer touch-manipulation"
                >
                  {language === 'vi' ? 'Hủy' : 'Cancel'}
                </button>
              </div>
            </div>
          );
        })()}
      </div>

      {/* Middle Perimeter: Slim Vertical Tactical Weapons Rail (Left Edge) */}
      <div className="flex-1 min-h-0 flex items-center justify-start py-1.5">
        <div
          className="surface-hud pointer-events-auto rounded-xl sm:rounded-lg p-1 flex flex-col items-center gap-1 w-[44px] sm:w-[54px] max-h-full overflow-y-auto scrollbar-none"
          aria-label={t.weaponsSectionTitle}
        >
          {/* Compact Weapon Energy Meter + Combo Streak */}
          <div
            className="w-full flex flex-col items-center pb-1 border-b border-[#1f2429]/15 shrink-0"
            title={`${language === 'vi' ? 'Năng lượng' : 'Energy'}: ${Math.floor(hud.weaponEnergy)}/${hud.maxWeaponEnergy}`}
          >
            <div className="flex items-center justify-center gap-0.5 text-[9px] font-mono-num font-bold text-[#1f2429] leading-none">
              <Zap className="w-2.5 h-2.5 text-[#d97706] fill-[#f59e0b] shrink-0" />
              <span>{Math.floor(hud.weaponEnergy)}</span>
            </div>
            {hud.comboCount >= 2 && (
              <div className="mt-0.5 text-[9px] font-mono-num font-extrabold text-[#b45309] leading-none">
                x{hud.comboCount}
              </div>
            )}
            <div className="mt-1 h-1 w-full bg-[#dcdcd2] rounded-xs overflow-hidden border border-[#1f2429]/60">
              <div
                className="h-full bg-[#f59e0b] transition-[width] duration-150"
                style={{ width: `${energyPct}%` }}
              />
            </div>
          </div>

          {/* 6 Compact Tactical Weapons with Keyboard Shortcuts */}
          {WEAPON_DEFS.map((w, idx) => {
            const Icon = WEAPON_ICON[w.id];
            const cd = hud.weaponCooldowns[w.id] ?? 0;
            const isArmed = hud.activeWeapon === w.id;
            const ready = cd <= 0.05 && hud.weaponEnergy >= w.energyCost;
            const fullName = language === 'vi' ? w.nameVi : w.nameEn;
            const desc = language === 'vi' ? w.descVi : w.descEn;
            const keyHint = `${WEAPON_SHORT_KEYS[idx]}/${idx + 4}`;

            return (
              <button
                key={w.id}
                type="button"
                onClick={() => onSelectWeapon(w.id)}
                disabled={!ready && !isArmed}
                aria-label={`${fullName} [${keyHint}] (${w.energyCost})`}
                aria-pressed={isArmed}
                title={`${fullName} [${keyHint}] (${w.energyCost}) — ${desc}`}
                className={`relative w-full min-h-[30px] sm:min-h-[36px] py-0.5 px-0.5 rounded-lg border-[1.5px] font-bold flex flex-col items-center justify-center gap-0.5 transition-all shrink-0 touch-manipulation ${
                  isArmed
                    ? 'bg-[#1f2429] text-white border-[#f59e0b] ring-2 ring-[#f59e0b] scale-[1.04] cursor-pointer'
                    : ready
                      ? 'bg-[#f7f6f0] hover:bg-[#efeee6] text-[#1f2429] border-[#1f2429] shadow-[1.5px_1.5px_0_#1f2429] cursor-pointer'
                      : 'bg-[#e6e7df] text-[#7a848e] border-[#1f2429]/30 opacity-65 cursor-not-allowed'
                }`}
              >
                <span
                  className={`hidden sm:block absolute top-0.5 left-1 text-[8px] font-mono-num leading-none ${
                    isArmed ? 'text-[#fde047]' : 'text-[#64748b]'
                  }`}
                >
                  {WEAPON_SHORT_KEYS[idx]}
                </span>
                {isArmed && (
                  <span className="absolute -top-0.5 -right-0.5 w-2 h-2 rounded-full bg-[#f59e0b] border border-[#1f2429] animate-ping" />
                )}
                <Icon
                  className="w-3.5 h-3.5 shrink-0"
                  style={{ color: isArmed ? '#fde047' : ready ? w.accent : '#7a848e' }}
                />
                <span
                  className={`font-mono-num text-[9px] leading-none px-0.5 rounded ${
                    isArmed
                      ? 'text-[#fde047]'
                      : cd > 0.05
                        ? 'text-[#b45309]'
                        : ready
                          ? 'text-[#4f5963]'
                          : 'text-[#7a848e]'
                  }`}
                >
                  {cd > 0.05 ? `${Math.ceil(cd)}s` : w.energyCost}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Bottom Perimeter Thumb Dock */}
      <div className="flex flex-col gap-1.5 sm:gap-2">
        {/* Interactive Tactical Minimap (bottom-left above dock, toggleable via N or Map menu) */}
        {showMinimap && hud.minimap.nodes.length > 0 && (
          <div className="flex items-end justify-start">
            <TacticalMinimap
              hud={hud}
              playerColorId={playerColorId}
              label={t.mapViewBtn}
              homeTitle={t.centerHomeBtn}
              hideTitle={t.minimapToggleBtn}
              onFocusPoint={onMinimapFocus}
              onFocusHome={onFocusHome}
              onClose={onToggleMinimap}
            />
          </div>
        )}

        {/* Mobile Compact Air Force + Marching Formation Strip */}
        <div className="flex sm:hidden items-center justify-end gap-1.5">
          <button
            type="button"
            onClick={onToggleAirMode}
            disabled={!airliftReady}
            aria-pressed={hud.airMode}
            title={`${t.airliftBtn} (K) · 10⚡`}
            className={`pointer-events-auto min-h-[38px] px-2.5 rounded-xl border-[1.5px] text-[11px] font-bold flex items-center gap-1 transition-all whitespace-nowrap shrink-0 touch-manipulation ${
              hud.airMode
                ? 'bg-[#0284c7] border-[#1f2429] text-white shadow-[2px_2px_0_#1f2429] cursor-pointer'
                : airliftReady
                  ? 'bg-[#f7f6f0] border-[#1f2429] text-[#1f2429] shadow-[2px_2px_0_#1f2429] cursor-pointer'
                  : 'bg-[#e6e7df] border-[#1f2429]/30 text-[#7a848e] opacity-65 cursor-not-allowed'
            }`}
          >
            <Plane className="w-3.5 h-3.5 shrink-0" />
            <span>{t.airliftShort}</span>
            <span className="font-mono-num text-[10px] opacity-80">10</span>
          </button>

          <button
            type="button"
            onClick={onLaunchFighter}
            disabled={!fighterReady}
            title={`${t.fighterBtn} (G) · 22⚡`}
            className={`pointer-events-auto min-h-[38px] px-2.5 rounded-xl border-[1.5px] text-[11px] font-bold flex items-center gap-1 transition-all whitespace-nowrap shrink-0 touch-manipulation ${
              fighterReady
                ? 'bg-[#f7f6f0] border-[#1f2429] text-[#1f2429] shadow-[2px_2px_0_#1f2429] cursor-pointer'
                : 'bg-[#e6e7df] border-[#1f2429]/30 text-[#7a848e] opacity-65 cursor-not-allowed'
            }`}
          >
            <Send className="w-3.5 h-3.5 text-[#0284c7] shrink-0" />
            <span>{t.fighterShort}</span>
            <span className="font-mono-num text-[10px] opacity-80">
              {hud.fighterCooldown > 0.05 ? `${Math.ceil(hud.fighterCooldown)}s` : '22'}
            </span>
          </button>

          <button
            type="button"
            onClick={onCycleFormation}
            title={`${t.formationHotkeyHint}: ${t.formationDescs[hud.formation]}`}
            className="btn-ink-paper pointer-events-auto min-h-[38px] px-2.5 rounded-xl text-[11px] font-bold flex items-center gap-1.5 transition-all whitespace-nowrap shrink-0 cursor-pointer touch-manipulation"
          >
            <FormationGlyph formation={hud.formation} />
            <span>{t.formations[hud.formation]}</span>
          </button>
        </div>

        {/* Standard Action & Context Bar */}
        <div className="flex items-end justify-between gap-2 sm:gap-3">
          <div className="flex items-center justify-between sm:justify-start w-full sm:w-auto gap-1.5 sm:gap-2 pointer-events-auto">
            {/* Mobile Thumb-First Send Ratio Control */}
            <div
              className="surface-hud flex sm:hidden items-center rounded-xl p-1 shrink-0"
              aria-label={t.sendRatio}
            >
              {([0.5, 0.75, 1] as DispatchRatio[]).map((r) => (
                <button
                  key={r}
                  type="button"
                  onClick={() => onChangeRatio(r)}
                  className={`px-2.5 min-h-[38px] text-[11px] font-mono-num font-bold rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer touch-manipulation ${
                    ratio === r
                      ? 'bg-[#2563eb] text-white shadow-xs'
                      : 'text-[#4f5963] active:bg-[#e2e1d8]'
                  }`}
                >
                  {Math.round(r * 100)}%
                </button>
              ))}
            </div>

            <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
              <button
                type="button"
                onClick={onSelectAll}
                className="btn-ink-paper min-h-[42px] sm:min-h-[44px] px-2.5 sm:px-3.5 rounded-xl sm:rounded-lg text-[11px] sm:text-xs font-bold flex items-center gap-1.5 sm:gap-2 transition-all whitespace-nowrap shrink-0 cursor-pointer touch-manipulation"
              >
                <Layers className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-[#2563eb] shrink-0" />
                <span className="min-[380px]:hidden">{language === 'vi' ? 'Tất cả' : 'All'}</span>
                <span className="hidden min-[380px]:inline">
                  {language === 'vi' ? 'Chọn tất cả' : 'Select All'}
                </span>
                <span className="hidden sm:inline text-[#68737e]">(A)</span>
              </button>

              {hud.selectedCount > 0 && hud.upgradeableCount > 0 && (
                <button
                  type="button"
                  onClick={onUpgradeSelected}
                  className="min-h-[42px] sm:min-h-[44px] px-2.5 sm:px-3.5 rounded-xl sm:rounded-lg bg-[#f59e0b] hover:bg-[#d97706] border-[1.5px] border-[#1f2429] shadow-[2px_2px_0_#1f2429] sm:shadow-[3px_3px_0_#1f2429] text-[11px] sm:text-xs font-bold text-[#1f2429] flex items-center gap-1.5 sm:gap-2 transition-all whitespace-nowrap shrink-0 cursor-pointer touch-manipulation"
                >
                  <ArrowUpCircle className="w-3.5 h-3.5 sm:w-4 sm:h-4 shrink-0" />
                  <span>{language === 'vi' ? 'Nâng cấp' : 'Upgrade'}</span>
                  <span className="hidden sm:inline">(U)</span>
                </button>
              )}

              {hud.selectedCount > 0 && (
                <button
                  type="button"
                  onClick={onToggleRally}
                  aria-pressed={hud.rallyArmed}
                  title={`${t.rallyBtn} (L)`}
                  className={`min-h-[42px] sm:min-h-[44px] px-2.5 sm:px-3 rounded-xl sm:rounded-lg border-[1.5px] border-[#1f2429] shadow-[2px_2px_0_#1f2429] sm:shadow-[3px_3px_0_#1f2429] text-[11px] sm:text-xs font-bold flex items-center gap-1.5 transition-all whitespace-nowrap shrink-0 cursor-pointer touch-manipulation ${
                    hud.rallyArmed
                      ? 'bg-[#0284c7] text-white'
                      : 'bg-[#f7f6f0] hover:bg-[#efeee6] text-[#1f2429]'
                  }`}
                >
                  <Route className="w-3.5 h-3.5 sm:w-4 sm:h-4 shrink-0" />
                  <span>{t.rallyBtn}</span>
                  <span className="hidden sm:inline text-[11px] opacity-75">(L)</span>
                </button>
              )}

              {hud.selectedCount > 0 && hud.selectedRallyCount > 0 && (
                <button
                  type="button"
                  onClick={onClearRallies}
                  title={t.rallyClearBtn}
                  className="btn-ink-paper min-h-[42px] sm:min-h-[44px] px-2.5 sm:px-3 rounded-xl sm:rounded-lg text-[11px] sm:text-xs font-bold text-[#dc2626] flex items-center gap-1 transition-all whitespace-nowrap shrink-0 cursor-pointer touch-manipulation"
                >
                  <Unlink className="w-3.5 h-3.5 shrink-0" />
                  <span className="hidden min-[430px]:inline">{t.rallyClearBtn}</span>
                </button>
              )}
            </div>
          </div>

          {/* Right Bottom Group: Air Force Wing + Formation Switcher (sm+) & Live Base Inspector (lg+) */}
          <div className="hidden sm:flex items-center gap-2 pointer-events-auto shrink-0">
            <div className="surface-hud flex items-center rounded-lg p-1 gap-1">
              <button
                type="button"
                onClick={onToggleAirMode}
                disabled={!airliftReady}
                aria-pressed={hud.airMode}
                title={`${t.airliftBtn} (K) — ${t.airModeHint}`}
                className={`px-2.5 min-h-[36px] text-xs font-bold rounded-md flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0 touch-manipulation ${
                  hud.airMode
                    ? 'bg-[#0284c7] text-white shadow-xs cursor-pointer'
                    : airliftReady
                      ? 'text-[#1f2429] hover:bg-[#e7e6dd] cursor-pointer'
                      : 'text-[#7a848e] opacity-55 cursor-not-allowed'
                }`}
              >
                <Plane className="w-3.5 h-3.5 shrink-0" />
                <span>{t.airliftShort}</span>
                <span className="font-mono-num text-[10px] opacity-80">10 (K)</span>
              </button>
              <button
                type="button"
                onClick={onLaunchFighter}
                disabled={!fighterReady}
                title={`${t.fighterBtn} (G) · 22⚡`}
                className={`px-2.5 min-h-[36px] text-xs font-bold rounded-md flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0 touch-manipulation ${
                  fighterReady
                    ? 'text-[#1f2429] hover:bg-[#e7e6dd] cursor-pointer'
                    : 'text-[#7a848e] opacity-55 cursor-not-allowed'
                }`}
              >
                <Send className="w-3.5 h-3.5 text-[#0284c7] shrink-0" />
                <span>{t.fighterShort}</span>
                <span className="font-mono-num text-[10px] opacity-80">
                  {hud.fighterCooldown > 0.05 ? `${Math.ceil(hud.fighterCooldown)}s` : '22 (G)'}
                </span>
              </button>
            </div>

            <div
              className="surface-hud flex items-center rounded-lg p-1 gap-0.5"
              aria-label={t.formationLabel}
              title={t.formationHotkeyHint}
            >
              {FORMATIONS.map((fmt) => {
                const active = hud.formation === fmt;
                return (
                  <button
                    key={fmt}
                    type="button"
                    onClick={() => onChangeFormation(fmt)}
                    title={`${t.formations[fmt]} (F) — ${t.formationDescs[fmt]}`}
                    aria-pressed={active}
                    className={`px-2.5 min-h-[36px] text-xs font-bold rounded-md flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0 cursor-pointer touch-manipulation ${
                      active
                        ? 'bg-[#1f2429] text-white shadow-xs'
                        : 'text-[#4f5963] hover:text-[#1f2429]'
                    }`}
                  >
                    <FormationGlyph formation={fmt} active={active} />
                    <span>{t.formations[fmt]}</span>
                  </button>
                );
              })}
            </div>

            <div className="hidden lg:block surface-hud text-xs text-[#3b444d] font-medium rounded-lg px-3.5 py-2 whitespace-nowrap">
              {hud.inspectedNode ? (
                <span className="font-mono-num">
                  <strong className="text-[#1f2429]">
                    {t.nodeNames[hud.inspectedNode.kind]}
                  </strong>{' '}
                  · Lv{hud.inspectedNode.level} ·{' '}
                  <strong className="text-[#1d4ed8]">
                    {hud.inspectedNode.units}/{hud.inspectedNode.cap}
                  </strong>
                  {hud.inspectedNode.owner !== 'neutral' &&
                    ` · +${hud.inspectedNode.rate}/s`}
                  {hud.inspectedNode.terrain
                    ? ` · ${t.terrainLabels[hud.inspectedNode.terrain]}`
                    : ''}
                  {hud.inspectedNode.hasRally ? ` · ${t.rallyBtn}` : ''}
                </span>
              ) : !hud.firstMoveMade ? (
                hasWaterTerrain ? t.riverHint : t.dragTip
              ) : hud.upgradeableCount > 0 ? (
                t.upgradeTip
              ) : (
                `${t.nodesCaptured}: ${hud.playerNodesCaptured} · ${t.unitsSent}: ${hud.playerUnitsSent}`
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

