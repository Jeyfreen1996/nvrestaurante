import { CURATED_BRAND_LOGOS } from '../data/brandLogos';
import type { Restaurant } from '../types/restaurant';

interface RestaurantLogoProps {
  restaurant: Pick<Restaurant, 'id' | 'name' | 'monogram' | 'brandColor' | 'logoUrl'>;
  size?: number;
  rounded?: 'circle' | 'squircle';
  className?: string;
}

export function RestaurantLogo({
  restaurant,
  size = 44,
  rounded = 'squircle',
  className = '',
}: RestaurantLogoProps) {
  const resolvedLogo = restaurant.logoUrl || CURATED_BRAND_LOGOS[restaurant.id];

  return (
    <div
      className={`brand-logo-frame ${className}`}
      style={{
        width: size,
        height: size,
        borderRadius: rounded === 'circle' ? '50%' : Math.round(size * 0.3),
        backgroundColor: restaurant.brandColor,
      }}
      aria-hidden="true"
    >
      {resolvedLogo ? (
        <img
          src={resolvedLogo}
          alt={`Logo de ${restaurant.name}`}
          className="brand-logo-img"
        />
      ) : (
        <span style={{ fontSize: Math.max(11, Math.round(size * 0.32)) }}>
          {restaurant.monogram}
        </span>
      )}
    </div>
  );
}
