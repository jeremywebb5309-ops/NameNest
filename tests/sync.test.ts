import {
  cloudView,
  decisionChanges,
  EMPTY_SNAPSHOT,
  favoriteChanges,
  favoriteRows,
  isSyncableId,
  mergeDecisions,
  mergeList,
  mergeSnapshots,
  newMatches,
  normalizeInviteCode,
} from '@/features/together/merge';
import { inviteLink, inviteMessage } from '@/services/partner';

jest.mock('@/services/supabase', () => ({ supabase: null, cloudEnabled: false, friendlyError: () => 'x' }));
jest.mock('@/services/cloudSync', () => ({ syncNow: jest.fn() }));

describe('mergeDecisions', () => {
  it('combines both sides on a first sync, keeping this device on conflicts', () => {
    expect(mergeDecisions({}, { a: 'like', b: 'pass' }, { b: 'like', c: 'like' })).toEqual({ a: 'like', b: 'pass', c: 'like' });
  });

  it('follows the cloud for names not changed on this device', () => {
    const base = { a: 'like', b: 'like' } as const;
    expect(mergeDecisions(base, { ...base }, { a: 'pass', b: 'like', c: 'like' })).toEqual({ a: 'pass', b: 'like', c: 'like' });
  });

  it('keeps removals from either side', () => {
    const base = { a: 'like', b: 'pass' } as const;
    // Undone here (a), cleared elsewhere (b).
    expect(mergeDecisions(base, { b: 'pass' }, { a: 'like' })).toEqual({});
  });

  it('lets a change on this device win over a change in the cloud', () => {
    expect(mergeDecisions({ a: 'pass' }, { a: 'like' }, { a: 'pass' })).toEqual({ a: 'like' });
    expect(mergeDecisions({ a: 'pass' }, { a: 'like' }, {})).toEqual({ a: 'like' });
  });
});

describe('mergeList', () => {
  it('keeps this device’s order and adds the cloud’s new items at the end', () => {
    expect(mergeList(['a', 'b'], ['b', 'a', 'x'], ['a', 'b', 'y'])).toEqual(['b', 'a', 'x', 'y']);
  });

  it('drops items removed on either side', () => {
    expect(mergeList(['a', 'b', 'c'], ['a', 'c'], ['a', 'b'])).toEqual(['a']);
  });

  it('unions on a first sync without duplicates', () => {
    expect(mergeList([], ['a', 'b'], ['b', 'c'])).toEqual(['a', 'b', 'c']);
  });
});

describe('mergeSnapshots and cloud changes', () => {
  it('produces the rows to write and delete', () => {
    const remote = { decisions: { a: 'like', b: 'pass' }, favorites: ['a'], shortlist: [] } as const;
    const local = { decisions: { a: 'like', c: 'like' }, favorites: ['c', 'a'], shortlist: ['c'] } as const;
    const base = { decisions: { a: 'like', b: 'pass' }, favorites: ['a'], shortlist: [] };
    const merged = mergeSnapshots(base, { ...local, favorites: [...local.favorites], shortlist: [...local.shortlist] }, {
      decisions: { ...remote.decisions },
      favorites: [...remote.favorites],
      shortlist: [],
    });
    expect(merged).toEqual({ decisions: { a: 'like', c: 'like' }, favorites: ['c', 'a'], shortlist: ['c'] });

    expect(decisionChanges(remote.decisions, merged.decisions)).toEqual({
      upserts: [{ nameId: 'c', decision: 'like' }],
      deletes: ['b'],
    });

    const remoteRows = favoriteRows({ favorites: ['a'], shortlist: [] });
    expect(favoriteChanges(remoteRows, favoriteRows(merged))).toEqual({
      upserts: [
        { nameId: 'c', position: 0, shortlisted: true },
        { nameId: 'a', position: 1, shortlisted: false },
      ],
      deletes: [],
    });
  });

  it('writes nothing when both sides already agree', () => {
    const s = { decisions: { a: 'like' as const }, favorites: ['a'], shortlist: ['a'] };
    const merged = mergeSnapshots(s, s, s);
    expect(decisionChanges(s.decisions, merged.decisions)).toEqual({ upserts: [], deletes: [] });
    expect(favoriteChanges(favoriteRows(s), favoriteRows(merged))).toEqual({ upserts: [], deletes: [] });
  });

  it('only keeps shortlisted favorites in the cloud view', () => {
    expect(cloudView({ decisions: {}, favorites: ['a'], shortlist: ['a', 'z'] }).shortlist).toEqual(['a']);
    expect(cloudView(EMPTY_SNAPSHOT)).toEqual(EMPTY_SNAPSHOT);
  });
});

describe('ids, codes and matches', () => {
  it('accepts the app’s name ids', () => {
    expect(isSyncableId('felicity-girl')).toBe(true);
    expect(isSyncableId('Felicity')).toBe(false);
    expect(isSyncableId('')).toBe(false);
  });

  it('normalizes invite codes and rejects look-alike characters', () => {
    expect(normalizeInviteCode(' abcd-2345 ')).toBe('ABCD2345');
    expect(normalizeInviteCode('ABCD 2345')).toBe('ABCD2345');
    expect(normalizeInviteCode('ABCD0345')).toBeNull(); // 0 is never used
    expect(normalizeInviteCode('ABCD234')).toBeNull();
  });

  it('finds matches not seen before', () => {
    expect(newMatches(['a', 'b', 'c'], ['b'])).toEqual(['a', 'c']);
  });

  it('builds the invite text and link', () => {
    expect(inviteLink('ABCD2345')).toBe('https://nestofnames.com/join/ABCD2345');
    expect(inviteMessage('ABCD2345', 'Sam')).toContain('Sam invited you');
    expect(inviteMessage('ABCD2345', '')).toContain('code ABCD2345');
  });
});
