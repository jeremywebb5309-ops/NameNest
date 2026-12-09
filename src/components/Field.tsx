import { TextInput, View, type TextInputProps } from 'react-native';
import { useTheme } from '@/theme';
import { AppText } from './AppText';

type Props = TextInputProps & { label: string; hint?: string };

export function Field({ label, hint, style, ...rest }: Props) {
  const theme = useTheme();
  return (
    <View style={{ gap: 6 }}>
      <AppText variant="label" muted>
        {label}
      </AppText>
      <TextInput
        accessibilityLabel={label}
        placeholderTextColor={theme.colors.textMuted}
        autoCorrect={false}
        maxLength={40}
        style={[
          theme.type.body,
          {
            color: theme.colors.text,
            backgroundColor: theme.colors.surface,
            borderColor: theme.colors.border,
            borderWidth: 1,
            borderRadius: theme.radius.md,
            paddingHorizontal: theme.spacing.lg,
            minHeight: theme.touchTarget + 4,
          },
          style,
        ]}
        {...rest}
      />
      {hint ? (
        <AppText variant="caption" muted>
          {hint}
        </AppText>
      ) : null}
    </View>
  );
}
