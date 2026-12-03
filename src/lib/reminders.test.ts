import { describe, expect, it } from 'vitest';

import { type Reminder } from '../store/store';
import { advanceText, advanceTime, alertsBetween, alertsFor, groupReminders, nextFullHour, toggleAdvance } from './reminders';

const at = (y: number, m: number, d: number, h = 12, min = 0) => new Date(y, m - 1, d, h, min);
const reminder = (id: string, when: Date, done = false): Reminder => ({ id, title: id, when: when.toISOString(), done, by: 'a' });
const now = at(2026, 12, 3, 15).getTime();

describe('groupReminders', () => {
  const groups = groupReminders(
    [
      reminder('enero', at(2027, 1, 5)),
      reminder('hoy-tarde', at(2026, 12, 3, 20)),
      reminder('hecho-viejo', at(2026, 11, 1), true),
      reminder('manana', at(2026, 12, 4)),
      reminder('atrasado', at(2026, 12, 1)),
      reminder('hoy-ya-paso', at(2026, 12, 3, 9)),
      reminder('viernes', at(2026, 12, 11)),
      reminder('hecho-nuevo', at(2026, 12, 2), true),
    ],
    now,
  );

  it('ordena atrasados, días y hechos', () => {
    expect(groups.map((g) => g.title)).toEqual(['Atrasados', 'Hoy', 'Mañana', 'vie 11 dic', 'mar 5 ene 2027', 'Hechos']);
  });

  it('lo de hoy que ya pasó sigue en Hoy, en orden de hora', () => {
    expect(groups[1].items.map((r) => r.id)).toEqual(['hoy-ya-paso', 'hoy-tarde']);
  });

  it('los hechos van del más reciente al más viejo', () => {
    expect(groups.at(-1)!.items.map((r) => r.id)).toEqual(['hecho-nuevo', 'hecho-viejo']);
  });

  it('sin recordatorios no hay grupos', () => {
    expect(groupReminders([], now)).toEqual([]);
  });
});

describe('avisos anticipados', () => {
  const when = at(2026, 12, 11, 18);

  it('resta horas, días y semanas', () => {
    expect(advanceTime(when, { amount: 3, unit: 'hours' })).toEqual(at(2026, 12, 11, 15));
    expect(advanceTime(when, { amount: 2, unit: 'days' })).toEqual(at(2026, 12, 9, 18));
    expect(advanceTime(when, { amount: 2, unit: 'weeks' })).toEqual(at(2026, 11, 27, 18));
  });

  it('usa singular y plural', () => {
    expect(advanceText({ amount: 1, unit: 'weeks' })).toBe('1 semana');
    expect(advanceText({ amount: 3, unit: 'days' })).toBe('3 días');
  });

  it('agrega ordenado y quita el equivalente', () => {
    const list = toggleAdvance(toggleAdvance([], { amount: 1, unit: 'weeks' }), { amount: 1, unit: 'days' });
    expect(list.map(advanceText)).toEqual(['1 día', '1 semana']);
    expect(toggleAdvance(list, { amount: 7, unit: 'days' }).map(advanceText)).toEqual(['1 día']);
  });

  it('suma el aviso a su hora a los anticipados, en orden', () => {
    const r: Reminder = { ...reminder('cena', when), advance: [{ amount: 1, unit: 'days' }, { amount: 1, unit: 'weeks' }] };
    expect(alertsFor(r).map((x) => new Date(x.at))).toEqual([at(2026, 12, 4, 18), at(2026, 12, 10, 18), when]);
    expect(alertsFor(r)[0].text).toContain('En 1 semana: cena');
    expect(alertsFor(r)[2].text).toBe('cena');
    expect(alertsFor({ ...r, done: true })).toEqual([]);
  });
});

describe('alertsBetween', () => {
  it('toma solo avisos de pendientes dentro del intervalo, incluyendo el final', () => {
    const list = [
      reminder('antes', at(2026, 12, 3, 14)),
      reminder('justo', at(2026, 12, 3, 15)),
      reminder('hecho', at(2026, 12, 3, 14, 59), true),
      reminder('despues', at(2026, 12, 3, 16)),
      { ...reminder('anticipado', at(2026, 12, 4, 14, 30)), advance: [{ amount: 1, unit: 'days' as const }] },
    ];
    const found = alertsBetween(list, at(2026, 12, 3, 14).getTime(), now).map((x) => x.text.split(' (')[0]);
    expect(found).toEqual(['justo', 'En 1 día: anticipado']);
  });
});

describe('nextFullHour', () => {
  it('redondea hacia la hora siguiente, incluso cruzando el día', () => {
    expect(nextFullHour(at(2026, 12, 3, 15, 20).getTime())).toEqual(at(2026, 12, 3, 16));
    expect(nextFullHour(at(2026, 12, 3, 23, 59).getTime())).toEqual(at(2026, 12, 4, 0));
  });
});
