import * as ImagePicker from 'expo-image-picker';
import { useState } from 'react';
import { Platform, StyleSheet, View } from 'react-native';

import { Icon, type IconName, PressableScale, Sheet, Text } from '@/components/ui';
import { type NewPhoto } from '@/data';
import { persistImage } from '@/lib/photos';
import { useTheme } from '@/theme/theme-context';
import { radius, space } from '@/theme/tokens';

type Props = {
  visible: boolean;
  onClose: () => void;
  onPicked: (items: NewPhoto[]) => void;
};

/** Hoja para elegir de la galería o sacar una foto. */
export function AddPhotoSheet({ visible, onClose, onPicked }: Props) {
  const { color } = useTheme();
  const [message, setMessage] = useState('');

  const finish = (result: ImagePicker.ImagePickerResult) => {
    if (result.canceled || result.assets.length === 0) return;
    onPicked(result.assets.map((a) => ({ uri: persistImage(a.uri), width: a.width, height: a.height })));
    setMessage('');
    onClose();
  };

  const fromLibrary = async () => {
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ['images'],
      allowsMultipleSelection: true,
      selectionLimit: 10,
      quality: 0.8,
    });
    finish(result);
  };

  const fromCamera = async () => {
    const perm = await ImagePicker.requestCameraPermissionsAsync();
    if (!perm.granted) {
      setMessage('Necesitamos permiso de la cámara. Podés activarlo en los ajustes del teléfono.');
      return;
    }
    finish(await ImagePicker.launchCameraAsync({ mediaTypes: ['images'], quality: 0.8 }));
  };

  const options: { label: string; hint: string; icon: IconName; onPress: () => void }[] = [
    { label: 'Elegir de la galería', hint: 'Hasta 10 fotos a la vez', icon: 'images-outline', onPress: fromLibrary },
    ...(Platform.OS === 'web'
      ? []
      : [{ label: 'Sacar una foto', hint: 'Abrir la cámara', icon: 'camera-outline' as IconName, onPress: fromCamera }]),
  ];

  return (
    <Sheet visible={visible} title="Nuevo momento" onClose={onClose}>
      {options.map((o) => (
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
      ))}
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
