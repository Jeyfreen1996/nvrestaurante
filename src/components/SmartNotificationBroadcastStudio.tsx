import { useState } from 'react';
import { BellOff, BellRing, PauseCircle, PlayCircle, Send, Sparkles, Trash2 } from 'lucide-react';
import type { Restaurant } from '../types/restaurant';
import type {
  NeighborhoodName,
  SmartNotification,
  SmartNotificationAction,
  SmartNotificationType,
} from '../types/management';
import { formatRelativeNotificationTime } from '../utils/smartNotifications';

interface SmartNotificationBroadcastStudioProps {
  restaurants: Restaurant[];
  lockedRestaurant?: Restaurant;
  broadcasts: SmartNotification[];
  globallyPaused?: boolean;
  onSendBroadcast: (
    input: Omit<SmartNotification, 'id' | 'createdAt' | 'isContextual'>
  ) => Promise<SmartNotification>;
  onTogglePauseBroadcast?: (id: string, paused: boolean) => void;
  onDeleteBroadcast?: (id: string) => void;
  onNotify: (msg: string) => void;
}

import { MONTEVIDEO_NEIGHBORHOODS } from '../data/neighborhoods';

const NEIGHBORHOODS: (NeighborhoodName | 'Todos')[] = [
  'Todos',
  ...MONTEVIDEO_NEIGHBORHOODS,
];

const QUICK_TEMPLATES = [
  {
    label: 'Promo Flash',
    badge: 'PROMO FLASH',
    type: 'promo' as SmartNotificationType,
    title: '¡Promo Flash disponible ahora!',
    body: 'Aprovechá nuestra promoción especial por tiempo limitado. Tocá para ver el menú completo.',
    actionType: 'open_menu' as SmartNotificationAction,
  },
  {
    label: 'Cupón Activo',
    badge: '-10% OFF',
    type: 'coupon' as SmartNotificationType,
    title: 'Nuevo cupón de descuento activo',
    body: 'Canjeá tu cupón exclusivo hoy mismo presentando el código desde la app.',
    actionType: 'open_menu' as SmartNotificationAction,
  },
  {
    label: 'Hora de Merienda',
    badge: 'MERIENDA',
    type: 'dish' as SmartNotificationType,
    title: '¿Merienda para compartir hoy?',
    body: 'Café recién hecho y pastelería artesanal esperándote ahora mismo.',
    actionType: 'open_menu' as SmartNotificationAction,
  },
  {
    label: 'Pedido por WhatsApp',
    badge: 'ENVÍO / RETIRO',
    type: 'promo' as SmartNotificationType,
    title: 'Hacé tu pedido directo por WhatsApp',
    body: 'Escribinos en un toque para reservar tu mesa o retirar sin esperas.',
    actionType: 'open_whatsapp' as SmartNotificationAction,
  },
];

