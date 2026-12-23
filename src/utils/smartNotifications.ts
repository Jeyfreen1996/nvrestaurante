import type { Restaurant, UserLocation } from '../types/restaurant';
import type {
  AppBranding,
  RestaurantReview,
  SmartNotification,
  SmartNotificationAdminConfig,
  SmartNotificationPrefs,
} from '../types/management';
import { calculateDistanceKm, formatUYU } from './geo';

export const DEFAULT_NOTIFICATION_PREFS: SmartNotificationPrefs = {
  enabled: true,
  promosAndCoupons: true,
  nearbyGps: true,
  mealtimeSuggestions: true,
  favoritesAndCommunity: true,
  quietHoursEnabled: true,
  preferredNeighborhood: 'Todos',
};

export const DEFAULT_ADMIN_NOTIFICATION_CONFIG: SmartNotificationAdminConfig = {
  globallyPaused: false,
  pausedBannerMessage:
    'Las notificaciones inteligentes están pausadas temporalmente por el equipo de administración.',
  enableLiveBroadcasts: true,
  enableNearbyGps: true,
  enableMealtimeSuggestions: true,
  enablePromosAndCoupons: true,
  enableFavoritesAndCommunity: true,
  enableNativeBrowserPush: true,
  nearbyRadiusMeters: 850,
  quietHoursStartHour: 23,
  quietHoursEndHour: 8,
  breakfastTitle: 'Arrancá la mañana con un buen café',
  breakfastBadge: 'DESAYUNO',
  lunchTitle: 'Sugerencia inteligente para tu almuerzo',
  lunchBadge: 'ALMUERZO',
  meriendaTitle: 'Hora de merienda en Montevideo',
  meriendaBadge: 'MERIENDA',
  dinnerTitle: '¿Dónde cenar hoy en Montevideo?',
  dinnerBadge: 'HORA DE CENA',
  nearbyBadge: 'CERCA DE VOS',
  communityBadge: 'COMUNIDAD',
  testTitle: '¡Notificaciones activas en {appName}!',
  testBody: 'Vas a recibir alertas de promos flash, cupones cercanos y novedades de tus favoritos.',
};

export function mergeAdminNotificationConfig(raw: unknown): SmartNotificationAdminConfig {
  if (!raw || typeof raw !== 'object') {
    return { ...DEFAULT_ADMIN_NOTIFICATION_CONFIG };
  }
  const src = raw as Partial<SmartNotificationAdminConfig>;
  const clamp = (val: unknown, min: number, max: number, fallback: number) => {
    const n = Number(val);
    if (!Number.isFinite(n)) return fallback;
    return Math.min(max, Math.max(min, Math.round(n)));
  };
  const cleanStr = (val: unknown, fallback: string) =>
    typeof val === 'string' && val.trim().length > 0 ? val : fallback;

  return {
    globallyPaused: Boolean(src.globallyPaused ?? DEFAULT_ADMIN_NOTIFICATION_CONFIG.globallyPaused),
    pausedBannerMessage: cleanStr(
      src.pausedBannerMessage,
      DEFAULT_ADMIN_NOTIFICATION_CONFIG.pausedBannerMessage
    ),
    enableLiveBroadcasts:
      src.enableLiveBroadcasts ?? DEFAULT_ADMIN_NOTIFICATION_CONFIG.enableLiveBroadcasts,
    enableNearbyGps: src.enableNearbyGps ?? DEFAULT_ADMIN_NOTIFICATION_CONFIG.enableNearbyGps,
    enableMealtimeSuggestions:
      src.enableMealtimeSuggestions ?? DEFAULT_ADMIN_NOTIFICATION_CONFIG.enableMealtimeSuggestions,
    enablePromosAndCoupons:
      src.enablePromosAndCoupons ?? DEFAULT_ADMIN_NOTIFICATION_CONFIG.enablePromosAndCoupons,
    enableFavoritesAndCommunity:
      src.enableFavoritesAndCommunity ??
      DEFAULT_ADMIN_NOTIFICATION_CONFIG.enableFavoritesAndCommunity,
    enableNativeBrowserPush:
      src.enableNativeBrowserPush ?? DEFAULT_ADMIN_NOTIFICATION_CONFIG.enableNativeBrowserPush,
    nearbyRadiusMeters: clamp(
      src.nearbyRadiusMeters,
      150,
      5000,
      DEFAULT_ADMIN_NOTIFICATION_CONFIG.nearbyRadiusMeters
    ),
    quietHoursStartHour: clamp(
      src.quietHoursStartHour,
      0,
      23,
      DEFAULT_ADMIN_NOTIFICATION_CONFIG.quietHoursStartHour
    ),
    quietHoursEndHour: clamp(
      src.quietHoursEndHour,
      0,
      23,
      DEFAULT_ADMIN_NOTIFICATION_CONFIG.quietHoursEndHour
    ),
    breakfastTitle: cleanStr(src.breakfastTitle, DEFAULT_ADMIN_NOTIFICATION_CONFIG.breakfastTitle),
    breakfastBadge: cleanStr(src.breakfastBadge, DEFAULT_ADMIN_NOTIFICATION_CONFIG.breakfastBadge),
    lunchTitle: cleanStr(src.lunchTitle, DEFAULT_ADMIN_NOTIFICATION_CONFIG.lunchTitle),
    lunchBadge: cleanStr(src.lunchBadge, DEFAULT_ADMIN_NOTIFICATION_CONFIG.lunchBadge),
    meriendaTitle: cleanStr(src.meriendaTitle, DEFAULT_ADMIN_NOTIFICATION_CONFIG.meriendaTitle),
    meriendaBadge: cleanStr(src.meriendaBadge, DEFAULT_ADMIN_NOTIFICATION_CONFIG.meriendaBadge),
    dinnerTitle: cleanStr(src.dinnerTitle, DEFAULT_ADMIN_NOTIFICATION_CONFIG.dinnerTitle),
    dinnerBadge: cleanStr(src.dinnerBadge, DEFAULT_ADMIN_NOTIFICATION_CONFIG.dinnerBadge),
    nearbyBadge: cleanStr(src.nearbyBadge, DEFAULT_ADMIN_NOTIFICATION_CONFIG.nearbyBadge),
    communityBadge: cleanStr(src.communityBadge, DEFAULT_ADMIN_NOTIFICATION_CONFIG.communityBadge),
    testTitle: cleanStr(src.testTitle, DEFAULT_ADMIN_NOTIFICATION_CONFIG.testTitle),
    testBody: cleanStr(src.testBody, DEFAULT_ADMIN_NOTIFICATION_CONFIG.testBody),
  };
}

