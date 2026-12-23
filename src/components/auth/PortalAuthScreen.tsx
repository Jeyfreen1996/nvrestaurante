import { useState } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  Download,
  ExternalLink,
  Lock,
  Mail,
  Moon,
  PlusCircle,
  Store,
  Sun,
} from 'lucide-react';
import { BrandMark } from '../BrandMark';
import { supabaseConfigStatus } from '../../lib/supabase';
import type { MapTheme } from '../../types/restaurant';
import type { AppBranding, AuthRole, PortalUserProfile } from '../../types/management';

interface PortalAuthScreenProps {
  branding: AppBranding;
  theme: MapTheme;
  isSupabaseConfigured: boolean;
  currentProfile: PortalUserProfile | null;
  mainAppUrl: string;
  canInstallPwa?: boolean;
  onToggleTheme: () => void;
  onOpenSelfRegister: () => void;
  onInstallPwa?: () => void;
  onSignIn: (
    email: string,
    password: string,
    expectedRole: AuthRole
  ) => Promise<{ ok: boolean; error?: string }>;
  onSignUp: (
    email: string,
    password: string,
    role: AuthRole,
    fullName?: string
  ) => Promise<{ ok: boolean; error?: string; needsEmailConfirmation?: boolean }>;
  onSignOut: () => Promise<void>;
}

