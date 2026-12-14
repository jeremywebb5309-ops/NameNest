import { router } from 'expo-router';
import { Alert, Platform, View } from 'react-native';
import { AppText, Button, Card, Chip, Field, Screen } from '@/components';
import { nameRepository } from '@/services';
import { useAccount } from '@/store/account';
import { useInteractions } from '@/store/interactions';
import { usePreferences } from '@/store/preferences';
import { useTheme } from '@/theme';
import { NAMING_STYLES, STYLE_LABELS, type BabyGender } from '@/types/name';
import { cleanNameInput } from '@/utils/text';
import { usePageTitle } from '@/hooks/usePageTitle';

const GENDERS: { value: BabyGender; label: string }[] = [
  { value: 'girl', label: 'Girl' },
  { value: 'boy', label: 'Boy' },
  { value: 'neutral', label: 'Neutral' },
  { value: 'undecided', label: 'Undecided' },
];

export default function ProfileScreen() {
  const theme = useTheme();
  usePageTitle('Profile & settings');
  const profile = usePreferences((s) => s.profile);
  const updateProfile = usePreferences((s) => s.updateProfile);
  const resetProfile = usePreferences((s) => s.resetProfile);
  const clearAll = useInteractions((s) => s.clearAll);
  const resetPassed = useInteractions((s) => s.resetPassed);
  const accountStatus = useAccount((s) => s.status);
  const email = useAccount((s) => s.email);
  const signedIn = accountStatus === 'signedIn';

  // Alert.alert with buttons does nothing on react-native-web, so the browser's own dialog is used there.
  const confirm = (title: string, message: string, onOk: () => void) => {
    if (Platform.OS === 'web') {
      if (typeof window !== 'undefined' && window.confirm(`${title}\n\n${message}`)) onOk();
      return;
    }
    Alert.alert(title, message, [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Continue', style: 'destructive', onPress: onOk },
    ]);
  };

  return (
    <Screen scroll edges={['bottom']}>
      <Card style={{ gap: theme.spacing.lg }}>
        <AppText variant="heading">Your preferences</AppText>
        <Field
          label="Your first name"
          value={profile.parentName}
          onChangeText={(t) => updateProfile({ parentName: cleanNameInput(t) })}
          autoCapitalize="words"
        />
        <Field
          label="Family last name"
          value={profile.lastName}
          onChangeText={(t) => updateProfile({ lastName: cleanNameInput(t) })}
          autoCapitalize="words"
        />
        <View style={{ gap: 8 }}>
          <AppText variant="label" muted>
            Baby
          </AppText>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
            {GENDERS.map((g) => (
              <Chip
                key={g.value}
                label={g.label}
                selected={profile.babyGender === g.value}
                onPress={() => updateProfile({ babyGender: g.value })}
              />
            ))}
          </View>
        </View>
        <View style={{ gap: 8 }}>
          <AppText variant="label" muted>
            Favorite styles
          </AppText>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
            {NAMING_STYLES.map((s) => (
              <Chip
                key={s}
                small
                label={STYLE_LABELS[s]}
                selected={profile.styles.includes(s)}
                onPress={() =>
                  updateProfile({
                    styles: profile.styles.includes(s) ? profile.styles.filter((x) => x !== s) : [...profile.styles, s],
                  })
                }
              />
            ))}
          </View>
        </View>
      </Card>

      {accountStatus !== 'off' ? (
        <Card style={{ gap: theme.spacing.md }}>
          <AppText variant="heading">Account</AppText>
          <AppText muted variant="bodySmall">
            {signedIn
              ? `Signed in as ${email ?? 'you'}. Your likes and favorites sync to your account.`
              : 'Optional. Sign in to keep your names on all your devices and match with your partner.'}
          </AppText>
          <Button
            variant="secondary"
            label={signedIn ? 'Manage account' : 'Sign in or create account'}
            icon="person-circle-outline"
            onPress={() => router.push('/account')}
          />
        </Card>
      ) : null}

      <Card style={{ gap: theme.spacing.md }}>
        <AppText variant="heading">Premium</AppText>
        <AppText muted>
          Advanced filters, unlimited suggestions and an AI naming assistant are planned. Nothing is for sale yet.
        </AppText>
      </Card>

      <Card style={{ gap: theme.spacing.md }}>
        <AppText variant="heading">Your data</AppText>
        <AppText muted variant="bodySmall">
          {signedIn
            ? 'Your names are saved on this device and synced to your account. Your first name is shared with a partner you connect with.'
            : 'Everything is stored only on this device. No account is required and nothing is sent to our servers.'}
        </AppText>
        <Button
          variant="secondary"
          label="Show passed names again"
          onPress={() => confirm('Show passed names again?', 'Names you passed on will return to Discover.', resetPassed)}
        />
        <Button
          variant="secondary"
          label="Redo onboarding"
          onPress={() => {
            usePreferences.getState().restartOnboarding();
            router.replace('/onboarding');
          }}
        />
        <Button
          variant="ghost"
          label="Erase all my data"
          onPress={() =>
            confirm(
              'Erase all data?',
              signedIn
                ? 'This permanently deletes your preferences, likes, favorites and saved combinations from this device and your account. To delete the account itself, use Manage account.'
                : 'This permanently deletes your preferences, likes, favorites and saved combinations from this device.',
              () => {
                clearAll();
                resetProfile();
                router.replace('/onboarding');
              },
            )
          }
        />
      </Card>

      <View style={{ gap: 4 }}>
        <AppText variant="caption" muted center>
          Nest of Names 0.1.0 (development preview)
        </AppText>
        <AppText variant="caption" muted center>
          {nameRepository.hasPopularityData()
            ? 'Popularity: US Social Security Administration public data.'
            : 'Popularity data not yet imported.'}
        </AppText>
      </View>
    </Screen>
  );
}
