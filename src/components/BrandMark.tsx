import type { AppBranding } from '../types/management';

interface BrandMarkProps {
  branding?: Partial<Pick<AppBranding, 'appName' | 'logoUrl' | 'pwaThemeColor'>>;
  size?: number;
  /** Cuando true, fuerza el isotipo circular limpio NV incluso si existe logoUrl */
  preferMonogram?: boolean;
  className?: string;
}

/**
 * Isotipo circular minimalista de "Nos vemos" (monograma geométrico NV limpio,
 * sin texto diminuto) para la barra superior, splash screen, guía y portales.
 */
export function BrandMark({
  branding,
  size = 28,
  preferMonogram = false,
  className = '',
}: BrandMarkProps) {
  const accent = branding?.pwaThemeColor || '#e85d2a';
  const appName = branding?.appName || 'Nos vemos';

  if (branding?.logoUrl && !preferMonogram) {
    return (
      <img
        src={branding.logoUrl}
        alt={appName}
        className={`app-brand-logo-img ${className}`.trim()}
        style={{ width: size, height: size, borderRadius: '50%' }}
      />
    );
  }

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 64 64"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className || undefined}
      role="img"
      aria-label={appName}
      style={{ display: 'block', borderRadius: '50%', flexShrink: 0 }}
    >
      <defs>
        <linearGradient id="nv-brand-grad" x1="8" y1="6" x2="58" y2="58" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#ff7a45" />
          <stop offset="55%" stopColor={accent} />
          <stop offset="100%" stopColor="#c2410c" />
        </linearGradient>
      </defs>
      <circle cx="32" cy="32" r="32" fill="url(#nv-brand-grad)" />
      <circle cx="32" cy="32" r="29.5" stroke="rgba(255,255,255,0.28)" strokeWidth="1.4" />
      <text
        x="32"
        y="33.5"
        textAnchor="middle"
        dominantBaseline="central"
        fill="#FFFFFF"
        fontFamily="'Plus Jakarta Sans', 'Inter', system-ui, -apple-system, sans-serif"
        fontSize="24"
        fontWeight="800"
        letterSpacing="-1.2"
      >
        NV
      </text>
    </svg>
  );
}
