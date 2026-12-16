# FinPilot — privacy-first money manager

A complete personal-finance app that runs on the device. No account or server is
required, and by default there is no network code path at all. Every amount,
note, budget and receipt photo is stored in an AES-256-GCM vault whose key is
derived from the user's PIN and never saved. An optional email account (Supabase
Auth) can be enabled; it never receives financial data.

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
- Optional email account (Supabase Auth): only email/password leaves the device;
  the refresh token lives inside the encrypted vault, and backups strip it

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
js/auth.js            optional email login (Supabase Auth REST)
js/boot.js            lock screen, auto-lock, privacy page, backups
build-preview.cjs     inlines everything into finpilot-preview.html
finpilot-preview.html single-file build (for previews / quick sharing)
SECURITY.md           data-safety notes and Android wrapper hardening
```

## Run it

- Open `index.html` from this folder (keep `styles.css` and `js/` next to it), or
- Open `finpilot-preview.html` — one self-contained file, works offline.

First launch asks for a PIN. "Use demo PIN 1234" creates a demo vault; change it
in **Privacy → Change PIN**. On the setup screen you can switch to a 6-digit PIN.

After editing `index.html`, `styles.css` or `js/*.js`, rebuild the single file:

```bash
node build-preview.cjs
```

## Email login (optional)

FinPilot ships with a shared Supabase project, so **More → Account → Sign in**
works immediately: create an account with an email + password (8–72 chars) and
sign in. No server setup is needed.

`js/auth.js` holds the defaults in `AUTH_DEFAULTS`. Both values are public
(publishable/anon keys are designed to ship inside clients). To use your own
project, open **Server settings → Use my own Supabase project**; FinPilot
rejects `service_role`/secret keys. To make the app strictly local-only, choose
**Turn off email login** — no request is made again until you turn it back on.

Production checklist for the project owner:

1. **Authentication → Providers → Email**: turn **Confirm email** off for
   instant sign-up. If it stays on, the confirmation link redirects to the
   Site URL (a web page), not back into the app, and Supabase's free built-in
   mailer is rate-limited.
2. **Authentication → URL Configuration**: set a real Site URL anyway if you
   keep reset emails on. Password reset links cannot open the WebView, so the
   in-app **Change password** button is the reliable path.
3. Add custom SMTP (Resend, Brevo, …) before publishing if you want reset
   emails to reach arbitrary addresses.

What the server sees: the email address, the password at sign-up/sign-in, and
normal request metadata. What it never sees: transactions, notes, balances,
budgets, goals, receipts or the vault. The session's refresh token is stored
inside the encrypted vault, not in plaintext storage, and encrypted backups
strip it.

No database table is needed for login. Anon key only — **never** paste the
`service_role` key into an app; FinPilot rejects it.

If you do not want any network path, skip this section: the app stays fully
local and makes zero requests.

## Android

The Play build wraps this web app in a native WebView with:
`allowBackup=false`, `FLAG_SECURE`, file access disabled, a strict CSP served
through `WebViewAssetLoader`, and an optional AdMob banner below the web view.

The checked-in Android assets use `connect-src https://*.supabase.co` so email
login works. For a no-account build, re-sync without that env var:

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

## Release 1.1.0 (Android)

The Android package is now built from this web app. The wrapper targets API 35,
uses R8 + resource shrinking, ships a Google UMP consent flow, and produces a
signed release APK and AAB from CI. See:

- `AUDIT.md` — bugs found/fixed, security review, test report, honest score
- `TERMS.md` — terms and conditions draft
- `../finpilot-android/DATA_SAFETY.md` — Play Console data-safety answers
- `../finpilot-android/STORE_LISTING.md` — store listing kit
