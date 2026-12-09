/**
 * Brand palette. Raw brand values live in `brand`; screens should use the
 * semantic `ColorScheme` tokens so light and dark mode stay consistent.
 *
 * Contrast notes (WCAG):
 * - Sage (#A3B18A) and terracotta (#C98B77) are too light for body text on
 *   ivory, so they are used only for accents, fills and decorative elements.
 * - Text and primary buttons use charcoal / dark olive, which pass AA.
 */
export const brand = {
  ivory: '#F7F4ED',
  sage: '#A3B18A',
  olive: '#414A37',
  taupe: '#B9AA98',
  terracotta: '#C98B77',
  charcoal: '#292D29',
  white: '#FFFFFF',
} as const;

export type ColorScheme = {
  background: string;
  surface: string;
  surfaceMuted: string;
  border: string;
  text: string;
  textMuted: string;
  primary: string;
  onPrimary: string;
  accent: string;
  heart: string;
  pass: string;
  success: string;
  danger: string;
  shadow: string;
  overlay: string;
  chip: string;
  chipSelected: string;
  onChipSelected: string;
};

export const lightColors: ColorScheme = {
  background: brand.ivory,
  surface: brand.white,
  surfaceMuted: '#EFEADF',
  border: '#E2DACB',
  text: brand.charcoal,
  textMuted: '#5E625A', // 5.9:1 on ivory
  primary: brand.olive,
  onPrimary: brand.white,
  accent: brand.sage,
  heart: brand.terracotta,
  pass: '#8A8478',
  success: '#5B6B47',
  danger: '#A4513C',
  shadow: '#3B3527',
  overlay: 'rgba(41,45,41,0.45)',
  chip: '#EFEADF',
  chipSelected: brand.olive,
  onChipSelected: brand.white,
};

export const darkColors: ColorScheme = {
  background: '#1C1F1B',
  surface: '#262A25',
  surfaceMuted: '#30352E',
  border: '#3A4037',
  text: '#F2EEE5',
  textMuted: '#B9B4A8',
  primary: brand.sage,
  onPrimary: '#1C1F1B',
  accent: brand.sage,
  heart: '#D9A08E',
  pass: '#9C968A',
  success: brand.sage,
  danger: '#E0907B',
  shadow: '#000000',
  overlay: 'rgba(0,0,0,0.55)',
  chip: '#30352E',
  chipSelected: brand.sage,
  onChipSelected: '#1C1F1B',
};
