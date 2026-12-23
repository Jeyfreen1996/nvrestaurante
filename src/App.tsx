import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { AppSplashScreen } from './components/AppSplashScreen';
import { PortalAuthScreen } from './components/auth/PortalAuthScreen';
import { RestaurantOwnerPortal } from './components/restaurant/RestaurantOwnerPortal';
import { RestaurantRegistrationModal } from './components/restaurant/RestaurantRegistrationModal';
import { usePlatformStore } from './hooks/usePlatformStore';
import { usePwaInstall } from './hooks/usePwaInstall';
import { useSmartNotifications } from './hooks/useSmartNotifications';
import { useSupabaseAuth } from './hooks/useSupabaseAuth';
import type { RestaurantStatusMeta } from './types/management';
import type { MapTheme, Restaurant } from './types/restaurant';
import { syncDynamicPwaBranding } from './utils/pwa';

const THEME_STORAGE_KEY = 'nos_vemos_restaurantes_theme_v1';
const PENDING_REGISTRATION_KEY = 'mvd_mesa_pending_self_registration_v1';

const MAIN_APP_URL =
  (import.meta.env.VITE_MAIN_APP_URL as string | undefined)?.trim() ||
  'https://nosvemoss.vercel.app';

function loadInitialTheme(): MapTheme {
  try {
    const saved = localStorage.getItem(THEME_STORAGE_KEY);
    if (saved === 'light' || saved === 'dark') return saved;
  } catch {
    // ignore
  }
  return 'light';
}

