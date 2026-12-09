/**
 * NameRepository — the single doorway screens use to read name data.
 *
 * Phase 1: `LocalNameRepository` serves the bundled seed dataset.
 * Phase 2: a `SupabaseNameRepository` implementing the same interface will run
 * indexed, paginated SQL queries, so the full database never ships to devices.
 * Swap implementations in `services/index.ts`; screens don't change.
 */
import popularityJson from '@/data/popularity.generated.json';
import { SEED_NAMES } from '@/data/names.seed';
import type { BabyName, NameFilters, NamePopularity, NameWithPopularity, Page, PopularityLevel } from '@/types/name';
import { normalizeName } from '@/utils/text';

export interface NameRepository {
  search(filters: NameFilters, offset?: number, limit?: number): Promise<Page<NameWithPopularity>>;
  getById(id: string): Promise<NameWithPopularity | null>;
  /** Synchronous lookup by spelling, used by the offline compatibility engine. */
  lookupByName(name: string): BabyName | undefined;
  /** Candidate middle names for the builder. */
  middleNameCandidates(gender: 'boy' | 'girl' | 'neutral' | 'any'): Promise<BabyName[]>;
  listOrigins(): Promise<string[]>;
  hasPopularityData(): boolean;
}

const POPULARITY = popularityJson as unknown as Record<string, NamePopularity>;

export function popularityLevelOf(p?: NamePopularity): Exclude<PopularityLevel, 'any'> | null {
  if (!p) return null;
  if (p.latestRank == null) return 'rare';
  if (p.latestRank <= 100) return 'popular';
  if (p.latestRank <= 500) return 'familiar';
  if (p.latestRank <= 1000) return 'uncommon';
  return 'rare';
}

function lengthBucket(name: string): 'short' | 'medium' | 'long' {
  const n = normalizeName(name).length;
  if (n <= 4) return 'short';
  if (n <= 7) return 'medium';
  return 'long';
}

/** Broad origin family used for filtering ("Hebrew (via Greek)" → "Hebrew"). */
export function originFamily(origin: string): string {
  const head = origin.split(/[(/]/)[0]!.trim();
  return head || origin;
}

export function matchesFilters(n: NameWithPopularity, f: NameFilters): boolean {
  if (f.excludeIds?.includes(n.id)) return false;
  if (f.gender && f.gender !== 'any') {
    // Neutral names appear for every gender; boy/girl filters include neutral.
    if (f.gender === 'neutral' ? n.gender !== 'neutral' : n.gender !== f.gender && n.gender !== 'neutral') {
      return false;
    }
  }
  if (f.query) {
    const q = normalizeName(f.query);
    const hay = [n.normalized, ...n.nicknames.map(normalizeName), ...n.variants.map(normalizeName)];
    const meaningHit = n.meaning.toLowerCase().includes(f.query.toLowerCase().trim());
    if (q && !hay.some((h) => h.startsWith(q)) && !meaningHit) return false;
  }
  if (f.firstLetter && !n.normalized.startsWith(f.firstLetter.toLowerCase())) return false;
  if (f.lastLetter && !n.normalized.endsWith(f.lastLetter.toLowerCase())) return false;
  if (f.styles?.length && !f.styles.some((s) => n.styles.includes(s))) return false;
  if (f.origins?.length && !f.origins.includes(originFamily(n.origin))) return false;
  if (f.syllables?.length) {
    const ok = f.syllables.some((s) => (s >= 4 ? n.syllables >= 4 : n.syllables === s));
    if (!ok) return false;
  }
  if (f.length && f.length !== 'any' && lengthBucket(n.name) !== f.length) return false;
  if (f.biblicalOnly && !n.biblical) return false;
  if (f.meaningContains) {
    const terms = (Array.isArray(f.meaningContains) ? f.meaningContains : [f.meaningContains]).map((t) => t.toLowerCase());
    const meaning = n.meaning.toLowerCase();
    if (!terms.some((t) => meaning.includes(t))) return false;
    if (n.verification === 'disputed') return false; // don't promote uncertain meanings
  }
  if (f.popularity && f.popularity !== 'any' && Object.keys(POPULARITY).length > 0) {
    const level = popularityLevelOf(n.popularity) ?? 'rare';
    if (level !== f.popularity) return false;
  }
  return true;
}

export class LocalNameRepository implements NameRepository {
  private readonly names: NameWithPopularity[];
  private readonly byId = new Map<string, NameWithPopularity>();
  private readonly byNormalized = new Map<string, NameWithPopularity>();

  constructor(seed: BabyName[] = SEED_NAMES, popularity: Record<string, NamePopularity> = POPULARITY) {
    this.names = seed.map((n) => ({ ...n, popularity: popularity[n.id] })).sort((a, b) => a.name.localeCompare(b.name));
    for (const n of this.names) {
      this.byId.set(n.id, n);
      if (!this.byNormalized.has(n.normalized)) this.byNormalized.set(n.normalized, n);
    }
  }

  async search(filters: NameFilters, offset = 0, limit = 30): Promise<Page<NameWithPopularity>> {
    const matches = this.names.filter((n) => matchesFilters(n, filters));
    const items = matches.slice(offset, offset + limit);
    const next = offset + limit;
    return { items, total: matches.length, nextOffset: next < matches.length ? next : null };
  }

  async getById(id: string) {
    return this.byId.get(id) ?? null;
  }

  lookupByName(name: string) {
    return this.byNormalized.get(normalizeName(name));
  }

  async middleNameCandidates(gender: 'boy' | 'girl' | 'neutral' | 'any') {
    return this.names.filter((n) => gender === 'any' || n.gender === gender || n.gender === 'neutral');
  }

  async listOrigins() {
    return Array.from(new Set(this.names.map((n) => originFamily(n.origin)))).sort();
  }

  hasPopularityData() {
    return Object.keys(POPULARITY).length > 0;
  }

  /** All names, for the discovery deck (local only; remote will page). */
  all(): NameWithPopularity[] {
    return this.names;
  }
}
