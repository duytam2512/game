import { Pause, Volume2, VolumeX, ArrowUpCircle, Layers, ZoomIn, ZoomOut } from 'lucide-react';
import { I18N, formatTime } from '../game/i18n';
import {
  ActiveMatchMeta,
  DispatchRatio,
  FACTION_VISUALS,
  GameSpeed,
  HudSnapshot,
  Language,
} from '../game/types';

interface GameHudProps {
  meta: ActiveMatchMeta;
  hud: HudSnapshot;
  language: Language;
  ratio: DispatchRatio;
  speed: GameSpeed;
  muted: boolean;
  onChangeRatio: (r: DispatchRatio) => void;
  onToggleSpeed: () => void;
  onToggleMute: () => void;
  onPause: () => void;
  onSelectAll: () => void;
  onUpgradeSelected: () => void;
  onZoomIn: () => void;
  onZoomOut: () => void;
  onResetZoom: () => void;
}

export function GameHud({
  meta,
  hud,
  language,
  ratio,
  speed,
  muted,
  onChangeRatio,
  onToggleSpeed,
  onToggleMute,
  onPause,
  onSelectAll,
  onUpgradeSelected,
  onZoomIn,
  onZoomOut,
  onResetZoom,
}: GameHudProps) {
  const t = I18N[language];
  const title = language === 'vi' ? meta.titleVi : meta.titleEn;
  const hasWaterTerrain =
    meta.terrain?.theme === 'ocean' ||
    (meta.terrain?.rivers && meta.terrain.rivers.length > 0);

  const totalForce = hud.activeFactions.reduce(
    (sum, f) => sum + (hud.factionUnits[f] ?? 0),
    0
  );

  return (
    <div className="fixed inset-0 z-20 pointer-events-none flex flex-col justify-between hud-safe-inset">
      {/* Top Perimeter Bar (Non-overlapping on narrow phones) */}
      <div className="flex items-start justify-between gap-2 sm:gap-3">
        {/* Top-Left: Sector & Force Ratio */}
        <div className="surface-hud rounded-xl sm:rounded-lg px-2.5 sm:px-3.5 py-1.5 sm:py-2 pointer-events-auto flex-1 min-w-0 sm:flex-initial sm:min-w-[244px] sm:max-w-[360px]">
          <div className="flex items-center justify-between gap-2 text-[11px] sm:text-xs">
            <span className="font-bold text-[#1f2429] truncate">{title}</span>
            <span className="font-mono-num font-bold text-[#1d4ed8] shrink-0">
              {formatTime(hud.elapsedSec)}
            </span>
          </div>

          {/* Segmented Force Tug-of-War Bar */}
          <div className="mt-1 sm:mt-1.5 h-1.5 sm:h-2 w-full bg-[#dcdcd2] rounded-sm overflow-hidden flex border border-[#1f2429]/60">
            {hud.activeFactions.map((f) => {
              const count = hud.factionUnits[f] ?? 0;
              const pct = totalForce > 0 ? (count / totalForce) * 100 : 0;
              if (pct <= 0) return null;
              return (
                <div
                  key={f}
                  style={{
                    width: `${pct}%`,
                    backgroundColor: FACTION_VISUALS[f].color,
                  }}
                  className="h-full transition-[width] duration-150"
                />
              );
            })}
          </div>

          {/* Compact Tabular Faction Counts */}
          <div className="mt-1 sm:mt-1.5 flex items-center flex-wrap gap-x-2 sm:gap-x-3.5 gap-y-0.5 text-[10px] sm:text-[11px] font-mono-num text-[#4f5963]">
            {hud.activeFactions.map((f) => {
              const vis = FACTION_VISUALS[f];
              const count = hud.factionUnits[f] ?? 0;
              const nodes = hud.factionNodes[f] ?? 0;
              return (
                <span key={f} className="flex items-center gap-1 whitespace-nowrap">
                  <span
                    className="inline-block w-2 h-2 sm:w-2.5 sm:h-2.5 rounded-full shrink-0 border border-[#1f2429]"
                    style={{ backgroundColor: vis.color }}
                  />
                  <span className={count === 0 ? 'opacity-40' : 'text-[#1f2429] font-bold'}>
                    {count}
                  </span>
                  <span className="text-[#697480] hidden sm:inline">({nodes})</span>
                </span>
              );
            })}
          </div>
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

          {/* Zoom Controls (- / 1.4x / +) */}
          <div className="surface-hud flex items-center rounded-xl sm:rounded-lg p-0.5 shrink-0">
            <button
              type="button"
              onClick={onZoomOut}
              disabled={hud.zoom <= 1.02}
              aria-label={language === 'vi' ? 'Thu nhỏ bản đồ' : 'Zoom out'}
              className="min-h-[38px] min-w-[34px] sm:min-h-[40px] sm:min-w-[36px] flex items-center justify-center rounded-lg text-[#1f2429] disabled:opacity-35 active:bg-[#e2e1d8] cursor-pointer touch-manipulation"
            >
              <ZoomOut className="w-3.5 h-3.5" />
            </button>
            {hud.zoom > 1.05 && (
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
              disabled={hud.zoom >= 2.38}
              aria-label={language === 'vi' ? 'Phóng to bản đồ' : 'Zoom in'}
              className="min-h-[38px] min-w-[34px] sm:min-h-[40px] sm:min-w-[36px] flex items-center justify-center rounded-lg text-[#1f2429] disabled:opacity-35 active:bg-[#e2e1d8] cursor-pointer touch-manipulation"
            >
              <ZoomIn className="w-3.5 h-3.5" />
            </button>
          </div>

          {/* Speed Toggle (Visual highlight when 1.5x / 2x) */}
          <button
            type="button"
            onClick={onToggleSpeed}
            title={t.speed}
            className={`min-h-[42px] sm:min-h-[44px] px-2.5 sm:px-3.5 rounded-xl sm:rounded-lg border-[1.5px] border-[#1f2429] shadow-[2px_2px_0_#1f2429] text-xs font-mono-num font-bold transition-all whitespace-nowrap shrink-0 cursor-pointer touch-manipulation ${
              speed === 1
                ? 'bg-[#f6f5ef] text-[#1f2429]'
                : speed === 1.5
                  ? 'bg-[#f59e0b] text-[#1f2429]'
                  : 'bg-[#2563eb] text-white'
            }`}
          >
            {speed}x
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

      {/* Bottom Perimeter Thumb Dock */}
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
              <span className="hidden min-[380px]:inline">{language === 'vi' ? 'Chọn tất cả' : 'Select All'}</span>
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
          </div>
        </div>

        {/* Quiet Context Tip (Desktop/Tablet) */}
        <div className="hidden md:block surface-hud text-xs text-[#3b444d] font-medium rounded-lg px-3.5 py-2">
          {!hud.firstMoveMade
            ? hasWaterTerrain
              ? t.riverHint
              : t.dragTip
            : hud.upgradeableCount > 0
              ? t.upgradeTip
              : `${t.nodesCaptured}: ${hud.playerNodesCaptured} · ${t.unitsSent}: ${hud.playerUnitsSent}`}
        </div>
      </div>
    </div>
  );
}
