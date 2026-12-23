import { useMemo, useState } from 'react';
import {
  ArrowDown,
  ArrowUp,
  Check,
  Copy,
  Eye,
  EyeOff,
  ImagePlus,
  Pencil,
  Percent,
  Plus,
  Search,
  Sparkles,
  Trash2,
  Upload,
  Utensils,
  X,
} from 'lucide-react';
import type { DishTag, MenuDish, Restaurant } from '../../types/restaurant';
import { formatUYU } from '../../utils/geo';
import { uploadAppAssetLogo } from '../../lib/supabaseSync';

interface MenuManagerStudioProps {
  restaurant: Restaurant;
  onAddDish: (restaurantId: string, dish: MenuDish) => void;
  onUpdateDish: (restaurantId: string, dishId: string, patch: Partial<MenuDish>) => void;
  onDeleteDish: (restaurantId: string, dishId: string) => void;
  onUpdateRestaurant: (id: string, patch: Partial<Restaurant>) => void;
  onNotify: (msg: string) => void;
}

const ALL_DISH_TAGS: DishTag[] = ['Más pedido', 'Vegano', 'Sin TACC', 'De autor', 'Picante'];

type MenuFilter =
  | 'all'
  | 'Entradas'
  | 'Principales'
  | 'Bebidas & Postres'
  | 'promos'
  | 'paused';

interface DishDraft {
  name: string;
  priceUYU: string;
  section: MenuDish['section'];
  description: string;
  image: string;
  tags: DishTag[];
  isAvailable: boolean;
  isPromo: boolean;
  promoBadge: string;
  promoItems: string[];
}

function createEmptyDraft(): DishDraft {
  return {
    name: '',
    priceUYU: '490',
    section: 'Principales',
    description: '',
    image: '',
    tags: [],
    isAvailable: true,
    isPromo: false,
    promoBadge: 'PROMO ESPECIAL',
    promoItems: [],
  };
}

function dishToDraft(dish: MenuDish): DishDraft {
  return {
    name: dish.name,
    priceUYU: String(dish.priceUYU),
    section: dish.section,
    description: dish.description,
    image: dish.image ?? '',
    tags: [...dish.tags],
    isAvailable: dish.isAvailable !== false,
    isPromo: Boolean(dish.isPromo),
    promoBadge: dish.promoBadge || 'PROMO ESPECIAL',
    promoItems: dish.promoItems ? [...dish.promoItems] : [],
  };
}

