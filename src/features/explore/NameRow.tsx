import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { Pressable, View } from 'react-native';
import { AppText } from '@/components';
import { GENDER_LABELS } from '@/features/discover/labels';
import { useTheme } from '@/theme';
import type { NameWithPopularity } from '@/types/name';

export function NameRow({ name, right }: { name: NameWithPopularity; right?: React.ReactNode }) {
  const theme = useTheme();
  const meaning = name.verification === 'disputed' && name.meaning === 'Uncertain' ? 'Meaning uncertain' : name.meaning;
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: theme.spacing.sm }}>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`${name.name}, ${GENDER_LABELS[name.gender]}, ${meaning}`}
        onPress={() => router.push({ pathname: '/name/[id]', params: { id: name.id } })}
        style={({ pressed }) => ({
          flex: 1,
          flexDirection: 'row',
          alignItems: 'center',
          gap: theme.spacing.md,
          paddingVertical: theme.spacing.md,
          minHeight: 64,
          opacity: pressed ? 0.7 : 1,
        })}
      >
        <View style={{ flex: 1, gap: 2 }}>
          <View style={{ flexDirection: 'row', alignItems: 'baseline', gap: 8 }}>
            <AppText variant="heading">{name.name}</AppText>
            <AppText variant="caption" muted>
              {GENDER_LABELS[name.gender]}
              {name.biblical ? ' · Biblical' : ''}
            </AppText>
          </View>
          <AppText variant="bodySmall" muted numberOfLines={1}>
            {meaning} · {name.origin}
          </AppText>
        </View>
        {right ? null : <Ionicons name="chevron-forward" size={18} color={theme.colors.textMuted} />}
      </Pressable>
      {right}
    </View>
  );
}
