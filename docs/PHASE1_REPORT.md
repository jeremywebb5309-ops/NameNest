# Phase 1 report — Functional mobile MVP

Date: 9 December 2026

## What was completed
- **Project foundation:** Expo SDK 58, React Native 0.88, React 19.3, TypeScript (strict), Expo Router, Git. All native libraries pinned to the versions Expo certifies for SDK 58.
- **Design system:** ivory/sage/olive/taupe/terracotta palette with accessible text contrast, Playfair Display + Inter (open-licensed), rounded cards, soft shadows, 48pt touch targets, full **dark mode**, respects system **text size** (capped so layouts don't break).
- **Navigation:** native bottom tabs (Discover, Explore, Builder, Favorites, Together) + Profile modal; deep-link scheme `nestofnames://`.
- **Onboarding:** 10 optional questions (name, baby gender, last name, siblings, styles, origins, meanings, popularity, length, partner). "Skip this question" and "Skip to names" on every step. Stored only on the device.
- **Name database:** 217 names. Every record has meaning, origin, styles, syllables, nicknames, variants; biblical names cite a KJV chapter; 30+ names with genuinely uncertain origins are flagged "disputed" and explain why. **Nothing is marked verified** — all meanings are editorial drafts awaiting source checks (see `DATA_SOURCES.md`).
- **Discover:** swipeable cards (gestures run on the phone's UI thread for smoothness), like/pass/save/undo/details/share buttons as alternatives, "LOVE IT / NOT FOR US" stamps, haptic feedback, deck ordered by onboarding preferences, never suggests a sibling's name, passed names stay hidden until reset.
- **Explore:** instant search by name, nickname, variant or meaning word; filters for gender, style, origin, syllables, length, first/last letter, biblical; 13 curated collections; paginated results.
- **Name profiles:** meaning, origin, context, nicknames, variants, styles, sources and verification status; save/like/middle-name shortcuts; share.
- **Name Builder:** score 0–100 with plain-English reasons (syllable rhythm, repeated endings, sounds running together, alliteration, awkward initials, style match, nickname clashes, sibling compatibility); middle-name suggestions with style filters and "More"; optional second middle name; save combinations. Clearly labelled as subjective.
- **Favorites:** ranked saved names (up/down), shortlist stars, share shortlist, liked names, saved combinations sorted by score.
- **States:** loading, empty and error states on every data screen.
- **Persistence:** versioned on-device storage for preferences, swipes, favorites, shortlist and combinations; "Erase all my data" in Profile.
- **Phase 2/3 groundwork (inactive):** Supabase schema with row-level security, partner invite/accept/disconnect/match functions, entitlements/purchases/AI-usage tables; SSA popularity import pipeline; analytics event facade with privacy-safe event types.

## How it was verified
| Check | Result |
|---|---|
| TypeScript (strict) | ✅ no errors |
| ESLint (Expo config) | ✅ no warnings |
| Jest — 36 tests: scoring, suggestions, search/filters, ranking, undo/favorites, dataset integrity, SSA import | ✅ all pass |
| iOS + Android production bundles (`expo export`) | ✅ build |
| Database: migration + security tests on PostgreSQL 16 (partners can't see each other's passes, strangers see nothing, users can't grant themselves premium, account deletion cascades) | ✅ pass; also confirmed tests **fail** if a privacy rule is broken |
| Click-through in a phone-sized browser (onboarding → swipe by drag and button → undo → save → details → builder → explore → collections → favorites → dark mode) | ✅ no runtime errors |
| expo-doctor | 18/20 pass; 2 checks need Expo's servers, unreachable from the build container |
| **Physical iPhone / Android** | ⚠️ **Not yet — needs you** (see README "Run it on your phone") |

## Known limitations
- **Not yet tested on a real phone.** Swipe feel, haptics and the native tab bar can only be confirmed on a device.
- **Popularity data not imported.** ssa.gov was blocked from the build environment. Run `npm run data:import-ssa` on your computer (2 minutes) — or ask me to do it in a session with network access to ssa.gov.
- Name meanings/origins are unverified drafts.
- 217 names is a starter set; Discover runs out after ~217 swipes (an empty state offers to bring back passed names).
- Together tab is informational until accounts exist.
- Template app icon and splash image are placeholders.

## Outstanding bugs
- None known. Fixed during this phase: "Hannah Anna"-style sound clashes were missed (silent final "h"); middle-name ties were sorted alphabetically; nested buttons in list rows (accessibility).

## External accounts needed (when you're ready — none needed to test Phase 1)
| Account | When | Cost (approx., verify current pricing) |
|---|---|---|
| Expo (EAS) | To make installable builds / store submissions | Free tier available; paid plans for more builds |
| Apple Developer Program | TestFlight & App Store | $99 / year |
| Google Play Console | Play Store | $25 one-time |
| Supabase | Phase 2 (accounts, sync, partners) | Free tier to start; Pro ≈ $25 / month at scale |
| RevenueCat | Phase 3 purchases | Free until meaningful revenue, then a small % |
| OpenAI (or another AI provider) | Phase 3 assistant | Pay per use; capped by our limits |
| Google AdMob | Later, optional | Free (revenue share) |
| Domain name | Website / legal pages | ≈ $10–20 / year |

## Estimated ongoing costs today
**$0.** Phase 1 uses no paid services and no servers.

## Recommended next tasks
1. **You:** run the app on your iPhone and an Android phone; note anything that feels off.
2. Import SSA popularity data (enables rankings, the popularity filter and "Outside the top 1,000").
3. Start the meaning/origin verification pass on the 217 names.
4. Phase 2: create a free Supabase project, apply the migration, add Sign in with Apple/Google, sync favorites, then partner invites and matching.
5. Commission a real app icon and splash screen; check trademark for the final name (domain nestofnames.com is secured).

## Files
New project; all files are new. Key ones:
- Screens: `app/_layout.tsx`, `app/(tabs)/{_layout,index,explore,builder,favorites,together}.tsx`, `app/name/[id].tsx`, `app/collection/[slug].tsx`, `app/onboarding.tsx`, `app/profile.tsx`, `app/+not-found.tsx`
- Logic: `src/features/builder/compatibility.ts`, `src/features/discover/{SwipeDeck,NameCard,ranking}.tsx/ts`, `src/services/nameRepository.ts`, `src/store/{preferences,interactions}.ts`
- Data: `src/data/names.seed.ts`, `src/data/collections.ts`, `scripts/{ssa-core.ts,import-ssa.mts}`
- Database: `supabase/migrations/20261209000000_initial_schema.sql`, `supabase/tests/*`
- Config & docs: `app.json`, `eas.json`, `.env.example`, `README.md`, `docs/*`
