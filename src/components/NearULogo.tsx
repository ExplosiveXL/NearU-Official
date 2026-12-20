import { COLORS } from '../constants/theme';

interface NearULogoProps {
  size?: number;
  showWordmark?: boolean;
  lightText?: boolean;
}

export function NearULogo({ size = 34, showWordmark = true, lightText = false }: NearULogoProps) {
  return (
    <div className="nearu-logo-row">
      <div
        className="nearu-logo-badge"
        style={{
          width: size,
          height: size,
          borderRadius: size * 0.24,
        }}
      >
        <svg width={size * 0.78} height={size * 0.78} viewBox="0 0 64 64" aria-hidden="true">
          <rect x="4" y="4" width="56" height="56" rx="14" fill="#0F172A" />
          <path
            d="M12 16 L26 16 L26 32 C26 36 38 36 38 32 L38 16 L52 16 L52 48 L12 48 Z"
            fill={COLORS.primaryGreen}
          />
          <path
            d="M12 16 L32 34 L52 16"
            stroke={COLORS.accentGold}
            strokeWidth="4.5"
            strokeLinecap="round"
            fill="none"
          />
          <path
            d="M12 48 L26 34 M52 48 L38 34"
            stroke={COLORS.accentGold}
            strokeWidth="4.5"
            strokeLinecap="round"
            fill="none"
          />
        </svg>
      </div>
      {showWordmark && (
        <span className="nearu-logo-wordmark" style={{ color: lightText ? '#FFFFFF' : COLORS.ink }}>
          NearU
        </span>
      )}
    </div>
  );
}
