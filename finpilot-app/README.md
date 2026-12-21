# FinPilot — privacy-first money manager

A complete personal-finance app that runs on the device. No account or server is
required, and by default there is no network code path at all. Every amount,
note, budget and receipt photo is stored in an AES-256-GCM vault whose key is
derived from the user's PIN and never saved. An optional Google or email
account (Supabase Auth) can be enabled; it never receives financial data.

> This folder is separate from `daily-life-hub` (LifeFlow). Nothing here changes
> or imports LifeFlow.

## What it does

**Track**
- Income / expense entry with categories, wallets, moods, tags, "planned vs
  impulse" and a 1–5 "was it worth it?" rating
- Receipt photos (resized, re-encoded, EXIF stripped)
- Search, filters, recurring bills, CSV export
- Monthly calendar heatmap and receipt-free month share card

**Understand**
- Health score (0–100) with a breakdown of savings rate, budget use, impulse
  spending, goals and consistency
- Money personality, mood insight, impulse/regret analysis
- Anomaly detection, smart insights, 50/30/20 rule check
- Month-over-month card, safe-to-spend, forecast, round-up jar
- Levels, XP, badges and a daily challenge

**Tools (India-focused)**
- EMI, SIP, FD, RD, PPF, NPS, income tax, GST, HRA, gratuity, leave encashment,
  currency split and more — 15 calculators

**Protection**
- PIN lock (4 or 6 digits) with auto-lock and lock-on-leave
- AES-256-GCM vault, PBKDF2-SHA256 (210,000 rounds), random 16-byte salt
- Brute-force cooldown: 5 wrong tries → 30 s, doubling to 5 min
- Encrypted backups (`.fpvault`) with a separate password, min 8 characters
- In-app data wipe, receipt-photo removal, plaintext CSV behind a warning
- All user text escaped before rendering; imported files are strictly sanitized
- Optional Google or email account (Supabase Auth): Google uses OAuth 2.0 +
  PKCE in the system browser (Chrome Custom Tab, deep link back); email sends
  only email/password. The refresh token lives inside the encrypted vault, and
  backups strip it

Full threat model, limits and Android hardening: see [SECURITY.md](SECURITY.md).

## Files

```
index.html            app shell (multi-file build)
styles.css            all styles
js/core.js            state, escaping, navigation, number helpers
js/render.js          pages: home, transactions, budgets, goals
js/tools.js           15 calculators
js/insights.js        charts, personality, anomaly detection, share card
js/actions.js         add/edit/delete, dialogs, CSV, recurring bills
js/secure.js          encryption vault, PIN KDF, sanitizer, wipe
js/auth.js            optional Google + email sign-in (Supabase Auth REST + PKCE)
js/boot.js            lock screen, auto-lock, privacy page, backups
build-preview.cjs     inlines everything into finpilot-preview.html
finpilot-preview.html single-file build (for previews / quick sharing)
SECURITY.md           data-safety notes and Android wrapper hardening
```

## Run it

- Open `index.html` from this folder (keep `styles.css` and `js/` next to it), or
- Open `finpilot-preview.html` — one self-contained file, works offline.

First launch shows the welcome/login screen: **Continue with Google**,
**Continue with email** (both optional, Android app or an https page) or
**Use without account**. Either way the next step creates
the PIN that encrypts the local vault. "Use demo PIN 1234" creates a demo vault;
change it in **Privacy → Change PIN**. On the setup screen you can switch to a
6-digit PIN. Later launches open straight on the PIN lock screen.

After editing `index.html`, `styles.css` or `js/*.js`, rebuild the single file:

```bash
node build-preview.cjs
```

## Sign-in: Google + email (optional)

FinPilot ships with a shared Supabase project, so **Continue with Google** /
**Continue with email** on the welcome screen and **More → Account → Sign in**
(Google or email) need no app-side setup. Sign-in is always optional; **Use
without account** keeps the app local-only, and **Account settings → Turn off
account sign-in** removes the network path entirely. Facebook sign-in was
removed in 1.4.2.

**Google (OAuth 2.0 Authorization Code + PKCE)**

- The app generates a PKCE verifier in memory (never stored in the vault or
  localStorage) and opens Supabase's `/auth/v1/authorize?provider=google…` URL
  in the system browser — Chrome Custom Tabs on Android — because Google blocks
  OAuth inside embedded WebViews.
- Supabase redirects back to `finpilot://auth-callback?code=…`; Android delivers
  that deep link to `MainActivity`, which passes it to the web app. The app
  exchanges the code at `POST /auth/v1/token?grant_type=pkce` with the verifier
  and stores only the resulting refresh token inside the encrypted vault.
- No Google client secret or extra Google SDK is shipped in the app.
- Shared-project status (checked 2026-12-20): Google is **enabled** in
  Supabase, the Site URL is set to `https://jqouhdxnnnlcbhjictcg.supabase.co`
  and `finpilot://auth-callback` is in **Authentication → URL Configuration →
  Redirect URLs**. The owner confirmed **Google sign-in works on a real Android
  device** (welcome screen → browser → consent → back to app). If the provider
  is ever disabled, tapping the button shows a clear in-app message instead of
  opening a broken page.

Project-owner checklist for Google sign-in (one time):

1. **Google Cloud Console → APIs & Services → OAuth consent screen**: configure
   an External app (app name, support email, developer email). Basic scopes
   `openid`, `email`, `profile` are enough. While the app is in *Testing*, add
   the Google accounts that may sign in as test users.
