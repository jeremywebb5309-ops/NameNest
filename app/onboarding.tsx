import { router } from 'expo-router';
import { useState } from 'react';
import { KeyboardAvoidingView, Platform, ScrollView, View } from 'react-native';
import Animated, { FadeIn, FadeOut } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { AppText, Button, Chip, Field } from '@/components';
import { useOrigins } from '@/hooks/useNames';
import { track } from '@/services/analytics';
import { haptics } from '@/services/haptics';
import { usePreferences, type UserProfile } from '@/store/preferences';
import { useTheme } from '@/theme';
import { NAMING_STYLES, STYLE_LABELS, type BabyGender, type LengthPreference, type PopularityLevel } from '@/types/name';
import { cleanNameInput } from '@/utils/text';
import { usePageTitle } from '@/hooks/usePageTitle';

const MEANINGS = ['Joy', 'Light', 'Grace', 'Strength', 'Wisdom', 'Gift', 'Blessed', 'Noble', 'Peace', 'Nature'];

type StepId =
  | 'welcome'
  | 'parent'
  | 'gender'
  | 'last'
  | 'siblings'
  | 'styles'
  | 'origins'
  | 'meanings'
  | 'popularity'
  | 'length'
  | 'partner';
const STEPS: StepId[] = [
  'welcome',
  'parent',
  'gender',
  'last',
  'siblings',
  'styles',
  'origins',
  'meanings',
  'popularity',
  'length',
  'partner',
];

function toggle<T>(list: T[], v: T) {
  return list.includes(v) ? list.filter((x) => x !== v) : [...list, v];
}

