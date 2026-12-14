import { AppState } from 'react-native';
import {
  cloudView,
  decisionChanges,
  EMPTY_SNAPSHOT,
  favoriteChanges,
  favoriteRows,
  isSyncableId,
  mergeSnapshots,
  type Decisions,
  type FavoriteRow,
  type SyncSnapshot,
} from '@/features/together/merge';
import { useAccount, useSyncState } from '@/store/account';
import { useInteractions, type Decision } from '@/store/interactions';
import { usePreferences } from '@/store/preferences';
import { friendlyError, supabase } from './supabase';

/**
 * Keeps this device's likes, passes and favorites in step with the signed-in
 * account. The device stays the place the app reads from (it works offline);
 * the cloud is a copy that other devices and partner matching use.
 */

const CHUNK = 200;
const DEBOUNCE_MS = 2000;

let running: Promise<void> | null = null;
let pending = false;
/** True while sync itself writes to the device store, so that write doesn't schedule another sync. */
let applying = false;

function sameDecisions(a: Decisions, b: Decisions): boolean {
  const ka = Object.keys(a);
  return ka.length === Object.keys(b).length && ka.every((k) => a[k] === b[k]);
}

function sameList(a: string[], b: string[]): boolean {
  return a.length === b.length && a.every((x, i) => x === b[i]);
}

async function hydrated() {
  const stores = [useInteractions, useSyncState, usePreferences] as const;
  await Promise.all(stores.map((s) => (s.persist.hasHydrated() ? undefined : s.persist.rehydrate())));
}

function chunks<T>(items: T[]): T[][] {
  const out: T[][] = [];
  for (let i = 0; i < items.length; i += CHUNK) out.push(items.slice(i, i + CHUNK));
  return out;
}

function localSnapshot(): SyncSnapshot {
  const { decisions, favorites, shortlist } = useInteractions.getState();
  return { decisions, favorites, shortlist };
}

async function syncOnce(): Promise<void> {
  const client = supabase;
  const userId = useAccount.getState().userId;
  if (!client || !userId) return;
  await hydrated();

  const [decRes, favRes] = await Promise.all([
    client.from('name_interactions').select('name_id, decision').eq('user_id', userId),
    client.from('favorites').select('name_id, position, shortlisted').eq('user_id', userId).order('position'),
  ]);
  if (decRes.error) throw decRes.error;
  if (favRes.error) throw favRes.error;

  const remoteDecisions: Decisions = {};
  for (const r of (decRes.data ?? []) as { name_id: string; decision: Decision }[]) remoteDecisions[r.name_id] = r.decision;
  const remoteRows: FavoriteRow[] = ((favRes.data ?? []) as { name_id: string; position: number; shortlisted: boolean }[]).map(
    (r) => ({ nameId: r.name_id, position: r.position, shortlisted: r.shortlisted }),
  );
  const remote: SyncSnapshot = {
    decisions: remoteDecisions,
    favorites: remoteRows.map((r) => r.nameId),
    shortlist: remoteRows.filter((r) => r.shortlisted).map((r) => r.nameId),
  };

  const sync = useSyncState.getState();
  const base = sync.userId === userId ? sync.base : EMPTY_SNAPSHOT;
  const start = localSnapshot();
  const merged = mergeSnapshots(base, start, remote);

  // Write the merged result to the cloud (only ids the database accepts).
  const syncable: Decisions = Object.fromEntries(Object.entries(merged.decisions).filter(([id]) => isSyncableId(id)));
  const dec = decisionChanges(remote.decisions, syncable);
  for (const rows of chunks(dec.upserts)) {
    const { error } = await client
      .from('name_interactions')
      .upsert(
        rows.map((r) => ({ user_id: userId, name_id: r.nameId, decision: r.decision })),
        { onConflict: 'user_id,name_id' },
      );
    if (error) throw error;
  }
  for (const ids of chunks(dec.deletes)) {
    const { error } = await client.from('name_interactions').delete().eq('user_id', userId).in('name_id', ids);
    if (error) throw error;
  }

  const targetRows = favoriteRows({
    favorites: merged.favorites.filter(isSyncableId),
    shortlist: merged.shortlist,
  });
  const fav = favoriteChanges(remoteRows, targetRows);
  for (const rows of chunks(fav.upserts)) {
    const { error } = await client
      .from('favorites')
      .upsert(
        rows.map((r) => ({ user_id: userId, name_id: r.nameId, position: r.position, shortlisted: r.shortlisted })),
        { onConflict: 'user_id,name_id' },
      );
    if (error) throw error;
  }
  for (const ids of chunks(fav.deletes)) {
    const { error } = await client.from('favorites').delete().eq('user_id', userId).in('name_id', ids);
    if (error) throw error;
  }

  // Share the first name from Profile so a partner sees "You and Alex".
  const name = usePreferences.getState().profile.parentName.trim().slice(0, 40);
  if (name !== (sync.userId === userId ? sync.pushedName : null)) {
    const { error } = await client.from('profiles').upsert({ id: userId, display_name: name || null });
    if (error) throw error;
  }

  // Bring cloud changes onto the device. If the person swiped while we were
  // talking to the server, keep those swipes and sync again.
  const now = localSnapshot();
  const unchanged = now.decisions === start.decisions && now.favorites === start.favorites && now.shortlist === start.shortlist;
  const next = unchanged ? merged : mergeSnapshots(start, now, merged);
  if (!unchanged) pending = true;
  const patch: Partial<SyncSnapshot> = {};
  if (!sameDecisions(next.decisions, now.decisions)) patch.decisions = next.decisions;
  if (!sameList(next.favorites, now.favorites)) patch.favorites = next.favorites;
  if (!sameList(next.shortlist, now.shortlist)) patch.shortlist = next.shortlist;
  if (Object.keys(patch).length) {
    applying = true;
    try {
      useInteractions.setState(patch);
    } finally {
      applying = false;
    }
  }

  useSyncState.setState({
    userId,
    base: cloudView({ ...merged, decisions: syncable }),
    lastSyncedAt: Date.now(),
    pushedName: name,
  });
}

