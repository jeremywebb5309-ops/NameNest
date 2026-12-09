/**
 * Deterministic full-name compatibility scoring.
 *
 * This is intentionally rule-based (no AI): it is fast, free, works offline,
 * and every point can be explained to the user. Scores are subjective naming
 * suggestions, not objective measurements of name quality.
 */
import type { BabyName, NamingStyle } from '@/types/name';
import { estimateSyllables, initialsOf, normalizeName } from '@/utils/text';

export type FullNameInput = {
  first: string;
  middle?: string;
  middle2?: string;
  last?: string;
  siblings?: string[];
};

export type ScoreFactor = {
  key: string;
  label: string;
  /** Points added (+) or removed (−) from the base score. */
  delta: number;
  detail: string;
};

export type CompatibilityResult = {
  score: number;
  verdict: 'Lovely flow' | 'Good fit' | 'Worth a look' | 'Consider alternatives';
  initials: string;
  factors: ScoreFactor[];
};

/**
 * Initials that spell words parents commonly want to avoid. Kept short and
 * mild on purpose; this list is shown to users only as a gentle heads-up.
 */
export const SENSITIVE_INITIALS = new Set([
  'ASS',
  'BAD',
  'BOO',
  'BUM',
  'COW',
  'DIE',
  'DUD',
  'FAT',
  'FAG',
  'HOG',
  'KKK',
  'LOL',
  'MAD',
  'NUT',
  'OMG',
  'PEE',
  'PIG',
  'POO',
  'POW',
  'RAT',
  'SAD',
  'SOB',
  'STD',
  'SUX',
  'TIT',
  'WTF',
  'ZIT',
  'DUM',
  'FML',
  'BRA',
  'PMS',
  'IOU',
  'VD',
  'BS',
  'PU',
  'BM',
  'PP',
  'OD',
  'TP',
]);

type Lookup = (name: string) => BabyName | undefined;

/** FNV-1a hash: deterministic tie-breaking that isn't alphabetical. */
function stableHash(input: string): number {
  let h = 0x811c9dc5;
  for (let i = 0; i < input.length; i++) {
    h ^= input.charCodeAt(i);
    h = Math.imul(h, 0x01000193);
  }
  return h >>> 0;
}

function syllablesFor(part: string, lookup: Lookup): number {
  const words = part.split(/[\s-]+/).filter(Boolean);
  return words.reduce((sum, w) => sum + (lookup(w)?.syllables ?? estimateSyllables(w)), 0);
}

/** Spelling with a silent final "h" after a vowel removed (Hannah → hanna). */
function spoken(word: string): string {
  return normalizeName(word).replace(/([aeiou])h$/, '$1');
}

function lastSound(word: string): string {
  return spoken(word).slice(-2);
}

function firstSound(word: string): string {
  const w = normalizeName(word);
  return w.slice(0, 2);
}

const VOWELS = /[aeiouy]$/;

