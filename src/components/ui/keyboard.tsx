/**
 * Manejo del teclado en el celular. En Android (borde a borde) las herramientas de React Native
 * no se enteran del teclado dentro de las hojas, por eso se usa react-native-keyboard-controller.
 * La versión web está en keyboard.web.tsx.
 */
import { type ReactNode, type Ref } from 'react';
import { type ScrollViewInstance, type ScrollViewProps, type StyleProp, type ViewStyle } from 'react-native';
import { KeyboardAvoidingView, KeyboardAwareScrollView, KeyboardProvider } from 'react-native-keyboard-controller';

export function KeyboardRoot({ children }: { children: ReactNode }) {
  return (
    <KeyboardProvider statusBarTranslucent navigationBarTranslucent preserveEdgeToEdge preload={false}>
      {children}
    </KeyboardProvider>
  );
}

/** Contenedor que se achica para quedar por encima del teclado. */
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
    <KeyboardAvoidingView behavior="padding" style={style} pointerEvents={pointerEvents}>
      {children}
    </KeyboardAvoidingView>
  );
}

/** Scroll que lleva el campo activo a la vista cuando se abre el teclado. */
export function KeyboardScroll({ ref, ...props }: ScrollViewProps & { ref?: Ref<ScrollViewInstance> }) {
  return <KeyboardAwareScrollView ref={ref as never} bottomOffset={24} {...props} />;
}
