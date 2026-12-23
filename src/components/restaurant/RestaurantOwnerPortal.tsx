import { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowLeft,
  BarChart3,
  BellRing,
  BookOpen,
  Check,
  Clock,
  Heart,
  LogOut,
  MapPin,
  Megaphone,
  MessageSquare,
  Moon,
  Navigation,
  Plus,
  PlusCircle,
  RefreshCw,
  Send,
  Settings,
  Star,
  Sun,
  Trash2,
  Upload,
  Utensils,
} from 'lucide-react';
import { PortalMobileNav, type PortalNavItem } from '../PortalMobileNav';
import {
  CUISINE_CATEGORIES,
  formatRestaurantCategories,
  getRestaurantCategories,
  type CuisineCategory,
  type DishTag,
  type MapTheme,
  type MenuDish,
  type PriceTier,
  type Restaurant,
} from '../../types/restaurant';
import type {
  AdCampaign,
  AdMetricRecord,
  AdStatus,
  NeighborhoodName,
  RestaurantReview,
  RestaurantStatusMeta,
  SmartNotification,
} from '../../types/management';
import { formatUYU } from '../../utils/geo';
import {
  computeScheduleStatus,
  parseScheduleToWeekly,
  weeklyToScheduleSlots,
  type DaySchedule,
} from '../../utils/schedule';
import { CURATED_BRAND_LOGOS } from '../../data/brandLogos';
import { MONTEVIDEO_NEIGHBORHOODS } from '../../data/neighborhoods';
import { uploadAppAssetLogo } from '../../lib/supabaseSync';
import { ConversionFunnelChart, SparkAreaChart } from '../charts/AnalyticsCharts';
import { ExactLocationPicker } from '../map/ExactLocationPicker';
import { RestaurantLogo } from '../RestaurantLogo';
import { SmartNotificationBroadcastStudio } from '../SmartNotificationBroadcastStudio';
import { PaidAdsStudio } from './PaidAdsStudio';
import { WeeklyScheduleEditor } from './WeeklyScheduleEditor';

type OwnerTab = 'dashboard' | 'ads' | 'notifications' | 'menu' | 'profile' | 'reviews';

interface RestaurantOwnerPortalProps {
  restaurants: Restaurant[];
  unclaimedRestaurants?: Restaurant[];
  selectedRestaurantId: string;
  onSelectRestaurantId: (id: string) => void;
  restaurantMeta: Record<string, RestaurantStatusMeta>;
  campaigns: AdCampaign[];
  reviews: RestaurantReview[];
  metricEvents: AdMetricRecord[];
  broadcasts?: SmartNotification[];
  theme: MapTheme;
  userEmail?: string;
  onToggleTheme: () => void;
  onBackToMap: () => void;
  onOpenSelfRegister: () => void;
  onClaimRestaurant?: (restaurantId: string) => void;
  onRefreshMetrics?: () => void;
  onSendBroadcast?: (
    input: Omit<SmartNotification, 'id' | 'createdAt' | 'isContextual'>
  ) => Promise<SmartNotification>;
  onDeleteBroadcast?: (id: string) => void;
  onSignOut: () => void;
  onUpdateRestaurant: (id: string, patch: Partial<Restaurant>) => void;
  onAddDish: (restaurantId: string, dish: MenuDish) => void;
  onUpdateDish: (restaurantId: string, dishId: string, patch: Partial<MenuDish>) => void;
  onDeleteDish: (restaurantId: string, dishId: string) => void;
  onCreateCampaign: (campaign: AdCampaign) => void;
  onUpdateCampaignStatus: (id: string, status: AdStatus) => void;
  onBoostCampaignBudget: (id: string, extraDailyUYU: number) => void;
  onDeleteCampaign: (id: string) => void;
  onReplyToReview: (reviewId: string, reply: string) => void;
  onNotify: (msg: string) => void;
}

const ALL_DISH_TAGS: DishTag[] = ['Más pedido', 'Vegano', 'Sin TACC', 'De autor', 'Picante'];

