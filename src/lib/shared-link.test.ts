import { describe, expect, it } from 'vitest';

import { spotifyLink } from './shared-link';

describe('spotifyLink', () => {
  it('saca el enlace del texto compartido', () => {
    expect(spotifyLink('Escuchá esto https://open.spotify.com/track/abc?si=1 ya')).toBe('https://open.spotify.com/track/abc?si=1');
    expect(spotifyLink('https://spotify.link/XyZ')).toBe('https://spotify.link/XyZ');
    expect(spotifyLink('https://otro.com/track/abc')).toBeNull();
  });
});