export function scoreFullName(input: FullNameInput, lookup: Lookup): CompatibilityResult {
  const factors: ScoreFactor[] = [];
  const first = input.first.trim();
  const middles = [input.middle, input.middle2].map((m) => m?.trim() ?? '').filter(Boolean);
  const last = input.last?.trim() ?? '';
  const parts = [first, ...middles, last].filter(Boolean);
  let score = 70;

  // 1. Syllable rhythm ------------------------------------------------------
  const counts = parts.map((p) => syllablesFor(p, lookup));
  const unique = new Set(counts);
  if (parts.length >= 2) {
    if (parts.length >= 3 && unique.size >= 2) {
      factors.push({
        key: 'rhythm',
        label: 'Syllable rhythm',
        delta: 10,
        detail: `Varied rhythm (${counts.join('-')}) keeps the full name from sounding flat.`,
      });
      score += 10;
    } else if (unique.size === 1 && counts[0] === 1) {
      factors.push({
        key: 'rhythm',
        label: 'Syllable rhythm',
        delta: -8,
        detail: 'Every part is one syllable, which can sound abrupt.',
      });
      score -= 8;
    } else if (unique.size === 1) {
      factors.push({
        key: 'rhythm',
        label: 'Syllable rhythm',
        delta: -3,
        detail: `Every part has ${counts[0]} syllables; mixing lengths often flows better.`,
      });
      score -= 3;
    } else {
      factors.push({ key: 'rhythm', label: 'Syllable rhythm', delta: 6, detail: `Syllables vary (${counts.join('-')}).` });
      score += 6;
    }
    const total = counts.reduce((a, b) => a + b, 0);
    if (total > 11) {
      factors.push({
        key: 'length',
        label: 'Overall length',
        delta: -6,
        detail: `${total} syllables in total is on the long side for everyday use.`,
      });
      score -= 6;
    }
  }

  // 2. Sound transitions between adjacent parts ------------------------------
  for (let i = 0; i < parts.length - 1; i++) {
    const a = parts[i]!;
    const b = parts[i + 1]!;
    const aEnd = spoken(a).slice(-1);
    const bStart = normalizeName(b).charAt(0);
    if (lastSound(a) === lastSound(b) && normalizeName(a).length > 2) {
      factors.push({
        key: `rhyme-${i}`,
        label: 'Repeated ending',
        delta: -8,
        detail: `${a} and ${b} end with the same sound, which can sound sing-song.`,
      });
      score -= 8;
    }
    if (aEnd && aEnd === bStart) {
      factors.push({
        key: `blend-${i}`,
        label: 'Sounds run together',
        delta: -5,
        detail: `${a} ends with the letter ${bStart.toUpperCase()} and ${b} starts with it, so the names can blur when spoken.`,
      });
      score -= 5;
    } else if (VOWELS.test(aEnd) && VOWELS.test(bStart)) {
      factors.push({
        key: `vowel-${i}`,
        label: 'Vowel meeting',
        delta: -3,
        detail: `${a} ends and ${b} begins with a vowel sound, which can blend.`,
      });
      score -= 3;
    }
  }

  // 3. Alliteration (first + last) ------------------------------------------
  if (last && firstSound(first).charAt(0) === firstSound(last).charAt(0)) {
    factors.push({
      key: 'alliteration',
      label: 'Alliteration',
      delta: 2,
      detail: `${first} and ${last} share a starting letter. Some parents love this; others find it too matchy.`,
    });
    score += 2;
  }

  // 4. Initials -------------------------------------------------------------
  const initials = initialsOf(parts);
  const monogram = initialsOf([first, last, ...middles]);
  const flagged = [initials, monogram].find((i) => SENSITIVE_INITIALS.has(i));
  if (flagged) {
    factors.push({
      key: 'initials',
      label: 'Initials',
      delta: -20,
      detail: `The initials spell "${flagged}", which may invite teasing.`,
    });
    score -= 20;
  } else if (parts.length >= 2) {
    factors.push({ key: 'initials', label: 'Initials', delta: 3, detail: `Initials ${initials} don't spell anything awkward.` });
    score += 3;
  }

  // 5. Style consistency (dataset names only) --------------------------------
  const records = [first, ...middles].map((p) => lookup(p)).filter((r): r is BabyName => Boolean(r));
  if (records.length >= 2) {
    const [a, ...rest] = records;
    const shared = a!.styles.filter((s) => rest.every((r) => r.styles.includes(s)));
    if (shared.length > 0) {
      factors.push({ key: 'style', label: 'Style match', delta: 6, detail: `Shared style: ${shared.slice(0, 2).join(', ')}.` });
      score += 6;
    }
    const meanings = records.filter((r) => r.verification !== 'disputed').map((r) => `${r.name}: ${r.meaning}`);
    if (meanings.length >= 2) {
      factors.push({ key: 'meaning', label: 'Meanings together', delta: 0, detail: meanings.join('; ') + '.' });
    }
  }

  // 6. Nickname collisions ---------------------------------------------------
  const firstRec = lookup(first);
  if (firstRec && last) {
    const lastNorm = normalizeName(last);
    const clash = firstRec.nicknames.find((n) => normalizeName(n) === lastNorm);
    if (clash) {
      factors.push({
        key: 'nickname',
        label: 'Nickname clash',
        delta: -6,
        detail: `A common nickname (${clash}) matches the last name.`,
      });
      score -= 6;
    }
  }

  // 7. Siblings -------------------------------------------------------------
  const siblings = (input.siblings ?? []).map((s) => s.trim()).filter(Boolean);
  for (const sib of siblings) {
    const sNorm = normalizeName(sib);
    const fNorm = normalizeName(first);
    if (!sNorm) continue;
    if (sNorm === fNorm) {
      factors.push({
        key: `sib-same-${sNorm}`,
        label: 'Sibling name',
        delta: -30,
        detail: `${first} is the same as a sibling's name.`,
      });
      score -= 30;
      continue;
    }
    if (sNorm.charAt(0) === fNorm.charAt(0)) {
      factors.push({
        key: `sib-letter-${sNorm}`,
        label: 'Sibling initial',
        delta: -2,
        detail: `${first} and ${sib} share a first letter, which some families love and others avoid.`,
      });
      score -= 2;
    }
    if (lastSound(sib) === lastSound(first)) {
      factors.push({
        key: `sib-rhyme-${sNorm}`,
        label: 'Sibling rhyme',
        delta: -4,
        detail: `${first} and ${sib} end with the same sound.`,
      });
      score -= 4;
    }
    const sibRec = lookup(sib);
    if (sibRec && firstRec) {
      const shared = sibRec.styles.filter((s) => firstRec.styles.includes(s) && s !== 'short');
      if (shared.length > 0) {
        factors.push({
          key: `sib-style-${sNorm}`,
          label: 'Sibling style',
          delta: 5,
          detail: `${first} and ${sib} share a ${shared[0]} feel.`,
        });
        score += 5;
      }
    }
  }

  score = Math.max(0, Math.min(100, Math.round(score)));
  const verdict: CompatibilityResult['verdict'] =
    score >= 85 ? 'Lovely flow' : score >= 72 ? 'Good fit' : score >= 58 ? 'Worth a look' : 'Consider alternatives';

  return { score, verdict, initials, factors };
}