export function RestaurantOwnerPortal({
  restaurants,
  unclaimedRestaurants = [],
  selectedRestaurantId,
  onSelectRestaurantId,
  restaurantMeta,
  campaigns,
  reviews,
  metricEvents,
  broadcasts = [],
  theme,
  userEmail,
  onToggleTheme,
  onBackToMap,
  onOpenSelfRegister,
  onClaimRestaurant,
  onRefreshMetrics,
  onSendBroadcast,
  onDeleteBroadcast,
  onSignOut,
  onUpdateRestaurant,
  onAddDish,
  onUpdateDish,
  onDeleteDish,
  onCreateCampaign,
  onUpdateCampaignStatus,
  onBoostCampaignBudget,
  onDeleteCampaign,
  onReplyToReview,
  onNotify,
}: RestaurantOwnerPortalProps) {
  const [activeTab, setActiveTab] = useState<OwnerTab>('dashboard');
  const scrollRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    scrollRef.current?.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior });
  }, [activeTab]);

  const restaurant = useMemo(
    () => restaurants.find((r) => r.id === selectedRestaurantId) ?? restaurants[0],
    [restaurants, selectedRestaurantId]
  );

  // Estado para nuevo plato
  const [dishName, setDishName] = useState('');
  const [dishDesc, setDishDesc] = useState('');
  const [dishPrice, setDishPrice] = useState('590');
  const [dishSection, setDishSection] = useState<MenuDish['section']>('Principales');
  const [dishTags, setDishTags] = useState<DishTag[]>(['Más pedido']);
  const [dishImage, setDishImage] = useState<string>('');
  const [dishIsPromo, setDishIsPromo] = useState(false);
  const [dishPromoBadge, setDishPromoBadge] = useState('PROMO ESPECIAL');
  const [uploadingDishImage, setUploadingDishImage] = useState(false);

  // Estado respuestas a reseñas
  const [replyDrafts, setReplyDrafts] = useState<Record<string, string>>({});

  // Estado perfil editable (sincronizado con restaurante seleccionado)
  const [profileForm, setProfileForm] = useState(() => ({
    id: restaurant?.id ?? '',
    name: restaurant?.name ?? '',
    monogram: restaurant?.monogram ?? '',
    logoUrl: restaurant?.logoUrl ?? '',
    brandColor: restaurant?.brandColor ?? '#2C241E',
    categories: restaurant
      ? getRestaurantCategories(restaurant)
      : (['Cafeterías'] as CuisineCategory[]),
    neighborhood: (restaurant?.neighborhood ?? 'Pocitos') as NeighborhoodName,
    address: restaurant?.address ?? '',
    coordinates: (restaurant?.coordinates ?? [-56.1504, -34.9114]) as [number, number],
    phone: restaurant?.phone ?? '',
    priceTier: (restaurant?.priceTier ?? '$$') as PriceTier,
    averagePriceUYU: String(restaurant?.averagePriceUYU ?? 650),
    openHoursLabel: restaurant?.openHoursLabel ?? '',
    weeklySchedule: parseScheduleToWeekly(restaurant?.schedule) as DaySchedule[],
    tagline: restaurant?.tagline ?? '',
    description: restaurant?.description ?? '',
  }));

  // Sincronizar formulario si el usuario cambia de restaurante en el selector
  if (restaurant && profileForm.id !== restaurant.id) {
    setProfileForm({
      id: restaurant.id,
      name: restaurant.name,
      monogram: restaurant.monogram,
      logoUrl: restaurant.logoUrl ?? '',
      brandColor: restaurant.brandColor,
      categories: getRestaurantCategories(restaurant),
      neighborhood: restaurant.neighborhood,
      address: restaurant.address,
      coordinates: restaurant.coordinates,
      phone: restaurant.phone,
      priceTier: restaurant.priceTier,
      averagePriceUYU: String(restaurant.averagePriceUYU),
      openHoursLabel: restaurant.openHoursLabel,
      weeklySchedule: parseScheduleToWeekly(restaurant.schedule),
      tagline: restaurant.tagline,
      description: restaurant.description,
    });
  }

  if (!restaurant) {
    return (
      <div className="auth-portal-shell">
        <main className="auth-portal-card" style={{ textAlign: 'center', alignItems: 'center' }}>
          <span className="brand-mark-pill auth-brand-mark">
            <Utensils size={18} strokeWidth={2.4} />
          </span>
          <h1 className="auth-portal-title">Aún no tenés un local vinculado</h1>
          <p className="auth-portal-sub">
            {userEmail ? (
              <>
                Sesión iniciada como <strong>{userEmail}</strong>.{' '}
              </>
            ) : null}
            Registrá tu restaurante en el mapa o vinculá uno que hayas cargado recién en este
            navegador.
          </p>

          {unclaimedRestaurants.length > 0 && onClaimRestaurant && (
            <div
              style={{
                width: '100%',
                textAlign: 'left',
                padding: 12,
                borderRadius: 14,
                background: 'var(--surface-subtle)',
                border: '1px solid var(--border-subtle)',
                display: 'flex',
                flexDirection: 'column',
                gap: 10,
                marginBottom: 4,
              }}
            >
              <strong style={{ fontSize: 12.5 }}>
                Locales registrados en este dispositivo sin cuenta vinculada:
              </strong>
              {unclaimedRestaurants.map((item) => (
                <div
                  key={item.id}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    gap: 10,
                    padding: 10,
                    borderRadius: 12,
                    background: 'var(--surface-solid)',
                    border: '1px solid var(--border-subtle)',
                  }}
                >
                  <div style={{ display: 'flex', alignItems: 'center', gap: 10, minWidth: 0 }}>
                    <RestaurantLogo restaurant={item} size={36} rounded="circle" />
                    <div style={{ minWidth: 0 }}>
                      <div style={{ fontWeight: 700, fontSize: 13.5 }}>{item.name}</div>
                      <div
                        style={{
                          fontSize: 11.5,
                          color: 'var(--text-muted)',
                          overflow: 'hidden',
                          textOverflow: 'ellipsis',
                          whiteSpace: 'nowrap',
                        }}
                      >
                        {item.address} · {item.neighborhood}
                      </div>
                    </div>
                  </div>
                  <button
                    type="button"
                    className="btn-sm is-primary"
                    onClick={() => onClaimRestaurant(item.id)}
                  >
                    <Check size={14} /> Vincular
                  </button>
                </div>
              ))}
            </div>
          )}

          <div style={{ display: 'flex', gap: 10, width: '100%', marginTop: 6 }}>
            <button
              type="button"
              className="btn-primary-action"
              style={{ flex: 1 }}
              onClick={onOpenSelfRegister}
            >
              <PlusCircle size={15} />
              <span>Registrar mi local</span>
            </button>
            <button type="button" className="btn-secondary-action" onClick={onSignOut}>
              <LogOut size={15} />
              <span>Salir</span>
            </button>
          </div>
        </main>
      </div>
    );
  }

  const meta = restaurantMeta[restaurant.id] ?? {
    restaurantId: restaurant.id,
    approvalStatus: 'approved',
    planTier: 'Starter',
    featuredManually: false,
    monthlyViews: 0,
    monthlyClicks: 0,
    monthlyMenuOpens: 0,
    monthlyDirections: 0,
    monthlyFavorites: 0,
    conversionRate: 0,
  };

  const ownCampaigns = campaigns.filter((c) => c.restaurantId === restaurant.id);
  const activeOwnAds = ownCampaigns.filter((c) => c.status === 'active');
  const ownReviews = reviews.filter((rev) => rev.restaurantId === restaurant.id);

  // Métricas 100% reales desde ad_metric_events en Supabase
  const ownEvents = metricEvents.filter((e) => e.restaurantId === restaurant.id);
  const realImpressions = ownEvents.filter((e) => e.type === 'impression').length;
  const realPinClicks = ownEvents.filter(
    (e) => e.type === 'click' && e.source === 'map_pin'
  ).length;
  const realMenuOpens = ownEvents.filter(
    (e) => e.type === 'click' && (e.source === 'menu_drawer' || e.source === 'list_card')
  ).length;
  const realDirections = ownEvents.filter(
    (e) => e.type === 'conversion' && e.source === 'directions_cta'
  ).length;
  const realWhatsAppClicks = ownEvents.filter(
    (e) => e.type === 'conversion' && e.source === 'whatsapp_cta'
  ).length;
  const realCouponRedeems = ownEvents.filter(
    (e) => e.type === 'conversion' && e.source === 'coupon_redeem'
  ).length;
  const realTotalActions = realDirections + realWhatsAppClicks;
  const displayImpressions = Math.max(realImpressions, realPinClicks, realMenuOpens);
  const realConversionPct =
    realPinClicks > 0
      ? (((realTotalActions + realCouponRedeems) / realPinClicks) * 100).toFixed(1)
      : '0.0';

  const weeklyTrend = Array.from({ length: 7 }, (_, idx) => {
    const d = new Date(Date.now() - (6 - idx) * 24 * 60 * 60 * 1000);
    const key = d.toISOString().slice(0, 10);
    const label = d.toLocaleDateString('es-UY', { weekday: 'short' });
    const count = ownEvents.filter((ev) => ev.createdAt.slice(0, 10) === key).length;
    return { label, value: count };
  });

  const handleToggleDishTag = (tag: DishTag) => {
    setDishTags((prev) =>
      prev.includes(tag) ? prev.filter((t) => t !== tag) : [...prev, tag]
    );
  };

  const handleUploadDishImage = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadingDishImage(true);
    try {
      const url = await uploadAppAssetLogo(file, 'dishes');
      setDishImage(url);
      onNotify('Foto del plato cargada');
    } catch {
      onNotify('No se pudo procesar la foto del plato');
    } finally {
      setUploadingDishImage(false);
    }
  };

  const handleCreateDish = (e: React.FormEvent) => {
    e.preventDefault();
    if (!dishName.trim()) return;
    const created: MenuDish = {
      id: `dish-${Date.now().toString().slice(-6)}`,
      name: dishName.trim(),
      description: dishDesc.trim() || 'Preparado fresco en nuestra cocina con ingredientes seleccionados.',
      priceUYU: Math.max(90, Number(dishPrice) || 490),
      tags: dishTags,
      section: dishSection,
      image: dishImage || undefined,
      isPromo: dishIsPromo || undefined,
      promoBadge: dishIsPromo ? dishPromoBadge.trim() || 'PROMO ESPECIAL' : undefined,
    };
    onAddDish(restaurant.id, created);
    setDishName('');
    setDishDesc('');
    setDishPrice('590');
    setDishImage('');
    setDishIsPromo(false);
    onNotify(`Plato "${created.name}" agregado al menú público`);
  };

  const handleUploadProfileLogo = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const uploadedUrl = await uploadAppAssetLogo(file, 'restaurants');
      setProfileForm((p) => ({ ...p, logoUrl: uploadedUrl }));
      onUpdateRestaurant(restaurant.id, { logoUrl: uploadedUrl });
      onNotify('Logo actualizado en el mapa');
    } catch {
      onNotify('No se pudo procesar la imagen del logo');
    }
  };

  const handleToggleProfileCategory = (cat: CuisineCategory) => {
    setProfileForm((p) => {
      const exists = p.categories.includes(cat);
      if (exists) {
        if (p.categories.length <= 1) return p;
        return { ...p, categories: p.categories.filter((c) => c !== cat) };
      }
      return { ...p, categories: [...p.categories, cat] };
    });
  };

  const handleSaveProfile = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanCategories =
      profileForm.categories.length > 0 ? profileForm.categories : [restaurant.category];
    const scheduleSlots = weeklyToScheduleSlots(profileForm.weeklySchedule);
    const computedStatus = computeScheduleStatus(profileForm.weeklySchedule);
    onUpdateRestaurant(restaurant.id, {
      name: profileForm.name.trim() || restaurant.name,
      monogram: (profileForm.monogram.trim() || restaurant.monogram).toUpperCase().slice(0, 2),
      logoUrl: profileForm.logoUrl || undefined,
      brandColor: profileForm.brandColor,
      category: cleanCategories[0],
      categories: cleanCategories,
      neighborhood: profileForm.neighborhood,
      address: profileForm.address.trim(),
      coordinates: profileForm.coordinates,
      phone: profileForm.phone.trim(),
      priceTier: profileForm.priceTier,
      averagePriceUYU: Math.max(150, Number(profileForm.averagePriceUYU) || restaurant.averagePriceUYU),
      isOpen: computedStatus.isOpen,
      openHoursLabel: profileForm.openHoursLabel.trim() || computedStatus.label,
      schedule: scheduleSlots,
      tagline: profileForm.tagline.trim(),
      description: profileForm.description.trim(),
    });
    onNotify(`Perfil, horarios y ubicación exacta de ${profileForm.name} guardados en el mapa`);
  };

  const navItems: PortalNavItem<OwnerTab>[] = [
    { id: 'dashboard', label: 'Métricas & Marketing', shortLabel: 'Métricas', icon: BarChart3 },
    {
      id: 'ads',
      label: 'Anuncios Pagos',
      shortLabel: 'Anuncios',
      icon: Megaphone,
      badge: activeOwnAds.length || undefined,
    },
    { id: 'notifications', label: 'Notificaciones', shortLabel: 'Alertas', icon: BellRing },
    {
      id: 'menu',
      label: 'Gestor de Menú',
      shortLabel: 'Menú',
      icon: BookOpen,
      badge: restaurant.featuredDishes.length,
    },
    { id: 'profile', label: 'Perfil & Horarios', shortLabel: 'Perfil', icon: Settings },
    {
      id: 'reviews',
      label: 'Reseñas',
      shortLabel: 'Reseñas',
      icon: MessageSquare,
      badge: ownReviews.length || undefined,
    },
  ];

  return (
    <div id="restaurant-owner-portal" className="portal-shell">
      {/* Sidebar Desktop */}
      <aside className="portal-sidebar" aria-label="Navegación Portal Restaurante">
        <div className="portal-brand-row">
          <div className="portal-brand-id">
            <span className="brand-mark-pill" style={{ background: restaurant.brandColor }}>
              <Utensils size={14} strokeWidth={2.4} />
            </span>
            <div className="portal-brand-title">
              <strong>Portal Local</strong>
              <span>Plan {meta.planTier}</span>
            </div>
          </div>
          <button
            type="button"
            className="btn-sm"
            onClick={onToggleTheme}
            aria-label="Cambiar tema claro u oscuro"
            style={{ width: 34, padding: 0 }}
          >
            {theme === 'light' ? <Moon size={15} /> : <Sun size={15} />}
          </button>
        </div>

        <div className="field-group">
          <label className="field-label" htmlFor="owner-restaurant-selector">
            Local gestionado
          </label>
          <select
            id="owner-restaurant-selector"
            className="field-select"
            value={restaurant.id}
            onChange={(e) => onSelectRestaurantId(e.target.value)}
          >
            {restaurants.map((r) => (
              <option key={r.id} value={r.id}>
                {r.name} ({r.neighborhood})
              </option>
            ))}
          </select>
        </div>

        <nav className="portal-nav">
          <span className="portal-nav-section-label">Gestión del Negocio</span>
          {navItems.map((item) => {
            const Icon = item.icon;
            return (
              <button
                key={item.id}
                id={`owner-tab-${item.id}`}
                type="button"
                className={`portal-nav-btn ${activeTab === item.id ? 'is-active' : ''}`}
                onClick={() => setActiveTab(item.id)}
              >
                <span className="portal-nav-btn-left">
                  <Icon size={16} />
                  <span>{item.label}</span>
                </span>
                {item.badge !== undefined && <span className="portal-nav-badge">{item.badge}</span>}
              </button>
            );
          })}
        </nav>

        <div className="portal-sidebar-footer">
          <button
            type="button"
            className="btn-sm"
            onClick={onOpenSelfRegister}
          >
            <PlusCircle size={14} />
            <span>Registrar otro local</span>
          </button>

          <button
            type="button"
            className={`btn-sm ${restaurant.isOpen ? '' : 'is-primary'}`}
            onClick={() => {
              const next = !restaurant.isOpen;
              onUpdateRestaurant(restaurant.id, {
                isOpen: next,
                openHoursLabel: next ? 'Abierto · Cierra 23:00' : 'Cerrado · Vuelve pronto',
              });
              onNotify(`${restaurant.name} ahora figura ${next ? 'Abierto' : 'Cerrado'} en el mapa`);
            }}
          >
            <Clock size={14} />
            <span>{restaurant.isOpen ? 'Estado: Abierto ahora' : 'Estado: Cerrado'}</span>
          </button>

          <button
            id="owner-back-to-map-btn"
            type="button"
            className="portal-back-map-btn"
            onClick={onBackToMap}
          >
            <ArrowLeft size={15} />
            <span>Ver en el mapa</span>
          </button>

          <button
            id="owner-sign-out-btn"
            type="button"
            className="btn-sm"
            onClick={onSignOut}
            title={userEmail ? `Sesión: ${userEmail}` : 'Cerrar sesión'}
          >
            <LogOut size={14} />
            <span>Cerrar sesión</span>
          </button>
        </div>
      </aside>

      {/* Main Content */}
      <div className="portal-main">
        {/* Navegación móvil ejecutiva + drawer lateral */}
        <PortalMobileNav
          portalId="owner"
          brandIcon={
            restaurant.logoUrl ? (
              <img
                src={restaurant.logoUrl}
                alt={restaurant.name}
                style={{
                  width: 28,
                  height: 28,
                  borderRadius: '50%',
                  objectFit: 'cover',
                  border: '1.5px solid var(--border-subtle)',
                }}
              />
            ) : (
              <span className="brand-mark-pill" style={{ background: restaurant.brandColor }}>
                <Utensils size={14} strokeWidth={2.4} />
              </span>
            )
          }
          brandTitle={restaurant.name}
          brandSubtitle={`Portal Local · Plan ${meta.planTier}`}
          sectionLabel="Gestión del Negocio"
          navItems={navItems}
          activeTab={activeTab}
          onSelectTab={setActiveTab}
          theme={theme}
          onToggleTheme={onToggleTheme}
          backLabel="Mapa"
          onBack={onBackToMap}
          userEmail={userEmail}
          onSignOut={onSignOut}
          drawerTopSlot={
            <div className="field-group">
              <label className="field-label" htmlFor="owner-mobile-restaurant-selector">
                Local gestionado
              </label>
              <select
                id="owner-mobile-restaurant-selector"
                className="field-select"
                value={restaurant.id}
                onChange={(e) => onSelectRestaurantId(e.target.value)}
              >
                {restaurants.map((r) => (
                  <option key={r.id} value={r.id}>
                    {r.name} ({r.neighborhood})
                  </option>
                ))}
              </select>
            </div>
          }
          drawerFooterActions={
            <>
              <button type="button" className="btn-sm" onClick={onOpenSelfRegister}>
                <PlusCircle size={14} />
                <span>Registrar otro local</span>
              </button>
              <button
                type="button"
                className={`btn-sm ${restaurant.isOpen ? '' : 'is-primary'}`}
                onClick={() => {
                  const next = !restaurant.isOpen;
                  onUpdateRestaurant(restaurant.id, {
                    isOpen: next,
                    openHoursLabel: next ? 'Abierto · Cierra 23:00' : 'Cerrado · Vuelve pronto',
                  });
                  onNotify(`${restaurant.name} ahora figura ${next ? 'Abierto' : 'Cerrado'} en el mapa`);
                }}
              >
                <Clock size={14} />
                <span>{restaurant.isOpen ? 'Estado: Abierto ahora' : 'Estado: Cerrado'}</span>
              </button>
            </>
          }
        />

        <header className="portal-topbar">
          <div className="portal-topbar-title">
            <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
              <h2>{restaurant.name}</h2>
              <span className={`status-pill ${restaurant.isOpen ? 'is-success' : 'is-neutral'}`}>
                {restaurant.isOpen ? 'Abierto ahora' : 'Cerrado'}
              </span>
              {activeOwnAds.length > 0 && (
                <span className="sponsored-inline-badge">
                  <Megaphone size={11} />{' '}
                  {activeOwnAds.length === 1
                    ? '1 anuncio activo'
                    : `${activeOwnAds.length} anuncios activos`}
                </span>
              )}
            </div>
            <p>
              {formatRestaurantCategories(restaurant)} · {restaurant.address} · ★ {restaurant.rating.toFixed(1)} (
              {restaurant.reviewCount} {restaurant.reviewCount === 1 ? 'reseña' : 'reseñas'})
            </p>
          </div>

          <div className="portal-topbar-actions">
            {onRefreshMetrics && (
              <button
                id="owner-refresh-metrics-btn"
                type="button"
                className="btn-sm"
                onClick={onRefreshMetrics}
                title="Sincronizar métricas en vivo desde Supabase"
              >
                <RefreshCw size={14} />
                <span>Actualizar</span>
              </button>
            )}
            {activeTab !== 'ads' && (
              <button
                type="button"
                className="btn-sm is-primary"
                onClick={() => setActiveTab('ads')}
              >
                <Megaphone size={14} />
                <span>Promocionar local</span>
              </button>
            )}
          </div>
        </header>

        <div ref={scrollRef} className="portal-scroll">
          {/* ======================== TAB 1: DASHBOARD DEL LOCAL ======================== */}
          {activeTab === 'dashboard' && (
            <>
              <section className="kpi-grid">
                <article className="kpi-card">
                  <div className="kpi-head">
                    <span>Clics en tu Pin del Mapa</span>
                    <span className="kpi-icon-box">
                      <MapPin size={16} color="var(--accent)" />
                    </span>
                  </div>
                  <div className="kpi-value">{realPinClicks.toLocaleString('es-UY')}</div>
                  <div className="kpi-foot">
                    <span>
                      {displayImpressions.toLocaleString('es-UY')} impresiones ·{' '}
                      {activeOwnAds.length > 0 ? 'Con pauta activa' : 'Orgánico'}
                    </span>
                  </div>
                </article>

                <article className="kpi-card">
                  <div className="kpi-head">
                    <span>Aperturas de Menú</span>
                    <span className="kpi-icon-box">
                      <BookOpen size={16} />
                    </span>
                  </div>
                  <div className="kpi-value">{realMenuOpens.toLocaleString('es-UY')}</div>
                  <div className="kpi-foot">
                    <span>
                      {restaurant.featuredDishes.length}{' '}
                      {restaurant.featuredDishes.length === 1
                        ? 'plato publicado'
                        : 'platos publicados'}
                    </span>
                  </div>
                </article>

                <article className="kpi-card">
                  <div className="kpi-head">
                    <span>Cómo llegar & WhatsApp</span>
                    <span className="kpi-icon-box">
                      <Navigation size={16} color="var(--status-open)" />
                    </span>
                  </div>
                  <div className="kpi-value">{realTotalActions.toLocaleString('es-UY')}</div>
                  <div className="kpi-foot">
                    <span className="delta-pill is-up">Conv. {realConversionPct}%</span>
                    <span>
                      {realDirections} mapa · {realWhatsAppClicks} WhatsApp
                    </span>
                  </div>
                </article>

                <article className="kpi-card">
                  <div className="kpi-head">
                    <span>Cupones Canjeados</span>
                    <span className="kpi-icon-box">
                      <Heart size={16} />
                    </span>
                  </div>
                  <div className="kpi-value">{realCouponRedeems.toLocaleString('es-UY')}</div>
                  <div className="kpi-foot">
                    <span>Ticket prom. {formatUYU(restaurant.averagePriceUYU)}</span>
                  </div>
                </article>
              </section>

              <section className="panel-grid-asymmetric">
                <article className="panel-card">
                  <div className="panel-card-header">
                    <div>
                      <h3>Actividad Real de {restaurant.name} (7 días)</h3>
                      <p>Clics en pin, aperturas de menú y conversiones registradas</p>
                    </div>
                  </div>
                  <SparkAreaChart points={weeklyTrend} unitSuffix=" eventos" />
                </article>

                <article className="panel-card">
                  <div className="panel-card-header">
                    <div>
                      <h3>Embudo Real del Local</h3>
                      <p>Desde que ven tu pin hasta que tocan "Cómo llegar" o WhatsApp</p>
                    </div>
                  </div>
                  <ConversionFunnelChart
                    stages={[
                      { label: 'Impresiones', value: displayImpressions },
                      { label: 'Clics en tu pin', value: realPinClicks },
                      { label: 'Abrieron tu menú', value: realMenuOpens },
                      { label: 'Cómo llegar / WhatsApp', value: realTotalActions, accent: true },
                    ]}
                  />
                </article>
              </section>

              <article className="panel-card">
                <div className="panel-card-header">
                  <div>
                    <h3>Platos con Mayor Interés en tu Carta</h3>
                    <p>Datos útiles para elegir qué destacar en tus anuncios pagos</p>
                  </div>
                  <button type="button" className="btn-sm" onClick={() => setActiveTab('menu')}>
                    Editar menú
                  </button>
                </div>

                <div className="table-scroll">
                  <table className="data-table">
                    <thead>
                      <tr>
                        <th>Plato</th>
                        <th>Sección</th>
                        <th>Precio</th>
                        <th>Vistas estimadas</th>
                        <th>Etiquetas</th>
                      </tr>
                    </thead>
                    <tbody>
                      {restaurant.featuredDishes.map((dish, idx) => (
                        <tr key={dish.id}>
                          <td>
                            <strong>{dish.name}</strong>
                          </td>
                          <td>{dish.section}</td>
                          <td>{formatUYU(dish.priceUYU)}</td>
                          <td>{Math.max(180, Math.round(meta.monthlyMenuOpens * (0.42 - idx * 0.08))).toLocaleString('es-UY')}</td>
                          <td>
                            <div className="action-row">
                              {dish.tags.map((t) => (
                                <span key={t} className="dish-tag">
                                  {t}
                                </span>
                              ))}
                            </div>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </article>
            </>
          )}

          {/* ======================== TAB 2: ANUNCIOS PAGOS ======================== */}
          {activeTab === 'ads' && (
            <PaidAdsStudio
              restaurant={restaurant}
              campaigns={ownCampaigns}
              onCreateCampaign={onCreateCampaign}
              onUpdateCampaignStatus={onUpdateCampaignStatus}
              onBoostBudget={onBoostCampaignBudget}
              onDeleteCampaign={onDeleteCampaign}
              onNotify={onNotify}
            />
          )}

          {/* ======================== TAB 3: GESTOR DE MENÚ ======================== */}
          {activeTab === 'menu' && (
            <section className="panel-grid-asymmetric">
              <article className="panel-card">
                <div className="panel-card-header">
                  <div>
                    <h3>Platos Publicados ({restaurant.featuredDishes.length})</h3>
                    <p>Los cambios se reflejan de inmediato en el Drawer de Menú del mapa</p>
                  </div>
                </div>

                <div className="dish-list">
                  {restaurant.featuredDishes.map((dish) => (
                    <div key={dish.id} className="dish-item">
                      <div className="dish-item-row">
                        {dish.image && (
                          <img
                            src={dish.image}
                            alt={dish.name}
                            className="dish-thumb"
                            loading="lazy"
                          />
                        )}
                        <div className="dish-content">
                          <div className="dish-top">
                            <div>
                              <h4 className="dish-name">{dish.name}</h4>
                              <span style={{ fontSize: 11.5, color: 'var(--text-muted)' }}>
                                {dish.section}
                              </span>
                            </div>
                            <div className="action-row">
                              <span className="dish-price">{formatUYU(dish.priceUYU)}</span>
                              <button
                                type="button"
                                className="btn-sm"
                                onClick={() => {
                                  onUpdateDish(restaurant.id, dish.id, { priceUYU: dish.priceUYU + 50 });
                                  onNotify(`Precio de "${dish.name}" actualizado`);
                                }}
                                title="Aumentar $U 50"
                              >
                                +$U 50
                              </button>
                              <button
                                type="button"
                                className="btn-sm is-danger"
                                onClick={() => {
                                  onDeleteDish(restaurant.id, dish.id);
                                  onNotify(`Plato "${dish.name}" eliminado`);
                                }}
                                aria-label={`Eliminar ${dish.name}`}
                              >
                                <Trash2 size={14} />
                              </button>
                            </div>
                          </div>
                          <p className="dish-desc">{dish.description}</p>
                          {dish.tags.length > 0 && (
                            <div className="dish-tags">
                              {dish.tags.map((tag) => (
                                <span key={tag} className="dish-tag">
                                  {tag}
                                </span>
                              ))}
                            </div>
                          )}
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </article>

              <article className="panel-card">
                <div className="panel-card-header">
                  <div>
                    <h3>Agregar Nuevo Plato</h3>
                    <p>Publicá novedades o platos de temporada al instante</p>
                  </div>
                </div>

                <form onSubmit={handleCreateDish} style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
                  <div className="field-group">
                    <label className="field-label">Nombre del plato *</label>
                    <input
                      id="new-dish-name-input"
                      required
                      className="field-input"
                      placeholder="Ej. Milanesa de Berenjena Ahumada"
                      value={dishName}
                      onChange={(e) => setDishName(e.target.value)}
                    />
                  </div>

                  <div className="form-grid-2">
                    <div className="field-group">
                      <label className="field-label">Precio ($U) *</label>
                      <input
                        required
                        type="number"
                        min={50}
                        className="field-input"
                        value={dishPrice}
                        onChange={(e) => setDishPrice(e.target.value)}
                      />
                    </div>
                    <div className="field-group">
                      <label className="field-label">Sección</label>
                      <select
                        className="field-select"
                        value={dishSection}
                        onChange={(e) => setDishSection(e.target.value as MenuDish['section'])}
                      >
                        <option value="Entradas">Entradas</option>
                        <option value="Principales">Principales</option>
                        <option value="Bebidas & Postres">Bebidas & Postres</option>
                      </select>
                    </div>
                  </div>

                  <div className="field-group">
                    <label className="field-label">Foto del plato (opcional)</label>
                    <div className="dish-upload-box">
                      {dishImage ? (
                        <img src={dishImage} alt="Vista previa del plato" className="dish-thumb" />
                      ) : null}
                      <label className="btn-sm is-primary" style={{ cursor: 'pointer' }}>
                        <Upload size={14} />
                        <span>{uploadingDishImage ? 'Subiendo...' : dishImage ? 'Cambiar foto' : 'Subir foto del plato'}</span>
                        <input
                          id="new-dish-image-input"
                          type="file"
                          accept="image/png,image/jpeg,image/webp"
                          onChange={handleUploadDishImage}
                          style={{ display: 'none' }}
                          disabled={uploadingDishImage}
                        />
                      </label>
                      {dishImage && (
                        <button
                          type="button"
                          className="btn-sm"
                          onClick={() => setDishImage('')}
                        >
                          Quitar
                        </button>
                      )}
                    </div>
                  </div>

                  <div className="field-group">
                    <label className="field-label">Descripción</label>
                    <textarea
                      className="field-textarea"
                      placeholder="Ingredientes, cocción o maridaje recomendado..."
                      value={dishDesc}
                      onChange={(e) => setDishDesc(e.target.value)}
                    />
                  </div>

                  <div className="field-group">
                    <label className="field-label">Etiquetas</label>
                    <div className="chip-select-wrap">
                      {ALL_DISH_TAGS.map((tag) => (
                        <button
                          key={tag}
                          type="button"
                          className={`chip-select-btn ${dishTags.includes(tag) ? 'is-selected' : ''}`}
                          onClick={() => handleToggleDishTag(tag)}
                        >
                          {tag}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div className="field-group">
                    <label
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        gap: 8,
                        fontSize: 12.5,
                        fontWeight: 700,
                        cursor: 'pointer',
                      }}
                    >
                      <input
                        type="checkbox"
                        checked={dishIsPromo}
                        onChange={(e) => setDishIsPromo(e.target.checked)}
                      />
                      <span>Destacar como Promoción Especial (con efecto animado en carta)</span>
                    </label>
                    {dishIsPromo && (
                      <input
                        className="field-input"
                        style={{ marginTop: 6 }}
                        placeholder="Etiqueta de promo (ej. SÚPER PROMO x2)"
                        value={dishPromoBadge}
                        onChange={(e) => setDishPromoBadge(e.target.value)}
                      />
                    )}
                  </div>

                  <button id="add-dish-submit-btn" type="submit" className="btn-primary-action">
                    <Plus size={15} />
                    <span>Publicar plato en menú</span>
                  </button>
                </form>
              </article>
            </section>
          )}

          {/* ======================== TAB 4: PERFIL & HORARIOS ======================== */}
          {activeTab === 'profile' && (
            <article className="panel-card">
              <div className="panel-card-header">
                <div>
                  <h3>Identidad, Logo Real & Ubicación Exacta</h3>
                  <p>Subí tu logo y mové el pin hasta la puerta exacta de {restaurant.name}</p>
                </div>
              </div>

              <form onSubmit={handleSaveProfile} className="form-grid-2">
                {/* Cargador de logo real */}
                <div className="field-group full-span">
                  <div className="logo-upload-box">
                    <div className="logo-upload-preview">
                      <RestaurantLogo
                        restaurant={{
                          id: restaurant.id,
                          name: profileForm.name,
                          monogram: profileForm.monogram,
                          brandColor: profileForm.brandColor,
                          logoUrl: profileForm.logoUrl || undefined,
                        }}
                        size={56}
                        rounded="circle"
                      />
                      <span style={{ fontSize: 10.5, fontWeight: 700, color: 'var(--text-muted)' }}>
                        Ícono en mapa
                      </span>
                    </div>

                    <div style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: 8 }}>
                      <strong style={{ fontSize: 13.5 }}>Logo del restaurante en el mapa</strong>
                      <div className="action-row">
                        <label className="btn-sm is-primary" style={{ cursor: 'pointer' }}>
                          <Upload size={14} />
                          <span>Subir logo (PNG/JPG/SVG)</span>
                          <input
                            type="file"
                            accept="image/png,image/jpeg,image/webp,image/svg+xml"
                            onChange={(e) => void handleUploadProfileLogo(e)}
                            style={{ display: 'none' }}
                          />
                        </label>
                        <input
                          className="field-input"
                          style={{ width: 82, textTransform: 'uppercase' }}
                          maxLength={2}
                          value={profileForm.monogram}
                          onChange={(e) =>
                            setProfileForm((p) => ({ ...p, monogram: e.target.value }))
                          }
                          title="Iniciales alternativas"
                        />
                        <input
                          type="color"
                          value={profileForm.brandColor}
                          onChange={(e) =>
                            setProfileForm((p) => ({ ...p, brandColor: e.target.value }))
                          }
                          title="Color de fondo de marca"
                          style={{
                            width: 40,
                            height: 36,
                            border: 'none',
                            background: 'none',
                            cursor: 'pointer',
                          }}
                        />
                      </div>
                    </div>
                  </div>
                </div>

                <div className="field-group full-span">
                  <label className="field-label">Nombre público</label>
                  <input
                    className="field-input"
                    value={profileForm.name}
                    onChange={(e) => setProfileForm((p) => ({ ...p, name: e.target.value }))}
                  />
                </div>

                <div className="field-group full-span">
                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8, flexWrap: 'wrap' }}>
                    <label className="field-label" style={{ margin: 0 }}>
                      Categorías gastronómicas ({profileForm.categories.length})
                    </label>
                    <span style={{ fontSize: 11.5, color: 'var(--text-muted)' }}>
                      Principal: <strong>{profileForm.categories[0]}</strong>
                    </span>
                  </div>
                  <div className="chip-select-wrap">
                    {CUISINE_CATEGORIES.map((cat) => {
                      const isSelected = profileForm.categories.includes(cat);
                      return (
                        <button
                          key={cat}
                          type="button"
                          className={`chip-select-btn ${isSelected ? 'is-selected' : ''}`}
                          onClick={() => handleToggleProfileCategory(cat)}
                          aria-pressed={isSelected}
                        >
                          {cat}
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div className="field-group">
                  <label className="field-label">Barrio</label>
                  <select
                    className="field-select"
                    value={profileForm.neighborhood}
                    onChange={(e) =>
                      setProfileForm((p) => ({
                        ...p,
                        neighborhood: e.target.value as NeighborhoodName,
                      }))
                    }
                  >
                    {MONTEVIDEO_NEIGHBORHOODS.map((nb) => (
                      <option key={nb} value={nb}>
                        {nb}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="field-group">
                  <label className="field-label">Dirección exacta</label>
                  <input
                    className="field-input"
                    value={profileForm.address}
                    onChange={(e) => setProfileForm((p) => ({ ...p, address: e.target.value }))}
                  />
                </div>

                <div className="field-group">
                  <label className="field-label">Teléfono / WhatsApp de contacto</label>
                  <input
                    className="field-input"
                    placeholder="+598 99 123 456"
                    value={profileForm.phone}
                    onChange={(e) => setProfileForm((p) => ({ ...p, phone: e.target.value }))}
                  />
                </div>

                <div className="field-group">
                  <label className="field-label">Precio promedio ($U) — visible al hacer zoom</label>
                  <input
                    type="number"
                    min={150}
                    className="field-input"
                    value={profileForm.averagePriceUYU}
                    onChange={(e) =>
                      setProfileForm((p) => ({ ...p, averagePriceUYU: e.target.value }))
                    }
                  />
                </div>

                <div className="field-group full-span">
                  <label className="field-label">Rango de precio & Etiqueta de estado (se calcula automáticamente del horario)</label>
                  <div className="action-row">
                    <select
                      className="field-select"
                      style={{ width: 100 }}
                      value={profileForm.priceTier}
                      onChange={(e) =>
                        setProfileForm((p) => ({ ...p, priceTier: e.target.value as PriceTier }))
                      }
                    >
                      <option value="$">$</option>
                      <option value="$$">$$</option>
                      <option value="$$$">$$$</option>
                    </select>
                    <input
                      className="field-input"
                      style={{ flex: 1 }}
                      placeholder="Ej. Abierto · Cierra 23:30"
                      value={profileForm.openHoursLabel}
                      onChange={(e) =>
                        setProfileForm((p) => ({ ...p, openHoursLabel: e.target.value }))
                      }
                    />
                  </div>
                </div>

                {/* Configurador profesional de horarios semanales */}
                <div className="field-group full-span">
                  <WeeklyScheduleEditor
                    value={profileForm.weeklySchedule}
                    onChange={(nextSchedule) => {
                      const nextStatus = computeScheduleStatus(nextSchedule);
                      setProfileForm((p) => ({
                        ...p,
                        weeklySchedule: nextSchedule,
                        openHoursLabel: nextStatus.label,
                      }));
                    }}
                  />
                </div>

                {/* Selector interactivo de ubicación exacta */}
                <div className="field-group full-span">
                  <div style={{ display: 'flex', alignItems: 'center', gap: 6, marginBottom: 4 }}>
                    <MapPin size={15} color="var(--accent)" />
                    <label className="field-label" style={{ margin: 0 }}>
                      Ubicación exacta del marcador en Mapbox
                    </label>
                  </div>
                  <ExactLocationPicker
                    key={restaurant.id}
                    coordinates={profileForm.coordinates}
                    theme={theme}
                    logoPreviewUrl={profileForm.logoUrl || CURATED_BRAND_LOGOS[restaurant.id]}
                    monogram={profileForm.monogram}
                    brandColor={profileForm.brandColor}
                    onChange={(coords, meta) =>
                      setProfileForm((p) => ({
                        ...p,
                        coordinates: coords,
                        address: meta?.address ?? p.address,
                        neighborhood: meta?.neighborhood ?? p.neighborhood,
                      }))
                    }
                  />
                </div>

                <div className="field-group full-span">
                  <label className="field-label">Tagline corto</label>
                  <input
                    className="field-input"
                    value={profileForm.tagline}
                    onChange={(e) => setProfileForm((p) => ({ ...p, tagline: e.target.value }))}
                  />
                </div>

                <div className="field-group full-span">
                  <label className="field-label">Descripción completa</label>
                  <textarea
                    className="field-textarea"
                    value={profileForm.description}
                    onChange={(e) => setProfileForm((p) => ({ ...p, description: e.target.value }))}
                  />
                </div>

                <div className="field-group full-span">
                  <div className="action-row">
                    <button type="submit" className="btn-primary-action">
                      <Check size={16} />
                      <span>Guardar cambios en el mapa</span>
                    </button>
                  </div>
                </div>
              </form>
            </article>
          )}

          {/* ======================== TAB 5: RESEÑAS ======================== */}
          {activeTab === 'reviews' && (
            <article className="panel-card">
              <div className="panel-card-header">
                <div>
                  <h3>Reseñas y Reputación ({ownReviews.length})</h3>
                  <p>Respondé a tus clientes verificados para mejorar tu posicionamiento en Montevideo</p>
                </div>
                <span className="rating-pill" style={{ fontSize: 16 }}>
                  <Star size={17} fill="var(--star)" color="var(--star)" />
                  {restaurant.rating.toFixed(1)} · {restaurant.reviewCount} opiniones
                </span>
              </div>

              {ownReviews.length === 0 ? (
                <p style={{ margin: 0, fontSize: 13.5, color: 'var(--text-muted)' }}>
                  Todavía no hay comentarios recientes cargados para este local.
                </p>
              ) : (
                <div className="dish-list">
                  {ownReviews.map((rev) => (
                    <div key={rev.id} className="dish-item">
                      <div className="dish-top">
                        <div>
                          <strong>{rev.author}</strong>{' '}
                          <span style={{ fontSize: 12, color: 'var(--text-muted)' }}>
                            · {rev.neighborhood} · {rev.dateLabel}
                          </span>
                        </div>
                        <span className="rating-pill">
                          <Star size={13} fill="var(--star)" color="var(--star)" />
                          {rev.rating}.0
                        </span>
                      </div>
                      <p className="dish-desc" style={{ marginTop: 8 }}>
                        “{rev.comment}”
                      </p>
                      {rev.dishTried && (
                        <div style={{ marginTop: 6, fontSize: 12, color: 'var(--text-muted)' }}>
                          Plato probado: <strong>{rev.dishTried}</strong>
                        </div>
                      )}
                      {rev.photos && rev.photos.length > 0 && (
                        <div style={{ display: 'flex', gap: 8, marginTop: 10, flexWrap: 'wrap' }}>
                          {rev.photos.map((photo, idx) => (
                            <img
                              key={`${rev.id}-p-${idx}`}
                              src={photo}
                              alt={`Foto de ${rev.author}`}
                              className="dish-thumb"
                              loading="lazy"
                            />
                          ))}
                        </div>
                      )}

                      {rev.reply ? (
                        <div
                          style={{
                            marginTop: 10,
                            padding: '9px 12px',
                            borderRadius: 12,
                            background: 'var(--surface-solid)',
                            border: '1px solid var(--border-subtle)',
                            fontSize: 12.5,
                          }}
                        >
                          <strong style={{ color: 'var(--accent)' }}>Tu respuesta:</strong> {rev.reply}
                        </div>
                      ) : (
                        <div className="action-row" style={{ marginTop: 10 }}>
                          <input
                            className="field-input"
                            style={{ flex: 1, padding: '8px 11px' }}
                            placeholder="Escribir respuesta oficial del restaurante..."
                            value={replyDrafts[rev.id] ?? ''}
                            onChange={(e) =>
                              setReplyDrafts((prev) => ({ ...prev, [rev.id]: e.target.value }))
                            }
                          />
                          <button
                            type="button"
                            className="btn-sm is-primary"
                            onClick={() => {
                              const text = (replyDrafts[rev.id] ?? '').trim();
                              if (!text) return;
                              onReplyToReview(rev.id, text);
                              setReplyDrafts((prev) => ({ ...prev, [rev.id]: '' }));
                              onNotify('Respuesta publicada');
                            }}
                          >
                            <Send size={13} /> Responder
                          </button>
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </article>
          )}

          {activeTab === 'notifications' && onSendBroadcast && (
            <SmartNotificationBroadcastStudio
              restaurants={restaurants}
              lockedRestaurant={restaurant}
              broadcasts={broadcasts}
              onSendBroadcast={onSendBroadcast}
              onDeleteBroadcast={onDeleteBroadcast}
              onNotify={onNotify}
            />
          )}
        </div>
      </div>
    </div>
  );
}
