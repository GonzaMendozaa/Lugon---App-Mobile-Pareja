const pad = (n: number) => String(n).padStart(2, '0');

/** Formatea dígitos mientras se escribe: 12072024 -> 12/07/2024 */
export function maskDate(input: string): string {
  const d = input.replace(/\D/g, '').slice(0, 8);
  if (d.length <= 2) return d;
  if (d.length <= 4) return `${d.slice(0, 2)}/${d.slice(2)}`;
  return `${d.slice(0, 2)}/${d.slice(2, 4)}/${d.slice(4)}`;
}

/** Formatea dígitos mientras se escribe: 2030 -> 20:30 */
export function maskTime(input: string): string {
  const d = input.replace(/\D/g, '').slice(0, 4);
  if (d.length <= 2) return d;
  return `${d.slice(0, 2)}:${d.slice(2)}`;
}

/** "DD/MM/AAAA" (+ "HH:MM" opcional) -> Date, o null si es inválida. */
export function parseDateTime(date: string, time?: string): Date | null {
  const m = /^(\d{2})\/(\d{2})\/(\d{4})$/.exec(date);
  if (!m) return null;
  const [day, month, year] = [Number(m[1]), Number(m[2]), Number(m[3])];
  let hh = 0;
  let mm = 0;
  if (time) {
    const t = /^(\d{2}):(\d{2})$/.exec(time);
    if (!t) return null;
    hh = Number(t[1]);
    mm = Number(t[2]);
    if (hh > 23 || mm > 59) return null;
  }
  const result = new Date(year, month - 1, day, hh, mm, 0, 0);
  if (
    result.getFullYear() !== year ||
    result.getMonth() !== month - 1 ||
    result.getDate() !== day
  ) {
    return null;
  }
  return result;
}

export function toDateInput(d: Date): string {
  return `${pad(d.getDate())}/${pad(d.getMonth() + 1)}/${d.getFullYear()}`;
}

export function toTimeInput(d: Date): string {
  return `${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

const MONTHS = [
  'ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'sep', 'oct', 'nov', 'dic',
];
const WEEKDAYS = ['dom', 'lun', 'mar', 'mié', 'jue', 'vie', 'sáb'];

export function formatLong(iso: string): string {
  const d = new Date(iso);
  return `${WEEKDAYS[d.getDay()]} ${d.getDate()} ${MONTHS[d.getMonth()]} ${d.getFullYear()} · ${toTimeInput(d)}`;
}

export function formatShort(iso: string): string {
  const d = new Date(iso);
  return `${d.getDate()} ${MONTHS[d.getMonth()]} ${d.getFullYear()}`;
}

export interface TimeTogether {
  years: number;
  months: number;
  days: number;
  totalDays: number;
  hours: number;
  minutes: number;
  seconds: number;
}

const DAY_MS = 86_400_000;

/** Suma `n` meses; si el día no existe en el mes destino, usa el último día (31 ene + 1 mes = 29 feb). */
function addMonthsClamped(date: Date, n: number): Date {
  const result = new Date(date);
  const day = result.getDate();
  result.setDate(1);
  result.setMonth(result.getMonth() + n);
  const lastDay = new Date(result.getFullYear(), result.getMonth() + 1, 0).getDate();
  result.setDate(Math.min(day, lastDay));
  return result;
}

const secondsOfDay = (d: Date) => d.getHours() * 3600 + d.getMinutes() * 60 + d.getSeconds();

/** Días de calendario entre dos fechas (sin hora), inmune a cambios de horario de verano. */
const calendarDays = (from: Date, to: Date) =>
  Math.round(
    (Date.UTC(to.getFullYear(), to.getMonth(), to.getDate()) -
      Date.UTC(from.getFullYear(), from.getMonth(), from.getDate())) /
      DAY_MS,
  );

/** Tiempo transcurrido desde `start` hasta `now` (aritmética de calendario). */
export function timeTogether(startIso: string, now: Date = new Date()): TimeTogether {
  const start = new Date(startIso);
  if (now.getTime() <= start.getTime()) {
    return { years: 0, months: 0, days: 0, totalDays: 0, hours: 0, minutes: 0, seconds: 0 };
  }

  const startSecs = secondsOfDay(start);
  const nowSecs = secondsOfDay(now);
  const beforeTimeOfDay = nowSecs < startSecs;

  const totalDays = calendarDays(start, now) - (beforeTimeOfDay ? 1 : 0);
  const sinceDaySecs = (nowSecs - startSecs + 86_400) % 86_400;

  let totalMonths = (now.getFullYear() - start.getFullYear()) * 12 + (now.getMonth() - start.getMonth());
  let anchor = addMonthsClamped(start, totalMonths);
  if (anchor.getTime() > now.getTime()) {
    totalMonths -= 1;
    anchor = addMonthsClamped(start, totalMonths);
  }
  const days = calendarDays(anchor, now) - (nowSecs < secondsOfDay(anchor) ? 1 : 0);

  return {
    years: Math.floor(totalMonths / 12),
    months: totalMonths % 12,
    days,
    totalDays,
    hours: Math.floor(sinceDaySecs / 3600),
    minutes: Math.floor((sinceDaySecs % 3600) / 60),
    seconds: sinceDaySecs % 60,
  };
}

export const plural = (n: number, one: string, many: string) => (n === 1 ? one : many);

const asDate = (v: Date | string | number) => new Date(v);

export function sameDay(a: Date | string | number, b: Date | string | number): boolean {
  const x = asDate(a);
  const y = asDate(b);
  return x.getFullYear() === y.getFullYear() && x.getMonth() === y.getMonth() && x.getDate() === y.getDate();
}

/** Los siete días (lunes a domingo) de la semana que contiene `ref`, a las 00:00. */
export function weekDays(ref: Date | string | number): Date[] {
  const d = asDate(ref);
  d.setHours(0, 0, 0, 0);
  const sinceMonday = (d.getDay() + 6) % 7;
  return Array.from({ length: 7 }, (_, i) => {
    const day = new Date(d);
    day.setDate(d.getDate() - sinceMonday + i);
    return day;
  });
}

export const WEEKDAY_SHORT = ['lun', 'mar', 'mié', 'jue', 'vie', 'sáb', 'dom'];
export const MONTH_SHORT = MONTHS;

/** Texto de cuenta regresiva: "Faltan 12 días y 4 h", "Fue ayer", "Ahora". */
export function describeCountdown(whenIso: string, nowMs: number): string {
  const when = new Date(whenIso);
  const diff = when.getTime() - nowMs;
  if (Math.abs(diff) < 60_000) return 'Ahora';

  if (diff > 0) {
    const days = Math.floor(diff / DAY_MS);
    const hours = Math.floor((diff % DAY_MS) / 3_600_000);
    const minutes = Math.floor((diff % 3_600_000) / 60_000);
    if (days >= 1) {
      return `Faltan ${days} ${plural(days, 'día', 'días')}${hours > 0 ? ` y ${hours} h` : ''}`;
    }
    if (hours >= 1) return `Faltan ${hours} h ${minutes} min`;
    return `Faltan ${minutes} min`;
  }

  const now = new Date(nowMs);
  if (sameDay(when, now)) return 'Fue hoy';
  const n = calendarDays(when, now);
  return n === 1 ? 'Fue ayer' : `Fue hace ${n} días`;
}
