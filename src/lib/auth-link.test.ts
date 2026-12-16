import { describe, expect, it } from 'vitest';

import { readAuthLink } from './auth-link';

describe('readAuthLink', () => {
  it('reconoce la confirmación y el link vencido', () => {
    expect(readAuthLink('#access_token=x&token_type=bearer&type=signup')).toBe('confirmed');
    expect(readAuthLink('#error=access_denied&error_code=otp_expired')).toBe('expired');
  });
  it('ignora cualquier otra dirección', () => {
    expect(readAuthLink('')).toBeNull();
    expect(readAuthLink('#seccion')).toBeNull();
  });
});
