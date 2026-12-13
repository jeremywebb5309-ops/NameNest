# Name data: sources and verification

## Rules
1. **Never fabricate** meanings, origins, pronunciations, historical notes or popularity numbers.
2. **Never copy** descriptions from Nameberry, Behind the Name, BabyCenter or other proprietary sites. Facts (an etymology) are not copyrightable; their prose is.
3. Every record carries a `verification` status and `sources`.
4. Uncertain origins are marked `disputed` with a `disputeNote` that users see.
5. Meaning-based collections ("names that mean joy") exclude disputed meanings.

## Current dataset (Phase 1)
- 958 names: 431 girls, 461 boys, 66 gender-neutral.
- `src/data/names.seed.ts` — the original 217-name starter set, and the code that turns rows into records.
- `src/data/names.popular.girls.ts`, `names.popular.boys.ts`, `names.popular.neutral.ts` — 741 popular US names added in December 2026. They were picked from common recent US usage; their ranks are not stored and come only from the SSA import below. Where an etymology is unclear, the meaning describes what the name is named for (a place, a family name, a plant) rather than guessing.
- Shared row format: `src/data/nameRows.ts`.
- Written by the Nest of Names team from widely documented etymologies.
- **Verification status (December 13, 2026):** all 958 names have been checked against Wikipedia or Wiktionary. 623 are `verified`, 116 are `disputed` with the page cited, and 14 more stay `disputed` with their existing caveat because no page gave an etymology. 205 stay `needs_review` because no page gave an etymology or the page only partly supported the entry; they are listed in docs/NAMES_NEEDING_SOURCES.md.
- Checked pages are listed in `src/data/nameSources.ts`. A listed name shows the page as its source (CC BY-SA 4.0) and is `verified` unless its row has a dispute note.
- Biblical references cite chapters of the King James Version (public domain).
- Automated checks (`tests/seedData.test.ts`): unique IDs, each spelling listed once, valid styles, disputed records explain themselves, biblical names cite a verse, syllable counts sanity-checked.

## Popularity (United States)
- Source: Social Security Administration national baby-name data, https://www.ssa.gov/oact/babynames/limits.html — a US Government work (public domain).
- Import: download `names.zip`, unzip, then `npm run data:import-ssa -- /path/to/unzipped/folder`.
- Output: `src/data/popularity.generated.json` (rank, births, peak year, 5-year series per name in every `src/data/names.*.ts` file). Ranks beyond 1,000 are shown as "outside the top 1,000", matching SSA's published lists.
- **Status: not yet imported.** The development container's network could not reach ssa.gov. The app handles missing data gracefully ("popularity data coming soon").
- Attribution to display in-app and on the website: "Popularity data: U.S. Social Security Administration."

## Verification workflow (before launch)
1. For each record, confirm meaning and origin in at least one citable reference:
   - Wiktionary etymology sections (CC BY-SA 4.0 — facts may be used; if quoting text, attribute and share-alike)
   - Public-domain lexicons (e.g. Strong's Concordance, 1890) for Hebrew/Greek biblical names
   - Academic dictionaries of given names (cite; do not copy prose)
   - Wikipedia given-name articles (CC BY-SA 4.0), used where Wiktionary has no given-name etymology
2. Add the page to `CHECKED_PAGES` in `src/data/nameSources.ts` (the record then cites it and becomes `verified`), after fixing the row so it says only what the page supports, in our own words.
3. If sources disagree, set `disputed` and write a neutral `disputeNote`.
4. Pronunciations: only add when unambiguous; prefer simple respellings.

## Expanding to tens of thousands of names (Phase 2)
- Import every name from SSA files as a *popularity-only* record (name, sex, counts) — legitimate and complete.
- Meanings/origins are added progressively through the verification workflow; records without verified meanings display "Meaning not yet researched" rather than guessing.
- Optional licensed datasets can be evaluated; check license terms before use.
