import { LocalNameRepository, popularityLevelOf } from '@/services/nameRepository';
import { SEED_NAMES } from '@/data/names.seed';

const repo = new LocalNameRepository(SEED_NAMES, {});

describe('LocalNameRepository', () => {
  it('paginates', async () => {
    const p1 = await repo.search({}, 0, 20);
    expect(p1.items).toHaveLength(20);
    expect(p1.total).toBe(SEED_NAMES.length);
    expect(p1.nextOffset).toBe(20);
    const last = await repo.search({}, SEED_NAMES.length - 5, 20);
    expect(last.nextOffset).toBeNull();
  });

  it('searches by prefix, nickname and meaning', async () => {
    expect((await repo.search({ query: 'feli' })).items.map((n) => n.name)).toContain('Felicity');
    expect((await repo.search({ query: 'Libby' })).items.map((n) => n.name)).toContain('Elizabeth');
    expect((await repo.search({ query: 'light' })).items.map((n) => n.name)).toContain('Lucy');
  });

  it('girl filter includes neutral names but not boys', async () => {
    const { items } = await repo.search({ gender: 'girl' }, 0, 1000);
    expect(items.some((n) => n.gender === 'boy')).toBe(false);
    expect(items.some((n) => n.gender === 'neutral')).toBe(true);
  });

  it('filters biblical names, letters and syllables', async () => {
    const { items } = await repo.search({ gender: 'boy', biblicalOnly: true, firstLetter: 'J', syllables: [3] }, 0, 100);
    expect(items.length).toBeGreaterThan(0);
    for (const n of items) {
      expect(n.biblical).toBe(true);
      expect(n.name.startsWith('J')).toBe(true);
      expect(n.syllables).toBe(3);
    }
  });

  it('meaning filter skips disputed meanings', async () => {
    const { items } = await repo.search({ meaningContains: ['joy', 'happ'] }, 0, 100);
    expect(items.map((n) => n.name)).toEqual(expect.arrayContaining(['Abigail', 'Felicity']));
    expect(items.every((n) => n.verification !== 'disputed')).toBe(true);
  });

  it('looks up names case- and accent-insensitively', () => {
    expect(repo.lookupByName('søren')?.name).toBe('Soren');
    expect(repo.lookupByName('FELICITY')?.name).toBe('Felicity');
  });

  it('buckets popularity ranks', () => {
    const base = { latestYear: 2024, latestBirths: 1, peakRank: null, peakYear: null, series: [] };
    expect(popularityLevelOf({ ...base, latestRank: 5 })).toBe('popular');
    expect(popularityLevelOf({ ...base, latestRank: 300 })).toBe('familiar');
    expect(popularityLevelOf({ ...base, latestRank: 900 })).toBe('uncommon');
    expect(popularityLevelOf({ ...base, latestRank: null })).toBe('rare');
    expect(popularityLevelOf(undefined)).toBeNull();
  });
});
