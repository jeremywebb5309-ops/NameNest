/**
 * Pure logic for turning official SSA national baby-name files into the
 * compact popularity summary the app uses. No imports, so it runs under
 * Node's built-in TypeScript support and under Jest.
 *
 * SSA file format (one file per year, yobYYYY.txt):  Name,Sex,Count
 * Source: https://www.ssa.gov/oact/babynames/limits.html (public domain, US Government work).
 * SSA includes only names with at least 5 births of a given sex in a year.
 */

export type SsaRow = { name: string; sex: 'F' | 'M'; count: number };

export type YearRanks = Map<string, { rank: number; count: number }>; // key: `${sex}:${lowercase name}`

export type PopularitySummary = {
  latestYear: number;
  latestRank: number | null;
  latestBirths: number;
  peakRank: number | null;
  peakYear: number | null;
  series: { year: number; rank: number | null; births: number }[];
};

/** Ranks published by SSA cover the top 1,000 per sex; beyond that we report "outside top 1,000". */
export const TOP_N = 1000;

export function parseYearFile(text: string): SsaRow[] {
  const rows: SsaRow[] = [];
  for (const line of text.split(/\r?\n/)) {
    const [name, sex, count] = line.trim().split(',');
    if (!name || (sex !== 'F' && sex !== 'M') || !count) continue;
    const n = Number(count);
    if (!Number.isFinite(n)) continue;
    rows.push({ name, sex, count: n });
  }
  return rows;
}

/** Standard competition ranking ("1224") by count, separately for each sex. */
export function rankYear(rows: SsaRow[]): YearRanks {
  const out: YearRanks = new Map();
  for (const sex of ['F', 'M'] as const) {
    const list = rows.filter((r) => r.sex === sex).sort((a, b) => b.count - a.count || a.name.localeCompare(b.name));
    let lastCount = -1;
    let lastRank = 0;
    list.forEach((r, i) => {
      const rank = r.count === lastCount ? lastRank : i + 1;
      lastCount = r.count;
      lastRank = rank;
      out.set(`${sex}:${r.name.toLowerCase()}`, { rank, count: r.count });
    });
  }
  return out;
}

/**
 * Summarise one name for one sex across years.
 * `gender` neutral uses whichever sex had more births in the latest year.
 */
export function summarize(
  name: string,
  gender: 'girl' | 'boy' | 'neutral',
  years: Map<number, YearRanks>,
  seriesStep = 5,
): PopularitySummary | null {
  const sortedYears = [...years.keys()].sort((a, b) => a - b);
  const latestYear = sortedYears[sortedYears.length - 1];
  if (latestYear === undefined) return null;
  const key = name.toLowerCase();
  let sex: 'F' | 'M' = gender === 'boy' ? 'M' : 'F';
  if (gender === 'neutral') {
    const latest = years.get(latestYear)!;
    const f = latest.get(`F:${key}`)?.count ?? 0;
    const m = latest.get(`M:${key}`)?.count ?? 0;
    sex = m > f ? 'M' : 'F';
  }
  let peakRank: number | null = null;
  let peakYear: number | null = null;
  const series: PopularitySummary['series'] = [];
  let seen = false;
  for (const year of sortedYears) {
    const entry = years.get(year)!.get(`${sex}:${key}`);
    if (entry) seen = true;
    const rank = entry && entry.rank <= TOP_N ? entry.rank : null;
    if (rank !== null && (peakRank === null || rank < peakRank)) {
      peakRank = rank;
      peakYear = year;
    }
    if (year % seriesStep === 0 || year === latestYear) {
      series.push({ year, rank, births: entry?.count ?? 0 });
    }
  }
  if (!seen) return null;
  const latest = years.get(latestYear)!.get(`${sex}:${key}`);
  return {
    latestYear,
    latestRank: latest && latest.rank <= TOP_N ? latest.rank : null,
    latestBirths: latest?.count ?? 0,
    peakRank,
    peakYear,
    series,
  };
}

/** Extract [name, gender] pairs from the seed file without executing it. */
export function extractSeedNames(seedSource: string): { name: string; gender: 'girl' | 'boy' | 'neutral' }[] {
  const re = /\[\s*'([A-Za-z]+)',\s*'(girl|boy|neutral)'/g;
  const out: { name: string; gender: 'girl' | 'boy' | 'neutral' }[] = [];
  for (const m of seedSource.matchAll(re)) out.push({ name: m[1]!, gender: m[2] as 'girl' | 'boy' | 'neutral' });
  return out;
}
