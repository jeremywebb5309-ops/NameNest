import { Ionicons } from '@expo/vector-icons';
import { router, Stack, useLocalSearchParams } from 'expo-router';
import { useEffect } from 'react';
import { View } from 'react-native';
import { AppText, Button, Card, Chip, EmptyState, ErrorState, LoadingState, Screen } from '@/components';
import { GENDER_LABELS, popularityLabel } from '@/features/discover/labels';
import { useName } from '@/hooks/useNames';
import { track } from '@/services/analytics';
import { haptics } from '@/services/haptics';
import { shareName } from '@/services/share';
import { useInteractions } from '@/store/interactions';
import { useTheme } from '@/theme';
import { STYLE_LABELS } from '@/types/name';
import { usePageTitle } from '@/hooks/usePageTitle';

function Row({ label, value }: { label: string; value?: string | null }) {
  const theme = useTheme();
  if (!value) return null;
  return (
    <View style={{ flexDirection: 'row', gap: theme.spacing.lg, paddingVertical: 6 }}>
      <AppText variant="label" muted style={{ width: 110 }}>
        {label}
      </AppText>
      <AppText style={{ flex: 1 }}>{value}</AppText>
    </View>
  );
}

export default function NameDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const theme = useTheme();
  const query = useName(id);
  const name = query.data;
  usePageTitle(name?.name);
  const isFav = useInteractions((s) => (id ? s.favorites.includes(id) : false));
  const decision = useInteractions((s) => (id ? s.decisions[id] : undefined));
  const toggleFavorite = useInteractions((s) => s.toggleFavorite);
  const decide = useInteractions((s) => s.decide);

  useEffect(() => {
    if (id && name) track({ name: 'name_viewed', nameId: id });
  }, [id, name]);

  if (query.isPending) return <LoadingState />;
  if (query.isError) return <ErrorState onAction={() => query.refetch()} />;
  if (!name) {
    return <EmptyState icon="help-circle-outline" title="Name not found" message="It may have been removed from the database." />;
  }

  const disputed = name.verification === 'disputed';
  const pop = popularityLabel(name.popularity);

  return (
    <Screen scroll edges={['bottom']}>
      <Stack.Screen
        options={{
          title: '',
          headerRight: () => (
            <Ionicons
              name="share-outline"
              size={22}
              color={theme.colors.text}
              accessibilityRole="button"
              accessibilityLabel={`Share ${name.name}`}
              onPress={() => {
                track({ name: 'name_shared', nameId: name.id });
                shareName(name);
              }}
              style={{ padding: 8 }}
            />
          ),
        }}
      />
      <View style={{ gap: theme.spacing.sm }}>
        <AppText variant="overline" muted>
          {GENDER_LABELS[name.gender]} · {name.origin}
        </AppText>
        <AppText variant="display" accessibilityRole="header">
          {name.name}
        </AppText>
        {name.pronunciation ? <AppText muted>Pronounced {name.pronunciation}</AppText> : null}
        <AppText variant="heading" style={{ fontFamily: theme.fonts.serifItalic, marginTop: theme.spacing.sm }}>
          {disputed && name.meaning === 'Uncertain' ? 'Meaning uncertain' : `“${name.meaning}”`}
        </AppText>
      </View>

      {disputed && name.disputeNote ? (
        <Card style={{ backgroundColor: theme.colors.surfaceMuted, flexDirection: 'row', gap: 12 }}>
          <Ionicons name="information-circle-outline" size={20} color={theme.colors.textMuted} />
          <View style={{ flex: 1, gap: 4 }}>
            <AppText variant="label">Origin debated</AppText>
            <AppText variant="bodySmall" muted>
              {name.disputeNote}
            </AppText>
          </View>
        </Card>
      ) : null}

      <View style={{ flexDirection: 'row', gap: theme.spacing.sm, flexWrap: 'wrap' }}>
        <Button
          icon={isFav ? 'heart' : 'heart-outline'}
          label={isFav ? 'Saved' : 'Save'}
          variant={isFav ? 'primary' : 'secondary'}
          onPress={() => {
            const added = toggleFavorite(name.id);
            if (added) {
              haptics.success();
              track({ name: 'name_saved', nameId: name.id });
            }
          }}
        />
        <Button
          icon={decision === 'like' ? 'checkmark-circle' : 'checkmark-circle-outline'}
          label={decision === 'like' ? 'Liked' : 'Like'}
          variant="secondary"
          onPress={() => decide(name.id, 'like')}
        />
        <Button
          icon="construct-outline"
          label="Middle names"
          variant="ghost"
          onPress={() => router.push({ pathname: '/builder', params: { first: name.name } })}
        />
      </View>

      {name.significance ? (
        <View style={{ gap: 6 }}>
          <AppText variant="overline" muted>
            {name.biblical ? 'Biblical & historical context' : 'Historical note'}
          </AppText>
          <AppText>{name.significance}</AppText>
        </View>
      ) : null}

      <Card style={{ gap: 2 }}>
        <Row label="Origin" value={name.origin} />
        <Row label="Gender" value={GENDER_LABELS[name.gender]} />
        <Row label="Syllables" value={String(name.syllables)} />
        <Row label="Nicknames" value={name.nicknames.join(', ') || null} />
        <Row label="Variants" value={name.variants.join(', ') || null} />
        <Row label="Popularity" value={pop ?? 'US popularity data coming soon'} />
        {name.popularity?.peakRank ? (
          <Row label="Peak" value={`#${name.popularity.peakRank} in ${name.popularity.peakYear}`} />
        ) : null}
      </Card>

      <View style={{ gap: 8 }}>
        <AppText variant="overline" muted>
          Style
        </AppText>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
          {name.styles.map((s) => (
            <Chip key={s} label={STYLE_LABELS[s]} />
          ))}
        </View>
      </View>

      <View style={{ gap: 6 }}>
        <AppText variant="overline" muted>
          Sources
        </AppText>
        {name.sources.map((s) => (
          <AppText key={s.label} variant="caption" muted>
            • {s.label}
          </AppText>
        ))}
        <AppText variant="caption" muted>
          {name.verification === 'verified'
            ? 'Verified against the sources above.'
            : 'This entry is an editorial draft and is being checked against published sources.'}
        </AppText>
      </View>
    </Screen>
  );
}
