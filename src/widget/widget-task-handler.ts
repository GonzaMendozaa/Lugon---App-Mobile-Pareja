import type { WidgetTaskHandlerProps } from 'react-native-android-widget';

import { buildSnapWidget, loadingWidget } from './build-widget';

/** Android despierta esta función cuando el widget se agrega, cambia de tamaño o toca actualizarse. */
export async function widgetTaskHandler(props: WidgetTaskHandlerProps) {
  if (props.widgetInfo.widgetName !== 'Snap') return;
  switch (props.widgetAction) {
    case 'WIDGET_ADDED':
    case 'WIDGET_UPDATE':
    case 'WIDGET_RESIZED':
      // Primero algo visible: si la red tarda, el widget no queda en blanco.
      if (props.widgetAction === 'WIDGET_ADDED') props.renderWidget(loadingWidget(props.widgetInfo));
      props.renderWidget(await buildSnapWidget(props.widgetInfo));
      break;
    default:
      break;
  }
}
