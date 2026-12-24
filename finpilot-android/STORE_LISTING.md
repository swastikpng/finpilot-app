# FinPilot store listing kit

> Canonical store copy, rewritten on 24 December 2026 for the Uptodown v1.5.1
> resubmission. Paste the **Uptodown resubmission** fields below exactly as
> written. It describes one product only: this Android personal-finance app.

## App identity

- **App name (as shown in the APK):** FinPilot
- **Package:** `com.finpilot.app`
- **Category:** Finance
- **Price:** Free, contains ads (one Google AdMob banner, non-personalized by default)
- **Default language:** English
- **Currency:** Indian rupee (₹) by default; USD, EUR and GBP can be selected in Settings
- **Target audience:** 18+
- **Resubmission build:** versionName `1.5.1`, versionCode `16`, signed release APK
  (release configuration with production AdMob App ID + Banner unit and
  Google/email auth; **not** a debug or test-ads build)

## Uptodown resubmission (v1.5.1)

### Name / title

Keep the existing app name **FinPilot** if the title field cannot be changed.
If Uptodown allows a descriptor, use:

```
FinPilot - Offline Money Manager
```

### Short description (≤80 characters)

```
Offline, encrypted personal finance and budget tracker for Android.
```

### Full description

```
FinPilot is a standalone personal money manager for Android. Use it to record your own income and expenses, plan monthly budgets, keep track of bills, and save toward goals. Your financial records stay in an encrypted vault on your phone.

WHAT YOU CAN DO
• Record income and expenses with categories, wallets, tags, notes, moods and optional receipt photos
• Set monthly category budgets and check your spending with the 50/30/20 rule
• Track recurring bills and subscriptions, search and filter transactions, and export CSV copies
• Create savings goals and use the built-in planning aids: round-up jar, future-self projection and debt-payoff planner
• View charts, a spending calendar, month-over-month comparison, a month-end forecast and simple spending insights
• Use the built-in personal-finance utilities: EMI and SIP calculators, lumpsum and FD estimates, 80C tax and in-hand salary estimates, bill split, fuel cost, discount, unit price, emergency fund, net worth, UPI link helper, subscriptions and currency conversion

PRIVACY AND SECURITY
• The vault is encrypted with AES-256-GCM; the key is derived from your PIN and is never stored
• Day-to-day use works offline. Financial records, budgets and receipt photos are not synced to a cloud account
• Create encrypted local backups with a separate password, or erase all local data from Privacy → Erase everything
• Optional Google or email sign-in is used only to authenticate the account; sign-in is not required and your financial data is never sent to it
• Contains a Google AdMob banner ad served non-personalized by default

GOOD TO KNOW
• FinPilot is an individual personal-finance and budgeting app. It is not a bank, lender, accounting service, investment/insurance advisory service or operating system, and it does not connect to bank accounts.
• A forgotten PIN cannot be recovered; keep an encrypted backup.
• Default currency is Indian rupees (₹); USD, EUR and GBP can be selected in Settings.
```

### What's new / changelog (v1.5.1)

```
Production release build for store distribution: signed release APK, no debug or test ads.
• Updated app information describing FinPilot as an offline, encrypted personal money manager.
• Includes the 1.5.0 update: small-screen layout fixes (320–480 px), no horizontal scrolling, keyboard-aware forms and bottom sheets, 2×2 wallet grid, larger touch targets, theme-matched system bar backgrounds and reduced-motion support.
• All demo code and sample data removed: new vaults start completely empty with guided empty states; existing vault data loads untouched.
• Google sign-in reliably completes even if Android restarts the WebView during sign-in.
```

### Note for the reviewer (use only if a comment / notes field is available)

```
The submitted file is the signed release APK for package com.finpilot.app, versionName 1.5.1, versionCode 16 (higher than the previously submitted 1.5.0 build). It uses the production AdMob IDs and contains no debug/test ad IDs. This listing is exclusively for the Android personal-finance app described above: offline encrypted income/expense tracking, budgets, goals, bills and personal-finance utilities. It is not an operating system, a wealth/insurance advisory service, an AI expense tracker or a loan-calculator product, and it has no connection to any other product using the FinPilot name.
```

