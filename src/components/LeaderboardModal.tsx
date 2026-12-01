import { useMemo, useState } from 'react';
import { X, Star, Edit3, Check, RotateCcw } from 'lucide-react';
import { I18N, formatTime } from '../game/i18n';
import { ALL_SECTORS } from '../game/maps';
import { buildLeaderboard } from '../game/storage';
import {
  DIVISIONS,
  Language,
  OfflineSaveData,
  getDivisionForRating,
} from '../game/types';
import { CommanderEmblem } from './CommanderEmblem';

interface LeaderboardModalProps {
  save: OfflineSaveData;
  language: Language;
  onUpdateProfile: (callsign: string, emblemIndex: number) => void;
  onResetSave: () => void;
  onClose: () => void;
}

type LeaderboardTab = 'ladder' | 'records' | 'history';
type LadderFilter = 'all' | 'division' | 'top10';

export function LeaderboardModal({
  save,
  language,
  onUpdateProfile,
  onResetSave,
  onClose,
}: LeaderboardModalProps) {
  const t = I18N[language];
  const [tab, setTab] = useState<LeaderboardTab>('ladder');
  const [filter, setFilter] = useState<LadderFilter>('all');
  const [editing, setEditing] = useState(false);
  const [draftName, setDraftName] = useState(save.profile.callsign);
  const [draftEmblem, setDraftEmblem] = useState(save.profile.emblemIndex);
  const [confirmReset, setConfirmReset] = useState(false);

  const allRows = useMemo(() => buildLeaderboard(save), [save]);
  const playerRow = allRows.find((r) => r.isPlayer)!;
  const playerDiv = getDivisionForRating(save.profile.rating);

  const filteredRows = useMemo(() => {
    if (filter === 'top10') return allRows.slice(0, 10);
    if (filter === 'division') return allRows.filter((r) => r.division === playerDiv.id);
    return allRows;
  }, [allRows, filter, playerDiv.id]);

  const totalStars = Object.values(save.mapRecords).reduce((s, r) => s + r.stars, 0);

  const handleSaveProfile = () => {
    const cleaned = draftName.trim().slice(0, 18) || 'Commander';
    onUpdateProfile(cleaned, draftEmblem);
    setEditing(false);
  };

  return (
    <div className="fixed inset-0 z-30 flex items-center justify-center bg-[#1f2429]/55 p-3 sm:p-6">
      <div
        role="dialog"
        aria-modal="true"
        aria-label={t.leaderboards}
        className="surface-panel w-full max-w-5xl max-h-[90vh] flex flex-col rounded-xl overflow-hidden"
      >
        {/* Top Profile & Header Bar */}
        <div className="px-5 sm:px-6 py-4 border-b border-[#1f2429]/20 bg-[#ecebe3] flex flex-col md:flex-row md:items-center md:justify-between gap-4">
          <div className="flex items-center gap-3.5 min-w-0">
            <div className="w-11 h-11 rounded-lg bg-[#f7f6f0] border-[1.5px] border-[#1f2429] flex items-center justify-center shrink-0">
              <CommanderEmblem
                index={editing ? draftEmblem : save.profile.emblemIndex}
                size={26}
                color={playerDiv.color}
              />
            </div>

            <div className="min-w-0">
              {editing ? (
                <div className="flex flex-wrap items-center gap-2">
                  <input
                    type="text"
                    value={draftName}
                    onChange={(e) => setDraftName(e.target.value)}
                    maxLength={18}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') handleSaveProfile();
                      if (e.key === 'Escape') setEditing(false);
                    }}
                    className="h-9 px-2.5 rounded-md bg-white border-[1.5px] border-[#2563eb] text-sm font-bold text-[#1f2429] w-44"
                    autoFocus
                  />
                  <div className="flex items-center gap-1">
                    {[0, 1, 2, 3, 4, 5].map((idx) => (
                      <button
                        key={idx}
                        type="button"
                        onClick={() => setDraftEmblem(idx)}
                        className={`w-8 h-8 rounded-md flex items-center justify-center border-[1.5px] cursor-pointer ${
                          draftEmblem === idx
                            ? 'bg-[#e8f0ff] border-[#2563eb]'
                            : 'bg-[#f7f6f0] border-[#1f2429]/35 hover:border-[#1f2429]'
                        }`}
                      >
                        <CommanderEmblem index={idx} size={15} color={playerDiv.color} />
                      </button>
                    ))}
                  </div>
                  <button
                    type="button"
                    onClick={handleSaveProfile}
                    className="btn-ink-primary h-9 px-3 rounded-md text-xs font-bold flex items-center gap-1 cursor-pointer"
                  >
                    <Check className="w-3.5 h-3.5" />
                    {t.save}
                  </button>
                </div>
              ) : (
                <div className="flex items-center gap-2.5">
                  <h2 className="font-display text-2xl font-bold text-[#1f2429] tracking-tight truncate">
                    {save.profile.callsign}
                  </h2>
                  <button
                    type="button"
                    onClick={() => {
                      setDraftName(save.profile.callsign);
                      setDraftEmblem(save.profile.emblemIndex);
                      setEditing(true);
                    }}
                    className="text-xs font-semibold text-[#2563eb] hover:text-[#1d4ed8] flex items-center gap-1 transition-colors cursor-pointer whitespace-nowrap"
                  >
                    <Edit3 className="w-3.5 h-3.5" />
                    {t.editCallsign}
                  </button>
                </div>
              )}

              {/* Unboxed Career Metrics */}
              <div className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-0.5 text-xs text-[#4f5963] font-mono-num">
                <span style={{ color: playerDiv.accent }} className="font-bold">
                  {language === 'vi' ? playerDiv.nameVi : playerDiv.nameEn}
                </span>
                <span aria-hidden="true">·</span>
                <span>
                  {t.offlineRank} <strong className="text-[#1f2429]">#{playerRow.rank}</strong>/25
                </span>
                <span aria-hidden="true">·</span>
                <span>
                  <strong className="text-[#1f2429]">{save.profile.rating.toLocaleString()}</strong> RP
                </span>
                <span aria-hidden="true">·</span>
                <span>
                  {t.peakRating} {save.profile.peakRating.toLocaleString()}
                </span>
                <span aria-hidden="true">·</span>
                <span>
                  {t.streak} {save.profile.streak}
                </span>
                <span aria-hidden="true">·</span>
                <span className="text-[#b45309] font-bold">
                  {totalStars}/{ALL_SECTORS.length * 3} {t.totalStars}
                </span>
              </div>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label={t.close}
            className="btn-ink-paper min-h-[44px] min-w-[44px] flex items-center justify-center rounded-lg text-[#1f2429] transition-all shrink-0 self-end md:self-auto cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Navigation Tabs + Sub-Filter */}
        <div className="px-5 sm:px-6 py-3 border-b border-[#1f2429]/15 flex flex-wrap items-center justify-between gap-3 bg-[#e6e7df]">
          <div className="flex items-center gap-1 p-1 bg-[#f5f4ee] border-[1.5px] border-[#1f2429] rounded-lg">
            {([
              ['ladder', t.tabLadder],
              ['records', t.tabRecords],
              ['history', t.tabHistory],
            ] as [LeaderboardTab, string][]).map(([key, label]) => (
              <button
                key={key}
                type="button"
                onClick={() => setTab(key)}
                className={`min-h-[36px] px-3.5 text-xs font-bold rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  tab === key
                    ? 'bg-[#1f2429] text-[#f5f4ee]'
                    : 'text-[#4b5560] hover:text-[#1f2429]'
                }`}
              >
                {label}
              </button>
            ))}
          </div>

          {tab === 'ladder' && (
            <div className="flex items-center gap-1 p-1 bg-[#f5f4ee] border-[1.5px] border-[#1f2429]/60 rounded-lg">
              {([
                ['all', t.filterAll],
                ['division', t.filterDivision],
                ['top10', t.filterTop10],
              ] as [LadderFilter, string][]).map(([key, label]) => (
                <button
                  key={key}
                  type="button"
                  onClick={() => setFilter(key)}
                  className={`px-3 py-1.5 text-xs font-semibold rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    filter === key
                      ? 'bg-[#2563eb] text-white'
                      : 'text-[#4f5963] hover:text-[#1f2429]'
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Tab Body */}
        <div className="flex-1 overflow-y-auto war-scroll bg-[#f7f6f0]">
          {tab === 'ladder' && (
            <table className="w-full text-left border-collapse">
              <thead className="sticky top-0 bg-[#ecebe3] border-b border-[#1f2429]/25 text-[11px] font-bold text-[#4f5963]">
                <tr>
                  <th className="py-2.5 pl-6 pr-3 w-16">{t.colRank}</th>
                  <th className="py-2.5 px-3">{t.colCommander}</th>
                  <th className="py-2.5 px-3">{t.colDivision}</th>
                  <th className="py-2.5 px-3 text-right">{t.colRating}</th>
                  <th className="py-2.5 px-3 text-right hidden sm:table-cell">{t.colRecord}</th>
                  <th className="py-2.5 px-3 text-right">{t.colWinRate}</th>
                  <th className="py-2.5 pl-3 pr-6 text-right hidden md:table-cell">{t.colAvgTime}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#1f2429]/10 text-sm">
                {filteredRows.map((row) => {
                  const div = DIVISIONS.find((d) => d.id === row.division) ?? DIVISIONS[0];
                  return (
                    <tr
                      key={row.id}
                      className={
                        row.isPlayer
                          ? 'bg-[#e6efff] text-[#1f2429]'
                          : 'hover:bg-[#efeee6] text-[#2f373f]'
                      }
                    >
                      <td className="py-2.5 pl-6 pr-3 font-mono-num font-bold text-xs">
                        <span
                          className={
                            row.rank === 1
                              ? 'text-[#b45309]'
                              : row.rank === 2
                                ? 'text-[#475569]'
                                : row.rank === 3
                                  ? 'text-[#9a3412]'
                                  : 'text-[#64707c]'
                          }
                        >
                          #{row.rank}
                        </span>
                      </td>
                      <td className="py-2.5 px-3">
                        <div className="flex items-center gap-2.5 min-w-0">
                          <CommanderEmblem
                            index={row.emblemIndex}
                            size={18}
                            color={row.isPlayer ? '#2563eb' : div.color}
                          />
                          <span className={`truncate ${row.isPlayer ? 'font-bold text-[#1f2429]' : 'font-semibold'}`}>
                            {row.callsign}
                          </span>
                          <span className="text-[11px] font-mono-num text-[#68737e] shrink-0">
                            {row.isPlayer ? t.youTag : row.tag}
                          </span>
                        </div>
                      </td>
                      <td className="py-2.5 px-3 text-xs font-bold whitespace-nowrap" style={{ color: div.accent }}>
                        {language === 'vi' ? div.nameVi : div.nameEn}
                      </td>
                      <td className="py-2.5 px-3 text-right font-mono-num font-bold text-[#1f2429]">
                        {row.rating.toLocaleString()}
                      </td>
                      <td className="py-2.5 px-3 text-right font-mono-num text-xs text-[#525c66] hidden sm:table-cell">
                        {row.wins}/{row.matches}
                      </td>
                      <td className="py-2.5 px-3 text-right font-mono-num text-xs font-semibold">
                        {row.matches > 0 ? `${row.winRate}%` : '—'}
                      </td>
                      <td className="py-2.5 pl-3 pr-6 text-right font-mono-num text-xs text-[#525c66] hidden md:table-cell">
                        {row.avgTimeSec > 0 ? formatTime(row.avgTimeSec) : '—'}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          )}

          {tab === 'records' && (
            <table className="w-full text-left border-collapse">
              <thead className="sticky top-0 bg-[#ecebe3] border-b border-[#1f2429]/25 text-[11px] font-bold text-[#4f5963]">
                <tr>
                  <th className="py-2.5 pl-6 pr-3">{t.colSector}</th>
                  <th className="py-2.5 px-3">{t.difficulty}</th>
                  <th className="py-2.5 px-3 text-right">{t.colPar}</th>
                  <th className="py-2.5 px-3 text-right">{t.colBestTime}</th>
                  <th className="py-2.5 px-3 text-right">{t.colBestScore}</th>
                  <th className="py-2.5 pl-3 pr-6 text-right">{t.colStars}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#1f2429]/10 text-sm">
                {ALL_SECTORS.map((sector) => {
                  const rec = save.mapRecords[sector.id];
                  const beatPar = rec && rec.bestTimeSec <= sector.parTimeSec;
                  const catTag =
                    sector.category === 'world'
                      ? language === 'vi'
                        ? 'Thế giới'
                        : 'World'
                      : sector.category === 'river'
                        ? language === 'vi'
                          ? 'Sông'
                          : 'River'
                        : language === 'vi'
                          ? 'Chiến dịch'
                          : 'Campaign';
                  return (
                    <tr key={sector.id} className="hover:bg-[#efeee6] text-[#2f373f]">
                      <td className="py-2.5 pl-6 pr-3 font-bold text-[#1f2429]">
                        {String(sector.index).padStart(2, '0')}. {language === 'vi' ? sector.nameVi : sector.nameEn}
                      </td>
                      <td className="py-2.5 px-3 text-xs text-[#525c66]">
                        {catTag} · {t.difficulties[sector.difficulty]} · {sector.factionsCount}P
                      </td>
                      <td className="py-2.5 px-3 text-right font-mono-num text-xs text-[#525c66]">
                        {formatTime(sector.parTimeSec)}
                      </td>
                      <td
                        className={`py-2.5 px-3 text-right font-mono-num text-xs font-bold ${
                          beatPar ? 'text-[#047857]' : rec ? 'text-[#1f2429]' : 'text-[#8c959e]'
                        }`}
                      >
                        {rec ? formatTime(rec.bestTimeSec) : t.notCleared}
                      </td>
                      <td className="py-2.5 px-3 text-right font-mono-num text-xs font-bold text-[#1f2429]">
                        {rec ? rec.bestScore.toLocaleString() : '—'}
                      </td>
                      <td className="py-2.5 pl-3 pr-6 text-right">
                        <div className="inline-flex items-center gap-0.5">
                          {[1, 2, 3].map((s) => (
                            <Star
                              key={s}
                              className={`w-3.5 h-3.5 ${
                                rec && rec.stars >= s
                                  ? 'text-[#d97706] fill-[#f59e0b]'
                                  : 'text-[#c2c6be]'
                              }`}
                            />
                          ))}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          )}

          {tab === 'history' && (
            <>
              {save.history.length === 0 ? (
                <div className="py-16 px-6 text-center text-sm text-[#525c66]">
                  {t.noHistory}
                </div>
              ) : (
                <table className="w-full text-left border-collapse">
                  <thead className="sticky top-0 bg-[#ecebe3] border-b border-[#1f2429]/25 text-[11px] font-bold text-[#4f5963]">
                    <tr>
                      <th className="py-2.5 pl-6 pr-3">{t.colResult}</th>
                      <th className="py-2.5 px-3">{t.colSector}</th>
                      <th className="py-2.5 px-3 hidden sm:table-cell">{t.colMode}</th>
                      <th className="py-2.5 px-3 text-right">{t.clearTime}</th>
                      <th className="py-2.5 px-3 text-right">{t.score}</th>
                      <th className="py-2.5 pl-3 pr-6 text-right">{t.colDelta}</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#1f2429]/10 text-sm">
                    {save.history.map((item) => (
                      <tr key={item.id} className="hover:bg-[#efeee6]">
                        <td className="py-2.5 pl-6 pr-3 text-xs font-bold">
                          <span className={item.won ? 'text-[#047857]' : 'text-[#dc2626]'}>
                            {item.won ? t.winLabel : t.lossLabel}
                          </span>
                        </td>
                        <td className="py-2.5 px-3 text-[#1f2429] font-bold">
                          {language === 'vi' ? item.titleVi : item.titleEn}
                        </td>
                        <td className="py-2.5 px-3 text-xs text-[#525c66] hidden sm:table-cell">
                          {item.mode === 'campaign' ? t.modeCampaign : t.modeSkirmish} ·{' '}
                          {t.difficulties[item.difficulty]}
                        </td>
                        <td className="py-2.5 px-3 text-right font-mono-num text-xs text-[#3b444d]">
                          {formatTime(item.elapsedSec)}
                        </td>
                        <td className="py-2.5 px-3 text-right font-mono-num text-xs font-bold text-[#1f2429]">
                          {item.score.toLocaleString()}
                        </td>
                        <td
                          className={`py-2.5 pl-3 pr-6 text-right font-mono-num text-xs font-bold ${
                            item.ratingDelta >= 0 ? 'text-[#047857]' : 'text-[#dc2626]'
                          }`}
                        >
                          {item.ratingDelta >= 0 ? `+${item.ratingDelta}` : item.ratingDelta} RP
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}
            </>
          )}
        </div>

        {/* Footer with local save reset */}
        <div className="px-5 sm:px-6 py-3 border-t border-[#1f2429]/20 flex items-center justify-between gap-4 bg-[#ecebe3] text-xs text-[#4f5963]">
          <span>
            {language === 'vi'
              ? 'Dữ liệu xếp hạng và kỷ lục được lưu tự động trên thiết bị (100% ngoại tuyến).'
              : 'All rankings, campaign records, and match history are persisted locally offline.'}
          </span>

          {!confirmReset ? (
            <button
              type="button"
              onClick={() => setConfirmReset(true)}
              className="text-[#525c66] hover:text-[#dc2626] font-semibold flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              {t.resetProgress}
            </button>
          ) : (
            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={() => {
                  onResetSave();
                  setConfirmReset(false);
                }}
                className="px-2.5 py-1 rounded-md bg-[#dc2626] hover:bg-[#b91c1c] text-white font-bold cursor-pointer whitespace-nowrap"
              >
                {t.resetConfirm}
              </button>
              <button
                type="button"
                onClick={() => setConfirmReset(false)}
                className="px-2.5 py-1 rounded-md bg-[#f7f6f0] border border-[#1f2429]/40 text-[#1f2429] font-semibold cursor-pointer whitespace-nowrap"
              >
                {t.cancel}
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
