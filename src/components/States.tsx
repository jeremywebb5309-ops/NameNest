import { Ionicons } from '@expo/vector-icons';
import { ActivityIndicator, View } from 'react-native';
import { useTheme } from '@/theme';
import { AppText } from './AppText';
import { Button } from './Button';

type StateProps = {
  icon?: keyof typeof Ionicons.glyphMap;
  title: string;
  message?: string;
  actionLabel?: string;
  onAction?: () => void;
};

export function EmptyState({ icon = 'leaf-outline', title, message, actionLabel, onAction }: StateProps) {
  const theme = useTheme();
  return (
    <View style={{ alignItems: 'center', padding: theme.spacing.xxl, gap: theme.spacing.md }} accessibilityRole="summary">
      <View
        style={{
          width: 72,
          height: 72,
          borderRadius: 36,
          backgroundColor: theme.colors.surfaceMuted,
          alignItems: 'center',
          justifyContent: 'center',
        }}
      >
        <Ionicons name={icon} size={30} color={theme.colors.accent} />
      </View>
      <AppText variant="heading" center>
        {title}
      </AppText>
      {message ? (
        <AppText muted center style={{ maxWidth: 320 }}>
          {message}
        </AppText>
      ) : null}
      {actionLabel && onAction ? <Button label={actionLabel} onPress={onAction} style={{ marginTop: 8 }} /> : null}
    </View>
  );
}

export function ErrorState({
  title = 'Something went wrong',
  message,
  onAction,
  actionLabel = 'Try again',
}: Partial<StateProps>) {
  return (
    <EmptyState
      icon="alert-circle-outline"
      title={title}
      message={message ?? 'Please try again. Your saved names are safe on this device.'}
      actionLabel={onAction ? actionLabel : undefined}
      onAction={onAction}
    />
  );
}

export function LoadingState({ label = 'Loading…' }: { label?: string }) {
  const theme = useTheme();
  return (
    <View
      style={{ flex: 1, alignItems: 'center', justifyContent: 'center', padding: theme.spacing.xxl, gap: 12 }}
      accessibilityLabel={label}
    >
      <ActivityIndicator color={theme.colors.primary} />
      <AppText muted variant="bodySmall">
        {label}
      </AppText>
    </View>
  );
}
