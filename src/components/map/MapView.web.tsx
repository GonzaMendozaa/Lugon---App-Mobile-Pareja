import { createElement, useEffect, useMemo, useRef, useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { useTheme } from '@/theme/theme-context';
import { radius } from '@/theme/tokens';

import { buildMapHtml } from './leaflet-html';
import { type MapViewProps, toMapState } from './map-types';

/** Mapa para web: la misma página Leaflet dentro de un iframe aislado (solo scripts). */
export function MapView(props: MapViewProps) {
  const { color } = useTheme();
  const { height = 260, onPick } = props;
  const frame = useRef<HTMLIFrameElement | null>(null);
  const [ready, setReady] = useState(false);
  const html = useMemo(() => buildMapHtml(), []);
  const payload = JSON.stringify(toMapState(props));
  const pickRef = useRef(onPick);

  useEffect(() => {
    pickRef.current = onPick;
  }, [onPick]);

  useEffect(() => {
    const onMessage = (event: MessageEvent) => {
      if (event.source !== frame.current?.contentWindow || typeof event.data !== 'string') return;
      try {
        const data = JSON.parse(event.data) as { type?: string; lat?: number; lng?: number };
        if (data.type === 'ready') setReady(true);
        if (data.type === 'pick' && typeof data.lat === 'number' && typeof data.lng === 'number') {
          pickRef.current?.(data.lat, data.lng);
        }
      } catch {
        // mensaje ajeno: se ignora
      }
    };
    window.addEventListener('message', onMessage);
    return () => window.removeEventListener('message', onMessage);
  }, []);

  useEffect(() => {
    if (ready) frame.current?.contentWindow?.postMessage(JSON.stringify({ type: 'state', state: JSON.parse(payload) }), '*');
  }, [ready, payload]);

  return (
    <View style={[styles.frame, { height, backgroundColor: color.surfaceMuted }]} accessibilityLabel="Mapa">
      {createElement('iframe', {
        ref: frame,
        srcDoc: html,
        title: 'Mapa',
        sandbox: 'allow-scripts',
        referrerPolicy: 'no-referrer-when-downgrade',
        style: { border: 0, width: '100%', height: '100%' },
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  frame: { width: '100%', borderRadius: radius.lg, overflow: 'hidden' },
});
