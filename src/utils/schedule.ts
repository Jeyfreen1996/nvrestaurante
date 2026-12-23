import type { DayOfWeekKey, ScheduleSlot, TimeShift } from '../types/restaurant';

export interface DaySchedule {
  day: DayOfWeekKey;
  enabled: boolean;
  shifts: TimeShift[];
}

export const DAYS_ORDER: { key: DayOfWeekKey; label: string; short: string; jsDay: number }[] = [
  { key: 'mon', label: 'Lunes', short: 'Lun', jsDay: 1 },
  { key: 'tue', label: 'Martes', short: 'Mar', jsDay: 2 },
  { key: 'wed', label: 'Miércoles', short: 'Mié', jsDay: 3 },
  { key: 'thu', label: 'Jueves', short: 'Jue', jsDay: 4 },
  { key: 'fri', label: 'Viernes', short: 'Vie', jsDay: 5 },
  { key: 'sat', label: 'Sábado', short: 'Sáb', jsDay: 6 },
  { key: 'sun', label: 'Domingo', short: 'Dom', jsDay: 0 },
];

export const SCHEDULE_PRESETS: {
  id: string;
  label: string;
  description: string;
  build: () => DaySchedule[];
}[] = [
  {
    id: 'continuous',
    label: 'Horario corrido',
    description: 'Lun–Dom 11:30–23:00',
    build: () =>
      DAYS_ORDER.map(({ key }) => ({
        day: key,
        enabled: true,
        shifts: [{ open: '11:30', close: '23:00' }],
      })),
  },
  {
    id: 'split',
    label: 'Almuerzo + Cena',
    description: 'Doble turno clásico',
    build: () =>
      DAYS_ORDER.map(({ key }) => {
        if (key === 'mon') return { day: key, enabled: false, shifts: [{ open: '12:00', close: '15:30' }] };
        if (key === 'sun') return { day: key, enabled: true, shifts: [{ open: '12:00', close: '16:30' }] };
        return {
          day: key,
          enabled: true,
          shifts: [
            { open: '12:00', close: '15:30' },
            { open: '19:30', close: '23:30' },
          ],
        };
      }),
  },
  {
    id: 'cafe',
    label: 'Cafetería / Brunch',
    description: 'Mañana y tarde',
    build: () =>
      DAYS_ORDER.map(({ key }) => ({
        day: key,
        enabled: true,
        shifts:
          key === 'sat' || key === 'sun'
            ? [{ open: '09:00', close: '20:30' }]
            : [{ open: '08:00', close: '20:00' }],
      })),
  },
  {
    id: 'night',
    label: 'Solo Noche',
    description: 'Mié–Dom 19:30–00:00',
    build: () =>
      DAYS_ORDER.map(({ key }) => ({
        day: key,
        enabled: key !== 'mon' && key !== 'tue',
        shifts: [{ open: '19:30', close: '00:00' }],
      })),
  },
];

export function formatShiftsLabel(enabled: boolean, shifts: TimeShift[]): string {
  if (!enabled || shifts.length === 0) return 'Cerrado';
  return shifts.map((s) => `${s.open} – ${s.close}`).join(' · ');
}

function parseHoursText(hoursText: string): { enabled: boolean; shifts: TimeShift[] } {
  const clean = hoursText.trim().toLowerCase();
  if (!clean || clean.includes('cerrado')) {
    return { enabled: false, shifts: [{ open: '11:30', close: '23:00' }] };
  }

  const matches = [...hoursText.matchAll(/(\d{1,2}:\d{2})\s*[–\-a]\s*(\d{1,2}:\d{2})/gi)];
  if (matches.length > 0) {
    const pad = (t: string) => {
      const [h, m] = t.split(':');
      return `${h.padStart(2, '0')}:${m}`;
    };
    return {
      enabled: true,
      shifts: matches.slice(0, 2).map((m) => ({ open: pad(m[1]), close: pad(m[2]) })),
    };
  }

  return { enabled: true, shifts: [{ open: '11:30', close: '23:00' }] };
}

