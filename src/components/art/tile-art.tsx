/**
 * Ilustraciones de los recuadros que todavía no tienen foto. Usan solo los colores
 * del tema, dejan libre la zona del texto (abajo a la izquierda) y no reciben toques.
 */
import { type ReactNode, useEffect } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, { Easing, useAnimatedStyle, useReducedMotion, useSharedValue, withRepeat, withTiming } from 'react-native-reanimated';
import Svg, { Circle, G, Path } from 'react-native-svg';

import { useTheme } from '@/theme/theme-context';
import { type TintName } from '@/theme/tokens';

/** Corazón centrado en (0,0), de unos 100 de ancho. */
const HEART = 'M0 38C-12 28-50 4-50-20C-50-38-37-48-24-48C-12-48-4-41 0-32C4-41 12-48 24-48C37-48 50-38 50-20C50 4 12 28 0 38Z';
/** Destello de cuatro puntas, de 20 de lado. */
const SPARKLE = 'M0-10C1-3 3-1 10 0C3 1 1 3 0 10C-1 3-3 1-10 0C-3-1-1-3 0-10Z';

const place = (x: number, y: number, scale: number, rotate = 0) => `translate(${x} ${y}) rotate(${rotate}) scale(${scale})`;

type CanvasProps = { width: number; height: number; align?: string; children: ReactNode };

/** Lienzo que cubre el recuadro, recortando lo que sobre sin deformar. */
function Canvas({ width, height, align = 'xMaxYMid', children }: CanvasProps) {
  return (
    <Svg width="100%" height="100%" viewBox={`0 0 ${width} ${height}`} preserveAspectRatio={`${align} slice`}>
      {children}
    </Svg>
  );
}

function Layer({ children }: { children: ReactNode }) {
  return (
    <View pointerEvents="none" style={StyleSheet.absoluteFill} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
      {children}
    </View>
  );
}

/** Sube y baja despacio. */
function Floating({ children }: { children: ReactNode }) {
  const reduced = useReducedMotion();
  const t = useSharedValue(0);

  useEffect(() => {
    if (reduced) return;
    t.set(withRepeat(withTiming(1, { duration: 3600, easing: Easing.inOut(Easing.sin) }), -1, true));
  }, [reduced, t]);

  const style = useAnimatedStyle(() => ({ transform: [{ translateY: t.value * -8 }] }));
  return <Animated.View style={[StyleSheet.absoluteFill, style]}>{children}</Animated.View>;
}

/** Contador: lomas suaves y dos globos corazón con los hilos enlazados. */
export function TogetherArt() {
  const { color } = useTheme();
  const { bg, ink } = color.tint.green;
  const paper = color.surface;

  return (
    <Layer>
      <Canvas width={350} height={360} align="xMaxYMax">
        <Circle cx={258} cy={112} r={96} fill={paper} opacity={0.28} />
        <Circle cx={258} cy={112} r={130} stroke={paper} strokeWidth={1.5} opacity={0.45} fill="none" />
        <Path d="M0 312C60 276 118 296 176 306C238 317 292 270 350 262V360H0Z" fill={ink} opacity={0.07} />
        <Path d="M0 344C70 316 140 352 214 332C268 318 312 306 350 316V360H0Z" fill={ink} opacity={0.09} />
        <G fill={ink} opacity={0.35}>
          <Path d={SPARKLE} transform={place(172, 54, 0.9)} />
          <Path d={SPARKLE} transform={place(322, 196, 0.7)} />
          <Path d={SPARKLE} transform={place(196, 170, 0.45)} />
        </G>
        <Circle cx={150} cy={104} r={3} fill={ink} opacity={0.25} />
        <Circle cx={312} cy={46} r={4} fill={paper} />
      </Canvas>

      <Floating>
        <Canvas width={350} height={360} align="xMaxYMax">
          {/* Hilos */}
          <G stroke={ink} strokeWidth={1.4} fill="none" opacity={0.45} strokeLinecap="round">
            <Path d="M231 138C226 174 276 190 262 226C255 244 262 256 270 266" />
            <Path d="M290 118C298 164 240 190 262 226" />
          </G>
          <G transform={place(231, 100, 0.8, -12)}>
            <Path d={HEART} fill={ink} opacity={0.8} />
            <Path d="M-34-24C-33-34-25-39-18-38" stroke={bg} strokeWidth={5} strokeLinecap="round" fill="none" />
          </G>
          <G transform={place(291, 88, 0.62, 14)}>
            <Path d={HEART} fill={paper} />
            <Path d={HEART} fill="none" stroke={ink} strokeWidth={2.5} opacity={0.5} />
          </G>
        </Canvas>
      </Floating>
    </Layer>
  );
}

