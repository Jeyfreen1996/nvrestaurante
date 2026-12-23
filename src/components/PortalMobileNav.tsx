import { useEffect, useRef, useState, type ReactNode } from 'react';
import { ArrowLeft, LogOut, Menu, Moon, Sun, X } from 'lucide-react';
import type { MapTheme } from '../types/restaurant';

export interface PortalNavItem<T extends string = string> {
  id: T;
  label: string;
  /** Etiqueta corta opcional para la barra horizontal en móvil (siempre en 1 línea) */
  shortLabel?: string;
  icon: React.ComponentType<{ size?: number; strokeWidth?: number }>;
  badge?: number;
}

interface PortalMobileNavProps<T extends string> {
  portalId: string;
  brandIcon: ReactNode;
  brandTitle: string;
  brandSubtitle: string;
  sectionLabel: string;
  navItems: PortalNavItem<T>[];
  activeTab: T;
  onSelectTab: (tab: T) => void;
  theme: MapTheme;
  onToggleTheme: () => void;
  backLabel: string;
  onBack: () => void;
  /** Callback opcional del botón "Volver al mapa" en el drawer (por defecto usa onBack) */
  onDrawerBack?: () => void;
  userEmail?: string | null;
  onSignOut: () => void;
  /** Controles opcionales arriba de la lista en el drawer (ej. switcher de consola o selector de local) */
  drawerTopSlot?: ReactNode;
  /** Acciones secundarias opcionales en el pie del drawer (ej. Exportar CSV, Estado Abierto/Cerrado) */
  drawerFooterActions?: ReactNode;
  /** Acento principal opcional (por defecto var(--accent)) */
  accentColor?: string;
}

/**
 * Cabecera móvil ejecutiva + barra de pestañas en una sola línea + drawer lateral deslizable
 * compartido por Super Admin, Portal Restaurante y Portal Organizadores.
 */
