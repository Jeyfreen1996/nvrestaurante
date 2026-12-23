import { useCallback, useEffect, useMemo, useState } from 'react';
import { isSupabaseConfigured, supabase } from '../lib/supabase';
import {
  fetchAllPlatformData,
  mapBrandingFromRow,
  mapCampaignFromRow,
  mapCampaignToRow,
  mapMetaFromRow,
  mapMetaToRow,
  mapMetricFromRow,
  mapNotificationConfigFromRow,
  mapRestaurantFromRow,
  mapRestaurantToRow,
  mapReviewFromRow,
  mapReviewToRow,
} from '../lib/supabaseSync';
import type { MenuDish, Restaurant } from '../types/restaurant';
import type {
  AdCampaign,
  AdMetricRecord,
  AdStatus,
  AppBranding,
  RestaurantReview,
  RestaurantStatusMeta,
  SmartNotificationAdminConfig,
} from '../types/management';
import {
  DEFAULT_ADMIN_NOTIFICATION_CONFIG,
  mergeAdminNotificationConfig,
} from '../utils/smartNotifications';

const STORAGE_KEYS = {
  restaurants: 'mvd_mesa_db_restaurants_v1',
  meta: 'mvd_mesa_db_meta_v1',
  campaigns: 'mvd_mesa_db_campaigns_v1',
  reviews: 'mvd_mesa_db_reviews_v1',
  branding: 'nos_vemos_db_branding_v2',
  notificationConfig: 'mvd_mesa_db_notif_config_v1',
} as const;

const DEFAULT_BRANDING: AppBranding = {
  appName: 'Nos vemos',
  logoUrl: null,
  appIconUrl: null,
  appIconBgColor: '#e85d2a',
  splashImageUrl: null,
  splashBgColor: '#111827',
  splashTagline: 'Descubrí, comé y ahorrá',
  pwaThemeColor: '#e85d2a',
};

export type SyncStatus = 'unconfigured' | 'syncing' | 'synced' | 'error';

