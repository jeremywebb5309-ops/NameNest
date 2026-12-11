import Ionicons from '@expo/vector-icons/Ionicons';
import { Redirect, Tabs } from 'expo-router';
import { usePreferences } from '@/store/preferences';
import { useTheme } from '@/theme';

type IconName = keyof typeof Ionicons.glyphMap;

/**
 * Web version of the tab layout. Native tabs render on the web as a floating
 * text-only menu at the top of the page, so the browser gets a bottom tab bar
 * with icons instead, matching the phone apps. Same five tabs, same order.
 */
const TABS: { name: string; title: string; icon: IconName; activeIcon: IconName }[] = [
  { name: 'index', title: 'Discover', icon: 'sparkles-outline', activeIcon: 'sparkles' },
  { name: 'explore', title: 'Explore', icon: 'search-outline', activeIcon: 'search' },
  { name: 'builder', title: 'Builder', icon: 'construct-outline', activeIcon: 'construct' },
  { name: 'favorites', title: 'Favorites', icon: 'heart-outline', activeIcon: 'heart' },
  { name: 'together', title: 'Together', icon: 'people-outline', activeIcon: 'people' },
];

export default function TabsLayout() {
  const theme = useTheme();
  const onboardingComplete = usePreferences((s) => s.onboardingComplete);

  if (!onboardingComplete) return <Redirect href="/onboarding" />;

  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: theme.colors.primary,
        tabBarInactiveTintColor: theme.colors.textMuted,
        tabBarStyle: {
          backgroundColor: theme.colors.background,
          borderTopColor: theme.colors.border,
        },
        tabBarLabelStyle: { fontFamily: theme.fonts.sansMedium, fontSize: 11 },
        sceneStyle: { backgroundColor: theme.colors.background },
      }}
    >
      {TABS.map((tab) => (
        <Tabs.Screen
          key={tab.name}
          name={tab.name}
          options={{
            title: tab.title,
            tabBarIcon: ({ focused, color, size }) => (
              <Ionicons name={focused ? tab.activeIcon : tab.icon} size={size} color={String(color)} />
            ),
          }}
        />
      ))}
    </Tabs>
  );
}
