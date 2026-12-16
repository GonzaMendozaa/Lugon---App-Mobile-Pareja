import React from 'react';
import { buildWidgetTree } from 'react-native-android-widget/src/api/build-widget-tree';
import { describe, expect, it } from 'vitest';

import { SnapWidget, type SnapWidgetState } from './snap-widget';


const states: SnapWidgetState[] = [
  { kind: 'photo', id: '1', url: 'https://example.com/a.jpg', caption: 'Hola', name: 'Luana' },
  { kind: 'empty', name: 'Luana' },
  { kind: 'message', text: 'Cargando…' },
];

describe('SnapWidget', () => {
  it.each(states)('la librería puede armar el estado $kind', (state) => {
    expect(() => buildWidgetTree(<SnapWidget state={state} width={180} height={180} />)).not.toThrow();
  });
});
