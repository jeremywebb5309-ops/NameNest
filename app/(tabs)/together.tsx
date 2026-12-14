import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { useEffect, useMemo, useState } from 'react';
import { Alert, Platform, RefreshControl, View } from 'react-native';
import { AppText, Button, Card, EmptyState, ErrorState, LoadingState, Screen, ScreenHeader } from '@/components';
import { NameRow } from '@/features/explore/NameRow';
import { JoinWithCode } from '@/features/together/JoinWithCode';
import { newMatches } from '@/features/together/merge';
import { useDisconnectPartner, useInviteCode, useMatches, usePartner } from '@/features/together/useTogether';
import { useNamesByIds } from '@/hooks/useNames';
import { usePageTitle } from '@/hooks/usePageTitle';
import { track } from '@/services/analytics';
import { haptics } from '@/services/haptics';
import { inviteLink, inviteMessage, type Partner } from '@/services/partner';
import { shareWithLink } from '@/services/share';
import { useAccount, useSyncState } from '@/store/account';
import { useInteractions } from '@/store/interactions';
import { usePreferences } from '@/store/preferences';
import { showToast } from '@/store/toast';
import { useTheme } from '@/theme';

const STEPS = [
  { icon: 'link-outline', title: 'Invite your partner', body: 'Share a private invite code or link.' },
  { icon: 'swap-horizontal-outline', title: 'Swipe separately', body: 'Each of you likes or passes on your own.' },
  { icon: 'heart-circle-outline', title: 'See your matches', body: 'Names you both love appear here. Passes stay private.' },
] as const;

function Steps() {
  const theme = useTheme();
  return (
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
  );
}

function useLikeCount() {
  return useInteractions((s) => Object.values(s.decisions).filter((d) => d === 'like').length);
}

/** Built without cloud settings: explain the feature honestly, no fake partner. */
function ComingSoon() {
  const theme = useTheme();
  const likes = useLikeCount();
  return (
    <>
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
      <Steps />
    </>
  );
}

function SignedOut() {
  const theme = useTheme();
  const likes = useLikeCount();
  return (
    <>
      <Card style={{ gap: theme.spacing.md }}>
        <AppText variant="heading">Match names with your partner</AppText>
        <AppText muted>
          Create a free account to connect with your partner. Your {likes} {likes === 1 ? 'like comes' : 'likes come'} with you,
          and the names you both love show up here.
        </AppText>
        <Button label="Sign in to start" icon="person-circle-outline" onPress={() => router.push('/account')} />
      </Card>
      <Steps />
    </>
  );
}

function Invite() {
  const theme = useTheme();
  const invite = useInviteCode(true);
  const myName = usePreferences((s) => s.profile.parentName);

  const share = async () => {
    if (!invite.data) return;
    const shared = await shareWithLink(inviteMessage(invite.data.code, myName), inviteLink(invite.data.code));
    if (shared) track({ name: 'partner_invited' });
  };

  return (
    <>
      <Card style={{ gap: theme.spacing.md }}>
        <AppText variant="heading">Invite your partner</AppText>
        <AppText muted>Send this code or link. When your partner joins, the names you both like appear here.</AppText>
        {invite.isPending ? (
          <LoadingState label="Making your code…" />
        ) : invite.error ? (
          <ErrorState message={invite.error.message} onAction={() => void invite.refetch()} />
        ) : invite.data ? (
          <>
            <View
              style={{
                alignItems: 'center',
                paddingVertical: theme.spacing.lg,
                borderRadius: theme.radius.md,
                backgroundColor: theme.colors.surfaceMuted,
              }}
            >
              <AppText variant="title" selectable accessibilityLabel={`Invite code ${invite.data.code.split('').join(' ')}`}>
                {invite.data.code.replace(/(.{4})/, '$1 ')}
              </AppText>
              <AppText variant="caption" muted>
                Works for 7 days, for one person
              </AppText>
            </View>
            <Button label="Share invite" icon="share-outline" onPress={() => void share()} />
          </>
        ) : null}
        {!myName.trim() ? (
          <View style={{ gap: theme.spacing.xs }}>
            <AppText variant="caption" muted>
              Add your first name so your partner knows it’s you.
            </AppText>
            <Button variant="ghost" compact label="Add your first name" onPress={() => router.push('/profile')} />
          </View>
        ) : null}
      </Card>
      <Card style={{ gap: theme.spacing.md }}>
        <AppText variant="heading">Got a code?</AppText>
        <JoinWithCode />
      </Card>
    </>
  );
}