function matchDayKeysFromLabel(label: string): DayOfWeekKey[] {
  const norm = label
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '');

  if (norm.includes('todos los dias') || norm.includes('lunes a domingo')) {
    return DAYS_ORDER.map((d) => d.key);
  }
  if (norm.includes('lunes a viernes')) return ['mon', 'tue', 'wed', 'thu', 'fri'];
  if (norm.includes('lunes a sabado')) return ['mon', 'tue', 'wed', 'thu', 'fri', 'sat'];
  if (norm.includes('martes a sabado')) return ['tue', 'wed', 'thu', 'fri', 'sat'];
  if (norm.includes('martes a domingo')) return ['tue', 'wed', 'thu', 'fri', 'sat', 'sun'];
  if (norm.includes('miercoles a domingo')) return ['wed', 'thu', 'fri', 'sat', 'sun'];
  if (norm.includes('viernes y sabado')) return ['fri', 'sat'];
  if (norm.includes('sabados y domingo') || norm.includes('sabado y domingo')) return ['sat', 'sun'];
  if (norm.includes('lunes y martes')) return ['mon', 'tue'];

  const found: DayOfWeekKey[] = [];
  if (norm.includes('lunes') || norm === 'lun') found.push('mon');
  if (norm.includes('martes') || norm === 'mar') found.push('tue');
  if (norm.includes('miercoles') || norm === 'mie') found.push('wed');
  if (norm.includes('jueves') || norm === 'jue') found.push('thu');
  if (norm.includes('viernes') || norm === 'vie') found.push('fri');
  if (norm.includes('sabado') || norm === 'sab') found.push('sat');
  if (norm.includes('domingo') || norm === 'dom') found.push('sun');
  return found;
}

/**
 * Convierte cualquier arreglo ScheduleSlot[] (estructurado o legado) en una semana completa de 7 días.
 */
export function parseScheduleToWeekly(slots?: ScheduleSlot[]): DaySchedule[] {
  const baseMap = new Map<DayOfWeekKey, DaySchedule>();
  for (const d of DAYS_ORDER) {
    baseMap.set(d.key, {
      day: d.key,
      enabled: true,
      shifts: [{ open: '11:30', close: '23:00' }],
    });
  }

  if (!slots || slots.length === 0) {
    return DAYS_ORDER.map((d) => baseMap.get(d.key)!);
  }

  // Si ya vienen estructurados con dayKey
  const structured = slots.filter((s) => Boolean(s.dayKey));
  if (structured.length > 0) {
    for (const slot of structured) {
      if (!slot.dayKey) continue;
      const parsed =
        slot.shifts && slot.shifts.length > 0
          ? { enabled: slot.enabled ?? true, shifts: slot.shifts }
          : parseHoursText(slot.hours);
      baseMap.set(slot.dayKey, {
        day: slot.dayKey,
        enabled: slot.enabled ?? parsed.enabled,
        shifts: parsed.shifts,
      });
    }
    return DAYS_ORDER.map((d) => baseMap.get(d.key)!);
  }

  // Fallback para horarios legados de texto (ej. "Martes a Domingos: 19:00 – 23:30")
  for (const d of DAYS_ORDER) {
    baseMap.set(d.key, {
      day: d.key,
      enabled: false,
      shifts: [{ open: '11:30', close: '23:00' }],
    });
  }

  for (const slot of slots) {
    const keys = matchDayKeysFromLabel(slot.days);
    const parsed = parseHoursText(slot.hours);
    for (const k of keys) {
      baseMap.set(k, { day: k, enabled: parsed.enabled, shifts: parsed.shifts });
    }
  }

  return DAYS_ORDER.map((d) => baseMap.get(d.key)!);
}

/**
 * Convierte la configuración de 7 días al formato ScheduleSlot[] persistible en Supabase JSONB.
 */
export function weeklyToScheduleSlots(weekly: DaySchedule[]): ScheduleSlot[] {
  return DAYS_ORDER.map(({ key, label }) => {
    const item = weekly.find((w) => w.day === key) ?? {
      day: key,
      enabled: false,
      shifts: [{ open: '11:30', close: '23:00' }],
    };
    return {
      dayKey: key,
      days: label,
      hours: formatShiftsLabel(item.enabled, item.shifts),
      enabled: item.enabled,
      shifts: item.shifts,
    };
  });
}

/**
 * Agrupa días consecutivos con el mismo horario para mostrar un resumen limpio en el Drawer de Menú.
 */
export function formatCompactSchedule(slots?: ScheduleSlot[]): { days: string; hours: string }[] {
  if (!slots || slots.length === 0) {
    return [{ days: 'Todos los días', hours: '11:30 – 23:00' }];
  }

  // Si no tiene estructura de 7 días, devolver tal cual
  const hasStructured = slots.some((s) => Boolean(s.dayKey));
  if (!hasStructured) {
    return slots.map((s) => ({ days: s.days, hours: s.hours }));
  }

  const weekly = parseScheduleToWeekly(slots);
  const groups: { startIdx: number; endIdx: number; hours: string }[] = [];

  for (let i = 0; i < weekly.length; i += 1) {
    const label = formatShiftsLabel(weekly[i].enabled, weekly[i].shifts);
    const last = groups[groups.length - 1];
    if (last && last.hours === label) {
      last.endIdx = i;
    } else {
      groups.push({ startIdx: i, endIdx: i, hours: label });
    }
  }

  return groups.map((g) => {
    if (g.startIdx === 0 && g.endIdx === 6) {
      return { days: 'Todos los días', hours: g.hours };
    }
    if (g.startIdx === g.endIdx) {
      return { days: DAYS_ORDER[g.startIdx].label, hours: g.hours };
    }
    if (g.endIdx === g.startIdx + 1) {
      return {
        days: `${DAYS_ORDER[g.startIdx].short} y ${DAYS_ORDER[g.endIdx].short}`,
        hours: g.hours,
      };
    }
    return {
      days: `${DAYS_ORDER[g.startIdx].short} a ${DAYS_ORDER[g.endIdx].short}`,
      hours: g.hours,
    };
  });
}

