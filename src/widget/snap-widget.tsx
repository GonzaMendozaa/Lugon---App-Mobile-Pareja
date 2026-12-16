'use no memo';
// La librería del widget llama a estos componentes como funciones: el React Compiler no puede reescribirlos.
/** Lo que se dibuja en el widget de la pantalla de inicio: la última instantánea de la otra persona. */
import React from 'react';
import { FlexWidget, ImageWidget, OverlapWidget, TextWidget } from 'react-native-android-widget';

export type SnapWidgetState =
  | { kind: 'photo'; url: string; caption: string; name: string }
  | { kind: 'empty'; name: string }
  | { kind: 'message'; text: string };

const OPEN = { clickAction: 'OPEN_URI', clickActionData: { uri: 'luzalo://instantanea' } } as const;
const INK = '#1F4A2A';
const PASTEL = '#BDEBC0';

export function SnapWidget({ state, width, height }: { state: SnapWidgetState; width: number; height: number }) {
  if (state.kind === 'photo') {
    const label = state.caption ? `${state.name}: ${state.caption}` : state.name;
    return (
      <OverlapWidget style={{ height: 'match_parent', width: 'match_parent', backgroundColor: PASTEL, borderRadius: 24, overflow: 'hidden' }} {...OPEN}>
        <ImageWidget
          image={state.url as `https:${string}`}
          imageWidth={Math.max(1, Math.round(width))}
          imageHeight={Math.max(1, Math.round(height))}
          resizeMode="cover"
          style={{ height: 'match_parent', width: 'match_parent' }}
        />
        <FlexWidget style={{ height: 'match_parent', width: 'match_parent', justifyContent: 'flex-end', padding: 8 }}>
          <FlexWidget style={{ backgroundColor: 'rgba(0, 0, 0, 0.45)', borderRadius: 14, paddingHorizontal: 10, paddingVertical: 5 }}>
            <TextWidget text={label} maxLines={1} truncate="END" style={{ fontSize: 13, color: '#FFFFFF' }} />
          </FlexWidget>
        </FlexWidget>
      </OverlapWidget>
    );
  }

  const title = state.kind === 'empty' ? `${state.name} todavía no te mandó nada` : state.text;
  const hint = state.kind === 'empty' ? 'Cuando mande una instantánea, aparece acá.' : 'Tocá para abrir Luzalo.';
  return (
    <FlexWidget
      style={{ height: 'match_parent', width: 'match_parent', backgroundColor: PASTEL, borderRadius: 24, padding: 14, justifyContent: 'center', alignItems: 'center' }}
      {...OPEN}>
      <TextWidget text="Luzalo" style={{ fontSize: 18, fontWeight: 'bold', color: INK }} />
      <TextWidget text={title} maxLines={3} style={{ fontSize: 13, color: INK, textAlign: 'center', marginTop: 4 }} />
      <TextWidget text={hint} maxLines={2} style={{ fontSize: 11, color: INK, textAlign: 'center', marginTop: 4 }} />
    </FlexWidget>
  );
}
