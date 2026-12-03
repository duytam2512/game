import { useState } from 'react';
import { Check, Palette, Shield, X } from 'lucide-react';
import { I18N } from '../game/i18n';
import {
  CLUB_LOGO_DEFS,
  Language,
  PLAYER_TEAM_COLORS,
  getPlayerTeamVisual,
} from '../game/types';
import { ClubCrestBadge } from './CommanderEmblem';

interface ClubCustomizeModalProps {
  language: Language;
  initialCallsign: string;
  initialLogoIndex: number;
  initialColorId: string;
  onSave: (callsign: string, clubLogoIndex: number, playerColorId: string) => void;
  onClose: () => void;
}

export function ClubCustomizeModal({
  language,
  initialCallsign,
  initialLogoIndex,
  initialColorId,
  onSave,
  onClose,
}: ClubCustomizeModalProps) {
  const t = I18N[language];
  const [callsign, setCallsign] = useState(initialCallsign);
  const [logoIndex, setLogoIndex] = useState(
    Math.max(0, Math.min(11, initialLogoIndex))
  );
  const [colorId, setColorId] = useState(initialColorId || 'blue');

  const teamVis = getPlayerTeamVisual(colorId);
  const activeLogo = CLUB_LOGO_DEFS[logoIndex] ?? CLUB_LOGO_DEFS[0];

  const handleSave = () => {
    const cleaned = callsign.trim().slice(0, 18) || 'Commander';
    onSave(cleaned, logoIndex, teamVis.id);
    onClose();
  };

  return (
    <div className="fixed inset-0 z-40 flex items-end sm:items-center justify-center bg-[#1f2429]/60 modal-backdrop-safe">
      <div
        role="dialog"
        aria-modal="true"
        aria-label={t.customizeClubTitle}
        className="surface-panel w-full max-w-2xl max-h-full sm:max-h-[90dvh] flex flex-col rounded-2xl sm:rounded-xl overflow-hidden"
      >
        {/* Header */}
        <div className="px-4 sm:px-6 py-3.5 sm:py-4 border-b border-[#1f2429]/20 bg-[#ecebe3] flex items-center justify-between gap-3">
          <div>
            <h2 className="font-display text-2xl sm:text-3xl font-bold text-[#1f2429] tracking-tight">
              {t.customizeClubTitle}
            </h2>
            <p className="text-xs text-[#4f5963] mt-0.5">{t.customizeClubSubtitle}</p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label={t.close}
            className="btn-ink-paper min-h-[40px] min-w-[40px] sm:min-h-[44px] sm:min-w-[44px] flex items-center justify-center rounded-xl sm:rounded-lg shrink-0 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto war-scroll p-4 sm:p-6 space-y-5 bg-[#f7f6f0]">
          {/* Live Club Crest Preview + Club Name Input */}
          <div className="bg-[#ecebe3] border-[1.5px] border-[#1f2429] rounded-xl p-4 flex flex-col sm:flex-row items-center gap-4 shadow-[2px_2px_0_#1f2429]">
            <div className="relative flex items-center justify-center w-24 h-24 rounded-2xl bg-[#f7f6f0] border-[1.5px] border-[#1f2429] shrink-0">
              <ClubCrestBadge
                index={logoIndex}
                size={76}
                color={teamVis.color}
                dark={teamVis.dark}
                bright={teamVis.bright}
                withLaurel
              />
            </div>

            <div className="flex-1 w-full min-w-0">
              <div className="flex flex-wrap items-center gap-2 text-xs font-bold text-[#4f5963]">
                <span
                  className="px-2 py-0.5 rounded-md border border-[#1f2429]/40 text-white"
                  style={{ backgroundColor: teamVis.color }}
                >
                  {language === 'vi' ? teamVis.nameVi : teamVis.nameEn}
                </span>
                <span className="text-[#1f2429]">
                  {language === 'vi' ? activeLogo.nameVi : activeLogo.nameEn}
                </span>
              </div>

              <label className="block mt-2.5 text-[11px] font-bold text-[#4f5963]">
                {t.clubNameLabel}
              </label>
              <input
                type="text"
                value={callsign}
                onChange={(e) => setCallsign(e.target.value)}
                maxLength={18}
                placeholder="Commander / FC..."
                className="mt-1 w-full h-10 px-3 rounded-lg bg-white border-[1.5px] border-[#1f2429] text-sm font-bold text-[#1f2429] focus:border-[#2563eb] outline-none"
              />
            </div>
          </div>

          {/* Color Palette Picker */}
          <div>
            <div className="flex items-center gap-1.5 text-xs font-bold text-[#1f2429] mb-2.5">
              <Palette className="w-4 h-4 text-[#2563eb]" />
              <span>{t.chooseColorLabel}</span>
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
              {PLAYER_TEAM_COLORS.map((c) => {
                const selected = c.id === teamVis.id;
                return (
                  <button
                    key={c.id}
                    type="button"
                    onClick={() => setColorId(c.id)}
                    className={`min-h-[44px] px-3 py-2 rounded-xl border-[1.5px] flex items-center gap-2.5 text-left transition-all cursor-pointer ${
                      selected
                        ? 'bg-[#e8f0ff] border-[#2563eb] shadow-[2px_2px_0_#2563eb]'
                        : 'bg-white border-[#1f2429]/40 hover:border-[#1f2429]'
                    }`}
                  >
                    <span
                      className="w-5 h-5 rounded-full border-[1.5px] border-[#1f2429] shrink-0 flex items-center justify-center"
                      style={{ backgroundColor: c.color }}
                    >
                      {selected && <Check className="w-3 h-3 text-white stroke-[3]" />}
                    </span>
                    <span className="text-xs font-bold text-[#1f2429] truncate">
                      {language === 'vi' ? c.nameVi : c.nameEn}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* 12 Football Club Crest Selector */}
          <div>
            <div className="flex items-center gap-1.5 text-xs font-bold text-[#1f2429] mb-2.5">
              <Shield className="w-4 h-4 text-[#d97706]" />
              <span>{t.chooseLogoLabel}</span>
            </div>
            <div className="grid grid-cols-3 sm:grid-cols-4 gap-2.5">
              {CLUB_LOGO_DEFS.map((logo) => {
                const selected = logo.index === logoIndex;
                return (
                  <button
                    key={logo.index}
                    type="button"
                    onClick={() => setLogoIndex(logo.index)}
                    className={`p-2.5 rounded-xl border-[1.5px] flex flex-col items-center gap-1.5 text-center transition-all cursor-pointer ${
                      selected
                        ? 'bg-[#e8f0ff] border-[#2563eb] shadow-[2px_2px_0_#2563eb]'
                        : 'bg-white border-[#1f2429]/35 hover:border-[#1f2429]'
                    }`}
                  >
                    <ClubCrestBadge
                      index={logo.index}
                      size={44}
                      color={teamVis.color}
                      dark={teamVis.dark}
                      bright={teamVis.bright}
                    />
                    <span className="text-[11px] font-bold text-[#1f2429] leading-tight line-clamp-2">
                      {language === 'vi' ? logo.nameVi : logo.nameEn}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        {/* Footer Actions */}
        <div className="px-4 sm:px-6 py-3.5 border-t border-[#1f2429]/20 bg-[#ecebe3] flex items-center justify-end gap-2.5">
          <button
            type="button"
            onClick={onClose}
            className="btn-ink-paper min-h-[44px] px-4 rounded-xl sm:rounded-lg text-xs sm:text-sm font-semibold cursor-pointer"
          >
            {t.cancel}
          </button>
          <button
            type="button"
            onClick={handleSave}
            className="btn-ink-primary min-h-[44px] px-5 rounded-xl sm:rounded-lg text-xs sm:text-sm font-bold flex items-center gap-2 cursor-pointer"
          >
            <Check className="w-4 h-4" />
            {t.save}
          </button>
        </div>
      </div>
    </div>
  );
}
