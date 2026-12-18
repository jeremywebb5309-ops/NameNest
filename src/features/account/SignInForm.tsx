import { useState } from 'react';
import { View } from 'react-native';
import { AppText, Button, Field } from '@/components';
import { isValidEmail, sendSignInCode, verifySignInCode } from '@/services/account';
import { haptics } from '@/services/haptics';
import { useTheme } from '@/theme';

/**
 * Two steps: email, then the code from the email. Works the same for a new
 * account and for signing in again, on the web and in the apps.
 */
export function SignInForm({ onSignedIn }: { onSignedIn?: () => void }) {
  const theme = useTheme();
  const [email, setEmail] = useState('');
  const [code, setCode] = useState('');
  const [step, setStep] = useState<'email' | 'code'>('email');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const send = async () => {
    setBusy(true);
    setError(null);
    const result = await sendSignInCode(email);
    setBusy(false);
    if (result.ok) {
      setStep('code');
      setCode('');
    } else setError(result.message);
  };

  const verify = async () => {
    setBusy(true);
    setError(null);
    const result = await verifySignInCode(email, code);
    setBusy(false);
    if (result.ok) {
      haptics.success();
      onSignedIn?.();
    } else setError(result.message);
  };

  return (
    <View style={{ gap: theme.spacing.md }}>
      {step === 'email' ? (
        <>
          <Field
            label="Email"
            value={email}
            onChangeText={setEmail}
            placeholder="you@example.com"
            keyboardType="email-address"
            autoCapitalize="none"
            autoComplete="email"
            textContentType="emailAddress"
            maxLength={254}
            returnKeyType="send"
            onSubmitEditing={() => isValidEmail(email) && void send()}
            hint="We’ll email you a code. No password needed."
          />
          <Button label="Email me a code" onPress={send} loading={busy} disabled={!isValidEmail(email)} fullWidth />
        </>
      ) : (
        <>
          <AppText muted>
            We sent a code to <AppText variant="subheading">{email.trim()}</AppText>. It can take a minute to arrive, so check
            your spam folder too.
          </AppText>
          <Field
            label="Code from the email"
            value={code}
            onChangeText={(t) => setCode(t.replace(/\D/g, '').slice(0, 10))}
            placeholder="123456"
            keyboardType="number-pad"
            autoComplete="one-time-code"
            textContentType="oneTimeCode"
            maxLength={10}
            returnKeyType="done"
            onSubmitEditing={() => code.length >= 6 && void verify()}
          />
          <Button label="Sign in" onPress={verify} loading={busy} disabled={code.length < 6} fullWidth />
          <View style={{ flexDirection: 'row', gap: theme.spacing.sm }}>
            <Button variant="ghost" compact label="Send a new code" onPress={send} disabled={busy} style={{ flex: 1 }} />
            <Button
              variant="ghost"
              compact
              label="Change email"
              onPress={() => {
                setStep('email');
                setError(null);
              }}
              disabled={busy}
              style={{ flex: 1 }}
            />
          </View>
        </>
      )}
      {error ? (
        <AppText variant="bodySmall" color={theme.colors.danger} accessibilityLiveRegion="polite">
          {error}
        </AppText>
      ) : null}
    </View>
  );
}
