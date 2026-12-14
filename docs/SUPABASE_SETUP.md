# Turning on accounts and partner matching

The app is built so that accounts are **off until these steps are done**. Until
then the website and apps work exactly as before (everything on the device, no
sign-in), so this code is safe to merge first.

Sign-in is by **emailed code** (no passwords, no Google/Apple buttons), which
works the same on the web, iPhone and Android and needs no extra app-store setup.

You need about 30–45 minutes. Do the steps in order.

## 1. Create the Supabase project
1. Sign in at supabase.com and create a new project on the **Free** plan.
2. Name it `nest-of-names`, pick the region closest to most users (for example a US region), and save the database
   password in your password manager. The app never needs it.

## 2. Create the database tables
1. In the project, open **SQL Editor → New query**.
2. Paste the whole of `supabase/migrations/20261209000000_initial_schema.sql`, then press **Run**.
3. Open another new query, paste the whole of `supabase/migrations/20261214000000_accounts_and_partners.sql`, and press
   **Run**.
4. Both should finish with "Success. No rows returned".

## 3. Set up the sign-in email
Supabase's built-in email only reaches the project's own team members and sends just a few emails an hour, so real
users need your own email service.

1. Create an account with an email-sending service (for example Resend, Postmark or Amazon SES) and verify the
   `nestofnames.com` domain there. That adds a few DNS records at Namecheap.
2. In Supabase open **Authentication → Emails → SMTP Settings**, turn on custom SMTP and enter the service's SMTP host,
   port, user name and password. Sender: `hello@nestofnames.com`, sender name: `Nest of Names`.
3. In **Authentication → Rate Limits**, raise "emails sent per hour" (for example to 100).
4. In **Authentication → Emails → Templates**, change **both** the *Magic Link* and the *Confirm signup* templates so
   they send a code (the app asks for the code; it doesn't use links). Use:
   - Subject: `Your Nest of Names code`
   - Body:
     ```html
     <h2>Your Nest of Names code</h2>
     <p>Enter this code in the app to sign in:</p>
     <p style="font-size:28px;letter-spacing:4px"><strong>{{ .Token }}</strong></p>
     <p>The code expires in one hour. If you didn't ask for it, you can ignore this email.</p>
     ```
5. In **Authentication → Sign In / Providers → Email**, make sure Email is enabled.
6. In **Authentication → URL Configuration**, set the Site URL to `https://nestofnames.com`.

## 4. Copy the two public settings
In **Project Settings → API Keys** (or **Data API**), copy:
- the **Project URL** (looks like `https://abcd1234.supabase.co`)
- the **anon** / **publishable** key (it is designed to be public; never copy the `service_role` or secret key anywhere)

## 5. Turn it on for nestofnames.com
1. On GitHub open the repository → **Settings → Secrets and variables → Actions → Variables → New repository variable**.
2. Add `EXPO_PUBLIC_SUPABASE_URL` with the Project URL.
3. Add `EXPO_PUBLIC_SUPABASE_ANON_KEY` with the anon / publishable key.
4. Open **Actions → Deploy web → Run workflow** (or merge any change to main). When it finishes, the site shows sign-in
   in Profile and Together.

## 6. Turn it on for the iPhone and Android apps
- For store builds, add the same two values as EAS environment variables for the `production` environment (expo.dev →
  your project → **Environment variables**, visibility "Plain text"), then build.
- For testing in Expo Go on your computer, copy `.env.example` to `.env` and fill in the two values.

## 7. Quick test (two people or two browsers)
1. Person A: Together → **Sign in to start**, enter an email, type the emailed code.
2. Person A: Profile → add a first name. Together → **Share invite**.
3. Person B opens the link (or types the code in Together), signs in, and connects.
4. Both like the same name in Discover. Pull down on Together: it appears as a match.
5. In Account, **Delete my account** removes that person's online data and the connection.

## Before the store launch
- The privacy policy and the App Store / Google Play privacy answers need to say that an email address is collected
  for the optional account, and that likes and favorites are stored with it.
- App Store review needs a test account. Make one with an email you control and give the reviewer the steps to get a
  code, or note in the review notes that sign-in is optional.
