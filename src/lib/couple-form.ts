/** Validación de los datos de la pareja, usada en la bienvenida y al crear el espacio. */
import { parseDateTime } from './date';

export interface CoupleForm {
  nameA: string;
  nameB: string;
  date: string;
  time: string;
}

export const emptyCoupleForm: CoupleForm = { nameA: '', nameB: '', date: '', time: '' };

export function parseCoupleForm(
  form: CoupleForm,
  now = Date.now(),
): { couple: { nameA: string; nameB: string; startDate: string } } | { error: string } {
  const nameA = form.nameA.trim();
  const nameB = form.nameB.trim();
  if (!nameA || !nameB) return { error: 'Escriban los dos nombres.' };
  const start = parseDateTime(form.date, form.time || undefined);
  if (!start) return { error: 'Ingresá la fecha como DD/MM/AAAA y la hora, si la ponés, como HH:MM.' };
  if (start.getTime() > now) return { error: 'La fecha de inicio no puede ser futura.' };
  return { couple: { nameA, nameB, startDate: start.toISOString() } };
}
