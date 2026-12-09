import { Ionicons } from '@expo/vector-icons';
import { Pressable, type ViewStyle } from 'react-native';
import { useTheme, cardShadow } from '@/theme';

type Props = {
  icon: keyof typeof Ionicons.glyphMap;
  label: string;
  onPress: () => void;
  size?: number;
  color?: string;
  background?: string;
  elevated?: boolean;
  disabled?: boolean;
  style?: ViewStyle;
};

/** Circular icon button with a guaranteed ≥48pt touch target and an accessibility label. */
export function IconButton({ icon, label, onPress, size = 52, color, background, elevated, disabled, style }: Props) {
  const theme = useTheme();
  const dim = Math.max(size, theme.touchTarget);
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ disabled: !!disabled }}
      hitSlop={8}
      disabled={disabled}
      onPress={onPress}
      style={({ pressed }) => [
        {
          width: dim,
          height: dim,
          borderRadius: dim / 2,
          alignItems: 'center',
          justifyContent: 'center',
          backgroundColor: background ?? theme.colors.surface,
          opacity: disabled ? 0.4 : pressed ? 0.75 : 1,
          transform: [{ scale: pressed ? 0.94 : 1 }],
        },
        elevated && cardShadow(theme),
        style,
      ]}
    >
      <Ionicons name={icon} size={Math.round(dim * 0.44)} color={color ?? theme.colors.text} />
    </Pressable>
  );
}
