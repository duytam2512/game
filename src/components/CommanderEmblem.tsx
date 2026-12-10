import { useId } from 'react';
import { CLUB_LOGO_DEFS, NODE_KIND_TO_LOGO_INDEX, NodeKind } from '../game/types';

interface EmblemProps {
  index: number;
  size?: number;
  color?: string;
}

export function CommanderEmblem({ index, size = 20, color = '#2563eb' }: EmblemProps) {
  const variant = ((index % 6) + 6) % 6;

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      aria-hidden="true"
      className="shrink-0"
    >
      {variant === 0 && (
        <>
          <polygon points="12,3 21,18 12,14 3,18" stroke="#1f2429" strokeWidth="1.6" fill={color} fillOpacity="0.28" />
          <circle cx="12" cy="11" r="2.2" fill={color} stroke="#1f2429" strokeWidth="1.1" />
        </>
      )}
      {variant === 1 && (
        <>
          <polygon points="12,2 21,12 12,22 3,12" stroke="#1f2429" strokeWidth="1.6" fill={color} fillOpacity="0.24" />
          <polygon points="12,7 16,12 12,17 8,12" fill={color} />
        </>
      )}
      {variant === 2 && (
        <>
          <polygon points="12,2 20,6.5 20,17.5 12,22 4,17.5 4,6.5" stroke="#1f2429" strokeWidth="1.6" fill={color} fillOpacity="0.24" />
          <path d="M8 14L12 8L16 14" stroke={color} strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
        </>
      )}
      {variant === 3 && (
        <>
          <rect x="4" y="4" width="16" height="16" rx="2" stroke="#1f2429" strokeWidth="1.6" fill={color} fillOpacity="0.24" />
          <path d="M8 12H16M12 8V16" stroke={color} strokeWidth="2.2" strokeLinecap="round" />
        </>
      )}
      {variant === 4 && (
        <>
          <circle cx="12" cy="12" r="8.5" stroke="#1f2429" strokeWidth="1.6" fill={color} fillOpacity="0.22" />
          <polygon points="12,6 17,15 7,15" fill={color} stroke="#1f2429" strokeWidth="1" />
        </>
      )}
      {variant === 5 && (
        <>
          <path d="M12 2L19 6V13C19 17.5 15.8 20.6 12 22C8.2 20.6 5 17.5 5 13V6L12 2Z" stroke="#1f2429" strokeWidth="1.6" fill={color} fillOpacity="0.24" />
          <circle cx="12" cy="11.5" r="2.6" fill={color} />
        </>
      )}
    </svg>
  );
}

export interface ClubCrestBadgeProps {
  index: number;
  size?: number;
  color?: string;
  dark?: string;
  bright?: string;
  withLaurel?: boolean;
  showCode?: boolean;
  className?: string;
}

