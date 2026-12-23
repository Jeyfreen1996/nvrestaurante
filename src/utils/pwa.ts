import type { AppBranding } from '../types/management';

let dynamicManifestObjectUrl: string | null = null;

/**
 * Registra el Service Worker de la PWA para soporte offline, carga rápida e instalación nativa.
 */
export function registerPwaServiceWorker(): void {
  if (typeof window === 'undefined' || !('serviceWorker' in navigator)) return;

  const isLocalhost =
    window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1';
  if (window.location.protocol !== 'https:' && !isLocalhost) return;

  window.addEventListener('load', () => {
    navigator.serviceWorker
      .register('/sw.js', { scope: '/' })
      .then((registration) => {
        registration.addEventListener('updatefound', () => {
          const nextWorker = registration.installing;
          if (!nextWorker) return;
          nextWorker.addEventListener('statechange', () => {
            if (nextWorker.state === 'installed' && navigator.serviceWorker.controller) {
              nextWorker.postMessage({ type: 'SKIP_WAITING' });
            }
          });
        });
      })
      .catch(() => {
        // Silenciar si el entorno embebido bloquea Service Workers
      });
  });
}

/**
 * Sincroniza dinámicamente el manifiesto PWA, favicon, apple-touch-icon y theme-color
 * usando el nombre, logo y colores configurados desde el Panel Super Admin.
 */
export function syncDynamicPwaBranding(branding: AppBranding): void {
  if (typeof document === 'undefined') return;

  const appName = branding.appName.trim() || 'Nos vemos';
  const tagline = branding.splashTagline?.trim() || 'Descubrí, comé y ahorrá';
  const themeColor = branding.pwaThemeColor || '#e85d2a';
  const bgColor = branding.splashBgColor || '#111827';
  const origin = window.location.origin;

  document.title = `${appName} — ${tagline}`;

  const appleTitle = document.querySelector<HTMLMetaElement>('meta[name="apple-mobile-web-app-title"]');
  if (appleTitle) appleTitle.content = appName;

  const launcherIcon = branding.appIconUrl || branding.logoUrl;

  if (launcherIcon) {
    const iconLink = document.querySelector<HTMLLinkElement>('link[rel="icon"]');
    if (iconLink) iconLink.href = launcherIcon;

    const appleIcon = document.querySelector<HTMLLinkElement>('link[rel="apple-touch-icon"]');
    if (appleIcon) appleIcon.href = launcherIcon;
  }

  // Generar manifiesto dinámico para que la instalación PWA refleje nombre, ícono y colores del Admin
  const icons = launcherIcon
    ? [
        { src: launcherIcon, sizes: '192x192', type: 'image/png', purpose: 'any' },
        { src: launcherIcon, sizes: '512x512', type: 'image/png', purpose: 'any maskable' },
      ]
    : [
        { src: `${origin}/icons/icon-192.png`, sizes: '192x192', type: 'image/png', purpose: 'any' },
        { src: `${origin}/icons/icon-512.png`, sizes: '512x512', type: 'image/png', purpose: 'any' },
        {
          src: `${origin}/icons/icon-maskable-512.png`,
          sizes: '512x512',
          type: 'image/png',
          purpose: 'maskable',
        },
      ];

  const manifestPayload = {
    id: '/',
    name: `${appName} — ${tagline}`,
    short_name: appName.slice(0, 14),
    description: tagline,
    start_url: `${origin}/`,
    scope: `${origin}/`,
    display: 'standalone',
    orientation: 'portrait-primary',
    background_color: bgColor,
    theme_color: themeColor,
    lang: 'es-UY',
    icons,
  };

  try {
    const manifestLink = document.querySelector<HTMLLinkElement>('link[rel="manifest"]');
    if (manifestLink) {
      if (dynamicManifestObjectUrl) {
        URL.revokeObjectURL(dynamicManifestObjectUrl);
      }
      const blob = new Blob([JSON.stringify(manifestPayload)], {
        type: 'application/manifest+json',
      });
      dynamicManifestObjectUrl = URL.createObjectURL(blob);
      manifestLink.href = dynamicManifestObjectUrl;
    }
  } catch {
    // Mantener /manifest.webmanifest estático si Blob URL no está disponible
  }
}
