/** En la web el navegador ya acomoda la pantalla al teclado. */
import { type ReactNode, type Ref } from 'react';
import { ScrollView, type ScrollViewInstance, type ScrollViewProps, type StyleProp, View, type ViewStyle } from 'react-native';

export function KeyboardRoot({ children }: { children: ReactNode }) {
  return <>{children}</>;
}

export function KeyboardAvoid({
  children,
  style,
  pointerEvents,
}: {
  children: ReactNode;
  style?: StyleProp<ViewStyle>;
  pointerEvents?: 'box-none';
}) {
  return (
    <View style={style} pointerEvents={pointerEvents}>
      {children}
    </View>
  );
}

export function KeyboardScroll({ ref, ...props }: ScrollViewProps & { ref?: Ref<ScrollViewInstance> }) {
  return <ScrollView ref={ref} {...props} />;
}
