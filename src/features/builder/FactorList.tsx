import { View } from 'react-native';
import { AppText } from '@/components';
import { useTheme } from '@/theme';
import type { ScoreFactor } from './compatibility';

export function FactorList({ factors }: { factors: ScoreFactor[] }) {
  const theme = useTheme();
  if (!factors.length) return null;
  return (
    <View style={{ gap: 8 }}>
      {factors.map((f) => (
        <View key={f.key} style={{ flexDirection: 'row', gap: 10 }}>
          <AppText
            variant="label"
            style={{ width: 34, textAlign: 'right' }}
            color={f.delta > 0 ? theme.colors.success : f.delta < 0 ? theme.colors.danger : theme.colors.textMuted}
          >
            {f.delta > 0 ? `+${f.delta}` : f.delta < 0 ? `${f.delta}` : '•'}
          </AppText>
          <View style={{ flex: 1 }}>
            <AppText variant="label">{f.label}</AppText>
            <AppText variant="bodySmall" muted>
              {f.detail}
            </AppText>
          </View>
        </View>
      ))}
    </View>
  );
}