2. **Google Cloud Console → Credentials → Create credentials → OAuth client ID
   → Web application**: add the Authorized redirect URI shown in Supabase's
   Google provider panel, i.e. `https://<project-ref>.supabase.co/auth/v1/callback`
   (for the shared project: `https://jqouhdxnnnlcbhjictcg.supabase.co/auth/v1/callback`).
3. **Supabase → Authentication → Providers → Google**: enable it and paste the
   Google Client ID + Client Secret from step 2.
4. **Supabase → Authentication → URL Configuration**: set **Site URL** to
   `https://jqouhdxnnnlcbhjictcg.supabase.co` (the `.com` typo caused a
   localhost redirect) and add `finpilot://auth-callback` to **Redirect URLs**
   (needed for the Android app). Also add your hosted https page URL if you use
   the web browser fallback. Without this, Supabase ignores the app's
   `redirect_to` and the browser never returns to FinPilot.
5. Test **Continue with Google** on a real device: welcome screen → browser →
   consent → returns to app → signed-in email shown → create PIN → More →
   Account.

**Email (optional)**

Create an account with an email + password (8–72 chars) and sign in from the
welcome screen's **Continue with email** form or later from **More → Account**.
No database table is needed; only the publishable/anon key is used.

`js/auth.js` holds the fixed server values in `AUTH_DEFAULTS`. Both are public
(publishable/anon keys are designed to ship inside clients). The auth server
is built into the app; Server settings only lets you turn account sign-in off
or back on (no custom Supabase project option).

Email checklist for the project owner:

1. **Authentication → Providers → Email**: turn **Confirm email** off for
   instant sign-up. If it stays on (the shared project currently has
   `mailer_autoconfirm = false`), the confirmation link redirects to the Site
   URL (a web page), not back into the app, and Supabase's free built-in
   mailer is rate-limited. The welcome screen tells the user to confirm their
   email and then sign in once confirmation is on.
2. **Authentication → URL Configuration**: set a real Site URL anyway if you
   keep reset emails on. Password reset links cannot open the WebView, so the
   in-app **Change password** button is the reliable path.
3. Add custom SMTP (Resend, Brevo, …) before publishing if you want reset
   emails to reach arbitrary addresses.

What the auth servers see: your email address, name/avatar URL from Google if
you use Google sign-in, normal request metadata, and (for email sign-up) a
password hash. What they never see: transactions, notes, balances, budgets,
goals, receipts or the vault. The session's refresh token is stored inside the
encrypted vault, not in plaintext storage, and encrypted backups strip it.
Google-only accounts do not show password controls.

No database table is needed for login. Only the built-in publishable key is
ever used; custom server URLs/keys cannot be entered in the app.

If you do not want any network path, skip this section and choose **Use without
account**; the app stays fully local and makes zero sign-in requests.

## Android

The Play build wraps this web app in a native WebView with:
`allowBackup=false`, `FLAG_SECURE`, file access disabled, a strict CSP served
through `WebViewAssetLoader`, and an optional AdMob banner below the web view.

The checked-in Android assets use `connect-src https://*.supabase.co` so
Google/email sign-in works. For a no-account build, re-sync without
that env var:

```bash
cd ../finpilot-android
node sync-web.cjs                                   # connect-src 'none'
FINPILOT_AUTH_ORIGIN="https://*.supabase.co" node sync-web.cjs   # account build
```

Important: the app itself makes **zero** network calls by default. Ads and the
optional account are the only network features, and no financial value is ever
passed to either. See SECURITY.md §3 and §4 for the exact manifest, Kotlin
settings and the private-vs-ads build trade-off.

## Honest limits

A PIN is not a bank vault. If the vault file leaks, 4 digits fall in seconds and
6 digits in minutes-to-hours on a GPU. That is why 6 digits is offered, backups
require 8+ characters, and the whole vault is never written in plaintext. A
rooted phone or spyware with screen access is outside what any local app can fix.

## Release 1.4.7 (Android)

The Android package is built from this web app. The wrapper targets API 36,
uses R8 + resource shrinking, ships a Google UMP consent flow, the
welcome/login screen, Google/email sign-in (Custom Tabs +
`finpilot://auth-callback` deep link), and produces a signed release APK and
AAB from CI. 1.4.7 is a spacing-only fine-tune of the 1.4.6 standard mobile
layout:

- **Header slightly higher**: top app bar padding trimmed to 4/6 px (+ safe
  area), controls 40 px, logo 30 px, title 17 px — total height 51 px on a
  392 px viewport (was 57 px) with the same hamburger, ₹ logo, single-line
  "FinPilot" title and round ghost lock/theme buttons.
- **Navigation tabs slightly lower**: the same full-width docked bottom bar
  (64 px + safe area, top divider, no floating gap) with the tab icon+label
  group shifted 3 px lower inside the bar (`padding: 9px 2px 3px`); equal tab
  widths, raised centre **+**, sliding active pill and 88 px content
  clearance unchanged. Together with the shorter header this leaves more
  vertical room between the header and the tabs.
- **Unchanged**: colours, fonts, icons, section layouts, navigation behaviour,
  authentication (including 1.4.6's short-lived PKCE verifier copy that keeps
  Google sign-in working across WebView restarts), encrypted vault, AdMob and
  all ids/hooks.
- Keeps the slide-out drawer with all 8 sections and Light / Dark switch,
  More page Explore shortcuts, scroll-to-top page changes, stable chart
  heights, login-first fresh installs and PIN lock for existing vaults.
  Server settings still has no custom Supabase project option.

See:

- `AUDIT.md` — bugs found/fixed, security review, test report, honest score
- `TERMS.md` — terms and conditions draft
- `../finpilot-android/DATA_SAFETY.md` — Play Console data-safety answers
- `../finpilot-android/STORE_LISTING.md` — store listing kit