export function getMontevideoHour(): number {
  try {
    const parts = new Intl.DateTimeFormat('en-US', {
      timeZone: 'America/Montevideo',
      hour: '2-digit',
      hour12: false,
    }).formatToParts(new Date());
    const h = Number(parts.find((p) => p.type === 'hour')?.value ?? '12');
    return h === 24 ? 0 : h;
  } catch {
    return new Date().getHours();
  }
}

export function isQuietHoursNow(
  prefs: SmartNotificationPrefs,
  adminConfig: SmartNotificationAdminConfig = DEFAULT_ADMIN_NOTIFICATION_CONFIG
): boolean {
  if (!prefs.quietHoursEnabled) return false;
  const hour = getMontevideoHour();
  const start = adminConfig.quietHoursStartHour;
  const end = adminConfig.quietHoursEndHour;
  if (start === end) return false;
  if (start > end) {
    // Cruza la medianoche (ej. 23:00 – 08:00)
    return hour >= start || hour < end;
  }
  return hour >= start && hour < end;
}

export function formatRelativeNotificationTime(iso: string): string {
  const diffMs = Date.now() - new Date(iso).getTime();
  const mins = Math.max(0, Math.floor(diffMs / 60000));
  if (mins < 1) return 'Recién';
  if (mins < 60) return `Hace ${mins} min`;
  const hours = Math.floor(mins / 60);
  if (hours < 24) return `Hace ${hours} h`;
  const days = Math.floor(hours / 24);
  return days === 1 ? 'Ayer' : `Hace ${days} días`;
}

/**
 * Envía una notificación nativa del sistema operativo / PWA (vía Service Worker o Notification API).
 */