export type MiddleSuggestion = {
  middle: BabyName;
  result: CompatibilityResult;
};

/**
 * Rank candidate middle names for a first name. Pure and deterministic:
 * same inputs → same ordering, which keeps results testable.
 */
export function suggestMiddleNames(
  input: Omit<FullNameInput, 'middle' | 'middle2'>,
  candidates: BabyName[],
  lookup: Lookup,
  options: { styles?: NamingStyle[]; limit?: number; exclude?: string[] } = {},
): MiddleSuggestion[] {
  const firstNorm = normalizeName(input.first);
  const exclude = new Set((options.exclude ?? []).map(normalizeName));
  const preferred = options.styles ?? [];
  const firstSyllables = syllablesFor(input.first, lookup);
  return candidates
    .filter((c) => c.normalized !== firstNorm && !exclude.has(c.normalized))
    .map((middle) => {
      const result = scoreFullName({ ...input, middle: middle.name }, lookup);
      const styleBonus = preferred.filter((s) => middle.styles.includes(s)).length * 3;
      // Classic pairing: a long first name with a short middle (and vice versa).
      const contrast = Math.min(2, Math.abs(firstSyllables - middle.syllables));
      return { middle, result, rank: result.score + styleBonus + contrast, tie: stableHash(firstNorm + middle.id) };
    })
    .sort((a, b) => b.rank - a.rank || a.tie - b.tie)
    .slice(0, options.limit ?? 10)
    .map(({ middle, result }) => ({ middle, result }));
}
