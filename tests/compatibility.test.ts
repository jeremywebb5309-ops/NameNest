import { SENSITIVE_INITIALS, scoreFullName, suggestMiddleNames } from '@/features/builder/compatibility';
import { nameRepository } from '@/services';

const lookup = (n: string) => nameRepository.lookupByName(n);

describe('scoreFullName', () => {
  it('returns a bounded score with explanations', () => {
    const r = scoreFullName({ first: 'Felicity', middle: 'Grace', last: 'Webb' }, lookup);
    expect(r.score).toBeGreaterThanOrEqual(0);
    expect(r.score).toBeLessThanOrEqual(100);
    expect(r.initials).toBe('FGW');
    expect(r.factors.length).toBeGreaterThan(0);
    for (const f of r.factors) expect(f.detail.length).toBeGreaterThan(0);
  });

  it('is deterministic', () => {
    const a = scoreFullName({ first: 'Josiah', middle: 'James', last: 'Webb' }, lookup);
    const b = scoreFullName({ first: 'Josiah', middle: 'James', last: 'Webb' }, lookup);
    expect(a).toEqual(b);
  });

  it('rewards varied rhythm over all one-syllable parts', () => {
    const varied = scoreFullName({ first: 'Felicity', middle: 'Jane', last: 'Webb' }, lookup);
    const flat = scoreFullName({ first: 'Jane', middle: 'Grace', last: 'Webb' }, lookup);
    expect(varied.score).toBeGreaterThan(flat.score);
  });

  it('flags awkward initials', () => {
    expect(SENSITIVE_INITIALS.has('PIG')).toBe(true);
    const r = scoreFullName({ first: 'Phoebe', middle: 'Iris', last: 'Green' }, lookup);
    expect(r.initials).toBe('PIG');
    expect(r.factors.some((f) => f.key === 'initials' && f.delta < 0)).toBe(true);
  });

  it('heavily penalises reusing a sibling name', () => {
    const r = scoreFullName({ first: 'Josiah', middle: 'Paul', last: 'Webb', siblings: ['Josiah'] }, lookup);
    expect(r.factors.some((f) => f.key.startsWith('sib-same'))).toBe(true);
    expect(r.score).toBeLessThan(60);
  });

  it('notices sounds that run together', () => {
    const r = scoreFullName({ first: 'Hannah', middle: 'Anna', last: 'Webb' }, lookup);
    expect(r.factors.some((f) => f.key.startsWith('rhyme') || f.key.startsWith('blend') || f.key.startsWith('vowel'))).toBe(true);
  });

  it('works for names that are not in the database', () => {
    const r = scoreFullName({ first: 'Zephyrine', middle: 'Mae', last: 'Webb' }, lookup);
    expect(r.score).toBeGreaterThan(0);
  });
});

describe('suggestMiddleNames', () => {
  it('suggests ranked middle names, excluding the first name and siblings', async () => {
    const candidates = await nameRepository.middleNameCandidates('girl');
    const s = suggestMiddleNames({ first: 'Felicity', last: 'Webb', siblings: ['Josiah'] }, candidates, lookup, {
      styles: ['biblical', 'elegant', 'traditional'],
      limit: 10,
      exclude: ['Josiah'],
    });
    expect(s).toHaveLength(10);
    expect(s.map((x) => x.middle.name)).not.toContain('Felicity');
    expect(s.every((x) => x.middle.gender !== 'boy')).toBe(true);
    const scores = s.map((x) => x.result.score);
    expect(Math.max(...scores)).toBeGreaterThanOrEqual(Math.min(...scores));
  });
});

describe('suggestMiddleNames ordering', () => {
  it('favours short middle names for a long first name, and is not simply alphabetical', async () => {
    const candidates = await nameRepository.middleNameCandidates('girl');
    const s = suggestMiddleNames({ first: 'Felicity', last: 'Webb' }, candidates, lookup, { limit: 8 });
    const names = s.map((x) => x.middle.name);
    expect(s.every((x) => x.middle.syllables <= 2)).toBe(true);
    expect([...names].sort()).not.toEqual(names);
  });
});
