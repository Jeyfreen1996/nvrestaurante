import type { UserLocation } from '../types/restaurant';

// Referencia céntrica de Montevideo (Parque Rodó / Cordón) cuando el usuario aún no comparte GPS
export const DEFAULT_USER_ORIGIN: UserLocation = {
  lng: -56.1685,
  lat: -34.9112,
  isFallback: true,
};

/**
 * Calcula distancia en kilómetros usando la fórmula de Haversine
 */
export function calculateDistanceKm(
  from: [number, number],
  to: [number, number]
): number {
  const [lng1, lat1] = from;
  const [lng2, lat2] = to;

  const toRad = (deg: number) => (deg * Math.PI) / 180;
  const R = 6371;
  const dLat = toRad(lat2 - lat1);
  const dLng = toRad(lng2 - lng1);

  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(toRad(lat1)) *
      Math.cos(toRad(lat2)) *
      Math.sin(dLng / 2) *
      Math.sin(dLng / 2);

  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return R * c;
}

export function formatDistanceAndEta(distanceKm: number): {
  distanceLabel: string;
  etaLabel: string;
} {
  const distanceLabel =
    distanceKm < 1
      ? `${Math.max(100, Math.round((distanceKm * 1000) / 50) * 50)} m`
      : `${distanceKm.toFixed(1).replace('.', ',')} km`;

  // Estimado peatonal para distancias cortas (<1.6km), en auto para mayores
  if (distanceKm <= 1.6) {
    const walkMinutes = Math.max(2, Math.round((distanceKm / 4.6) * 60));
    return { distanceLabel, etaLabel: `${walkMinutes} min a pie` };
  }

  const driveMinutes = Math.max(5, Math.round((distanceKm / 26) * 60));
  return { distanceLabel, etaLabel: `${driveMinutes} min en auto` };
}

export function formatUYU(amount: number): string {
  return `$U ${amount.toLocaleString('es-UY')}`;
}

export function buildDirectionsUrl(
  coordinates: [number, number],
  address: string,
  origin?: UserLocation | null
): string {
  const [lng, lat] = coordinates;
  const cleanAddress = address.trim();
  const destinationTarget = cleanAddress
    ? `${cleanAddress}, Montevideo, Uruguay`
    : `${lat},${lng}`;
  const destination = encodeURIComponent(destinationTarget);

  if (origin && !origin.isFallback) {
    return `https://www.google.com/maps/dir/?api=1&origin=${origin.lat},${origin.lng}&destination=${destination}&travelmode=walking`;
  }

  return `https://www.google.com/maps/dir/?api=1&destination=${destination}`;
}

/**
 * Construye un enlace directo de WhatsApp (wa.me) normalizando teléfonos uruguayos o internacionales.
 */
export function buildWhatsAppUrl(
  phone: string | undefined,
  restaurantName: string,
  customMessage?: string
): string | null {
  if (!phone) return null;
  let digits = phone.replace(/\D/g, '');
  if (digits.length < 7) return null;

  // Normalización Uruguay (+598): 099123456 -> 59899123456, 99123456 -> 59899123456
  if (digits.startsWith('00')) {
    digits = digits.slice(2);
  } else if (digits.startsWith('0') && digits.length <= 10) {
    digits = `598${digits.slice(1)}`;
  } else if (!digits.startsWith('598') && digits.length <= 9) {
    digits = `598${digits}`;
  }

  const text =
    customMessage ??
    `Hola ${restaurantName}! Los encontré en Nos vemos y quería hacer una consulta.`;
  return `https://wa.me/${digits}?text=${encodeURIComponent(text)}`;
}

