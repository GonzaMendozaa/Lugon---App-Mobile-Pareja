import { type ComponentType, type Ref, useEffect, useMemo, useRef, useState } from 'react';
import { type StyleProp, StyleSheet, View, type ViewStyle } from 'react-native';
import { WebView as RNWebView, type WebViewMessageEvent } from 'react-native-webview';

import { useTheme } from '@/theme/theme-context';
import { radius } from '@/theme/tokens';

import { buildMapHtml } from './leaflet-html';
import { type MapViewProps, toMapState } from './map-types';

/**
 * Los tipos de react-native-webview 14 colapsan a `never` con TypeScript 6 (conflicto entre
 * sus props de iOS, Android y Windows). Tipamos solo lo que usamos.
 */
type WebViewHandle = { injectJavaScript: (script: string) => void };
type WebViewLite = ComponentType<{
  ref?: Ref<WebViewHandle>;
  originWhitelist?: string[];
  source: { html: string; baseUrl?: string };
  onMessage: (event: WebViewMessageEvent) => void;
  javaScriptEnabled?: boolean;
  domStorageEnabled?: boolean;
  setSupportMultipleWindows?: boolean;
  nestedScrollEnabled?: boolean;
  scrollEnabled?: boolean;
  style?: StyleProp<ViewStyle>;
}>;
const WebView = RNWebView as unknown as WebViewLite;

/** Mapa para iOS y Android: Leaflet dentro de una WebView. */
export function MapView(props: MapViewProps) {
  const { color } = useTheme();
  const { height = 260, onPick } = props;
  const ref = useRef<WebViewHandle>(null);
  const [ready, setReady] = useState(false);
  const html = useMemo(() => buildMapHtml(), []);
  const payload = JSON.stringify(toMapState(props));

  useEffect(() => {
    if (ready) ref.current?.injectJavaScript(`window.__setState(${payload});true;`);
  }, [ready, payload]);

  const onMessage = (event: WebViewMessageEvent) => {
    try {
      const data = JSON.parse(event.nativeEvent.data) as { type?: string; lat?: number; lng?: number };
      if (data.type === 'ready') setReady(true);
      if (data.type === 'pick' && typeof data.lat === 'number' && typeof data.lng === 'number') onPick?.(data.lat, data.lng);
    } catch {
      // mensaje ajeno: se ignora
    }
  };

  return (
    <View style={[styles.frame, { height, backgroundColor: color.surfaceMuted }]} accessibilityLabel="Mapa">
      <WebView
        ref={ref}
        originWhitelist={['https://*', 'about:blank']}
        source={{ html, baseUrl: 'https://luzalo.local/' }}
        onMessage={onMessage}
        javaScriptEnabled
        domStorageEnabled={false}
        setSupportMultipleWindows={false}
        nestedScrollEnabled
        scrollEnabled={false}
        style={{ backgroundColor: 'transparent' }}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  frame: { width: '100%', borderRadius: radius.lg, overflow: 'hidden' },
});
