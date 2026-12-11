import { Stack, useLocalSearchParams } from 'expo-router';
import { FlatList, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { AppText, EmptyState, ErrorState, LoadingState } from '@/components';
import { getCollection } from '@/data/collections';
import { NameRow } from '@/features/explore/NameRow';
import { useNameSearch } from '@/hooks/useNames';
import { nameRepository } from '@/services';
import { useTheme } from '@/theme';
import { usePageTitle } from '@/hooks/usePageTitle';

export default function CollectionScreen() {
  const { slug } = useLocalSearchParams<{ slug: string }>();
  const theme = useTheme();
  const insets = useSafeAreaInsets();
  const collection = getCollection(slug ?? '');
  usePageTitle(collection?.title ?? 'Collections');
  const results = useNameSearch(collection?.filters ?? { query: '__none__' });
  const items = results.data?.pages.flatMap((p) => p.items) ?? [];

  if (!collection) {
    return <EmptyState icon="albums-outline" title="Collection not found" />;
  }
  const missingData = collection.needsPopularity && !nameRepository.hasPopularityData();

  return (
    <View style={{ flex: 1, backgroundColor: theme.colors.background }}>
      <Stack.Screen options={{ title: collection.title }} />
      <FlatList
        data={missingData ? [] : items}
        keyExtractor={(n) => n.id}
        renderItem={({ item }) => <NameRow name={item} />}
        ItemSeparatorComponent={() => <View style={{ height: 1, backgroundColor: theme.colors.border }} />}
        ListHeaderComponent={
          <View style={{ gap: 6, paddingBottom: theme.spacing.lg }}>
            <AppText variant="title" accessibilityRole="header">
              {collection.title}
            </AppText>
            <AppText muted>{collection.description}</AppText>
          </View>
        }
        ListEmptyComponent={
          missingData ? (
            <EmptyState
              icon="bar-chart-outline"
              title="Popularity data not yet loaded"
              message="This collection uses official US Social Security popularity data, which will be added in the next data import."
            />
          ) : results.isPending ? (
            <LoadingState />
          ) : results.isError ? (
            <ErrorState onAction={() => results.refetch()} />
          ) : (
            <EmptyState title="No names here yet" message="This collection will fill in as the name database grows." />
          )
        }
        onEndReached={() => results.hasNextPage && results.fetchNextPage()}
        contentContainerStyle={{
          padding: theme.spacing.xl,
          paddingBottom: insets.bottom + theme.spacing.xxl,
        }}
        contentInsetAdjustmentBehavior="automatic"
      />
    </View>
  );
}
