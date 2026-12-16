import { Image } from 'expo-image';
import { useState } from 'react';
import { ScrollView, View } from 'react-native';

import { MapView } from '@/components/map/MapView';
import { useCoverUri } from '@/components/place-cover';
import { Button, Field, PressableScale, Sheet, Tag, Text, showToast } from '@/components/ui';
import { type NewDate, usePhotos } from '@/data';
import { maskDate, maskTime, parseDateTime, toDateInput, toTimeInput } from '@/lib/date';
import { type LatLng, type Place } from '@/lib/geo';
import { getCurrentCoords } from '@/lib/location';
import { findPlaceImage, photoCover } from '@/lib/place-image';
import { findPlaces } from '@/lib/place-search';
import { extractLinks } from '@/lib/note-links';
import { type DatePlan } from '@/store/store';
import { useTheme } from '@/theme/theme-context';
import { radius, space } from '@/theme/tokens';

type Props = {
  visible: boolean;
  onClose: () => void;
  onSubmit: (date: NewDate) => void;
  /** Si viene, el formulario edita esa cita. Cambiar la `key` del componente reinicia los campos. */
  initial?: DatePlan;
};

/** Formulario para crear o editar una cita, con ubicación en el mapa. */
export function DateSheet({ visible, onClose, onSubmit, initial }: Props) {
  const { color } = useTheme();
  const start = initial ? new Date(initial.when) : null;
  const [title, setTitle] = useState(initial?.title ?? '');
  const [date, setDate] = useState(start ? toDateInput(start) : '');
  const [time, setTime] = useState(start ? toTimeInput(start) : '');
  const [placeName, setPlaceName] = useState(initial?.placeName ?? '');
  const [address, setAddress] = useState(initial?.address ?? '');
  const [note, setNote] = useState(initial?.note ?? '');
  const [coords, setCoords] = useState<LatLng | null>(
    initial?.lat != null && initial?.lng != null ? { lat: initial.lat, lng: initial.lng } : null,
  );
  const [results, setResults] = useState<Place[] | null>(null);
  const [picking, setPicking] = useState(false);
  const [pin, setPin] = useState<LatLng | null>(null);
  /** Qué se está esperando, para animar solo ese botón */
  const [busy, setBusy] = useState<'search' | 'locate' | 'link' | null>(null);
  const [error, setError] = useState('');
  /** Aviso de la búsqueda: va junto al botón, no al final del formulario */
  const [searchNote, setSearchNote] = useState('');
  const { photos } = usePhotos();
  const [linkNote, setLinkNote] = useState('');
  const [cover, setCover] = useState(initial?.cover ?? '');
  /** Si la persona ya eligió o quitó la portada, la búsqueda automática no la pisa */
  const [coverTouched, setCoverTouched] = useState(!!initial?.cover);
  const [coverBusy, setCoverBusy] = useState(false);
  const [choosingCover, setChoosingCover] = useState(false);
  const coverUri = useCoverUri(cover);

  const edit = (setter: (v: string) => void) => (v: string) => {
    setter(v);
    setError('');
  };
  // Al cambiar el lugar o la dirección, los resultados anteriores dejan de valer.
  const editPlace = (setter: (v: string) => void) => (v: string) => {
    setter(v);
    setError('');
    setSearchNote('');
    setResults(null);
  };

  /** Busca una foto del lugar para la portada, salvo que la persona ya haya decidido la suya. */
  const autoCover = async (at: LatLng) => {
    if (coverTouched) return;
    setCoverBusy(true);
    const found = await findPlaceImage(at);
    setCoverBusy(false);
    if (found) setCover((current) => current || found);
  };

  /** Un enlace de Google Maps pegado en Dirección: de ahí salen el punto, el nombre y la dirección. */
  const applyLink = async (text: string) => {
    setLinkNote('');
    if (!extractLinks(text).length) return;
    setBusy('link');
    try {
      const { places } = await findPlaces({ name: '', address: text });
      const [first] = places;
      if (!first) {
        setLinkNote('No pudimos sacar el lugar de ese enlace. Probá buscándolo por nombre o marcándolo en el mapa.');
        return;
      }
      setCoords({ lat: first.lat, lng: first.lng });
      const named = first.name && !/^(Ubicación del enlace|Punto indicado)$/.test(first.name);
      if (named && !placeName.trim()) setPlaceName(first.name);
      // El enlace deja de ser la dirección: queda el texto del lugar, o nada si solo traía el punto.
      setAddress(named && first.label !== first.name ? first.label : '');
      setResults(null);
      setSearchNote('');
      setLinkNote(named ? `Lugar: ${first.name}` : 'Ubicación tomada del enlace');
      void autoCover({ lat: first.lat, lng: first.lng });
    } catch (e) {
      setLinkNote(e instanceof Error ? e.message : 'No pudimos leer el enlace ahora.');
    } finally {
      setBusy(null);
    }
  };

  const useMyLocation = async () => {
    setBusy('locate');
    const result = await getCurrentCoords();
    setBusy(null);
    if (result.ok) {
      setCoords({ lat: result.lat, lng: result.lng });
      setResults(null);
      setSearchNote('');
    } else {
      setSearchNote(result.message);
    }
  };

  const search = async () => {
    setBusy('search');
    setSearchNote('');
    setResults(null);
    try {
      const { places, approximate } = await findPlaces({ name: placeName, address });
      setResults(places);
      if (places.length === 0) {
        setSearchNote('No encontramos ese lugar. Probá con calle, número y ciudad, pegá el enlace de Google Maps o marcalo en el mapa.');
      } else if (approximate) {
        setSearchNote('No apareció exacto: estos son los más parecidos. Si ninguno es, marcalo en el mapa.');
      }
    } catch (e) {
      setSearchNote(e instanceof Error ? e.message : 'No pudimos buscar ahora.');
    } finally {
      setBusy(null);
    }
  };

  const choose = (place: Place) => {
    setCoords({ lat: place.lat, lng: place.lng });
    void autoCover({ lat: place.lat, lng: place.lng });
    if (!placeName.trim()) setPlaceName(place.name);
    if (!address.trim()) setAddress(place.label);
    setResults(null);
    setSearchNote('');
  };

  const submit = () => {
    if (!title.trim()) return setError('Ponele un nombre a la cita.');
    const when = parseDateTime(date, time);
    if (!when || !time) return setError('Ingresá el día como DD/MM/AAAA y la hora como HH:MM.');
    onSubmit({
      title: title.trim(),
      when: when.toISOString(),
      placeName: placeName.trim(),
      address: address.trim(),
      lat: coords?.lat,
      lng: coords?.lng,
      note: note.trim(),
      cover,
    });
    showToast(initial ? 'Cambios guardados' : 'Cita guardada');
    onClose();
  };

  // Vista "Foto de la galería": elegir la portada entre las fotos de ustedes.
  if (choosingCover) {
    return (
      <Sheet visible={visible} title="Portada de la cita" onClose={() => setChoosingCover(false)}>
        {photos.length === 0 ? (
          <Text variant="label" tone="muted">
            Todavía no hay fotos en la galería. Sumen una y vuelvan acá.
          </Text>
        ) : (
          <ScrollView style={{ maxHeight: 420 }} contentContainerStyle={{ flexDirection: 'row', flexWrap: 'wrap', gap: space.sm }}>
            {photos.map((p) => (
              <PressableScale
                key={p.id}
                accessibilityRole="button"
                accessibilityLabel={p.caption || 'Foto'}
                scaleTo={0.95}
                onPress={() => {
                  setCover(photoCover(p.id));
                  setCoverTouched(true);
                  setChoosingCover(false);
                }}>
                <Image source={{ uri: p.uri }} style={{ width: 96, height: 96, borderRadius: radius.md }} contentFit="cover" />
              </PressableScale>
            ))}
          </ScrollView>
        )}
        <Button variant="ghost" label="Cancelar" onPress={() => setChoosingCover(false)} />
      </Sheet>
    );
  }

  // Vista "Marcar en el mapa": reemplaza el formulario dentro de la misma hoja.
  if (picking) {
    return (
      <Sheet visible={visible} title="Marcar en el mapa" onClose={() => setPicking(false)}>
        <Text variant="label" tone="muted">
          Tocá el mapa donde es la cita.
        </Text>
        <MapView
          height={360}
          pickable
          markers={pin ? [{ ...pin, kind: 'pin' }] : coords ? [{ ...coords, kind: 'pin' }] : []}
          onPick={(lat, lng) => setPin({ lat, lng })}
        />
        <Button
          label="Usar este punto"
          icon="checkmark"
          disabled={!pin}
          onPress={() => {
            setCoords(pin);
            setResults(null);
            setSearchNote('');
            setPicking(false);
          }}
        />
        <Button variant="ghost" label="Cancelar" onPress={() => setPicking(false)} />
      </Sheet>
    );
  }

  return (
    <Sheet visible={visible} title={initial ? 'Editar cita' : 'Nueva cita'} onClose={onClose}>
      <Field label="Qué van a hacer" value={title} onChangeText={edit(setTitle)} placeholder="Cena en Palermo" />
      <View style={{ flexDirection: 'row', gap: space.md }}>
        <View style={{ flex: 3 }}>
          <Field
            label="Día"
            value={date}
            onChangeText={(t) => edit(setDate)(maskDate(t))}
            placeholder="DD/MM/AAAA"
            keyboardType="number-pad"
            maxLength={10}
          />
        </View>
        <View style={{ flex: 2 }}>
          <Field
            label="Hora"
            value={time}
            onChangeText={(t) => edit(setTime)(maskTime(t))}
            placeholder="HH:MM"
            keyboardType="number-pad"
            maxLength={5}
          />
        </View>
      </View>
      <Field label="Lugar (opcional)" value={placeName} onChangeText={editPlace(setPlaceName)} placeholder="Nombre del lugar" />
      <Field
        label="Dirección o enlace de Google Maps (opcional)"
        value={address}
        onChangeText={(t) => {
          editPlace(setAddress)(t);
          setLinkNote('');
          void applyLink(t);
        }}
        placeholder="Calle y número, ciudad, o pegá el enlace"
        autoCapitalize="none"
        autoCorrect={false}
      />
      {busy === 'link' ? (
        <Text variant="label" tone="muted">
          Leyendo el enlace…
        </Text>
      ) : linkNote ? (
        <Text variant="label" tone="muted" accessibilityRole="alert">
          {linkNote}
        </Text>
      ) : null}

      {coords ? (
        <View style={{ gap: space.sm }}>
          <MapView height={160} markers={[{ ...coords, kind: 'dest' }]} />
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.md }}>
            <Tag label="Ubicado en el mapa" tint="green" />
            <Button variant="ghost" label="Quitar" onPress={() => setCoords(null)} />
          </View>
        </View>
      ) : (
        <View style={{ gap: space.sm }}>
          <Button
            variant="secondary"
            icon="search-outline"
            label="Buscar en el mapa"
            loading={busy === 'search'}
            disabled={busy !== null || [placeName, address].join('').trim().length < 3}
            onPress={search}
          />
          {searchNote ? (
            <Text variant="label" tone="muted" accessibilityRole="alert">
              {searchNote}
            </Text>
          ) : null}
          {results && results.length > 0 ? (
            <View style={{ gap: space.xs }}>
              <Text variant="caption" tone="muted">
                Elegí el lugar correcto
              </Text>
              {results.map((r) => (
                <PressableScale
                  key={`${r.lat},${r.lng}`}
                  accessibilityRole="button"
                  onPress={() => choose(r)}
                  scaleTo={0.98}
                  style={{
                    padding: space.md,
                    borderRadius: radius.md,
                    backgroundColor: color.surface,
                    borderColor: color.border,
                    borderWidth: 1,
                  }}>
                  <Text variant="label" numberOfLines={2}>
                    {r.label}
                  </Text>
                </PressableScale>
              ))}
            </View>
          ) : null}
          <View style={{ flexDirection: 'row', gap: space.sm }}>
            <View style={{ flex: 1 }}>
              <Button variant="secondary" icon="pin-outline" label="Marcar en el mapa" onPress={() => setPicking(true)} />
            </View>
            <View style={{ flex: 1 }}>
              <Button
                variant="secondary"
                icon="locate-outline"
                label="Estoy acá"
                loading={busy === 'locate'}
                disabled={busy !== null}
                onPress={useMyLocation}
              />
            </View>
          </View>
        </View>
      )}

      {coords || cover ? (
        <View style={{ gap: space.sm }}>
          <Text variant="label" tone="muted">
            Portada de la cita
          </Text>
          {coverUri ? (
            <Image source={{ uri: coverUri }} style={{ height: 140, borderRadius: radius.lg }} contentFit="cover" transition={200} />
          ) : (
            <Text variant="label" tone="muted">
              {coverBusy ? 'Buscando una foto del lugar…' : 'Sin portada. Si el lugar es conocido buscamos una foto; si no, elegí una de ustedes.'}
            </Text>
          )}
          <View style={{ flexDirection: 'row', gap: space.sm }}>
            <View style={{ flex: 1 }}>
              <Button variant="secondary" icon="images-outline" label="Elegir de la galería" onPress={() => setChoosingCover(true)} />
            </View>
            {cover ? (
              <Button
                variant="ghost"
                label="Quitar"
                onPress={() => {
                  setCover('');
                  setCoverTouched(true);
                }}
              />
            ) : null}
          </View>
        </View>
      ) : null}

      <Field label="Nota (opcional)" value={note} onChangeText={edit(setNote)} placeholder="Algo para recordar" multiline />
      {error ? (
        <Text variant="label" tone="danger" accessibilityRole="alert">
          {error}
        </Text>
      ) : null}
      <Button label={initial ? 'Guardar cambios' : 'Guardar cita'} icon="checkmark" onPress={submit} />
    </Sheet>
  );
}
