import { NodeKind } from '../game/types';

interface EmblemProps {
  index: number;
  size?: number;
  color?: string;
}

export function CommanderEmblem({ index, size = 20, color = '#60a5fa' }: EmblemProps) {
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
          <polygon points="12,3 21,18 12,14 3,18" stroke={color} strokeWidth="1.8" fill={color} fillOpacity="0.18" />
          <circle cx="12" cy="11" r="2" fill={color} />
        </>
      )}
      {variant === 1 && (
        <>
          <polygon points="12,2 21,12 12,22 3,12" stroke={color} strokeWidth="1.8" fill={color} fillOpacity="0.15" />
          <polygon points="12,7 16,12 12,17 8,12" fill={color} />
        </>
      )}
      {variant === 2 && (
        <>
          <polygon points="12,2 20,6.5 20,17.5 12,22 4,17.5 4,6.5" stroke={color} strokeWidth="1.8" fill={color} fillOpacity="0.15" />
          <path d="M8 14L12 8L16 14" stroke={color} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
        </>
      )}
      {variant === 3 && (
        <>
          <rect x="4" y="4" width="16" height="16" rx="2" stroke={color} strokeWidth="1.8" fill={color} fillOpacity="0.15" />
          <path d="M8 12H16M12 8V16" stroke={color} strokeWidth="2" strokeLinecap="round" />
        </>
      )}
      {variant === 4 && (
        <>
          <circle cx="12" cy="12" r="8.5" stroke={color} strokeWidth="1.8" fill={color} fillOpacity="0.14" />
          <polygon points="12,6 17,15 7,15" fill={color} />
        </>
      )}
      {variant === 5 && (
        <>
          <path d="M12 2L19 6V13C19 17.5 15.8 20.6 12 22C8.2 20.6 5 17.5 5 13V6L12 2Z" stroke={color} strokeWidth="1.8" fill={color} fillOpacity="0.16" />
          <circle cx="12" cy="11.5" r="2.6" fill={color} />
        </>
      )}
    </svg>
  );
}

export function NodeKindIcon({ kind, size = 20 }: { kind: NodeKind; size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" aria-hidden="true" className="shrink-0">
      {kind === 'outpost' && (
        <>
          <path d="M4 11.5L12 4.5L20 11.5" stroke="#93c5fd" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
          <path d="M6.5 10.5V19.5H17.5V10.5" fill="#1e3a8a" stroke="#60a5fa" strokeWidth="1.7" strokeLinejoin="round" />
          <rect x="10.2" y="14" width="3.6" height="5.5" rx="0.6" fill="#93c5fd" />
        </>
      )}
      {kind === 'citadel' && (
        <>
          <path d="M3.5 9V20H20.5V9" fill="#1e3a8a" stroke="#60a5fa" strokeWidth="1.7" strokeLinejoin="round" />
          <path d="M3.5 9V6H6.5V8H9.5V5.5L12 3.5L14.5 5.5V8H17.5V6H20.5V9" stroke="#93c5fd" strokeWidth="1.7" strokeLinejoin="round" />
          <rect x="10" y="13.5" width="4" height="6.5" rx="1.5" fill="#93c5fd" />
        </>
      )}
      {kind === 'forge' && (
        <>
          <path d="M16.5 4.5H19V10" stroke="#fde047" strokeWidth="1.8" strokeLinecap="round" />
          <path d="M3.5 12L9.5 7.5V11L15 7.5V11L20.5 11.5V19.5H3.5V12Z" fill="#78350f" stroke="#fbbf24" strokeWidth="1.7" strokeLinejoin="round" />
          <rect x="7" y="14" width="3" height="3" rx="0.5" fill="#fde047" />
          <rect x="13" y="14" width="3" height="3" rx="0.5" fill="#fde047" />
        </>
      )}
      {kind === 'spire' && (
        <>
          <path d="M12 2.5L17.5 11.5H6.5L12 2.5Z" fill="#0369a1" stroke="#38bdf8" strokeWidth="1.7" strokeLinejoin="round" />
          <path d="M7.5 11.5V20H16.5V11.5" fill="#0c4a6e" stroke="#38bdf8" strokeWidth="1.7" strokeLinejoin="round" />
          <circle cx="12" cy="15.5" r="1.8" fill="#bae6fd" />
        </>
      )}
      {kind === 'artillery' && (
        <>
          <path d="M5 13.5H19V20H5V13.5Z" fill="#7c2d12" stroke="#fb923c" strokeWidth="1.7" strokeLinejoin="round" />
          <circle cx="10.5" cy="11.5" r="3.8" fill="#ea580c" stroke="#fed7aa" strokeWidth="1.5" />
          <path d="M12.8 9.8L20.5 4.2" stroke="#fdba74" strokeWidth="2.8" strokeLinecap="round" />
          <circle cx="20.8" cy="3.9" r="1.4" fill="#fef08a" />
        </>
      )}
    </svg>
  );
}
