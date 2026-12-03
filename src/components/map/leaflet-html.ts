/**
 * Página HTML con Leaflet que usan la WebView (celular) y el iframe (web).
 * Leaflet se carga desde unpkg con hash de integridad (SRI) para que un cambio
 * del archivo remoto no pueda ejecutarse. Los mosaicos son de OpenStreetMap.
 *
 * Protocolo: la app envía `{type:'state', state}` (en la web) o llama a
 * `window.__setState(state)` (en la WebView). La página responde con
 * `{type:'ready'}` y `{type:'pick', lat, lng}`.
 */

const LEAFLET_JS_SRI = 'sha256-20nQCchB9co0qIjJZRGuk2/Z9VM+kNiyxNV1lvTlZBo=';
const LEAFLET_CSS_SRI = 'sha256-p4NxAoJBhIIN+hmNHrzRCf9tD/miZyoHS5obTRR9BMY=';

export const MAP_COLORS = { dest: '#3F5B4B', me: '#1C1C1A', pin: '#B3372B', route: '#3F5B4B', background: '#EAE6DB' } as const;

export function buildMapHtml(): string {
  return `<!doctype html>
<html lang="es"><head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, maximum-scale=1, user-scalable=no">
<link rel="stylesheet" href="https://unpkg.com/leaflet@1.9.4/dist/leaflet.css" integrity="${LEAFLET_CSS_SRI}" crossorigin="">
<style>
  html, body, #map { height: 100%; margin: 0; background: ${MAP_COLORS.background}; }
  .leaflet-control-attribution { font: 10px sans-serif; }
  .pin { width: 18px; height: 18px; border-radius: 50%; border: 3px solid #fff; box-shadow: 0 1px 5px rgba(0,0,0,.4); box-sizing: border-box; }
</style>
</head><body>
<div id="map"></div>
<script src="https://unpkg.com/leaflet@1.9.4/dist/leaflet.js" integrity="${LEAFLET_JS_SRI}" crossorigin=""></script>
<script>
(function () {
  var COLORS = { dest: '${MAP_COLORS.dest}', me: '${MAP_COLORS.me}', pin: '${MAP_COLORS.pin}' };
  var map = L.map('map').setView([-34.6037, -58.3816], 12);
  L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', { maxZoom: 19, attribution: '&copy; OpenStreetMap' }).addTo(map);
  var layer = L.layerGroup().addTo(map);
  var pickable = false;

  function post(msg) {
    var text = JSON.stringify(msg);
    if (window.ReactNativeWebView) window.ReactNativeWebView.postMessage(text);
    else if (window.parent) window.parent.postMessage(text, '*');
  }

  function icon(kind) {
    var color = COLORS[kind] || COLORS.dest;
    return L.divIcon({ className: '', html: '<div class="pin" style="background:' + color + '"></div>', iconSize: [18, 18], iconAnchor: [9, 9] });
  }

  window.__setState = function (state) {
    layer.clearLayers();
    pickable = !!state.pickable;
    var bounds = [];
    if (state.route && state.route.length > 1) {
      L.polyline(state.route, { color: '${MAP_COLORS.route}', weight: 5, opacity: 0.9 }).addTo(layer);
      bounds = bounds.concat(state.route);
    }
    (state.markers || []).forEach(function (m) {
      L.marker([m.lat, m.lng], { icon: icon(m.kind), interactive: false }).addTo(layer);
      bounds.push([m.lat, m.lng]);
    });
    if (bounds.length > 1) map.fitBounds(bounds, { padding: [32, 32], maxZoom: 17 });
    else if (bounds.length === 1) map.setView(bounds[0], 16);
  };

  map.on('click', function (e) {
    if (pickable) post({ type: 'pick', lat: e.latlng.lat, lng: e.latlng.lng });
  });

  function onMessage(event) {
    try {
      var data = JSON.parse(event.data);
      if (data && data.type === 'state') window.__setState(data.state);
    } catch (err) { /* mensaje ajeno */ }
  }
  window.addEventListener('message', onMessage);
  document.addEventListener('message', onMessage);

  post({ type: 'ready' });
})();
</script>
</body></html>`;
}
