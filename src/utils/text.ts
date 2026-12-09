/** Lowercase, strip accents and non-letters. "Søren" → "soren". */
export function normalizeName(input: string): string {
  return input
    .normalize('NFKD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/ø/gi, 'o')
    .replace(/æ/gi, 'ae')
    .toLowerCase()
    .replace(/[^a-z]/g, '');
}

/** Trim, collapse whitespace and capitalise each word ("felicity  grace" → "Felicity Grace"). */
export function cleanNameInput(input: string): string {
  return input
    .replace(/[^\p{L}\s'-]/gu, '')
    .replace(/\s+/g, ' ')
    .trim()
    .split(' ')
    .filter(Boolean)
    .map((w) => w.charAt(0).toLocaleUpperCase() + w.slice(1))
    .join(' ')
    .slice(0, 40);
}

/**
 * Heuristic English syllable estimate for names not in the dataset.
 * Dataset names carry a hand-checked syllable count, which always wins.
 */
export function estimateSyllables(word: string): number {
  let w = normalizeName(word);
  if (!w) return 0;
  if (w.length <= 3) return 1;
  // silent trailing e ("Jane", "Grace") but not "-le" ("Belle" handled as 1) or "-ee"
  w = w.replace(/(?:[^laeiouy]es|[^laeiouy]e)$/, '');
  w = w.replace(/^y/, '');
  const groups = w.match(/[aeiouy]{1,2}/g);
  let count = groups ? groups.length : 1;
  // "ia"/"io"/"ea" at the end are usually two syllables (Olivia, Leah)
  if (/(ia|io|ea|iah)$/.test(w)) count += 1;
  return Math.max(1, count);
}

export function initialsOf(parts: string[]): string {
  return parts
    .map((p) => p.trim())
    .filter(Boolean)
    .map((p) => p.charAt(0).toUpperCase())
    .join('');
}