function confirm(title: string, message: string, action: string, onOk: () => void) {
  if (Platform.OS === 'web') {
    if (typeof window !== 'undefined' && window.confirm(`${title}\n\n${message}`)) onOk();
    return;
  }
  Alert.alert(title, message, [
    { text: 'Cancel', style: 'cancel' },
    { text: action, style: 'destructive', onPress: onOk },
  ]);
}

function Matches({ partner }: { partner: Partner }) {
  const theme = useTheme();
  const matches = useMatches(true);
  const ids = useMemo(() => (matches.data ?? []).map((m) => m.nameId), [matches.data]);
  const names = useNamesByIds(ids);
  const disconnect = useDisconnectPartner();
  // Matches you hadn't seen when you opened this screen get a "New" badge.
  const [seenAtOpen] = useState(() => new Set(useSyncState.getState().seenMatches));
  const partnerName = partner.name?.trim() || 'your partner';

  // Celebrate names that became matches since you last looked.
  useEffect(() => {
    if (!matches.data) return;
    const seen = useSyncState.getState().seenMatches;
    const added = newMatches(ids, seen);
    if (added.length) {
      haptics.success();
      showToast(added.length === 1 ? 'It’s a match! You both love a new name.' : `${added.length} new matches!`);
      useSyncState.setState({ seenMatches: [...seen, ...added].slice(-2000) });
    }
  }, [matches.data, ids]);
  const isNew = (id: string) => !seenAtOpen.has(id);

  return (
    <>
      <Card style={{ gap: theme.spacing.xs, backgroundColor: theme.colors.surfaceMuted }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
          <Ionicons name="heart-circle" size={22} color={theme.colors.heart} />
          <AppText variant="subheading">You and {partnerName}</AppText>
        </View>
        <AppText variant="bodySmall" muted>
          {matches.data
            ? `${matches.data.length} ${matches.data.length === 1 ? 'name' : 'names'} you both love. Passes stay private.`
            : 'Names you both love appear here. Passes stay private.'}
        </AppText>
      </Card>

      {matches.isPending || (ids.length > 0 && names.isPending) ? (
        <LoadingState label="Finding your matches…" />
      ) : matches.error ? (
        <ErrorState message={matches.error.message} onAction={() => void matches.refetch()} />
      ) : !ids.length ? (
        <EmptyState
          icon="heart-half-outline"
          title="No matches yet"
          message={`Keep swiping. When you and ${partnerName} both like a name, it appears here.`}
          actionLabel="Discover names"
          onAction={() => router.navigate('/')}
        />
      ) : (
        <View style={{ gap: theme.spacing.sm }}>
          {(names.data ?? []).map((n) => (
            <Card key={n.id} style={{ paddingVertical: theme.spacing.xs }}>
              <NameRow
                name={n}
                right={
                  isNew(n.id) ? (
                    <AppText variant="label" color={theme.colors.heart}>
                      New
                    </AppText>
                  ) : undefined
                }
              />
            </Card>
          ))}
        </View>
      )}

      <Button
        variant="ghost"
        compact
        label="Disconnect from partner"
        loading={disconnect.isPending}
        onPress={() =>
          confirm(
            'Disconnect?',
            `You and ${partnerName} will stop seeing shared matches. Your own likes stay saved.`,
            'Disconnect',
            () => disconnect.mutate(undefined, { onError: (e) => showToast(e.message) }),
          )
        }
      />
    </>
  );
}

function SignedIn() {
  const partner = usePartner();
  if (partner.isPending) return <LoadingState />;
  if (partner.error) return <ErrorState message={partner.error.message} onAction={() => void partner.refetch()} />;
  return partner.data ? <Matches partner={partner.data} /> : <Invite />;
}

export default function TogetherScreen() {
  usePageTitle('Together');
  const status = useAccount((s) => s.status);
  const userId = useAccount((s) => s.userId);
  const [refreshing, setRefreshing] = useState(false);
  const partner = usePartner();
  const matches = useMatches(Boolean(partner.data));

  const refresh = async () => {
    setRefreshing(true);
    await Promise.all([partner.refetch(), partner.data ? matches.refetch() : Promise.resolve()]);
    setRefreshing(false);
  };

  return (
    <Screen
      scroll
      refreshControl={status === 'signedIn' && userId ? <RefreshControl refreshing={refreshing} onRefresh={refresh} /> : undefined}
    >
      <ScreenHeader title="Together" subtitle="Find the names you both love" />
      {status === 'off' ? (
        <ComingSoon />
      ) : status === 'loading' ? (
        <LoadingState />
      ) : status === 'signedOut' ? (
        <SignedOut />
      ) : (
        <SignedIn />
      )}
    </Screen>
  );
}
