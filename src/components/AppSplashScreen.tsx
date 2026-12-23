import { useEffect, useState } from 'react';
import type { AppBranding } from '../types/management';
import { BrandMark } from './BrandMark';

interface AppSplashScreenProps {
  branding: AppBranding;
  durationMs?: number;
  forceVisible?: boolean;
  onFinish?: () => void;
}

export function AppSplashScreen({
  branding,
  durationMs = 1350,
  forceVisible = false,
  onFinish,
}: AppSplashScreenProps) {
  const [fading, setFading] = useState(false);
  const [hidden, setHidden] = useState(false);

  useEffect(() => {
    if (forceVisible) return;

    const fadeTimer = window.setTimeout(() => setFading(true), durationMs);
    const hideTimer = window.setTimeout(() => {
      setHidden(true);
      onFinish?.();
    }, durationMs + 360);

    return () => {
      window.clearTimeout(fadeTimer);
      window.clearTimeout(hideTimer);
    };
  }, [durationMs, forceVisible, onFinish]);

  if (hidden && !forceVisible) return null;

  const bgColor = branding.splashBgColor || '#111827';
  const accentColor = branding.pwaThemeColor || '#e85d2a';
  const tagline = branding.splashTagline || 'Descubrí, comé y ahorrá';

  return (
    <div
      id="app-splash-screen"
      className={`app-splash-overlay ${fading && !forceVisible ? 'is-fading' : ''}`}
      style={{ backgroundColor: bgColor }}
      role="status"
      aria-label={`Cargando ${branding.appName}`}
    >
      {branding.splashImageUrl && (
        <>
          <img
            src={branding.splashImageUrl}
            alt=""
            className="app-splash-bg-img"
            aria-hidden="true"
          />
          <div className="app-splash-scrim" aria-hidden="true" />
        </>
      )}

      <div className="app-splash-center">
        <div
          className="app-splash-logo-wrap"
          style={{
            borderRadius: '50%',
            boxShadow: `0 22px 48px -12px ${accentColor}88`,
            borderColor: 'rgba(255, 255, 255, 0.24)',
          }}
        >
          <BrandMark branding={branding} size={86} />
        </div>

        <h1 className="app-splash-title">{branding.appName}</h1>
        <p className="app-splash-tagline">{tagline}</p>

        <div className="app-splash-loader-track" aria-hidden="true">
          <div className="app-splash-loader-bar" style={{ background: accentColor }} />
        </div>
      </div>
    </div>
  );
}
