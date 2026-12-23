import { isSupabaseConfigured, supabase } from './supabase';
import { readImageFileAsDataUrl } from '../data/brandLogos';
import {
  CUISINE_CATEGORIES,
  getRestaurantCategories,
  type CuisineCategory,
  type MenuDish,
  type Restaurant,
  type RestaurantCoupon,
} from '../types/restaurant';
import type {
  AdCampaign,
  AdMetricRecord,
  AppBranding,
  NeighborhoodName,
  RestaurantReview,
  RestaurantStatusMeta,
  SmartNotificationAdminConfig,
} from '../types/management';
import { mergeAdminNotificationConfig } from '../utils/smartNotifications';

// ============================================================================
// Row <-> Domain Mappers
// ============================================================================

export function mapRestaurantFromRow(row: Record<string, unknown>): Restaurant {
  const primaryCategory = row.category as Restaurant['category'];
  const rawKeywords = Array.isArray(row.search_keywords) ? (row.search_keywords as string[]) : [];
  const encodedCategories = rawKeywords
    .filter((kw) => kw.startsWith('cat:'))
    .map((kw) => kw.slice(4))
    .filter((cat): cat is CuisineCategory =>
      (CUISINE_CATEGORIES as string[]).includes(cat)
    );
  const categories: CuisineCategory[] =
    encodedCategories.length > 0
      ? Array.from(new Set([primaryCategory, ...encodedCategories]))
      : [primaryCategory];
  const cleanKeywords = rawKeywords.filter((kw) => !kw.startsWith('cat:'));

  return {
    id: String(row.id),
    ownerId: (row.owner_id as string | null) ?? undefined,
    name: String(row.name ?? ''),
    monogram: String(row.monogram ?? 'MV'),
    logoUrl: (row.logo_url as string | null) ?? undefined,
    logoIcon: (row.logo_icon as Restaurant['logoIcon']) ?? 'sparkles',
    brandColor: String(row.brand_color ?? '#111827'),
    brandAccent: String(row.brand_accent ?? '#e85d2a'),
    category: primaryCategory,
    categories,
    neighborhood: row.neighborhood as Restaurant['neighborhood'],
    address: String(row.address ?? ''),
    coordinates: [Number(row.lng ?? -56.1645), Number(row.lat ?? -34.9011)],
    rating: Number(row.rating ?? 4.7),
    reviewCount: Number(row.review_count ?? 0),
    priceTier: (row.price_tier as Restaurant['priceTier']) ?? '$$',
    averagePriceUYU: Number(row.average_price_uyu ?? 550),
    isOpen: Boolean(row.is_open ?? true),
    openHoursLabel: String(row.open_hours_label ?? 'Abierto hoy'),
    schedule: Array.isArray(row.schedule) ? (row.schedule as Restaurant['schedule']) : [],
    tagline: String(row.tagline ?? ''),
    description: String(row.description ?? ''),
    phone: String(row.phone ?? ''),
    image: String(row.image ?? ''),
    featuredDishes: Array.isArray(row.featured_dishes) ? (row.featured_dishes as MenuDish[]) : [],
    searchKeywords: cleanKeywords,
    registrationSource: (row.registration_source as Restaurant['registrationSource']) ?? 'curated',
    isSponsored: Boolean(row.is_sponsored ?? false),
    adTier: (row.ad_tier as Restaurant['adTier']) ?? undefined,
    adCopy: (row.ad_copy as string | null) ?? undefined,
    adPriority: typeof row.ad_priority === 'number' ? row.ad_priority : 0,
    coupons: Array.isArray(row.coupons) ? (row.coupons as RestaurantCoupon[]) : [],
  };
}

