import { Ionicons } from '@expo/vector-icons';
import { useLocalSearchParams } from 'expo-router';
import { useEffect, useMemo, useState } from 'react';
import { KeyboardAvoidingView, Platform, Pressable, View } from 'react-native';
import { AppText, Button, Card, Chip, Field, Screen, ScreenHeader } from '@/components';
import { scoreFullName, suggestMiddleNames } from '@/features/builder/compatibility';
import { FactorList } from '@/features/builder/FactorList';
import { ScoreBadge } from '@/features/builder/ScoreBadge';
import { useDebounced } from '@/hooks/useDebounced';
import { useMiddleCandidates } from '@/hooks/useNames';
import { nameRepository } from '@/services';
import { track } from '@/services/analytics';
import { haptics } from '@/services/haptics';
import { combinationKey, useInteractions } from '@/store/interactions';
import { usePreferences } from '@/store/preferences';
import { useTheme } from '@/theme';
import { NAMING_STYLES, STYLE_LABELS, type NamingStyle } from '@/types/name';
import { cleanNameInput } from '@/utils/text';

const PAGE = 6;
const lookup = (n: string) => nameRepository.lookupByName(n);

export default function BuilderScreen() {
  const theme = useTheme();
  const params = useLocalSearchParams<{ first?: string }>();
  const profile = usePreferences((s) => s.profile);
  const [first, setFirst] = useState(params.first ?? '');
  const [middle, setMiddle] = useState('');
  const [middle2, setMiddle2] = useState('');
  const [showSecondMiddle, setShowSecondMiddle] = useState(false);
  const [last, setLast] = useState(profile.lastName);
  const [siblingsText, setSiblingsText] = useState(profile.siblings.join(', '));
  const [styles, setStyles] = useState<NamingStyle[]>(profile.styles);
  const [page, setPage] = useState(0);
  const [expanded, setExpanded] = useState<string | null>(null);
  const combinations = useInteractions((s) => s.combinations);
  const saveCombination = useInteractions((s) => s.saveCombination);
  const removeCombination = useInteractions((s) => s.removeCombination);

  // Deep-links from Discover / name detail pre-fill the first name.
  // (Adjusting state during render is React's recommended pattern for this.)
  const [seenParam, setSeenParam] = useState(params.first);
  if (params.first !== seenParam) {
    setSeenParam(params.first);
    if (params.first) {
      setFirst(params.first);
      setMiddle('');
      setPage(0);
    }
  }

  const dFirst = useDebounced(cleanNameInput(first));
  const dLast = useDebounced(cleanNameInput(last));
  const siblings = useMemo(() => siblingsText.split(',').map(cleanNameInput).filter(Boolean), [siblingsText]);
  const firstRecord = lookup(dFirst);
  const candidates = useMiddleCandidates(firstRecord?.gender ?? 'any');

  const current = useMemo(() => {
    if (!dFirst || (!middle.trim() && !dLast)) return null;
    return scoreFullName(
      {
        first: dFirst,
        middle: cleanNameInput(middle),
        middle2: showSecondMiddle ? cleanNameInput(middle2) : '',
        last: dLast,
        siblings,
      },
      lookup,
    );
  }, [dFirst, middle, middle2, showSecondMiddle, dLast, siblings]);

  const allSuggestions = useMemo(() => {
    if (!dFirst || !candidates.data) return [];
    return suggestMiddleNames({ first: dFirst, last: dLast, siblings }, candidates.data, lookup, {
      styles,
      limit: 60,
      exclude: siblings,
    });
  }, [dFirst, dLast, siblings, candidates.data, styles]);

  useEffect(() => {
    if (allSuggestions.length) track({ name: 'combination_generated', count: allSuggestions.length });
  }, [allSuggestions.length]);

  const pageCount = Math.max(1, Math.ceil(allSuggestions.length / PAGE));
  const visible = allSuggestions.slice((page % pageCount) * PAGE, (page % pageCount) * PAGE + PAGE);
  const savedKeys = new Set(combinations.map(combinationKey));

  const toggleSave = (m: string, score: number, m2?: string) => {
    const combo = { first: dFirst, middle: m, middle2: m2 || undefined, last: dLast || undefined };
    const key = combinationKey(combo);
    const existing = combinations.find((c) => combinationKey(c) === key);
    if (existing) {
      removeCombination(existing.id);
      haptics.tap();
    } else {
      saveCombination({ ...combo, score });
      haptics.success();
      track({ name: 'combination_saved' });
    }
  };

  return (
    <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <Screen scroll>
        <ScreenHeader title="Name Builder" subtitle="See how a full name flows, and find middle names that fit." />

        <Card style={{ gap: theme.spacing.lg }}>
          <Field
            label="First name"
            value={first}
            onChangeText={setFirst}
            placeholder="e.g. Felicity"
            autoCapitalize="words"
            returnKeyType="next"
          />
          <Field
            label="Middle name (optional)"
            value={middle}
            onChangeText={setMiddle}
            placeholder="Leave blank for suggestions"
            autoCapitalize="words"
          />
          {showSecondMiddle ? (
            <Field label="Second middle name" value={middle2} onChangeText={setMiddle2} autoCapitalize="words" />
          ) : (
            <AppText
              variant="label"
              color={theme.colors.primary}
              accessibilityRole="button"
              onPress={() => setShowSecondMiddle(true)}
              style={{ paddingVertical: 4 }}
            >
              + Add a second middle name
            </AppText>
          )}
          <Field label="Last name" value={last} onChangeText={setLast} placeholder="Family name" autoCapitalize="words" />
          <Field
            label="Siblings (optional)"
            value={siblingsText}
            onChangeText={setSiblingsText}
            placeholder="e.g. Josiah, Ruth"
            autoCapitalize="words"
            hint="Separate names with commas. Used only on this device."
            maxLength={120}
          />
        </Card>

        {current ? (
          <Card style={{ gap: theme.spacing.lg }}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: theme.spacing.lg }}>
              <ScoreBadge score={current.score} size={64} />
              <View style={{ flex: 1 }}>
                <AppText variant="heading" numberOfLines={2}>
                  {[dFirst, cleanNameInput(middle), showSecondMiddle ? cleanNameInput(middle2) : '', dLast]
                    .filter(Boolean)
                    .join(' ')}
                </AppText>
                <AppText variant="label" muted>
                  {current.verdict} · Initials {current.initials}
                </AppText>
              </View>
              {middle.trim() ? (
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel="Save this combination"
                  hitSlop={10}
                  onPress={() =>
                    toggleSave(cleanNameInput(middle), current.score, showSecondMiddle ? cleanNameInput(middle2) : undefined)
                  }
                >
                  <Ionicons
                    name={
                      savedKeys.has(
                        combinationKey({
                          first: dFirst,
                          middle: cleanNameInput(middle),
                          middle2: showSecondMiddle ? cleanNameInput(middle2) || undefined : undefined,
                          last: dLast || undefined,
                        }),
                      )
                        ? 'heart'
                        : 'heart-outline'
                    }
                    size={26}
                    color={theme.colors.heart}
                  />
                </Pressable>
              ) : null}
            </View>
            <FactorList factors={current.factors} />
          </Card>
        ) : null}

        {dFirst ? (
          <View style={{ gap: theme.spacing.md }}>
            <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
              <AppText variant="overline" muted>
                Middle names for {dFirst}
              </AppText>
              <Button
                compact
                variant="ghost"
                icon="refresh"
                label="More"
                onPress={() => setPage((p) => p + 1)}
                disabled={allSuggestions.length <= PAGE}
              />
            </View>
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6 }}>
              {NAMING_STYLES.filter((s) => s !== 'neutral').map((s) => (
                <Chip
                  key={s}
                  small
                  label={STYLE_LABELS[s]}
                  selected={styles.includes(s)}
                  onPress={() => {
                    setStyles((cur) => (cur.includes(s) ? cur.filter((x) => x !== s) : [...cur, s]));
                    setPage(0);
                  }}
                />
              ))}
            </View>
            {visible.map(({ middle: m, result }) => {
              const key = combinationKey({ first: dFirst, middle: m.name, last: dLast || undefined });
              const open = expanded === m.id;
              return (
                <Card key={m.id} style={{ gap: theme.spacing.md, padding: theme.spacing.md }}>
                  <View style={{ flexDirection: 'row', alignItems: 'center', gap: theme.spacing.md }}>
                    <Pressable
                      accessibilityRole="button"
                      accessibilityLabel={`${dFirst} ${m.name} ${dLast}, score ${result.score}. ${open ? 'Hide' : 'Show'} details`}
                      onPress={() => setExpanded(open ? null : m.id)}
                      style={{ flex: 1, flexDirection: 'row', alignItems: 'center', gap: theme.spacing.md }}
                    >
                      <ScoreBadge score={result.score} size={46} />
                      <View style={{ flex: 1 }}>
                        <AppText variant="subheading" style={{ fontFamily: theme.fonts.serif, fontSize: 18, lineHeight: 24 }}>
                          {dFirst} {m.name} {dLast}
                        </AppText>
                        <AppText variant="caption" muted numberOfLines={1}>
                          {m.name}:{' '}
                          {m.verification === 'disputed' && m.meaning === 'Uncertain'
                            ? 'meaning uncertain'
                            : m.meaning}
                        </AppText>
                      </View>
                    </Pressable>
                    <Pressable
                      accessibilityRole="button"
                      accessibilityLabel={savedKeys.has(key) ? 'Remove saved combination' : 'Save combination'}
                      hitSlop={10}
                      onPress={() => toggleSave(m.name, result.score)}
                    >
                      <Ionicons name={savedKeys.has(key) ? 'heart' : 'heart-outline'} size={24} color={theme.colors.heart} />
                    </Pressable>
                  </View>
                  {open ? <FactorList factors={result.factors} /> : null}
                </Card>
              );
            })}
            {!firstRecord ? (
              <AppText variant="caption" muted>
                {dFirst} isn’t in our database yet, so syllables are estimated.
              </AppText>
            ) : null}
          </View>
        ) : null}

        <AppText variant="caption" muted center>
          Compatibility scores are friendly, rule-based suggestions about sound and rhythm — not an objective measure of a name’s
          quality. Trust your heart.
        </AppText>
      </Screen>
    </KeyboardAvoidingView>
  );
}
