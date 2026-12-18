import { router, useLocalSearchParams } from 'expo-router';
import { View } from 'react-native';
import { AppText, Button, Card, LoadingState, Screen } from '@/components';
import { SignInForm } from '@/features/account/SignInForm';
import { JoinWithCode } from '@/features/together/JoinWithCode';
import { normalizeInviteCode } from '@/features/together/merge';
import { usePartner } from '@/features/together/useTogether';
import { usePageTitle } from '@/hooks/usePageTitle';
import { useAccount } from '@/store/account';
import { useTheme } from '@/theme';

/**
 * Opened from an invite link (https://nestofnames.com/join/ABCD2345 or
 * nestofnames://join/ABCD2345). Signs the partner in if needed, then connects.
 */
export default function JoinScreen() {
  const theme = useTheme();
  usePageTitle('Join your partner');
  const params = useLocalSearchParams<{ code?: string }>();
  const code = normalizeInviteCode(String(params.code ?? '')) ?? '';
  const status = useAccount((s) => s.status);
  const partner = usePartner();
  const goToTogether = () => router.replace('/together');

  return (
    <Screen scroll edges={['bottom']}>
      <View style={{ gap: theme.spacing.xs }}>
        <AppText variant="title">Pick names together</AppText>
        <AppText muted>
          You’ve been invited to match baby names on Nest of Names. You each swipe on your own, and the names you both love show
          up in Together. Passes stay private.
        </AppText>
      </View>

      {status === 'off' ? (
        <Card style={{ gap: theme.spacing.md }}>
          <AppText>Partner matching isn’t switched on in this version yet. You can still browse and save names.</AppText>
          <Button label="Start browsing" onPress={() => router.replace('/')} />
        </Card>
      ) : status === 'loading' ? (
        <LoadingState />
      ) : status === 'signedOut' ? (
        <Card style={{ gap: theme.spacing.lg }}>
          <View style={{ gap: theme.spacing.xs }}>
            <AppText variant="heading">Step 1: sign in</AppText>
            <AppText muted>A free account keeps your matches private to the two of you.</AppText>
          </View>
          <SignInForm />
        </Card>
      ) : partner.isPending ? (
        <LoadingState />
      ) : partner.data ? (
        <Card style={{ gap: theme.spacing.md }}>
          <AppText>
            You’re already connected{partner.data.name ? ` with ${partner.data.name}` : ''}. To join someone else, disconnect in
            Together first.
          </AppText>
          <Button label="Go to Together" onPress={goToTogether} />
        </Card>
      ) : (
        <Card style={{ gap: theme.spacing.lg }}>
          <AppText variant="heading">Connect with your partner</AppText>
          <JoinWithCode initialCode={code} onJoined={goToTogether} />
        </Card>
      )}
    </Screen>
  );
}
