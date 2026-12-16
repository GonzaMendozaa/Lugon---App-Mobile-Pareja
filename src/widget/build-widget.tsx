import React from 'react';
import type { WidgetInfo } from 'react-native-android-widget';

import { latestFromPartner } from '../data/snaps';
import { SnapWidget, type SnapWidgetState } from './snap-widget';

async function stateNow(): Promise<SnapWidgetState> {
  try {
    const found = await latestFromPartner();
    if (!found) return { kind: 'message', text: 'Abrí Luzalo e iniciá sesión para ver las instantáneas.' };
    if (!found.snap) return { kind: 'empty', name: found.partnerName };
    return { kind: 'photo', id: found.snap.id, url: found.snap.url, caption: found.snap.caption, name: found.partnerName };
  } catch {
    return { kind: 'message', text: 'No pudimos actualizar ahora.' };
  }
}

/** Arma el widget con lo último que haya en la nube. */
export async function buildSnapWidget(info: Pick<WidgetInfo, 'width' | 'height'>) {
  const state = await stateNow();
  return <SnapWidget state={state} width={info.width} height={info.height} />;
}

/** Lo que se ve mientras llega la respuesta de la nube. */
export function loadingWidget(info: Pick<WidgetInfo, 'width' | 'height'>) {
  return <SnapWidget state={{ kind: 'message', text: 'Cargando…' }} width={info.width} height={info.height} />;
}
