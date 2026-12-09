import { Text, type TextProps } from 'react-native';
import { useTheme, type TypeVariant } from '@/theme';

type Props = TextProps & {
  variant?: TypeVariant;
  muted?: boolean;
  color?: string;
  center?: boolean;
};

/** Themed text. Respects the system font-size setting (allowFontScaling) with a sane cap. */
export function AppText({ variant = 'body', muted, color, center, style, ...rest }: Props) {
  const theme = useTheme();
  return (
    <Text
      maxFontSizeMultiplier={variant === 'display' || variant === 'title' ? 1.4 : 1.8}
      {...rest}
      style={[
        theme.type[variant],
        { color: color ?? (muted ? theme.colors.textMuted : theme.colors.text) },
        variant === 'overline' && { textTransform: 'uppercase' },
        center && { textAlign: 'center' },
        style,
      ]}
    />
  );
}
