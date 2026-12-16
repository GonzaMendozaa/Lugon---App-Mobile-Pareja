// Punto de entrada del celular: además de la app, registra quién dibuja el widget de la pantalla de inicio.
import 'expo-router/entry';
import { registerWidgetTaskHandler } from 'react-native-android-widget';

import './src/lib/push-task';
import { widgetTaskHandler } from './src/widget/widget-task-handler';

registerWidgetTaskHandler(widgetTaskHandler);
