import { useAccount, useSyncState } from '@/store/account';
import { friendlyError, supabase } from './supabase';

/**
 * Sign-in by emailed code (no passwords, no third-party logins). The same
 * steps create an account the first time and sign in after that.
 */

export type Result = { ok: true } | { ok: false; message: string };

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function isValidEmail(email: string): boolean {
  return EMAIL_RE.test(email.trim());
}

export async function sendSignInCode(email: string): Promise<Result> {
  if (!supabase) return { ok: false, message: 'Accounts aren’t available in this version.' };
  if (!isValidEmail(email)) return { ok: false, message: 'Please enter a valid email address.' };
  const { error } = await supabase.auth.signInWithOtp({ email: email.trim().toLowerCase(), options: { shouldCreateUser: true } });
  return error ? { ok: false, message: friendlyError(error, 'Couldn’t send the code. Please try again.') } : { ok: true };
}

export async function verifySignInCode(email: string, code: string): Promise<Result> {
  if (!supabase) return { ok: false, message: 'Accounts aren’t available in this version.' };
  const token = code.replace(/\D/g, '');
  if (token.length < 6) return { ok: false, message: 'Enter the code from the email.' };
  const { error } = await supabase.auth.verifyOtp({ email: email.trim().toLowerCase(), token, type: 'email' });
  return error ? { ok: false, message: friendlyError(error, 'That code didn’t work. Check it and try again.') } : { ok: true };
}

/** Signs out. Likes and favorites stay on this device. */
export async function signOut(): Promise<void> {
  if (!supabase) return;
  await supabase.auth.signOut({ scope: 'local' }).catch(() => {});
  useSyncState.getState().reset();
  useAccount.setState({ status: 'signedOut', userId: null, email: null, syncError: null });
}

/**
 * Permanently deletes the account and everything stored with it in the cloud
 * (likes, favorites, partner connection). Names on this device are kept.
 */
export async function deleteAccount(): Promise<Result> {
  if (!supabase) return { ok: false, message: 'Accounts aren’t available in this version.' };
  const { error } = await supabase.rpc('delete_my_account');
  if (error) return { ok: false, message: friendlyError(error, 'Couldn’t delete your account. Please try again.') };
  await signOut();
  return { ok: true };
}