export default function OnboardingScreen() {
  const theme = useTheme();
  usePageTitle('Welcome');
  const insets = useSafeAreaInsets();
  const stored = usePreferences((s) => s.profile);
  const updateProfile = usePreferences((s) => s.updateProfile);
  const completeOnboarding = usePreferences((s) => s.completeOnboarding);
  const origins = useOrigins();
  const [index, setIndex] = useState(0);
  const [draft, setDraft] = useState<UserProfile>(stored);
  const [siblingsText, setSiblingsText] = useState(stored.siblings.join(', '));
  const step = STEPS[index]!;
  const set = (patch: Partial<UserProfile>) => setDraft((d) => ({ ...d, ...patch }));

  const finish = (skipped: boolean) => {
    const profile = { ...draft, siblings: siblingsText.split(',').map(cleanNameInput).filter(Boolean) };
    updateProfile(profile);
    completeOnboarding();
    haptics.success();
    const answered = [
      profile.parentName,
      profile.lastName,
      profile.siblings.length,
      profile.styles.length,
      profile.origins.length,
      profile.meanings.length,
    ].filter(Boolean).length;
    track({ name: 'onboarding_completed', skipped, answered });
    router.replace('/');
  };

  const next = () => (index >= STEPS.length - 1 ? finish(false) : setIndex(index + 1));
  const back = () => setIndex(Math.max(0, index - 1));

  const content = (() => {
    switch (step) {
      case 'welcome':
        return (
          <View style={{ gap: theme.spacing.lg }}>
            <AppText variant="overline" muted>
              Welcome to Nest of Names
            </AppText>
            <AppText variant="display">Find a name you’ll love for a lifetime.</AppText>
            <AppText muted>
              A few gentle questions help us suggest names that fit your family. Every question is optional, and your answers stay
              on this device.
            </AppText>
          </View>
        );
      case 'parent':
        return (
          <Question title="What should we call you?" hint="Just your first name, so we can say hello.">
            <Field
              label="Your first name"
              value={draft.parentName}
              onChangeText={(t) => set({ parentName: t })}
              onBlur={() => set({ parentName: cleanNameInput(draft.parentName) })}
              autoCapitalize="words"
              autoFocus
              returnKeyType="next"
              onSubmitEditing={next}
            />
          </Question>
        );
      case 'gender':
        return (
          <Question title="Are you expecting a…" hint="You can change this any time.">
            <Choices<BabyGender>
              value={draft.babyGender}
              onChange={(v) => set({ babyGender: v })}
              options={[
                { value: 'girl', label: 'Girl' },
                { value: 'boy', label: 'Boy' },
                { value: 'neutral', label: 'Gender-neutral names' },
                { value: 'undecided', label: 'Not sure yet' },
              ]}
            />
          </Question>
        );
      case 'last':
        return (
          <Question title="What’s your family’s last name?" hint="We use it to check how full names flow.">
            <Field
              label="Last name"
              value={draft.lastName}
              onChangeText={(t) => set({ lastName: t })}
              onBlur={() => set({ lastName: cleanNameInput(draft.lastName) })}
              autoCapitalize="words"
              autoFocus
              returnKeyType="next"
              onSubmitEditing={next}
            />
          </Question>
        );
      case 'siblings':
        return (
          <Question title="Any big brothers or sisters?" hint="We’ll suggest names that sound lovely together and avoid repeats.">
            <Field
              label="Siblings’ first names"
              placeholder="e.g. Josiah, Ruth"
              value={siblingsText}
              onChangeText={setSiblingsText}
              autoCapitalize="words"
              maxLength={120}
              returnKeyType="next"
              onSubmitEditing={next}
            />
          </Question>
        );
      case 'styles':
        return (
          <Question title="Which styles speak to you?" hint="Pick as many as you like.">
            <Wrap>
              {NAMING_STYLES.map((s) => (
                <Chip
                  key={s}
                  label={STYLE_LABELS[s]}
                  selected={draft.styles.includes(s)}
                  onPress={() => set({ styles: toggle(draft.styles, s) })}
                />
              ))}
            </Wrap>
          </Question>
        );
      case 'origins':
        return (
          <Question title="Any origins you love?" hint="Optional — leave blank to see everything.">
            <Wrap>
              {(origins.data ?? []).map((o) => (
                <Chip
                  key={o}
                  label={o}
                  selected={draft.origins.includes(o)}
                  onPress={() => set({ origins: toggle(draft.origins, o) })}
                />
              ))}
            </Wrap>
          </Question>
        );
      case 'meanings':
        return (
          <Question title="Meanings that matter to you" hint="We’ll lift names with these meanings toward the top.">
            <Wrap>
              {MEANINGS.map((m) => (
                <Chip
                  key={m}
                  label={m}
                  selected={draft.meanings.includes(m.toLowerCase())}
                  onPress={() => set({ meanings: toggle(draft.meanings, m.toLowerCase()) })}
                />
              ))}
            </Wrap>
          </Question>
        );
      case 'popularity':
        return (
          <Question title="How popular should it be?">
            <Choices<PopularityLevel>
              value={draft.popularity}
              onChange={(v) => set({ popularity: v })}
              options={[
                { value: 'popular', label: 'Popular and familiar' },
                { value: 'familiar', label: 'Recognizable, not too common' },
                { value: 'uncommon', label: 'Uncommon' },
                { value: 'rare', label: 'Rare' },
                { value: 'any', label: 'No preference' },
              ]}
            />
          </Question>
        );
      case 'length':
        return (
          <Question title="Preferred name length?">
            <Choices<LengthPreference>
              value={draft.length}
              onChange={(v) => set({ length: v })}
              options={[
                { value: 'short', label: 'Short (up to 4 letters)' },
                { value: 'medium', label: 'Medium (5–7 letters)' },
                { value: 'long', label: 'Long (8+ letters)' },
                { value: 'any', label: 'No preference' },
              ]}
            />
          </Question>
        );
      case 'partner':
        return (
          <Question
            title="Choosing with a partner?"
            hint="Partner matching arrives in the next update. We’ll remind you when it’s ready."
          >
            <Choices<'yes' | 'no'>
              value={draft.invitePartner == null ? undefined : draft.invitePartner ? 'yes' : 'no'}
              onChange={(v) => set({ invitePartner: v === 'yes' })}
              options={[
                { value: 'yes', label: 'Yes, we’re choosing together' },
                { value: 'no', label: 'Just me for now' },
              ]}
            />
          </Question>
        );
    }
  })();

  return (
    <KeyboardAvoidingView
      style={{ flex: 1, backgroundColor: theme.colors.background }}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    >
      <View style={{ paddingTop: insets.top + theme.spacing.md, paddingHorizontal: theme.spacing.xl, gap: theme.spacing.md }}>
        <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', minHeight: 44 }}>
          {index > 0 ? (
            <AppText variant="label" accessibilityRole="button" onPress={back} style={{ padding: 8, marginLeft: -8 }}>
              Back
            </AppText>
          ) : (
            <View />
          )}
          <AppText
            variant="label"
            muted
            accessibilityRole="button"
            onPress={() => finish(true)}
            style={{ padding: 8, marginRight: -8 }}
          >
            Skip to names
          </AppText>
        </View>
        <View
          style={{ height: 4, borderRadius: 2, backgroundColor: theme.colors.surfaceMuted, overflow: 'hidden' }}
          accessibilityRole="progressbar"
          accessibilityValue={{ min: 0, max: STEPS.length - 1, now: index }}
        >
          <View style={{ height: 4, width: `${(index / (STEPS.length - 1)) * 100}%`, backgroundColor: theme.colors.accent }} />
        </View>
      </View>
      <ScrollView
        contentContainerStyle={{ flexGrow: 1, padding: theme.spacing.xl, justifyContent: 'center' }}
        keyboardShouldPersistTaps="handled"
      >
        <Animated.View key={step} entering={FadeIn.duration(260)} exiting={FadeOut.duration(120)}>
          {content}
        </Animated.View>
      </ScrollView>
      <View style={{ padding: theme.spacing.xl, paddingBottom: insets.bottom + theme.spacing.lg, gap: theme.spacing.sm }}>
        <Button
          fullWidth
          label={index === 0 ? 'Begin' : index === STEPS.length - 1 ? 'Start discovering' : 'Continue'}
          onPress={next}
        />
        {index > 0 && index < STEPS.length - 1 ? (
          <Button fullWidth variant="ghost" label="Skip this question" onPress={next} />
        ) : null}
      </View>
    </KeyboardAvoidingView>
  );
}