export async function dispatchNativeNotification(
  notification: SmartNotification,
  branding: AppBranding
): Promise<boolean> {
  if (typeof window === 'undefined' || !('Notification' in window)) return false;
  if (Notification.permission !== 'granted') return false;

  const icon = notification.imageUrl || branding.logoUrl || '/icons/icon-192.png';
  const targetUrl =
    notification.actionType === 'open_community'
      ? '/comunidad'
      : notification.scope === 'nightlife' ||
          notification.actionType === 'open_event' ||
          notification.actionType === 'open_event_tickets' ||
          notification.actionType === 'open_nightlife'
        ? '/noche'
        : '/';

  try {
    if ('serviceWorker' in navigator) {
      const reg = await navigator.serviceWorker.getRegistration();
      if (reg) {
        await reg.showNotification(notification.title, {
          body: notification.body,
          icon,
          badge: '/icons/icon-192.png',
          tag: notification.id,
          data: {
            url: targetUrl,
            restaurantId: notification.restaurantId,
            eventId: notification.eventId,
            actionType: notification.actionType,
          },
        });
        return true;
      }
    }

    new Notification(notification.title, {
      body: notification.body,
      icon,
      tag: notification.id,
    });
    return true;
  } catch {
    return false;
  }
}

/**
 * Motor de contexto inteligente: genera sugerencias personalizadas en tiempo real
 * según cercanía GPS, franja horaria de Montevideo, promos destacadas y favoritos,
 * respetando las pausas y personalizaciones definidas por el Super Admin.
 */