function readStorage<T>(key: string, fallback: T): T {
  if (!isSupabaseConfigured) return fallback;
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

function runInBackground(promise: PromiseLike<unknown> | undefined) {
  if (!promise) return;
  Promise.resolve(promise).catch((err) => {
    console.warn('[Supabase Sync] Error de sincronización:', err);
  });
}

export function usePlatformStore() {
  const [restaurants, setRestaurants] = useState<Restaurant[]>(() =>
    readStorage<Restaurant[]>(STORAGE_KEYS.restaurants, [])
  );

  const [restaurantMeta, setRestaurantMeta] = useState<Record<string, RestaurantStatusMeta>>(() =>
    readStorage<Record<string, RestaurantStatusMeta>>(STORAGE_KEYS.meta, {})
  );

  const [campaigns, setCampaigns] = useState<AdCampaign[]>(() =>
    readStorage<AdCampaign[]>(STORAGE_KEYS.campaigns, [])
  );

  const [reviews, setReviews] = useState<RestaurantReview[]>(() =>
    readStorage<RestaurantReview[]>(STORAGE_KEYS.reviews, [])
  );

  const [metricEvents, setMetricEvents] = useState<AdMetricRecord[]>([]);
  const [onlineUsersCount, setOnlineUsersCount] = useState<number>(1);

  const [branding, setBranding] = useState<AppBranding>(() =>
    readStorage<AppBranding>(STORAGE_KEYS.branding, DEFAULT_BRANDING)
  );

  const [notificationConfig, setNotificationConfig] = useState<SmartNotificationAdminConfig>(() =>
    mergeAdminNotificationConfig(
      readStorage<Partial<SmartNotificationAdminConfig>>(
        STORAGE_KEYS.notificationConfig,
        DEFAULT_ADMIN_NOTIFICATION_CONFIG
      )
    )
  );

  const [syncStatus, setSyncStatus] = useState<SyncStatus>(
    isSupabaseConfigured ? 'syncing' : 'unconfigured'
  );

  // Cargar y sincronizar 100% con Supabase (sin datos demo)
  const refreshFromDatabase = useCallback(async () => {
    if (!isSupabaseConfigured || !supabase) {
      setSyncStatus('unconfigured');
      return;
    }

    try {
      setSyncStatus('syncing');
      const remote = await fetchAllPlatformData();
      if (!remote) return;

      if (remote.branding) setBranding(remote.branding);
      if (remote.notificationConfig) setNotificationConfig(remote.notificationConfig);
      setRestaurants(remote.restaurants);

      const metaRecord: Record<string, RestaurantStatusMeta> = {};
      for (const m of remote.meta) metaRecord[m.restaurantId] = m;
      setRestaurantMeta(metaRecord);

      setCampaigns(remote.campaigns);
      setReviews(remote.reviews);
      setMetricEvents(remote.metrics);
      setSyncStatus('synced');
    } catch (err) {
      console.warn('[Supabase] Error al cargar datos reales:', err);
      setSyncStatus('error');
    }
  }, []);

  useEffect(() => {
    if (!isSupabaseConfigured || !supabase) return;

    void refreshFromDatabase();

    const channel = supabase
      .channel('mvd-mesa-live-db')
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'app_settings' },
        (payload) => {
          if (payload.new && typeof payload.new === 'object') {
            const raw = payload.new as Record<string, unknown>;
            const mapped = mapBrandingFromRow(raw);
            setBranding((prev) => ({
              ...mapped,
              logoUrl: mapped.logoUrl || prev.logoUrl,
              appIconUrl: mapped.appIconUrl ?? prev.appIconUrl,
              splashImageUrl: mapped.splashImageUrl || prev.splashImageUrl,
            }));
            if (raw.smart_notifications_config && typeof raw.smart_notifications_config === 'object') {
              setNotificationConfig(mapNotificationConfigFromRow(raw));
            }
          }
        }
      )
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'restaurants' },
        (payload) => {
          if (payload.eventType === 'DELETE' && payload.old) {
            const oldId = String((payload.old as Record<string, unknown>).id);
            setRestaurants((prev) => prev.filter((r) => r.id !== oldId));
          } else if (payload.new && typeof payload.new === 'object') {
            const raw = payload.new as Record<string, unknown>;
            const mapped = mapRestaurantFromRow(raw);
            // PostgreSQL logical replication omite/anula columnas TOASTeadas sin cambios (base64 logo_url/image/JSONB)
            const missingLargeColumns =
              payload.eventType === 'UPDATE' &&
              (!raw.logo_url || !raw.image || !Array.isArray(raw.featured_dishes));

            setRestaurants((prev) => {
              const existing = prev.find((r) => r.id === mapped.id);
              if (!existing) return [mapped, ...prev];
              const merged: Restaurant = {
                ...mapped,
                logoUrl: mapped.logoUrl || existing.logoUrl,
                image: mapped.image || existing.image,
                featuredDishes:
                  mapped.featuredDishes.length > 0
                    ? mapped.featuredDishes
                    : existing.featuredDishes,
                schedule: mapped.schedule.length > 0 ? mapped.schedule : existing.schedule,
                coupons:
                  (mapped.coupons?.length ?? 0) > 0 ? mapped.coupons : existing.coupons,
              };
              return prev.map((r) => (r.id === mapped.id ? merged : r));
            });

            // Re-sincronizar la fila completa desde Postgres si el evento omitió columnas TOASTeadas
            if (missingLargeColumns && supabase) {
              void supabase
                .from('restaurants')
                .select('*')
                .eq('id', mapped.id)
                .single()
                .then(({ data }) => {
                  if (!data) return;
                  const fresh = mapRestaurantFromRow(data as Record<string, unknown>);
                  setRestaurants((prev) =>
                    prev.map((r) => (r.id === fresh.id ? fresh : r))
                  );
                });
            }
          }
        }
      )
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'restaurant_meta' },
        (payload) => {
          if (payload.new && typeof payload.new === 'object') {
            const mapped = mapMetaFromRow(payload.new as Record<string, unknown>);
            setRestaurantMeta((prev) => ({ ...prev, [mapped.restaurantId]: mapped }));
          }
        }
      )
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'ad_campaigns' },
        (payload) => {
          if (payload.eventType === 'DELETE' && payload.old) {
            const oldId = String((payload.old as Record<string, unknown>).id);
            setCampaigns((prev) => prev.filter((c) => c.id !== oldId));
          } else if (payload.new && typeof payload.new === 'object') {
            const mapped = mapCampaignFromRow(payload.new as Record<string, unknown>);
            setCampaigns((prev) => {
              const exists = prev.some((c) => c.id === mapped.id);
              return exists ? prev.map((c) => (c.id === mapped.id ? mapped : c)) : [mapped, ...prev];
            });
          }
        }
      )
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'restaurant_reviews' },
        (payload) => {
          if (payload.new && typeof payload.new === 'object') {
            const raw = payload.new as Record<string, unknown>;
            const mapped = mapReviewFromRow(raw);
            setReviews((prev) => {
              const existing = prev.find((r) => r.id === mapped.id);
              if (!existing) return [mapped, ...prev];
              const merged: RestaurantReview = {
                ...mapped,
                photos:
                  (mapped.photos?.length ?? 0) > 0 ? mapped.photos : existing.photos,
                experienceTags:
                  (mapped.experienceTags?.length ?? 0) > 0
                    ? mapped.experienceTags
                    : existing.experienceTags,
              };
              return prev.map((r) => (r.id === mapped.id ? merged : r));
            });
          }
        }
      )
      .on(
        'postgres_changes',
        { event: 'INSERT', schema: 'public', table: 'ad_metric_events' },
        (payload) => {
          if (payload.new && typeof payload.new === 'object') {
            const mapped = mapMetricFromRow(payload.new as Record<string, unknown>);
            setMetricEvents((prev) =>
              prev.some((item) => item.id === mapped.id) ? prev : [mapped, ...prev].slice(0, 2000)
            );
          }
        }
      )
      .subscribe();

    const {
      data: { subscription: authSub },
    } = supabase.auth.onAuthStateChange((event) => {
      if (event === 'SIGNED_IN' || event === 'TOKEN_REFRESHED') {
        void refreshFromDatabase();
      }
    });

    const presenceKey =
      typeof crypto !== 'undefined' && 'randomUUID' in crypto
        ? crypto.randomUUID()
        : `user-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;

    const presenceChannel = supabase.channel('mvd-mesa-presence', {
      config: { presence: { key: presenceKey } },
    });

    presenceChannel
      .on('presence', { event: 'sync' }, () => {
        const state = presenceChannel.presenceState();
        const count = Object.keys(state).length;
        setOnlineUsersCount(Math.max(1, count));
      })
      .subscribe((status) => {
        if (status === 'SUBSCRIBED') {
          void presenceChannel.track({
            online_at: new Date().toISOString(),
          });
        }
      });

    const onVisibilityChange = () => {
      if (document.visibilityState === 'visible') {
        void refreshFromDatabase();
      }
    };
    document.addEventListener('visibilitychange', onVisibilityChange);

    return () => {
      document.removeEventListener('visibilitychange', onVisibilityChange);
      authSub.unsubscribe();
      supabase?.removeChannel(channel);
      supabase?.removeChannel(presenceChannel);
    };
  }, [refreshFromDatabase]);

  // Caché local de lectura rápida para datos reales de Supabase
  useEffect(() => {
    if (!isSupabaseConfigured) return;
    try {
      localStorage.setItem(STORAGE_KEYS.restaurants, JSON.stringify(restaurants));
      localStorage.setItem(STORAGE_KEYS.meta, JSON.stringify(restaurantMeta));
      localStorage.setItem(STORAGE_KEYS.campaigns, JSON.stringify(campaigns));
      localStorage.setItem(STORAGE_KEYS.reviews, JSON.stringify(reviews));
      localStorage.setItem(STORAGE_KEYS.branding, JSON.stringify(branding));
      localStorage.setItem(STORAGE_KEYS.notificationConfig, JSON.stringify(notificationConfig));
    } catch {
      // ignore quota errors
    }
  }, [restaurants, restaurantMeta, campaigns, reviews, branding, notificationConfig]);

  const activeAdsByRestaurantId = useMemo(() => {
    const map = new Map<string, AdCampaign>();
    for (const c of campaigns) {
      if (c.status === 'active') {
        map.set(c.restaurantId, c);
      }
    }
    return map;
  }, [campaigns]);

  const updateBranding = useCallback((patch: Partial<AppBranding>) => {
    setBranding((prev) => {
      const next: AppBranding = {
        ...prev,
        ...patch,
        updatedAt: new Date().toISOString(),
      };
      if (isSupabaseConfigured && supabase) {
        runInBackground(
          supabase.from('app_settings').upsert({
            id: 'global',
            app_name: next.appName,
            logo_url: next.logoUrl,
            app_icon_url: next.appIconUrl ?? null,
            app_icon_bg_color: next.appIconBgColor ?? '#e85d2a',
            splash_image_url: next.splashImageUrl ?? null,
            splash_bg_color: next.splashBgColor ?? '#111827',
            splash_tagline: next.splashTagline ?? 'Descubrí, comé y ahorrá',
            pwa_theme_color: next.pwaThemeColor ?? '#e85d2a',
            updated_at: next.updatedAt,
          })
        );
      }
      return next;
    });
  }, []);

  const updateNotificationConfig = useCallback((patch: Partial<SmartNotificationAdminConfig>) => {
    setNotificationConfig((prev) => {
      const next = mergeAdminNotificationConfig({ ...prev, ...patch });
      if (isSupabaseConfigured && supabase) {
        runInBackground(
          supabase
            .from('app_settings')
            .update({
              smart_notifications_config: next,
              updated_at: new Date().toISOString(),
            })
            .eq('id', 'global')
        );
      }
      return next;
    });
  }, []);

  const updateRestaurant = useCallback((id: string, patch: Partial<Restaurant>) => {
    setRestaurants((prev) =>
      prev.map((r) => {
        if (r.id !== id) return r;
        const next = { ...r, ...patch };
        if (isSupabaseConfigured && supabase) {
          runInBackground(supabase.from('restaurants').upsert(mapRestaurantToRow(next)));
        }
        return next;
      })
    );
  }, []);

  const addRestaurant = useCallback(
    (
      restaurant: Restaurant,
      planTier: RestaurantStatusMeta['planTier'] = 'Pro',
      approvalStatus: RestaurantStatusMeta['approvalStatus'] = 'approved',
      ownerId?: string
    ) => {
      const withOwner: Restaurant = ownerId ? { ...restaurant, ownerId } : restaurant;
      const meta: RestaurantStatusMeta = {
        restaurantId: withOwner.id,
        approvalStatus,
        planTier,
        featuredManually: false,
        monthlyViews: 0,
        monthlyClicks: 0,
        monthlyMenuOpens: 0,
        monthlyDirections: 0,
        monthlyFavorites: 0,
        conversionRate: 0,
      };
      setRestaurants((prev) => [withOwner, ...prev]);
      setRestaurantMeta((prev) => ({ ...prev, [withOwner.id]: meta }));

      if (isSupabaseConfigured && supabase) {
        runInBackground(
          supabase
            .from('restaurants')
            .upsert(mapRestaurantToRow(withOwner))
            .then(() => supabase?.from('restaurant_meta').upsert(mapMetaToRow(meta)))
        );
      }
    },
    []
  );

  const claimRestaurantOwnership = useCallback(
    (restaurantId: string, ownerId: string) => {
      let claimed: Restaurant | null = null;
      setRestaurants((prev) =>
        prev.map((r) => {
          if (r.id !== restaurantId) return r;
          claimed = { ...r, ownerId };
          return claimed;
        })
      );

      if (isSupabaseConfigured && supabase && claimed) {
        const targetRestaurant: Restaurant = claimed;
        const meta: RestaurantStatusMeta = restaurantMeta[restaurantId] ?? {
          restaurantId,
          approvalStatus: 'approved',
          planTier: 'Pro',
          featuredManually: false,
          monthlyViews: 0,
          monthlyClicks: 0,
          monthlyMenuOpens: 0,
          monthlyDirections: 0,
          monthlyFavorites: 0,
          conversionRate: 0,
        };
        runInBackground(
          supabase
            .from('restaurants')
            .upsert(mapRestaurantToRow(targetRestaurant))
            .then(() => supabase?.from('restaurant_meta').upsert(mapMetaToRow(meta)))
        );
      }
    },
    [restaurantMeta]
  );

  const deleteRestaurant = useCallback((id: string) => {
    setRestaurants((prev) => prev.filter((r) => r.id !== id));
    setCampaigns((prev) => prev.filter((c) => c.restaurantId !== id));
    if (isSupabaseConfigured && supabase) {
      runInBackground(supabase.from('restaurants').delete().eq('id', id));
    }
  }, []);

  const updateRestaurantMeta = useCallback(
    (id: string, patch: Partial<RestaurantStatusMeta>) => {
      setRestaurantMeta((prev) => {
        const existing = prev[id] ?? {
          restaurantId: id,
          approvalStatus: 'approved' as const,
          planTier: 'Starter' as const,
          featuredManually: false,
          monthlyViews: 0,
          monthlyClicks: 0,
          monthlyMenuOpens: 0,
          monthlyDirections: 0,
          monthlyFavorites: 0,
          conversionRate: 0,
        };
        const next = { ...existing, ...patch };
        if (isSupabaseConfigured && supabase) {
          runInBackground(supabase.from('restaurant_meta').upsert(mapMetaToRow(next)));
        }
        return { ...prev, [id]: next };
      });
    },
    []
  );

  const addDish = useCallback((restaurantId: string, dish: MenuDish) => {
    setRestaurants((prev) =>
      prev.map((r) => {
        if (r.id !== restaurantId) return r;
        const next = { ...r, featuredDishes: [dish, ...r.featuredDishes] };
        if (isSupabaseConfigured && supabase) {
          runInBackground(
            supabase
              .from('restaurants')
              .update({ featured_dishes: next.featuredDishes, updated_at: new Date().toISOString() })
              .eq('id', restaurantId)
          );
        }
        return next;
      })
    );
  }, []);

  const updateDish = useCallback(
    (restaurantId: string, dishId: string, patch: Partial<MenuDish>) => {
      setRestaurants((prev) =>
        prev.map((r) => {
          if (r.id !== restaurantId) return r;
          const featuredDishes = r.featuredDishes.map((d) =>
            d.id === dishId ? { ...d, ...patch } : d
          );
          if (isSupabaseConfigured && supabase) {
            runInBackground(
              supabase
                .from('restaurants')
                .update({ featured_dishes: featuredDishes, updated_at: new Date().toISOString() })
                .eq('id', restaurantId)
            );
          }
          return { ...r, featuredDishes };
        })
      );
    },
    []
  );

  const deleteDish = useCallback((restaurantId: string, dishId: string) => {
    setRestaurants((prev) =>
      prev.map((r) => {
        if (r.id !== restaurantId) return r;
        const featuredDishes = r.featuredDishes.filter((d) => d.id !== dishId);
        if (isSupabaseConfigured && supabase) {
          runInBackground(
            supabase
              .from('restaurants')
              .update({ featured_dishes: featuredDishes, updated_at: new Date().toISOString() })
              .eq('id', restaurantId)
          );
        }
        return { ...r, featuredDishes };
      })
    );
  }, []);

  const createCampaign = useCallback((campaign: AdCampaign) => {
    setCampaigns((prev) => [campaign, ...prev]);
    if (isSupabaseConfigured && supabase) {
      runInBackground(supabase.from('ad_campaigns').upsert(mapCampaignToRow(campaign)));
    }
  }, []);

  const updateCampaignStatus = useCallback((campaignId: string, status: AdStatus) => {
    setCampaigns((prev) => prev.map((c) => (c.id === campaignId ? { ...c, status } : c)));
    if (isSupabaseConfigured && supabase) {
      runInBackground(supabase.from('ad_campaigns').update({ status }).eq('id', campaignId));
    }
  }, []);

  const boostCampaignBudget = useCallback((campaignId: string, extraDailyUYU: number) => {
    setCampaigns((prev) =>
      prev.map((c) => {
        if (c.id !== campaignId) return c;
        const dailyBudgetUYU = c.dailyBudgetUYU + extraDailyUYU;
        const totalBudgetUYU = dailyBudgetUYU * c.durationDays;
        if (isSupabaseConfigured && supabase) {
          runInBackground(
            supabase
              .from('ad_campaigns')
              .update({ daily_budget_uyu: dailyBudgetUYU, total_budget_uyu: totalBudgetUYU })
              .eq('id', campaignId)
          );
        }
        return {
          ...c,
          dailyBudgetUYU,
          totalBudgetUYU,
        };
      })
    );
  }, []);

  const deleteCampaign = useCallback((campaignId: string) => {
    setCampaigns((prev) => prev.filter((c) => c.id !== campaignId));
    if (isSupabaseConfigured && supabase) {
      runInBackground(supabase.from('ad_campaigns').delete().eq('id', campaignId));
    }
  }, []);

  const addReview = useCallback((review: RestaurantReview) => {
    setReviews((prev) => {
      const next = [review, ...prev];
      const forRestaurant = next.filter((r) => r.restaurantId === review.restaurantId);
      if (forRestaurant.length > 0) {
        const avg =
          Math.round(
            (forRestaurant.reduce((acc, item) => acc + item.rating, 0) / forRestaurant.length) * 10
          ) / 10;
        setRestaurants((prevR) =>
          prevR.map((r) =>
            r.id === review.restaurantId
              ? { ...r, rating: avg, reviewCount: forRestaurant.length }
              : r
          )
        );
      }
      return next;
    });

    if (isSupabaseConfigured && supabase) {
      runInBackground(supabase.from('restaurant_reviews').insert(mapReviewToRow(review)));
    }
  }, []);

  const toggleReviewLike = useCallback((reviewId: string, liked: boolean) => {
    const delta = liked ? 1 : -1;
    setReviews((prev) =>
      prev.map((r) =>
        r.id === reviewId ? { ...r, likesCount: Math.max(0, (r.likesCount ?? 0) + delta) } : r
      )
    );
    if (isSupabaseConfigured && supabase) {
      runInBackground(
        supabase.rpc('toggle_review_like', {
          p_review_id: reviewId,
          p_delta: delta,
        })
      );
    }
  }, []);

  const replyToReview = useCallback((reviewId: string, reply: string) => {
    setReviews((prev) => prev.map((r) => (r.id === reviewId ? { ...r, reply } : r)));
    if (isSupabaseConfigured && supabase) {
      runInBackground(supabase.from('restaurant_reviews').update({ reply }).eq('id', reviewId));
    }
  }, []);

  return {
    restaurants,
    restaurantMeta,
    campaigns,
    reviews,
    metricEvents,
    onlineUsersCount,
    branding,
    notificationConfig,
    syncStatus,
    activeAdsByRestaurantId,
    refreshFromDatabase,
    updateBranding,
    updateNotificationConfig,
    updateRestaurant,
    addRestaurant,
    claimRestaurantOwnership,
    deleteRestaurant,
    updateRestaurantMeta,
    addDish,
    updateDish,
    deleteDish,
    createCampaign,
    updateCampaignStatus,
    boostCampaignBudget,
    deleteCampaign,
    addReview,
    toggleReviewLike,
    replyToReview,
  };
}