export function MenuManagerStudio({
  restaurant,
  onAddDish,
  onUpdateDish,
  onDeleteDish,
  onUpdateRestaurant,
  onNotify,
}: MenuManagerStudioProps) {
  const [searchQuery, setSearchQuery] = useState('');
  const [sectionFilter, setSectionFilter] = useState<MenuFilter>('all');
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  // Modal de creación / edición completa de plato o promoción
  const [editorOpen, setEditorOpen] = useState(false);
  const [editingDishId, setEditingDishId] = useState<string | null>(null);
  const [draft, setDraft] = useState<DishDraft>(createEmptyDraft);
  const [promoItemInput, setPromoItemInput] = useState('');
  const [uploadingImage, setUploadingImage] = useState(false);

  // Ajuste masivo de precios
  const [bulkOpen, setBulkOpen] = useState(false);
  const [bulkMode, setBulkMode] = useState<'percent' | 'fixed'>('percent');
  const [bulkAmount, setBulkAmount] = useState('10');
  const [bulkScope, setBulkScope] = useState<'all' | MenuDish['section']>('all');

  const dishes = restaurant.featuredDishes;

  const stats = useMemo(() => {
    const active = dishes.filter((d) => d.isAvailable !== false).length;
    const paused = dishes.length - active;
    const promos = dishes.filter((d) => Boolean(d.isPromo)).length;
    return { total: dishes.length, active, paused, promos };
  }, [dishes]);

  const filteredDishes = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return dishes.filter((d) => {
      if (sectionFilter === 'promos' && !d.isPromo) return false;
      if (sectionFilter === 'paused' && d.isAvailable !== false) return false;
      if (
        sectionFilter !== 'all' &&
        sectionFilter !== 'promos' &&
        sectionFilter !== 'paused' &&
        d.section !== sectionFilter
      ) {
        return false;
      }
      if (!q) return true;
      return (
        d.name.toLowerCase().includes(q) ||
        d.description.toLowerCase().includes(q) ||
        d.section.toLowerCase().includes(q) ||
        d.tags.some((t) => t.toLowerCase().includes(q)) ||
        (d.promoBadge?.toLowerCase().includes(q) ?? false)
      );
    });
  }, [dishes, searchQuery, sectionFilter]);

  const openCreateEditor = (asPromo = false) => {
    setEditingDishId(null);
    setDraft({
      ...createEmptyDraft(),
      isPromo: asPromo,
      promoBadge: asPromo ? 'PROMO ESPECIAL' : 'PROMO ESPECIAL',
    });
    setPromoItemInput('');
    setEditorOpen(true);
  };

  const openEditEditor = (dish: MenuDish) => {
    setEditingDishId(dish.id);
    setDraft(dishToDraft(dish));
    setPromoItemInput('');
    setEditorOpen(true);
  };

  const closeEditor = () => {
    setEditorOpen(false);
    setEditingDishId(null);
    setPromoItemInput('');
  };

  const handleUploadImage = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadingImage(true);
    try {
      const url = await uploadAppAssetLogo(file, 'dishes');
      setDraft((prev) => ({ ...prev, image: url }));
      onNotify('Foto del plato cargada correctamente');
    } catch {
      onNotify('No se pudo subir la foto. Intentá con PNG, JPG o WebP.');
    } finally {
      setUploadingImage(false);
      e.target.value = '';
    }
  };

  const handleToggleTag = (tag: DishTag) => {
    setDraft((prev) => ({
      ...prev,
      tags: prev.tags.includes(tag) ? prev.tags.filter((t) => t !== tag) : [...prev.tags, tag],
    }));
  };

  const handleAddPromoItem = () => {
    const clean = promoItemInput.trim();
    if (!clean) return;
    setDraft((prev) => ({
      ...prev,
      promoItems: [...prev.promoItems, clean],
    }));
    setPromoItemInput('');
  };

  const handleRemovePromoItem = (index: number) => {
    setDraft((prev) => ({
      ...prev,
      promoItems: prev.promoItems.filter((_, i) => i !== index),
    }));
  };

  const handleSaveEditor = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanName = draft.name.trim();
    if (!cleanName) return;

    const parsedPrice = Math.max(1, Math.round(Number(draft.priceUYU) || 0));
    const cleanPromoItems = draft.isPromo
      ? draft.promoItems.map((i) => i.trim()).filter(Boolean)
      : undefined;

    const payload: Omit<MenuDish, 'id'> = {
      name: cleanName,
      priceUYU: parsedPrice,
      section: draft.section,
      description: draft.description.trim() || 'Preparación del día de nuestra cocina.',
      tags: draft.tags,
      image: draft.image.trim() || undefined,
      isAvailable: draft.isAvailable,
      isPromo: draft.isPromo || undefined,
      promoBadge: draft.isPromo ? draft.promoBadge.trim() || 'PROMO ESPECIAL' : undefined,
      promoItems: cleanPromoItems && cleanPromoItems.length > 0 ? cleanPromoItems : undefined,
    };

    if (editingDishId) {
      onUpdateDish(restaurant.id, editingDishId, payload);
      onNotify(`"${cleanName}" actualizado en vivo en el mapa`);
    } else {
      const created: MenuDish = {
        id: `dish-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        ...payload,
      };
      onAddDish(restaurant.id, created);
      onNotify(`"${cleanName}" publicado en tu menú`);
    }

    closeEditor();
  };

  const handleDuplicateDish = (dish: MenuDish) => {
    const cloned: MenuDish = {
      ...dish,
      id: `dish-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      name: `${dish.name} (copia)`,
      tags: [...dish.tags],
      promoItems: dish.promoItems ? [...dish.promoItems] : undefined,
    };
    onAddDish(restaurant.id, cloned);
    onNotify(`"${dish.name}" duplicado · Tocá Editar para ajustarlo`);
  };

  const handleToggleAvailability = (dish: MenuDish) => {
    const nextAvailable = dish.isAvailable === false;
    onUpdateDish(restaurant.id, dish.id, { isAvailable: nextAvailable });
    onNotify(
      nextAvailable
        ? `"${dish.name}" volvió a estar visible en el menú`
        : `"${dish.name}" pausado (oculto temporalmente a clientes)`
    );
  };

  const handleMoveDish = (dishId: string, direction: 'up' | 'down') => {
    const currentIndex = dishes.findIndex((d) => d.id === dishId);
    if (currentIndex === -1) return;
    const targetIndex = direction === 'up' ? currentIndex - 1 : currentIndex + 1;
    if (targetIndex < 0 || targetIndex >= dishes.length) return;

    const reordered = [...dishes];
    const [moved] = reordered.splice(currentIndex, 1);
    reordered.splice(targetIndex, 0, moved);
    onUpdateRestaurant(restaurant.id, { featuredDishes: reordered });
    onNotify(`Orden de "${moved.name}" actualizado`);
  };

  const handleApplyBulkPrice = (e: React.FormEvent) => {
    e.preventDefault();
    const numeric = Number(bulkAmount);
    if (!Number.isFinite(numeric) || numeric === 0) return;

    let changedCount = 0;
    const updated = dishes.map((dish) => {
      if (bulkScope !== 'all' && dish.section !== bulkScope) return dish;
      changedCount += 1;
      const rawNext =
        bulkMode === 'percent'
          ? Math.round((dish.priceUYU * (1 + numeric / 100)) / 5) * 5
          : Math.round(dish.priceUYU + numeric);
      return {
        ...dish,
        priceUYU: Math.max(10, rawNext),
      };
    });

    if (changedCount === 0) {
      onNotify('No hay platos en la sección seleccionada');
      return;
    }

    onUpdateRestaurant(restaurant.id, { featuredDishes: updated });
    setBulkOpen(false);
    onNotify(
      `Precios actualizados en ${changedCount} ${changedCount === 1 ? 'plato' : 'platos'} (${
        bulkMode === 'percent'
          ? `${numeric > 0 ? '+' : ''}${numeric}%`
          : `${numeric > 0 ? '+' : ''}$U ${numeric}`
      })`
    );
  };

  const canReorder = sectionFilter === 'all' && !searchQuery.trim();

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
      {/* Resumen rápido del menú */}
      <section className="kpi-grid" aria-label="Resumen de la carta">
        <div className="kpi-card">
          <div className="kpi-card-top">
            <span className="kpi-label">Total en carta</span>
            <span className="kpi-icon">
              <Utensils size={16} />
            </span>
          </div>
          <div className="kpi-value">{stats.total}</div>
          <div className="kpi-sub">Sincronizados al instante con el mapa</div>
        </div>

        <div className="kpi-card">
          <div className="kpi-card-top">
            <span className="kpi-label">Activos ahora</span>
            <span className="kpi-icon is-green">
              <Eye size={16} />
            </span>
          </div>
          <div className="kpi-value">{stats.active}</div>
          <div className="kpi-sub">Visibles para los clientes</div>
        </div>

        <div className="kpi-card">
          <div className="kpi-card-top">
            <span className="kpi-label">Promos destacadas</span>
            <span className="kpi-icon is-amber">
              <Sparkles size={16} />
            </span>
          </div>
          <div className="kpi-value">{stats.promos}</div>
          <div className="kpi-sub">Con tarjeta dorada en el menú</div>
        </div>

        <div className="kpi-card">
          <div className="kpi-card-top">
            <span className="kpi-label">Pausados / Agotados</span>
            <span className="kpi-icon is-blue">
              <EyeOff size={16} />
            </span>
          </div>
          <div className="kpi-value">{stats.paused}</div>
          <div className="kpi-sub">Ocultos sin perder foto ni datos</div>
        </div>
      </section>

      {/* Barra de herramientas del Gestor de Menú */}
      <article className="panel-card">
        <div
          className="panel-card-header"
          style={{ flexWrap: 'wrap', gap: 12, alignItems: 'center' }}
        >
          <div>
            <h3>Gestor Completo del Menú</h3>
            <p>
              Editá precios, fotos, descripciones, promociones, disponibilidad y orden en tiempo
              real.
            </p>
          </div>

          <div className="action-row" style={{ flexWrap: 'wrap' }}>
            <button
              id="menu-bulk-price-toggle-btn"
              type="button"
              className="btn-sm"
              onClick={() => setBulkOpen((prev) => !prev)}
            >
              <Percent size={14} />
              <span>Ajuste masivo</span>
            </button>

            <button
              id="menu-new-promo-btn"
              type="button"
              className="btn-sm"
              style={{
                borderColor: 'rgba(245, 158, 11, 0.45)',
                color: '#d97706',
              }}
              onClick={() => openCreateEditor(true)}
            >
              <Sparkles size={14} />
              <span>Nueva promo</span>
            </button>

            <button
              id="menu-new-dish-btn"
              type="button"
              className="btn-primary-action"
              onClick={() => openCreateEditor(false)}
            >
              <Plus size={15} />
              <span>Nuevo plato</span>
            </button>
          </div>
        </div>

        {/* Panel colapsable de ajuste masivo de precios */}
        {bulkOpen && (
          <form
            onSubmit={handleApplyBulkPrice}
            style={{
              marginBottom: 14,
              padding: 14,
              borderRadius: 14,
              background: 'var(--surface-subtle)',
              border: '1px solid var(--border-subtle)',
              display: 'flex',
              flexDirection: 'column',
              gap: 10,
            }}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <strong style={{ fontSize: 13 }}>Ajuste masivo de precios</strong>
              <button
                type="button"
                className="btn-sm"
                style={{ width: 28, height: 28, padding: 0 }}
                onClick={() => setBulkOpen(false)}
                aria-label="Cerrar ajuste masivo"
              >
                <X size={14} />
              </button>
            </div>

            <div className="form-grid-2">
              <div className="field-group">
                <label className="field-label">Aplicar a</label>
                <select
                  className="field-select"
                  value={bulkScope}
                  onChange={(e) => setBulkScope(e.target.value as 'all' | MenuDish['section'])}
                >
                  <option value="all">Toda la carta ({dishes.length})</option>
                  <option value="Entradas">Solo Entradas</option>
                  <option value="Principales">Solo Principales</option>
                  <option value="Bebidas & Postres">Solo Bebidas & Postres</option>
                </select>
              </div>

              <div className="field-group">
                <label className="field-label">Tipo de ajuste</label>
                <select
                  className="field-select"
                  value={bulkMode}
                  onChange={(e) => setBulkMode(e.target.value as 'percent' | 'fixed')}
                >
                  <option value="percent">Porcentaje (% — redondea a $U 5)</option>
                  <option value="fixed">Monto fijo ($U)</option>
                </select>
              </div>
            </div>

            <div style={{ display: 'flex', gap: 8, alignItems: 'flex-end', flexWrap: 'wrap' }}>
              <div className="field-group" style={{ flex: 1, minWidth: 140 }}>
                <label className="field-label">
                  Valor ({bulkMode === 'percent' ? 'ej. 10 o -10' : 'ej. 50 o -50'})
                </label>
                <input
                  type="number"
                  required
                  className="field-input"
                  value={bulkAmount}
                  onChange={(e) => setBulkAmount(e.target.value)}
                />
              </div>

              <button type="submit" className="btn-primary-action" style={{ height: 42 }}>
                <Check size={15} />
                <span>Aplicar ajuste</span>
              </button>
            </div>
          </form>
        )}

        {/* Buscador y filtros por sección */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: 10, marginBottom: 14 }}>
          <div style={{ position: 'relative' }}>
            <Search
              size={15}
              style={{
                position: 'absolute',
                left: 12,
                top: '50%',
                transform: 'translateY(-50%)',
                color: 'var(--text-muted)',
                pointerEvents: 'none',
              }}
            />
            <input
              id="menu-search-input"
              type="search"
              className="field-input"
              style={{ paddingLeft: 36, width: '100%' }}
              placeholder="Buscar por nombre, ingrediente, etiqueta o promo..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
            />
          </div>

          <div
            style={{
              display: 'flex',
              gap: 6,
              overflowX: 'auto',
              paddingBottom: 2,
              scrollbarWidth: 'none',
            }}
          >
            {(
              [
                { id: 'all', label: `Todos (${dishes.length})` },
                {
                  id: 'Entradas',
                  label: `Entradas (${dishes.filter((d) => d.section === 'Entradas').length})`,
                },
                {
                  id: 'Principales',
                  label: `Principales (${dishes.filter((d) => d.section === 'Principales').length})`,
                },
                {
                  id: 'Bebidas & Postres',
                  label: `Bebidas & Postres (${
                    dishes.filter((d) => d.section === 'Bebidas & Postres').length
                  })`,
                },
                { id: 'promos', label: `Promos (${stats.promos})` },
                { id: 'paused', label: `Pausados (${stats.paused})` },
              ] as { id: MenuFilter; label: string }[]
            ).map((chip) => (
              <button
                key={chip.id}
                type="button"
                className={`btn-sm ${sectionFilter === chip.id ? 'is-primary' : ''}`}
                style={{ whiteSpace: 'nowrap', flexShrink: 0 }}
                onClick={() => setSectionFilter(chip.id)}
              >
                {chip.label}
              </button>
            ))}
          </div>
        </div>

        {/* Lista completa de platos */}
        {filteredDishes.length === 0 ? (
          <div
            style={{
              textAlign: 'center',
              padding: '32px 16px',
              borderRadius: 16,
              border: '1px dashed var(--border-subtle)',
              color: 'var(--text-muted)',
            }}
          >
            <p style={{ margin: '0 0 12px', fontWeight: 600 }}>
              {dishes.length === 0
                ? 'Todavía no cargaste platos en tu carta.'
                : 'No encontramos platos con ese filtro.'}
            </p>
            <button
              type="button"
              className="btn-primary-action"
              onClick={() => {
                if (dishes.length === 0) {
                  openCreateEditor(false);
                } else {
                  setSearchQuery('');
                  setSectionFilter('all');
                }
              }}
            >
              {dishes.length === 0 ? (
                <>
                  <Plus size={15} />
                  <span>Cargar mi primer plato</span>
                </>
              ) : (
                <span>Mostrar toda la carta</span>
              )}
            </button>
          </div>
        ) : (
          <div className="dish-list">
            {filteredDishes.map((dish, idx) => {
              const isPaused = dish.isAvailable === false;
              const isConfirmingDelete = confirmDeleteId === dish.id;
              return (
                <div
                  key={dish.id}
                  className="dish-item"
                  style={{
                    opacity: isPaused ? 0.68 : 1,
                    borderColor: dish.isPromo
                      ? 'rgba(245, 158, 11, 0.45)'
                      : isPaused
                        ? 'var(--border-subtle)'
                        : undefined,
                  }}
                >
                  <div className="dish-item-row" style={{ alignItems: 'flex-start' }}>
                    {dish.image ? (
                      <img
                        src={dish.image}
                        alt={dish.name}
                        className="dish-thumb"
                        loading="lazy"
                      />
                    ) : (
                      <div
                        className="dish-thumb"
                        style={{
                          display: 'grid',
                          placeItems: 'center',
                          background: 'var(--surface-subtle)',
                          color: 'var(--text-muted)',
                        }}
                        aria-hidden="true"
                      >
                        <ImagePlus size={18} />
                      </div>
                    )}

                    <div className="dish-content" style={{ minWidth: 0, flex: 1 }}>
                      <div
                        className="dish-top"
                        style={{ alignItems: 'flex-start', gap: 8, flexWrap: 'wrap' }}
                      >
                        <div style={{ minWidth: 0, flex: 1 }}>
                          <div
                            style={{
                              display: 'flex',
                              alignItems: 'center',
                              gap: 6,
                              flexWrap: 'wrap',
                            }}
                          >
                            <h4 className="dish-name">{dish.name}</h4>
                            {dish.isPromo && (
                              <span
                                className="status-pill is-warning"
                                style={{ fontSize: 10.5, padding: '2px 7px' }}
                              >
                                <Sparkles size={10} /> {dish.promoBadge || 'PROMO'}
                              </span>
                            )}
                            {isPaused && (
                              <span
                                className="status-pill is-neutral"
                                style={{ fontSize: 10.5, padding: '2px 7px' }}
                              >
                                Pausado
                              </span>
                            )}
                          </div>
                          <span style={{ fontSize: 11.5, color: 'var(--text-muted)' }}>
                            {dish.section}
                          </span>
                        </div>

                        <span className="dish-price" style={{ fontSize: 15 }}>
                          {formatUYU(dish.priceUYU)}
                        </span>
                      </div>

                      <p className="dish-desc" style={{ marginTop: 4 }}>
                        {dish.description}
                      </p>

                      {dish.isPromo && dish.promoItems && dish.promoItems.length > 0 && (
                        <div
                          style={{
                            display: 'flex',
                            flexWrap: 'wrap',
                            gap: 5,
                            marginTop: 6,
                          }}
                        >
                          {dish.promoItems.map((item, i) => (
                            <span
                              key={`${dish.id}-pi-${i}`}
                              style={{
                                fontSize: 11,
                                fontWeight: 600,
                                padding: '2px 8px',
                                borderRadius: 999,
                                background: 'rgba(245, 158, 11, 0.12)',
                                color: '#b45309',
                              }}
                            >
                              • {item}
                            </span>
                          ))}
                        </div>
                      )}

                      {dish.tags.length > 0 && (
                        <div className="dish-tags" style={{ marginTop: 6 }}>
                          {dish.tags.map((tag) => (
                            <span key={tag} className="dish-tag">
                              {tag}
                            </span>
                          ))}
                        </div>
                      )}

                      {/* Barra de acciones completas del plato */}
                      <div
                        className="action-row"
                        style={{
                          marginTop: 10,
                          paddingTop: 9,
                          borderTop: '1px solid var(--border-subtle)',
                          flexWrap: 'wrap',
                          gap: 6,
                        }}
                      >
                        <button
                          id={`edit-dish-btn-${dish.id}`}
                          type="button"
                          className="btn-sm is-primary"
                          onClick={() => openEditEditor(dish)}
                        >
                          <Pencil size={13} />
                          <span>Editar</span>
                        </button>

                        <button
                          type="button"
                          className="btn-sm"
                          onClick={() => handleToggleAvailability(dish)}
                          title={
                            isPaused
                              ? 'Volver a mostrar en la carta pública'
                              : 'Pausar temporalmente (sin borrar)'
                          }
                        >
                          {isPaused ? <Eye size={13} /> : <EyeOff size={13} />}
                          <span>{isPaused ? 'Activar' : 'Pausar'}</span>
                        </button>

                        <button
                          type="button"
                          className="btn-sm"
                          onClick={() => handleDuplicateDish(dish)}
                          title="Duplicar plato"
                        >
                          <Copy size={13} />
                          <span>Duplicar</span>
                        </button>

                        {canReorder && dishes.length > 1 && (
                          <div style={{ display: 'inline-flex', gap: 4 }}>
                            <button
                              type="button"
                              className="btn-sm"
                              style={{ width: 32, padding: 0 }}
                              disabled={idx === 0}
                              onClick={() => handleMoveDish(dish.id, 'up')}
                              aria-label={`Subir ${dish.name}`}
                              title="Subir en la carta"
                            >
                              <ArrowUp size={13} />
                            </button>
                            <button
                              type="button"
                              className="btn-sm"
                              style={{ width: 32, padding: 0 }}
                              disabled={idx === dishes.length - 1}
                              onClick={() => handleMoveDish(dish.id, 'down')}
                              aria-label={`Bajar ${dish.name}`}
                              title="Bajar en la carta"
                            >
                              <ArrowDown size={13} />
                            </button>
                          </div>
                        )}

                        {isConfirmingDelete ? (
                          <div
                            style={{
                              display: 'inline-flex',
                              alignItems: 'center',
                              gap: 4,
                              marginLeft: 'auto',
                            }}
                          >
                            <button
                              type="button"
                              className="btn-sm is-danger"
                              onClick={() => {
                                onDeleteDish(restaurant.id, dish.id);
                                setConfirmDeleteId(null);
                                onNotify(`Plato "${dish.name}" eliminado`);
                              }}
                            >
                              Confirmar borrado
                            </button>
                            <button
                              type="button"
                              className="btn-sm"
                              onClick={() => setConfirmDeleteId(null)}
                            >
                              Cancelar
                            </button>
                          </div>
                        ) : (
                          <button
                            type="button"
                            className="btn-sm is-danger"
                            style={{ marginLeft: 'auto' }}
                            onClick={() => setConfirmDeleteId(dish.id)}
                            aria-label={`Eliminar ${dish.name}`}
                            title="Eliminar plato"
                          >
                            <Trash2 size={13} />
                          </button>
                        )}
                      </div>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </article>

      {/* Modal completo de Crear / Editar Plato o Promoción */}
      {editorOpen && (
        <div
          className="dish-detail-backdrop"
          role="dialog"
          aria-modal="true"
          aria-labelledby="dish-editor-modal-title"
          style={{
            position: 'fixed',
            inset: 0,
            zIndex: 90,
            background: 'rgba(15, 23, 42, 0.56)',
            backdropFilter: 'blur(8px)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            padding: 14,
          }}
          onClick={closeEditor}
        >
          <div
            style={{
              width: '100%',
              maxWidth: 560,
              maxHeight: '90dvh',
              overflowY: 'auto',
              borderRadius: 20,
              background: 'var(--surface-solid)',
              border: '1px solid var(--border-subtle)',
              boxShadow: '0 24px 64px rgba(15, 23, 42, 0.35)',
              padding: 20,
              display: 'flex',
              flexDirection: 'column',
              gap: 14,
            }}
            onClick={(e) => e.stopPropagation()}
          >
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                gap: 10,
                paddingBottom: 10,
                borderBottom: '1px solid var(--border-subtle)',
              }}
            >
              <div>
                <h3
                  id="dish-editor-modal-title"
                  style={{ margin: 0, fontSize: 17, fontFamily: 'var(--font-display)' }}
                >
                  {editingDishId ? 'Editar plato del menú' : 'Nuevo plato o promoción'}
                </h3>
                <p style={{ margin: '2px 0 0', fontSize: 12, color: 'var(--text-muted)' }}>
                  Los cambios se sincronizan al instante en el mapa de Nos vemos.
                </p>
              </div>
              <button
                type="button"
                className="btn-sm"
                style={{ width: 34, height: 34, padding: 0, borderRadius: '50%' }}
                onClick={closeEditor}
                aria-label="Cerrar editor"
              >
                <X size={16} />
              </button>
            </div>

            <form
              onSubmit={handleSaveEditor}
              style={{ display: 'flex', flexDirection: 'column', gap: 14 }}
            >
              <div className="field-group">
                <label className="field-label" htmlFor="dish-editor-name">
                  Nombre del plato o combo *
                </label>
                <input
                  id="dish-editor-name"
                  required
                  className="field-input"
                  placeholder="Ej. Combo Mizu 24 piezas / Súper Merienda x2"
                  value={draft.name}
                  onChange={(e) => setDraft((prev) => ({ ...prev, name: e.target.value }))}
                />
              </div>

              <div className="form-grid-2">
                <div className="field-group">
                  <label className="field-label" htmlFor="dish-editor-price">
                    Precio ($U) *
                  </label>
                  <input
                    id="dish-editor-price"
                    required
                    type="number"
                    min={1}
                    className="field-input"
                    value={draft.priceUYU}
                    onChange={(e) => setDraft((prev) => ({ ...prev, priceUYU: e.target.value }))}
                  />
                </div>

                <div className="field-group">
                  <label className="field-label" htmlFor="dish-editor-section">
                    Sección de la carta
                  </label>
                  <select
                    id="dish-editor-section"
                    className="field-select"
                    value={draft.section}
                    onChange={(e) =>
                      setDraft((prev) => ({
                        ...prev,
                        section: e.target.value as MenuDish['section'],
                      }))
                    }
                  >
                    <option value="Entradas">Entradas</option>
                    <option value="Principales">Principales</option>
                    <option value="Bebidas & Postres">Bebidas & Postres</option>
                  </select>
                </div>
              </div>

              {/* Foto del plato */}
              <div className="field-group">
                <label className="field-label">Foto del plato</label>
                <div className="dish-upload-box" style={{ flexWrap: 'wrap' }}>
                  {draft.image ? (
                    <img
                      src={draft.image}
                      alt="Vista previa del plato"
                      className="dish-thumb"
                      style={{ width: 64, height: 64 }}
                    />
                  ) : null}

                  <label className="btn-sm is-primary" style={{ cursor: 'pointer' }}>
                    <Upload size={14} />
                    <span>
                      {uploadingImage
                        ? 'Subiendo foto...'
                        : draft.image
                          ? 'Cambiar foto'
                          : 'Subir foto del plato'}
                    </span>
                    <input
                      id="dish-editor-image-input"
                      type="file"
                      accept="image/png,image/jpeg,image/webp"
                      onChange={handleUploadImage}
                      style={{ display: 'none' }}
                      disabled={uploadingImage}
                    />
                  </label>

                  {draft.image && (
                    <button
                      type="button"
                      className="btn-sm is-danger"
                      onClick={() => setDraft((prev) => ({ ...prev, image: '' }))}
                    >
                      Quitar foto
                    </button>
                  )}
                </div>
              </div>

              <div className="field-group">
                <label className="field-label" htmlFor="dish-editor-desc">
                  Descripción
                </label>
                <textarea
                  id="dish-editor-desc"
                  className="field-textarea"
                  rows={3}
                  placeholder="Ingredientes, cantidad de piezas, guarnición o recomendaciones..."
                  value={draft.description}
                  onChange={(e) => setDraft((prev) => ({ ...prev, description: e.target.value }))}
                />
              </div>

              {/* Etiquetas */}
              <div className="field-group">
                <label className="field-label">Etiquetas</label>
                <div className="action-row" style={{ flexWrap: 'wrap' }}>
                  {ALL_DISH_TAGS.map((tag) => {
                    const active = draft.tags.includes(tag);
                    return (
                      <button
                        key={tag}
                        type="button"
                        className={`btn-sm ${active ? 'is-primary' : ''}`}
                        onClick={() => handleToggleTag(tag)}
                      >
                        {active && <Check size={12} />}
                        {tag}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Estado de disponibilidad */}
              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  gap: 12,
                  padding: '10px 12px',
                  borderRadius: 12,
                  background: 'var(--surface-subtle)',
                  border: '1px solid var(--border-subtle)',
                }}
              >
                <div>
                  <strong style={{ fontSize: 13, display: 'block' }}>
                    {draft.isAvailable ? 'Visible en la carta' : 'Pausado / Agotado'}
                  </strong>
                  <span style={{ fontSize: 11.5, color: 'var(--text-muted)' }}>
                    {draft.isAvailable
                      ? 'Los clientes pueden ver y consultar este plato ahora.'
                      : 'Se oculta temporalmente sin perder la foto ni los datos.'}
                  </span>
                </div>
                <button
                  type="button"
                  className={`btn-sm ${draft.isAvailable ? 'is-primary' : ''}`}
                  onClick={() =>
                    setDraft((prev) => ({ ...prev, isAvailable: !prev.isAvailable }))
                  }
                >
                  {draft.isAvailable ? <Eye size={13} /> : <EyeOff size={13} />}
                  <span>{draft.isAvailable ? 'Activo' : 'Pausado'}</span>
                </button>
              </div>

              {/* Promoción Especial */}
              <div
                style={{
                  padding: 12,
                  borderRadius: 14,
                  background: draft.isPromo
                    ? 'rgba(245, 158, 11, 0.08)'
                    : 'var(--surface-subtle)',
                  border: draft.isPromo
                    ? '1px solid rgba(245, 158, 11, 0.42)'
                    : '1px solid var(--border-subtle)',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: 10,
                }}
              >
                <div
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    gap: 10,
                  }}
                >
                  <div>
                    <strong
                      style={{
                        fontSize: 13,
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: 6,
                      }}
                    >
                      <Sparkles size={14} color="#d97706" />
                      Destacar como Promoción Especial
                    </strong>
                    <span style={{ display: 'block', fontSize: 11.5, color: 'var(--text-muted)' }}>
                      Aparece arriba de tu menú con efecto visual especial y botón directo a
                      WhatsApp.
                    </span>
                  </div>

                  <button
                    id="dish-editor-promo-toggle"
                    type="button"
                    className={`btn-sm ${draft.isPromo ? 'is-primary' : ''}`}
                    onClick={() => setDraft((prev) => ({ ...prev, isPromo: !prev.isPromo }))}
                  >
                    {draft.isPromo ? 'Activada' : 'Activar'}
                  </button>
                </div>

                {draft.isPromo && (
                  <>
                    <div className="field-group">
                      <label className="field-label" htmlFor="dish-editor-promo-badge">
                        Etiqueta de la promo
                      </label>
                      <input
                        id="dish-editor-promo-badge"
                        className="field-input"
                        placeholder="Ej. SÚPER MERIENDA X2 · PROMO ESPECIAL"
                        value={draft.promoBadge}
                        onChange={(e) =>
                          setDraft((prev) => ({ ...prev, promoBadge: e.target.value }))
                        }
                      />
                    </div>

                    <div className="field-group">
                      <label className="field-label">¿Qué incluye la promoción? (opcional)</label>
                      <div style={{ display: 'flex', gap: 6 }}>
                        <input
                          className="field-input"
                          style={{ flex: 1 }}
                          placeholder="Ej. 2 cafés a elección o 1 porción de torta"
                          value={promoItemInput}
                          onChange={(e) => setPromoItemInput(e.target.value)}
                          onKeyDown={(e) => {
                            if (e.key === 'Enter') {
                              e.preventDefault();
                              handleAddPromoItem();
                            }
                          }}
                        />
                        <button
                          type="button"
                          className="btn-sm is-primary"
                          onClick={handleAddPromoItem}
                        >
                          <Plus size={14} />
                          <span>Agregar</span>
                        </button>
                      </div>

                      {draft.promoItems.length > 0 && (
                        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, marginTop: 6 }}>
                          {draft.promoItems.map((item, idx) => (
                            <span
                              key={`${item}-${idx}`}
                              style={{
                                display: 'inline-flex',
                                alignItems: 'center',
                                gap: 5,
                                padding: '4px 9px',
                                borderRadius: 999,
                                fontSize: 11.5,
                                fontWeight: 600,
                                background: 'var(--surface-solid)',
                                border: '1px solid var(--border-subtle)',
                              }}
                            >
                              <span>{item}</span>
                              <button
                                type="button"
                                onClick={() => handleRemovePromoItem(idx)}
                                aria-label={`Quitar ${item}`}
                                style={{
                                  display: 'inline-flex',
                                  color: 'var(--text-muted)',
                                }}
                              >
                                <X size={12} />
                              </button>
                            </span>
                          ))}
                        </div>
                      )}
                    </div>
                  </>
                )}
              </div>

              <div
                style={{
                  display: 'flex',
                  gap: 8,
                  justifyContent: 'flex-end',
                  paddingTop: 8,
                  borderTop: '1px solid var(--border-subtle)',
                }}
              >
                <button type="button" className="btn-sm" onClick={closeEditor}>
                  Cancelar
                </button>
                <button
                  id="dish-editor-save-btn"
                  type="submit"
                  className="btn-primary-action"
                  disabled={uploadingImage}
                >
                  <Check size={15} />
                  <span>{editingDishId ? 'Guardar cambios' : 'Publicar en el menú'}</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
