import { useCallback, useEffect, useState } from 'react';
import { isSupabaseConfigured, supabase } from '../lib/supabase';
import type { AuthRole, PortalUserProfile } from '../types/management';

interface AuthActionResult {
  ok: boolean;
  userId?: string;
  error?: string;
  needsEmailConfirmation?: boolean;
}

export function useSupabaseAuth() {
  const [profile, setProfile] = useState<PortalUserProfile | null>(null);
  const [loading, setLoading] = useState<boolean>(isSupabaseConfigured);

  const loadSupabaseProfile = useCallback(
    async (userId: string, fallbackEmail: string): Promise<PortalUserProfile | null> => {
      if (!supabase) return null;

      const { data, error } = await supabase
        .from('profiles')
        .select('id, email, role, full_name, restaurant_id')
        .eq('id', userId)
        .maybeSingle();

      if (error || !data) {
        setProfile(null);
        return null;
      }

      const resolvedRole: AuthRole = data.role === 'admin' ? 'admin' : 'restaurant';
      const next: PortalUserProfile = {
        id: data.id,
        email: data.email || fallbackEmail,
        role: resolvedRole,
        fullName: data.full_name || undefined,
        restaurantId: data.restaurant_id || undefined,
      };
      setProfile(next);
      return next;
    },
    []
  );

  useEffect(() => {
    if (!isSupabaseConfigured || !supabase) {
      setProfile(null);
      setLoading(false);
      return;
    }

    let mounted = true;

    supabase.auth.getSession().then(({ data }) => {
      if (!mounted) return;
      const user = data.session?.user;
      if (user) {
        loadSupabaseProfile(user.id, user.email ?? '').finally(() => {
          if (mounted) setLoading(false);
        });
      } else {
        setProfile(null);
        setLoading(false);
      }
    });

    const { data: sub } = supabase.auth.onAuthStateChange((_event, session) => {
      if (!mounted) return;
      const user = session?.user;
      if (user) {
        loadSupabaseProfile(user.id, user.email ?? '');
      } else {
        setProfile(null);
      }
    });

    return () => {
      mounted = false;
      sub.subscription.unsubscribe();
    };
  }, [loadSupabaseProfile]);

  const signIn = useCallback(
    async (email: string, password: string, expectedRole: AuthRole): Promise<AuthActionResult> => {
      if (!isSupabaseConfigured || !supabase) {
        return {
          ok: false,
          error:
            'Autenticación bloqueada: configurá VITE_SUPABASE_URL y VITE_SUPABASE_ANON_KEY para habilitar el acceso seguro.',
        };
      }

      const cleanEmail = email.trim().toLowerCase();
      if (!cleanEmail || !password) {
        return { ok: false, error: 'Ingresá tu email y contraseña.' };
      }

      const { data, error } = await supabase.auth.signInWithPassword({
        email: cleanEmail,
        password,
      });

      if (error) {
        return { ok: false, error: error.message };
      }

      const user = data.user;
      if (!user) {
        return { ok: false, error: 'No se pudo verificar la cuenta.' };
      }

      const loaded = await loadSupabaseProfile(user.id, user.email ?? cleanEmail);
      if (!loaded) {
        await supabase.auth.signOut();
        setProfile(null);
        return {
          ok: false,
          error: 'Tu cuenta no tiene un perfil activo en la base de datos.',
        };
      }

      if (expectedRole === 'admin' && loaded.role !== 'admin') {
        await supabase.auth.signOut();
        setProfile(null);
        return {
          ok: false,
          error: 'Acceso denegado: esta cuenta no tiene permisos de Super Admin.',
        };
      }

      return { ok: true, userId: user.id };
    },
    [loadSupabaseProfile]
  );

  const signUp = useCallback(
    async (
      email: string,
      password: string,
      role: AuthRole,
      fullName?: string,
      restaurantId?: string
    ): Promise<AuthActionResult> => {
      if (!isSupabaseConfigured || !supabase) {
        return {
          ok: false,
          error:
            'Registro bloqueado: configurá VITE_SUPABASE_URL y VITE_SUPABASE_ANON_KEY para crear cuentas reales.',
        };
      }

      if (role === 'admin') {
        return {
          ok: false,
          error: 'Las cuentas de Super Admin solo pueden crearse desde Supabase.',
        };
      }

      const cleanEmail = email.trim().toLowerCase();
      if (!cleanEmail || password.length < 6) {
        return { ok: false, error: 'Usá un email válido y contraseña de al menos 6 caracteres.' };
      }

      const { data, error } = await supabase.auth.signUp({
        email: cleanEmail,
        password,
        options: {
          data: {
            role: 'restaurant',
            full_name: fullName?.trim() || null,
            restaurant_id: restaurantId || null,
          },
        },
      });

      if (error) {
        return { ok: false, error: error.message };
      }

      if (!data.session && data.user) {
        return {
          ok: true,
          userId: data.user.id,
          needsEmailConfirmation: true,
        };
      }

      if (data.user) {
        await loadSupabaseProfile(data.user.id, cleanEmail);
      }

      return { ok: true, userId: data.user?.id };
    },
    [loadSupabaseProfile]
  );

  const linkRestaurantToProfile = useCallback(async (userId: string, restaurantId: string) => {
    setProfile((prev) => (prev && prev.id === userId ? { ...prev, restaurantId } : prev));
    if (!isSupabaseConfigured || !supabase) return;
    await supabase.from('profiles').update({ restaurant_id: restaurantId }).eq('id', userId);
  }, []);

  const signOut = useCallback(async () => {
    if (isSupabaseConfigured && supabase) {
      await supabase.auth.signOut();
    }
    setProfile(null);
  }, []);

  return {
    profile,
    loading,
    isSupabaseConfigured,
    signIn,
    signUp,
    linkRestaurantToProfile,
    signOut,
  };
}
