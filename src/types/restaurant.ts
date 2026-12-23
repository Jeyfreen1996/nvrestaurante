import type { MontevideoNeighborhood } from '../data/neighborhoods';

export type CuisineCategory =
  | 'Cafeterías'
  | 'Parrilla'
  | 'Sushi'
  | 'Pizza'
  | 'Vegano'
  | 'Hamburguesas'
  | 'Mariscos';

export const CUISINE_CATEGORIES: CuisineCategory[] = [
  'Cafeterías',
  'Parrilla',
  'Sushi',
  'Pizza',
  'Vegano',
  'Hamburguesas',
  'Mariscos',
];

export type PriceTier = '$' | '$$' | '$$$';

export type DishTag = 'Más pedido' | 'Vegano' | 'Sin TACC' | 'De autor' | 'Picante';

export type MapTheme = 'light' | 'dark';

export type ViewMode = 'map' | 'list';

export type QuickFilter = 'Todos' | 'Abierto ahora' | 'Cupones' | 'Favoritos' | CuisineCategory;

export type AdTier = 'basic' | 'pro';

export interface RestaurantCoupon {
  id: string;
  title: string;
  shortBadge: string;
  conditions: string;
  validUntil?: string;
  remainingStock?: number;
  codePrefix: string;
  isActive: boolean;
}

export interface MenuDish {
  id: string;
  name: string;
  description: string;
  priceUYU: number;
  tags: DishTag[];
  section: 'Entradas' | 'Principales' | 'Bebidas & Postres';
  image?: string;
  isAvailable?: boolean;
  isPromo?: boolean;
  promoBadge?: string;
  promoItems?: string[];
}

export type DayOfWeekKey = 'mon' | 'tue' | 'wed' | 'thu' | 'fri' | 'sat' | 'sun';

export interface TimeShift {
  open: string;
  close: string;
}

export interface ScheduleSlot {
  days: string;
  hours: string;
  dayKey?: DayOfWeekKey;
  enabled?: boolean;
  shifts?: TimeShift[];
}

export interface Restaurant {
  id: string;
  ownerId?: string;
  name: string;
  monogram: string;
  logoUrl?: string;
  logoIcon: 'coffee' | 'flame' | 'fish' | 'pizza' | 'leaf' | 'burger' | 'waves' | 'sparkles';
  brandColor: string;
  brandAccent: string;
  category: CuisineCategory;
  categories?: CuisineCategory[];
  neighborhood: MontevideoNeighborhood;
  address: string;
  coordinates: [number, number]; // [lng, lat] for Mapbox
  rating: number;
  reviewCount: number;
  priceTier: PriceTier;
  averagePriceUYU: number;
  isOpen: boolean;
  openHoursLabel: string;
  schedule: ScheduleSlot[];
  tagline: string;
  description: string;
  phone: string;
  image: string;
  featuredDishes: MenuDish[];
  searchKeywords: string[];
  registrationSource?: 'curated' | 'self_registered' | 'admin_created';
  isSponsored?: boolean;
  adTier?: AdTier;
  adCopy?: string;
  adPriority?: number;
  coupons?: RestaurantCoupon[];
}

export function getRestaurantCategories(
  restaurant: Pick<Restaurant, 'category' | 'categories'>
): CuisineCategory[] {
  if (restaurant.categories && restaurant.categories.length > 0) {
    return restaurant.categories;
  }
  return [restaurant.category];
}

export function formatRestaurantCategories(
  restaurant: Pick<Restaurant, 'category' | 'categories'>
): string {
  return getRestaurantCategories(restaurant).join(' · ');
}

export interface UserLocation {
  lng: number;
  lat: number;
  isFallback?: boolean;
}
