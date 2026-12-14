import { useEffect, useRef, useState } from 'react';
import { Music, Radio, Volume2, VolumeX } from 'lucide-react';
import { I18N } from '../game/i18n';
import { Language } from '../game/types';

interface AudioSettingsControlProps {
  language: Language;
  muted: boolean;
  musicMuted: boolean;
  radioMuted: boolean;
  onToggleMute: () => void;
  onToggleMusic: () => void;
  onToggleRadio: () => void;
  variant?: 'popover' | 'inline';
  onBeforeOpen?: () => void;
}

export function AudioSettingsControl({
  language,
  muted,
  musicMuted,
  radioMuted,
  onToggleMute,
  onToggleMusic,
  onToggleRadio,
  variant = 'popover',
  onBeforeOpen,
}: AudioSettingsControlProps) {
  const t = I18N[language];
  const [open, setOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!open || variant !== 'popover') return;
    const onPointerDown = (e: PointerEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setOpen(false);
      }
    };
    window.addEventListener('pointerdown', onPointerDown);
    window.addEventListener('keydown', onKeyDown);
    return () => {
      window.removeEventListener('pointerdown', onPointerDown);
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [open, variant]);

  if (variant === 'inline') {
    const channels = [
      {
        key: 'sfx',
        label: t.sfxToggleLabel,
        active: !muted,
        onClick: onToggleMute,
        Icon: muted ? VolumeX : Volume2,
      },
      {
        key: 'music',
        label: t.musicToggleLabel,
        active: !musicMuted,
        onClick: onToggleMusic,
        Icon: Music,
      },
      {
        key: 'speech',
        label: t.speechToggleLabel,
        active: !radioMuted,
        onClick: onToggleRadio,
        Icon: Radio,
      },
    ];

    return (
      <div className="bg-[#f7f6f0] border-[1.5px] border-[#1f2429]/65 rounded-xl p-2.5">
        <div className="text-[10px] font-bold uppercase tracking-wider text-[#4f5963] mb-1.5">
          {t.audioSettingsTitle}
        </div>
        <div className="grid grid-cols-3 gap-1.5">
          {channels.map(({ key, label, active, onClick, Icon }) => (
            <button
              key={key}
              type="button"
              onClick={onClick}
              aria-pressed={active}
              className={`min-h-[44px] px-1.5 py-1.5 rounded-lg border-[1.5px] text-[11px] font-bold flex flex-col items-center justify-center gap-0.5 transition-colors cursor-pointer touch-manipulation ${
                active
                  ? 'bg-[#eef4ff] text-[#1d4ed8] border-[#2563eb]'
                  : 'bg-[#ecebe3] text-[#64748b] border-[#1f2429]/25'
              }`}
            >
              <Icon className="w-3.5 h-3.5 shrink-0" />
              <span className="truncate max-w-full leading-tight text-[10px]">{label}</span>
              <span className="text-[9px] font-mono-num uppercase">
                {active ? t.audioOnTag : t.audioOffTag}
              </span>
            </button>
          ))}
        </div>
      </div>
    );
  }

  const allMuted = muted && musicMuted && radioMuted;

  return (
    <div ref={containerRef} className="relative shrink-0">
      <button
        type="button"
        onClick={() => {
          setOpen((prev) => {
            const next = !prev;
            if (next) onBeforeOpen?.();
            return next;
          });
        }}
        aria-expanded={open}
        aria-label={t.audioSettingsTitle}
        title={t.audioSettingsTitle}
        className={`min-h-[40px] sm:min-h-[44px] px-2.5 sm:px-3 rounded-xl sm:rounded-lg border-[1.5px] border-[#1f2429] shadow-[2px_2px_0_#1f2429] text-xs font-bold flex items-center gap-1.5 transition-all whitespace-nowrap shrink-0 cursor-pointer touch-manipulation ${
          open
            ? 'bg-[#1f2429] text-white'
            : allMuted
              ? 'bg-[#f6f5ef] text-[#64748b]'
              : 'bg-[#f6f5ef] hover:bg-[#efeee6] text-[#1f2429]'
        }`}
      >
        {allMuted ? (
          <VolumeX className="w-4 h-4 shrink-0" />
        ) : (
          <Volume2 className="w-4 h-4 shrink-0 text-[#2563eb]" />
        )}
        <span className="hidden md:inline">{t.audioSettingsBtn}</span>
        <span className="flex items-center gap-0.5" aria-hidden="true">
          <span
            className={`w-1.5 h-1.5 rounded-sm ${
              !muted ? 'bg-[#2563eb]' : 'bg-[#94a3b8]/60'
            }`}
          />
          <span
            className={`w-1.5 h-1.5 rounded-sm ${
              !musicMuted ? 'bg-[#059669]' : 'bg-[#94a3b8]/60'
            }`}
          />
          <span
            className={`w-1.5 h-1.5 rounded-sm ${
              !radioMuted ? 'bg-[#d97706]' : 'bg-[#94a3b8]/60'
            }`}
          />
        </span>
      </button>

      {open && (
        <div
          role="dialog"
          aria-label={t.audioSettingsTitle}
          className="surface-hud absolute right-0 top-[calc(100%+8px)] w-[248px] sm:w-[266px] rounded-xl p-3 flex flex-col gap-2 z-40 shadow-[4px_4px_0_#1f2429]"
        >
          <div className="text-[10px] uppercase tracking-wider font-bold text-[#4f5963]">
            {t.audioSettingsTitle}
          </div>

          <button
            type="button"
            onClick={onToggleMute}
            aria-pressed={!muted}
            className={`min-h-[44px] px-3 py-2 rounded-lg border-[1.5px] text-xs font-bold flex items-center justify-between gap-2 transition-colors cursor-pointer touch-manipulation ${
              !muted
                ? 'bg-[#eef4ff] text-[#1f2429] border-[#2563eb]'
                : 'bg-[#f7f6f0] text-[#64748b] border-[#1f2429]/25'
            }`}
          >
            <span className="flex items-center gap-2 min-w-0">
              {muted ? (
                <VolumeX className="w-4 h-4 shrink-0 text-[#64748b]" />
              ) : (
                <Volume2 className="w-4 h-4 shrink-0 text-[#2563eb]" />
              )}
              <span className="truncate">{t.sfxToggleLabel}</span>
            </span>
            <span
              className={`px-2 py-0.5 rounded text-[10px] font-mono-num uppercase border shrink-0 ${
                !muted
                  ? 'bg-[#2563eb] text-white border-[#1f2429]'
                  : 'bg-[#e5e4dc] text-[#64748b] border-[#1f2429]/20'
              }`}
            >
              {!muted ? t.audioOnTag : t.audioOffTag}
            </span>
          </button>

          <button
            type="button"
            onClick={onToggleMusic}
            aria-pressed={!musicMuted}
            className={`min-h-[44px] px-3 py-2 rounded-lg border-[1.5px] text-xs font-bold flex items-center justify-between gap-2 transition-colors cursor-pointer touch-manipulation ${
              !musicMuted
                ? 'bg-[#ecfdf5] text-[#1f2429] border-[#059669]'
                : 'bg-[#f7f6f0] text-[#64748b] border-[#1f2429]/25'
            }`}
          >
            <span className="flex items-center gap-2 min-w-0">
              <Music
                className={`w-4 h-4 shrink-0 ${
                  !musicMuted ? 'text-[#059669]' : 'text-[#64748b]'
                }`}
              />
              <span className="truncate">{t.musicToggleLabel}</span>
            </span>
            <span
              className={`px-2 py-0.5 rounded text-[10px] font-mono-num uppercase border shrink-0 ${
                !musicMuted
                  ? 'bg-[#059669] text-white border-[#1f2429]'
                  : 'bg-[#e5e4dc] text-[#64748b] border-[#1f2429]/20'
              }`}
            >
              {!musicMuted ? t.audioOnTag : t.audioOffTag}
            </span>
          </button>

          <button
            type="button"
            onClick={onToggleRadio}
            aria-pressed={!radioMuted}
            className={`min-h-[44px] px-3 py-2 rounded-lg border-[1.5px] text-xs font-bold flex items-center justify-between gap-2 transition-colors cursor-pointer touch-manipulation ${
              !radioMuted
                ? 'bg-[#fffbeb] text-[#1f2429] border-[#d97706]'
                : 'bg-[#f7f6f0] text-[#64748b] border-[#1f2429]/25'
            }`}
          >
            <span className="flex items-center gap-2 min-w-0">
              <Radio
                className={`w-4 h-4 shrink-0 ${
                  !radioMuted ? 'text-[#d97706]' : 'text-[#64748b]'
                }`}
              />
              <span className="truncate">{t.speechToggleLabel}</span>
            </span>
            <span
              className={`px-2 py-0.5 rounded text-[10px] font-mono-num uppercase border shrink-0 ${
                !radioMuted
                  ? 'bg-[#d97706] text-white border-[#1f2429]'
                  : 'bg-[#e5e4dc] text-[#64748b] border-[#1f2429]/20'
              }`}
            >
              {!radioMuted ? t.audioOnTag : t.audioOffTag}
            </span>
          </button>
        </div>
      )}
    </div>
  );
}
