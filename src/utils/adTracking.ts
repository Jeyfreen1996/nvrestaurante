import { isSupabaseConfigured, supabase } from '../lib/supabase';

export type AdMetricEventType = 'impression' | 'click' | 'conversion';

export type AdMetricSource =
  | 'floating_card'
  | 'map_pin'
  | 'offer_bubble'
  | 'list_card'
  | 'menu_drawer'
  | 'directions_cta'
  | 'whatsapp_cta'
  | 'coupon_redeem';

export interface AdMetricEvent {
  id: string;
  type: AdMetricEventType;
  restaurantId: string;
  campaignId?: string;
  source: AdMetricSource;
  timestamp: string;
  metadata?: Record<string, string | number | boolean>;
}

export interface AdMetricSummary {
  impressions: number;
  clicks: number;
  conversions: number;
  lastUpdated: string;
}

const METRICS_STORAGE_KEY = 'mvd_mesa_ad_metrics_v1';
const REDEEMED_COUPONS_KEY = 'mvd_mesa_redeemed_coupons_v1';

type RemoteTracker = (event: AdMetricEvent) => void | Promise<void>;
let remoteTracker: RemoteTracker | null = null;

/**
 * Permite conectar un backend (Supabase / Firebase) sin modificar los componentes de UI.
 */
export function registerRemoteAdTracker(tracker: RemoteTracker | null): void {
  remoteTracker = tracker;
}

function readMetricsMap(): Record<string, AdMetricSummary> {
  try {
    const raw = localStorage.getItem(METRICS_STORAGE_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === 'object' ? parsed : {};
  } catch {
    return {};
  }
}

function writeMetricsMap(map: Record<string, AdMetricSummary>): void {
  try {
    localStorage.setItem(METRICS_STORAGE_KEY, JSON.stringify(map));
  } catch {
    // Ignorar errores de cuota de almacenamiento
  }
}

export function trackAdEvent(
  type: AdMetricEventType,
  restaurantId: string,
  source: AdMetricSource,
  options?: { campaignId?: string; metadata?: Record<string, string | number | boolean> }
): AdMetricEvent {
  const event: AdMetricEvent = {
    id: `${type}-${restaurantId}-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    type,
    restaurantId,
    campaignId: options?.campaignId,
    source,
    timestamp: new Date().toISOString(),
    metadata: options?.metadata,
  };

  const map = readMetricsMap();
  const prev = map[restaurantId] ?? {
    impressions: 0,
    clicks: 0,
    conversions: 0,
    lastUpdated: event.timestamp,
  };

  const next: AdMetricSummary = {
    impressions: prev.impressions + (type === 'impression' ? 1 : 0),
    clicks: prev.clicks + (type === 'click' ? 1 : 0),
    conversions: prev.conversions + (type === 'conversion' ? 1 : 0),
    lastUpdated: event.timestamp,
  };

  map[restaurantId] = next;
  writeMetricsMap(map);

  if (remoteTracker) {
    Promise.resolve(remoteTracker(event)).catch(() => {
      // No interrumpir la experiencia del usuario si falla telemetría remota
    });
  } else if (isSupabaseConfigured && supabase) {
    Promise.resolve(
      supabase.from('ad_metric_events').insert({
        id: event.id,
        type: event.type,
        restaurant_id: event.restaurantId,
        campaign_id: event.campaignId ?? null,
        source: event.source,
        metadata: event.metadata ?? {},
        created_at: event.timestamp,
      })
    ).catch(() => {
      // No interrumpir la experiencia del usuario si falla telemetría remota
    });
  }

  return event;
}

export function trackAdImpression(
  restaurantId: string,
  source: AdMetricSource,
  campaignId?: string
): AdMetricEvent {
  return trackAdEvent('impression', restaurantId, source, { campaignId });
}

export function trackAdClick(
  restaurantId: string,
  source: AdMetricSource,
  campaignId?: string
): AdMetricEvent {
  return trackAdEvent('click', restaurantId, source, { campaignId });
}

export function trackAdConversion(
  restaurantId: string,
  source: Extract<AdMetricSource, 'directions_cta' | 'whatsapp_cta' | 'coupon_redeem'>,
  campaignId?: string,
  metadata?: Record<string, string | number | boolean>
): AdMetricEvent {
  return trackAdEvent('conversion', restaurantId, source, { campaignId, metadata });
}

export function getAdMetricsSummary(restaurantId?: string): Record<string, AdMetricSummary> {
  const map = readMetricsMap();
  if (!restaurantId) return map;
  return map[restaurantId] ? { [restaurantId]: map[restaurantId] } : {};
}

export function loadRedeemedCouponIds(): string[] {
  try {
    const raw = localStorage.getItem(REDEEMED_COUPONS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed.filter((id): id is string => typeof id === 'string') : [];
  } catch {
    return [];
  }
}

export function markCouponRedeemedInStorage(couponId: string): string[] {
  const current = loadRedeemedCouponIds();
  if (current.includes(couponId)) return current;
  const next = [...current, couponId];
  try {
    localStorage.setItem(REDEEMED_COUPONS_KEY, JSON.stringify(next));
  } catch {
    // ignore
  }
  return next;
}

export function generateShortCouponCode(prefix: string): string {
  const cleanPrefix = prefix
    .toUpperCase()
    .replace(/[^A-Z0-9]/g, '')
    .slice(0, 4) || 'NV';
  const num = Math.floor(100 + Math.random() * 900);
  return `${cleanPrefix}-${num}`;
}
