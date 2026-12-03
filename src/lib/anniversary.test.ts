import { describe, expect, it } from 'vitest';

import { anniversaryToday } from './anniversary';

const at = (y: number, m: number, d: number) => new Date(y, m - 1, d, 12);
const start = at(2023, 1, 1).toISOString();

describe('anniversaryToday', () => {
  it('festeja meses y años', () => {
    expect(anniversaryToday(start, at(2023, 2, 1))).toMatchObject({ kind: 'month', message: 'Hoy cumplen 1 mes' });
    expect(anniversaryToday(start, at(2026, 12, 1))).toMatchObject({ kind: 'month', months: 47, years: 3 });
    expect(anniversaryToday(start, at(2027, 1, 1))).toMatchObject({ kind: 'year', years: 4, message: 'Hoy cumplen 4 años' });
  });

  it('no festeja otros días ni el primero', () => {
    expect(anniversaryToday(start, at(2026, 12, 3))).toBeNull();
    expect(anniversaryToday(start, at(2023, 1, 1))).toBeNull();
  });

  it('usa el último día cuando el mes es más corto', () => {
    const end = at(2024, 1, 31).toISOString();
    expect(anniversaryToday(end, at(2024, 2, 29))?.months).toBe(1);
    expect(anniversaryToday(end, at(2024, 4, 30))?.months).toBe(3);
    expect(anniversaryToday(end, at(2024, 4, 29))).toBeNull();
  });
});
