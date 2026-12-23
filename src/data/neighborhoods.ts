/**
 * Catálogo completo de barrios de Montevideo, Uruguay con coordenadas reales [lng, lat]
 * para registro exacto de locales, segmentación de anuncios, reseñas y notificaciones.
 */

export const MONTEVIDEO_NEIGHBORHOODS = [
  'Aguada',
  'Aires Puros',
  'Atahualpa',
  'Bañados de Carrasco',
  'Barrio Sur',
  'Bella Italia',
  'Bella Vista',
  'Belvedere',
  'Brazo Oriental',
  'Buceo',
  'Capurro',
  'Carrasco',
  'Carrasco Norte',
  'Casabó',
  'Casavalle',
  'Centro',
  'Cerrito',
  'Cerro',
  'Ciudad Vieja',
  'Colón',
  'Conciliación',
  'Cordón',
  'Flor de Maroñas',
  'Goes',
  'Ituzaingó',
  'Jacinto Vera',
  'Jardines del Hipódromo',
  'La Blanqueada',
  'La Comercial',
  'La Figurita',
  'La Teja',
  'Larrañaga',
  'Las Acacias',
  'Las Canteras',
  'Lezica',
  'Malvín',
  'Malvín Norte',
  'Manga',
  'Maroñas',
  'Mercado Modelo',
  'Nuevo París',
  'Pajas Blancas',
  'Palermo',
  'Parque Batlle',
  'Parque Rodó',
  'Paso de la Arena',
  'Paso Molino',
  'Peñarol',
  'Piedras Blancas',
  'Pocitos',
  'Prado',
  'Puerto Buceo',
  'Punta Carretas',
  'Punta de Rieles',
  'Punta Gorda',
  'Reducto',
  'Santiago Vázquez',
  'Sayago',
  'Toledo Chico',
  'Tres Cruces',
  'Tres Ombúes',
  'Unión',
  'Villa Biarritz',
  'Villa Dolores',
  'Villa Española',
  'Villa García',
  'Villa Muñoz',
] as const;

export type MontevideoNeighborhood = (typeof MONTEVIDEO_NEIGHBORHOODS)[number];

export const NEIGHBORHOOD_COORDINATES: Record<MontevideoNeighborhood, [number, number]> = {
  Aguada: [-56.1912, -34.8927],
  'Aires Puros': [-56.1852, -34.8515],
  Atahualpa: [-56.1915, -34.8615],
  'Bañados de Carrasco': [-56.0825, -34.8442],
  'Barrio Sur': [-56.1932, -34.9114],
  'Bella Italia': [-56.1032, -34.8485],
  'Bella Vista': [-56.2015, -34.8785],
  Belvedere: [-56.2245, -34.8542],
  'Brazo Oriental': [-56.1782, -34.8628],
  Buceo: [-56.1325, -34.9012],
  Capurro: [-56.2102, -34.8712],
  Carrasco: [-56.0615, -34.8882],
  'Carrasco Norte': [-56.0842, -34.8718],
  Casabó: [-56.2862, -34.8785],
  Casavalle: [-56.1665, -34.8195],
  Centro: [-56.1918, -34.9058],
  Cerrito: [-56.1705, -34.8495],
  Cerro: [-56.2568, -34.8835],
  'Ciudad Vieja': [-56.2084, -34.9062],
  Colón: [-56.2248, -34.8058],
  Conciliación: [-56.2372, -34.8285],
  Cordón: [-56.1765, -34.9012],
  'Flor de Maroñas': [-56.1225, -34.8528],
  Goes: [-56.1825, -34.8812],
  Ituzaingó: [-56.1432, -34.8565],
  'Jacinto Vera': [-56.1715, -34.8745],
  'Jardines del Hipódromo': [-56.1338, -34.8355],
  'La Blanqueada': [-56.1548, -34.8865],
  'La Comercial': [-56.1738, -34.8842],
  'La Figurita': [-56.1838, -34.8732],
  'La Teja': [-56.2345, -34.8685],
  Larrañaga: [-56.1605, -34.8768],
  'Las Acacias': [-56.1562, -34.8392],
  'Las Canteras': [-56.1095, -34.8792],
  Lezica: [-56.2458, -34.7985],
  Malvín: [-56.1065, -34.8942],
  'Malvín Norte': [-56.1145, -34.8815],
  Manga: [-56.1365, -34.7962],
  Maroñas: [-56.1332, -34.8625],
  'Mercado Modelo': [-56.1588, -34.8655],
  'Nuevo París': [-56.2465, -34.8452],
  'Pajas Blancas': [-56.3385, -34.8745],
  Palermo: [-56.1825, -34.9122],
  'Parque Batlle': [-56.1525, -34.8962],
  'Parque Rodó': [-56.1665, -34.9135],
  'Paso de la Arena': [-56.2862, -34.8385],
  'Paso Molino': [-56.2202, -34.8618],
  Peñarol: [-56.1972, -34.8235],
  'Piedras Blancas': [-56.1385, -34.8192],
  Pocitos: [-56.1498, -34.9124],
  Prado: [-56.2035, -34.8588],
  'Puerto Buceo': [-56.1335, -34.9082],
  'Punta Carretas': [-56.1588, -34.9225],
  'Punta de Rieles': [-56.1025, -34.8265],
  'Punta Gorda': [-56.0822, -34.8945],
  Reducto: [-56.1905, -34.8758],
  'Santiago Vázquez': [-56.3515, -34.7925],
  Sayago: [-56.2125, -34.8342],
  'Toledo Chico': [-56.1142, -34.7785],
  'Tres Cruces': [-56.1658, -34.8938],
  'Tres Ombúes': [-56.2452, -34.8592],
  Unión: [-56.1375, -34.8768],
  'Villa Biarritz': [-56.1545, -34.9195],
  'Villa Dolores': [-56.1442, -34.9035],
  'Villa Española': [-56.1482, -34.8645],
  'Villa García': [-56.0585, -34.7825],
  'Villa Muñoz': [-56.1815, -34.8878],
};

function normalizeBarrioText(text: string): string {
  return text
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '');
}

// Ordenado por longitud descendente para evitar que "Carrasco" coincida antes que "Carrasco Norte"
const SORTED_MATCHERS: { name: MontevideoNeighborhood; norm: string }[] = [
  ...MONTEVIDEO_NEIGHBORHOODS,
]
  .map((name) => ({ name, norm: normalizeBarrioText(name) }))
  .sort((a, b) => b.norm.length - a.norm.length);

export function detectMontevideoNeighborhood(text: string): MontevideoNeighborhood | undefined {
  const norm = normalizeBarrioText(text);
  for (const entry of SORTED_MATCHERS) {
    if (norm.includes(entry.norm)) {
      return entry.name;
    }
  }
  return undefined;
}
