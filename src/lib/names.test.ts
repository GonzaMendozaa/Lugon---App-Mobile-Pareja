import { describe, expect, it } from 'vitest';

import { parseName, readName } from './names';

describe('nombres', () => {
  it('limpia espacios y exige nombre y apellido', () => {
    expect(parseName('  Ana  María ', ' Paz ')).toEqual({ first: 'Ana María', last: 'Paz' });
    expect(parseName('Ana', ' ')).toHaveProperty('error');
  });
  it('tolera cuentas sin datos', () => {
    expect(readName(undefined)).toEqual({ first: '', last: '' });
    expect(readName({ first_name: 'Ana', last_name: 3 })).toEqual({ first: 'Ana', last: '' });
  });
});
