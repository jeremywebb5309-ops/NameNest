# Nest of Names

*Find a name you'll love for a lifetime.*

Nest of Names helps expecting parents discover, personalise, compare and agree on a
baby name. It is a native iOS and Android app built with React Native and Expo.

> The web app is published to nestofnames.com from `main` (see [Web hosting](#web-hosting)). A trademark check on the name is still to do before the store launch.

## Status

**Phase 1 (functional mobile MVP) — complete; awaiting your physical-device test.**
Everything runs on the phone with no account and no servers. See
[`docs/ROADMAP.md`](docs/ROADMAP.md) for what's next.

| Area | State |
|---|---|
| Discover (swipe), Explore (search/filters/collections), Name Builder, Favorites | Working, data stored on device |
| Accounts, sync, Together (partner matching) | Built; **off until the Supabase project is set up** ([steps](docs/SUPABASE_SETUP.md)) |
| Popularity rankings | Import script ready; **official data not imported yet** |
| Name meanings | 958 editorial drafts, **pending source verification** |
| Purchases, AI, ads | Not active |

## Run it on your phone (no Mac or Android Studio needed)

You need a computer with **Node.js 20 or newer** and your phone on the **same Wi-Fi**.

1. Install the free **Expo Go** app:
   [iPhone (App Store)](https://apps.apple.com/app/expo-go/id982107779) ·
   [Android (Google Play)](https://play.google.com/store/apps/details?id=host.exp.exponent)
2. On your computer:
   ```bash
   git clone <this repository> namenest   # or copy the folder
   cd namenest
   npm install
   npm start
   ```
3. A QR code appears in the terminal.
   - **iPhone:** open the Camera app, point it at the QR code, tap the banner.
   - **Android:** open Expo Go and tap **Scan QR code**.
4. If the phone can't connect (office/hotel Wi-Fi often blocks it), stop the
   server and run `npx expo start --tunnel` instead.
5. If Expo Go says the project's SDK isn't supported, update Expo Go from the store
   (this project uses **Expo SDK 58**).

### What to try
- Answer or skip onboarding (try last name "Webb", sibling "Josiah").
- **Discover:** swipe right/left, use the ✓ / ✕ buttons, tap ♥ to save, ↶ to undo, ⓘ for details. You should feel a light vibration on each action.
- **Builder:** enter "Felicity" + "Webb"; tap a suggestion to see why it scored that way; ♥ to save it.
- **Explore:** search "light", open "Names that mean joy", try Filters.
- **Favorites:** reorder saved names with the arrows, ★ a shortlist, share it.
- Switch your phone to **dark mode** and increase **text size** in system settings — the app should adapt.
- Close the app completely and reopen — your likes and favorites should still be there.

## Developer commands

```bash
npm start              # dev server (Expo Go / dev builds)
npm run check          # TypeScript + lint + tests — run before every commit
npm run typecheck
npm run lint
npm test
npm run data:import-ssa -- ~/Downloads/names   # import official SSA popularity data
```

Database tests (requires PostgreSQL): see [`supabase/tests/README.md`](supabase/tests/README.md).

## Project structure

```
app/                     Screens & navigation (Expo Router)
  (tabs)/                Discover · Explore · Builder · Favorites · Together
  name/[id].tsx          Name profile          collection/[slug].tsx  Curated collection
  onboarding.tsx         First-run questions    profile.tsx            Settings (modal)
src/components/          Design-system components (Button, Chip, Card, states…)
src/features/            discover/ (swipe deck, ranking) · builder/ (compatibility engine) · explore/
src/services/            NameRepository, analytics, haptics, share
src/store/               Persisted state: preferences, interactions
src/theme/               Colors (light/dark), type scale, spacing
src/data/                Seed names, collections, generated popularity
supabase/migrations/     Database schema with row-level security (run in Supabase, see docs/SUPABASE_SETUP.md)
supabase/tests/          Database security tests
scripts/                 Data import pipeline (SSA)
tests/                   Jest tests
docs/                    Architecture, data sources, roadmap, phase reports
```

## Documentation
- [Architecture & decisions](docs/ARCHITECTURE.md)
- [Name data sources & verification](docs/DATA_SOURCES.md)
- [Roadmap & technical debt](docs/ROADMAP.md)
- [Phase 1 report](docs/PHASE1_REPORT.md)
- [Turning on accounts and partner matching](docs/SUPABASE_SETUP.md)

## Configuration
Accounts and partner matching turn on when the two public Supabase settings are
present (`.env` locally, GitHub Actions variables for the website, EAS environment
variables for store builds). See [docs/SUPABASE_SETUP.md](docs/SUPABASE_SETUP.md).
Never put secret keys in the app — server secrets live in Supabase Edge Function secrets.

## Licenses
- Fonts: Playfair Display and Inter — SIL Open Font License 1.1 (free for commercial use).
- Popularity data (once imported): U.S. Social Security Administration, public domain.

## Web hosting

The web app is a single-page app hosted on GitHub Pages at https://nestofnames.com.
`.github/workflows/deploy-web.yml` runs `npm run check` and `npx expo export -p web` on every
pull request, and on every push to `main` it also publishes `dist/` to Pages. `404.html` is a
copy of `index.html`, so links like `/name/olivia` open the app directly.

One-time setup: repository **Settings > Pages** source set to **GitHub Actions**, custom domain
`nestofnames.com`, **Enforce HTTPS** on; DNS at the registrar has the four GitHub Pages `A`
records (and `AAAA` records) on the apex and a `www` `CNAME` to `jeremywebb5309-ops.github.io`.