export function ClubCrestBadge({
  index,
  size = 44,
  color = '#2563eb',
  dark = '#1d4ed8',
  bright = '#93c5fd',
  withLaurel = false,
  showCode = false,
  className = '',
}: ClubCrestBadgeProps) {
  const uid = useId().replace(/:/g, '');
  const idx = ((Math.floor(index) % 12) + 12) % 12;
  const clubCode = CLUB_LOGO_DEFS[idx]?.code ?? 'FC';

  const gradTeamId = `t-${uid}`;
  const gradGoldId = `g-${uid}`;
  const gradGlossId = `s-${uid}`;
  const clipCrestId = `c-${uid}`;

  const shieldPath = 'M14 14 Q32 8 50 14 L48 35 Q45 50 32 57 Q19 50 16 35 Z';

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 64 64"
      fill="none"
      aria-hidden="true"
      className={`shrink-0 ${className}`}
    >
      <defs>
        <linearGradient id={gradTeamId} x1="12" y1="8" x2="52" y2="56" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor={bright} stopOpacity="0.35" />
          <stop offset="22%" stopColor={color} />
          <stop offset="100%" stopColor={dark} />
        </linearGradient>
        <linearGradient id={gradGoldId} x1="16" y1="6" x2="48" y2="58" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#fef08a" />
          <stop offset="45%" stopColor="#f59e0b" />
          <stop offset="100%" stopColor="#b45309" />
        </linearGradient>
        <linearGradient id={gradGlossId} x1="12" y1="10" x2="44" y2="48" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#ffffff" stopOpacity="0.45" />
          <stop offset="55%" stopColor="#ffffff" stopOpacity="0.06" />
          <stop offset="100%" stopColor="#ffffff" stopOpacity="0" />
        </linearGradient>
        <clipPath id={clipCrestId}>
          {idx === 1 || idx === 2 || idx === 6 || idx === 8 || idx === 9 ? (
            <circle cx="32" cy="34" r="20" />
          ) : idx === 3 ? (
            <ellipse cx="32" cy="33" rx="16" ry="22" />
          ) : idx === 11 ? (
            <polygon points="32,11 52,22 52,44 32,56 12,44 12,22" />
          ) : (
            <path d={shieldPath} />
          )}
        </clipPath>
      </defs>

      {/* Optional Golden Laurel Wreath on Victory / Showcase */}
      {withLaurel && (
        <g stroke="#141920" strokeWidth="1.2" strokeLinejoin="round">
          <path
            d="M11 45 C6 38 6 26 11 19 C9 27 10 37 15 44 Z"
            fill={`url(#${gradGoldId})`}
          />
          <path
            d="M53 45 C58 38 58 26 53 19 C55 27 54 37 49 44 Z"
            fill={`url(#${gradGoldId})`}
          />
          <circle cx="9.5" cy="32" r="2.2" fill="#fde047" />
          <circle cx="54.5" cy="32" r="2.2" fill="#fde047" />
          <circle cx="13" cy="44" r="2.1" fill="#fde047" />
          <circle cx="51" cy="44" r="2.1" fill="#fde047" />
        </g>
      )}

      {/* 0: Royal Striped Heater Shield */}
      {idx === 0 && (
        <>
          <polygon points="32,3 33.8,7.2 38.4,7.6 34.8,10.5 36,15 32,12.5 28,15 29.2,10.5 25.6,7.6 30.2,7.2" fill={`url(#${gradGoldId})`} stroke="#141920" strokeWidth="1.5" />
          <path d={shieldPath} fill={`url(#${gradTeamId})`} />
          <g clipPath={`url(#${clipCrestId})`}>
            <rect x="28" y="10" width="8" height="50" fill="#ffffff" />
            <rect x="36" y="10" width="16" height="50" fill={dark} />
            <rect x="12" y="29" width="40" height="9" fill="#141920" />
            <rect x="12" y="29" width="40" height="1.8" fill={`url(#${gradGoldId})`} />
            <rect x="12" y="36.2" width="40" height="1.8" fill={`url(#${gradGoldId})`} />
            <polygon points="12,10 38,10 18,46 12,46" fill={`url(#${gradGlossId})`} />
          </g>
          <path d={shieldPath} stroke="#ffffff" strokeWidth="3.2" strokeLinejoin="round" />
          <path d={shieldPath} stroke="#141920" strokeWidth="1.6" strokeLinejoin="round" />
          <circle cx="32" cy="33.5" r="7.4" fill="#ffffff" stroke="#141920" strokeWidth="1.7" />
          <polygon points="32,29.1 35.8,31.9 34.3,36.3 29.7,36.3 28.2,31.9" fill="#141920" />
        </>
      )}

      {/* 1: Imperial Crown Medallion */}
      {idx === 1 && (
        <>
          <path d="M20 15 L18 6 L26 11 L32 3.5 L38 11 L46 6 L44 15 Z" fill={`url(#${gradGoldId})`} stroke="#141920" strokeWidth="1.6" strokeLinejoin="round" />
          <circle cx="32" cy="34" r="20.5" fill={`url(#${gradTeamId})`} stroke="#ffffff" strokeWidth="3.8" />
          <circle cx="32" cy="34" r="20.5" stroke="#141920" strokeWidth="1.6" />
          <g clipPath={`url(#${clipCrestId})`}>
            <path d="M12 52 L52 16" stroke="#ffffff" strokeWidth="11" strokeOpacity="0.92" />
            <path d="M12 52 L52 16" stroke={dark} strokeWidth="4" />
            <polygon points="10,12 42,12 18,48 10,48" fill={`url(#${gradGlossId})`} />
          </g>
          <circle cx="32" cy="34" r="15.5" stroke={`url(#${gradGoldId})`} strokeWidth="1.8" />
          <circle cx="32" cy="34" r="8.2" fill="#ffffff" stroke="#141920" strokeWidth="1.7" />
          <polygon points="32,29.2 36.2,32.2 34.6,37 29.4,37 27.8,32.2" fill="#141920" />
        </>
      )}

      {/* 2: Bavaria Checkered Diamond Crest */}
      {idx === 2 && (
        <>
          <polygon points="32,3 33.8,7.2 38.4,7.6 34.8,10.5 36,15 32,12.5 28,15 29.2,10.5 25.6,7.6 30.2,7.2" fill={`url(#${gradGoldId})`} stroke="#141920" strokeWidth="1.5" />
          <circle cx="32" cy="34" r="20.2" fill={`url(#${gradTeamId})`} stroke="#ffffff" strokeWidth="3.2" />
          <circle cx="32" cy="34" r="20.2" stroke="#141920" strokeWidth="1.5" />
          <circle cx="32" cy="34" r="14" fill={dark} stroke="#ffffff" strokeWidth="2" />
          <g>
            <polygon points="32,21.5 38.5,28 32,34.5 25.5,28" fill="#ffffff" />
            <polygon points="25.5,28 32,34.5 25.5,41 19,34.5" fill={color} stroke="#ffffff" strokeWidth="0.9" />
            <polygon points="38.5,28 45,34.5 38.5,41 32,34.5" fill={color} stroke="#ffffff" strokeWidth="0.9" />
            <polygon points="32,34.5 38.5,41 32,47.5 25.5,41" fill="#ffffff" />
          </g>
          <circle cx="32" cy="34" r="14" stroke="#141920" strokeWidth="1.3" />
        </>
      )}

      {/* 3: Turin Oval Striped Crest */}
      {idx === 3 && (
        <>
          <ellipse cx="32" cy="33" rx="16.5" ry="22" fill={`url(#${gradTeamId})`} />
          <g clipPath={`url(#${clipCrestId})`}>
            <rect x="21" y="10" width="5.5" height="48" fill="#ffffff" />
            <rect x="29.25" y="10" width="5.5" height="48" fill={dark} />
            <rect x="37.5" y="10" width="5.5" height="48" fill="#ffffff" />
            <rect x="14" y="28.5" width="36" height="8.5" fill={`url(#${gradGoldId})`} stroke="#141920" strokeWidth="1.5" />
            <polygon points="12,10 38,10 18,46 12,46" fill={`url(#${gradGlossId})`} />
          </g>
          <ellipse cx="32" cy="33" rx="16.5" ry="22" stroke="#ffffff" strokeWidth="3.2" />
          <ellipse cx="32" cy="33" rx="16.5" ry="22" stroke="#141920" strokeWidth="1.6" />
          <polygon points="24,5 25.2,7.6 28,7.9 25.9,9.8 26.5,12.5 24,11 21.5,12.5 22.1,9.8 20,7.9 22.8,7.6" fill="#fde047" stroke="#141920" strokeWidth="1" />
          <polygon points="40,5 41.2,7.6 44,7.9 41.9,9.8 42.5,12.5 40,11 37.5,12.5 38.1,9.8 36,7.9 38.8,7.6" fill="#fde047" stroke="#141920" strokeWidth="1" />
        </>
      )}

      {/* 4: Gunner Cannon Royal Shield */}
      {idx === 4 && (
        <>
          <path d={shieldPath} fill={`url(#${gradTeamId})`} />
          <path d="M18 18 Q32 13 46 18 L44.5 34.5 Q42 46 32 52 Q22 46 19.5 34.5 Z" fill={dark} stroke="#ffffff" strokeWidth="1.5" />
          <g clipPath={`url(#${clipCrestId})`}>
            <polygon points="12,10 38,10 18,46 12,46" fill={`url(#${gradGlossId})`} />
          </g>
          <path d={shieldPath} stroke="#ffffff" strokeWidth="3.2" strokeLinejoin="round" />
          <path d={shieldPath} stroke="#141920" strokeWidth="1.6" strokeLinejoin="round" />
          <g transform="rotate(-22 32 34)">
            <rect x="20" y="29" width="24" height="8" rx="3" fill={`url(#${gradGoldId})`} stroke="#141920" strokeWidth="1.5" />
            <rect x="41" y="27.5" width="5" height="11" rx="1.5" fill="#fde047" stroke="#141920" strokeWidth="1.3" />
          </g>
          <circle cx="29" cy="36" r="6.2" fill="#ffffff" stroke="#141920" strokeWidth="1.6" />
          <circle cx="29" cy="36" r="2.4" fill={`url(#${gradGoldId})`} />
        </>
      )}

      {/* 5: Trident Devils Shield */}
      {idx === 5 && (
        <>
          <path d={shieldPath} fill={dark} />
          <g clipPath={`url(#${clipCrestId})`}>
            <path d="M10 22 L32 35 L54 22 L54 34 L32 47 L10 34 Z" fill={color} />
            <polygon points="12,10 38,10 18,46 12,46" fill={`url(#${gradGlossId})`} />
          </g>
          <path d={shieldPath} stroke="#ffffff" strokeWidth="3.2" strokeLinejoin="round" />
          <path d={shieldPath} stroke="#141920" strokeWidth="1.6" strokeLinejoin="round" />
          <path d="M32 46 V20 M22 23 L25 30 H39 L42 23 M28.5 23 L32 18 L35.5 23" stroke="#fde047" strokeWidth="3.4" strokeLinecap="round" strokeLinejoin="round" />
          <path d="M32 46 V20 M22 23 L25 30 H39 L42 23" stroke="#141920" strokeWidth="1" strokeLinecap="round" strokeLinejoin="round" />
        </>
      )}

      {/* 6: Lunar Crescent & Star Ring */}
      {idx === 6 && (
        <>
          <circle cx="32" cy="34" r="20.5" fill={dark} stroke="#ffffff" strokeWidth="3.2" />
          <circle cx="32" cy="34" r="20.5" stroke="#141920" strokeWidth="1.6" />
          <circle cx="32" cy="34" r="15.5" stroke={bright} strokeWidth="2.8" />
          <circle cx="32" cy="34" r="12" fill={color} />
          <path d="M35.5 23 A9.5 9.5 0 1 0 35.5 45 A7.4 7.4 0 1 1 35.5 23 Z" fill="#ffffff" stroke="#141920" strokeWidth="1.3" />
          <polygon points="40,26 41.4,29.3 45,29.6 42.2,32 43.1,35.5 40,33.6 36.9,35.5 37.8,32 35,29.6 38.6,29.3" fill="#fde047" stroke="#141920" strokeWidth="1" />
        </>
      )}

      {/* 7: Catalan Quarter Shield */}
      {idx === 7 && (
        <>
          <path d={shieldPath} fill={`url(#${gradTeamId})`} />
          <g clipPath={`url(#${clipCrestId})`}>
            <rect x="12" y="10" width="20" height="18" fill="#ffffff" />
            <rect x="32" y="10" width="20" height="18" fill={dark} />
            <rect x="20" y="10" width="4.5" height="18" fill={color} />
            <rect x="12" y="17" width="20" height="4.5" fill={color} />
            <rect x="36" y="12" width="3" height="14" fill="#fde047" />
            <rect x="42" y="12" width="3" height="14" fill="#fde047" />
            <rect x="18" y="33" width="6" height="24" fill="#ffffff" fillOpacity="0.88" />
            <rect x="29" y="33" width="6" height="24" fill={dark} />
            <rect x="40" y="33" width="6" height="24" fill="#ffffff" fillOpacity="0.88" />
            <rect x="12" y="28" width="40" height="6" fill={`url(#${gradGoldId})`} stroke="#141920" strokeWidth="1.3" />
            <polygon points="12,10 38,10 18,46 12,46" fill={`url(#${gradGlossId})`} />
          </g>
          <path d={shieldPath} stroke="#ffffff" strokeWidth="3.2" strokeLinejoin="round" />
          <path d={shieldPath} stroke="#141920" strokeWidth="1.6" strokeLinejoin="round" />
          <circle cx="32" cy="43" r="6.4" fill="#ffffff" stroke="#141920" strokeWidth="1.6" />
          <polygon points="32,39.2 35.3,41.6 34,45.5 30,45.5 28.7,41.6" fill="#141920" />
        </>
      )}

      {/* 8: Interlocked Star Ring */}
      {idx === 8 && (
        <>
          <circle cx="32" cy="34" r="20.5" fill={`url(#${gradTeamId})`} stroke="#ffffff" strokeWidth="3.4" />
          <circle cx="32" cy="34" r="20.5" stroke="#141920" strokeWidth="1.6" />
          <circle cx="32" cy="34" r="15" stroke={bright} strokeWidth="2.2" />
          <polygon
            points="32,18 36,30 48,34 36,38 32,50 28,38 16,34 28,30"
            fill="#ffffff"
            stroke="#141920"
            strokeWidth="1.6"
            strokeLinejoin="round"
          />
          <circle cx="32" cy="34" r="4.5" fill={`url(#${gradGoldId})`} stroke="#141920" strokeWidth="1.2" />
        </>
      )}

      {/* 9: Siege Sash Medallion */}
      {idx === 9 && (
        <>
          <circle cx="32" cy="34" r="20.5" fill={`url(#${gradTeamId})`} stroke="#ffffff" strokeWidth="3.2" />
          <circle cx="32" cy="34" r="20.5" stroke="#141920" strokeWidth="1.6" />
          <circle cx="32" cy="34" r="15.5" stroke="#ffffff" strokeWidth="2.4" strokeOpacity="0.9" />
          <path d="M21 23 H43 L41.5 36.5 Q39.5 45 32 49 Q24.5 45 22.5 36.5 Z" fill={dark} stroke="#ffffff" strokeWidth="1.6" strokeLinejoin="round" />
          <path d="M22 40 L42 26" stroke={`url(#${gradGoldId})`} strokeWidth="4.6" strokeLinecap="round" />
          <circle cx="32" cy="35" r="5.2" fill="#ffffff" stroke="#141920" strokeWidth="1.5" />
        </>
      )}

      {/* 10: Golden Eagle Winged Shield */}
      {idx === 10 && (
        <>
          <path d="M18 28 L5 19 L9 27 L4 29 L10 34 L7 38 L18 39 Z" fill={`url(#${gradGoldId})`} stroke="#141920" strokeWidth="1.4" strokeLinejoin="round" />
          <path d="M46 28 L59 19 L55 27 L60 29 L54 34 L57 38 L46 39 Z" fill={`url(#${gradGoldId})`} stroke="#141920" strokeWidth="1.4" strokeLinejoin="round" />
          <path d="M17 17 Q32 12 47 17 L45.5 36 Q43 49 32 55 Q21 49 18.5 36 Z" fill={`url(#${gradTeamId})`} stroke="#ffffff" strokeWidth="2.8" strokeLinejoin="round" />
          <path d="M17 17 Q32 12 47 17 L45.5 36 Q43 49 32 55 Q21 49 18.5 36 Z" stroke="#141920" strokeWidth="1.5" strokeLinejoin="round" />
          <path d="M25 27 L32 21.5 L39 27 L35 32 H29 Z" fill="#ffffff" stroke="#141920" strokeWidth="1.4" strokeLinejoin="round" />
          <circle cx="32" cy="40" r="5.2" fill="#fde047" stroke="#141920" strokeWidth="1.4" />
        </>
      )}

      {/* 11: Hexagonal Armored Crown Fortress */}
      {idx === 11 && (
        <>
          <polygon points="32,10 52,21.5 52,44.5 32,56 12,44.5 12,21.5" fill={dark} stroke="#ffffff" strokeWidth="3.4" strokeLinejoin="round" />
          <polygon points="32,10 52,21.5 52,44.5 32,56 12,44.5 12,21.5" stroke="#141920" strokeWidth="1.6" strokeLinejoin="round" />
          <path d="M19 20 Q32 16 45 20 L43.5 35 Q41 45 32 50 Q23 45 20.5 35 Z" fill={`url(#${gradTeamId})`} stroke="#ffffff" strokeWidth="1.8" strokeLinejoin="round" />
          <path d="M23 31 L21.5 23.5 L27.5 27.5 L32 21.5 L36.5 27.5 L42.5 23.5 L41 31 Z" fill={`url(#${gradGoldId})`} stroke="#141920" strokeWidth="1.3" strokeLinejoin="round" />
          <polygon points="32,35 33.4,38.3 37,38.6 34.2,41 35.1,44.5 32,42.6 28.9,44.5 29.8,41 27,38.6 30.6,38.3" fill="#ffffff" />
        </>
      )}
      {/* Optional 3-letter Club Code Sash */}
      {showCode && (
        <g>
          <rect
            x="17"
            y="47"
            width="30"
            height="12"
            rx="3"
            fill="#141920"
            stroke="#fde047"
            strokeWidth="1.2"
          />
          <text
            x="32"
            y="55.5"
            textAnchor="middle"
            fill="#ffffff"
            fontSize="8.5"
            fontWeight="800"
            fontFamily="ui-monospace, SFMono-Regular, monospace"
          >
            {clubCode}
          </text>
        </g>
      )}
    </svg>
  );
}