### Files to upload

Upload **only** `FinPilot-1.5.1-release.apk` (signed release build):

- Package: `com.finpilot.app` (unchanged)
- versionName: `1.5.1`
- versionCode: `16` (higher than the previously submitted 1.5.0, versionCode 15)
- minSdk 24 · compileSdk/targetSdk 36
- Signing certificate SHA-256:
  `0f3fddac7d3803be1cb93b13165780ca210a6cbd5ee808e6f0c03d7c4fe2bf38`
  (same sideload certificate as earlier builds, so upgrades keep vault data)
- Do **not** upload `FinPilot-1.5.0-debug-testads.apk`, any `*-debug*` file or
  the 1.5.0 release; the old submission was the debug test-ads build.

### Uptodown console steps

1. Sign in at `https://www.uptodown.dev` (Apps menu) and open the rejected
   FinPilot app → **Edit**.
2. Replace the short description and full description with the two fields
   above; replace "What's new" with the v1.5.1 changelog.
3. Save the listing changes.
4. Open the **Files** tab → **+ Add New Version** → upload
   `FinPilot-1.5.1-release.apk` (or attach it to the rejected edit if the form
   asks for an APK there). Wait for Uptodown's scan to show version `1.5.1` /
   versionCode `16` and package `com.finpilot.app`.
5. Submit for review. If there is a message/notes box, paste the reviewer note
   above.

## Play Store fields

### Short description (≤80 characters)

```
Offline, encrypted personal finance and budget tracker for Android.
```

### Full description

Use the same **Full description** block as above. The old "15 India-focused
calculators (PPF, NPS, GST, HRA, gratuity)" text was removed because those
calculators are not in the current app; the list now matches the 15 utilities
in `finpilot-app/js/tools.js`.

## Graphics checklist

- [ ] App icon 512×512 PNG (adaptive icon already in the project)
- [ ] Feature graphic 1024×500
- [ ] Phone screenshots: Home, Transactions, Budgets, Insights, Privacy
- [ ] 7-inch / 10-inch tablet screenshots (optional)

## Declarations

- Ads: yes (one non-personalized banner by default) — see `DATA_SAFETY.md`
- Data safety form: see `DATA_SAFETY.md`
- Privacy policy URL: host `PRIVACY.md`
- Content rating questionnaire: Finance, no user-generated public content
- Target audience: 18+ (not designed for children)
- News app: no · COVID tracing: no · Government app: no

## Release checklist

- [x] Version bumped to `1.5.1` / versionCode `16` for the release build
- [x] Listing copy rewritten to describe only this Android personal-finance app
- [ ] Rebuild via GitHub Actions and attach `FinPilot-1.5.1-release.apk`
- [ ] Upload the **release** APK to Uptodown (never the debug test-ads APK)
- [ ] Optional: create a private upload keystore before publishing on Play;
      current builds use the public sideload key
- [ ] Host the privacy policy and paste the URL in Play Console
- [ ] Complete Data safety, Ads and Content rating forms
- [ ] Optional: regenerate 512×512 icon, 1024×500 feature graphic and phone
      screenshots if Uptodown requests new media

## Historical notes (not for the Uptodown description field)

- v1.5.0 (versionCode 15): mobile responsive layout pass, removal of all demo
  code/sample data, native light/dark backdrop sync. A debug test-ads APK from
  this version was the rejected Uptodown submission.
- Earlier releases: v1.4.7 spacing fine-tune; v1.4.6 compact mobile header +
  docked bottom nav; v1.4.5 bottom nav + drawer; v1.4.3 UI redesign; v1.4.2
  removed Facebook sign-in; v1.2.0 Android 16/edge-to-edge; v1.1.0 initial
  signed release.
