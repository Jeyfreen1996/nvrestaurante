# Nos vemos · Restaurantes (App Independiente)

Aplicación dedicada para restaurantes, cafeterías y locales gastronómicos de **Nos vemos** (*Descubrí, comé y ahorrá*), lista para hospedar de forma independiente en **Vercel** (por ejemplo, `restaurantes.nosvemos.uy` o `nosvemos-restaurantes.vercel.app`) y **sincronizada en tiempo real** con la app web principal mediante la misma base de datos **Supabase**.

## Funcionalidades incluidas (100% sincronizadas con la app principal)

- **Acceso seguro y autorregistro**: inicio de sesión con las mismas cuentas de Supabase Auth, creación de cuenta y registro gratuito de nuevos restaurantes con logo real y pin exacto en Mapbox.
- **Gestor de Menú en vivo**: alta, edición y pausa de platos, combos, fotos, precios en `$U`, etiquetas (*Vegano*, *Sin TACC*, *Más pedido*) y promociones destacadas.
- **Perfil, Categorías y Horarios profesionales**: múltiples categorías, 67 barrios de Montevideo, ubicación GPS exacta, WhatsApp directo, horarios por día/doble turno y botón instantáneo **Abierto / Cerrado**.
- **Métricas reales en tiempo real**: clics en pines del mapa, aperturas de menú, clics a Cómo llegar, WhatsApp, favoritos, cupones y gráfico semanal sincronizado desde `ad_metric_events`.
- **Estudio de Anuncios Pagos**: creación, pausa y seguimiento de campañas destacadas que aparecen en vivo en el mapa principal.
- **Difusión Push a clientes**: envío de notificaciones inteligentes segmentadas por barrio hacia la app principal.
- **Reseñas de Comunidad Foodies**: lectura de calificaciones con fotos y respuestas del propietario.
- **Navegación ejecutiva móvil + PWA instalable**: cabecera fija, pestañas limpias en una línea, menú lateral deslizable y Modo Claro/Oscuro.

## Variables de entorno (`.env.local` / Vercel)

Configurá las **mismas** credenciales de Supabase y Mapbox que utiliza la app principal:

```env
VITE_SUPABASE_URL=https://tu-proyecto.supabase.co
VITE_SUPABASE_ANON_KEY=tu_supabase_anon_o_publishable_key
VITE_MAPBOX_ACCESS_TOKEN=pk.tu_token_publico_de_mapbox
VITE_MAIN_APP_URL=https://nosvemoss.vercel.app
```

## Desarrollo local

```bash
npm install
npm run dev
```

## Despliegue individual en Vercel

1. Subí esta carpeta (`nos-vemos-restaurantes`) a un repositorio propio en GitHub (o importala directamente en Vercel).
2. En **Vercel → Project Settings → Environment Variables**, agregá las 4 variables de `.env.example` (las mismas de Supabase y Mapbox que la app principal).
3. Hacé clic en **Deploy** (el archivo `vercel.json` ya configura el build de Vite, cabeceras de seguridad, PWA y reescritura SPA).
