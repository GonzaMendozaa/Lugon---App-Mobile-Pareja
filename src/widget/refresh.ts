/**
 * Pide que el widget se vuelva a dibujar con lo último de la nube. Solo en Android y solo si esta
 * versión de la app trae el widget: en otra versión, o en web, no hace nada.
 */
import { Platform } from 'react-native';

export async function refreshSnapWidget(): Promise<void> {
  if (Platform.OS !== 'android') return;
  try {
    /* eslint-disable @typescript-eslint/no-require-imports */
    const { requestWidgetUpdate } = require('react-native-android-widget') as typeof import('react-native-android-widget');
    const { buildSnapWidget } = require('./build-widget') as typeof import('./build-widget');
    /* eslint-enable @typescript-eslint/no-require-imports */
    await requestWidgetUpdate({ widgetName: 'Snap', renderWidget: buildSnapWidget });
  } catch {
    /* sin el módulo nativo (versión anterior de la app) o sin widget en pantalla */
  }
}

/** Abre el aviso de Android para poner el widget en la pantalla de inicio. */
export async function pinSnapWidget(): Promise<boolean> {
  if (Platform.OS !== 'android') return false;
  try {
    /* eslint-disable @typescript-eslint/no-require-imports */
    const { requestPinWidget } = require('react-native-android-widget') as typeof import('react-native-android-widget');
    /* eslint-enable @typescript-eslint/no-require-imports */
    return await requestPinWidget({ widgetName: 'Snap' });
  } catch {
    return false;
  }
}