export function PortalMobileNav<T extends string>({
  portalId,
  brandIcon,
  brandTitle,
  brandSubtitle,
  sectionLabel,
  navItems,
  activeTab,
  onSelectTab,
  theme,
  onToggleTheme,
  backLabel,
  onBack,
  onDrawerBack,
  userEmail,
  onSignOut,
  drawerTopSlot,
  drawerFooterActions,
  accentColor,
}: PortalMobileNavProps<T>) {
  const [drawerOpen, setDrawerOpen] = useState(false);
  const activeTabBtnRef = useRef<HTMLButtonElement | null>(null);

  useEffect(() => {
    if (!drawerOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setDrawerOpen(false);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [drawerOpen]);

  // Mantener la pestaña activa centrada en la barra horizontal al cambiar desde el drawer
  useEffect(() => {
    activeTabBtnRef.current?.scrollIntoView({
      behavior: 'smooth',
      inline: 'center',
      block: 'nearest',
    });
  }, [activeTab]);

  const handleSelectFromDrawer = (tab: T) => {
    onSelectTab(tab);
    setDrawerOpen(false);
  };

  return (
    <>
      <div
        className="portal-mobile-chrome"
        style={accentColor ? ({ '--portal-accent': accentColor } as React.CSSProperties) : undefined}
      >
        {/* Fila 1: Cabecera ejecutiva limpia */}
        <div className="portal-mobile-header">
          <div className="portal-mobile-header-left">
            <button
              id={`${portalId}-mobile-drawer-btn`}
              type="button"
              className="portal-mobile-icon-btn"
              onClick={() => setDrawerOpen(true)}
              aria-label="Abrir menú de navegación"
              aria-expanded={drawerOpen}
              aria-controls={`${portalId}-mobile-drawer`}
            >
              <Menu size={18} strokeWidth={2.2} />
            </button>

            <div className="portal-mobile-brand">
              <span className="portal-mobile-brand-mark" aria-hidden="true">
                {brandIcon}
              </span>
              <div className="portal-mobile-brand-text">
                <strong>{brandTitle}</strong>
                <span>{brandSubtitle}</span>
              </div>
            </div>
          </div>

          <div className="portal-mobile-header-right">
            <button
              id={`${portalId}-mobile-theme-btn`}
              type="button"
              className="portal-mobile-icon-btn"
              onClick={onToggleTheme}
              aria-label="Cambiar tema claro u oscuro"
            >
              {theme === 'light' ? <Moon size={16} /> : <Sun size={16} />}
            </button>

            <button
              id={`${portalId}-mobile-back-btn`}
              type="button"
              className="portal-mobile-back-pill"
              onClick={onBack}
            >
              <ArrowLeft size={14} strokeWidth={2.3} />
              <span>{backLabel}</span>
            </button>
          </div>
        </div>

        {/* Fila 2: Pestañas limpias en una sola línea (nunca se parten en 2 renglones) */}
        <div className="portal-mobile-tabs-wrap">
          <nav className="portal-mobile-tabs" aria-label={`Secciones de ${brandTitle}`}>
            {navItems.map((item) => {
              const Icon = item.icon;
              const isActive = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  ref={isActive ? activeTabBtnRef : null}
                  id={`${portalId}-mobile-tab-${item.id}`}
                  type="button"
                  className={`portal-mobile-tab ${isActive ? 'is-active' : ''}`}
                  aria-current={isActive ? 'page' : undefined}
                  onClick={() => onSelectTab(item.id)}
                >
                  <Icon size={14} strokeWidth={2.2} />
                  <span>{item.shortLabel ?? item.label}</span>
                  {item.badge !== undefined && item.badge > 0 && (
                    <span className="portal-mobile-tab-badge">{item.badge}</span>
                  )}
                </button>
              );
            })}
          </nav>
        </div>
      </div>

      {/* Drawer lateral deslizable completo (fuera de backdrop-filter para cubrir 100% viewport) */}
      <div
        className={`portal-drawer-backdrop ${drawerOpen ? 'is-open' : ''}`}
        onClick={() => setDrawerOpen(false)}
        aria-hidden={!drawerOpen}
      />

      <aside
        id={`${portalId}-mobile-drawer`}
        className={`portal-mobile-drawer ${drawerOpen ? 'is-open' : ''}`}
        style={accentColor ? ({ '--portal-accent': accentColor } as React.CSSProperties) : undefined}
        aria-label={`Menú completo de ${brandTitle}`}
        aria-hidden={!drawerOpen}
      >
        <div className="portal-drawer-header">
          <div className="portal-mobile-brand">
            <span className="portal-mobile-brand-mark" aria-hidden="true">
              {brandIcon}
            </span>
            <div className="portal-mobile-brand-text">
              <strong>{brandTitle}</strong>
              <span>{brandSubtitle}</span>
            </div>
          </div>

          <button
            id={`${portalId}-close-drawer-btn`}
            type="button"
            className="portal-mobile-icon-btn"
            onClick={() => setDrawerOpen(false)}
            aria-label="Cerrar menú"
          >
            <X size={17} strokeWidth={2.3} />
          </button>
        </div>

        {userEmail && (
          <div className="portal-drawer-account">
            <span className="portal-drawer-account-dot" aria-hidden="true" />
            <span className="portal-drawer-account-email">{userEmail}</span>
          </div>
        )}

        {drawerTopSlot && <div className="portal-drawer-top-slot">{drawerTopSlot}</div>}

        <nav className="portal-drawer-nav">
          <span className="portal-nav-section-label">{sectionLabel}</span>
          {navItems.map((item) => {
            const Icon = item.icon;
            const isActive = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                className={`portal-nav-btn ${isActive ? 'is-active' : ''}`}
                onClick={() => handleSelectFromDrawer(item.id)}
              >
                <span className="portal-nav-btn-left">
                  <Icon size={16} />
                  <span>{item.label}</span>
                </span>
                {item.badge !== undefined && item.badge > 0 && (
                  <span className="portal-nav-badge">{item.badge}</span>
                )}
              </button>
            );
          })}
        </nav>

        <div className="portal-drawer-footer">
          {drawerFooterActions}

          <button
            type="button"
            className="portal-back-map-btn"
            onClick={() => {
              setDrawerOpen(false);
              (onDrawerBack ?? onBack)();
            }}
          >
            <ArrowLeft size={15} />
            <span>Volver al mapa</span>
          </button>

          <button
            id={`${portalId}-drawer-sign-out-btn`}
            type="button"
            className="portal-drawer-signout-btn"
            onClick={() => {
              setDrawerOpen(false);
              onSignOut();
            }}
          >
            <LogOut size={15} />
            <span>Cerrar sesión</span>
          </button>
        </div>
      </aside>
    </>
  );
}
