import type { CuisineCategory, Restaurant } from './restaurant';

export type AppPortalMode = 'explore' | 'community' | 'nightlife' | 'organizer' | 'admin' | 'restaurant';

export type AuthRole = 'admin' | 'restaurant' | 'organizer';

export interface AppBranding {
  appName: string;
  logoUrl: string | null;
  appIconUrl?: string | null;
  appIconBgColor?: string;
  splashImageUrl?: string | null;
  splashBgColor?: string;
  splashTagline?: string;
  pwaThemeColor?: string;
  updatedAt?: string;
}

export interface PortalUserProfile {
  id: string;
  email: string;
  role: AuthRole;
  fullName?: string;
  restaurantId?: string;
}

export type TimeRange = '7d' | '30d' | '90d' | '1y';

export type NeighborhoodName = Restaurant['neighborhood'];

export type AdPlacement = 'map_spotlight' | 'list_top' | 'banner_glass';

export type AdObjective = 'directions' | 'map_discovery' | 'menu_promo' | 'off_peak';

export type AdStatus = 'active' | 'pending_review' | 'paused' | 'completed' | 'rejected';

export type AdDaypart = 'all_day' | 'lunch' | 'afternoon' | 'dinner';

export interface AdCampaign {
  id: string;
  restaurantId: string;
  name: string;
  headline: string;
  ctaLabel: string;
  objective: AdObjective;
  placement: AdPlacement;
  status: AdStatus;
  targetNeighborhoods: NeighborhoodName[];
  daypart: AdDaypart;
  bidModel: 'CPC' | 'CPM';
  dailyBudgetUYU: number;
  durationDays: number;
  totalBudgetUYU: number;
  spentUYU: number;
  impressions: number;
  clicks: number;
  menuOpens: number;
  directionClicks: number;
  estimatedRevenueUYU: number;
  createdAt: string;
}

export interface RestaurantReview {
  id: string;
  restaurantId: string;
  author: string;
  neighborhood: string;
  rating: number;
  comment: string;
  dateLabel: string;
  verifiedVisit: boolean;
  reply?: string;
  photos?: string[];
  dishTried?: string;
  experienceTags?: string[];
  likesCount?: number;
  createdAt?: string;
}

export interface RestaurantStatusMeta {
  restaurantId: string;
  approvalStatus: 'approved' | 'pending' | 'suspended';
  planTier: 'Starter' | 'Pro' | 'Partner Plus';
  featuredManually: boolean;
  monthlyViews: number;
  monthlyClicks: number;
  monthlyMenuOpens: number;
  monthlyDirections: number;
  monthlyFavorites: number;
  conversionRate: number;
}

export interface MarketingChannelMetric {
  id: string;
  channel: string;
  color: string;
  visitors: number;
  signups: number;
  restaurantClicks: number;
  spendUYU: number;
  cacUYU: number;
  roas: number;
  ctr: number;
  trendPct: number;
}

export interface DailyMetricPoint {
  label: string;
  organicViews: number;
  paidViews: number;
  adRevenueUYU: number;
  directions: number;
  activeUsers: number;
}

export interface NeighborhoodDemand {
  neighborhood: NeighborhoodName;
  searches: number;
  conversionPct: number;
  avgTicketUYU: number;
  activeAds: number;
  growthPct: number;
}

export interface RetentionCohort {
  cohort: string;
  size: number;
  weeks: number[]; // % retention W1..W6
}

export interface AdMetricRecord {
  id: string;
  type: 'impression' | 'click' | 'conversion';
  restaurantId: string;
  campaignId?: string;
  source: string;
  createdAt: string;
}

export interface TopSearchTerm {
  term: string;
  volume: number;
  ctrPct: number;
  category: CuisineCategory | 'Barrio';
  trendPct: number;
}

export type SmartNotificationScope = 'restaurant' | 'nightlife' | 'platform';

export type SmartNotificationType =
  | 'promo'
  | 'coupon'
  | 'nearby'
  | 'review'
  | 'dish'
  | 'system'
  | 'nightlife_event'
  | 'ticket_drop'
  | 'lineup'
  | 'free_list';

export type SmartNotificationAction =
  | 'open_menu'
  | 'open_map'
  | 'open_community'
  | 'open_whatsapp'
  | 'open_event'
  | 'open_event_tickets'
  | 'open_nightlife'
  | 'open_event_whatsapp';

export interface SmartNotification {
  id: string;
  title: string;
  body: string;
  type: SmartNotificationType;
  scope?: SmartNotificationScope;
  restaurantId?: string;
  eventId?: string;
  targetNeighborhood: NeighborhoodName | 'Todos';
  actionType: SmartNotificationAction;
  badgeLabel?: string;
  imageUrl?: string;
  createdBy?: string;
  createdAt: string;
  isContextual?: boolean;
  isPaused?: boolean;
}

export interface SmartNotificationPrefs {
  enabled: boolean;
  promosAndCoupons: boolean;
  nearbyGps: boolean;
  mealtimeSuggestions: boolean;
  favoritesAndCommunity: boolean;
  quietHoursEnabled: boolean;
  preferredNeighborhood: NeighborhoodName | 'Todos';
}

export interface SmartNotificationAdminConfig {
  globallyPaused: boolean;
  pausedBannerMessage: string;
  enableLiveBroadcasts: boolean;
  enableNearbyGps: boolean;
  enableMealtimeSuggestions: boolean;
  enablePromosAndCoupons: boolean;
  enableFavoritesAndCommunity: boolean;
  enableNativeBrowserPush: boolean;
  nearbyRadiusMeters: number;
  quietHoursStartHour: number;
  quietHoursEndHour: number;
  breakfastTitle: string;
  breakfastBadge: string;
  lunchTitle: string;
  lunchBadge: string;
  meriendaTitle: string;
  meriendaBadge: string;
  dinnerTitle: string;
  dinnerBadge: string;
  nearbyBadge: string;
  communityBadge: string;
  testTitle: string;
  testBody: string;
}