/** Syncs now. Calls made while a sync is running are folded into one more run. */
export function syncNow(): Promise<void> {
  if (!supabase || useAccount.getState().status !== 'signedIn') return Promise.resolve();
  if (running) {
    pending = true;
    return running;
  }
  useAccount.setState({ syncing: true });
  running = (async () => {
    try {
      do {
        pending = false;
        await syncOnce();
      } while (pending);
      useAccount.setState({ syncError: null });
    } catch (error) {
      useAccount.setState({ syncError: friendlyError(error, 'Couldn’t sync just now. Your names are safe on this device.') });
    } finally {
      useAccount.setState({ syncing: false });
      running = null;
    }
  })();
  return running;
}

let started = false;

/**
 * Starts account handling once, from the root layout. Without cloud settings
 * this only marks the account as `off`.
 */
export function startCloud(): void {
  if (started) return;
  started = true;
  const client = supabase;
  if (!client) {
    useAccount.setState({ status: 'off' });
    return;
  }

  const applySession = (session: { user: { id: string; email?: string | null } } | null) => {
    const prevUser = useAccount.getState().userId;
    if (session) {
      useAccount.setState({ status: 'signedIn', userId: session.user.id, email: session.user.email ?? null });
      if (prevUser !== session.user.id) void syncNow();
    } else {
      useAccount.setState({ status: 'signedOut', userId: null, email: null, syncError: null });
    }
  };

  client.auth
    .getSession()
    .then(({ data }) => applySession(data.session))
    .catch(() => useAccount.setState({ status: 'signedOut' }));
  client.auth.onAuthStateChange((_event, session) => {
    // Supabase advises against awaiting other Supabase calls inside this callback.
    setTimeout(() => applySession(session), 0);
  });

  let timer: ReturnType<typeof setTimeout> | undefined;
  const schedule = () => {
    if (applying) return;
    if (useAccount.getState().status !== 'signedIn') return;
    if (timer) clearTimeout(timer);
    timer = setTimeout(() => void syncNow(), DEBOUNCE_MS);
  };
  useInteractions.subscribe((s, prev) => {
    if (s.decisions !== prev.decisions || s.favorites !== prev.favorites || s.shortlist !== prev.shortlist) schedule();
  });
  usePreferences.subscribe((s, prev) => {
    if (s.profile.parentName !== prev.profile.parentName) schedule();
  });
  AppState.addEventListener('change', (state) => {
    if (state === 'active') void syncNow();
  });
}
