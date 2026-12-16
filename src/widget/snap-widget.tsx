'use no memo';
// La librería del widget llama a estos componentes como funciones: el React Compiler no puede reescribirlos.
/** Lo que se dibuja en el widget de la pantalla de inicio: la última instantánea de la otra persona. */
import React from 'react';
import { FlexWidget, ImageWidget, OverlapWidget, SvgWidget, TextWidget } from 'react-native-android-widget';

export type SnapWidgetState =
  | { kind: 'photo'; id: string; url: string; caption: string; name: string }
  | { kind: 'empty'; name: string }
  | { kind: 'message'; text: string };

const OPEN = { clickAction: 'OPEN_URI', clickActionData: { uri: 'luzalo://instantanea' } } as const;
const INK = '#2E2A4A';
const PASTEL = '#BDEBC0';

/** Un sobre con corazón y destellos, para cuando no hay nada por ver. */
const ART = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 90">
<circle cx="60" cy="47" r="40" fill="#FFFFFF" opacity="0.55"/>
<g transform="rotate(-7 60 50)">
<rect x="28" y="30" width="64" height="44" rx="9" fill="#FFFFFF" stroke="#1C1C1A" stroke-width="2.5"/>
<path d="M30 35 L60 56 L90 35" fill="none" stroke="#1C1C1A" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"/>
<path d="M60 66 C49 59 47 50 53 47.500 C56.500 46 59 48 60 50.500 C61 48 63.500 46 67 47.500 C73 50 71 59 60 66 Z" fill="#FF8A7A" stroke="#1C1C1A" stroke-width="2"/>
</g>
<path d="M99 10 L102 19 L111 22 L102 25 L99 34 L96 25 L87 22 L96 19 Z" fill="#FFE27A" stroke="#1C1C1A" stroke-width="1.5" stroke-linejoin="round"/>
<path d="M18 62 L20 68 L26 70 L20 72 L18 78 L16 72 L10 70 L16 68 Z" fill="#D9C8FF" stroke="#1C1C1A" stroke-width="1.5" stroke-linejoin="round"/>
<circle cx="20" cy="22" r="4" fill="#FFB9A8"/>
<circle cx="104" cy="66" r="3" fill="#3F5B4B"/>
</svg>`;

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
        <FlexWidget style={{ height: 'match_parent', width: 'match_parent', flexDirection: 'column', justifyContent: 'space-between', padding: 8 }}>
          <FlexWidget style={{ width: 'match_parent', flexDirection: 'row', justifyContent: 'flex-end' }}>
            <FlexWidget
              clickAction="SEEN"
              clickActionData={{ id: state.id }}
              accessibilityLabel="Marcar como vista"
              style={{ backgroundColor: '#FAF8F3', borderRadius: 16, paddingHorizontal: 11, paddingVertical: 6 }}>
              <TextWidget text="✓ Visto" style={{ fontSize: 12, fontWeight: 'bold', color: '#1C1C1A' }} />
            </FlexWidget>
          </FlexWidget>
          <FlexWidget style={{ backgroundColor: 'rgba(0, 0, 0, 0.45)', borderRadius: 14, paddingHorizontal: 10, paddingVertical: 5 }}>
            <TextWidget text={label} maxLines={1} truncate="END" style={{ fontSize: 13, color: '#FFFFFF' }} />
          </FlexWidget>
        </FlexWidget>
      </OverlapWidget>
    );
  }

  const title = state.kind === 'empty' ? `Esperando a ${state.name}` : state.text;
  const hint = state.kind === 'empty' ? 'Su próxima foto aparece acá' : 'Tocá para abrir Luzalo';
  // El dibujo se achica con el widget para que el texto siempre entre.
  const art = Math.max(40, Math.round(Math.min(width * 0.72, height * 0.5)));
  return (
    <FlexWidget
      style={{
        height: 'match_parent',
        width: 'match_parent',
        backgroundGradient: { from: '#FFE9C7', to: '#E4D7FF', orientation: 'TL_BR' },
        borderRadius: 24,
        padding: 10,
        flexDirection: 'column',
        justifyContent: 'center',
        alignItems: 'center',
      }}
      {...OPEN}>
      <SvgWidget svg={ART} style={{ width: art, height: Math.round(art * 0.75) }} />
      <TextWidget text={title} maxLines={2} style={{ fontSize: 14, fontWeight: 'bold', color: INK, textAlign: 'center', marginTop: 4 }} />
      <TextWidget text={hint} maxLines={2} style={{ fontSize: 11, color: INK, textAlign: 'center', marginTop: 2 }} />
    </FlexWidget>
  );
}
