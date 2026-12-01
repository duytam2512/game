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
    <div className="fixed inset-0 z-30 flex items-center justify-center bg-[#060b12]/80 p-4 sm:p-6">
      <div
        role="dialog"
        aria-modal="true"
        aria-label={t.leaderboards}
        className="surface-panel w-full max-w-5xl max-h-[90vh] flex flex-col rounded-2xl overflow-hidden"
      >
        {/* Top Profile & Header Bar */}
        <div className="px-6 py-4 border-b border-[#25384f] flex flex-col md:flex-row md:items-center md:justify-between gap-4">
          <div className="flex items-center gap-3.5 min-w-0">
            <div className="w-11 h-11 rounded-xl bg-[#19283b] border border-[#2f4663] flex items-center justify-center shrink-0">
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
                    className="h-8 px-2.5 rounded bg-[#0a1017] border border-[#3b82f6] text-sm font-semibold text-white w-44"
                    autoFocus
                  />
                  <div className="flex items-center gap-1">
                    {[0, 1, 2, 3, 4, 5].map((idx) => (
                      <button
                        key={idx}
                        type="button"
                        onClick={() => setDraftEmblem(idx)}
                        className={`w-7 h-7 rounded flex items-center justify-center border cursor-pointer ${
                          draftEmblem === idx
                            ? 'bg-[#1c2e42] border-[#60a5fa]'
                            : 'bg-[#111b26] border-[#223244] hover:border-[#3b5570]'
                        }`}
                      >
                        <CommanderEmblem index={idx} size={15} color={playerDiv.color} />
                      </button>
                    ))}
                  </div>
                  <button
                    type="button"
                    onClick={handleSaveProfile}
                    className="h-8 px-3 rounded bg-[#2563eb] hover:bg-[#3b82f6] text-xs font-semibold text-white flex items-center gap-1 cursor-pointer"
                  >
                    <Check className="w-3.5 h-3.5" />
                    {t.save}
                  </button>
                </div>
              ) : (
                <div className="flex items-center gap-2.5">
                  <h2 className="font-display text-2xl font-bold text-white tracking-tight truncate">
                    {save.profile.callsign}
                  </h2>
                  <button
                    type="button"
                    onClick={() => {
                      setDraftName(save.profile.callsign);
                      setDraftEmblem(save.profile.emblemIndex);
                      setEditing(true);
                    }}
                    className="text-xs text-[#7fa0c4] hover:text-white flex items-center gap-1 transition-colors cursor-pointer whitespace-nowrap"
                  >
                    <Edit3 className="w-3.5 h-3.5" />
                    {t.editCallsign}
                  </button>
                </div>
              )}

              {/* Unboxed Career Metrics */}
              <div className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-0.5 text-xs text-[#8ea2b8] font-mono-num">
                <span style={{ color: playerDiv.color }} className="font-semibold">
                  {language === 'vi' ? playerDiv.nameVi : playerDiv.nameEn}
                </span>
                <span aria-hidden="true">·</span>
                <span>
                  {t.offlineRank} <strong className="text-white">#{playerRow.rank}</strong>/25
                </span>
                <span aria-hidden="true">·</span>
                <span>
                  <strong className="text-white">{save.profile.rating.toLocaleString()}</strong> RP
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
                <span className="text-[#fbbf24]">
                  {totalStars}/{ALL_SECTORS.length * 3} {t.totalStars}
                </span>
              </div>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label={t.close}
            className="h-9 w-9 flex items-center justify-center rounded-lg bg-[#15212f] hover:bg-[#1e2f42] border border-[#283a4f] text-[#a7bbd0] hover:text-white transition-colors shrink-0 self-end md:self-auto cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Navigation Tabs + Sub-Filter */}
        <div className="px-6 py-3 border-b border-[#25384f] flex flex-wrap items-center justify-between gap-3 bg-[#101a27]">
          <div className="flex items-center gap-1 p-1 bg-[#162334] border border-[#273c55] rounded-xl">
            {([
              ['ladder', t.tabLadder],
              ['records', t.tabRecords],
              ['history', t.tabHistory],
            ] as [LeaderboardTab, string][]).map(([key, label]) => (
              <button
                key={key}
                type="button"
                onClick={() => setTab(key)}
                className={`px-3.5 py-1.5 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  tab === key
                    ? 'bg-[#2563eb] text-white shadow-sm'
                    : 'text-[#9ab0c7] hover:text-white'
                }`}
              >
                {label}
              </button>
            ))}
          </div>

          {tab === 'ladder' && (
            <div className="flex items-center gap-1 p-1 bg-[#162334] border border-[#273c55] rounded-xl">
              {([
                ['all', t.filterAll],
                ['division', t.filterDivision],
                ['top10', t.filterTop10],
              ] as [LadderFilter, string][]).map(([key, label]) => (
                <button
                  key={key}
                  type="button"
                  onClick={() => setFilter(key)}
                  className={`px-3 py-1 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    filter === key
                      ? 'bg-[#1f3247] text-white'
                      : 'text-[#8499ae] hover:text-white'
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Tab Body */}
        <div className="flex-1 overflow-y-auto war-scroll">
          {tab === 'ladder' && (
            <table className="w-full text-left border-collapse">
              <thead className="sticky top-0 bg-[#101924] border-b border-[#1f2e3f] text-[11px] font-semibold text-[#7f95ab]">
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
              <tbody className="divide-y divide-[#172330] text-sm">
                {filteredRows.map((row) => {
                  const div = DIVISIONS.find((d) => d.id === row.division) ?? DIVISIONS[0];
                  return (
                    <tr
                      key={row.id}
                      className={
                        row.isPlayer
                          ? 'bg-[#152840] text-white'
                          : 'hover:bg-[#121d29] text-[#cbd7e4]'
                      }
                    >
                      <td className="py-2.5 pl-6 pr-3 font-mono-num font-bold text-xs">
                        <span
                          className={
                            row.rank === 1
                              ? 'text-[#fbbf24]'
                              : row.rank === 2
                                ? 'text-[#cbd5e1]'
                                : row.rank === 3
                                  ? 'text-[#d97706]'
                                  : 'text-[#7e93a8]'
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
                            color={row.isPlayer ? '#60a5fa' : div.color}
                          />
                          <span className={`truncate ${row.isPlayer ? 'font-bold text-white' : 'font-medium'}`}>
                            {row.callsign}
                          </span>
                          <span className="text-[11px] font-mono-num text-[#6f859b] shrink-0">
                            {row.isPlayer ? t.youTag : row.tag}
                          </span>
                        </div>
                      </td>
                      <td className="py-2.5 px-3 text-xs font-semibold whitespace-nowrap" style={{ color: div.color }}>
                        {language === 'vi' ? div.nameVi : div.nameEn}
                      </td>
                      <td className="py-2.5 px-3 text-right font-mono-num font-bold text-white">
                        {row.rating.toLocaleString()}
                      </td>
                      <td className="py-2.5 px-3 text-right font-mono-num text-xs text-[#91a5ba] hidden sm:table-cell">
                        {row.wins}/{row.matches}
                      </td>
                      <td className="py-2.5 px-3 text-right font-mono-num text-xs">
                        {row.matches > 0 ? `${row.winRate}%` : '—'}
                      </td>
                      <td className="py-2.5 pl-3 pr-6 text-right font-mono-num text-xs text-[#91a5ba] hidden md:table-cell">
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
              <thead className="sticky top-0 bg-[#101924] border-b border-[#1f2e3f] text-[11px] font-semibold text-[#7f95ab]">
                <tr>
                  <th className="py-2.5 pl-6 pr-3">{t.colSector}</th>
                  <th className="py-2.5 px-3">{t.difficulty}</th>
                  <th className="py-2.5 px-3 text-right">{t.colPar}</th>
                  <th className="py-2.5 px-3 text-right">{t.colBestTime}</th>
                  <th className="py-2.5 px-3 text-right">{t.colBestScore}</th>
                  <th className="py-2.5 pl-3 pr-6 text-right">{t.colStars}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#172330] text-sm">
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
                    <tr key={sector.id} className="hover:bg-[#121d29] text-[#cbd7e4]">
                      <td className="py-2.5 pl-6 pr-3 font-medium text-white">
                        {String(sector.index).padStart(2, '0')}. {language === 'vi' ? sector.nameVi : sector.nameEn}
                      </td>
                      <td className="py-2.5 px-3 text-xs text-[#93a7bc]">
                        {catTag} · {t.difficulties[sector.difficulty]} · {sector.factionsCount}P
                      </td>
                      <td className="py-2.5 px-3 text-right font-mono-num text-xs text-[#8ea2b8]">
                        {formatTime(sector.parTimeSec)}
                      </td>
                      <td
                        className={`py-2.5 px-3 text-right font-mono-num text-xs font-semibold ${
                          beatPar ? 'text-[#34d399]' : rec ? 'text-white' : 'text-[#5b7188]'
                        }`}
                      >
                        {rec ? formatTime(rec.bestTimeSec) : t.notCleared}
                      </td>
                      <td className="py-2.5 px-3 text-right font-mono-num text-xs text-white">
                        {rec ? rec.bestScore.toLocaleString() : '—'}
                      </td>
                      <td className="py-2.5 pl-3 pr-6 text-right">
                        <div className="inline-flex items-center gap-0.5">
                          {[1, 2, 3].map((s) => (
                            <Star
                              key={s}
                              className={`w-3.5 h-3.5 ${
                                rec && rec.stars >= s
                                  ? 'text-[#fbbf24] fill-[#fbbf24]'
                                  : 'text-[#28394c]'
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
                <div className="py-16 px-6 text-center text-sm text-[#7f95ab]">
                  {t.noHistory}
                </div>
              ) : (
                <table className="w-full text-left border-collapse">
                  <thead className="sticky top-0 bg-[#101924] border-b border-[#1f2e3f] text-[11px] font-semibold text-[#7f95ab]">
                    <tr>
                      <th className="py-2.5 pl-6 pr-3">{t.colResult}</th>
                      <th className="py-2.5 px-3">{t.colSector}</th>
                      <th className="py-2.5 px-3 hidden sm:table-cell">{t.colMode}</th>
                      <th className="py-2.5 px-3 text-right">{t.clearTime}</th>
                      <th className="py-2.5 px-3 text-right">{t.score}</th>
                      <th className="py-2.5 pl-3 pr-6 text-right">{t.colDelta}</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#172330] text-sm">
                    {save.history.map((item) => (
                      <tr key={item.id} className="hover:bg-[#121d29]">
                        <td className="py-2.5 pl-6 pr-3 text-xs font-semibold">
                          <span className={item.won ? 'text-[#34d399]' : 'text-[#f87171]'}>
                            {item.won ? t.winLabel : t.lossLabel}
                          </span>
                        </td>
                        <td className="py-2.5 px-3 text-white font-medium">
                          {language === 'vi' ? item.titleVi : item.titleEn}
                        </td>
                        <td className="py-2.5 px-3 text-xs text-[#8ea2b8] hidden sm:table-cell">
                          {item.mode === 'campaign' ? t.modeCampaign : t.modeSkirmish} ·{' '}
                          {t.difficulties[item.difficulty]}
                        </td>
                        <td className="py-2.5 px-3 text-right font-mono-num text-xs text-[#cbd7e4]">
                          {formatTime(item.elapsedSec)}
                        </td>
                        <td className="py-2.5 px-3 text-right font-mono-num text-xs text-white">
                          {item.score.toLocaleString()}
                        </td>
                        <td
                          className={`py-2.5 pl-3 pr-6 text-right font-mono-num text-xs font-bold ${
                            item.ratingDelta >= 0 ? 'text-[#34d399]' : 'text-[#f87171]'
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
        <div className="px-6 py-3 border-t border-[#1d2b3b] flex items-center justify-between gap-4 bg-[#0c131c] text-xs text-[#73899e]">
          <span>
            {language === 'vi'
              ? 'Dữ liệu xếp hạng và kỷ lục được lưu tự động trên thiết bị (100% ngoại tuyến).'
              : 'All rankings, campaign records, and match history are persisted locally offline.'}
          </span>

          {!confirmReset ? (
            <button
              type="button"
              onClick={() => setConfirmReset(true)}
              className="text-[#8a9eb3] hover:text-[#f87171] flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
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
                className="px-2.5 py-1 rounded bg-[#dc2626] hover:bg-[#ef4444] text-white font-semibold cursor-pointer whitespace-nowrap"
              >
                {t.resetConfirm}
              </button>
              <button
                type="button"
                onClick={() => setConfirmReset(false)}
                className="px-2.5 py-1 rounded bg-[#182534] text-[#cbd7e4] hover:text-white cursor-pointer whitespace-nowrap"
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
