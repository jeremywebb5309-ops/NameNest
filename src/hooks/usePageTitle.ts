import { useFocusEffect } from 'expo-router';
import { useCallback } from 'react';
import { Platform } from 'react-native';

const SITE = 'Nest of Names';

/** Formats a browser tab title, e.g. "Explore · Nest of Names". */
export function pageTitle(title?: string): string {
  return title ? `${title} · ${SITE}` : SITE;
}

/**
 * Sets the browser tab title while this screen is focused (web only; a no-op
 * in the native apps). Tabs stay mounted on the web, so the title follows
 * focus rather than mount order.
 */
export function usePageTitle(title?: string) {
  useFocusEffect(
    useCallback(() => {
      if (Platform.OS !== 'web' || typeof document === 'undefined') return;
      document.title = pageTitle(title);
    }, [title]),
  );
}
