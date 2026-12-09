import type { ReactNode } from 'react';
import { ScrollView, View, type ScrollViewProps } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useTheme } from '@/theme';
import { AppText } from './AppText';

type HeaderProps = { title: string; subtitle?: string; right?: ReactNode; overline?: string };

export function ScreenHeader({ title, subtitle, right, overline }: HeaderProps) {
  const theme = useTheme();
  return (
    <View style={{ flexDirection: 'row', alignItems: 'flex-end', justifyContent: 'space-between', gap: 12 }}>
      <View style={{ flex: 1, gap: 2 }}>
        {overline ? (
          <AppText variant="overline" muted>
            {overline}
          </AppText>
        ) : null}
        <AppText variant="title" accessibilityRole="header">
          {title}
        </AppText>
        {subtitle ? (
          <AppText variant="bodySmall" muted>
            {subtitle}
          </AppText>
        ) : null}
      </View>
      {right ? <View style={{ paddingBottom: theme.spacing.xs }}>{right}</View> : null}
    </View>
  );
}

/** Safe-area aware container. Use `scroll` for long content. */
export function Screen({
  children,
  scroll,
  padded = true,
  edges = ['top'],
  contentContainerStyle,
  ...rest
}: {
  children: ReactNode;
  scroll?: boolean;
  padded?: boolean;
  edges?: ('top' | 'bottom')[];
} & ScrollViewProps) {
  const theme = useTheme();
  const insets = useSafeAreaInsets();
  const padding = {
    paddingTop: edges.includes('top') ? insets.top + theme.spacing.md : theme.spacing.md,
    paddingBottom: edges.includes('bottom') ? insets.bottom + theme.spacing.lg : theme.spacing.lg,
    paddingHorizontal: padded ? theme.spacing.xl : 0,
    paddingLeft: (padded ? theme.spacing.xl : 0) + insets.left,
    paddingRight: (padded ? theme.spacing.xl : 0) + insets.right,
  };
  if (scroll) {
    return (
      <ScrollView
        style={{ flex: 1, backgroundColor: theme.colors.background }}
        contentContainerStyle={[padding, { gap: theme.spacing.xl }, contentContainerStyle]}
        keyboardShouldPersistTaps="handled"
        keyboardDismissMode="on-drag"
        contentInsetAdjustmentBehavior="automatic"
        {...rest}
      >
        {children}
      </ScrollView>
    );
  }
  return <View style={[{ flex: 1, backgroundColor: theme.colors.background }, padding]}>{children}</View>;
}
