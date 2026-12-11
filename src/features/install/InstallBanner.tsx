import { Ionicons } from '@expo/vector-icons';
import { Pressable, View } from 'react-native';
import { AppText, Button, Card } from '@/components';
import { promptInstall, useInstallMethod } from '@/services/installPrompt';
import { usePreferences } from '@/store/preferences';
import { useTheme } from '@/theme';

/**
 * Web only: suggests adding Nest of Names to the Home Screen. Saved names live
 * in this browser, and Safari can clear a site's storage after a week without
 * a visit unless it is on the Home Screen. Hidden once installed or dismissed.
 */
export function InstallBanner() {
  const theme = useTheme();
  const method = useInstallMethod();
  const dismissed = usePreferences((s) => s.installPromptDismissed);
  const dismiss = usePreferences((s) => s.dismissInstallPrompt);

  if (method === 'none' || dismissed) return null;

  return (
    <Card style={{ gap: theme.spacing.sm, backgroundColor: theme.colors.surfaceMuted }}>
      <View style={{ flexDirection: 'row', alignItems: 'flex-start', gap: theme.spacing.sm }}>
        <Ionicons name="phone-portrait-outline" size={20} color={theme.colors.text} style={{ marginTop: 2 }} />
        <View style={{ flex: 1, gap: theme.spacing.xxs }}>
          <AppText variant="subheading">Keep your names safe</AppText>
          <AppText variant="bodySmall" muted>
            {method === 'ios'
              ? 'Your names are saved in this browser. Add Nest of Names to your Home Screen so they stay put: tap the Share button, then “Add to Home Screen”.'
              : 'Your names are saved in this browser. Install Nest of Names to open it like an app and keep them close.'}
          </AppText>
        </View>
        <Pressable accessibilityRole="button" accessibilityLabel="Dismiss" hitSlop={10} onPress={dismiss} style={{ padding: 2 }}>
          <Ionicons name="close" size={20} color={theme.colors.textMuted} />
        </Pressable>
      </View>
      {method === 'prompt' ? (
        <Button
          label="Install"
          icon="download-outline"
          compact
          onPress={async () => {
            if (await promptInstall()) dismiss();
          }}
        />
      ) : null}
    </Card>
  );
}