/** Cita: un camino punteado que termina en un pin con corazón. */
export function RouteArt({ tint = 'yellow' }: { tint?: TintName }) {
  const { color } = useTheme();
  const { ink } = color.tint[tint];
  const paper = color.surface;

  return (
    <Layer>
      <Canvas width={170} height={148} align="xMaxYMin">
        <G stroke={paper} strokeWidth={9} fill="none" opacity={0.5} strokeLinecap="round">
          <Path d="M64-6C82 40 140 30 178 62" />
          <Path d="M178 4C140 22 128 58 138 98" />
        </G>
        <Path d="M62 40C86 16 98 62 120 54C130 50 134 44 136 40" stroke={ink} strokeWidth={2} strokeDasharray="2 6" strokeLinecap="round" fill="none" opacity={0.55} />
        <Circle cx={62} cy={40} r={4} fill={ink} opacity={0.55} />
        <G transform="translate(138 36)">
          <Path d="M0 8C-7-1-15-7-15-15A15 15 0 0 1 15-15C15-7 7-1 0 8Z" fill={ink} opacity={0.85} />
          <Path d={HEART} fill={paper} transform={place(0, -15, 0.15)} />
        </G>
        <Path d={SPARKLE} fill={ink} opacity={0.3} transform={place(98, 20, 0.6)} />
      </Canvas>
    </Layer>
  );
}

/** Recordatorios: una campana que suena. */
export function BellArt() {
  const { color } = useTheme();
  const { ink } = color.tint.lilac;
  const paper = color.surface;

  return (
    <Layer>
      <Canvas width={170} height={148} align="xMaxYMin">
        <G fill="none" stroke={paper} strokeWidth={1.5}>
          <Circle cx={130} cy={42} r={34} opacity={0.9} />
          <Circle cx={130} cy={42} r={52} opacity={0.6} />
          <Circle cx={130} cy={42} r={72} opacity={0.35} />
        </G>
        <G transform="translate(130 42) rotate(14)">
          <Path d="M-16 9C-12 5-12 0-12-5C-12-14-7-19 0-19C7-19 12-14 12-5C12 0 12 5 16 9Z" fill={ink} opacity={0.82} />
          <Circle cx={0} cy={-21} r={3} fill={ink} opacity={0.82} />
          <Path d="M-5 13A5 5 0 0 0 5 13Z" fill={ink} opacity={0.82} />
        </G>
        <G stroke={ink} strokeWidth={2} strokeLinecap="round" opacity={0.4} fill="none">
          <Path d="M104 30C102 35 102 41 104 46" />
          <Path d="M157 36C160 42 160 49 156 54" />
        </G>
        <Path d={SPARKLE} fill={ink} opacity={0.3} transform={place(86, 24, 0.55)} />
        <Path d={SPARKLE} fill={paper} transform={place(152, 82, 0.6)} />
      </Canvas>
    </Layer>
  );
}

/** Próxima cita (bloque grande): manzanas de un mapa y el camino hasta el lugar. */
export function PlanArt({ tint }: { tint: TintName }) {
  const { color } = useTheme();
  const { ink } = color.tint[tint];
  const paper = color.surface;

  return (
    <Layer>
      <Canvas width={350} height={320} align="xMaxYMid">
        <G stroke={paper} strokeWidth={14} fill="none" opacity={0.42} strokeLinecap="round">
          <Path d="M150-10C170 80 280 70 372 130" />
          <Path d="M372 34C290 66 252 128 270 220C278 262 300 296 318 334" />
          <Path d="M178 208C230 184 300 214 372 196" />
        </G>
        <Circle cx={274} cy={116} r={50} fill={paper} opacity={0.35} />
        <Path d="M186 214C214 184 232 232 262 206C284 187 262 164 274 140" stroke={ink} strokeWidth={2.5} strokeDasharray="2 9" strokeLinecap="round" fill="none" opacity={0.55} />
        <Circle cx={186} cy={214} r={6} fill={ink} opacity={0.55} />
        <G transform="translate(274 128)">
          <Path d="M0 12C-12-3-26-13-26-27A26 26 0 0 1 26-27C26-13 12-3 0 12Z" fill={ink} opacity={0.85} />
          <Path d={HEART} fill={paper} transform={place(0, -26, 0.27)} />
        </G>
        <G fill={ink} opacity={0.3}>
          <Path d={SPARKLE} transform={place(214, 92, 0.9)} />
          <Path d={SPARKLE} transform={place(324, 156, 0.65)} />
        </G>
      </Canvas>
    </Layer>
  );
}

/** Portada de canción sin imagen: un vinilo asomando. */
export function VinylArt({ tint }: { tint: TintName }) {
  const { color } = useTheme();
  const { bg, ink } = color.tint[tint];
  const paper = color.surface;

  return (
    <Layer>
      <Canvas width={200} height={200} align="xMidYMid">
        <Circle cx={100} cy={100} r={78} fill={ink} opacity={0.88} />
        <G fill="none" stroke={bg} strokeWidth={0.8} opacity={0.35}>
          <Circle cx={100} cy={100} r={68} />
          <Circle cx={100} cy={100} r={58} />
          <Circle cx={100} cy={100} r={48} />
        </G>
        <Circle cx={100} cy={100} r={32} fill={bg} />
        <Path d={HEART} fill={ink} transform={place(100, 101, 0.24)} />
        <Path d="M42 70A66 66 0 0 1 70 42" stroke={paper} strokeWidth={4} strokeLinecap="round" fill="none" opacity={0.35} />
        <G fill={ink} opacity={0.35}>
          <Path d={SPARKLE} transform={place(174, 32, 1)} />
          <Path d={SPARKLE} transform={place(26, 170, 0.7)} />
        </G>
      </Canvas>
    </Layer>
  );
}
