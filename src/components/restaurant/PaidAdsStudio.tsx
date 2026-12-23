import { useMemo, useState } from 'react';
import {
  CheckCircle2,
  Eye,
  Megaphone,
  MousePointerClick,
  PauseCircle,
  PlayCircle,
  Plus,
  Rocket,
  Sparkles,
  Trash2,
  TrendingUp,
} from 'lucide-react';
import { DAYPART_INFO, OBJECTIVE_INFO, PLACEMENT_INFO } from '../../data/managementData';
import { formatRestaurantCategories, type Restaurant } from '../../types/restaurant';
import type {
  AdCampaign,
  AdDaypart,
  AdObjective,
  AdPlacement,
  AdStatus,
  NeighborhoodName,
} from '../../types/management';
import { formatUYU } from '../../utils/geo';
import { MONTEVIDEO_NEIGHBORHOODS } from '../../data/neighborhoods';
import { RestaurantLogo } from '../RestaurantLogo';

interface PaidAdsStudioProps {
  restaurant: Restaurant;
  campaigns: AdCampaign[];
  onCreateCampaign: (campaign: AdCampaign) => void;
  onUpdateCampaignStatus: (id: string, status: AdStatus) => void;
  onBoostBudget: (id: string, extraDailyUYU: number) => void;
  onDeleteCampaign: (id: string) => void;
  onNotify: (msg: string) => void;
}

const ALL_NEIGHBORHOODS: NeighborhoodName[] = [...MONTEVIDEO_NEIGHBORHOODS];

