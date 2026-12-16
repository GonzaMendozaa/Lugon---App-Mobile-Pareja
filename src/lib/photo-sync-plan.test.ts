import { describe, expect, it } from 'vitest';

import { imageKind, planPhotoSync, type RemotePhoto } from './photo-sync-plan';

const COUPLE = 'couple-1';
const cloud = (id: string, caption = ''): RemotePhoto => ({
  id,
  path: `${COUPLE}/${id}.jpg`,
  caption,
  dateId: null,
  width: 10,
  height: 10,
  by: 'b',
  createdAt: '2026-01-01T00:00:00Z',
});
const base = { coupleId: COUPLE, local: [], tombstones: [], remote: [] };

describe('planPhotoSync', () => {
  it('sube lo que solo está en este teléfono', () => {
    const plan = planPhotoSync({ ...base, local: [{ id: 'a', caption: '' }] });
    expect(plan.upload).toEqual(['a']);
  });

  it('baja lo que subió la pareja', () => {
    expect(planPhotoSync({ ...base, remote: [cloud('x')] }).download).toEqual(['x']);
  });

  it('una foto subida que ya no está en la nube la borró la pareja', () => {
    const plan = planPhotoSync({ ...base, local: [{ id: 'a', coupleId: COUPLE, caption: '' }] });
    expect(plan.removeLocal).toEqual(['a']);
    expect(plan.upload).toEqual([]);
  });

  it('una subida a medias que la nube ya tiene se da por subida, no se repite', () => {
    const plan = planPhotoSync({ ...base, local: [{ id: 'a', caption: '' }], remote: [cloud('a')] });
    expect(plan.markSynced).toEqual(['a']);
    expect(plan.upload).toEqual([]);
  });

  it('lo borrado acá se borra en la nube y no vuelve a bajarse', () => {
    const plan = planPhotoSync({
      ...base,
      tombstones: [{ id: 'x', coupleId: COUPLE }, { id: 'y', coupleId: null }],
      remote: [cloud('x'), cloud('y'), cloud('z')],
    });
    expect(plan.deleteRemote.sort()).toEqual(['x', 'y']);
    expect(plan.download).toEqual(['z']);
  });

  it('ignora lápidas y fotos de otro espacio', () => {
    const plan = planPhotoSync({
      ...base,
      local: [{ id: 'a', coupleId: 'otro', caption: '' }],
      tombstones: [{ id: 'q', coupleId: 'otro' }],
    });
    expect(plan).toMatchObject({ upload: [], removeLocal: [], deleteRemote: [] });
  });

  it('sube el pie cambiado acá y adopta el cambiado en la nube', () => {
    const plan = planPhotoSync({
      ...base,
      local: [
        { id: 'a', coupleId: COUPLE, caption: 'nuevo', captionDirty: true },
        { id: 'b', coupleId: COUPLE, caption: 'viejo' },
      ],
      remote: [cloud('a', 'viejo'), cloud('b', 'de la pareja')],
    });
    expect(plan.pushCaption).toEqual(['a']);
    expect(plan.pullCaption).toEqual([{ id: 'b', caption: 'de la pareja', dateId: null }]);
  });

  it('el vínculo con una cita viaja igual que el pie', () => {
    const plan = planPhotoSync({
      ...base,
      local: [
        { id: 'a', coupleId: COUPLE, caption: '', dateId: 'cita-1', captionDirty: true },
        { id: 'b', coupleId: COUPLE, caption: '' },
      ],
      remote: [cloud('a'), { ...cloud('b'), dateId: 'cita-2' }],
    });
    expect(plan.pushCaption).toEqual(['a']);
    expect(plan.pullCaption).toEqual([{ id: 'b', caption: '', dateId: 'cita-2' }]);
  });
});

describe('imageKind', () => {
  it('deduce el tipo por la extensión o el data URI', () => {
    expect(imageKind('file:///x/foto.PNG?v=1').contentType).toBe('image/png');
    expect(imageKind('data:image/jpeg;base64,AAA')).toEqual({ ext: 'jpg', contentType: 'image/jpeg' });
    expect(imageKind('blob:http://x/uuid').ext).toBe('jpg');
  });
});