function toMinutes(hhmm: string): number {
  const [h, m] = hhmm.split(':').map((n) => Number(n) || 0);
  return h * 60 + m;
}

function getMontevideoDayAndMinutes(now = new Date()): { dayIdx: number; minutes: number } {
  try {
    const fmt = new Intl.DateTimeFormat('en-US', {
      timeZone: 'America/Montevideo',
      weekday: 'short',
      hour: '2-digit',
      minute: '2-digit',
      hour12: false,
    });
    const parts = fmt.formatToParts(now);
    const weekdayStr = parts.find((p) => p.type === 'weekday')?.value ?? 'Mon';
    const hour = Number(parts.find((p) => p.type === 'hour')?.value ?? '12') % 24;
    const minute = Number(parts.find((p) => p.type === 'minute')?.value ?? '0');
    const map: Record<string, number> = {
      Mon: 0,
      Tue: 1,
      Wed: 2,
      Thu: 3,
      Fri: 4,
      Sat: 5,
      Sun: 6,
    };
    return { dayIdx: map[weekdayStr] ?? 0, minutes: hour * 60 + minute };
  } catch {
    const jsDay = now.getDay();
    const dayIdx = jsDay === 0 ? 6 : jsDay - 1;
    return { dayIdx, minutes: now.getHours() * 60 + now.getMinutes() };
  }
}

/**
 * Calcula en tiempo real (hora de Montevideo) si el local está abierto o cerrado según su horario semanal.
 */
export function computeScheduleStatus(
  weekly: DaySchedule[],
  now = new Date()
): { isOpen: boolean; label: string } {
  const { dayIdx, minutes } = getMontevideoDayAndMinutes(now);
  const today = weekly[dayIdx];
  const prevDay = weekly[(dayIdx + 6) % 7];

  // 1. Verificar turno nocturno que empezó ayer y cruza la medianoche (ej. 19:30 – 01:00)
  if (prevDay?.enabled) {
    for (const shift of prevDay.shifts) {
      const openM = toMinutes(shift.open);
      const closeM = toMinutes(shift.close);
      if (closeM <= openM && minutes < closeM) {
        return { isOpen: true, label: `Abierto · Cierra ${shift.close}` };
      }
    }
  }

  // 2. Verificar turnos de hoy
  if (today?.enabled) {
    for (const shift of today.shifts) {
      const openM = toMinutes(shift.open);
      const closeM = toMinutes(shift.close);
      if (closeM > openM) {
        if (minutes >= openM && minutes < closeM) {
          return { isOpen: true, label: `Abierto · Cierra ${shift.close}` };
        }
      } else {
        // Cierra después de medianoche (ej. 00:00 o 01:00)
        if (minutes >= openM) {
          return { isOpen: true, label: `Abierto · Cierra ${shift.close}` };
        }
      }
    }

    // Buscar próximo turno más tarde hoy
    const upcomingToday = today.shifts
      .map((s) => ({ open: s.open, openM: toMinutes(s.open) }))
      .filter((s) => s.openM > minutes)
      .sort((a, b) => a.openM - b.openM)[0];

    if (upcomingToday) {
      return { isOpen: false, label: `Cerrado · Abre hoy ${upcomingToday.open}` };
    }
  }

  // 3. Buscar próximo día abierto
  for (let offset = 1; offset <= 7; offset += 1) {
    const nextIdx = (dayIdx + offset) % 7;
    const candidate = weekly[nextIdx];
    if (candidate?.enabled && candidate.shifts.length > 0) {
      const firstOpen = candidate.shifts[0].open;
      if (offset === 1) {
        return { isOpen: false, label: `Cerrado · Abre mañana ${firstOpen}` };
      }
      return {
        isOpen: false,
        label: `Cerrado · Abre ${DAYS_ORDER[nextIdx].short} ${firstOpen}`,
      };
    }
  }

  return { isOpen: false, label: 'Cerrado temporalmente' };
}