export default function App() {
  const [theme, setTheme] = useState<MapTheme>(loadInitialTheme);
  const [selectedRestaurantId, setSelectedRestaurantId] = useState<string>('');
  const [registrationModalOpen, setRegistrationModalOpen] = useState(false);
  const [toastMsg, setToastMsg] = useState<string | null>(null);
  const toastTimerRef = useRef<number | null>(null);

  const auth = useSupabaseAuth();
  const store = usePlatformStore();
  const pwa = usePwaInstall();

  const showToast = useCallback((message: string) => {
    setToastMsg(message);
    if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
    toastTimerRef.current = window.setTimeout(() => setToastMsg(null), 3400);
  }, []);

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme);
    try {
      localStorage.setItem(THEME_STORAGE_KEY, theme);
    } catch {
      // ignore
    }
  }, [theme]);

  const portalBranding = useMemo(
    () => ({
      ...store.branding,
      appName: `${store.branding.appName || 'Nos vemos'} Restaurantes`,
      splashTagline: 'Administrá tu local en tiempo real',
    }),
    [store.branding]
  );

  useEffect(() => {
    syncDynamicPwaBranding(portalBranding);
  }, [portalBranding]);

  // Publicar automáticamente el local pendiente tras confirmar email e iniciar sesión
  useEffect(() => {
    if (!auth.profile) return;
    try {
      const raw = localStorage.getItem(PENDING_REGISTRATION_KEY);
      if (!raw) return;
      const pending = JSON.parse(raw) as {
        restaurant: Restaurant;
        email: string;
        planTier: RestaurantStatusMeta['planTier'];
        approvalStatus: RestaurantStatusMeta['approvalStatus'];
      };
      if (pending.email.toLowerCase() === auth.profile.email.toLowerCase()) {
        store.addRestaurant(
          pending.restaurant,
          pending.planTier,
          pending.approvalStatus,
          auth.profile.id
        );
        void auth.linkRestaurantToProfile(auth.profile.id, pending.restaurant.id);
        setSelectedRestaurantId(pending.restaurant.id);
        localStorage.removeItem(PENDING_REGISTRATION_KEY);
        showToast(`¡${pending.restaurant.name} publicado y vinculado a tu cuenta!`);
      }
    } catch {
      // ignore
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [auth.profile?.id]);

  // Seleccionar el restaurante vinculado al perfil cuando inicia sesión
  useEffect(() => {
    if (auth.profile?.restaurantId) {
      setSelectedRestaurantId(auth.profile.restaurantId);
    }
  }, [auth.profile?.restaurantId]);

  const ownedRestaurants = useMemo(() => {
    if (!auth.profile) return [];
    if (auth.profile.role === 'admin') return store.restaurants;
    return store.restaurants.filter(
      (r) => r.ownerId === auth.profile?.id || r.id === auth.profile?.restaurantId
    );
  }, [auth.profile, store.restaurants]);

  const unclaimedRestaurants = useMemo(() => {
    if (!auth.profile) return [];
    return store.restaurants.filter((r) => !r.ownerId);
  }, [auth.profile, store.restaurants]);

  const activeRestaurantId = useMemo(() => {
    if (ownedRestaurants.some((r) => r.id === selectedRestaurantId)) {
      return selectedRestaurantId;
    }
    return ownedRestaurants[0]?.id ?? '';
  }, [ownedRestaurants, selectedRestaurantId]);

  const emptyFavorites = useMemo(() => new Set<string>(), []);

  const smartNotifs = useSmartNotifications({
    restaurants: store.restaurants,
    reviews: store.reviews,
    favoriteIds: emptyFavorites,
    userLocation: null,
    branding: store.branding,
    adminConfig: store.notificationConfig,
    onIncomingToast: showToast,
  });

  const handleToggleTheme = useCallback(() => {
    setTheme((prev) => (prev === 'light' ? 'dark' : 'light'));
  }, []);

  const handleOpenMainMap = useCallback(() => {
    window.open(MAIN_APP_URL, '_blank', 'noopener,noreferrer');
  }, []);

  const handleInstallPwa = useCallback(async () => {
    const result = await pwa.promptInstall();
    if (result === 'accepted') {
      showToast('App de Restaurantes instalada en tu dispositivo');
    } else if (result === 'ios') {
      showToast('En Safari tocá Compartir → "Añadir a pantalla de inicio"');
    } else if (result === 'unavailable') {
      showToast('Podés instalarla desde el menú del navegador ("Instalar aplicación")');
    }
  }, [pwa, showToast]);

  const canAccessPortal =
    Boolean(auth.profile) &&
    (auth.profile?.role === 'restaurant' || auth.profile?.role === 'admin');

  return (
    <div className="app-shell">
      <AppSplashScreen branding={portalBranding} />

      {auth.loading ? (
        <div className="auth-portal-shell">
          <div className="auth-portal-card" style={{ textAlign: 'center', padding: 36 }}>
            <p style={{ margin: 0, color: 'var(--text-secondary)', fontWeight: 600 }}>
              Conectando con {store.branding.appName} en tiempo real...
            </p>
          </div>
        </div>
      ) : canAccessPortal && auth.profile ? (
        <RestaurantOwnerPortal
          restaurants={ownedRestaurants}
          unclaimedRestaurants={unclaimedRestaurants}
          selectedRestaurantId={activeRestaurantId}
          onSelectRestaurantId={setSelectedRestaurantId}
          restaurantMeta={store.restaurantMeta}
          campaigns={store.campaigns}
          reviews={store.reviews}
          metricEvents={store.metricEvents}
          broadcasts={smartNotifs.broadcasts}
          theme={theme}
          userEmail={auth.profile.email}
          onToggleTheme={handleToggleTheme}
          onBackToMap={handleOpenMainMap}
          onOpenSelfRegister={() => setRegistrationModalOpen(true)}
          onClaimRestaurant={(restaurantId) => {
            if (!auth.profile) return;
            store.claimRestaurantOwnership(restaurantId, auth.profile.id);
            void auth.linkRestaurantToProfile(auth.profile.id, restaurantId);
            setSelectedRestaurantId(restaurantId);
          }}
          onRefreshMetrics={() => {
            void store.refreshFromDatabase();
            showToast('Métricas sincronizadas en vivo desde Supabase');
          }}
          onSendBroadcast={(input) => smartNotifs.sendBroadcast(input, auth.profile?.id)}
          onDeleteBroadcast={smartNotifs.deleteBroadcast}
          onSignOut={() => {
            void auth.signOut();
            showToast('Sesión cerrada correctamente');
          }}
          onUpdateRestaurant={store.updateRestaurant}
          onAddDish={store.addDish}
          onUpdateDish={store.updateDish}
          onDeleteDish={store.deleteDish}
          onCreateCampaign={store.createCampaign}
          onUpdateCampaignStatus={store.updateCampaignStatus}
          onBoostCampaignBudget={store.boostCampaignBudget}
          onDeleteCampaign={store.deleteCampaign}
          onReplyToReview={store.replyToReview}
          onNotify={showToast}
        />
      ) : (
        <PortalAuthScreen
          branding={store.branding}
          theme={theme}
          isSupabaseConfigured={auth.isSupabaseConfigured}
          currentProfile={auth.profile}
          mainAppUrl={MAIN_APP_URL}
          canInstallPwa={pwa.canShowInstallOption}
          onToggleTheme={handleToggleTheme}
          onOpenSelfRegister={() => setRegistrationModalOpen(true)}
          onInstallPwa={() => void handleInstallPwa()}
          onSignIn={auth.signIn}
          onSignUp={auth.signUp}
          onSignOut={auth.signOut}
        />
      )}

      {registrationModalOpen && (
        <RestaurantRegistrationModal
          mode="self_register"
          theme={theme}
          currentUserProfile={auth.profile}
          isSupabaseConfigured={auth.isSupabaseConfigured}
          onSignUp={auth.signUp}
          onSignIn={auth.signIn}
          onPendingEmailConfirmation={(restaurant, email, options) => {
            try {
              localStorage.setItem(
                PENDING_REGISTRATION_KEY,
                JSON.stringify({
                  restaurant,
                  email,
                  planTier: options.planTier,
                  approvalStatus: options.approvalStatus,
                })
              );
            } catch {
              // ignore
            }
          }}
          onGoToRestaurantLogin={() => {
            setRegistrationModalOpen(false);
          }}
          onClose={() => setRegistrationModalOpen(false)}
          onSubmit={(created, options) => {
            const ownerId = options.ownerId ?? auth.profile?.id;
            store.addRestaurant(
              created,
              options.planTier,
              options.approvalStatus,
              ownerId
            );
            if (ownerId) {
              void auth.linkRestaurantToProfile(ownerId, created.id);
            }
            setSelectedRestaurantId(created.id);
            setRegistrationModalOpen(false);
            showToast(`¡${created.name} ya está en vivo y sincronizado en el mapa!`);
          }}
        />
      )}

      {toastMsg && (
        <div className="toast-pill" role="status" aria-live="polite">
          {toastMsg}
        </div>
      )}
    </div>
  );
}