export function PaidAdsStudio({
  restaurant,
  campaigns,
  onCreateCampaign,
  onUpdateCampaignStatus,
  onBoostBudget,
  onDeleteCampaign,
  onNotify,
}: PaidAdsStudioProps) {
  const [showBuilder, setShowBuilder] = useState(true);
  const [name, setName] = useState(`Impulso ${restaurant.name} · ${restaurant.neighborhood}`);
  const [headline, setHeadline] = useState(
    `Descubrí ${restaurant.name}: beneficio especial presentando Nos vemos`
  );
  const [ctaLabel, setCtaLabel] = useState('Ver menú y llegar');
  const [objective, setObjective] = useState<AdObjective>('directions');
  const [placement, setPlacement] = useState<AdPlacement>('map_spotlight');
  const [targetNeighborhoods, setTargetNeighborhoods] = useState<NeighborhoodName[]>([
    restaurant.neighborhood,
    restaurant.neighborhood === 'Pocitos' ? 'Punta Carretas' : 'Pocitos',
  ]);
  const [daypart, setDaypart] = useState<AdDaypart>('dinner');
  const [bidModel, setBidModel] = useState<'CPC' | 'CPM'>('CPC');
  const [dailyBudgetUYU, setDailyBudgetUYU] = useState<number>(1500);
  const [durationDays, setDurationDays] = useState<number>(7);
  const [activateImmediately, setActivateImmediately] = useState<boolean>(true);

  const placementSpec = PLACEMENT_INFO[placement];

  // Estimador en tiempo real de alcance, clics, visitas y ROAS
  const projection = useMemo(() => {
    const totalBudget = dailyBudgetUYU * durationDays;
    const neighborhoodBonus = 1 + (Math.max(1, targetNeighborhoods.length) - 1) * 0.08;
    const estimatedClicks =
      bidModel === 'CPC'
        ? Math.round((totalBudget / placementSpec.cpcUYU) * neighborhoodBonus)
        : Math.round(((totalBudget / placementSpec.cpmUYU) * 1000 * (placementSpec.ctrEstimate / 100)));
    const estimatedImpressions =
      bidModel === 'CPM'
        ? Math.round((totalBudget / placementSpec.cpmUYU) * 1000)
        : Math.round(estimatedClicks / (placementSpec.ctrEstimate / 100));
    const estimatedVisits = Math.max(12, Math.round(estimatedClicks * 0.27));
    const estimatedRevenue = estimatedVisits * restaurant.averagePriceUYU * 1.45;
    const projectedRoas = totalBudget > 0 ? estimatedRevenue / totalBudget : 0;

    return {
      totalBudget,
      estimatedImpressions,
      estimatedClicks,
      estimatedVisits,
      projectedRoas,
    };
  }, [dailyBudgetUYU, durationDays, targetNeighborhoods.length, bidModel, placementSpec, restaurant.averagePriceUYU]);

  const totals = useMemo(() => {
    const spent = campaigns.reduce((s, c) => s + c.spentUYU, 0);
    const impressions = campaigns.reduce((s, c) => s + c.impressions, 0);
    const clicks = campaigns.reduce((s, c) => s + c.clicks, 0);
    const directions = campaigns.reduce((s, c) => s + c.directionClicks, 0);
    const revenue = campaigns.reduce((s, c) => s + c.estimatedRevenueUYU, 0);
    return {
      spent,
      impressions,
      clicks,
      directions,
      ctr: impressions > 0 ? (clicks / impressions) * 100 : 0,
      roas: spent > 0 ? revenue / spent : 0,
    };
  }, [campaigns]);

  const toggleNeighborhood = (n: NeighborhoodName) => {
    setTargetNeighborhoods((prev) => {
      if (prev.includes(n)) {
        return prev.length > 1 ? prev.filter((item) => item !== n) : prev;
      }
      return [...prev, n];
    });
  };

  const handleLaunchCampaign = (e: React.FormEvent) => {
    e.preventDefault();
    const newAd: AdCampaign = {
      id: `ad-${restaurant.id}-${Date.now().toString().slice(-5)}`,
      restaurantId: restaurant.id,
      name: name.trim() || `Campaña ${restaurant.name}`,
      headline: headline.trim() || `Promoción destacada en ${restaurant.name}`,
      ctaLabel: ctaLabel.trim() || 'Ver menú',
      objective,
      placement,
      status: activateImmediately ? 'active' : 'pending_review',
      targetNeighborhoods,
      daypart,
      bidModel,
      dailyBudgetUYU,
      durationDays,
      totalBudgetUYU: projection.totalBudget,
      spentUYU: activateImmediately ? Math.round(dailyBudgetUYU * 0.25) : 0,
      impressions: activateImmediately ? Math.round(projection.estimatedImpressions * 0.08) : 0,
      clicks: activateImmediately ? Math.round(projection.estimatedClicks * 0.08) : 0,
      menuOpens: activateImmediately ? Math.round(projection.estimatedClicks * 0.05) : 0,
      directionClicks: activateImmediately ? Math.round(projection.estimatedVisits * 0.08) : 0,
      estimatedRevenueUYU: activateImmediately
        ? Math.round(projection.estimatedVisits * 0.08 * restaurant.averagePriceUYU * 1.45)
        : 0,
      createdAt: new Date().toISOString().slice(0, 10),
    };

    onCreateCampaign(newAd);
    onNotify(
      activateImmediately
        ? `Anuncio "${newAd.name}" activado en el mapa de Montevideo`
        : `Anuncio "${newAd.name}" enviado a revisión`
    );
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
      {/* KPIs de pauta del restaurante */}
      <section className="kpi-grid">
        <article className="kpi-card">
          <div className="kpi-head">
            <span>Inversión en Anuncios</span>
            <span className="kpi-icon-box">
              <Megaphone size={16} color="var(--accent)" />
            </span>
          </div>
          <div className="kpi-value">{formatUYU(totals.spent)}</div>
          <div className="kpi-foot">
            <span>{campaigns.filter((c) => c.status === 'active').length} campañas activas</span>
          </div>
        </article>

        <article className="kpi-card">
          <div className="kpi-head">
            <span>Impresiones Pagas</span>
            <span className="kpi-icon-box">
              <Eye size={16} />
            </span>
          </div>
          <div className="kpi-value">{totals.impressions.toLocaleString('es-UY')}</div>
          <div className="kpi-foot">
            <span className="delta-pill is-up">CTR {totals.ctr.toFixed(1)}%</span>
          </div>
        </article>

        <article className="kpi-card">
          <div className="kpi-head">
            <span>Clics & Rutas Atribuidas</span>
            <span className="kpi-icon-box">
              <MousePointerClick size={16} />
            </span>
          </div>
          <div className="kpi-value">{totals.clicks.toLocaleString('es-UY')}</div>
          <div className="kpi-foot">
            <span>{totals.directions.toLocaleString('es-UY')} clics a "Cómo llegar"</span>
          </div>
        </article>

        <article className="kpi-card">
          <div className="kpi-head">
            <span>Retorno Estimado (ROAS)</span>
            <span className="kpi-icon-box">
              <TrendingUp size={16} color="var(--status-open)" />
            </span>
          </div>
          <div className="kpi-value">{totals.roas > 0 ? `${totals.roas.toFixed(1)}x` : '—'}</div>
          <div className="kpi-foot">
            <span>Según ticket prom. {formatUYU(restaurant.averagePriceUYU)}</span>
          </div>
        </article>
      </section>

      {/* Creador de Campañas Pagas + Preview en Vivo */}
      <article className="panel-card">
        <div className="panel-card-header">
          <div>
            <h3>Estudio de Anuncios Pagos · {restaurant.name}</h3>
            <p>
              Promocioná tu local directo sobre el mapa de Mapbox y los resultados de Montevideo
            </p>
          </div>
          <button
            type="button"
            className="btn-sm"
            onClick={() => setShowBuilder((v) => !v)}
          >
            <Plus size={14} />
            <span>{showBuilder ? 'Ocultar creador' : 'Crear nuevo anuncio'}</span>
          </button>
        </div>

        {showBuilder && (
          <form onSubmit={handleLaunchCampaign} className="panel-grid-asymmetric">
            {/* Columna izquierda: configuración de campaña */}
            <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
              <div className="field-group">
                <label className="field-label">1. Formato de espacio publicitario</label>
                <div className="option-tiles-grid">
                  {(Object.keys(PLACEMENT_INFO) as AdPlacement[]).map((key) => {
                    const spec = PLACEMENT_INFO[key];
                    return (
                      <button
                        key={key}
                        type="button"
                        className={`option-tile ${placement === key ? 'is-selected' : ''}`}
                        onClick={() => setPlacement(key)}
                      >
                        <strong>{spec.label}</strong>
                        <span>{spec.description}</span>
                        <span style={{ fontWeight: 700, color: 'var(--accent)', marginTop: 4 }}>
                          Desde {formatUYU(spec.cpcUYU)}/clic · CTR ~{spec.ctrEstimate}%
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="form-grid-2">
                <div className="field-group">
                  <label className="field-label">2. Objetivo principal</label>
                  <select
                    className="field-select"
                    value={objective}
                    onChange={(e) => setObjective(e.target.value as AdObjective)}
                  >
                    {(Object.keys(OBJECTIVE_INFO) as AdObjective[]).map((key) => (
                      <option key={key} value={key}>
                        {OBJECTIVE_INFO[key].label}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="field-group">
                  <label className="field-label">3. Franja horaria</label>
                  <select
                    className="field-select"
                    value={daypart}
                    onChange={(e) => setDaypart(e.target.value as AdDaypart)}
                  >
                    {(Object.keys(DAYPART_INFO) as AdDaypart[]).map((key) => (
                      <option key={key} value={key}>
                        {DAYPART_INFO[key]}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="field-group">
                <label className="field-label">
                  4. Segmentación por barrios de Montevideo ({targetNeighborhoods.length} seleccionados)
                </label>
                <div
                  className="chip-select-wrap"
                  style={{
                    maxHeight: 168,
                    overflowY: 'auto',
                    padding: 8,
                    borderRadius: 14,
                    border: '1px solid var(--border-subtle)',
                    background: 'var(--surface-subtle)',
                  }}
                >
                  {ALL_NEIGHBORHOODS.map((barrio) => {
                    const selected = targetNeighborhoods.includes(barrio);
                    return (
                      <button
                        key={barrio}
                        type="button"
                        className={`chip-select-btn ${selected ? 'is-selected' : ''}`}
                        onClick={() => toggleNeighborhood(barrio)}
                      >
                        {barrio}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="form-grid-2">
                <div className="field-group">
                  <label className="field-label">
                    5. Presupuesto diario: <strong>{formatUYU(dailyBudgetUYU)} / día</strong>
                  </label>
                  <input
                    type="range"
                    className="range-slider"
                    min={450}
                    max={5000}
                    step={50}
                    value={dailyBudgetUYU}
                    onChange={(e) => setDailyBudgetUYU(Number(e.target.value))}
                  />
                </div>

                <div className="field-group">
                  <label className="field-label">Duración & Modelo de puja</label>
                  <div className="action-row">
                    {[3, 7, 14, 30].map((d) => (
                      <button
                        key={d}
                        type="button"
                        className={`btn-sm ${durationDays === d ? 'is-primary' : ''}`}
                        onClick={() => setDurationDays(d)}
                      >
                        {d}d
                      </button>
                    ))}
                    <select
                      className="field-select"
                      style={{ width: 90, padding: '6px 8px' }}
                      value={bidModel}
                      onChange={(e) => setBidModel(e.target.value as 'CPC' | 'CPM')}
                    >
                      <option value="CPC">CPC</option>
                      <option value="CPM">CPM</option>
                    </select>
                  </div>
                </div>
              </div>

              <div className="form-grid-2">
                <div className="field-group">
                  <label className="field-label">Nombre interno de la campaña</label>
                  <input
                    className="field-input"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    required
                  />
                </div>
                <div className="field-group">
                  <label className="field-label">Botón CTA</label>
                  <input
                    className="field-input"
                    value={ctaLabel}
                    onChange={(e) => setCtaLabel(e.target.value)}
                  />
                </div>
                <div className="field-group full-span">
                  <label className="field-label">Mensaje promocional visible en el mapa</label>
                  <input
                    className="field-input"
                    value={headline}
                    onChange={(e) => setHeadline(e.target.value)}
                    maxLength={96}
                    required
                  />
                </div>
              </div>

              <label
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: 9,
                  fontSize: 13,
                  fontWeight: 600,
                  cursor: 'pointer',
                }}
              >
                <input
                  type="checkbox"
                  checked={activateImmediately}
                  onChange={(e) => setActivateImmediately(e.target.checked)}
                />
                <span>Activar al instante en el mapa (modo prueba inmediato sin espera de revisión)</span>
              </label>
            </div>

            {/* Columna derecha: Vista previa en vivo + Calculadora */}
            <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
              <div className="ad-live-preview-box">
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                  <span style={{ fontSize: 11.5, fontWeight: 700, color: 'var(--text-muted)' }}>
                    VISTA PREVIA EN VIVO ({placementSpec.short.toUpperCase()})
                  </span>
                  <span className="sponsored-inline-badge">
                    <Sparkles size={11} /> Patrocinado
                  </span>
                </div>

                {/* Simulación de pin destacado + tarjeta */}
                <div
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: 14,
                    padding: 12,
                    borderRadius: 16,
                    background: 'var(--surface-solid)',
                    border: '1px solid var(--border-subtle)',
                    boxShadow: 'var(--shadow-sm)',
                  }}
                >
                  <div style={{ position: 'relative', flexShrink: 0 }}>
                    <span className="mvd-marker-ad-pill" style={{ position: 'static', transform: 'none', display: 'block', marginBottom: 4, textAlign: 'center' }}>
                      Ad
                    </span>
                    <div
                      className="mvd-marker-disc"
                      style={{
                        backgroundColor: restaurant.brandColor,
                        boxShadow: '0 0 0 3px #f59e0b, 0 0 0 7px rgba(245, 158, 11, 0.2)',
                      }}
                    >
                      <div className="mvd-marker-logo-clip">
                        <RestaurantLogo restaurant={restaurant} size={40} rounded="circle" />
                      </div>
                      <span className={`mvd-marker-status ${restaurant.isOpen ? 'is-open' : 'is-closed'}`} />
                    </div>
                  </div>

                  <div style={{ minWidth: 0, flex: 1 }}>
                    <div style={{ fontWeight: 700, fontSize: 14 }}>{restaurant.name}</div>
                    <div style={{ fontSize: 12, color: 'var(--text-muted)', marginTop: 2 }}>
                      {formatRestaurantCategories(restaurant)} · {restaurant.neighborhood} · ★{' '}
                      {restaurant.rating.toFixed(1)}
                    </div>
                    <div className="sponsored-promo-banner" style={{ marginTop: 8, padding: '6px 10px' }}>
                      <Megaphone size={13} style={{ flexShrink: 0 }} />
                      <span style={{ overflow: 'hidden', textOverflow: 'ellipsis' }}>{headline}</span>
                    </div>
                  </div>
                </div>

                <div style={{ fontSize: 12, color: 'var(--text-secondary)' }}>
                  Audiencia: <strong>{targetNeighborhoods.join(', ')}</strong> · {DAYPART_INFO[daypart]}
                </div>
              </div>

              {/* Estimador en tiempo real */}
              <div className="ad-estimator-grid">
                <div className="ad-est-cell">
                  <span>Impresiones estimadas</span>
                  <strong>{projection.estimatedImpressions.toLocaleString('es-UY')}</strong>
                </div>
                <div className="ad-est-cell">
                  <span>Clics estimados</span>
                  <strong>{projection.estimatedClicks.toLocaleString('es-UY')}</strong>
                </div>
                <div className="ad-est-cell">
                  <span>Visitas al local</span>
                  <strong>~{projection.estimatedVisits}</strong>
                </div>
                <div className="ad-est-cell">
                  <span>ROAS proyectado</span>
                  <strong style={{ color: 'var(--status-open)' }}>{projection.projectedRoas.toFixed(1)}x</strong>
                </div>
              </div>

              <div
                style={{
                  padding: '12px 14px',
                  borderRadius: 14,
                  background: 'var(--surface-subtle)',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                }}
              >
                <div>
                  <div style={{ fontSize: 11.5, color: 'var(--text-muted)' }}>
                    Inversión total ({durationDays} días)
                  </div>
                  <strong style={{ fontSize: 20, fontFamily: 'var(--font-display)' }}>
                    {formatUYU(projection.totalBudget)}
                  </strong>
                </div>

                <button id="launch-paid-ad-btn" type="submit" className="btn-primary-action">
                  <Rocket size={15} />
                  <span>{activateImmediately ? 'Lanzar anuncio' : 'Enviar a revisión'}</span>
                </button>
              </div>
            </div>
          </form>
        )}
      </article>

      {/* Lista de campañas existentes del local */}
      <article className="panel-card">
        <div className="panel-card-header">
          <div>
            <h3>Tus Campañas ({campaigns.length})</h3>
            <p>Controlá presupuesto, estado y resultados en tiempo real</p>
          </div>
        </div>

        {campaigns.length === 0 ? (
          <p style={{ margin: 0, fontSize: 13.5, color: 'var(--text-muted)' }}>
            Todavía no lanzaste campañas para {restaurant.name}. Usá el estudio de arriba para destacar
            tu marca en el mapa.
          </p>
        ) : (
          <div className="table-scroll">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Campaña</th>
                  <th>Formato</th>
                  <th>Gasto / Total</th>
                  <th>Impresiones & Clics</th>
                  <th>Estado</th>
                  <th>Acciones</th>
                </tr>
              </thead>
              <tbody>
                {campaigns.map((ad) => {
                  const ctr = ad.impressions > 0 ? ((ad.clicks / ad.impressions) * 100).toFixed(1) : '0.0';
                  return (
                    <tr key={ad.id}>
                      <td>
                        <strong>{ad.name}</strong>
                        <div style={{ fontSize: 12, color: 'var(--text-muted)' }}>{ad.headline}</div>
                      </td>
                      <td>{PLACEMENT_INFO[ad.placement].short}</td>
                      <td>
                        <strong>{formatUYU(ad.spentUYU)}</strong>
                        <div style={{ fontSize: 11.5, color: 'var(--text-muted)' }}>
                          de {formatUYU(ad.totalBudgetUYU)} ({formatUYU(ad.dailyBudgetUYU)}/día)
                        </div>
                      </td>
                      <td>
                        <div>{ad.impressions.toLocaleString('es-UY')} imp.</div>
                        <div style={{ fontSize: 11.5, color: 'var(--text-muted)' }}>
                          {ad.clicks.toLocaleString('es-UY')} clics · CTR {ctr}%
                        </div>
                      </td>
                      <td>
                        <span
                          className={`status-pill ${
                            ad.status === 'active'
                              ? 'is-success'
                              : ad.status === 'pending_review'
                              ? 'is-warning'
                              : 'is-neutral'
                          }`}
                        >
                          {ad.status === 'active'
                            ? 'Activa'
                            : ad.status === 'pending_review'
                            ? 'En revisión'
                            : ad.status === 'paused'
                            ? 'Pausada'
                            : ad.status}
                        </span>
                      </td>
                      <td>
                        <div className="action-row">
                          {ad.status === 'active' ? (
                            <button
                              type="button"
                              className="btn-sm"
                              onClick={() => {
                                onUpdateCampaignStatus(ad.id, 'paused');
                                onNotify(`Campaña "${ad.name}" pausada`);
                              }}
                            >
                              <PauseCircle size={14} /> Pausar
                            </button>
                          ) : (
                            <button
                              type="button"
                              className="btn-sm is-primary"
                              onClick={() => {
                                onUpdateCampaignStatus(ad.id, 'active');
                                onNotify(`Campaña "${ad.name}" activada`);
                              }}
                            >
                              <PlayCircle size={14} /> Activar
                            </button>
                          )}

                          <button
                            type="button"
                            className="btn-sm"
                            onClick={() => {
                              onBoostBudget(ad.id, 500);
                              onNotify(`Presupuesto diario aumentado en +$U 500`);
                            }}
                            title="Aumentar presupuesto diario"
                          >
                            <CheckCircle2 size={14} /> +$U 500/d
                          </button>

                          <button
                            type="button"
                            className="btn-sm is-danger"
                            onClick={() => {
                              onDeleteCampaign(ad.id);
                              onNotify('Campaña eliminada');
                            }}
                            aria-label="Eliminar campaña"
                          >
                            <Trash2 size={14} />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </article>
    </div>
  );
}