function Question({ title, hint, children }: { title: string; hint?: string; children: React.ReactNode }) {
  const theme = useTheme();
  return (
    <View style={{ gap: theme.spacing.lg }}>
      <View style={{ gap: theme.spacing.sm }}>
        <AppText variant="title" accessibilityRole="header">
          {title}
        </AppText>
        {hint ? <AppText muted>{hint}</AppText> : null}
      </View>
      {children}
    </View>
  );
}

function Wrap({ children }: { children: React.ReactNode }) {
  return <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>{children}</View>;
}

function Choices<T extends string>({
  value,
  onChange,
  options,
}: {
  value: T | undefined;
  onChange: (v: T) => void;
  options: { value: T; label: string }[];
}) {
  const theme = useTheme();
  return (
    <View style={{ gap: theme.spacing.sm }} accessibilityRole="radiogroup">
      {options.map((o) => {
        const selected = value === o.value;
        return (
          <AppText
            key={o.value}
            accessibilityRole="radio"
            accessibilityState={{ selected }}
            onPress={() => {
              haptics.tap();
              onChange(o.value);
            }}
            color={selected ? theme.colors.onPrimary : theme.colors.text}
            style={{
              backgroundColor: selected ? theme.colors.primary : theme.colors.surface,
              borderColor: selected ? theme.colors.primary : theme.colors.border,
              borderWidth: 1,
              borderRadius: theme.radius.md,
              paddingHorizontal: theme.spacing.lg,
              paddingVertical: 14,
              overflow: 'hidden',
            }}
          >
            {o.label}
          </AppText>
        );
      })}
    </View>
  );
}
