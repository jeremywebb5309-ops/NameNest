# Name data: sources and verification

## Rules
1. **Never fabricate** meanings, origins, pronunciations, historical notes or popularity numbers.
2. **Never copy** descriptions from Nameberry, Behind the Name, BabyCenter or other proprietary sites. Facts (an etymology) are not copyrightable; their prose is.
3. Every record carries a `verification` status and `sources`.
4. Uncertain origins are marked `disputed` with a `disputeNote` that users see.
5. Meaning-based collections ("names that mean joy") exclude disputed meanings.

## Current dataset (Phase 1)
- `src/data/names.seed.ts` — 217 names (girls, boys, gender-neutral).
- Written by the Nest of Names team from widely documented etymologies. **All records are `needs_review` or `disputed`; none are marked verified yet.**
- Biblical references cite chapters of the King James Version (public domain).
- Automated checks (`tests/seedData.test.ts`): unique IDs, valid styles, disputed records explain themselves, biblical names cite a verse, syllable counts sanity-checked.

## Popularity (United States)
- Source: Social Security Administration national baby-name data, https://www.ssa.gov/oact/babynames/limits.html — a US Government work (public domain).
- Import: download `names.zip`, unzip, then `npm run data:import-ssa -- /path/to/unzipped/folder`.
- Output: `src/data/popularity.generated.json` (rank, births, peak year, 5-year series per seed name). Ranks beyond 1,000 are shown as "outside the top 1,000", matching SSA's published lists.
- **Status: not yet imported.** The development container's network could not reach ssa.gov. The app handles missing data gracefully ("popularity data coming soon").
- Attribution to display in-app and on the website: "Popularity data: U.S. Social Security Administration."

## Verification workflow (before launch)
1. For each record, confirm meaning and origin in at least one citable reference:
   - Wiktionary etymology sections (CC BY-SA 4.0 — facts may be used; if quoting text, attribute and share-alike)
   - Public-domain lexicons (e.g. Strong's Concordance, 1890) for Hebrew/Greek biblical names
   - Academic dictionaries of given names (cite; do not copy prose)
2. Add the citation to `sources`, set `verification: 'verified'`.
3. If sources disagree, set `disputed` and write a neutral `disputeNote`.
4. Pronunciations: only add when unambiguous; prefer simple respellings.

## Expanding to tens of thousands of names (Phase 2)
- Import every name from SSA files as a *popularity-only* record (name, sex, counts) — legitimate and complete.
- Meanings/origins are added progressively through the verification workflow; records without verified meanings display "Meaning not yet researched" rather than guessing.
- Optional licensed datasets can be evaluated; check license terms before use.
