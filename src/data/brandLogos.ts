import type { CuisineCategory } from '../types/restaurant';

function svgToDataUri(svg: string): string {
  return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg.trim())}`;
}

/**
 * Logos vectoriales curados de estética minimalista para los locales de Montevideo.
 * Cada restaurante registrado por un usuario o admin puede subir su propio PNG/JPG/SVG
 * o generar automáticamente un emblema de marca nítido.
 */
export const CURATED_BRAND_LOGOS: Record<string, string> = {
  'cafe-culto-pocitos': svgToDataUri(`
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 96 96">
      <rect width="96" height="96" rx="48" fill="#2C241E"/>
      <circle cx="48" cy="48" r="39" fill="none" stroke="#E7C9A9" stroke-opacity="0.28" stroke-width="1.5"/>
      <path d="M30 41h28v13a14 14 0 0 1-28 0V41z" fill="none" stroke="#FDF8F2" stroke-width="4" stroke-linejoin="round"/>
      <path d="M58 44h5a6 6 0 0 1 0 12h-5" fill="none" stroke="#FDF8F2" stroke-width="4" stroke-linecap="round"/>
      <path d="M38 33c0-3 3-4 3-7M48 33c0-3 3-4 3-7" fill="none" stroke="#F59E0B" stroke-width="3.2" stroke-linecap="round"/>
      <line x1="28" y1="73" x2="62" y2="73" stroke="#E7C9A9" stroke-width="3" stroke-linecap="round"/>
    </svg>
  `),
  'brasa-y-sur': svgToDataUri(`
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 96 96">
      <rect width="96" height="96" rx="48" fill="#7C2D12"/>
      <circle cx="48" cy="48" r="39" fill="none" stroke="#FDBA74" stroke-opacity="0.3" stroke-width="1.5"/>
      <path d="M48 22c7 11 16 18 16 30a16 16 0 1 1-32 0c0-6 3-11 6-15 0 4 2 7 5 8-1-9 1-16 5-23z" fill="#FFF7ED"/>
      <path d="M48 44c4 5 7 9 7 14a7 7 0 1 1-14 0c0-5 3-9 7-14z" fill="#EA580C"/>
      <line x1="29" y1="74" x2="67" y2="74" stroke="#FDBA74" stroke-width="3.2" stroke-linecap="round"/>
    </svg>
  `),
  'koji-omakase-bar': svgToDataUri(`
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 96 96">
      <rect width="96" height="96" rx="48" fill="#18181B"/>
      <circle cx="48" cy="48" r="24" fill="none" stroke="#F97316" stroke-width="5" stroke-dasharray="122 28" stroke-linecap="round"/>
      <line x1="25" y1="62" x2="72" y2="33" stroke="#FAFAFA" stroke-width="3.4" stroke-linecap="round"/>
      <line x1="28" y1="69" x2="73" y2="45" stroke="#FAFAFA" stroke-width="3.4" stroke-linecap="round"/>
      <circle cx="48" cy="48" r="5" fill="#FAFAFA"/>
    </svg>
  `),
  'forno-cordon': svgToDataUri(`
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 96 96">
      <rect width="96" height="96" rx="48" fill="#B91C1C"/>
      <circle cx="48" cy="48" r="39" fill="none" stroke="#FEF2F2" stroke-opacity="0.28" stroke-width="1.5"/>
      <path d="M48 24L71 67a44 44 0 0 1-46 0L48 24z" fill="none" stroke="#FFFBEB" stroke-width="4" stroke-linejoin="round"/>
      <path d="M29 59a32 32 0 0 0 38 0" fill="none" stroke="#FDE68A" stroke-width="3.5" stroke-linecap="round"/>
      <circle cx="48" cy="44" r="4.2" fill="#FDE68A"/>
      <circle cx="40" cy="54" r="3.6" fill="#FFFBEB"/>
      <circle cx="56" cy="54" r="3.6" fill="#FFFBEB"/>
    </svg>
  `),
  'verde-botanico': svgToDataUri(`
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 96 96">
      <rect width="96" height="96" rx="48" fill="#065F46"/>
      <circle cx="48" cy="48" r="39" fill="none" stroke="#A7F3D0" stroke-opacity="0.3" stroke-width="1.5"/>
      <path d="M67 27C44 27 29 41 29 66c25 0 38-15 38-39z" fill="none" stroke="#ECFDF5" stroke-width="4" stroke-linejoin="round"/>
      <path d="M29 66L58 37" stroke="#34D399" stroke-width="3.6" stroke-linecap="round"/>
      <path d="M42 53V41M49 46H60" stroke="#34D399" stroke-width="3" stroke-linecap="round"/>
    </svg>
  `),
  'smash-and-co': svgToDataUri(`
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 96 96">
      <rect width="96" height="96" rx="48" fill="#D97706"/>
      <circle cx="48" cy="48" r="39" fill="none" stroke="#FFFBEB" stroke-opacity="0.32" stroke-width="1.5"/>
      <path d="M26 44c0-11 10-18 22-18s22 7 22 18H26z" fill="#FFFBEB"/>
      <rect x="24" y="49" width="48" height="7" rx="3.5" fill="#451A03"/>
      <path d="M26 61h44v4a7 7 0 0 1-7 7H33a7 7 0 0 1-7-7v-4z" fill="#FFFBEB"/>
      <circle cx="40" cy="35" r="2" fill="#D97706"/>
      <circle cx="48" cy="32" r="2" fill="#D97706"/>
      <circle cx="56" cy="35" r="2" fill="#D97706"/>
    </svg>
  `),
  'mercado-del-puerto-viejo': svgToDataUri(`
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 96 96">
      <rect width="96" height="96" rx="48" fill="#451A03"/>
      <circle cx="48" cy="48" r="39" fill="none" stroke="#FCA5A5" stroke-opacity="0.28" stroke-width="1.5"/>
      <line x1="30" y1="30" x2="66" y2="66" stroke="#FEF2F2" stroke-width="4.2" stroke-linecap="round"/>
      <line x1="66" y1="30" x2="30" y2="66" stroke="#FEF2F2" stroke-width="4.2" stroke-linecap="round"/>
      <circle cx="48" cy="28" r="4.5" fill="#EF4444"/>
      <rect x="33" y="69" width="30" height="4" rx="2" fill="#F59E0B"/>
    </svg>
  `),
  'marea-bistro': svgToDataUri(`
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 96 96">
      <rect width="96" height="96" rx="48" fill="#0F4C5C"/>
      <circle cx="48" cy="48" r="39" fill="none" stroke="#BAE6FD" stroke-opacity="0.3" stroke-width="1.5"/>
      <path d="M23 44c6-6 12-6 18 0s12 6 18 0 12-6 14 0" fill="none" stroke="#F0F9FF" stroke-width="4.2" stroke-linecap="round"/>
      <path d="M23 58c6-6 12-6 18 0s12 6 18 0 12-6 14 0" fill="none" stroke="#38BDF8" stroke-width="4.2" stroke-linecap="round"/>
      <circle cx="48" cy="31" r="5" fill="#FDE68A"/>
    </svg>
  `),
  'rama-specialty-coffee': svgToDataUri(`
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 96 96">
      <rect width="96" height="96" rx="48" fill="#3F4E4F"/>
      <circle cx="48" cy="48" r="39" fill="none" stroke="#D9F99D" stroke-opacity="0.3" stroke-width="1.5"/>
      <path d="M48 70V28" stroke="#F7FEE7" stroke-width="3.8" stroke-linecap="round"/>
      <path d="M48 54c-11-1-17-7-17-16 10 0 16 5 17 16z" fill="#A3E635"/>
      <path d="M48 44c11-1 17-7 17-16-10 0-16 5-17 16z" fill="#ECFCCB"/>
    </svg>
  `),
  'nori-y-fuego': svgToDataUri(`
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 96 96">
      <rect width="96" height="96" rx="48" fill="#1E293B"/>
      <circle cx="48" cy="48" r="39" fill="none" stroke="#FDBA74" stroke-opacity="0.28" stroke-width="1.5"/>
      <rect x="29" y="29" width="38" height="38" rx="11" fill="none" stroke="#F8FAFC" stroke-width="4"/>
      <circle cx="48" cy="48" r="10" fill="#E85D2A"/>
      <circle cx="48" cy="48" r="4" fill="#FFF7ED"/>
    </svg>
  `),
};

/**
 * Genera un logo vectorial minimalista automático cuando un restaurante nuevo
 * aún no subió un archivo propio de imagen.
 */
export function buildGeneratedLogoUri(
  monogram: string,
  brandColor: string,
  category: CuisineCategory
): string {
  const cleanMono = (monogram || 'MV').toUpperCase().slice(0, 2);
  const accentGlyph: Record<CuisineCategory, string> = {
    Cafeterías: '<circle cx="48" cy="24" r="4.5" fill="#F59E0B"/>',
    Parrilla: '<path d="M48 18l5 9h-10z" fill="#F97316"/>',
    Sushi: '<circle cx="48" cy="24" r="4.5" fill="#FB7185"/>',
    Pizza: '<path d="M48 18l6 10H42z" fill="#FBBF24"/>',
    Vegano: '<circle cx="48" cy="24" r="4.5" fill="#34D399"/>',
    Hamburguesas: '<rect x="38" y="22" width="20" height="4" rx="2" fill="#FBBF24"/>',
    Mariscos: '<circle cx="48" cy="24" r="4.5" fill="#38BDF8"/>',
  };

  return svgToDataUri(`
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 96 96">
      <rect width="96" height="96" rx="48" fill="${brandColor}"/>
      <circle cx="48" cy="48" r="40" fill="none" stroke="#FFFFFF" stroke-opacity="0.28" stroke-width="1.5"/>
      ${accentGlyph[category]}
      <text x="48" y="59" text-anchor="middle" fill="#FFFFFF" font-family="Plus Jakarta Sans, Inter, sans-serif" font-size="30" font-weight="800" letter-spacing="-1">${cleanMono}</text>
    </svg>
  `);
}

/**
 * Redimensiona una imagen subida por el usuario (logo o portada) a un DataURL compacto
 * para persistir sin problemas en localStorage y renderizar nítido en pantallas Retina.
 */
export function readImageFileAsDataUrl(
  file: File,
  maxSize = 256,
  quality = 0.88
): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('No se pudo leer el archivo'));
    reader.onload = () => {
      const result = reader.result as string;
      // Si es SVG, mantener vectorial limpio
      if (file.type === 'image/svg+xml') {
        resolve(result);
        return;
      }

      const img = new Image();
      img.onerror = () => reject(new Error('Formato de imagen no válido'));
      img.onload = () => {
        const scale = Math.min(1, maxSize / Math.max(img.width, img.height));
        const width = Math.max(1, Math.round(img.width * scale));
        const height = Math.max(1, Math.round(img.height * scale));
        const canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          resolve(result);
          return;
        }
        ctx.drawImage(img, 0, 0, width, height);
        const outputType = file.type === 'image/png' ? 'image/png' : 'image/jpeg';
        resolve(canvas.toDataURL(outputType, quality));
      };
      img.src = result;
    };
    reader.readAsDataURL(file);
  });
}
