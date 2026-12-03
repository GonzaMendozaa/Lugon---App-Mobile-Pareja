/**
 * Tokens de diseño de Luzalo. Única fuente de colores y tipografía:
 * ninguna pantalla usa hex directo. El modo oscuro será un segundo
 * objeto `Theme` con las mismas claves.
 */

export interface Tint {
  /** Fondo pastel */
  bg: string;
  /** Texto/ícono sobre el pastel */
  ink: string;
}

export interface Theme {
  mode: 'light' | 'dark';
  color: {
    background: string;
    surface: string;
    surfaceMuted: string;
    ink: string;
    inkMuted: string;
    inkSubtle: string;
    inverseInk: string;
    border: string;
    borderStrong: string;
    accent: string;
    accentInk: string;
    danger: string;
    overlay: string;
    tint: { yellow: Tint; green: Tint; lilac: Tint; peach: Tint };
  };
}

export type TintName = keyof Theme['color']['tint'];

export const lightTheme: Theme = {
  mode: 'light',
  color: {
    background: '#FAF8F3',
    surface: '#FFFFFF',
    surfaceMuted: '#F2EFE7',
    ink: '#1C1C1A',
    inkMuted: '#77746C',
    inkSubtle: '#A9A69C',
    inverseInk: '#FFFFFF',
    border: '#E6E2D8',
    borderStrong: '#D3CEC1',
    accent: '#3F5B4B',
    accentInk: '#FFFFFF',
    danger: '#B3372B',
    overlay: 'rgba(28,28,26,0.45)',
    tint: {
      yellow: { bg: '#FFE27A', ink: '#4A3A00' },
      green: { bg: '#BDEBC0', ink: '#1F4A2A' },
      lilac: { bg: '#D7C8FF', ink: '#3E2F7A' },
      peach: { bg: '#FFC9A8', ink: '#6E3414' },
    },
  },
};

/** Texto y velos sobre fotos: iguales en cualquier tema. */
export const onPhoto = {
  ink: '#FFFFFF',
  scrim: 'rgba(0,0,0,0.32)',
  /** Para texto chico */
  scrimStrong: 'rgba(0,0,0,0.45)',
} as const;

/** Visor de fotos: fondo negro en cualquier tema. */
export const viewer = { background: '#000000' } as const;

/** Festejo de aniversario: fondo nocturno en cualquier tema. */
export const celebration = {
  night: '#1F2E26',
  ink: '#FFFFFF',
  inkSoft: 'rgba(255,255,255,0.7)',
  gold: '#FFE27A',
} as const;

export const font = {
  display: 'InstrumentSerif_400Regular',
  displayItalic: 'InstrumentSerif_400Regular_Italic',
  regular: 'PlusJakartaSans_400Regular',
  medium: 'PlusJakartaSans_500Medium',
  semibold: 'PlusJakartaSans_600SemiBold',
} as const;

/** Escala tipográfica. Serif solo para títulos y cifras. */
export const type = {
  hero: { fontFamily: font.display, fontSize: 84, lineHeight: 84, letterSpacing: -2.5 },
  display: { fontFamily: font.display, fontSize: 48, lineHeight: 50, letterSpacing: -1.2 },
  title: { fontFamily: font.display, fontSize: 32, lineHeight: 36, letterSpacing: -0.6 },
  heading: { fontFamily: font.display, fontSize: 24, lineHeight: 28, letterSpacing: -0.3 },
  body: { fontFamily: font.regular, fontSize: 16, lineHeight: 24 },
  bodyStrong: { fontFamily: font.medium, fontSize: 16, lineHeight: 24 },
  label: { fontFamily: font.medium, fontSize: 14, lineHeight: 20 },
  caption: { fontFamily: font.regular, fontSize: 12, lineHeight: 16 },
} as const;

export type TypeVariant = keyof typeof type;

export const radius = { sm: 8, md: 14, lg: 22, xl: 30, pill: 999 } as const;

export const space = { xs: 4, sm: 8, md: 12, lg: 16, xl: 24, xxl: 32, huge: 48 } as const;

export const layout = {
  /** Ancho máximo del contenido (web / pantallas grandes) */
  maxWidth: 560,
  screenPadding: 20,
  /** Alto reservado abajo para la barra flotante */
  tabBarClearance: 110,
} as const;

export const motion = {
  duration: { fast: 140, base: 280, slow: 520 },
  spring: { damping: 18, stiffness: 220, mass: 0.8 },
  stagger: 60,
} as const;
