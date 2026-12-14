import AsyncStorage from '@react-native-async-storage/async-storage';
import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import { AppState, Platform } from 'react-native';

/**
 * Supabase client for accounts, sync and partner matching (Phase 2).
 *
 * Everything cloud-related is optional: when the two public settings below are
 * missing (no `.env`, or the web build has no repository variables yet), the
 * client is `null`, `cloudEnabled` is false, and the app works exactly as it
 * did in v1.0 — on this device only, with no sign-in.
 *
 * Only PUBLIC values are read here. The anon / publishable key is designed to
 * ship inside apps; row-level security in the database protects the data.
 */
const url = process.env.EXPO_PUBLIC_SUPABASE_URL ?? '';
const key = process.env.EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY || process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY || '';

export const cloudEnabled = Boolean(url && key);

export const supabase: SupabaseClient | null = cloudEnabled
  ? createClient(url, key, {
      auth: {
        // AsyncStorage keeps people signed in across launches (it uses localStorage on the web).
        storage: AsyncStorage,
        autoRefreshToken: true,
        persistSession: true,
        detectSessionInUrl: false,
      },
    })
  : null;

// Supabase recommends refreshing tokens only while the app is in the foreground.
if (supabase && Platform.OS !== 'web') {
  AppState.addEventListener('change', (state) => {
    if (state === 'active') supabase.auth.startAutoRefresh();
    else supabase.auth.stopAutoRefresh();
  });
}

/** Turns Supabase / network errors into a sentence people can act on. */
export function friendlyError(error: unknown, fallback = 'Something went wrong. Please try again.'): string {
  const message =
    error instanceof Error
      ? error.message
      : typeof error === 'object' && error && 'message' in error
        ? String((error as { message: unknown }).message)
        : '';
  const m = message.toLowerCase();
  if (!m) return fallback;
  if (m.includes('network') || m.includes('fetch')) return 'You seem to be offline. Check your connection and try again.';
  if (m.includes('rate limit') || m.includes('too many') || m.includes('security purposes')) {
    return 'Too many tries. Please wait a minute and try again.';
  }
  if (m.includes('expired') && m.includes('token')) return 'That code has expired. Ask for a new one.';
  if (m.includes('token') && (m.includes('invalid') || m.includes('expired'))) return 'That code didn’t work. Check it and try again.';
  if (m.includes('invite not found or expired')) return 'That invite code didn’t work. It may have expired or already been used.';
  if (m.includes('cannot accept your own invite')) return 'That’s your own invite code. Send it to your partner instead.';
  if (m.includes('already connected')) return 'One of you is already connected to a partner. Disconnect first to join someone new.';
  if (m.includes('not authenticated') || m.includes('jwt')) return 'Please sign in again.';
  return fallback;
}
