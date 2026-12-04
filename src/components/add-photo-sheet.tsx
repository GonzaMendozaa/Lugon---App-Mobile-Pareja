import * as ImagePicker from 'expo-image-picker';
import { useState } from 'react';
import { Platform, StyleSheet, View } from 'react-native';

import { Icon, type IconName, Loading, PressableScale, Sheet, showToast, Text } from '@/components/ui';
import { type NewPhoto } from '@/data';
import { haptic } from '@/lib/haptics';
import { persistImage } from '@/lib/photos';
import { useTheme } from '@/theme/theme-context';
import { radius, space } from '@/theme/tokens';

type Props = {
  visible: boolean;
  onClose: () => void;
  onPicked: (items: NewPhoto[]) => void;
};

/** null = esperando; `done` indefinido = el selector todavía está preparando las fotos */
type Busy = { total?: number; done?: number } | null;

/** Hoja para elegir de la galería o sacar una foto. */
export function AddPhotoSheet({ visible, onClose, onPicked }: Props) {
  const { color } = useTheme();
  const [message, setMessage] = useState('');
  const [busy, setBusy] = useState<Busy>(null);

  /** Abre el selector o la cámara y guarda lo elegido, mostrando el avance. */
  const take = async (launch: () => Promise<ImagePicker.ImagePickerResult>) => {
    setMessage('');
    // Al volver del selector puede pasar un rato hasta tener las fotos listas.
    setBusy({});
    try {
      const result = await launch();
      if (result.canceled || result.assets.length === 0) return;
      const total = result.assets.length;
      const items: NewPhoto[] = [];
      for (const asset of result.assets) {
        setBusy({ total, done: items.length });
        items.push({ uri: await persistImage(asset.uri), width: asset.width, height: asset.height });
      }
      onPicked(items);
      haptic.success();
      showToast(total === 1 ? 'Foto guardada' : `${total} fotos guardadas`);
      onClose();
    } catch {
      setMessage('No pudimos cargar las fotos. Probá de nuevo o elegí menos a la vez.');
    } finally {
      setBusy(null);
    }
  };

  const fromLibrary = () =>
    take(() =>
      // selectionLimit 0: sin tope propio, solo el que imponga el selector del teléfono.
      ImagePicker.launchImageLibraryAsync({
        mediaTypes: ['images'],
        allowsMultipleSelection: true,
        selectionLimit: 0,
        quality: 0.8,
      }),
    );

  const fromCamera = async () => {
    const perm = await ImagePicker.requestCameraPermissionsAsync();
    if (!perm.granted) {
      setMessage('Necesitamos permiso de la cámara. Podés activarlo en los ajustes del teléfono.');
      return;
    }
    await take(() => ImagePicker.launchCameraAsync({ mediaTypes: ['images'], quality: 0.8 }));
  };

  const options: { label: string; hint: string; icon: IconName; onPress: () => void }[] = [
    { label: 'Elegir de la galería', hint: 'Podés marcar varias a la vez', icon: 'images-outline', onPress: fromLibrary },
    ...(Platform.OS === 'web'
      ? []
      : [{ label: 'Sacar una foto', hint: 'Abrir la cámara', icon: 'camera-outline' as IconName, onPress: fromCamera }]),
  ];

  const saving = busy?.total !== undefined;

  return (
    // Mientras se guardan no se puede cerrar: se perdería el avance.
    <Sheet visible={visible} title="Nuevo momento" onClose={saving ? () => {} : () => { setBusy(null); onClose(); }}>
      {busy?.total !== undefined ? (
        <Loading
          label={busy.total === 1 ? 'Guardando la foto…' : `Guardando ${(busy.done ?? 0) + 1} de ${busy.total}…`}
          progress={(busy.done ?? 0) / busy.total}
        />
      ) : busy ? (
        <Loading label="Preparando las fotos…" />
      ) : (
        options.map((o) => (
          <PressableScale
            key={o.label}
            accessibilityRole="button"
            onPress={o.onPress}
            style={[styles.option, { backgroundColor: color.surface, borderColor: color.border }]}>
            <Icon name={o.icon} size={24} />
            <View style={{ flex: 1 }}>
              <Text variant="bodyStrong">{o.label}</Text>
              <Text variant="caption" tone="muted">
                {o.hint}
              </Text>
            </View>
            <Icon name="chevron-forward" size={18} color={color.inkSubtle} />
          </PressableScale>
        ))
      )}
      {message ? (
        <Text variant="label" tone="danger" accessibilityRole="alert">
          {message}
        </Text>
      ) : null}
    </Sheet>
  );
}

const styles = StyleSheet.create({
  option: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.md,
    padding: space.lg,
    borderRadius: radius.lg,
    borderWidth: StyleSheet.hairlineWidth,
  },
});
