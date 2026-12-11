/**
 * Compact row format shared by every name data file in src/data.
 * See the provenance notes in names.seed.ts and docs/DATA_SOURCES.md.
 *
 * [name, gender, origin, meaning, styles, syllables, nicknames, variants, extra?]
 */
import type { GenderUsage } from '@/types/name';

export type Extra = {
  /** Biblical or historical note. */
  sig?: string;
  /** Biblical reference (KJV), marks the name as biblical. */
  bible?: string;
  pron?: string;
  /** If present the record is marked disputed and this note is shown. */
  dispute?: string;
};

export type Row = [string, GenderUsage, string, string, string, number, string, string, Extra?];
