import { type Advance, type AdvanceUnit, type Reminder } from '@/store/store';

import { formatLong, formatShort, sameDay, WEEKDAY_SHORT } from './date';

export interface ReminderGroup {
  key: string;
  title: string;
  items: Reminder[];
}

const MAX_DONE = 20;

function dayTitle(date: Date, now: Date): string {
  const tomorrow = new Date(now);
  tomorrow.setDate(now.getDate() + 1);
  if (sameDay(date, now)) return 'Hoy';
  if (sameDay(date, tomorrow)) return 'Mañana';
  const weekday = WEEKDAY_SHORT[(date.getDay() + 6) % 7];
  const full = formatShort(date.toISOString());
  // El año solo se muestra si no es el actual.
  return `${weekday} ${date.getFullYear() === now.getFullYear() ? full.replace(/ \d{4}$/, '') : full}`;
}

/** Atrasados (de días anteriores), luego un grupo por día y al final los hechos. */
export function groupReminders(reminders: Reminder[], nowMs: number): ReminderGroup[] {
  const now = new Date(nowMs);
  const startOfToday = new Date(nowMs);
  startOfToday.setHours(0, 0, 0, 0);
  const byTime = [...reminders].sort((a, b) => a.when.localeCompare(b.when));

  const groups: ReminderGroup[] = [];
  const push = (key: string, title: string, item: Reminder) => {
    const group = groups.find((g) => g.key === key);
    if (group) group.items.push(item);
    else groups.push({ key, title, items: [item] });
  };

  for (const r of byTime) {
    if (r.done) continue;
    const when = new Date(r.when);
    if (when < startOfToday) push('overdue', 'Atrasados', r);
    else push(when.toDateString(), dayTitle(when, now), r);
  }

  const done = byTime.filter((r) => r.done).reverse().slice(0, MAX_DONE);
  if (done.length > 0) groups.push({ key: 'done', title: 'Hechos', items: done });
  return groups;
}

const HOURS: Record<AdvanceUnit, number> = { hours: 1, days: 24, weeks: 24 * 7 };
const UNIT_NAMES: Record<AdvanceUnit, [string, string]> = {
  hours: ['hora', 'horas'],
  days: ['día', 'días'],
  weeks: ['semana', 'semanas'],
};

export const MAX_ADVANCE = 99;

/** "1 día", "2 semanas" */
export const advanceText = ({ amount, unit }: Advance) => `${amount} ${UNIT_NAMES[unit][amount === 1 ? 0 : 1]}`;

/** Duración aproximada en horas: sirve para ordenar y detectar repetidos (7 días = 1 semana). */
const advanceHours = (a: Advance) => a.amount * HOURS[a.unit];

export const sameAdvance = (a: Advance, b: Advance) => advanceHours(a) === advanceHours(b);

/** Agrega o quita un aviso, dejando la lista de menor a mayor anticipación. */
export function toggleAdvance(list: Advance[], item: Advance): Advance[] {
  if (list.some((a) => sameAdvance(a, item))) return list.filter((a) => !sameAdvance(a, item));
  return [...list, item].sort((a, b) => advanceHours(a) - advanceHours(b));
}

/** Momento del aviso anticipado. Días y semanas respetan la hora aunque cambie el horario de verano. */
export function advanceTime(when: Date, { amount, unit }: Advance): Date {
  const d = new Date(when);
  if (unit === 'hours') d.setTime(d.getTime() - amount * 3_600_000);
  else d.setDate(d.getDate() - amount * (unit === 'weeks' ? 7 : 1));
  return d;
}

export interface Alert {
  at: number;
  /** Texto de la notificación */
  text: string;
}

/** Todos los avisos de un recordatorio pendiente: los anticipados y el de su hora. */
export function alertsFor(r: Reminder): Alert[] {
  if (r.done) return [];
  const when = new Date(r.when);
  return [
    ...(r.advance ?? []).map((a) => ({
      at: advanceTime(when, a).getTime(),
      text: `En ${advanceText(a)}: ${r.title} (${formatLong(r.when)})`,
    })),
    { at: when.getTime(), text: r.title },
  ].sort((a, b) => a.at - b.at);
}

/** Avisos que caen en (desde, hasta]: los que toca mostrar. */
export function alertsBetween(reminders: Reminder[], fromMs: number, toMs: number): Alert[] {
  return reminders.flatMap(alertsFor).filter((a) => a.at > fromMs && a.at <= toMs);
}

/** La próxima hora en punto, como valor inicial del formulario. */
export function nextFullHour(nowMs: number): Date {
  const d = new Date(nowMs);
  d.setHours(d.getHours() + 1, 0, 0, 0);
  return d;
}
