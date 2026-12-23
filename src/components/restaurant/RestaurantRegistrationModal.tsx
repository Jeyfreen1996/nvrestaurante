import { useEffect, useState } from 'react';
import {
  AlertCircle,
  Check,
  CheckCircle2,
  ImagePlus,
  Lock,
  Mail,
  MapPin,
  Store,
  Upload,
  User,
  X,
} from 'lucide-react';
import {
  CUISINE_CATEGORIES,
  type CuisineCategory,
  type MapTheme,
  type PriceTier,
  type Restaurant,
} from '../../types/restaurant';
import type {
  AuthRole,
  NeighborhoodName,
  PortalUserProfile,
  RestaurantStatusMeta,
} from '../../types/management';
import { buildGeneratedLogoUri } from '../../data/brandLogos';
import { uploadAppAssetLogo } from '../../lib/supabaseSync';
import {
  SCHEDULE_PRESETS,
  computeScheduleStatus,
  weeklyToScheduleSlots,
  type DaySchedule,
} from '../../utils/schedule';
import { ExactLocationPicker } from '../map/ExactLocationPicker';
import { WeeklyScheduleEditor } from './WeeklyScheduleEditor';
import cafeCultoImg from '../../assets/images/cafe-culto.jpg';
import brasaSurImg from '../../assets/images/brasa-sur.jpg';
import kojiSushiImg from '../../assets/images/koji-sushi.jpg';
import fornoPizzaImg from '../../assets/images/forno-pizza.jpg';
import verdeVeganoImg from '../../assets/images/verde-vegano.jpg';
import smashBurgerImg from '../../assets/images/smash-burger.jpg';
import mareaMariscosImg from '../../assets/images/marea-mariscos.jpg';

import { MONTEVIDEO_NEIGHBORHOODS, NEIGHBORHOOD_COORDINATES } from '../../data/neighborhoods';

const NEIGHBORHOOD_DEFAULTS = NEIGHBORHOOD_COORDINATES;

const CATEGORY_DEFAULT_PHOTO: Record<CuisineCategory, string> = {
  Cafeterías: cafeCultoImg,
  Parrilla: brasaSurImg,
  Sushi: kojiSushiImg,
  Pizza: fornoPizzaImg,
  Vegano: verdeVeganoImg,
  Hamburguesas: smashBurgerImg,
  Mariscos: mareaMariscosImg,
};

interface AuthActionResult {
  ok: boolean;
  userId?: string;
  error?: string;
  needsEmailConfirmation?: boolean;
}

interface RestaurantRegistrationModalProps {
  mode: 'self_register' | 'admin_create';
  theme: MapTheme;
  currentUserProfile?: PortalUserProfile | null;
  isSupabaseConfigured?: boolean;
  onSignUp?: (
    email: string,
    password: string,
    role: AuthRole,
    fullName?: string,
    restaurantId?: string
  ) => Promise<AuthActionResult>;
  onSignIn?: (
    email: string,
    password: string,
    expectedRole: AuthRole
  ) => Promise<AuthActionResult>;
  onPendingEmailConfirmation?: (
    restaurant: Restaurant,
    email: string,
    options: {
      planTier: RestaurantStatusMeta['planTier'];
      approvalStatus: RestaurantStatusMeta['approvalStatus'];
    }
  ) => void;
  onGoToRestaurantLogin?: () => void;
  onClose: () => void;
  onSubmit: (
    restaurant: Restaurant,
    options: {
      planTier: RestaurantStatusMeta['planTier'];
      approvalStatus: RestaurantStatusMeta['approvalStatus'];
      openOwnerPortalAfter?: boolean;
      ownerId?: string;
    }
  ) => void;
}

