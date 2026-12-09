export const spacing = {
  xxs: 2,
  xs: 4,
  sm: 8,
  md: 12,
  lg: 16,
  xl: 24,
  xxl: 32,
  xxxl: 48,
} as const;

export const radius = {
  sm: 8,
  md: 14,
  lg: 20,
  xl: 28,
  pill: 999,
} as const;

/** Minimum touch target size (Apple HIG 44pt, Material 48dp). */
export const touchTarget = 48;

export const fonts = {
  serif: 'PlayfairDisplay_600SemiBold',
  serifRegular: 'PlayfairDisplay_400Regular',
  serifItalic: 'PlayfairDisplay_400Regular_Italic',
  sans: 'Inter_400Regular',
  sansMedium: 'Inter_500Medium',
  sansSemiBold: 'Inter_600SemiBold',
} as const;

export const typeScale = {
  display: { fontFamily: fonts.serif, fontSize: 44, lineHeight: 52 },
  title: { fontFamily: fonts.serif, fontSize: 30, lineHeight: 38 },
  heading: { fontFamily: fonts.serif, fontSize: 22, lineHeight: 30 },
  subheading: { fontFamily: fonts.sansSemiBold, fontSize: 16, lineHeight: 22 },
  body: { fontFamily: fonts.sans, fontSize: 16, lineHeight: 24 },
  bodySmall: { fontFamily: fonts.sans, fontSize: 14, lineHeight: 20 },
  label: { fontFamily: fonts.sansMedium, fontSize: 13, lineHeight: 18, letterSpacing: 0.3 },
  caption: { fontFamily: fonts.sans, fontSize: 12, lineHeight: 16 },
  overline: { fontFamily: fonts.sansSemiBold, fontSize: 11, lineHeight: 14, letterSpacing: 1.2 },
} as const;

export type TypeVariant = keyof typeof typeScale;
