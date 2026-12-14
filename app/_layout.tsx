import { Inter_400Regular, Inter_500Medium, Inter_600SemiBold } from '@expo-google-fonts/inter';
import {
  PlayfairDisplay_400Regular,
  PlayfairDisplay_400Regular_Italic,
  PlayfairDisplay_600SemiBold,
  useFonts,
} from '@expo-google-fonts/playfair-display';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { DarkTheme, DefaultTheme, SplashScreen, Stack, ThemeProvider } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useEffect, useState } from 'react';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { Toast } from '@/components/Toast';
import { WebFrame } from '@/components/WebFrame';
import { track } from '@/services/analytics';
import { startCloud } from '@/services/cloudSync';
// Registers the browser's install listener as early as possible (web only).
import '@/services/installPrompt';
import { usePreferences } from '@/store/preferences';
import { useTheme } from '@/theme';

export { ErrorBoundary } from 'expo-router';

SplashScreen.preventAutoHideAsync().catch(() => {});

export default function RootLayout() {
  const [queryClient] = useState(
    () =>
      new QueryClient({
        defaultOptions: { queries: { staleTime: 5 * 60 * 1000, retry: 1 } },
      }),
  );
  const [fontsLoaded, fontError] = useFonts({
    PlayfairDisplay_400Regular,
    PlayfairDisplay_400Regular_Italic,
    PlayfairDisplay_600SemiBold,
    Inter_400Regular,
    Inter_500Medium,
    Inter_600SemiBold,
  });
  const hydrated = usePreferences((s) => s.hydrated);
  const theme = useTheme();
  const ready = (fontsLoaded || Boolean(fontError)) && hydrated;

  useEffect(() => {
    if (ready) {
      SplashScreen.hideAsync().catch(() => {});
      track({ name: 'app_opened' });
      // Accounts and sync (Phase 2). Does nothing when the app has no cloud settings.
      startCloud();
    }
  }, [ready]);

  if (!ready) return null;

  const navTheme = theme.dark ? DarkTheme : DefaultTheme;
  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <SafeAreaProvider>
        <QueryClientProvider client={queryClient}>
          <ThemeProvider
            value={{
              ...navTheme,
              colors: {
                ...navTheme.colors,
                background: theme.colors.background,
                card: theme.colors.background,
                text: theme.colors.text,
                primary: theme.colors.primary,
                border: theme.colors.border,
              },
            }}
          >
            <StatusBar style={theme.dark ? 'light' : 'dark'} />
            <WebFrame>
              <Stack
                screenOptions={{
                  headerShadowVisible: false,
                  headerStyle: { backgroundColor: theme.colors.background },
                  headerTintColor: theme.colors.text,
                  headerTitleStyle: { fontFamily: theme.fonts.serif, fontSize: 18 },
                  headerBackButtonDisplayMode: 'minimal',
                  contentStyle: { backgroundColor: theme.colors.background },
                }}
              >
                <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
                <Stack.Screen name="onboarding" options={{ headerShown: false, gestureEnabled: false, animation: 'fade' }} />
                <Stack.Screen name="name/[id]" options={{ title: '' }} />
                <Stack.Screen name="collection/[slug]" options={{ title: '' }} />
                <Stack.Screen name="profile" options={{ presentation: 'modal', title: 'Profile & settings' }} />
                <Stack.Screen name="account" options={{ presentation: 'modal', title: 'Account' }} />
                <Stack.Screen name="join/[code]" options={{ title: '' }} />
              </Stack>
              <Toast />
            </WebFrame>
          </ThemeProvider>
        </QueryClientProvider>
      </SafeAreaProvider>
    </GestureHandlerRootView>
  );
}
