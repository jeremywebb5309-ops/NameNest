import { router, Stack } from 'expo-router';
import { Screen } from '@/components';
import { EmptyState } from '@/components/States';
import { usePageTitle } from '@/hooks/usePageTitle';

export default function NotFound() {
  usePageTitle('Page not found');
  return (
    <>
      <Stack.Screen options={{ title: 'Not found' }} />
      <Screen>
        <EmptyState
          icon="compass-outline"
          title="This page wandered off"
          message="The link may be out of date."
          actionLabel="Go to Discover"
          onAction={() => router.replace('/')}
        />
      </Screen>
    </>
  );
}
