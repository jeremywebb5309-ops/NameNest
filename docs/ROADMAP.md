# Nest of Names roadmap

Legend: ✅ done · 🟡 prepared (designed/tested, not active) · ⬜ not started

## Phase 1 — Functional mobile MVP ✅ (pending your on-device test)
- ✅ Expo SDK 58 + TypeScript + Expo Router project, Git repository
- ✅ Design system (palette, Playfair Display + Inter, spacing, cards, light/dark)
- ✅ Native bottom tabs: Discover · Explore · Builder · Favorites · Together; Profile modal
- ✅ Onboarding (10 optional questions, skippable, stored on device)
- ✅ Seed database: 958 names (217 starter + 741 popular US names) with meanings, origins, styles, nicknames, biblical notes, dispute flags
- ✅ Swipe discovery with like / pass / save / undo / details / share / middle-name shortcut, haptics, button alternatives
- ✅ Search + filters (gender, style, origin, syllables, length, first/last letter, biblical, popularity*) + 13 curated collections
- ✅ Name detail profiles with sources and verification status
- ✅ Favorites (ranked, shortlist, share), liked names, saved combinations
- ✅ Name Builder: compatibility score 0–100 with explanations, middle-name suggestions, sibling checks, save combos
- ✅ Local persistence (versioned), loading / empty / error states
- ✅ 36 automated tests, TypeScript strict, ESLint clean, iOS + Android bundles build
- 🟡 SSA popularity import script (tested on sample files; real data not yet imported)
- ⬜ **You: test on a physical iPhone and Android phone** (see README)

## Web launch (soft launch Dec 18, public Dec 22, 2026)
- ✅ Phone-width column on desktop, bottom tab bar with icons, per-screen browser tab titles
- ✅ Copy-link fallback where the browser has no share sheet
- ✅ Add to Home Screen: web manifest, icons, iPhone meta tags, install suggestion on Favorites
- ✅ Page description and link-preview tags (`public/index.html`, `public/og-image.png`)
- 🟡 Web icon and preview image use a simple "N" stand-in mark until the real icon is designed
- ⬜ Static hosting at nestofnames.com (with single-page app fallback)

## Phase 2 — Connected application
- ✅ Supabase schema with row-level security, partner invites/matches functions (tested locally)
- ✅ Second migration: personal rows no longer need the cloud names table, partner first name, invite reuse, in-app account deletion (tested locally)
- ✅ Sign in by emailed code (Supabase Auth), optional; app works fully without it and with no cloud settings
- ✅ Offline-first sync of likes, passes, favorites and shortlist (three-way merge, tested)
- ✅ Partner invites (code + link `nestofnames.com/join/CODE`), mutual matches with celebration, disconnect
- ✅ In-app account deletion
- ⬜ **You: create the Supabase project and turn it on** (see [SUPABASE_SETUP.md](SUPABASE_SETUP.md))
- ⬜ Sync saved combinations; shared shortlist between partners; data export
- ⬜ Sign in with Apple / Google (optional extra)
- ⬜ Import SSA data into `name_popularity`; `SupabaseNameRepository` for the future website
- ⬜ Begin meaning/origin verification pass

## Phase 3 — Monetisation & intelligence
- ⬜ Development builds (`expo-dev-client`)
- ⬜ RevenueCat (one-time $14.99 premium, restore purchases, server-side entitlements)
- ⬜ AI naming assistant via Supabase Edge Function (rate limits, caching, validation)
- ⬜ Analytics provider (PostHog suggested) behind the existing event facade
- ⬜ AdMob integration behind a feature flag (off), consent/ATT flows

## Phase 4 — Production launch
- ⬜ App icon, splash, store screenshots · privacy policy & terms · store privacy labels
- ⬜ Accessibility audit (VoiceOver/TalkBack), performance pass, security review
- ⬜ TestFlight + Google Play internal testing

## Phase 5 — Growth
- ⬜ SEO website (/names/felicity, /biblical-girl-names, …) on the shared database
- ⬜ Referrals, social sharing cards, international data

## Technical debt / open issues
- Name meanings are unverified drafts (see DATA_SOURCES.md).
- Popularity filter and "Outside the top 1,000" collection are inactive until SSA data is imported.
- Favorites reordering uses up/down arrows; drag-to-reorder would feel nicer.
- Discovery loads the whole local list (fine for about 1,000 names); Phase 2 must page from the server.
- Placeholder app icon/splash from the Expo template.
- Bundle ID and Android package are `com.nestofnames.app` (not yet registered in either store); a trademark check on the name is still to do.
