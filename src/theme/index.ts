import { useColorScheme } from 'react-native';
import { darkColors, lightColors, type ColorScheme } from './colors';
import { radius, spacing, typeScale, fonts, touchTarget } from './tokens';

export * from './colors';
export * from './tokens';

export type Theme = {
  dark: boolean;
  colors: ColorScheme;
  spacing: typeof spacing;
  radius: typeof radius;
  type: typeof typeScale;
  fonts: typeof fonts;
  touchTarget: number;
};

export function buildTheme(dark: boolean): Theme {
  return {
    dark,
    colors: dark ? darkColors : lightColors,
    spacing,
    radius,
    type: typeScale,
    fonts,
    touchTarget,
  };
}

const lightTheme = buildTheme(false);
const darkTheme = buildTheme(true);

/** Returns the theme for the current system appearance (light/dark). */
export function useTheme(): Theme {
  return useColorScheme() === 'dark' ? darkTheme : lightTheme;
}

/** Platform shadow that stays subtle in both modes. */
export function cardShadow(theme: Theme) {
  return {
    shadowColor: theme.colors.shadow,
    shadowOpacity: theme.dark ? 0.4 : 0.08,
    shadowRadius: 16,
    shadowOffset: { width: 0, height: 6 },
    elevation: 3,
  } as const;
}
