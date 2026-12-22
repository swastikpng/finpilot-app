# Play Store listing kit (draft)

## App identity

- **Name:** FinPilot — Money Manager
- **Package:** `com.finpilot.app`
- **Category:** Finance
- **Price:** Free (with ads)
- **Default language:** English (India)

## Short description (≤ 80 chars)

Track income, budgets, goals & bills offline — encrypted, no cloud, ads optional.

## Full description

FinPilot is a private, offline-first money manager built for India.

**Your money stays on your phone.** Transactions, budgets, goals, bills and
receipt photos are stored in an AES-256-GCM encrypted vault. Your PIN is never
stored and the key never leaves the device. There is no cloud sync and no
analytics.

**Everything you need to run a month:**
• Income & expense tracking with categories, wallets, tags and moods
• Monthly budgets with alerts and a 50/30/20 rule check
• Savings goals, round-up jar, future-self and debt-payoff planners
• Recurring bills, search, filters and CSV export
• Financial health score, money personality, mood and impulse insights
• Spending calendar, charts and month-end forecast
• 15 India-focused calculators (EMI, SIP, FD, RD, PPF, NPS, tax, GST, HRA,
  gratuity and more)

**Privacy first:**
• PIN lock (4 or 6 digits), auto-lock and lock-on-app-leave
• Encrypted backups with a separate password
• Panic wipe — erase everything instantly
• Optional Google or email login, used only for authentication;
  financial data is never uploaded
• Ads are non-personalized by default and never appear inside your data screens

**Honest limits:** no app can protect data on a rooted or compromised phone, and
a forgotten PIN cannot be recovered — keep a backup.

## What's new (1.5.0)

- Better fit on small phones (320–480 px): no horizontal scrolling, a 2×2
  wallet grid, wrapping goal buttons, keyboard-aware forms and bottom sheets,
  safe-area spacing and comfortable touch targets
- New vaults start completely empty — no sample/demo records — with clear
  empty-state guidance on every screen; existing vaults are untouched
- Smoother charts and reduced motion support, plus status/navigation bar
  backgrounds that match FinPilot's in-app Light and Dark themes
- Same layout: compact top header (menu, logo, title, lock and theme buttons)
  and a full-width bottom navigation bar docked to the bottom edge with Home,
  Transactions, a raised centre + button, Insights and More
- Google sign-in finishes reliably even if Android restarts the app's WebView
  while you are signing in in the browser
- Switch between Light and Dark theme from the menu, the header button or
  More → Appearance; every section is in the slide-out menu
- Same features as before: login screen on first launch (Google, email, or
  use without account), PIN lock, encrypted local vault, budgets, goals,
  insights, tools and encrypted backups

## Earlier (1.4.6)

- New mobile-style layout: compact top header and a full-width bottom
  navigation bar docked to the bottom edge, plus Google sign-in that survives
  WebView restarts

## Earlier (1.4.5)

- New bottom navigation bar with icons and labels, plus a raised centre +
  button to add a transaction from anywhere
- Slide-out menu (top-left button) with every section — Budgets, Goals,
  Tools, Privacy and more — and a Light / Dark theme switch
- Switch between Light and Dark theme from the menu, the header button or
  More → Appearance; screens, sheets and charts follow the chosen theme
- Page changes start at the top, and charts keep the right size when you
  switch themes
- Same features as before: login screen on first launch (Google, email, or
  use without account), PIN lock, encrypted local vault, budgets, goals,
  insights, tools and encrypted backups

## Earlier (1.4.3)

- Premium new look across the whole app in light and dark mode: refreshed
  balance/hero cards, cleaner transactions and insights, restyled dialogs and
  bottom sheets, and a new welcome/login and PIN screen
- Your chosen accent colour now tints highlights, charts and calendar too
- Same features as before: login screen on first launch (Google, email, or
  use without account), PIN lock, encrypted local vault, budgets, goals,
  insights, tools and encrypted backups

## Earlier (1.4.2)

- Facebook login removed — sign in with Google or email, or use the app
  without an account
- Welcome/login screen on first launch: optional Continue with Google,
  Continue with email (sign in or create account), or Use without account
- Google sign-in opens your browser; no provider password is ever shared with
  FinPilot
- Server settings no longer offers a custom Supabase project; the built-in
  auth server is fixed and sign-in can only be turned off or on
- Create an account with email + password (confirmation may be required)
- Your transactions, budgets, notes and receipt photos stay encrypted on this
  device
- Signed release APK and AAB from CI with non-personalized AdMob banner

## Earlier (1.2.0)

- Android 16 support (targetSdk 36) with edge-to-edge layout
- Correct local dates: "today", streaks, charts and auto-bills no longer shift
  by a day for UTC+5:30 and similar time zones
- Edit a transaction in place; accidental duplicates are confirmed before saving
- Recurring bills can now be added and removed
- Month filters, filtered totals and a clearer transaction list
- Backup restore fixed: the file picker now accepts .fpvault/JSON (was image-only)
- Accessibility: skip link, focus handling, ARIA state on filters
- Signed release APK and AAB from CI

## Graphics checklist

- [ ] App icon 512×512 PNG (adaptive icon already in the project)
- [ ] Feature graphic 1024×500
- [ ] Phone screenshots: Home, Transactions, Budgets, Insights, Privacy
- [ ] 7-inch / 10-inch tablet screenshots (optional)

## Declarations

- Ads: yes (banner, non-personalized default) — see `DATA_SAFETY.md`
- Data safety form: see `DATA_SAFETY.md`
- Privacy policy URL: host `PRIVACY.md`
- Content rating questionnaire: Finance, no user-generated public content
- Target audience: 18+ (not designed for children)
- News app: no · COVID tracing: no · Government app: no

## Release checklist

- [ ] Create a **private upload keystore** (do not use the public test key)
- [ ] Set `FINPILOT_KEYSTORE_PASSWORD`, `FINPILOT_KEY_PASSWORD`,
      `FINPILOT_KEY_ALIAS` secrets for CI, or sign locally
- [ ] Replace test AdMob IDs with real ones in `gradle.properties`
- [ ] Add the real AdMob **App ID** to the same file
- [ ] Host the privacy policy and paste the URL in Play Console
- [ ] Complete Data safety, Ads, and Content rating forms
- [ ] Upload `app-release.aab`, run internal testing, then production review

> Play Store approval is **not** claimed; it depends on Google's review.
