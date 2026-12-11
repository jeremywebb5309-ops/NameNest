import { Ionicons } from '@expo/vector-icons';
import { View } from 'react-native';
import { AppText, Card, Screen, ScreenHeader } from '@/components';
import { useInteractions } from '@/store/interactions';
import { useTheme } from '@/theme';
import { usePageTitle } from '@/hooks/usePageTitle';

const STEPS = [
  { icon: 'link-outline', title: 'Invite your partner', body: 'Share a private invite code or link.' },
  { icon: 'swap-horizontal-outline', title: 'Swipe separately', body: 'Each of you likes or passes on your own.' },
  { icon: 'heart-circle-outline', title: 'See your matches', body: 'Names you both love appear here. Passes stay private.' },
] as const;

/**
 * Partner matching needs accounts and a cloud database (Phase 2).
 * This screen is deliberately honest: it explains the feature and shows how
 * many likes are ready to compare, without simulating a partner.
 */
export default function TogetherScreen() {
  const theme = useTheme();
  usePageTitle('Together');
  const likes = useInteractions((s) => Object.values(s.decisions).filter((d) => d === 'like').length);
  return (
    <Screen scroll>
      <ScreenHeader title="Together" subtitle="Find the names you both love" />
      <Card style={{ gap: theme.spacing.md, backgroundColor: theme.colors.surfaceMuted }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
          <Ionicons name="time-outline" size={18} color={theme.colors.textMuted} />
          <AppText variant="label" muted>
            Coming in the next update
          </AppText>
        </View>
        <AppText>
          Partner matching needs a secure account so your likes can be compared privately. Until then, keep swiping — your {likes}{' '}
          {likes === 1 ? 'like is' : 'likes are'} saved on this device and will be ready to match.
        </AppText>
      </Card>
      <View style={{ gap: theme.spacing.lg }}>
        {STEPS.map((s, i) => (
          <View key={s.title} style={{ flexDirection: 'row', gap: theme.spacing.lg, alignItems: 'flex-start' }}>
            <View
              style={{
                width: 44,
                height: 44,
                borderRadius: 22,
                backgroundColor: theme.colors.surface,
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              <Ionicons name={s.icon} size={22} color={theme.colors.primary} />
            </View>
            <View style={{ flex: 1, gap: 2 }}>
              <AppText variant="subheading">
                {i + 1}. {s.title}
              </AppText>
              <AppText muted>{s.body}</AppText>
            </View>
          </View>
        ))}
      </View>
    </Screen>
  );
}