export function mapRestaurantToRow(r: Restaurant) {
  const categories = getRestaurantCategories(r);
  const cleanKeywords = r.searchKeywords.filter((kw) => !kw.startsWith('cat:'));
  const encodedCategoryTokens = categories.map((cat) => `cat:${cat}`);

  return {
    id: r.id,
    owner_id: r.ownerId ?? null,
    name: r.name,
    monogram: r.monogram,
    logo_url: r.logoUrl ?? null,
    logo_icon: r.logoIcon,
    brand_color: r.brandColor,
    brand_accent: r.brandAccent,
    category: categories[0] ?? r.category,
    neighborhood: r.neighborhood,
    address: r.address,
    lng: r.coordinates[0],
    lat: r.coordinates[1],
    rating: r.rating,
    review_count: r.reviewCount,
    price_tier: r.priceTier,
    average_price_uyu: r.averagePriceUYU,
    is_open: r.isOpen,
    open_hours_label: r.openHoursLabel,
    schedule: r.schedule,
    tagline: r.tagline,
    description: r.description,
    phone: r.phone,
    image: r.image,
    featured_dishes: r.featuredDishes,
    search_keywords: Array.from(new Set([...cleanKeywords, ...encodedCategoryTokens])),
    registration_source: r.registrationSource ?? 'curated',
    is_sponsored: Boolean(r.isSponsored),
    ad_tier: r.adTier ?? null,
    ad_copy: r.adCopy ?? null,
    ad_priority: r.adPriority ?? 0,
    coupons: r.coupons ?? [],
    updated_at: new Date().toISOString(),
  };
}

export function mapMetaFromRow(row: Record<string, unknown>): RestaurantStatusMeta {
  return {
    restaurantId: String(row.restaurant_id),
    approvalStatus: (row.approval_status as RestaurantStatusMeta['approvalStatus']) ?? 'approved',
    planTier: (row.plan_tier as RestaurantStatusMeta['planTier']) ?? 'Starter',
    featuredManually: Boolean(row.featured_manually ?? false),
    monthlyViews: Number(row.monthly_views ?? 0),
    monthlyClicks: Number(row.monthly_clicks ?? 0),
    monthlyMenuOpens: Number(row.monthly_menu_opens ?? 0),
    monthlyDirections: Number(row.monthly_directions ?? 0),
    monthlyFavorites: Number(row.monthly_favorites ?? 0),
    conversionRate: Number(row.conversion_rate ?? 0),
  };
}

export function mapMetaToRow(m: RestaurantStatusMeta) {
  return {
    restaurant_id: m.restaurantId,
    approval_status: m.approvalStatus,
    plan_tier: m.planTier,
    featured_manually: m.featuredManually,
    monthly_views: m.monthlyViews,
    monthly_clicks: m.monthlyClicks,
    monthly_menu_opens: m.monthlyMenuOpens,
    monthly_directions: m.monthlyDirections,
    monthly_favorites: m.monthlyFavorites,
    conversion_rate: m.conversionRate,
  };
}

export function mapCampaignFromRow(row: Record<string, unknown>): AdCampaign {
  return {
    id: String(row.id),
    restaurantId: String(row.restaurant_id),
    name: String(row.name ?? ''),
    headline: String(row.headline ?? ''),
    ctaLabel: String(row.cta_label ?? 'Ver menú'),
    objective: row.objective as AdCampaign['objective'],
    placement: row.placement as AdCampaign['placement'],
    status: row.status as AdCampaign['status'],
    targetNeighborhoods: Array.isArray(row.target_neighborhoods)
      ? (row.target_neighborhoods as NeighborhoodName[])
      : [],
    daypart: (row.daypart as AdCampaign['daypart']) ?? 'all_day',
    bidModel: (row.bid_model as AdCampaign['bidModel']) ?? 'CPC',
    dailyBudgetUYU: Number(row.daily_budget_uyu ?? 1000),
    durationDays: Number(row.duration_days ?? 7),
    totalBudgetUYU: Number(row.total_budget_uyu ?? 7000),
    spentUYU: Number(row.spent_uyu ?? 0),
    impressions: Number(row.impressions ?? 0),
    clicks: Number(row.clicks ?? 0),
    menuOpens: Number(row.menu_opens ?? 0),
    directionClicks: Number(row.direction_clicks ?? 0),
    estimatedRevenueUYU: Number(row.estimated_revenue_uyu ?? 0),
    createdAt: String(row.created_at ?? new Date().toISOString().slice(0, 10)),
  };
}

