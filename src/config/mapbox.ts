import type { StyleSpecification } from 'mapbox-gl';
import type { MapTheme } from '../types/restaurant';

export interface MapboxSecurityStatus {
  token: string | null;
  isValidPublicToken: boolean;
  reason: 'ok' | 'missing' | 'secret_token_blocked' | 'invalid_format';
}

/**
 * Lee y valida el token público de Mapbox desde las variables de entorno de Vite.
 * Nunca permite tokens secretos (sk.*) en el cliente y provee fallback limpio a CartoDB.
 */
export function getMapboxConfig(): MapboxSecurityStatus {
  const env = import.meta.env as Record<string, unknown>;
  const candidate =
    env.VITE_MAPBOX_ACCESS_TOKEN ??
    env.VITE_MAPBOX_TOKEN ??
    env.NEXT_PUBLIC_MAPBOX_ACCESS_TOKEN;
  const rawToken =
    typeof candidate === 'string'
      ? candidate.trim().replace(/^["']|["']$/g, '').trim()
      : '';

  if (!rawToken) {
    return {
      token: null,
      isValidPublicToken: false,
      reason: 'missing',
    };
  }

  if (rawToken.startsWith('sk.')) {
    console.error(
      '[Seguridad Mapbox] Se detectó un token secreto (sk.*). Nunca expongas tokens secretos en el frontend. Usa un token público (pk.*) con restricciones de URL.'
    );
    return {
      token: null,
      isValidPublicToken: false,
      reason: 'secret_token_blocked',
    };
  }

  if (!rawToken.startsWith('pk.')) {
    return {
      token: null,
      isValidPublicToken: false,
      reason: 'invalid_format',
    };
  }

  return {
    token: rawToken,
    isValidPublicToken: true,
    reason: 'ok',
  };
}

/**
 * Estilos vectoriales minimalistas de Mapbox (equivalentes vectoriales a Positron y Dark Matter)
 */
export const MAPBOX_VECTOR_STYLES: Record<MapTheme, string> = {
  light: 'mapbox://styles/mapbox/light-v11',
  dark: 'mapbox://styles/mapbox/dark-v11',
};

/**
 * Fallback automático a CartoDB Positron (claro) y CartoDB Dark Matter (oscuro)
 * en formato Mapbox Style Specification por si el token no está configurado o falla la red.
 */
export function getCartoRasterStyle(theme: MapTheme): StyleSpecification {
  const tiles =
    theme === 'light'
      ? [
          'https://a.basemaps.cartocdn.com/light_all/{z}/{x}/{y}@2x.png',
          'https://b.basemaps.cartocdn.com/light_all/{z}/{x}/{y}@2x.png',
          'https://c.basemaps.cartocdn.com/light_all/{z}/{x}/{y}@2x.png',
        ]
      : [
          'https://a.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}@2x.png',
          'https://b.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}@2x.png',
          'https://c.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}@2x.png',
        ];

  return {
    version: 8,
    name: theme === 'light' ? 'CartoDB Positron' : 'CartoDB Dark Matter',
    sources: {
      carto: {
        type: 'raster',
        tiles,
        tileSize: 256,
        attribution: '© OpenStreetMap · © CARTO',
      },
    },
    layers: [
      {
        id: 'carto-base',
        type: 'raster',
        source: 'carto',
        minzoom: 0,
        maxzoom: 20,
      },
    ],
  };
}

export const MONTEVIDEO_CENTER: [number, number] = [-56.1735, -34.9108];
export const DEFAULT_ZOOM = 13.1;
export const PRICE_BADGE_MIN_ZOOM = 14.1;
