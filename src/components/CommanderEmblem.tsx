import { NodeKind } from '../game/types';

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

export function NodeKindIcon({ kind, size = 20 }: { kind: NodeKind; size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" aria-hidden="true" className="shrink-0">
      {kind === 'outpost' && (
        <>
          <path d="M6.5 10.5V19.5H17.5V10.5" fill="#f7f6f0" stroke="#1f2429" strokeWidth="1.6" strokeLinejoin="round" />
          <path d="M4 11.2L12 4.2L20 11.2H4Z" fill="#2563eb" stroke="#1f2429" strokeWidth="1.6" strokeLinejoin="round" />
          <rect x="10.2" y="14" width="3.6" height="5.5" rx="0.6" fill="#1d4ed8" />
        </>
      )}
      {kind === 'citadel' && (
        <>
          <path d="M3.5 9V20H20.5V9" fill="#f7f6f0" stroke="#1f2429" strokeWidth="1.6" strokeLinejoin="round" />
          <path d="M3.5 9V6H6.5V8H9.5V5.5L12 3.5L14.5 5.5V8H17.5V6H20.5V9H3.5Z" fill="#2563eb" stroke="#1f2429" strokeWidth="1.5" strokeLinejoin="round" />
          <rect x="10" y="13.5" width="4" height="6.5" rx="1.5" fill="#1f2429" />
        </>
      )}
      {kind === 'forge' && (
        <>
          <path d="M16.5 4.5H19V10" stroke="#1f2429" strokeWidth="1.8" strokeLinecap="round" />
          <path d="M3.5 12L9.5 7.5V11L15 7.5V11L20.5 11.5V19.5H3.5V12Z" fill="#f59e0b" stroke="#1f2429" strokeWidth="1.6" strokeLinejoin="round" />
          <rect x="7" y="14" width="3" height="3" rx="0.5" fill="#f7f6f0" stroke="#1f2429" strokeWidth="1" />
          <rect x="13" y="14" width="3" height="3" rx="0.5" fill="#f7f6f0" stroke="#1f2429" strokeWidth="1" />
        </>
      )}
      {kind === 'spire' && (
        <>
          <path d="M7.5 11.5V20H16.5V11.5" fill="#f7f6f0" stroke="#1f2429" strokeWidth="1.6" strokeLinejoin="round" />
          <path d="M12 2.5L17.5 11.5H6.5L12 2.5Z" fill="#0284c7" stroke="#1f2429" strokeWidth="1.6" strokeLinejoin="round" />
          <circle cx="12" cy="15.5" r="1.8" fill="#1f2429" />
        </>
      )}
      {kind === 'artillery' && (
        <>
          <path d="M5 13.5H19V20H5V13.5Z" fill="#e5e3d8" stroke="#1f2429" strokeWidth="1.6" strokeLinejoin="round" />
          <path d="M12.5 10L20.5 4.2" stroke="#1f2429" strokeWidth="3.2" strokeLinecap="round" />
          <path d="M12.5 10L20.5 4.2" stroke="#ea580c" strokeWidth="1.6" strokeLinecap="round" />
          <circle cx="10.5" cy="11.5" r="3.8" fill="#ea580c" stroke="#1f2429" strokeWidth="1.5" />
          <circle cx="20.8" cy="3.9" r="1.6" fill="#facc15" stroke="#1f2429" strokeWidth="0.9" />
        </>
      )}
      {kind === 'bastion' && (
        <>
          <path d="M4.5 11.5H19.5V20H4.5V11.5Z" fill="#e5e3d8" stroke="#1f2429" strokeWidth="1.6" strokeLinejoin="round" />
          <polygon points="12,3 20.5,11.5 12,15.5 3.5,11.5" fill="#7c3aed" stroke="#1f2429" strokeWidth="1.5" strokeLinejoin="round" />
          <polygon points="12,6.2 15.2,9.5 12,12.8 8.8,9.5" fill="#fde047" />
        </>
      )}
      {kind === 'sanctuary' && (
        <>
          <path d="M5.5 12H18.5V20H5.5V12Z" fill="#f7f6f0" stroke="#1f2429" strokeWidth="1.6" strokeLinejoin="round" />
          <path d="M4 12.2C6 6.5 18 6.5 20 12.2H4Z" fill="#0d9488" stroke="#1f2429" strokeWidth="1.6" strokeLinejoin="round" />
          <path d="M13.5 3.5A4.2 4.2 0 1 0 13.5 9.8A3 3 0 1 1 13.5 3.5Z" fill="#f59e0b" stroke="#1f2429" strokeWidth="1" />
        </>
      )}
      {kind === 'arsenal' && (
        <>
          <path d="M4.5 12H19.5V20H4.5V12Z" fill="#f7f6f0" stroke="#1f2429" strokeWidth="1.6" strokeLinejoin="round" />
          <polygon points="4,12.2 9,5.2 12,10.5 15,5.2 20,12.2" fill="#e11d48" stroke="#1f2429" strokeWidth="1.5" strokeLinejoin="round" />
          <polygon points="12,14 15,18.2 9,18.2" fill="#1f2429" />
        </>
      )}
    </svg>
  );
}
