import { describe, expect, it } from 'vitest';

import { accountError } from './account-errors';

describe('accountError', () => {
  it('traduce los errores conocidos', () => {
    expect(accountError(new Error('Invalid login credentials'))).toMatch(/no coinciden/);
    expect(accountError({ message: 'invalid_code' })).toMatch(/código/);
    expect(accountError({ message: "Could not find the table 'public.members' in the schema cache" })).toMatch(/schema\.sql/);
  });

  it('no muestra textos técnicos desconocidos', () => {
    expect(accountError(new Error('PGRST999 boom'))).toBe('Algo salió mal. Probá de nuevo.');
  });
});
