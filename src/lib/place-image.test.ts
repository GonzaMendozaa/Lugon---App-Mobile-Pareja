import { describe, expect, it } from 'vitest';

import { coverPhotoId, findPlaceImage, photoCover, pickImage } from './place-image';

const here = { lat: -34.6, lng: -58.4 };
const page = (lat: number, lon: number, source?: string) => ({ thumbnail: source ? { source } : undefined, coordinates: [{ lat, lon }] });

describe('pickImage', () => {
  it('elige la foto más cercana dentro del radio', () => {
    const far = page(-34.6008, -58.4, 'https://x/far.jpg'); // ~89 m
    const near = page(-34.6002, -58.4, 'https://x/near.jpg'); // ~22 m
    expect(pickImage([far, near], here)).toBe('https://x/near.jpg');
  });
  it('ignora lo que está lejos, sin foto o sin https', () => {
    expect(pickImage([page(-34.62, -58.4, 'https://x/a.jpg')], here)).toBeNull();
    expect(pickImage([page(-34.6, -58.4)], here)).toBeNull();
    expect(pickImage([page(-34.6, -58.4, 'http://x/a.jpg')], here)).toBeNull();
  });
});

describe('findPlaceImage', () => {
  it('no lanza si falla la red', async () => {
    expect(await findPlaceImage(here, async () => Promise.reject(new Error('sin red')))).toBeNull();
  });
  it('prueba el segundo idioma si el primero no trae nada', async () => {
    let calls = 0;
    const result = await findPlaceImage(here, async () => ({
      ok: true,
      json: async () => ({ query: { pages: calls++ === 0 ? {} : { 1: page(-34.6, -58.4, 'https://x/en.jpg') } } }),
    }));
    expect(result).toBe('https://x/en.jpg');
  });
});

describe('portada', () => {
  it('reconoce una foto de la galería', () => {
    expect(coverPhotoId(photoCover('abc'))).toBe('abc');
    expect(coverPhotoId('https://x/a.jpg')).toBeNull();
    expect(coverPhotoId(undefined)).toBeNull();
  });
});