export function mapCampaignToRow(c: AdCampaign) {
  return {
    id: c.id,
    restaurant_id: c.restaurantId,
    name: c.name,
    headline: c.headline,
    cta_label: c.ctaLabel,
    objective: c.objective,
    placement: c.placement,
    status: c.status,
    target_neighborhoods: c.targetNeighborhoods,
    daypart: c.daypart,
    bid_model: c.bidModel,
    daily_budget_uyu: c.dailyBudgetUYU,
    duration_days: c.durationDays,
    total_budget_uyu: c.totalBudgetUYU,
    spent_uyu: c.spentUYU,
    impressions: c.impressions,
    clicks: c.clicks,
    menu_opens: c.menuOpens,
    direction_clicks: c.directionClicks,
    estimated_revenue_uyu: c.estimatedRevenueUYU,
    created_at: c.createdAt,
  };
}

export function mapReviewFromRow(row: Record<string, unknown>): RestaurantReview {
  return {
    id: String(row.id),
    restaurantId: String(row.restaurant_id),
    author: String(row.author ?? ''),
    neighborhood: String(row.neighborhood ?? ''),
    rating: Number(row.rating ?? 5),
    comment: String(row.comment ?? ''),
    dateLabel: String(row.date_label ?? 'Hoy'),
    verifiedVisit: Boolean(row.verified_visit ?? false),
    reply: (row.reply as string | null) ?? undefined,
    photos: Array.isArray(row.photos) ? (row.photos as string[]) : [],
    dishTried: (row.dish_tried as string | null) ?? undefined,
    experienceTags: Array.isArray(row.experience_tags) ? (row.experience_tags as string[]) : [],
    likesCount: Number(row.likes_count ?? 0),
    createdAt: (row.created_at as string | null) ?? undefined,
  };
}

export function mapReviewToRow(r: RestaurantReview) {
  return {
    id: r.id,
    restaurant_id: r.restaurantId,
    author: r.author,
    neighborhood: r.neighborhood,
    rating: r.rating,
    comment: r.comment,
    date_label: r.dateLabel,
    verified_visit: r.verifiedVisit,
    reply: r.reply ?? null,
    photos: r.photos ?? [],
    dish_tried: r.dishTried ?? null,
    experience_tags: r.experienceTags ?? [],
    likes_count: r.likesCount ?? 0,
    created_at: r.createdAt ?? new Date().toISOString(),
  };
}

export function mapBrandingFromRow(row: Record<string, unknown> | null): AppBranding {
  if (!row) {
    return {
      appName: 'Nos vemos',
      logoUrl: null,
      appIconUrl: null,
      appIconBgColor: '#e85d2a',
      splashImageUrl: null,
      splashBgColor: '#111827',
      splashTagline: 'Descubrí, comé y ahorrá',
      pwaThemeColor: '#e85d2a',
    };
  }
  return {
    appName: String(row.app_name || 'Nos vemos'),
    logoUrl: (row.logo_url as string | null) ?? null,
    appIconUrl: (row.app_icon_url as string | null) ?? null,
    appIconBgColor: String(row.app_icon_bg_color || '#e85d2a'),
    splashImageUrl: (row.splash_image_url as string | null) ?? null,
    splashBgColor: String(row.splash_bg_color || '#111827'),
    splashTagline: String(row.splash_tagline || 'Descubrí, comé y ahorrá'),
    pwaThemeColor: String(row.pwa_theme_color || '#e85d2a'),
    updatedAt: (row.updated_at as string | null) ?? undefined,
  };
}