export function SmartNotificationBroadcastStudio({
  restaurants,
  lockedRestaurant,
  broadcasts,
  globallyPaused = false,
  onSendBroadcast,
  onTogglePauseBroadcast,
  onDeleteBroadcast,
  onNotify,
}: SmartNotificationBroadcastStudioProps) {
  const [restaurantId, setRestaurantId] = useState<string>(
    lockedRestaurant?.id ?? restaurants[0]?.id ?? ''
  );
  const [type, setType] = useState<SmartNotificationType>('promo');
  const [badgeLabel, setBadgeLabel] = useState('PROMO FLASH');
  const [title, setTitle] = useState('');
  const [body, setBody] = useState('');
  const [targetNeighborhood, setTargetNeighborhood] = useState<NeighborhoodName | 'Todos'>(
    lockedRestaurant?.neighborhood ?? 'Todos'
  );
  const [actionType, setActionType] = useState<SmartNotificationAction>('open_menu');
  const [sending, setSending] = useState(false);

  const visibleBroadcasts = lockedRestaurant
    ? broadcasts.filter((b) => b.restaurantId === lockedRestaurant.id && b.scope !== 'nightlife')
    : broadcasts.filter((b) => b.scope !== 'nightlife' && !b.eventId);

  const selectedRestaurant =
    lockedRestaurant ?? restaurants.find((r) => r.id === restaurantId);

  const handleApplyTemplate = (tpl: (typeof QUICK_TEMPLATES)[number]) => {
    setType(tpl.type);
    setBadgeLabel(tpl.badge);
    setTitle(
      selectedRestaurant ? `${tpl.title.replace(/!$/, '')} en ${selectedRestaurant.name}!` : tpl.title
    );
    setBody(tpl.body);
    setActionType(tpl.actionType);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !body.trim()) return;
    setSending(true);
    try {
      await onSendBroadcast({
        title: title.trim(),
        body: body.trim(),
        type,
        scope: selectedRestaurant ? 'restaurant' : 'platform',
        restaurantId: selectedRestaurant?.id,
        targetNeighborhood,
        actionType,
        badgeLabel: badgeLabel.trim() || undefined,
        imageUrl: selectedRestaurant?.logoUrl,
      });
      setTitle('');
      setBody('');
      onNotify('Notificación inteligente enviada en vivo a los dispositivos conectados');
    } finally {
      setSending(false);
    }
  };

  return (
    <div className="portal-grid-2">
      <article className="panel-card">
        <div className="panel-card-header">
          <div>
            <h3 className="panel-card-title" style={{ display: 'inline-flex', alignItems: 'center', gap: 7 }}>
              <BellRing size={16} color="var(--accent)" />
              <span>Enviar Notificación Inteligente en Vivo</span>
            </h3>
            <p className="panel-card-sub">
              Llega en tiempo real al Centro de Alertas y como notificación push nativa en celulares
              PWA instalados.
            </p>
          </div>
        </div>

        {/* Plantillas rápidas */}
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, marginBottom: 14 }}>
          {QUICK_TEMPLATES.map((tpl) => (
            <button
              key={tpl.label}
              type="button"
              className="btn-sm"
              onClick={() => handleApplyTemplate(tpl)}
            >
              <Sparkles size={12} color="var(--accent)" />
              <span>{tpl.label}</span>
            </button>
          ))}
        </div>

        <form onSubmit={(e) => void handleSubmit(e)} style={{ display: 'flex', flexDirection: 'column', gap: 13 }}>
          {!lockedRestaurant && (
            <div className="field-group">
              <label className="field-label">Restaurante vinculado (opcional)</label>
              <select
                className="field-select"
                value={restaurantId}
                onChange={(e) => setRestaurantId(e.target.value)}
              >
                <option value="">Aviso general de la plataforma</option>
                {restaurants.map((r) => (
                  <option key={r.id} value={r.id}>
                    {r.name} ({r.neighborhood})
                  </option>
                ))}
              </select>
            </div>
          )}

          <div className="form-grid-2">
            <div className="field-group">
              <label className="field-label">Zona objetivo</label>
              <select
                className="field-select"
                value={targetNeighborhood}
                onChange={(e) =>
                  setTargetNeighborhood(e.target.value as NeighborhoodName | 'Todos')
                }
              >
                {NEIGHBORHOODS.map((nb) => (
                  <option key={nb} value={nb}>
                    {nb === 'Todos' ? 'Todo Montevideo' : nb}
                  </option>
                ))}
              </select>
            </div>

            <div className="field-group">
              <label className="field-label">Acción al tocar</label>
              <select
                className="field-select"
                value={actionType}
                onChange={(e) => setActionType(e.target.value as SmartNotificationAction)}
              >
                <option value="open_menu">Abrir menú del local</option>
                <option value="open_map">Ubicar en el mapa</option>
                <option value="open_whatsapp">Abrir chat WhatsApp</option>
                <option value="open_community">Ir a Comunidad Foodies</option>
              </select>
            </div>
          </div>

          <div className="form-grid-2">
            <div className="field-group">
              <label className="field-label">Tipo</label>
              <select
                className="field-select"
                value={type}
                onChange={(e) => setType(e.target.value as SmartNotificationType)}
              >
                <option value="promo">Promoción Flash</option>
                <option value="coupon">Cupón / Descuento</option>
                <option value="dish">Plato / Combo Nuevo</option>
                <option value="system">Novedad / Aviso</option>
              </select>
            </div>

            <div className="field-group">
              <label className="field-label">Etiqueta corta (Badge)</label>
              <input
                className="field-input"
                maxLength={24}
                placeholder="Ej. PROMO FLASH"
                value={badgeLabel}
                onChange={(e) => setBadgeLabel(e.target.value)}
              />
            </div>
          </div>

          <div className="field-group">
            <label className="field-label">Título de la notificación *</label>
            <input
              id="broadcast-notif-title-input"
              required
              className="field-input"
              maxLength={80}
              placeholder="Ej. ¡Súper Merienda x2 en Mizu Sushi!"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
            />
          </div>

          <div className="field-group">
            <label className="field-label">Mensaje *</label>
            <textarea
              id="broadcast-notif-body-input"
              required
              className="field-textarea"
              style={{ minHeight: 74 }}
              maxLength={200}
              placeholder="Contá la oferta o novedad de forma breve y tentadora..."
              value={body}
              onChange={(e) => setBody(e.target.value)}
            />
          </div>

          <button
            id="send-broadcast-notif-btn"
            type="submit"
            className="btn-primary-action"
            disabled={sending || !title.trim() || !body.trim()}
          >
            <Send size={15} />
            <span>{sending ? 'Enviando en vivo...' : 'Disparar notificación ahora'}</span>
          </button>
        </form>
      </article>

      <article className="panel-card">
        <div className="panel-card-header">
          <div>
            <h3 className="panel-card-title">
              Historial de Alertas Enviadas ({visibleBroadcasts.length})
            </h3>
            <p className="panel-card-sub">
              Se entregan al instante vía Supabase Realtime y respetan Modo No Molestar y barrio
            </p>
          </div>
        </div>

        {globallyPaused && (
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: 8,
              padding: '9px 12px',
              marginBottom: 12,
              borderRadius: 10,
              background: 'rgba(245, 158, 11, 0.14)',
              border: '1px solid rgba(245, 158, 11, 0.35)',
              color: '#b45309',
              fontSize: 12,
              fontWeight: 600,
            }}
          >
            <BellOff size={14} style={{ flexShrink: 0 }} />
            <span>
              Las notificaciones globales están pausadas. Las alertas nuevas quedarán guardadas
              pero no se mostrarán hasta reanudar el sistema.
            </span>
          </div>
        )}

        {visibleBroadcasts.length === 0 ? (
          <p style={{ margin: 0, fontSize: 13, color: 'var(--text-muted)' }}>
            Aún no se enviaron alertas manuales. Probá una plantilla rápida para enviar tu primera
            notificación inteligente.
          </p>
        ) : (
          <div className="notif-list">
            {visibleBroadcasts.map((item) => (
              <div
                key={item.id}
                className="notif-card"
                style={item.isPaused ? { opacity: 0.68 } : undefined}
              >
                <div className="notif-card-top">
                  <div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
                      {item.isPaused && (
                        <span
                          className="notif-badge-pill"
                          style={{ background: 'rgba(245, 158, 11, 0.16)', color: '#b45309' }}
                        >
                          PAUSADA
                        </span>
                      )}
                      {item.badgeLabel && <span className="notif-badge-pill">{item.badgeLabel}</span>}
                      <span style={{ fontSize: 11, color: 'var(--text-muted)' }}>
                        {formatRelativeNotificationTime(item.createdAt)} · {item.targetNeighborhood}
                      </span>
                    </div>
                    <h4 className="notif-card-title">{item.title}</h4>
                  </div>

                  <div style={{ display: 'inline-flex', alignItems: 'center', gap: 5 }}>
                    {onTogglePauseBroadcast && (
                      <button
                        type="button"
                        className="btn-sm"
                        title={item.isPaused ? 'Reanudar alerta' : 'Pausar alerta'}
                        onClick={() => {
                          const nextPaused = !item.isPaused;
                          onTogglePauseBroadcast(item.id, nextPaused);
                          onNotify(
                            nextPaused
                              ? 'Notificación pausada (oculta para usuarios)'
                              : 'Notificación reanudada en vivo'
                          );
                        }}
                        aria-label={item.isPaused ? 'Reanudar notificación' : 'Pausar notificación'}
                      >
                        {item.isPaused ? <PlayCircle size={13} /> : <PauseCircle size={13} />}
                      </button>
                    )}

                    {onDeleteBroadcast && (
                      <button
                        type="button"
                        className="btn-sm is-danger"
                        onClick={() => {
                          onDeleteBroadcast(item.id);
                          onNotify('Notificación eliminada');
                        }}
                        aria-label="Eliminar notificación"
                      >
                        <Trash2 size={13} />
                      </button>
                    )}
                  </div>
                </div>
                <p className="notif-card-body">{item.body}</p>
              </div>
            ))}
          </div>
        )}
      </article>
    </div>
  );
}