export function NodeKindIcon({
  kind,
  size = 22,
  color,
  dark,
  bright,
}: {
  kind: NodeKind;
  size?: number;
  color?: string;
  dark?: string;
  bright?: string;
}) {
  const defaultPalette: Record<NodeKind, { color: string; dark: string; bright: string }> = {
    outpost: { color: '#2563eb', dark: '#1d4ed8', bright: '#93c5fd' },
    citadel: { color: '#2563eb', dark: '#1e3a8a', bright: '#93c5fd' },
    forge: { color: '#d97706', dark: '#92400e', bright: '#fde047' },
    spire: { color: '#0284c7', dark: '#075985', bright: '#7dd3fc' },
    artillery: { color: '#dc2626', dark: '#991b1b', bright: '#fca5a5' },
    bastion: { color: '#7c3aed', dark: '#5b21b6', bright: '#ddd6fe' },
    sanctuary: { color: '#0d9488', dark: '#0f172a', bright: '#5eead4' },
    arsenal: { color: '#e11d48', dark: '#9f1239', bright: '#fda4af' },
    laser: { color: '#0891b2', dark: '#155e75', bright: '#67e8f9' },
    mortar: { color: '#d97706', dark: '#92400e', bright: '#fde047' },
    radar: { color: '#2563eb', dark: '#1e3a8a', bright: '#93c5fd' },
    bunker: { color: '#334155', dark: '#0f172a', bright: '#94a3b8' },
  };

  const p = defaultPalette[kind];
  return (
    <ClubCrestBadge
      index={NODE_KIND_TO_LOGO_INDEX[kind]}
      size={size}
      color={color ?? p.color}
      dark={dark ?? p.dark}
      bright={bright ?? p.bright}
    />
  );
}
