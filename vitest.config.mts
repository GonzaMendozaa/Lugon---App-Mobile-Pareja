import { fileURLToPath } from 'node:url';
import { defineConfig } from 'vitest/config';

// El widget se prueba con las fuentes de su librería y un React Native de mentira.
export default defineConfig({
  resolve: {
    alias: [
      { find: /^react-native$/, replacement: fileURLToPath(new URL('./test/react-native-stub.ts', import.meta.url)) },
      // La versión compilada usa require(), que se saltea el alias: se prueban las fuentes.
      { find: /^react-native-android-widget$/, replacement: fileURLToPath(new URL('./node_modules/react-native-android-widget/src/index.ts', import.meta.url)) },
    ],
  },
  test: { server: { deps: { inline: ['react-native-android-widget'] } } },
});
