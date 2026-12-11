import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { useEffect, useMemo, useState } from 'react';
import { FlatList, Pressable, ScrollView, TextInput, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { AppText, Button, Chip, EmptyState, ErrorState, LoadingState, ScreenHeader } from '@/components';
import { COLLECTIONS } from '@/data/collections';
import { activeFilterCount, FilterPanel } from '@/features/explore/FilterSheet';
import { NameRow } from '@/features/explore/NameRow';
import { useDebounced } from '@/hooks/useDebounced';
import { useNameSearch } from '@/hooks/useNames';
import { track } from '@/services/analytics';
import { useTheme, cardShadow } from '@/theme';
import type { GenderUsage, NameFilters } from '@/types/name';
import { usePageTitle } from '@/hooks/usePageTitle';

const GENDERS: { value: GenderUsage | 'any'; label: string }[] = [
  { value: 'any', label: 'All' },
  { value: 'girl', label: 'Girls' },
  { value: 'boy', label: 'Boys' },
  { value: 'neutral', label: 'Neutral' },
];

export default function ExploreScreen() {
  const theme = useTheme();
  usePageTitle('Explore');
  const insets = useSafeAreaInsets();
  const [query, setQuery] = useState('');
  const [filters, setFilters] = useState<NameFilters>({ gender: 'any' });
  const [showFilters, setShowFilters] = useState(false);
  const debouncedQuery = useDebounced(query.trim());
  const effective = useMemo(() => ({ ...filters, query: debouncedQuery || undefined }), [filters, debouncedQuery]);
  const filterCount = activeFilterCount(filters);
  const searching = Boolean(debouncedQuery) || filterCount > 0 || filters.gender !== 'any';
  const results = useNameSearch(effective);
  const items = results.data?.pages.flatMap((p) => p.items) ?? [];
  const total = results.data?.pages[0]?.total ?? 0;

  useEffect(() => {
    if (searching) track({ name: 'search_performed', filterCount });
  }, [effective, searching, filterCount]);

  const header = (
    <View style={{ gap: theme.spacing.lg, paddingBottom: theme.spacing.md }}>
      <ScreenHeader title="Explore" subtitle="Search by name, nickname or meaning" />
      <View
        style={{
          flexDirection: 'row',
          alignItems: 'center',
          gap: 8,
          backgroundColor: theme.colors.surface,
          borderRadius: theme.radius.pill,
          paddingHorizontal: theme.spacing.lg,
          minHeight: 52,
          borderWidth: 1,
          borderColor: theme.colors.border,
        }}
      >
        <Ionicons name="search" size={18} color={theme.colors.textMuted} />
        <TextInput
          value={query}
          onChangeText={setQuery}
          placeholder="Try “Clara” or “light”"
          placeholderTextColor={theme.colors.textMuted}
          accessibilityLabel="Search names"
          autoCorrect={false}
          autoCapitalize="none"
          returnKeyType="search"
          clearButtonMode="while-editing"
          style={[theme.type.body, { flex: 1, color: theme.colors.text, paddingVertical: 12 }]}
        />
      </View>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8 }} style={{ flex: 1 }}>
          {GENDERS.map((g) => (
            <Chip
              key={g.value}
              label={g.label}
              selected={filters.gender === g.value}
              onPress={() => setFilters((f) => ({ ...f, gender: g.value }))}
            />
          ))}
        </ScrollView>
        <Chip
          label={filterCount ? `Filters · ${filterCount}` : 'Filters'}
          selected={showFilters || filterCount > 0}
          onPress={() => setShowFilters((s) => !s)}
        />
      </View>
      {showFilters ? (
        <View
          style={[
            {
              backgroundColor: theme.colors.surface,
              borderRadius: theme.radius.lg,
              padding: theme.spacing.lg,
              gap: theme.spacing.lg,
            },
            cardShadow(theme),
          ]}
        >
          <FilterPanel filters={filters} onChange={setFilters} />
          <View style={{ flexDirection: 'row', gap: 8, justifyContent: 'flex-end' }}>
            <Button compact variant="ghost" label="Clear" onPress={() => setFilters({ gender: filters.gender })} />
            <Button compact label="Done" onPress={() => setShowFilters(false)} />
          </View>
        </View>
      ) : null}

      {!searching ? (
        <View style={{ gap: theme.spacing.md }}>
          <AppText variant="overline" muted>
            Collections
          </AppText>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: theme.spacing.md }}>
            {COLLECTIONS.map((c) => (
              <Pressable
                key={c.slug}
                accessibilityRole="button"
                accessibilityLabel={`${c.title}. ${c.description}`}
                onPress={() => router.push({ pathname: '/collection/[slug]', params: { slug: c.slug } })}
                style={({ pressed }) => [
                  {
                    width: '47.5%',
                    minHeight: 104,
                    backgroundColor: theme.colors.surface,
                    borderRadius: theme.radius.lg,
                    padding: theme.spacing.lg,
                    justifyContent: 'space-between',
                    opacity: pressed ? 0.8 : 1,
                  },
                  cardShadow(theme),
                ]}
              >
                <AppText variant="subheading" style={{ fontFamily: theme.fonts.serif, fontSize: 17, lineHeight: 22 }}>
                  {c.title}
                </AppText>
                <AppText variant="caption" muted numberOfLines={2}>
                  {c.description}
                </AppText>
              </Pressable>
            ))}
          </View>
          <AppText variant="overline" muted style={{ marginTop: theme.spacing.md }}>
            All names
          </AppText>
        </View>
      ) : (
        <AppText variant="caption" muted accessibilityLiveRegion="polite">
          {results.isPending ? 'Searching…' : `${total} ${total === 1 ? 'name' : 'names'}`}
        </AppText>
      )}
    </View>
  );

  return (
    <View style={{ flex: 1, backgroundColor: theme.colors.background }}>
      <FlatList
        data={items}
        keyExtractor={(n) => n.id}
        renderItem={({ item }) => <NameRow name={item} />}
        ListHeaderComponent={header}
        ItemSeparatorComponent={() => <View style={{ height: 1, backgroundColor: theme.colors.border }} />}
        ListEmptyComponent={
          results.isPending ? (
            <LoadingState />
          ) : results.isError ? (
            <ErrorState onAction={() => results.refetch()} />
          ) : (
            <EmptyState
              icon="search-outline"
              title="No names match"
              message="Try removing a filter or searching for a meaning such as “light” or “grace”."
            />
          )
        }
        onEndReached={() => results.hasNextPage && !results.isFetchingNextPage && results.fetchNextPage()}
        onEndReachedThreshold={0.5}
        keyboardShouldPersistTaps="handled"
        keyboardDismissMode="on-drag"
        contentContainerStyle={{
          paddingTop: insets.top + theme.spacing.md,
          paddingBottom: insets.bottom + theme.spacing.xxl,
          paddingLeft: theme.spacing.xl + insets.left,
          paddingRight: theme.spacing.xl + insets.right,
        }}
      />
    </View>
  );
}
