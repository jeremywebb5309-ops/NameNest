import { readdirSync, readFileSync } from 'fs';
import { join } from 'path';
import { extractSeedNames, parseYearFile, rankYear, summarize, type YearRanks } from '../scripts/ssa-core';

const fixture = (y: number) => readFileSync(join(__dirname, 'fixtures/ssa', `yob${y}.txt`), 'utf8');

function load(): Map<number, YearRanks> {
  return new Map([2020, 2024].map((y) => [y, rankYear(parseYearFile(fixture(y)))]));
}

describe('SSA import core', () => {
  it('parses rows and ignores junk', () => {
    expect(parseYearFile('Olivia,F,10\n\nbad line\nNoah,M,x\n')).toEqual([{ name: 'Olivia', sex: 'F', count: 10 }]);
  });

  it('ranks per sex with ties sharing a rank', () => {
    const r = rankYear(parseYearFile(fixture(2020)));
    expect(r.get('F:olivia')!.rank).toBe(1);
    expect(r.get('F:emma')!.rank).toBe(2);
    expect(r.get('F:felicity')!.rank).toBe(2);
    expect(r.get('F:rowan')!.rank).toBe(4);
    expect(r.get('F:ava')!.rank).toBe(5);
    expect(r.get('M:noah')!.rank).toBe(1);
  });

  it('summarises latest, peak and series', () => {
    const s = summarize('Felicity', 'girl', load(), 4)!;
    expect(s.latestYear).toBe(2024);
    expect(s.latestRank).toBe(1);
    expect(s.latestBirths).toBe(95);
    expect(s.peakRank).toBe(1);
    expect(s.peakYear).toBe(2024);
    expect(s.series.map((p) => p.year)).toEqual([2020, 2024]);
  });

  it('uses the more common sex for neutral names', () => {
    expect(summarize('Rowan', 'neutral', load())!.latestBirths).toBe(40); // F outnumbers M in 2024
  });

  it('returns null for names absent from the data', () => {
    expect(summarize('Zebedee', 'boy', load())).toBeNull();
  });

  it('extracts every name from all name data files', () => {
    const dataDir = join(__dirname, '../src/data');
    const extracted = readdirSync(dataDir)
      .filter((f) => /^names\..+\.ts$/.test(f))
      .flatMap((f) => extractSeedNames(readFileSync(join(dataDir, f), 'utf8')));
    const { SEED_NAMES } = require('@/data/names.seed');
    expect(extracted).toHaveLength(SEED_NAMES.length);
  });
});
