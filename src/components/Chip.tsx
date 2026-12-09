import { Pressable } from 'react-native';
import { haptics } from '@/services/haptics';
import { useTheme } from '@/theme';
import { AppText } from './AppText';

type Props = {
  label: string;
  selected?: boolean;
  onPress?: () => void;
  small?: boolean;
};

export function Chip({ label, selected, onPress, small }: Props) {
  const theme = useTheme();
  const { colors } = theme;
  const content = (
    <AppText variant={small ? 'caption' : 'label'} color={selected ? colors.onChipSelected : colors.text}>
      {label}
    </AppText>
  );
  const style = {
    backgroundColor: selected ? colors.chipSelected : colors.chip,
    borderRadius: theme.radius.pill,
    paddingHorizontal: small ? 10 : 14,
    paddingVertical: small ? 4 : 0,
    minHeight: small ? undefined : 40,
    justifyContent: 'center' as const,
  };
  if (!onPress)
    return (
      <Pressable disabled style={style}>
        {content}
      </Pressable>
    );
  return (
    <Pressable
      accessibilityRole="checkbox"
      accessibilityState={{ checked: !!selected }}
      accessibilityLabel={label}
      hitSlop={4}
      onPress={() => {
        haptics.tap();
        onPress();
      }}
      style={({ pressed }) => [style, { opacity: pressed ? 0.8 : 1 }]}
    >
      {content}
    </Pressable>
  );
}
