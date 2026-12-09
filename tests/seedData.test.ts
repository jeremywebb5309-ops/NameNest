import { SEED_NAMES } from '@/data/names.seed';
import { NAMING_STYLES } from '@/types/name';
import { estimateSyllables } from '@/utils/text';

describe('seed dataset integrity', () => {
  it('has unique ids', () => {
    const ids = SEED_NAMES.map((n) => n.id);
    expect(new Set(ids).size).toBe(ids.length);
  });

  it('uses only known styles and sane fields', () => {
    for (const n of SEED_NAMES) {
      expect(n.name).toMatch(/^[A-Z][a-zA-Z]+$/);
      expect(n.meaning.length).toBeGreaterThan(2);
      expect(n.origin.length).toBeGreaterThan(2);
      expect(n.styles.length).toBeGreaterThan(0);
      for (const s of n.styles) expect(NAMING_STYLES).toContain(s);
      expect(n.syllables).toBeGreaterThanOrEqual(1);
      expect(n.syllables).toBeLessThanOrEqual(5);
      expect(n.sources.length).toBeGreaterThan(0);
    }
  });

  it('never presents unverified data as verified', () => {
    for (const n of SEED_NAMES) expect(n.verification).not.toBe('verified');
  });

  it('every disputed record explains the dispute, and every "Uncertain" meaning is disputed', () => {
    for (const n of SEED_NAMES) {
      if (n.verification === 'disputed') expect(n.disputeNote).toBeTruthy();
      if (n.meaning.startsWith('Uncertain')) expect(n.verification).toBe('disputed');
    }
  });

  it('biblical names cite a reference', () => {
    for (const n of SEED_NAMES.filter((x) => x.biblical)) {
      expect(n.sources.some((s) => s.label.startsWith('Bible'))).toBe(true);
    }
  });

  it('hand-entered syllable counts are close to the heuristic (catches typos)', () => {
    const off = SEED_NAMES.filter((n) => Math.abs(estimateSyllables(n.name) - n.syllables) > 1).map((n) => n.name);
    expect(off).toEqual([]);
  });
});
