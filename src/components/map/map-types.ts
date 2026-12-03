export type MarkerKind = 'dest' | 'me' | 'pin';

export interface MapMarker {
  lat: number;
  lng: number;
  kind: MarkerKind;
}

export interface MapViewProps {
  height?: number;
  markers: MapMarker[];
  /** Trayecto como [lat, lng] */
  route?: [number, number][];
  /** Si es true, tocar el mapa llama a `onPick` */
  pickable?: boolean;
  onPick?: (lat: number, lng: number) => void;
}

/** Estado que se envía a la página del mapa. Solo números y textos fijos: nada del usuario. */
export interface MapState {
  markers: MapMarker[];
  route: [number, number][];
  pickable: boolean;
}

export const toMapState = ({ markers, route, pickable }: MapViewProps): MapState => ({
  markers: markers.filter((m) => Number.isFinite(m.lat) && Number.isFinite(m.lng)),
  route: route ?? [],
  pickable: !!pickable,
});