export function PortalAuthScreen({
  branding,
  theme,
  isSupabaseConfigured,
  currentProfile,
  mainAppUrl,
  canInstallPwa = false,
  onToggleTheme,
  onOpenSelfRegister,
  onInstallPwa,
  onSignIn,
  onSignUp,
  onSignOut,
}: PortalAuthScreenProps) {
  const [mode, setMode] = useState<'login' | 'register'>('login');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [fullName, setFullName] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  const wrongRoleLoggedIn =
    Boolean(currentProfile) &&
    currentProfile?.role !== 'restaurant' &&
    currentProfile?.role !== 'admin';

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!isSupabaseConfigured) return;

    setErrorMsg(null);
    setSuccessMsg(null);
    setSubmitting(true);

    try {
      if (mode === 'login') {
        const res = await onSignIn(email, password, 'restaurant');
        if (!res.ok) {
          setErrorMsg(res.error || 'Credenciales inválidas.');
        }
      } else {
        const res = await onSignUp(email, password, 'restaurant', fullName);
        if (!res.ok) {
          setErrorMsg(res.error || 'No se pudo crear la cuenta.');
        } else if (res.needsEmailConfirmation) {
          setSuccessMsg(
            'Cuenta creada. Confirmá tu correo electrónico para poder iniciar sesión.'
          );
          setMode('login');
        }
      }
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="auth-portal-shell">
      <div className="auth-portal-topbar">
        <a
          href={mainAppUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="btn-sm"
          style={{ textDecoration: 'none' }}
        >
          <ExternalLink size={14} />
          <span>Mapa {branding.appName}</span>
        </a>

        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          {canInstallPwa && onInstallPwa && (
            <button type="button" className="btn-sm" onClick={onInstallPwa}>
              <Download size={14} />
              <span>Instalar App</span>
            </button>
          )}

          <button
            type="button"
            className="btn-sm"
            onClick={onToggleTheme}
            aria-label="Cambiar tema claro u oscuro"
          >
            {theme === 'light' ? <Moon size={15} /> : <Sun size={15} />}
            <span>{theme === 'light' ? 'Oscuro' : 'Claro'}</span>
          </button>
        </div>
      </div>

      <main className="auth-portal-card" aria-labelledby="auth-portal-title">
        <div className="auth-portal-brand">
          <span
            className="brand-mark-pill auth-brand-mark"
            style={{ background: 'transparent', padding: 0 }}
          >
            <BrandMark branding={branding} size={40} />
          </span>
          <div>
            <span className="auth-app-name">{branding.appName}</span>
            <span className="auth-portal-badge">
              <Store size={12} /> Portal Restaurantes · En Vivo
            </span>
          </div>
        </div>

        <h1 id="auth-portal-title" className="auth-portal-title">
          {mode === 'login' ? 'Ingresá a tu restaurante' : 'Creá tu cuenta de restaurante'}
        </h1>

        <p className="auth-portal-sub">
          Administrá tu menú, precios, horarios por día, promociones, anuncios y reseñas. Todo se
          sincroniza al instante con el mapa principal de <strong>{branding.appName}</strong>.
        </p>

        {!isSupabaseConfigured && (
          <div className="auth-alert is-error" role="alert">
            <AlertCircle size={15} style={{ flexShrink: 0 }} />
            <span>
              Acceso bloqueado: faltan variables en el build actual (
              <code>VITE_SUPABASE_URL</code>: {supabaseConfigStatus.hasValidUrl ? 'OK' : 'Falta'} ·{' '}
              <code>VITE_SUPABASE_ANON_KEY</code>: {supabaseConfigStatus.hasValidKey ? 'OK' : 'Falta'}).
              Si acabás de guardarlas en Vercel, tocá <strong>Redeploy</strong> (sin caché) para
              que se incluyan en la compilación.
            </span>
          </div>
        )}

        {wrongRoleLoggedIn && (
          <div className="auth-alert is-error">
            <AlertCircle size={15} style={{ flexShrink: 0 }} />
            <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
              <span>
                Sesión actual: <strong>{currentProfile?.email}</strong> ({currentProfile?.role}).
                Esta aplicación es exclusiva para cuentas de Restaurantes.
              </span>
              <button
                type="button"
                className="btn-sm"
                onClick={() => void onSignOut()}
                style={{ alignSelf: 'flex-start' }}
              >
                Cerrar sesión actual
              </button>
            </div>
          </div>
        )}

        {errorMsg && (
          <div className="auth-alert is-error" role="alert">
            <AlertCircle size={15} style={{ flexShrink: 0 }} />
            <span>{errorMsg}</span>
          </div>
        )}

        {successMsg && (
          <div className="auth-alert is-success" role="status">
            <CheckCircle2 size={15} style={{ flexShrink: 0 }} />
            <span>{successMsg}</span>
          </div>
        )}

        <form className="auth-portal-form" onSubmit={handleSubmit}>
          {mode === 'register' && (
            <label className="auth-field">
              <span>Nombre del responsable</span>
              <input
                type="text"
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                placeholder="Ej. Lucía Fernández"
                disabled={!isSupabaseConfigured}
                required
              />
            </label>
          )}

          <label className="auth-field">
            <span>Email</span>
            <div className="auth-input-wrap">
              <Mail size={15} />
              <input
                id="auth-email-input"
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="equipo@turestaurante.uy"
                autoComplete="email"
                disabled={!isSupabaseConfigured}
                required
              />
            </div>
          </label>

          <label className="auth-field">
            <span>Contraseña</span>
            <div className="auth-input-wrap">
              <Lock size={15} />
              <input
                id="auth-password-input"
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                autoComplete={mode === 'login' ? 'current-password' : 'new-password'}
                minLength={6}
                disabled={!isSupabaseConfigured}
                required
              />
            </div>
          </label>

          <button
            id="auth-submit-btn"
            type="submit"
            className="btn-primary-action"
            disabled={!isSupabaseConfigured || submitting}
            style={{ width: '100%', height: 44, marginTop: 4 }}
          >
            {submitting
              ? 'Verificando...'
              : mode === 'login'
                ? 'Ingresar al Portal'
                : 'Crear cuenta'}
          </button>
        </form>

        <div
          style={{
            marginTop: 14,
            paddingTop: 14,
            borderTop: '1px solid var(--border-subtle)',
            display: 'flex',
            flexDirection: 'column',
            gap: 10,
          }}
        >
          <button
            id="auth-self-register-restaurant-btn"
            type="button"
            className="btn-sm"
            style={{
              width: '100%',
              height: 42,
              justifyContent: 'center',
              fontWeight: 700,
              borderColor: 'rgba(16, 185, 129, 0.35)',
              color: 'var(--status-open)',
            }}
            onClick={onOpenSelfRegister}
          >
            <PlusCircle size={15} />
            <span>¿Nuevo local? Registralo gratis en el mapa</span>
          </button>

          <div className="auth-portal-footer" style={{ marginTop: 0, paddingTop: 0, borderTop: 'none' }}>
            {mode === 'login' ? (
              <button
                type="button"
                className="auth-switch-link"
                onClick={() => {
                  setErrorMsg(null);
                  setMode('register');
                }}
              >
                ¿Solo querés crear cuenta? <strong>Registrate acá</strong>
              </button>
            ) : (
              <button
                type="button"
                className="auth-switch-link"
                onClick={() => {
                  setErrorMsg(null);
                  setMode('login');
                }}
              >
                ¿Ya tenés cuenta? <strong>Iniciá sesión</strong>
              </button>
            )}
          </div>
        </div>
      </main>
    </div>
  );
}
