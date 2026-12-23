import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { isSupabaseConfigured, supabase } from '../lib/supabase';
import type { Restaurant, UserLocation } from '../types/restaurant';
import type {
  AppBranding,
  NeighborhoodName,
  RestaurantReview,
  SmartNotification,
  SmartNotificationAdminConfig,
  SmartNotificationPrefs,
} from '../types/management';
import {
  DEFAULT_ADMIN_NOTIFICATION_CONFIG,
  DEFAULT_NOTIFICATION_PREFS,
  buildSmartContextualNotifications,
  dispatchNativeNotification,
  isQuietHoursNow,
} from '../utils/smartNotifications';

const PREFS_KEY = 'mvd_mesa_smart_notif_prefs_v1';
const READ_IDS_KEY = 'mvd_mesa_smart_notif_read_v1';
const DEVICE_ID_KEY = 'mvd_mesa_device_id_v1';

function getOrCreateDeviceId(): string {
  try {
    const existing = localStorage.getItem(DEVICE_ID_KEY);
    if (existing) return existing;
    const generated =
      typeof crypto !== 'undefined' && 'randomUUID' in crypto
        ? crypto.randomUUID()
        : `dev-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
    localStorage.setItem(DEVICE_ID_KEY, generated);
    return generated;
  } catch {
    return `dev-${Date.now()}`;
  }
}

function loadPrefs(): SmartNotificationPrefs {
  try {
    const raw = localStorage.getItem(PREFS_KEY);
    if (!raw) return DEFAULT_NOTIFICATION_PREFS;
    return { ...DEFAULT_NOTIFICATION_PREFS, ...(JSON.parse(raw) as Partial<SmartNotificationPrefs>) };
  } catch {
    return DEFAULT_NOTIFICATION_PREFS;
  }
}

function loadReadIds(): string[] {
  try {
    const raw = localStorage.getItem(READ_IDS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed.filter((x): x is string => typeof x === 'string') : [];
  } catch {
    return [];
  }
}

function mapNotificationFromRow(row: Record<string, unknown>): SmartNotification {
  const restaurantId = (row.restaurant_id as string | null) ?? undefined;
  const eventId = (row.event_id as string | null) ?? undefined;
  const rawScope = row.scope as SmartNotification['scope'] | null | undefined;
  const inferredScope: SmartNotification['scope'] =
    rawScope ?? (eventId ? 'nightlife' : restaurantId ? 'restaurant' : 'platform');

  return {
    id: String(row.id),
    title: String(row.title ?? ''),
    body: String(row.body ?? ''),
    type: (row.type as SmartNotification['type']) ?? 'promo',
    scope: inferredScope,
    restaurantId,
    eventId,
    targetNeighborhood: (row.target_neighborhood as NeighborhoodName | 'Todos') ?? 'Todos',
    actionType: (row.action_type as SmartNotification['actionType']) ?? 'open_menu',
    badgeLabel: (row.badge_label as string | null) ?? undefined,
    imageUrl: (row.image_url as string | null) ?? undefined,
    createdBy: (row.created_by as string | null) ?? undefined,
    createdAt: String(row.created_at ?? new Date().toISOString()),
    isContextual: false,
    isPaused: Boolean(row.is_paused ?? false),
  };
}

interface UseSmartNotificationsParams {
  restaurants: Restaurant[];
  reviews: RestaurantReview[];
  favoriteIds: Set<string>;
  userLocation: UserLocation | null;
  branding: AppBranding;
  adminConfig?: SmartNotificationAdminConfig;
  onIncomingToast?: (msg: string) => void;
}

export function useSmartNotifications({
  restaurants,
  reviews,
  favoriteIds,
  userLocation,
  branding,
  adminConfig = DEFAULT_ADMIN_NOTIFICATION_CONFIG,
  onIncomingToast,
}: UseSmartNotificationsParams) {
  const [broadcasts, setBroadcasts] = useState<SmartNotification[]>([]);
  const [prefs, setPrefs] = useState<SmartNotificationPrefs>(loadPrefs);
  const [readIds, setReadIds] = useState<string[]>(loadReadIds);
  const [permission, setPermission] = useState<NotificationPermission>(() =>
    typeof window !== 'undefined' && 'Notification' in window ? Notification.permission : 'default'
  );

  const prefsRef = useRef(prefs);
  const brandingRef = useRef(branding);
  const adminConfigRef = useRef(adminConfig);
  const toastRef = useRef(onIncomingToast);

  useEffect(() => {
    prefsRef.current = prefs;
    brandingRef.current = branding;
    adminConfigRef.current = adminConfig;
    toastRef.current = onIncomingToast;
  }, [prefs, branding, adminConfig, onIncomingToast]);

  // Sincronizar preferencias en localStorage + tabla notification_subscriptions de Supabase
  const syncSubscriptionToCloud = useCallback(
    (nextPrefs: SmartNotificationPrefs, permState: NotificationPermission) => {
      if (!isSupabaseConfigured || !supabase) return;
      const deviceId = getOrCreateDeviceId();
      Promise.resolve(
        supabase.from('notification_subscriptions').upsert({
          device_id: deviceId,
          permission_state: permState,
          prefs: nextPrefs,
          preferred_neighborhood: nextPrefs.preferredNeighborhood,
          updated_at: new Date().toISOString(),
        })
      ).catch(() => {
        // ignore network errors
      });
    },
    []
  );

  // Cargar broadcasts reales y suscribirse a Supabase Realtime para entregas y pausas instantáneas
  useEffect(() => {
    if (!isSupabaseConfigured || !supabase) return;

    let cancelled = false;
    supabase
      .from('smart_notifications')
      .select('*')
      .order('created_at', { ascending: false })
      .limit(40)
      .then(({ data }) => {
        if (!cancelled && data) {
          setBroadcasts(data.map((row) => mapNotificationFromRow(row as Record<string, unknown>)));
        }
      });

    const channel = supabase
      .channel('mvd-mesa-smart-notifications')
      .on(
        'postgres_changes',
        { event: 'INSERT', schema: 'public', table: 'smart_notifications' },
        (payload) => {
          if (!payload.new || typeof payload.new !== 'object') return;
          const incoming = mapNotificationFromRow(payload.new as Record<string, unknown>);
          setBroadcasts((prev) =>
            prev.some((n) => n.id === incoming.id) ? prev : [incoming, ...prev].slice(0, 40)
          );

          const currentPrefs = prefsRef.current;
          const currentConfig = adminConfigRef.current;
          if (currentConfig.globallyPaused || !currentConfig.enableLiveBroadcasts || incoming.isPaused) {
            return;
          }

          const matchesNeighborhood =
            currentPrefs.preferredNeighborhood === 'Todos' ||
            incoming.targetNeighborhood === 'Todos' ||
            incoming.targetNeighborhood === currentPrefs.preferredNeighborhood;

          if (
            currentPrefs.enabled &&
            matchesNeighborhood &&
            !isQuietHoursNow(currentPrefs, currentConfig)
          ) {
            toastRef.current?.(`🔔 ${incoming.title}`);
            if (currentConfig.enableNativeBrowserPush) {
              void dispatchNativeNotification(incoming, brandingRef.current);
            }
          }
        }
      )
      .on(
        'postgres_changes',
        { event: 'UPDATE', schema: 'public', table: 'smart_notifications' },
        (payload) => {
          if (!payload.new || typeof payload.new !== 'object') return;
          const updated = mapNotificationFromRow(payload.new as Record<string, unknown>);
          setBroadcasts((prev) => prev.map((n) => (n.id === updated.id ? updated : n)));
        }
      )
      .on(
        'postgres_changes',
        { event: 'DELETE', schema: 'public', table: 'smart_notifications' },
        (payload) => {
          if (!payload.old || typeof payload.old !== 'object') return;
          const oldId = String((payload.old as Record<string, unknown>).id);
          setBroadcasts((prev) => prev.filter((n) => n.id !== oldId));
        }
      )
      .subscribe();

    return () => {
      cancelled = true;
      supabase?.removeChannel(channel);
    };
  }, []);

  const updatePrefs = useCallback(
    (patch: Partial<SmartNotificationPrefs>) => {
      setPrefs((prev) => {
        const next = { ...prev, ...patch };
        try {
          localStorage.setItem(PREFS_KEY, JSON.stringify(next));
        } catch {
          // ignore
        }
        syncSubscriptionToCloud(next, permission);
        return next;
      });
    },
    [permission, syncSubscriptionToCloud]
  );

  const requestBrowserPermission = useCallback(async (): Promise<NotificationPermission> => {
    // En Android APK / WebView o navegadores sin Web Notification API, activar alertas en vivo dentro de la app
    if (typeof window === 'undefined' || !('Notification' in window)) {
      setPermission('granted');
      updatePrefs({ enabled: true });
      syncSubscriptionToCloud({ ...prefsRef.current, enabled: true }, 'granted');
      return 'granted';
    }
    try {
      const nextPerm = await Notification.requestPermission();
      setPermission(nextPerm);
      if (nextPerm === 'granted') {
        updatePrefs({ enabled: true });
        syncSubscriptionToCloud({ ...prefsRef.current, enabled: true }, nextPerm);
      }
      return nextPerm;
    } catch {
      setPermission('granted');
      updatePrefs({ enabled: true });
      return 'granted';
    }
  }, [syncSubscriptionToCloud, updatePrefs]);

  const sendTestNotification = useCallback(async (): Promise<boolean> => {
    const cfg = adminConfigRef.current;
    const sample: SmartNotification = {
      id: `test-${Date.now()}`,
      title: cfg.testTitle.replace('{appName}', branding.appName),
      body: cfg.testBody,
      type: 'system',
      scope: 'platform',
      targetNeighborhood: 'Todos',
      actionType: 'open_map',
      badgeLabel: 'PRUEBA',
      createdAt: new Date().toISOString(),
    };
    const sentNative = cfg.enableNativeBrowserPush
      ? await dispatchNativeNotification(sample, branding)
      : false;
    if (!sentNative) {
      toastRef.current?.(`🔔 ${sample.title}`);
    }
    return true;
  }, [branding]);

  const sendBroadcast = useCallback(
    async (
      input: Omit<SmartNotification, 'id' | 'createdAt' | 'isContextual'>,
      createdBy?: string
    ): Promise<SmartNotification> => {
      const resolvedScope: SmartNotification['scope'] =
        input.scope ??
        (input.eventId ? 'nightlife' : input.restaurantId ? 'restaurant' : 'platform');

      const created: SmartNotification = {
        ...input,
        scope: resolvedScope,
        id: `notif-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        createdBy,
        createdAt: new Date().toISOString(),
        isContextual: false,
        isPaused: Boolean(input.isPaused ?? false),
      };

      setBroadcasts((prev) => [created, ...prev].slice(0, 40));

      if (isSupabaseConfigured && supabase) {
        const { error } = await supabase.from('smart_notifications').insert({
          id: created.id,
          title: created.title,
          body: created.body,
          type: created.type,
          scope: resolvedScope,
          restaurant_id: created.restaurantId ?? null,
          event_id: created.eventId ?? null,
          target_neighborhood: created.targetNeighborhood,
          action_type: created.actionType,
          badge_label: created.badgeLabel ?? null,
          image_url: created.imageUrl ?? null,
          created_by: created.createdBy ?? null,
          created_at: created.createdAt,
          is_paused: created.isPaused ?? false,
        });
        if (error) {
          console.warn('[SmartNotifications] Error al publicar alerta:', error.message);
        }
      }

      return created;
    },
    []
  );

  const toggleBroadcastPaused = useCallback((id: string, paused: boolean) => {
    setBroadcasts((prev) => prev.map((n) => (n.id === id ? { ...n, isPaused: paused } : n)));
    if (isSupabaseConfigured && supabase) {
      Promise.resolve(
        supabase.from('smart_notifications').update({ is_paused: paused }).eq('id', id)
      ).catch(() => {});
    }
  }, []);

  const deleteBroadcast = useCallback((id: string) => {
    setBroadcasts((prev) => prev.filter((n) => n.id !== id));
    if (isSupabaseConfigured && supabase) {
      Promise.resolve(supabase.from('smart_notifications').delete().eq('id', id)).catch(() => {});
    }
  }, []);

  const contextualNotifications = useMemo(
    () =>
      buildSmartContextualNotifications({
        restaurants,
        reviews,
        favoriteIds,
        userLocation,
        prefs,
        adminConfig,
      }),
    [restaurants, reviews, favoriteIds, userLocation, prefs, adminConfig]
  );

  const filteredBroadcasts = useMemo(() => {
    if (adminConfig.globallyPaused || !adminConfig.enableLiveBroadcasts) return [];
    const active = broadcasts.filter((b) => !b.isPaused);
    if (prefs.preferredNeighborhood === 'Todos') return active;
    return active.filter(
      (b) =>
        b.targetNeighborhood === 'Todos' ||
        b.targetNeighborhood === prefs.preferredNeighborhood
    );
  }, [broadcasts, prefs.preferredNeighborhood, adminConfig.globallyPaused, adminConfig.enableLiveBroadcasts]);

  const allNotifications = useMemo(
    () => [...filteredBroadcasts, ...contextualNotifications],
    [filteredBroadcasts, contextualNotifications]
  );

  const readSet = useMemo(() => new Set(readIds), [readIds]);

  const unreadCount = useMemo(
    () => allNotifications.filter((n) => !readSet.has(n.id)).length,
    [allNotifications, readSet]
  );

  const markAsRead = useCallback((id: string) => {
    setReadIds((prev) => {
      if (prev.includes(id)) return prev;
      const next = [...prev, id].slice(-200);
      try {
        localStorage.setItem(READ_IDS_KEY, JSON.stringify(next));
      } catch {
        // ignore
      }
      return next;
    });
  }, []);

  const markAllAsRead = useCallback(() => {
    const ids = allNotifications.map((n) => n.id);
    setReadIds((prev) => {
      const merged = Array.from(new Set([...prev, ...ids])).slice(-200);
      try {
        localStorage.setItem(READ_IDS_KEY, JSON.stringify(merged));
      } catch {
        // ignore
      }
      return merged;
    });
  }, [allNotifications]);

  return {
    notifications: allNotifications,
    broadcasts,
    unreadCount,
    readSet,
    prefs,
    permission,
    updatePrefs,
    requestBrowserPermission,
    sendTestNotification,
    sendBroadcast,
    toggleBroadcastPaused,
    deleteBroadcast,
    markAsRead,
    markAllAsRead,
  };
}
