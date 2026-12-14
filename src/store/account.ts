import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { EMPTY_SNAPSHOT, type SyncSnapshot } from '@/features/together/merge';
import { persistStorage } from './storage';

/**
 * Account state (Phase 2). `off` means the app was built without cloud
 * settings: everything stays on the device and no sign-in is offered.
 */
export type AccountStatus = 'off' | 'loading' | 'signedOut' | 'signedIn';

type AccountState = {
  status: AccountStatus;
  userId: string | null;
  email: string | null;
  syncing: boolean;
  syncError: string | null;
};

export const useAccount = create<AccountState>()(() => ({
  status: 'loading',
  userId: null,
  email: null,
  syncing: false,
  syncError: null,
}));

type SyncState = {
  /** The account the saved base belongs to. A different account starts a fresh merge. */
  userId: string | null;
  /** What this device and the cloud last agreed on. */
  base: SyncSnapshot;
  lastSyncedAt: number | null;
  /** The display name last sent to the cloud. */
  pushedName: string | null;
  /** Partner matches already shown, so only new ones are celebrated. */
  seenMatches: string[];
  reset: () => void;
};

export const useSyncState = create<SyncState>()(
  persist(
    (set) => ({
      userId: null,
      base: EMPTY_SNAPSHOT,
      lastSyncedAt: null,
      pushedName: null,
      seenMatches: [],
      reset: () => set({ userId: null, base: EMPTY_SNAPSHOT, lastSyncedAt: null, pushedName: null, seenMatches: [] }),
    }),
    {
      name: 'nestofnames.sync',
      version: 1,
      storage: persistStorage,
      partialize: ({ userId, base, lastSyncedAt, pushedName, seenMatches }) => ({
        userId,
        base,
        lastSyncedAt,
        pushedName,
        seenMatches,
      }),
    },
  ),
);
