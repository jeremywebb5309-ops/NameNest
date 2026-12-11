import { useQuery } from '@tanstack/react-query';
import { router } from 'expo-router';
import { useMemo, useRef, useState } from 'react';
import { ScrollView, View } from 'react-native';
import { AppText, Chip, EmptyState, ErrorState, IconButton, LoadingState, Screen, ScreenHeader } from '@/components';
import { rankForDiscovery } from '@/features/discover/ranking';
import { SwipeDeck, type SwipeDeckHandle, type SwipeDirection } from '@/features/discover/SwipeDeck';
import { nameRepository } from '@/services';
import { track } from '@/services/analytics';
import { haptics } from '@/services/haptics';
import { shareName } from '@/services/share';
import { useInteractions } from '@/store/interactions';
import { discoveryGender, usePreferences } from '@/store/preferences';
import { useTheme } from '@/theme';
import type { GenderUsage, NameWithPopularity } from '@/types/name';
import { usePageTitle } from '@/hooks/usePageTitle';

type GenderFilter = GenderUsage | 'any';
const GENDER_OPTIONS: { value: GenderFilter; label: string }[] = [
  { value: 'any', label: 'All' },
  { value: 'girl', label: 'Girls' },
  { value: 'boy', label: 'Boys' },
  { value: 'neutral', label: 'Neutral' },
];

export default function DiscoverScreen() {
  const theme = useTheme();
  const profile = usePreferences((s) => s.profile);
  usePageTitle('Discover');
  const [gender, setGender] = useState<GenderFilter>(() => discoveryGender(profile.babyGender));
  const decisions = useInteractions((s) => s.decisions);
  const favorites = useInteractions((s) => s.favorites);
  const historyLength = useInteractions((s) => s.history.length);
  const decide = useInteractions((s) => s.decide);
  const undo = useInteractions((s) => s.undo);
  const toggleFavorite = useInteractions((s) => s.toggleFavorite);
  const resetPassed = useInteractions((s) => s.resetPassed);
  const deck = useRef<SwipeDeckHandle>(null);

  const candidates = useQuery({
    queryKey: ['discover', gender],
    queryFn: async () => (await nameRepository.search({ gender }, 0, 5000)).items,
  });

  // Stable ordering for this gender/profile; decided names are filtered out live.
  const ranked = useMemo(
    () => (candidates.data ? rankForDiscovery(candidates.data, profile, `deck-${gender}`) : []),
    [candidates.data, profile, gender],
  );
  const queue = useMemo(() => ranked.filter((n) => !decisions[n.id]), [ranked, decisions]);
  const top = queue[0];

  const onSwiped = (name: NameWithPopularity, direction: SwipeDirection) => {
    if (direction === 'right') {
      haptics.like();
      decide(name.id, 'like');
      track({ name: 'name_liked', nameId: name.id });
    } else {
      haptics.pass();
      decide(name.id, 'pass');
      track({ name: 'name_rejected', nameId: name.id });
    }
  };

  const onHeart = () => {
    if (!top) return;
    const added = toggleFavorite(top.id);
    if (added) {
      haptics.success();
      track({ name: 'name_saved', nameId: top.id });
    } else {
      haptics.tap();
    }
  };

  const isFav = top ? favorites.includes(top.id) : false;

  return (
    <Screen>
      <View style={{ gap: theme.spacing.md }}>
        <ScreenHeader
          overline={profile.parentName ? `Welcome back, ${profile.parentName}` : 'Nest of Names'}
          title="Discover"
          right={
            <IconButton
              icon="person-circle-outline"
              label="Profile and settings"
              onPress={() => router.push('/profile')}
              size={44}
            />
          }
        />
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8 }}>
          {GENDER_OPTIONS.map((o) => (
            <Chip key={o.value} label={o.label} selected={gender === o.value} onPress={() => setGender(o.value)} />
          ))}
        </ScrollView>
      </View>

      <View style={{ flex: 1, marginTop: theme.spacing.lg, marginBottom: theme.spacing.lg }}>
        {candidates.isPending ? (
          <LoadingState label="Gathering names…" />
        ) : candidates.isError ? (
          <ErrorState onAction={() => candidates.refetch()} />
        ) : !top ? (
          <EmptyState
            icon="checkmark-done-outline"
            title="You've seen every name"
            message="Bring back the names you passed on, or browse collections in Explore. More names arrive as our database grows."
            actionLabel="Show passed names again"
            onAction={resetPassed}
          />
        ) : (
          <SwipeDeck ref={deck} names={queue.slice(0, 2)} onSwiped={onSwiped} />
        )}
      </View>

      {top ? (
        <View style={{ gap: theme.spacing.md }}>
          <View style={{ flexDirection: 'row', justifyContent: 'space-evenly', alignItems: 'center' }}>
            <IconButton
              icon="arrow-undo-outline"
              label="Undo last choice"
              onPress={() => {
                haptics.tap();
                undo();
              }}
              size={48}
              disabled={historyLength === 0}
              elevated
            />
            <IconButton
              icon="close"
              label={`Pass on ${top.name}`}
              onPress={() => deck.current?.swipe('left')}
              size={64}
              color={theme.colors.pass}
              elevated
            />
            <IconButton
              icon={isFav ? 'heart' : 'heart-outline'}
              label={isFav ? `Remove ${top.name} from favorites` : `Save ${top.name} to favorites`}
              onPress={onHeart}
              size={56}
              color={theme.colors.heart}
              elevated
            />
            <IconButton
              icon="checkmark"
              label={`Like ${top.name}`}
              onPress={() => deck.current?.swipe('right')}
              size={64}
              color={theme.colors.success}
              elevated
            />
            <IconButton
              icon="information-circle-outline"
              label={`Details for ${top.name}`}
              onPress={() => router.push({ pathname: '/name/[id]', params: { id: top.id } })}
              size={48}
              elevated
            />
          </View>
          <View style={{ flexDirection: 'row', justifyContent: 'center', gap: theme.spacing.xl }}>
            <AppText
              variant="label"
              color={theme.colors.primary}
              accessibilityRole="button"
              onPress={() => router.push({ pathname: '/builder', params: { first: top.name } })}
              style={{ paddingVertical: 8 }}
            >
              Middle names for {top.name}
            </AppText>
            <AppText
              variant="label"
              color={theme.colors.primary}
              accessibilityRole="button"
              onPress={() => {
                track({ name: 'name_shared', nameId: top.id });
                shareName(top);
              }}
              style={{ paddingVertical: 8 }}
            >
              Share
            </AppText>
          </View>
        </View>
      ) : null}
    </Screen>
  );
}
