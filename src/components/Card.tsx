import { View, type ViewProps } from 'react-native';
import { cardShadow, useTheme } from '@/theme';

export function Card({ style, ...rest }: ViewProps) {
  const theme = useTheme();
  return (
    <View
      style={[
        {
          backgroundColor: theme.colors.surface,
          borderRadius: theme.radius.lg,
          padding: theme.spacing.lg,
        },
        cardShadow(theme),
        style,
      ]}
      {...rest}
    />
  );
}
