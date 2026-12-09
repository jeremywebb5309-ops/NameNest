import { View } from 'react-native';
import { AppText } from '@/components';
import { useTheme } from '@/theme';

export function ScoreBadge({ score, size = 52 }: { score: number; size?: number }) {
  const theme = useTheme();
  const color =
    score >= 85
      ? theme.colors.success
      : score >= 72
        ? theme.colors.primary
        : score >= 58
          ? theme.colors.textMuted
          : theme.colors.danger;
  return (
    <View
      accessible
      accessibilityLabel={`Compatibility score ${score} out of 100`}
      style={{
        width: size,
        height: size,
        borderRadius: size / 2,
        borderWidth: 2,
        borderColor: color,
        alignItems: 'center',
        justifyContent: 'center',
      }}
    >
      <AppText variant="subheading" color={color} maxFontSizeMultiplier={1.2}>
        {score}
      </AppText>
    </View>
  );
}