export function buildSmartContextualNotifications(params: {
  restaurants: Restaurant[];
  reviews: RestaurantReview[];
  favoriteIds: Set<string>;
  userLocation: UserLocation | null;
  prefs: SmartNotificationPrefs;
  adminConfig?: SmartNotificationAdminConfig;
}): SmartNotification[] {
  const {
    restaurants,
    reviews,
    favoriteIds,
    userLocation,
    prefs,
    adminConfig = DEFAULT_ADMIN_NOTIFICATION_CONFIG,
  } = params;

  if (adminConfig.globallyPaused || restaurants.length === 0) return [];

  const result: SmartNotification[] = [];
  const nowIso = new Date().toISOString();
  const hour = getMontevideoHour();
  const radiusKm = Math.max(0.15, adminConfig.nearbyRadiusMeters / 1000);

  // 1. Alerta inteligente por cercanía GPS configurable con promo o cupón activo
  if (adminConfig.enableNearbyGps && prefs.nearbyGps && userLocation && !userLocation.isFallback) {
    const nearbyWithPromo = restaurants
      .filter((r) => r.isOpen)
      .map((r) => ({
        restaurant: r,
        distKm: calculateDistanceKm([userLocation.lng, userLocation.lat], r.coordinates),
        promo: r.featuredDishes.find((d) => d.isPromo),
        coupon: (r.coupons ?? []).find((c) => c.isActive),
      }))
      .filter((item) => item.distKm <= radiusKm && (item.promo || item.coupon))
      .sort((a, b) => a.distKm - b.distKm)[0];

    if (nearbyWithPromo) {
      const meters = Math.max(50, Math.round((nearbyWithPromo.distKm * 1000) / 10) * 10);
      const offerText = nearbyWithPromo.promo
        ? `${nearbyWithPromo.promo.name} (${formatUYU(nearbyWithPromo.promo.priceUYU)})`
        : `${nearbyWithPromo.coupon?.shortBadge} · ${nearbyWithPromo.coupon?.title}`;

      result.push({
        id: `ctx-nearby-${nearbyWithPromo.restaurant.id}`,
        title: `A solo ${meters} m de ${nearbyWithPromo.restaurant.name}`,
        body: `Disponible ahora en ${nearbyWithPromo.restaurant.neighborhood}: ${offerText}.`,
        type: 'nearby',
        scope: 'restaurant',
        restaurantId: nearbyWithPromo.restaurant.id,
        targetNeighborhood: nearbyWithPromo.restaurant.neighborhood,
        actionType: 'open_menu',
        badgeLabel: adminConfig.nearbyBadge,
        imageUrl: nearbyWithPromo.promo?.image || nearbyWithPromo.restaurant.logoUrl,
        createdAt: nowIso,
        isContextual: true,
      });
    }
  }

  // 2. Recomendación inteligente según la franja horaria de Montevideo (textos personalizables)
  if (adminConfig.enableMealtimeSuggestions && prefs.mealtimeSuggestions) {
    let slotTitle = adminConfig.dinnerTitle;
    let slotBadge = adminConfig.dinnerBadge;
    let keywords = ['sushi', 'ceviche', 'parrilla', 'pizza', 'cena', 'poke'];

    if (hour >= 7 && hour < 11) {
      slotTitle = adminConfig.breakfastTitle;
      slotBadge = adminConfig.breakfastBadge;
      keywords = ['café', 'desayuno', 'breakfast', 'croissant', 'benedictinos', 'brunch'];
    } else if (hour >= 11 && hour < 15) {
      slotTitle = adminConfig.lunchTitle;
      slotBadge = adminConfig.lunchBadge;
      keywords = ['lunch', 'combo', 'poke', 'sushi', 'ceviche', 'parrilla'];
    } else if (hour >= 15 && hour < 19) {
      slotTitle = adminConfig.meriendaTitle;
      slotBadge = adminConfig.meriendaBadge;
      keywords = ['merienda', 'café', 'croissant', 'torta', 'flat white', 'latte'];
    }

    const matchRest =
      restaurants.find((r) => {
        if (!r.isOpen) return false;
        const hay = [
          r.name,
          r.category,
          ...(r.categories ?? []),
          ...r.featuredDishes.map((d) => d.name),
        ]
          .join(' ')
          .toLowerCase();
        return keywords.some((k) => hay.includes(k));
      }) ?? restaurants.find((r) => r.isOpen);

    if (matchRest) {
      const promoDish = matchRest.featuredDishes.find((d) => d.isPromo) ?? matchRest.featuredDishes[0];
      result.push({
        id: `ctx-meal-${slotBadge.toLowerCase()}-${matchRest.id}`,
        title: slotTitle,
        body: promoDish
          ? `${matchRest.name} (${matchRest.neighborhood}) tiene ${promoDish.name} a ${formatUYU(promoDish.priceUYU)}.`
          : `${matchRest.name} está abierto ahora en ${matchRest.neighborhood}.`,
        type: 'promo',
        scope: 'restaurant',
        restaurantId: matchRest.id,
        targetNeighborhood: matchRest.neighborhood,
        actionType: 'open_menu',
        badgeLabel: slotBadge,
        imageUrl: promoDish?.image || matchRest.logoUrl,
        createdAt: nowIso,
        isContextual: true,
      });
    }
  }

  // 3. Alerta de cupón o promoción destacada activa en favoritos o locales abiertos
  if (adminConfig.enablePromosAndCoupons && prefs.promosAndCoupons) {
    const promoRest =
      restaurants.find(
        (r) =>
          favoriteIds.has(r.id) &&
          (r.featuredDishes.some((d) => d.isPromo) || (r.coupons ?? []).some((c) => c.isActive))
      ) ??
      restaurants.find(
        (r) => r.featuredDishes.some((d) => d.isPromo) || (r.coupons ?? []).some((c) => c.isActive)
      );

    if (promoRest) {
      const activeCoupon = (promoRest.coupons ?? []).find((c) => c.isActive);
      const promoDish = promoRest.featuredDishes.find((d) => d.isPromo);
      if (activeCoupon) {
        result.push({
          id: `ctx-coupon-${promoRest.id}-${activeCoupon.id}`,
          title: `${activeCoupon.shortBadge} disponible en ${promoRest.name}`,
          body: activeCoupon.title,
          type: 'coupon',
          scope: 'restaurant',
          restaurantId: promoRest.id,
          targetNeighborhood: promoRest.neighborhood,
          actionType: 'open_menu',
          badgeLabel: activeCoupon.shortBadge,
          imageUrl: promoDish?.image || promoRest.logoUrl,
          createdAt: nowIso,
          isContextual: true,
        });
      }
    }
  }

  // 4. Alerta de comunidad: reseña reciente de 5 estrellas con foto
  if (adminConfig.enableFavoritesAndCommunity && prefs.favoritesAndCommunity && reviews.length > 0) {
    const latestGreat = reviews.find((rev) => rev.rating >= 5);
    if (latestGreat) {
      const targetRest = restaurants.find((r) => r.id === latestGreat.restaurantId);
      if (targetRest) {
        result.push({
          id: `ctx-review-${latestGreat.id}`,
          title: `${latestGreat.author} calificó ★ 5.0 a ${targetRest.name}`,
          body: latestGreat.comment.slice(0, 110),
          type: 'review',
          scope: 'restaurant',
          restaurantId: targetRest.id,
          targetNeighborhood: targetRest.neighborhood,
          actionType: 'open_community',
          badgeLabel: adminConfig.communityBadge,
          imageUrl: latestGreat.photos?.[0] || targetRest.logoUrl,
          createdAt: latestGreat.createdAt || nowIso,
          isContextual: true,
        });
      }
    }
  }

  return result;
}
