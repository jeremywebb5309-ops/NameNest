import { originFamily, popularityLevelOf } from '@/services/nameRepository';
import type { UserProfile } from '@/store/preferences';
import type { NameWithPopularity } from '@/types/name';
import { normalizeName } from '@/utils/text';

/** Small deterministic string hash (FNV-1a) for stable shuffling. */
export function hash(input: string): number {
  let h = 0x811c9dc5;
  for (let i = 0; i < input.length; i++) {
    h ^= input.charCodeAt(i);
    h = Math.imul(h, 0x01000193);
  }
  return h >>> 0;
}

/** How well a name fits the user's stated preferences (higher = better). */
export function preferenceScore(n: NameWithPopularity, p: UserProfile): number {
  let score = 0;
  score += n.styles.filter((s) => p.styles.includes(s)).length * 3;
  if (p.origins.length && p.origins.includes(originFamily(n.origin))) score += 3;
  if (p.meanings.length && n.verification !== 'disputed') {
    const m = n.meaning.toLowerCase();
    if (p.meanings.some((x) => m.includes(x.toLowerCase()))) score += 4;
  }
  if (p.length !== 'any') {
    const len = normalizeName(n.name).length;
    const bucket = len <= 4 ? 'short' : len <= 7 ? 'medium' : 'long';
    if (bucket === p.length) score += 2;
  }
  if (p.popularity !== 'any') {
    const level = popularityLevelOf(n.popularity);
    if (level === p.popularity) score += 2;
  }
  // Avoid suggesting existing siblings' names.
  if (p.siblings.some((s) => normalizeName(s) === n.normalized)) score -= 100;
  return score;
}

/**
 * Order the discovery deck: preference fit first, then a stable per-user
 * shuffle so the deck feels fresh but doesn't reshuffle on every render.
 */
export function rankForDiscovery(names: NameWithPopularity[], profile: UserProfile, seed: string): NameWithPopularity[] {
  return (
    names
      .map((n) => ({ n, s: preferenceScore(n, profile), h: hash(seed + n.id) }))
      .filter((x) => x.s > -50)
      // Bucket scores so strong preference matches lead but variety remains.
      .sort((a, b) => Math.floor(b.s / 3) - Math.floor(a.s / 3) || a.h - b.h)
      .map((x) => x.n)
  );
}
