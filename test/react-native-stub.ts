/** Lo mínimo de React Native que pide la librería del widget al probarla en Node. */
export const Image = { resolveAssetSource: () => ({ uri: '' }) };
export const Platform = { OS: 'android', select: <T,>(o: { android?: T; default?: T }) => o.android ?? o.default };
export const processColor = () => 0;
export const TurboModuleRegistry = { get: () => null, getEnforcing: () => ({}) };
export const NativeModules = {};
export const AppRegistry = { registerHeadlessTask: () => {}, registerComponent: () => {} };
export const View = () => null;
export const StyleSheet = { create: <T,>(s: T) => s };
export const requireNativeComponent = () => () => null;