export function RestaurantRegistrationModal({
  mode,
  theme,
  currentUserProfile,
  isSupabaseConfigured = false,
  onSignUp,
  onSignIn,
  onPendingEmailConfirmation,
  onGoToRestaurantLogin,
  onClose,
  onSubmit,
}: RestaurantRegistrationModalProps) {
  const needsOwnerAccount = mode === 'self_register' && !currentUserProfile;

  // Credenciales de acceso al Portal del Restaurante
  const [accountMode, setAccountMode] = useState<'signup' | 'signin'>('signup');
  const [ownerFullName, setOwnerFullName] = useState('');
  const [ownerEmail, setOwnerEmail] = useState('');
  const [ownerPassword, setOwnerPassword] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);
  const [confirmationSentEmail, setConfirmationSentEmail] = useState<string | null>(null);

  const [name, setName] = useState('');
  const [categories, setCategories] = useState<CuisineCategory[]>(['Cafeterías']);
  const primaryCategory = categories[0] ?? 'Cafeterías';
  const [neighborhood, setNeighborhood] = useState<NeighborhoodName>('Pocitos');
  const [address, setAddress] = useState('');
  const [phone, setPhone] = useState('+598 ');
  const [coordinates, setCoordinates] = useState<[number, number]>(NEIGHBORHOOD_DEFAULTS.Pocitos);
  const [priceTier, setPriceTier] = useState<PriceTier>('$$');
  const [averagePriceUYU, setAveragePriceUYU] = useState('680');
  const [weeklySchedule, setWeeklySchedule] = useState<DaySchedule[]>(() =>
    SCHEDULE_PRESETS[0].build()
  );
  const [tagline, setTagline] = useState('');
  const [description, setDescription] = useState('');
  const [brandColor, setBrandColor] = useState('#1E293B');
  const [customLogoUrl, setCustomLogoUrl] = useState<string>('');
  const [customCoverUrl, setCustomCoverUrl] = useState<string>('');
  const [firstDishName, setFirstDishName] = useState('');
  const [firstDishPrice, setFirstDishPrice] = useState('590');
  const [planTier, setPlanTier] = useState<RestaurantStatusMeta['planTier']>('Pro');
  const [approvalStatus, setApprovalStatus] =
    useState<RestaurantStatusMeta['approvalStatus']>('approved');
  const [openPortalAfter, setOpenPortalAfter] = useState(mode === 'self_register');
  const [uploadError, setUploadError] = useState<string | null>(null);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  const derivedMonogram =
    name
      .trim()
      .split(/\s+/)
      .slice(0, 2)
      .map((w) => w[0]?.toUpperCase() ?? '')
      .join('')
      .slice(0, 2) || 'MV';

  const effectiveLogoPreview =
    customLogoUrl || buildGeneratedLogoUri(derivedMonogram, brandColor, primaryCategory);

  const toggleCategory = (cat: CuisineCategory) => {
    setCategories((prev) => {
      if (prev.includes(cat)) {
        return prev.length > 1 ? prev.filter((item) => item !== cat) : prev;
      }
      return [...prev, cat];
    });
  };

  const handleLogoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadError(null);
    try {
      const uploadedUrl = await uploadAppAssetLogo(file, 'restaurants');
      setCustomLogoUrl(uploadedUrl);
    } catch {
      setUploadError('No pudimos procesar el logo. Probá con PNG, JPG, WebP o SVG.');
    }
  };

  const handleCoverUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadError(null);
    try {
      const uploadedUrl = await uploadAppAssetLogo(file, 'covers');
      setCustomCoverUrl(uploadedUrl);
    } catch {
      setUploadError('No pudimos procesar la foto de portada.');
    }
  };

  const handleNeighborhoodChange = (next: NeighborhoodName) => {
    setNeighborhood(next);
    setCoordinates(NEIGHBORHOOD_DEFAULTS[next]);
  };

  const handleFormSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleanName = name.trim();
    if (!cleanName) return;

    setAuthError(null);

    const avg = Math.max(150, Number(averagePriceUYU) || 680);
    const dishPriceNum = Math.max(90, Number(firstDishPrice) || avg);
    const id = `${cleanName
      .toLowerCase()
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .replace(/[^a-z0-9]+/g, '-')}-${Date.now().toString().slice(-4)}`;

    const computedSchedule = computeScheduleStatus(weeklySchedule);
    const scheduleSlots = weeklyToScheduleSlots(weeklySchedule);

    const created: Restaurant = {
      id,
      name: cleanName,
      monogram: derivedMonogram,
      logoUrl: effectiveLogoPreview,
      logoIcon: 'sparkles',
      brandColor,
      brandAccent: '#e85d2a',
      category: primaryCategory,
      categories,
      neighborhood,
      address: address.trim() || `${neighborhood}, Montevideo`,
      coordinates,
      rating: 4.9,
      reviewCount: 1,
      priceTier,
      averagePriceUYU: avg,
      isOpen: computedSchedule.isOpen,
      openHoursLabel: computedSchedule.label,
      schedule: scheduleSlots,
      tagline:
        tagline.trim() ||
        `Propuesta gastronómica de ${categories.map((c) => c.toLowerCase()).join(', ')} en ${neighborhood}.`,
      description:
        description.trim() ||
        `${cleanName} forma parte del circuito gastronómico de ${neighborhood}, Montevideo.`,
      phone: phone.trim() || '+598 2700 0000',
      image: customCoverUrl || CATEGORY_DEFAULT_PHOTO[primaryCategory],
      searchKeywords: [
        cleanName.toLowerCase(),
        ...categories.map((c) => c.toLowerCase()),
        neighborhood.toLowerCase(),
        address.toLowerCase(),
      ],
      registrationSource: mode === 'self_register' ? 'self_registered' : 'admin_created',
      featuredDishes: [
        {
          id: `dish-${Date.now()}`,
          name: firstDishName.trim() || `Especialidad ${cleanName}`,
          description: 'Plato insignia recomendado de la carta.',
          priceUYU: dishPriceNum,
          tags: ['Más pedido', 'De autor'],
          section: 'Principales',
        },
      ],
    };

    let resolvedOwnerId = currentUserProfile?.id;

    // Si es auto-registro sin sesión iniciada y Supabase está activo, crear o autenticar cuenta real
    if (needsOwnerAccount && isSupabaseConfigured) {
      const cleanEmail = ownerEmail.trim().toLowerCase();
      if (!cleanEmail || ownerPassword.length < 6) {
        setAuthError(
          'Ingresá un correo válido y una contraseña de al menos 6 caracteres para acceder al panel de tu restaurante.'
        );
        return;
      }

      setSubmitting(true);
      try {
        const result =
          accountMode === 'signup' && onSignUp
            ? await onSignUp(
                cleanEmail,
                ownerPassword,
                'restaurant',
                ownerFullName.trim() || cleanName,
                created.id
              )
            : onSignIn
              ? await onSignIn(cleanEmail, ownerPassword, 'restaurant')
              : { ok: false, error: 'Servicio de autenticación no disponible.' };

        if (!result.ok) {
          setAuthError(result.error || 'No pudimos autenticar tu cuenta. Revisá correo y contraseña.');
          setSubmitting(false);
          return;
        }

        if (result.needsEmailConfirmation) {
          onPendingEmailConfirmation?.(created, cleanEmail, { planTier, approvalStatus });
          setConfirmationSentEmail(cleanEmail);
          setSubmitting(false);
          return;
        }

        resolvedOwnerId = result.userId;
      } finally {
        setSubmitting(false);
      }
    }

    onSubmit(created, {
      planTier,
      approvalStatus,
      openOwnerPortalAfter: mode === 'self_register' ? openPortalAfter : false,
      ownerId: resolvedOwnerId,
    });
  };

  return (
    <>
      <div className="drawer-backdrop" onClick={onClose} aria-hidden="true" />
      <section
        id="restaurant-registration-modal"
        className="reg-modal"
        role="dialog"
        aria-modal="true"
        aria-labelledby="reg-modal-title"
      >
        <header className="reg-modal-header">
          <div style={{ display: 'flex', alignItems: 'center', gap: 11 }}>
            <span className="brand-mark-pill" style={{ width: 34, height: 34 }}>
              <Store size={16} />
            </span>
            <div>
              <h2 id="reg-modal-title">
                {mode === 'self_register'
                  ? 'Registrá tu restaurante en Nos vemos'
                  : 'Alta de restaurante · Panel Admin'}
              </h2>
              <p>
                {mode === 'self_register'
                  ? 'Creá tu acceso al portal, subí tu logo real y fijá tu ubicación exacta en el mapa'
                  : 'Subí el logo real y fijá la ubicación exacta puerta a puerta en el mapa de Montevideo'}
              </p>
            </div>
          </div>

          <button
            id="close-reg-modal-btn"
            type="button"
            className="btn-sm"
            style={{ width: 36, height: 36, padding: 0, borderRadius: '50%' }}
            onClick={onClose}
            aria-label="Cerrar formulario de registro"
          >
            <X size={17} />
          </button>
        </header>

        {confirmationSentEmail ? (
          <div
            className="reg-modal-body"
            style={{ alignItems: 'center', textAlign: 'center', padding: '40px 24px' }}
          >
            <span
              className="brand-mark-pill"
              style={{ width: 54, height: 54, background: 'var(--status-open)' }}
            >
              <CheckCircle2 size={28} />
            </span>
            <h3 style={{ margin: '6px 0 4px', fontSize: 20 }}>
              ¡Cuenta creada! Confirmá tu correo electrónico
            </h3>
            <p style={{ margin: 0, maxWidth: 460, color: 'var(--text-secondary)', fontSize: 14 }}>
              Enviamos un enlace de verificación a <strong>{confirmationSentEmail}</strong>. En
              cuanto confirmes tu correo e inicies sesión en <strong>/restaurante</strong>, tu local{' '}
              <strong>{name}</strong> se publicará y vinculará automáticamente a tu cuenta.
            </p>
            <div className="action-row" style={{ marginTop: 14 }}>
              <button
                type="button"
                className="btn-primary-action"
                onClick={() => {
                  onClose();
                  onGoToRestaurantLogin?.();
                }}
              >
                Ir a iniciar sesión (/restaurante)
              </button>
              <button type="button" className="btn-secondary-action" onClick={onClose}>
                Volver al mapa
              </button>
            </div>
          </div>
        ) : (
          <form onSubmit={(e) => void handleFormSubmit(e)} className="reg-modal-body">
            <div className="reg-modal-grid">
              {/* Columna izquierda: Cuenta de acceso + Logo + Datos del local */}
              <div style={{ display: 'flex', flexDirection: 'column', gap: 15 }}>
                {/* Bloque de cuenta de acceso (solo en auto-registro) */}
                {mode === 'self_register' && (
                  <div
                    style={{
                      padding: 14,
                      borderRadius: 16,
                      background: 'var(--surface-subtle)',
                      border: '1px solid var(--border-subtle)',
                      display: 'flex',
                      flexDirection: 'column',
                      gap: 11,
                    }}
                  >
                    {currentUserProfile ? (
                      <div
                        style={{
                          display: 'flex',
                          alignItems: 'center',
                          gap: 9,
                          fontSize: 13,
                          color: 'var(--status-open)',
                          fontWeight: 600,
                        }}
                      >
                        <CheckCircle2 size={16} style={{ flexShrink: 0 }} />
                        <span>
                          Sesión activa como <strong>{currentUserProfile.email}</strong>. Este local
                          quedará vinculado a tu cuenta.
                        </span>
                      </div>
                    ) : (
                      <>
                        <div
                          style={{
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'space-between',
                            gap: 8,
                            flexWrap: 'wrap',
                          }}
                        >
                          <strong style={{ fontSize: 13.5 }}>
                            1. Tu cuenta para entrar al panel *
                          </strong>
                          <div className="segmented-control" role="tablist">
                            <button
                              type="button"
                              role="tab"
                              aria-selected={accountMode === 'signup'}
                              className={`segmented-btn ${accountMode === 'signup' ? 'is-active' : ''}`}
                              onClick={() => {
                                setAuthError(null);
                                setAccountMode('signup');
                              }}
                            >
                              Crear cuenta
                            </button>
                            <button
                              type="button"
                              role="tab"
                              aria-selected={accountMode === 'signin'}
                              className={`segmented-btn ${accountMode === 'signin' ? 'is-active' : ''}`}
                              onClick={() => {
                                setAuthError(null);
                                setAccountMode('signin');
                              }}
                            >
                              Ya tengo cuenta
                            </button>
                          </div>
                        </div>

                        <p style={{ margin: 0, fontSize: 12, color: 'var(--text-muted)' }}>
                          Con este correo y contraseña vas a poder iniciar sesión en{' '}
                          <strong>/restaurante</strong> para editar tu menú, cupones y anuncios.
                        </p>

                        {authError && (
                          <div className="auth-alert is-error" role="alert">
                            <AlertCircle size={15} style={{ flexShrink: 0 }} />
                            <span>{authError}</span>
                          </div>
                        )}

                        <div className="form-grid-2">
                          {accountMode === 'signup' && (
                            <div className="field-group full-span">
                              <label className="field-label" htmlFor="reg-owner-name-input">
                                Nombre del responsable
                              </label>
                              <div className="auth-input-wrap">
                                <User size={14} />
                                <input
                                  id="reg-owner-name-input"
                                  type="text"
                                  className="field-input"
                                  style={{ paddingLeft: 34, background: 'var(--surface-solid)' }}
                                  placeholder="Ej. Lucía Fernández"
                                  value={ownerFullName}
                                  onChange={(e) => setOwnerFullName(e.target.value)}
                                />
                              </div>
                            </div>
                          )}

                          <div className="field-group">
                            <label className="field-label" htmlFor="reg-auth-email-input">
                              Correo electrónico *
                            </label>
                            <div className="auth-input-wrap">
                              <Mail size={14} />
                              <input
                                id="reg-auth-email-input"
                                type="email"
                                className="field-input"
                                style={{ paddingLeft: 34, background: 'var(--surface-solid)' }}
                                required={isSupabaseConfigured}
                                autoComplete="email"
                                placeholder="equipo@turestaurante.uy"
                                value={ownerEmail}
                                onChange={(e) => setOwnerEmail(e.target.value)}
                              />
                            </div>
                          </div>

                          <div className="field-group">
                            <label className="field-label" htmlFor="reg-auth-password-input">
                              Contraseña * (mín. 6)
                            </label>
                            <div className="auth-input-wrap">
                              <Lock size={14} />
                              <input
                                id="reg-auth-password-input"
                                type="password"
                                className="field-input"
                                style={{ paddingLeft: 34, background: 'var(--surface-solid)' }}
                                required={isSupabaseConfigured}
                                minLength={6}
                                autoComplete={
                                  accountMode === 'signup' ? 'new-password' : 'current-password'
                                }
                                placeholder="••••••••"
                                value={ownerPassword}
                                onChange={(e) => setOwnerPassword(e.target.value)}
                              />
                            </div>
                          </div>
                        </div>
                      </>
                    )}
                  </div>
                )}

                {/* Subida de logo con preview real del marcador del mapa */}
                <div className="logo-upload-box">
                  <div className="logo-upload-preview">
                    <div
                      className="mvd-marker-disc"
                      style={{
                        width: 56,
                        height: 56,
                        backgroundColor: brandColor,
                        boxShadow: 'var(--shadow-md)',
                      }}
                    >
                      <img
                        src={effectiveLogoPreview}
                        alt="Vista previa del logo en el mapa"
                        className="brand-logo-img"
                      />
                      <span className="mvd-marker-status is-open" />
                    </div>
                    <span style={{ fontSize: 10.5, fontWeight: 700, color: 'var(--text-muted)' }}>
                      Así se verá en el mapa
                    </span>
                  </div>

                  <div style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: 8 }}>
                    <strong style={{ fontSize: 13.5 }}>Logo oficial del local</strong>
                    <span style={{ fontSize: 12, color: 'var(--text-muted)', lineHeight: 1.4 }}>
                      Subí el logo de tu restaurante (PNG, JPG, WebP o SVG). Se mostrará dentro del
                      ícono circular del mapa.
                    </span>
                    <div className="action-row">
                      <label className="btn-sm is-primary" style={{ cursor: 'pointer' }}>
                        <Upload size={14} />
                        <span>{customLogoUrl ? 'Cambiar logo' : 'Subir logo'}</span>
                        <input
                          id="reg-logo-file-input"
                          type="file"
                          accept="image/png,image/jpeg,image/webp,image/svg+xml"
                          onChange={(e) => void handleLogoUpload(e)}
                          style={{ display: 'none' }}
                        />
                      </label>
                      {customLogoUrl && (
                        <button
                          type="button"
                          className="btn-sm"
                          onClick={() => setCustomLogoUrl('')}
                        >
                          Usar generado
                        </button>
                      )}
                      <input
                        type="color"
                        value={brandColor}
                        onChange={(e) => setBrandColor(e.target.value)}
                        title="Color de fondo del ícono"
                        style={{
                          width: 34,
                          height: 34,
                          border: 'none',
                          background: 'none',
                          cursor: 'pointer',
                        }}
                      />
                    </div>
                  </div>
                </div>

                {uploadError && (
                  <div style={{ fontSize: 12, color: 'var(--status-closed)' }}>{uploadError}</div>
                )}

                <div className="form-grid-2">
                  <div className="field-group full-span">
                    <label className="field-label" htmlFor="reg-name-input">
                      Nombre del restaurante *
                    </label>
                    <input
                      id="reg-name-input"
                      required
                      className="field-input"
                      placeholder="Ej. Café del Puerto, Parrilla Don Pedro..."
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                    />
                  </div>

                  <div className="field-group full-span">
                    <div
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'space-between',
                        gap: 8,
                        flexWrap: 'wrap',
                      }}
                    >
                      <label className="field-label" style={{ margin: 0 }}>
                        Categorías gastronómicas * ({categories.length}{' '}
                        {categories.length === 1 ? 'seleccionada' : 'seleccionadas'})
                      </label>
                      <span style={{ fontSize: 11.5, color: 'var(--text-muted)' }}>
                        Podés elegir varias · Principal: <strong>{primaryCategory}</strong>
                      </span>
                    </div>
                    <div id="reg-categories-group" className="chip-select-wrap">
                      {CUISINE_CATEGORIES.map((cat) => {
                        const isSelected = categories.includes(cat);
                        return (
                          <button
                            key={cat}
                            id={`reg-cat-${cat.toLowerCase().replace(/\s+/g, '-')}`}
                            type="button"
                            className={`chip-select-btn ${isSelected ? 'is-selected' : ''}`}
                            onClick={() => toggleCategory(cat)}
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
                      value={neighborhood}
                      onChange={(e) =>
                        handleNeighborhoodChange(e.target.value as NeighborhoodName)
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
                    <label className="field-label" htmlFor="reg-address-input">
                      Dirección exacta *
                    </label>
                    <input
                      id="reg-address-input"
                      required
                      className="field-input"
                      placeholder="Ej. Benito Blanco 1145, Pocitos"
                      value={address}
                      onChange={(e) => setAddress(e.target.value)}
                    />
                  </div>

                  <div className="field-group">
                    <label className="field-label">Precio promedio ($U)</label>
                    <input
                      type="number"
                      min={150}
                      className="field-input"
                      value={averagePriceUYU}
                      onChange={(e) => setAveragePriceUYU(e.target.value)}
                    />
                  </div>

                  <div className="field-group">
                    <label className="field-label">Rango & WhatsApp</label>
                    <div className="action-row">
                      <select
                        className="field-select"
                        style={{ width: 84 }}
                        value={priceTier}
                        onChange={(e) => setPriceTier(e.target.value as PriceTier)}
                      >
                        <option value="$">$</option>
                        <option value="$$">$$</option>
                        <option value="$$$">$$$</option>
                      </select>
                      <input
                        className="field-input"
                        style={{ flex: 1 }}
                        placeholder="+598 99 123 456"
                        value={phone}
                        onChange={(e) => setPhone(e.target.value)}
                      />
                    </div>
                  </div>

                  <div className="field-group">
                    <label className="field-label">Plato destacado inicial</label>
                    <input
                      className="field-input"
                      placeholder="Ej. Milanesa napolitana con fritas"
                      value={firstDishName}
                      onChange={(e) => setFirstDishName(e.target.value)}
                    />
                  </div>

                  <div className="field-group">
                    <label className="field-label">Precio del plato ($U)</label>
                    <input
                      type="number"
                      min={80}
                      className="field-input"
                      value={firstDishPrice}
                      onChange={(e) => setFirstDishPrice(e.target.value)}
                    />
                  </div>

                  <div className="field-group full-span">
                    <label className="field-label">Foto de portada (opcional)</label>
                    <label className="btn-sm" style={{ cursor: 'pointer', height: 40 }}>
                      <ImagePlus size={14} />
                      <span>{customCoverUrl ? 'Portada cargada ✓' : 'Subir foto del local'}</span>
                      <input
                        type="file"
                        accept="image/png,image/jpeg,image/webp"
                        onChange={(e) => void handleCoverUpload(e)}
                        style={{ display: 'none' }}
                      />
                    </label>
                  </div>

                  <div className="field-group full-span">
                    <WeeklyScheduleEditor
                      compact
                      value={weeklySchedule}
                      onChange={setWeeklySchedule}
                    />
                  </div>

                  <div className="field-group full-span">
                    <label className="field-label">Descripción breve</label>
                    <textarea
                      className="field-textarea"
                      style={{ minHeight: 68 }}
                      placeholder="Contá qué hace único a tu restaurante en Montevideo..."
                      value={description}
                      onChange={(e) => {
                        setDescription(e.target.value);
                        if (!tagline) setTagline(e.target.value.slice(0, 90));
                      }}
                    />
                  </div>

                  {mode === 'admin_create' && (
                    <>
                      <div className="field-group">
                        <label className="field-label">Plan comercial</label>
                        <select
                          className="field-select"
                          value={planTier}
                          onChange={(e) =>
                            setPlanTier(e.target.value as RestaurantStatusMeta['planTier'])
                          }
                        >
                          <option value="Starter">Starter</option>
                          <option value="Pro">Pro</option>
                          <option value="Partner Plus">Partner Plus</option>
                        </select>
                      </div>
                      <div className="field-group">
                        <label className="field-label">Estado de publicación</label>
                        <select
                          className="field-select"
                          value={approvalStatus}
                          onChange={(e) =>
                            setApprovalStatus(
                              e.target.value as RestaurantStatusMeta['approvalStatus']
                            )
                          }
                        >
                          <option value="approved">Aprobado (visible en mapa)</option>
                          <option value="pending">Pendiente de revisión</option>
                        </select>
                      </div>
                    </>
                  )}
                </div>

                {mode === 'self_register' && (
                  <label
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      gap: 8,
                      fontSize: 12.5,
                      fontWeight: 600,
                      cursor: 'pointer',
                    }}
                  >
                    <input
                      type="checkbox"
                      checked={openPortalAfter}
                      onChange={(e) => setOpenPortalAfter(e.target.checked)}
                    />
                    <span>Ir a mi Portal Restaurante al finalizar para gestionar menú y anuncios</span>
                  </label>
                )}
              </div>

              {/* Columna derecha: Selector de Ubicación EXACTA en Mapbox */}
              <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 7 }}>
                  <MapPin size={16} color="var(--accent)" />
                  <strong style={{ fontSize: 14 }}>Ubicación exacta en el mapa *</strong>
                </div>
                <p style={{ margin: 0, fontSize: 12.5, color: 'var(--text-muted)' }}>
                  Buscá la calle y número, usá tu GPS o arrastrá tu logo hasta la puerta exacta del
                  local.
                </p>

                <ExactLocationPicker
                  coordinates={coordinates}
                  theme={theme}
                  logoPreviewUrl={effectiveLogoPreview}
                  monogram={derivedMonogram}
                  brandColor={brandColor}
                  onChange={(nextCoords, meta) => {
                    setCoordinates(nextCoords);
                    if (meta?.address && !address.trim()) {
                      setAddress(meta.address);
                    }
                    if (meta?.neighborhood) {
                      setNeighborhood(meta.neighborhood);
                    }
                  }}
                />
              </div>
            </div>

            <footer className="reg-modal-footer">
              <button type="button" className="btn-secondary-action" onClick={onClose}>
                Cancelar
              </button>
              <button
                id="submit-restaurant-registration-btn"
                type="submit"
                className="btn-primary-action"
                disabled={submitting}
              >
                <Check size={16} />
                <span>
                  {submitting
                    ? 'Creando cuenta y publicando...'
                    : mode === 'self_register'
                      ? needsOwnerAccount
                        ? accountMode === 'signup'
                          ? 'Crear cuenta y publicar local'
                          : 'Ingresar y publicar local'
                        : 'Registrar y publicar en el mapa'
                      : 'Crear restaurante en el mapa'}
                </span>
              </button>
            </footer>
          </form>
        )}
      </section>
    </>
  );
}
