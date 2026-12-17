import { describe, expect, it } from 'vitest';

import { monthGrid, shiftMonth } from './calendar';

describe('monthGrid', () => {
  it('arranca en lunes y completa las semanas', () => {
    const feb = monthGrid(2027, 1); // 1 de febrero de 2027 es lunes
    expect(feb).toHaveLength(4);
    expect(feb[0][0]).toBe(1);
    expect(feb[3][6]).toBe(28);
    const dec = monthGrid(2026, 11); // 1 de diciembre de 2026 es martes
    expect(dec[0].slice(0, 2)).toEqual([null, 1]);
    expect(dec.every((w) => w.length === 7)).toBe(true);
    expect(dec.flat().filter(Boolean)).toHaveLength(31);
  });
});

describe('shiftMonth', () => {
  it('cruza de año', () => {
    expect(shiftMonth({ year: 2026, month: 11 }, 1)).toEqual({ year: 2027, month: 0 });
    expect(shiftMonth({ year: 2027, month: 0 }, -1)).toEqual({ year: 2026, month: 11 });
  });
});
