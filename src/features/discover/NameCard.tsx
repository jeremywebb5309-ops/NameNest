import { Ionicons } from '@expo/vector-icons';
import { StyleSheet, View } from 'react-native';
import { AppText, Chip } from '@/components';
import { cardShadow, useTheme } from '@/theme';
import { STYLE_LABELS, type NameWithPopularity } from '@/types/name';
import { GENDER_LABELS, popularityLabel } from './labels';

/** The face of a discovery card. Pure presentation — gestures live in SwipeDeck. */
export function NameCard({ name }: { name: NameWithPopularity }) {
  const theme = useTheme();
  const { colors, spacing } = theme;
  const pop = popularityLabel(name.popularity);
  return (
    <View
      style={[
        styles.card,
        { backgroundColor: colors.surface, borderRadius: theme.radius.xl, padding: spacing.xl },
        cardShadow(theme),
      ]}
      accessible
      accessibilityLabel={`${name.name}. ${GENDER_LABELS[name.gender]}. ${
        name.verification === 'disputed' ? 'Meaning uncertain' : `Means ${name.meaning}`
      }. Origin ${name.origin}.`}
    >
      <View style={[styles.leaf, { backgroundColor: colors.accent }]} />
      <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
        <AppText variant="overline" muted>
          {GENDER_LABELS[name.gender]} · {name.syllables} {name.syllables === 1 ? 'syllable' : 'syllables'}
        </AppText>
        {name.biblical ? (
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
            <Ionicons name="book-outline" size={14} color={colors.textMuted} />
            <AppText variant="caption" muted>
              Biblical
            </AppText>
          </View>
        ) : null}
      </View>

      <View style={{ flex: 1, justifyContent: 'center', gap: spacing.sm, paddingVertical: spacing.lg }}>
        <AppText variant="display" numberOfLines={1} adjustsFontSizeToFit>
          {name.name}
        </AppText>
        {name.pronunciation ? (
          <AppText variant="bodySmall" muted>
            Pronounced {name.pronunciation}
          </AppText>
        ) : null}
        <View style={{ height: 1, width: 48, backgroundColor: colors.heart, marginVertical: spacing.sm }} />
        <AppText variant="heading" style={{ fontFamily: theme.fonts.serifItalic }} numberOfLines={3}>
          {name.verification === 'disputed' && name.meaning === 'Uncertain' ? 'Meaning uncertain' : `“${name.meaning}”`}
        </AppText>
        <AppText muted numberOfLines={2}>
          {name.origin}
          {name.verification === 'disputed' ? ' · origin debated' : ''}
        </AppText>
        {name.significance ? (
          <AppText variant="bodySmall" muted numberOfLines={3} style={{ marginTop: spacing.xs }}>
            {name.significance}
          </AppText>
        ) : null}
      </View>

      <View style={{ gap: spacing.md }}>
        {name.nicknames.length ? (
          <AppText variant="bodySmall" muted numberOfLines={1}>
            Nicknames: {name.nicknames.slice(0, 4).join(', ')}
          </AppText>
        ) : null}
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6 }}>
          {name.styles.slice(0, 4).map((s) => (
            <Chip key={s} label={STYLE_LABELS[s]} small />
          ))}
        </View>
        {pop ? (
          <AppText variant="caption" muted>
            {pop}
          </AppText>
        ) : null}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  card: { flex: 1, overflow: 'hidden' },
  leaf: {
    position: 'absolute',
    top: -60,
    right: -60,
    width: 160,
    height: 160,
    borderRadius: 80,
    opacity: 0.12,
  },
});
