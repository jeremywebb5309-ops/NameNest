import { useEffect } from 'react';
import { View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useToast } from '@/store/toast';
import { useTheme } from '@/theme';
import { AppText } from './AppText';

const VISIBLE_MS = 2600;

/** Renders the current toast near the bottom of the screen. Mount once, in the root layout. */
export function Toast() {
  const theme = useTheme();
  const insets = useSafeAreaInsets();
  const message = useToast((s) => s.message);
  const key = useToast((s) => s.key);
  const hide = useToast((s) => s.hide);

  useEffect(() => {
    if (!message) return;
    const timer = setTimeout(hide, VISIBLE_MS);
    return () => clearTimeout(timer);
  }, [message, key, hide]);

  if (!message) return null;
  return (
    <View
      pointerEvents="none"
      style={{
        position: 'absolute',
        left: 0,
        right: 0,
        // Sits above the bottom tab bar.
        bottom: insets.bottom + 88,
        alignItems: 'center',
        paddingHorizontal: theme.spacing.xl,
      }}
    >
      <View
        accessibilityRole="alert"
        accessibilityLiveRegion="polite"
        style={{
          backgroundColor: theme.colors.text,
          borderRadius: theme.radius.pill,
          paddingVertical: theme.spacing.sm,
          paddingHorizontal: theme.spacing.lg,
        }}
      >
        <AppText variant="label" color={theme.colors.background}>
          {message}
        </AppText>
      </View>
    </View>
  );
}
