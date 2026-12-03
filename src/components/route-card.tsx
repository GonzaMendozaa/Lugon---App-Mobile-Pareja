import { useMemo, useState } from 'react';
import { View } from 'react-native';

import { MapView } from '@/components/map/MapView';
import { type MapMarker } from '@/components/map/map-types';
import { NavSheet } from '@/components/nav-sheet';
import { Button, Chip, Tag, Text } from '@/components/ui';
import { fetchRoute, formatDistance, formatDuration, type LatLng, type Route, type TravelMode } from '@/lib/geo';
import { getCurrentCoords } from '@/lib/location';
import { findPlaces } from '@/lib/place-search';
import { type DatePlan } from '@/store/store';
import { space } from '@/theme/tokens';

const MODES: { id: TravelMode; label: string }[] = [
  { id: 'driving', label: 'Auto' },
  { id: 'walking', label: 'A pie' },
  { id: 'cycling', label: 'Bici' },
];

type Props = {
  date: DatePlan;
  /** Guarda las coordenadas encontradas para este lugar */
  onLocated: (coords: LatLng) => void;
};

/** Mapa del destino, trayecto de vista previa y botón "Comenzar". */
export function RouteCard({ date, onLocated }: Props) {
  const [mode, setMode] = useState<TravelMode>('driving');
  const [me, setMe] = useState<LatLng | null>(null);
  const [route, setRoute] = useState<Route | null>(null);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState('');
  const [navOpen, setNavOpen] = useState(false);

  const dest: LatLng | null = date.lat != null && date.lng != null ? { lat: date.lat, lng: date.lng } : null;
  const query = [date.placeName, date.address].filter(Boolean).join(', ');

  const markers = useMemo<MapMarker[]>(() => {
    const list: MapMarker[] = [];
    if (dest) list.push({ ...dest, kind: 'dest' });
    if (me && route) list.push({ ...me, kind: 'me' });
    return list;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [dest?.lat, dest?.lng, me, route]);

  const locate = async () => {
    setBusy(true);
    setMessage('');
    try {
      const { places, approximate } = await findPlaces({ name: date.placeName, address: date.address });
      const [first] = places;
      // Un punto aproximado no se guarda solo: se elige al editar la cita.
      if (first && !approximate) onLocated({ lat: first.lat, lng: first.lng });
      else setMessage('No encontramos ese lugar exacto. Editá la cita para elegirlo o marcalo en el mapa.');
    } catch (e) {
      setMessage(e instanceof Error ? e.message : 'No pudimos buscar ahora.');
    } finally {
      setBusy(false);
    }
  };

  const load = async (travel: TravelMode, origin?: LatLng | null) => {
    if (!dest) return;
    setBusy(true);
    setMessage('');
    try {
      let from = origin;
      if (!from) {
        const here = await getCurrentCoords();
        if (!here.ok) {
          setMessage(here.message);
          return;
        }
        from = { lat: here.lat, lng: here.lng };
      }
      const result = await fetchRoute(from, dest, travel);
      setMe(from);
      setRoute(result);
    } catch (e) {
      setMessage(e instanceof Error ? e.message : 'No pudimos calcular el trayecto.');
    } finally {
      setBusy(false);
    }
  };

  const changeMode = (next: TravelMode) => {
    setMode(next);
    if (route) void load(next, me); // si ya había trayecto, se recalcula con el nuevo modo
  };

  // Sin coordenadas todavía: ofrecemos ubicar el lugar por su nombre/dirección.
  if (!dest) {
    return (
      <View style={{ gap: space.md }}>
        <Text variant="label" tone="muted">
          Todavía no ubicamos este lugar en el mapa.
        </Text>
        <Button
          variant="secondary"
          icon="search-outline"
          label={busy ? 'Buscando…' : 'Ubicar en el mapa'}
          disabled={busy || query.length < 3}
          onPress={locate}
        />
        <Button icon="navigate-outline" label="Comenzar" disabled={query.length < 3} onPress={() => setNavOpen(true)} />
        {message ? (
          <Text variant="label" tone="danger" accessibilityRole="alert">
            {message}
          </Text>
        ) : null}
        <NavSheet visible={navOpen} onClose={() => setNavOpen(false)} destination={{ query }} mode={mode} />
      </View>
    );
  }

  return (
    <View style={{ gap: space.md }}>
      <MapView height={240} markers={markers} route={route?.points} />

      <View style={{ flexDirection: 'row', gap: space.sm }}>
        {MODES.map((m) => (
          <Chip key={m.id} label={m.label} active={mode === m.id} onPress={() => changeMode(m.id)} />
        ))}
      </View>

      {route ? (
        <View style={{ gap: space.xs }}>
          <Tag label={`${formatDistance(route.distance)} · ${formatDuration(route.duration)}`} tint="green" />
          <Text variant="caption" tone="muted">
            Vista previa del trayecto desde donde estás ahora.
          </Text>
        </View>
      ) : null}

      {message ? (
        <Text variant="label" tone="danger" accessibilityRole="alert">
          {message}
        </Text>
      ) : null}

      <View style={{ flexDirection: 'row', gap: space.sm }}>
        <View style={{ flex: 1 }}>
          <Button
            variant="secondary"
            icon="trail-sign-outline"
            label={busy ? 'Calculando…' : route ? 'Actualizar' : 'Ver trayecto'}
            disabled={busy}
            onPress={() => load(mode, null)}
          />
        </View>
        <View style={{ flex: 1 }}>
          <Button icon="navigate-outline" label="Comenzar" onPress={() => setNavOpen(true)} />
        </View>
      </View>

      <NavSheet visible={navOpen} onClose={() => setNavOpen(false)} destination={dest} mode={mode} />
    </View>
  );
}
