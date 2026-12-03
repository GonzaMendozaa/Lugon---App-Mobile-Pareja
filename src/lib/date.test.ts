import { describe, expect, it } from 'vitest';

import { maskDate, maskTime, parseDateTime, timeTogether } from './date';

const at = (y: number, m: number, d: number, h = 0, min = 0, s = 0) => new Date(y, m - 1, d, h, min, s);
const together = (start: Date, now: Date) => timeTogether(start.toISOString(), now);

describe('timeTogether', () => {
  it('devuelve ceros si es el mismo instante', () => {
    const d = at(2024, 5, 10, 12);
    expect(together(d, d)).toEqual({ years: 0, months: 0, days: 0, totalDays: 0, hours: 0, minutes: 0, seconds: 0 });
  });

  it('devuelve ceros si la fecha de inicio es futura', () => {
    expect(together(at(2030, 1, 1), at(2024, 1, 1)).totalDays).toBe(0);
  });

  it('cuenta horas, minutos y segundos dentro del mismo día', () => {
    const r = together(at(2024, 5, 10, 8, 0, 0), at(2024, 5, 10, 10, 30, 15));
    expect(r).toMatchObject({ totalDays: 0, days: 0, hours: 2, minutes: 30, seconds: 15 });
  });

  it('un año exacto', () => {
    const r = together(at(2023, 3, 15, 9), at(2024, 3, 15, 9));
    expect(r).toMatchObject({ years: 1, months: 0, days: 0, totalDays: 366 });
  });

  it('no suma el día si todavía no llegó la hora del aniversario', () => {
    const r = together(at(2024, 5, 10, 20), at(2024, 5, 11, 8));
    expect(r.totalDays).toBe(0);
    expect(r.hours).toBe(12);
  });

  it('31 de enero a 1 de marzo (año bisiesto) = 1 mes y 1 día', () => {
    const r = together(at(2024, 1, 31), at(2024, 3, 1));
    expect(r).toMatchObject({ years: 0, months: 1, days: 1, totalDays: 30 });
  });

  it('31 de enero a 1 de marzo (año común) = 1 mes y 1 día', () => {
    const r = together(at(2023, 1, 31), at(2023, 3, 1));
    expect(r).toMatchObject({ years: 0, months: 1, days: 1, totalDays: 29 });
  });

  it('el aniversario de un 29 de febrero en año común cae el 28 de febrero', () => {
    const r = together(at(2024, 2, 29), at(2025, 2, 28));
    expect(r).toMatchObject({ years: 1, months: 0, days: 0, totalDays: 365 });
  });

  it('el día anterior a ese aniversario sigue en 11 meses', () => {
    const r = together(at(2024, 2, 29), at(2025, 2, 27));
    expect(r).toMatchObject({ years: 0, months: 11, days: 29, totalDays: 364 });
  });

  it('cruce de año', () => {
    const r = together(at(2023, 12, 20), at(2024, 1, 5));
    expect(r).toMatchObject({ years: 0, months: 0, days: 16, totalDays: 16 });
  });

  it('varios años, meses y días', () => {
    const r = together(at(2021, 6, 12, 10), at(2024, 12, 2, 10));
    expect(r).toMatchObject({ years: 3, months: 5, days: 20 });
  });

  it('el desglose en días es consistente con el total cuando es menos de un mes', () => {
    const r = together(at(2024, 5, 1), at(2024, 5, 21));
    expect(r.days).toBe(r.totalDays);
  });
});

describe('máscaras de entrada', () => {
  it('maskDate agrega barras mientras se escribe', () => {
    expect(maskDate('1')).toBe('1');
    expect(maskDate('120')).toBe('12/0');
    expect(maskDate('12072024')).toBe('12/07/2024');
    expect(maskDate('12/07/2024999')).toBe('12/07/2024');
  });

  it('maskTime agrega dos puntos', () => {
    expect(maskTime('2')).toBe('2');
    expect(maskTime('2030')).toBe('20:30');
  });
});

describe('parseDateTime', () => {
  it('acepta fechas válidas', () => {
    const d = parseDateTime('14/12/2024', '21:30');
    expect(d?.getFullYear()).toBe(2024);
    expect(d?.getMonth()).toBe(11);
    expect(d?.getDate()).toBe(14);
    expect(d?.getHours()).toBe(21);
  });

  it('rechaza fechas inexistentes', () => {
    expect(parseDateTime('31/02/2024')).toBeNull();
    expect(parseDateTime('29/02/2023')).toBeNull();
    expect(parseDateTime('00/01/2024')).toBeNull();
  });

  it('acepta el 29 de febrero en año bisiesto', () => {
    expect(parseDateTime('29/02/2024')).not.toBeNull();
  });

  it('rechaza formatos y horas inválidas', () => {
    expect(parseDateTime('1/1/2024')).toBeNull();
    expect(parseDateTime('14/12/2024', '25:00')).toBeNull();
    expect(parseDateTime('14/12/2024', '12:60')).toBeNull();
    expect(parseDateTime('14/12/2024', '9:00')).toBeNull();
  });
});