export function mapNotificationConfigFromRow(
  row: Record<string, unknown> | null
): SmartNotificationAdminConfig {
  return mergeAdminNotificationConfig(row?.smart_notifications_config);
}

export function mapMetricFromRow(row: Record<string, unknown>): AdMetricRecord {
  return {
    id: String(row.id),
    type: row.type as AdMetricRecord['type'],
    restaurantId: String(row.restaurant_id),
    campaignId: (row.campaign_id as string | null) ?? undefined,
    source: String(row.source ?? 'unknown'),
    createdAt: String(row.created_at ?? new Date().toISOString()),
  };
}

// ============================================================================
// Operations
// ============================================================================

export async function fetchAllPlatformData() {
  if (!isSupabaseConfigured || !supabase) return null;

  const [settingsRes, restRes, metaRes, campRes, revRes, metricsRes] = await Promise.all([
    supabase.from('app_settings').select('*').eq('id', 'global').maybeSingle(),
    supabase.from('restaurants').select('*').order('ad_priority', { ascending: false }),
    supabase.from('restaurant_meta').select('*'),
    supabase.from('ad_campaigns').select('*'),
    supabase.from('restaurant_reviews').select('*').order('created_at', { ascending: false }),
    supabase
      .from('ad_metric_events')
      .select('id, type, restaurant_id, campaign_id, source, created_at')
      .order('created_at', { ascending: false })
      .limit(2000),
  ]);

  if (restRes.error) {
    throw restRes.error;
  }

  return {
    branding: settingsRes.data ? mapBrandingFromRow(settingsRes.data) : null,
    notificationConfig: settingsRes.data
      ? mapNotificationConfigFromRow(settingsRes.data)
      : null,
    restaurants: (restRes.data ?? []).map(mapRestaurantFromRow),
    meta: (metaRes.data ?? []).map(mapMetaFromRow),
    campaigns: (campRes.data ?? []).map(mapCampaignFromRow),
    reviews: (revRes.data ?? []).map(mapReviewFromRow),
    metrics: (metricsRes.data ?? []).map(mapMetricFromRow),
  };
}

export async function uploadAppAssetLogo(file: File, folder = 'branding'): Promise<string> {
  if (isSupabaseConfigured && supabase) {
    const ext = file.name.split('.').pop()?.toLowerCase() || 'png';
    const path = `${folder}/logo-${Date.now()}.${ext}`;
    const { error } = await supabase.storage.from('app-assets').upload(path, file, {
      cacheControl: '31536000',
      upsert: true,
    });
    if (!error) {
      const { data } = supabase.storage.from('app-assets').getPublicUrl(path);
      if (data?.publicUrl) return data.publicUrl;
    }
  }
  // Fallback comprimido si Storage aún no tiene permisos o está en modo local
  return readImageFileAsDataUrl(file, 260, 0.92);
}

/**
 * Comprime la foto de reseña de un comensal y la sube a `app-assets/reviews/` en Supabase Storage.
 */
export async function uploadReviewPhoto(file: File): Promise<string> {
  const compressedDataUrl = await readImageFileAsDataUrl(file, 1080, 0.84);

  if (isSupabaseConfigured && supabase) {
    try {
      const res = await fetch(compressedDataUrl);
      const blob = await res.blob();
      const path = `reviews/post-${Date.now()}-${Math.random().toString(36).slice(2, 7)}.jpg`;
      const { error } = await supabase.storage.from('app-assets').upload(path, blob, {
        contentType: 'image/jpeg',
        cacheControl: '31536000',
        upsert: false,
      });
      if (!error) {
        const { data } = supabase.storage.from('app-assets').getPublicUrl(path);
        if (data?.publicUrl) return data.publicUrl;
      }
    } catch {
      // Fallback a data URL comprimido
    }
  }

  return compressedDataUrl;
}
