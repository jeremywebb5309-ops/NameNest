import type { ReactNode } from 'react';
import { Platform, StyleSheet, useWindowDimensions, View } from 'react-native';
import { useTheme } from '@/theme';

/** Width of the app column on wide (desktop) browser windows. */
export const WEB_COLUMN_WIDTH = 480;

/**
 * On the web, keeps the app in a phone-width column centred on wide screens,
 * so desktop visitors see the same layout as phones. Native apps render the
 * children unchanged.
 */
export function WebFrame({ children }: { children: ReactNode }) {
  const theme = useTheme();
  const { width } = useWindowDimensions();
  if (Platform.OS !== 'web') return <>{children}</>;

  const framed = width > WEB_COLUMN_WIDTH;
  return (
    <View style={[styles.page, { backgroundColor: theme.colors.surfaceMuted }]}>
      <View
        style={[
          styles.column,
          { backgroundColor: theme.colors.background },
          framed && {
            borderLeftWidth: StyleSheet.hairlineWidth,
            borderRightWidth: StyleSheet.hairlineWidth,
            borderColor: theme.colors.border,
          },
        ]}
      >
        {children}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  page: { flex: 1, alignItems: 'center' },
  column: { flex: 1, width: '100%', maxWidth: WEB_COLUMN_WIDTH, overflow: 'hidden' },
});
