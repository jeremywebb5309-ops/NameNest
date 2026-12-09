/**
 * Core domain types. These mirror the planned Supabase schema
 * (see supabase/migrations) so the local seed repository and the future
 * remote repository can share one contract.
 */

export type GenderUsage = 'boy' | 'girl' | 'neutral';

export type BabyGender = 'boy' | 'girl' | 'neutral' | 'undecided';

export const NAMING_STYLES = [
  'traditional',
  'biblical',
  'vintage',
  'modern',
  'elegant',
  'rare',
  'southern',
  'european',
  'nature',
  'strong',
  'short',
  'neutral',
  'timeless',
] as const;
export type NamingStyle = (typeof NAMING_STYLES)[number];

export const STYLE_LABELS: Record<NamingStyle, string> = {
  traditional: 'Traditional',
  biblical: 'Biblical',
  vintage: 'Vintage',
  modern: 'Modern',
  elegant: 'Elegant',
  rare: 'Rare',
  southern: 'Southern',
  european: 'European',
  nature: 'Nature-inspired',
  strong: 'Strong',
  short: 'Short & simple',
  neutral: 'Gender-neutral',
  timeless: 'Timeless',
};

/**
 * How much we trust a record's meaning/origin text.
 * - `needs_review`: written by the team from general etymological knowledge;
 *   must be checked against a cited source before being presented as verified.
 * - `verified`: checked against at least one cited source.
 * - `disputed`: sources disagree; UI must show the caveat.
 */
export type VerificationStatus = 'needs_review' | 'verified' | 'disputed';

export type SourceRef = {
  /** Short label such as "Strong's Concordance H3050" or "SSA national data". */
  label: string;
  url?: string;
  license?: string;
};

export type PopularityPoint = {
  year: number;
  /** National rank for this name + sex in that year (1 = most popular). */
  rank: number | null;
  births: number;
};

export type BabyName = {
  id: string;
  name: string;
  /** Lowercased, accent-stripped spelling used for search and joins. */
  normalized: string;
  /** Simple respelling, only when it is unambiguous. */
  pronunciation?: string;
  gender: GenderUsage;
  meaning: string;
  /** e.g. "Hebrew", "Latin", "Old English". */
  origin: string;
  styles: NamingStyle[];
  syllables: number;
  nicknames: string[];
  variants: string[];
  /** Short factual note (biblical/historical), or undefined. */
  significance?: string;
  biblical?: boolean;
  /** Key used to group related names (e.g. Johanna/Joanna/Jane → "john"). */
  related?: string[];
  verification: VerificationStatus;
  /** Shown to users when verification is "disputed". */
  disputeNote?: string;
  sources: SourceRef[];
};

/** Popularity data merged in from the SSA import pipeline (may be absent). */
export type NamePopularity = {
  /** Latest year in the imported dataset. */
  latestYear: number;
  latestRank: number | null;
  latestBirths: number;
  /** Highest (best) rank ever and the year it happened. */
  peakRank: number | null;
  peakYear: number | null;
  /** Sparse series, typically one point every 5 years plus the latest. */
  series: PopularityPoint[];
};

export type NameWithPopularity = BabyName & { popularity?: NamePopularity };

export type PopularityLevel = 'any' | 'popular' | 'familiar' | 'uncommon' | 'rare';
export type LengthPreference = 'any' | 'short' | 'medium' | 'long';

export type NameFilters = {
  query?: string;
  gender?: GenderUsage | 'any';
  styles?: NamingStyle[];
  origins?: string[];
  firstLetter?: string;
  lastLetter?: string;
  syllables?: number[];
  length?: LengthPreference;
  biblicalOnly?: boolean;
  popularity?: PopularityLevel;
  /** Matches if the meaning contains any of these words. Disputed meanings are excluded. */
  meaningContains?: string | string[];
  excludeIds?: string[];
};

export type Page<T> = {
  items: T[];
  total: number;
  nextOffset: number | null;
};
