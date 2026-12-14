import type { Decision } from '@/store/interactions';

/**
 * Pure helpers for syncing this device with the cloud (no network here, so
 * they are easy to test).
 *
 * Sync is a three-way merge:
 * - `base`   what this device and the cloud last agreed on (empty on a device's first sync),
 * - `local`  what is on this device now,
 * - `remote` what is in the cloud now.
 * Anything changed on this device since the last sync wins; everything else
 * follows the cloud. On a first sync nothing is deleted: both sides are combined.
 */

export type Decisions = Record<string, Decision>;

export type SyncSnapshot = {
  decisions: Decisions;
  /** Ranked favorites (index 0 = top pick). */
  favorites: string[];
  /** Shortlisted favorites. */
  shortlist: string[];
};

export const EMPTY_SNAPSHOT: SyncSnapshot = { decisions: {}, favorites: [], shortlist: [] };

export function mergeDecisions(base: Decisions, local: Decisions, remote: Decisions): Decisions {
  const ids = new Set([...Object.keys(base), ...Object.keys(local), ...Object.keys(remote)]);
  const out: Decisions = {};
  for (const id of ids) {
    const value = local[id] !== base[id] ? local[id] : remote[id];
    if (value) out[id] = value;
  }
  return out;
}

/** Merges an ordered list, keeping this device's order and adding the cloud's additions at the end. */
export function mergeList(base: string[], local: string[], remote: string[]): string[] {
  const baseSet = new Set(base);
  const remoteSet = new Set(remote);
  const localSet = new Set(local);
  const removedRemotely = (id: string) => baseSet.has(id) && !remoteSet.has(id);
  const out = local.filter((id) => !removedRemotely(id));
  const seen = new Set(out);
  for (const id of remote) {
    const addedRemotely = !baseSet.has(id);
    const removedLocally = baseSet.has(id) && !localSet.has(id);
    if (!seen.has(id) && addedRemotely && !removedLocally) {
      out.push(id);
      seen.add(id);
    }
  }
  return out;
}

export function mergeSnapshots(base: SyncSnapshot, local: SyncSnapshot, remote: SyncSnapshot): SyncSnapshot {
  return {
    decisions: mergeDecisions(base.decisions, local.decisions, remote.decisions),
    favorites: mergeList(base.favorites, local.favorites, remote.favorites),
    shortlist: mergeList(base.shortlist, local.shortlist, remote.shortlist),
  };
}

/** Rows to write and delete in the cloud so it matches `target`. */
export function decisionChanges(remote: Decisions, target: Decisions) {
  const upserts = Object.entries(target)
    .filter(([id, d]) => remote[id] !== d)
    .map(([nameId, decision]) => ({ nameId, decision }));
  const deletes = Object.keys(remote).filter((id) => !target[id]);
  return { upserts, deletes };
}

export type FavoriteRow = { nameId: string; position: number; shortlisted: boolean };

/** Shortlisted names are stored on favorite rows, so only shortlisted favorites reach the cloud. */
export function favoriteRows(s: Pick<SyncSnapshot, 'favorites' | 'shortlist'>): FavoriteRow[] {
  const short = new Set(s.shortlist);
  return s.favorites.map((nameId, position) => ({ nameId, position, shortlisted: short.has(nameId) }));
}

export function favoriteChanges(remote: FavoriteRow[], target: FavoriteRow[]) {
  const byId = new Map(remote.map((r) => [r.nameId, r]));
  const targetIds = new Set(target.map((r) => r.nameId));
  const upserts = target.filter((r) => {
    const old = byId.get(r.nameId);
    return !old || old.position !== r.position || old.shortlisted !== r.shortlisted;
  });
  const deletes = remote.filter((r) => !targetIds.has(r.nameId)).map((r) => r.nameId);
  return { upserts, deletes };
}

/** What the cloud holds once `target` has been written: the base for the next sync. */
export function cloudView(target: SyncSnapshot): SyncSnapshot {
  const favs = new Set(target.favorites);
  return {
    decisions: target.decisions,
    favorites: target.favorites,
    shortlist: target.shortlist.filter((id) => favs.has(id)),
  };
}

/** Name ids the cloud accepts (same rule as the database check). */
export function isSyncableId(id: string): boolean {
  return /^[a-z0-9-]{1,80}$/.test(id);
}

/** Invite codes: 8 characters, letters and digits without look-alikes (no 0, O, 1, I). */
export function normalizeInviteCode(input: string): string | null {
  const code = input.toUpperCase().replace(/[^A-Z0-9]/g, '');
  return /^[A-HJ-NP-Z2-9]{8}$/.test(code) ? code : null;
}

/** Ids in `matches` that the person hasn't seen yet, in the same order. */
export function newMatches(matches: string[], seen: string[]): string[] {
  const s = new Set(seen);
  return matches.filter((id) => !s.has(id));
}
