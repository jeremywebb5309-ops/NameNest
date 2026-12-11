import Ionicons from '@expo/vector-icons/Ionicons';
import { Redirect } from 'expo-router';
import { Platform } from 'react-native';
import { NativeTabs } from 'expo-router/native-tabs';
import { usePreferences } from '@/store/preferences';
import { useTheme } from '@/theme';

/**
 * Native bottom tabs (UITabBarController on iOS, BottomNavigationView on
 * Android). iOS uses SF Symbols; Android uses Ionicons rendered as images.
 * The web uses `_layout.web.tsx` instead.
 */
// Vector-icon rasterisation is native-only.
const androidIcon = (name: keyof typeof Ionicons.glyphMap) =>
  Platform.OS === 'web' ? undefined : <NativeTabs.Trigger.VectorIcon family={Ionicons} name={name} />;

export default function TabsLayout() {
  const theme = useTheme();
  const onboardingComplete = usePreferences((s) => s.onboardingComplete);

  if (!onboardingComplete) return <Redirect href="/onboarding" />;

  return (
    <NativeTabs
      tintColor={theme.colors.primary}
      iconColor={{ default: theme.colors.textMuted, selected: theme.colors.primary }}
      backgroundColor={theme.colors.background}
      indicatorColor={theme.colors.surfaceMuted}
      labelStyle={{ fontFamily: theme.fonts.sansMedium, fontSize: 11 }}
    >
      <NativeTabs.Trigger name="index">
        <NativeTabs.Trigger.Label>Discover</NativeTabs.Trigger.Label>
        <NativeTabs.Trigger.Icon sf={{ default: 'sparkles', selected: 'sparkles' }} src={androidIcon('sparkles-outline')} />
      </NativeTabs.Trigger>
      <NativeTabs.Trigger name="explore">
        <NativeTabs.Trigger.Label>Explore</NativeTabs.Trigger.Label>
        <NativeTabs.Trigger.Icon sf="magnifyingglass" src={androidIcon('search-outline')} />
      </NativeTabs.Trigger>
      <NativeTabs.Trigger name="builder">
        <NativeTabs.Trigger.Label>Builder</NativeTabs.Trigger.Label>
        <NativeTabs.Trigger.Icon sf="textformat" src={androidIcon('construct-outline')} />
      </NativeTabs.Trigger>
      <NativeTabs.Trigger name="favorites">
        <NativeTabs.Trigger.Label>Favorites</NativeTabs.Trigger.Label>
        <NativeTabs.Trigger.Icon sf={{ default: 'heart', selected: 'heart.fill' }} src={androidIcon('heart-outline')} />
      </NativeTabs.Trigger>
      <NativeTabs.Trigger name="together">
        <NativeTabs.Trigger.Label>Together</NativeTabs.Trigger.Label>
        <NativeTabs.Trigger.Icon sf={{ default: 'person.2', selected: 'person.2.fill' }} src={androidIcon('people-outline')} />
      </NativeTabs.Trigger>
    </NativeTabs>
  );
}
