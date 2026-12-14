import { useState } from 'react';
import { View } from 'react-native';
import { AppText, Button, Field } from '@/components';
import { haptics } from '@/services/haptics';
import { showToast } from '@/store/toast';
import { useTheme } from '@/theme';
import { normalizeInviteCode } from './merge';
import { useJoinPartner } from './useTogether';

export function JoinWithCode({ initialCode = '', onJoined }: { initialCode?: string; onJoined?: () => void }) {
  const theme = useTheme();
  const [text, setText] = useState(initialCode);
  const join = useJoinPartner();
  const code = normalizeInviteCode(text);

  return (
    <View style={{ gap: theme.spacing.md }}>
      <Field
        label="Partner’s invite code"
        value={text}
        onChangeText={(t) => setText(t.toUpperCase())}
        placeholder="ABCD2345"
        autoCapitalize="characters"
        maxLength={12}
        returnKeyType="go"
        onSubmitEditing={() => code && join.mutate(code)}
      />
      <Button
        label="Connect"
        icon="people-outline"
        disabled={!code}
        loading={join.isPending}
        onPress={() =>
          code &&
          join.mutate(code, {
            onSuccess: () => {
              haptics.success();
              showToast('You’re connected');
              onJoined?.();
            },
          })
        }
      />
      {join.error ? (
        <AppText variant="bodySmall" color={theme.colors.danger}>
          {join.error.message}
        </AppText>
      ) : null}
    </View>
  );
}
