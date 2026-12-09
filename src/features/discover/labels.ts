import type { GenderUsage, NamePopularity } from '@/types/name';

export const GENDER_LABELS: Record<GenderUsage, string> = {
  girl: 'Girl',
  boy: 'Boy',
  neutral: 'Gender-neutral',
};

export function popularityLabel(p?: NamePopularity): string | null {
  if (!p) return null;
  if (p.latestRank == null) return `Outside the US top 1,000 in ${p.latestYear}`;
  return `#${p.latestRank} in the US (${p.latestYear}, SSA data)`;
}
