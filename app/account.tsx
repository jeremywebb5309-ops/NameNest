import { router } from 'expo-router';
import { useState } from 'react';
import { Alert, Platform, View } from 'react-native';
import { AppText, Button, Card, Screen } from '@/components';
import { SignInForm } from '@/features/account/SignInForm';
import { usePageTitle } from '@/hooks/usePageTitle';
import { deleteAccount, signOut } from '@/services/account';
import { syncNow } from '@/services/cloudSync';
import { showToast } from '@/store/toast';
import { useAccount, useSyncState } from '@/store/account';
import { useTheme } from '@/theme';

function confirm(title: string, message: string, action: string, onOk: () => void) {
  // Alert.alert with buttons does nothing on react-native-web, so the browser's own dialog is used there.
  if (Platform.OS === 'web') {
    if (typeof window !== 'undefined' && window.confirm(`${title}\n\n${message}`)) onOk();
    return;
  }
  Alert.alert(title, message, [
    { text: 'Cancel', style: 'cancel' },
    { text: action, style: 'destructive', onPress: onOk },
  ]);
}

function lastSyncedLabel(at: number | null): string {
  if (!at) return 'Not synced yet';
  const minutes = Math.round((Date.now() - at) / 60000);
  if (minutes < 1) return 'Synced just now';
  if (minutes < 60) return `Synced ${minutes} min ago`;
  return `Synced ${new Date(at).toLocaleString()}`;
}

export default function AccountScreen() {
  const theme = useTheme();
  usePageTitle('Account');
  const status = useAccount((s) => s.status);
  const email = useAccount((s) => s.email);
  const syncing = useAccount((s) => s.syncing);
  const syncError = useAccount((s) => s.syncError);
  const lastSyncedAt = useSyncState((s) => s.lastSyncedAt);
  const [deleting, setDeleting] = useState(false);

  if (status === 'off') {
    return (
      <Screen scroll edges={['bottom']}>
        <Card style={{ gap: theme.spacing.md }}>
          <AppText variant="heading">Accounts are coming soon</AppText>
          <AppText muted>Everything you save is kept on this device. No account is needed.</AppText>
        </Card>
      </Screen>
    );
  }

  if (status !== 'signedIn') {
    return (
      <Screen scroll edges={['bottom']}>
        <Card style={{ gap: theme.spacing.lg }}>
          <View style={{ gap: theme.spacing.xs }}>
            <AppText variant="heading">Sign in or create an account</AppText>
            <AppText muted>
              An account is optional. It keeps your likes and favorites on all your devices and lets you match names with your
              partner. The names you’ve already saved on this device come with you.
            </AppText>
          </View>
          <SignInForm
            onSignedIn={() => {
              showToast('You’re signed in');
              if (router.canGoBack()) router.back();
            }}
          />
        </Card>
      </Screen>
    );
  }

  return (
    <Screen scroll edges={['bottom']}>
      <Card style={{ gap: theme.spacing.md }}>
        <AppText variant="heading">Your account</AppText>
        <AppText>{email}</AppText>
        <AppText variant="bodySmall" muted>
          {syncing ? 'Syncing…' : lastSyncedLabel(lastSyncedAt)}
        </AppText>
        {syncError ? (
          <AppText variant="bodySmall" color={theme.colors.danger}>
            {syncError}
          </AppText>
        ) : null}
        <Button variant="secondary" label="Sync now" icon="sync-outline" onPress={() => void syncNow()} loading={syncing} />
        <Button
          variant="secondary"
          label="Sign out"
          onPress={() =>
            confirm('Sign out?', 'Your names stay on this device. Sign in again any time to sync them.', 'Sign out', () => {
              void signOut().then(() => showToast('Signed out'));
            })
          }
        />
      </Card>

      <Card style={{ gap: theme.spacing.md }}>
        <AppText variant="heading">Delete account</AppText>
        <AppText muted variant="bodySmall">
          This permanently deletes your account and everything stored with it online: your synced likes, favorites and
          partner connection. Your partner will no longer see your matches. Names saved on this device stay here.
        </AppText>
        <Button
          variant="ghost"
          label="Delete my account"
          loading={deleting}
          onPress={() =>
            confirm(
              'Delete your account?',
              'This can’t be undone. Your online data and partner connection will be deleted.',
              'Delete',
              () => {
                setDeleting(true);
                void deleteAccount().then((result) => {
                  setDeleting(false);
                  if (result.ok) {
                    showToast('Your account was deleted');
                    if (router.canGoBack()) router.back();
                  } else showToast(result.message);
                });
              },
            )
          }
        />
      </Card>
    </Screen>
  );
}
