import { createClient } from '@supabase/supabase-js';

function cleanEnv(value: unknown): string {
  if (typeof value !== 'string') return '';
  return value.trim().replace(/^["']|["']$/g, '').trim();
}

const env = import.meta.env as Record<string, unknown>;

const supabaseUrl = cleanEnv(env.VITE_SUPABASE_URL ?? env.NEXT_PUBLIC_SUPABASE_URL);
const supabaseAnonKey = cleanEnv(
  env.VITE_SUPABASE_ANON_KEY ??
    env.VITE_SUPABASE_PUBLISHABLE_KEY ??
    env.NEXT_PUBLIC_SUPABASE_ANON_KEY ??
    env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY
);

const hasValidUrl =
  Boolean(supabaseUrl) &&
  supabaseUrl.startsWith('http') &&
  !supabaseUrl.includes('tu-proyecto');
const hasValidKey = Boolean(supabaseAnonKey) && !supabaseAnonKey.includes('tu_supabase');

export const supabaseConfigStatus = {
  hasValidUrl,
  hasValidKey,
};

export const isSupabaseConfigured = hasValidUrl && hasValidKey;

export const supabase = isSupabaseConfigured
  ? createClient(supabaseUrl, supabaseAnonKey, {
      auth: {
        persistSession: true,
        autoRefreshToken: true,
        detectSessionInUrl: true,
      },
      realtime: {
        params: {
          eventsPerSecond: 10,
        },
      },
    })
  : null;
