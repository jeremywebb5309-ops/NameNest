import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { useMemo, useState } from 'react';
import { Pressable, View } from 'react-native';
import { AppText, Card, Chip, EmptyState, IconButton, LoadingState, Screen, ScreenHeader } from '@/components';
import { ScoreBadge } from '@/features/builder/ScoreBadge';
import { NameRow } from '@/features/explore/NameRow';
import { InstallBanner } from '@/features/install/InstallBanner';
import { useNamesByIds } from '@/hooks/useNames';
import { haptics } from '@/services/haptics';
import { shareText } from '@/services/share';
import { useInteractions } from '@/store/interactions';
import { useTheme } from '@/theme';
import { usePageTitle } from '@/hooks/usePageTitle';

type Segment = 'saved' | 'liked' | 'combos';

export default function FavoritesScreen() {
  const theme = useTheme();
  usePageTitle('Favorites');
  const [segment, setSegment] = useState<Segment>('saved');
  const favorites = useInteractions((s) => s.favorites);
  const shortlist = useInteractions((s) => s.shortlist);
  const decisions = useInteractions((s) => s.decisions);
  const combinations = useInteractions((s) => s.combinations);
  const moveFavorite = useInteractions((s) => s.moveFavorite);
  const toggleShortlist = useInteractions((s) => s.toggleShortlist);
  const toggleFavorite = useInteractions((s) => s.toggleFavorite);
  const removeCombination = useInteractions((s) => s.removeCombination);

  const likedIds = useMemo(() => Object.keys(decisions).filter((id) => decisions[id] === 'like'), [decisions]);
  const saved = useNamesByIds(favorites);
  const liked = useNamesByIds(likedIds);

  const shareShortlist = () => {
    const names = (saved.data ?? []).filter((n) => shortlist.includes(n.id)).map((n) => n.name);
    if (names.length) shareText(`Our Nest of Names shortlist: ${names.join(', ')}`);
  };

  return (
    <Screen scroll>
      <ScreenHeader
        title="Favorites"
        subtitle="Your saved names, likes and full-name ideas"
        right={
          shortlist.length ? (
            <IconButton icon="share-outline" label="Share shortlist" onPress={shareShortlist} size={44} />
          ) : undefined
        }
      />
      {favorites.length + likedIds.length > 0 ? <InstallBanner /> : null}
      <View style={{ flexDirection: 'row', gap: 8 }} accessibilityRole="tablist">
        <Chip label={`Saved · ${favorites.length}`} selected={segment === 'saved'} onPress={() => setSegment('saved')} />
        <Chip label={`Liked · ${likedIds.length}`} selected={segment === 'liked'} onPress={() => setSegment('liked')} />
        <Chip label={`Combos · ${combinations.length}`} selected={segment === 'combos'} onPress={() => setSegment('combos')} />
      </View>

      {segment === 'saved' ? (
        saved.isPending ? (
          <LoadingState />
        ) : !saved.data?.length ? (
          <EmptyState
            icon="heart-outline"
            title="No saved names yet"
            message="Tap the heart on any name to save it here. You can rank them and mark a shortlist."
            actionLabel="Discover names"
            onAction={() => router.navigate('/')}
          />
        ) : (
          <View style={{ gap: theme.spacing.sm }}>
            <AppText variant="caption" muted>
              Use the arrows to rank your favorites. Star names for your final shortlist.
            </AppText>
            {saved.data.map((n, i) => {
              const starred = shortlist.includes(n.id);
              return (
                <Card
                  key={n.id}
                  style={{ flexDirection: 'row', alignItems: 'center', gap: theme.spacing.sm, paddingVertical: theme.spacing.xs }}
                >
                  <AppText variant="label" muted style={{ width: 22 }}>
                    {i + 1}
                  </AppText>
                  <View style={{ flex: 1 }}>
                    <NameRow
                      name={n}
                      right={
                        <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                          <Pressable
                            accessibilityRole="button"
                            accessibilityLabel={`Move ${n.name} up`}
                            hitSlop={6}
                            disabled={i === 0}
                            onPress={() => {
                              haptics.tap();
                              moveFavorite(n.id, -1);
                            }}
                            style={{ padding: 6, opacity: i === 0 ? 0.3 : 1 }}
                          >
                            <Ionicons name="chevron-up" size={20} color={theme.colors.text} />
                          </Pressable>
                          <Pressable
                            accessibilityRole="button"
                            accessibilityLabel={`Move ${n.name} down`}
                            hitSlop={6}
                            disabled={i === saved.data.length - 1}
                            onPress={() => {
                              haptics.tap();
                              moveFavorite(n.id, 1);
                            }}
                            style={{ padding: 6, opacity: i === saved.data.length - 1 ? 0.3 : 1 }}
                          >
                            <Ionicons name="chevron-down" size={20} color={theme.colors.text} />
                          </Pressable>
                          <Pressable
                            accessibilityRole="button"
                            accessibilityLabel={starred ? `Remove ${n.name} from shortlist` : `Add ${n.name} to shortlist`}
                            hitSlop={6}
                            onPress={() => {
                              haptics.tap();
                              toggleShortlist(n.id);
                            }}
                            style={{ padding: 6 }}
                          >
                            <Ionicons name={starred ? 'star' : 'star-outline'} size={20} color={theme.colors.heart} />
                          </Pressable>
                        </View>
                      }
                    />
                  </View>
                </Card>
              );
            })}
          </View>
        )
      ) : null}

      {segment === 'liked' ? (
        liked.isPending ? (
          <LoadingState />
        ) : !liked.data?.length ? (
          <EmptyState
            icon="checkmark-circle-outline"
            title="No likes yet"
            message="Swipe right in Discover to like a name. When partner matching arrives, likes are what we compare."
            actionLabel="Start swiping"
            onAction={() => router.navigate('/')}
          />
        ) : (
          <View>
            {liked.data.map((n) => (
              <View key={n.id} style={{ borderBottomWidth: 1, borderBottomColor: theme.colors.border }}>
                <NameRow
                  name={n}
                  right={
                    <Pressable
                      accessibilityRole="button"
                      accessibilityLabel={favorites.includes(n.id) ? `${n.name} is saved` : `Save ${n.name}`}
                      hitSlop={8}
                      onPress={() => toggleFavorite(n.id)}
                      style={{ padding: 6 }}
                    >
                      <Ionicons
                        name={favorites.includes(n.id) ? 'heart' : 'heart-outline'}
                        size={22}
                        color={theme.colors.heart}
                      />
                    </Pressable>
                  }
                />
              </View>
            ))}
          </View>
        )
      ) : null}

      {segment === 'combos' ? (
        !combinations.length ? (
          <EmptyState
            icon="construct-outline"
            title="No combinations yet"
            message="Use the Name Builder to try first and middle names together, then save the ones you love."
            actionLabel="Open Name Builder"
            onAction={() => router.navigate('/builder')}
          />
        ) : (
          <View style={{ gap: theme.spacing.sm }}>
            <AppText variant="caption" muted>
              Sorted by compatibility score — a friendly guide, not a verdict.
            </AppText>
            {[...combinations]
              .sort((a, b) => b.score - a.score)
              .map((c) => (
                <Card
                  key={c.id}
                  style={{ flexDirection: 'row', alignItems: 'center', gap: theme.spacing.md, padding: theme.spacing.md }}
                >
                  <ScoreBadge score={c.score} size={46} />
                  <AppText variant="heading" style={{ flex: 1, fontSize: 19 }}>
                    {[c.first, c.middle, c.middle2, c.last].filter(Boolean).join(' ')}
                  </AppText>
                  <Pressable
                    accessibilityRole="button"
                    accessibilityLabel="Delete combination"
                    hitSlop={8}
                    onPress={() => {
                      haptics.tap();
                      removeCombination(c.id);
                    }}
                    style={{ padding: 6 }}
                  >
                    <Ionicons name="trash-outline" size={20} color={theme.colors.textMuted} />
                  </Pressable>
                </Card>
              ))}
          </View>
        )
      ) : null}
    </Screen>
  );
}
