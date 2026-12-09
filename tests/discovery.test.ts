import { SEED_NAMES } from '@/data/names.seed';
import { hash, preferenceScore, rankForDiscovery } from '@/features/discover/ranking';
import { DEFAULT_PROFILE } from '@/store/preferences';

describe('discovery ranking', () => {
  it('hash is stable', () => {
    expect(hash('abc')).toBe(hash('abc'));
    expect(hash('abc')).not.toBe(hash('abd'));
  });

  it('puts preferred styles first and is stable for a seed', () => {
    const profile = { ...DEFAULT_PROFILE, styles: ['biblical' as const] };
    const a = rankForDiscovery(SEED_NAMES, profile, 's');
    const b = rankForDiscovery(SEED_NAMES, profile, 's');
    expect(a.map((n) => n.id)).toEqual(b.map((n) => n.id));
    expect(a.slice(0, 10).every((n) => n.styles.includes('biblical'))).toBe(true);
  });

  it('never suggests an existing sibling name', () => {
    const profile = { ...DEFAULT_PROFILE, siblings: ['Josiah'] };
    expect(rankForDiscovery(SEED_NAMES, profile, 's').some((n) => n.name === 'Josiah')).toBe(false);
    const josiah = SEED_NAMES.find((n) => n.name === 'Josiah')!;
    expect(preferenceScore(josiah, profile)).toBeLessThan(0);
  });
});
