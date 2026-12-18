# Nest of Names architecture

Plain-language summary first, details after.

**In one paragraph:** Nest of Names is one TypeScript codebase that builds a real
native iPhone app and a real native Android app (via React Native + Expo).
Screens never talk to data directly; they ask a small "repository" service.
Today that service reads a name list bundled inside the app and saves your
likes on the phone. In Phase 2 we swap it for a Supabase (PostgreSQL) cloud
database without rewriting the screens. The same database will later power a
public website.

## Layers

```
app/                  Screens & navigation (Expo Router). Thin: layout + wiring.
src/features/*        Feature logic & feature-specific UI (discover, builder, explore)
src/components        Reusable design-system components
src/hooks             Data hooks (TanStack Query) — caching, loading & error states
src/services          Integrations behind interfaces (names, analytics, haptics, share)
src/store             Persisted app state (Zustand + AsyncStorage)
src/theme             Colors, type scale, spacing, shadows (light + dark)
src/data              Seed dataset, collections, generated popularity data
supabase/             Database migrations, DB tests, (future) Edge Functions
scripts/              Data import pipelines
tests/                Automated tests (Jest)
```

## Decisions (lightweight ADRs)

| # | Decision | Why | Reversible? |
|---|---|---|---|
| 1 | **Expo SDK 58 / React Native 0.88 / React 19.3**, latest stable at project start (Dec 2026) | Longest support window; Expo Go runs Phase 1 with no native build | Upgrades are routine (`npx expo install --fix`) |
| 2 | **Expo Router, root `app/` folder**, native tabs (`expo-router/native-tabs`) | Real UITabBar / Material bottom navigation, deep links for free (`nestofnames://names/...`) | Yes |
| 3 | **`NameRepository` interface** with a local implementation | Screens don't change when data moves to Supabase; easy to mock in tests | Yes — swap in `src/services/index.ts` |
| 4 | **TanStack Query** for all data reads, even local ones | Loading/error/pagination states already exist when data goes remote | Yes |
| 5 | **Zustand + AsyncStorage** for preferences, swipes, favorites, combos | Tiny, works offline, versioned for migrations; becomes the offline cache in Phase 2 | Yes |
| 6 | **Deterministic, rule-based compatibility scoring** (no AI) | Free, instant, offline, explainable, testable. AI can add to it later | Yes |
| 7 | **Gesture Handler v3 hooks + Reanimated 4** for swiping | Gestures and animation run on the UI thread → smooth 60/120fps on device | Yes |
| 8 | **No account in Phase 1** | Lets people try the app instantly; accounts arrive only for sync/partners | — |
| 9 | **Supabase with row-level security** (schema drafted & tested, not deployed) | Postgres + auth + functions in one low-cost service; security enforced in the database, not just the app | Medium effort to leave |
| 10 | **Partner matches computed in the database** (`partner_matches()`) | A partner can never download the other person's passes — privacy by construction | Yes |
| 11 | **Popularity from official SSA files** via a repeatable script | Public-domain, authoritative; no scraping | Yes |
| 12 | **Analytics facade, no provider yet** | Event list is defined and privacy-checked by types; provider choice deferred (PostHog suggested) | Yes |
| 13 | **Optional accounts by emailed code; cloud off when settings are missing** | Works on web, iPhone and Android with no store-specific sign-in setup; the live site never breaks before the backend exists | Yes (Apple/Google sign-in can be added) |
| 14 | **Three-way merge sync** (`src/features/together/merge.ts`) | The device stays the source the app reads (works offline); changes made on this device win, everything else follows the cloud | Yes |

## Data flow

```
Swipe ─▶ useInteractions.decide() ─▶ AsyncStorage (device)
                                 └▶ (signed in) cloudSync.syncNow() ─▶ name_interactions / favorites tables
Together ─▶ partner_matches() (database function; returns only names both partners liked)
Screen ─▶ useNameSearch() ─▶ nameRepository.search() ─▶ seed data (Phase 1) / Supabase (Phase 2)
Builder ─▶ scoreFullName() / suggestMiddleNames()  (pure functions, offline)
```

## Platform notes

- Phase 1 uses only modules included in **Expo Go**, so it runs on a phone without a custom build.
- RevenueCat, AdMob and push notifications need **development builds** (`eas build --profile development`) — planned for Phase 3; `expo-dev-client` will be added then.
- **Web app (nestofnames.com):** the same code runs in the browser via react-native-web as a single-page app (`npx expo export --platform web` → `dist/`). Web-only pieces:
  - `public/index.html` (page title, description, link-preview tags, manifest and icon links) and the rest of `public/` (manifest, Home Screen icons, `og-image.png`), copied to the site root on export.
  - `app/(tabs)/_layout.web.tsx`: a bottom tab bar with icons (native tabs render on the web as a text-only menu).
  - `WebFrame` keeps the app in a 480px column on wide screens; `usePageTitle` sets the browser tab title per screen.
  - Sharing uses the browser's share sheet where there is one and copies the text and link otherwise (`src/services/share.ts`).
  - `InstallBanner` (Favorites) suggests adding the site to the Home Screen, because saved names live in browser storage.
  - Hosting must serve `index.html` for unknown paths (single-page app fallback) so links like `/name/felicity` open.
- The future SEO website should be a separate project (e.g. Next.js) reading the same Supabase database.
