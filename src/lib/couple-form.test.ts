import { describe, expect, it } from 'vitest';

import { emptyCoupleForm, parseCoupleForm } from './couple-form';

const ok = { ...emptyCoupleForm, nameA: ' Ana ', nameB: 'Beto', date: '14/02/2024' };

describe('parseCoupleForm', () => {
  it('limpia los nombres y arma la fecha', () => {
    const result = parseCoupleForm(ok);
    expect(result).toMatchObject({ couple: { nameA: 'Ana', nameB: 'Beto' } });
    expect('couple' in result && new Date(result.couple.startDate).getFullYear()).toBe(2024);
  });

  it('pide los dos nombres, una fecha válida y que no sea futura', () => {
    expect(parseCoupleForm({ ...ok, nameB: ' ' })).toHaveProperty('error');
    expect(parseCoupleForm({ ...ok, date: '31/02/2024' })).toHaveProperty('error');
    expect(parseCoupleForm(ok, new Date(2020, 0, 1).getTime())).toHaveProperty('error');
  });
});
