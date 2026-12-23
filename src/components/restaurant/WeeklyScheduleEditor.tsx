import { Clock, Copy, Plus, X } from 'lucide-react';
import type { DayOfWeekKey, TimeShift } from '../../types/restaurant';
import {
  DAYS_ORDER,
  SCHEDULE_PRESETS,
  computeScheduleStatus,
  type DaySchedule,
} from '../../utils/schedule';

interface WeeklyScheduleEditorProps {
  value: DaySchedule[];
  onChange: (next: DaySchedule[]) => void;
  compact?: boolean;
}

export function WeeklyScheduleEditor({
  value,
  onChange,
  compact = false,
}: WeeklyScheduleEditorProps) {
  const liveStatus = computeScheduleStatus(value);
  const openDaysCount = value.filter((d) => d.enabled).length;

  const updateDay = (dayKey: DayOfWeekKey, updater: (day: DaySchedule) => DaySchedule) => {
    onChange(value.map((d) => (d.day === dayKey ? updater(d) : d)));
  };

  const handleToggleDay = (dayKey: DayOfWeekKey) => {
    updateDay(dayKey, (d) => ({
      ...d,
      enabled: !d.enabled,
      shifts: d.shifts.length > 0 ? d.shifts : [{ open: '11:30', close: '23:00' }],
    }));
  };

  const handleChangeShift = (
    dayKey: DayOfWeekKey,
    shiftIdx: number,
    field: keyof TimeShift,
    nextVal: string
  ) => {
    updateDay(dayKey, (d) => ({
      ...d,
      shifts: d.shifts.map((s, i) => (i === shiftIdx ? { ...s, [field]: nextVal } : s)),
    }));
  };

  const handleAddSecondShift = (dayKey: DayOfWeekKey) => {
    updateDay(dayKey, (d) => {
      if (d.shifts.length >= 2) return d;
      const first = d.shifts[0];
      const nextFirst = first
        ? { open: first.open, close: first.close > '16:00' ? '15:30' : first.close }
        : { open: '12:00', close: '15:30' };
      return {
        ...d,
        enabled: true,
        shifts: [nextFirst, { open: '19:30', close: '23:30' }],
      };
    });
  };

  const handleRemoveShift = (dayKey: DayOfWeekKey, shiftIdx: number) => {
    updateDay(dayKey, (d) => {
      if (d.shifts.length <= 1) return d;
      return {
        ...d,
        shifts: d.shifts.filter((_, i) => i !== shiftIdx),
      };
    });
  };

  const handleCopyDayToAll = (source: DaySchedule) => {
    onChange(
      value.map((d) => ({
        ...d,
        enabled: source.enabled,
        shifts: source.shifts.map((s) => ({ ...s })),
      }))
    );
  };

  return (
    <div className={`schedule-editor-card ${compact ? 'is-compact' : ''}`}>
      {/* Encabezado con estado calculado en vivo */}
      <div className="schedule-editor-top">
        <div className="schedule-live-meta">
          <Clock size={15} color="var(--accent)" />
          <strong>Horarios de atención</strong>
          <span className="schedule-days-count">
            {openDaysCount} {openDaysCount === 1 ? 'día abierto' : 'días abiertos'}
          </span>
        </div>

        <span className={`status-pill ${liveStatus.isOpen ? 'is-success' : 'is-neutral'}`}>
          <span
            className={`status-dot-sm ${liveStatus.isOpen ? 'is-open' : 'is-closed'}`}
            aria-hidden="true"
          />
          {liveStatus.label}
        </span>
      </div>

      {/* Presets rápidos profesionales */}
      <div className="schedule-presets-row" role="group" aria-label="Plantillas de horario">
        {SCHEDULE_PRESETS.map((preset) => (
          <button
            key={preset.id}
            id={`schedule-preset-${preset.id}`}
            type="button"
            className="schedule-preset-btn"
            onClick={() => onChange(preset.build())}
            title={preset.description}
          >
            {preset.label}
          </button>
        ))}
      </div>

      {/* Matriz semanal de 7 días con soporte de doble turno */}
      <div className="schedule-days-list">
        {DAYS_ORDER.map(({ key, label, short }) => {
          const item = value.find((d) => d.day === key) ?? {
            day: key,
            enabled: false,
            shifts: [{ open: '11:30', close: '23:00' }],
          };

          return (
            <div
              key={key}
              className={`schedule-day-row ${item.enabled ? 'is-open' : 'is-closed'}`}
            >
              <div className="schedule-day-left">
                <button
                  id={`schedule-toggle-${key}`}
                  type="button"
                  role="switch"
                  aria-checked={item.enabled}
                  className={`schedule-switch ${item.enabled ? 'is-on' : ''}`}
                  onClick={() => handleToggleDay(key)}
                  aria-label={`${label}: ${item.enabled ? 'abierto' : 'cerrado'}`}
                >
                  <span className="schedule-switch-thumb" />
                </button>
                <span className="schedule-day-name">{compact ? short : label}</span>
              </div>

              {!item.enabled ? (
                <div className="schedule-closed-label">Cerrado</div>
              ) : (
                <div className="schedule-shifts-col">
                  {item.shifts.map((shift, idx) => (
                    <div key={`${key}-shift-${idx}`} className="schedule-shift-row">
                      <input
                        type="time"
                        className="schedule-time-input"
                        value={shift.open}
                        aria-label={`${label} apertura turno ${idx + 1}`}
                        onChange={(e) => handleChangeShift(key, idx, 'open', e.target.value)}
                      />
                      <span className="schedule-time-sep">–</span>
                      <input
                        type="time"
                        className="schedule-time-input"
                        value={shift.close}
                        aria-label={`${label} cierre turno ${idx + 1}`}
                        onChange={(e) => handleChangeShift(key, idx, 'close', e.target.value)}
                      />

                      {idx === 0 && item.shifts.length < 2 && (
                        <button
                          type="button"
                          className="schedule-mini-btn"
                          onClick={() => handleAddSecondShift(key)}
                          title="Agregar segundo turno (ej. Almuerzo + Cena)"
                        >
                          <Plus size={12} />
                          <span>Turno</span>
                        </button>
                      )}

                      {idx > 0 && (
                        <button
                          type="button"
                          className="schedule-mini-btn is-remove"
                          onClick={() => handleRemoveShift(key, idx)}
                          aria-label={`Quitar segundo turno de ${label}`}
                          title="Quitar segundo turno"
                        >
                          <X size={12} />
                        </button>
                      )}
                    </div>
                  ))}
                </div>
              )}

              <button
                type="button"
                className="schedule-copy-btn"
                onClick={() => handleCopyDayToAll(item)}
                title={`Aplicar horario de ${label} a los 7 días`}
                aria-label={`Copiar horario de ${label} a todos los días`}
              >
                <Copy size={13} />
              </button>
            </div>
          );
        })}
      </div>
    </div>
  );
}
