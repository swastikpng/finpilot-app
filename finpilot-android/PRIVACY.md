# FinPilot — Privacy Policy (draft)

_Last updated: 20 December 2026_

FinPilot is a personal finance app that works without an account and without a
server. This policy explains exactly what stays on your phone and what does not.
## What FinPilot stores

Your transactions, budgets, goals, subscriptions, recurring bills, notes,
settings and receipt photos are stored **only on your device**. They are kept in
an encrypted vault (AES-256-GCM). The encryption key is derived from your PIN
using PBKDF2-SHA256 and is never written to storage. Your PIN itself is never
stored. The PIN length (4 or 6 digits) is stored so the lock screen knows when to
submit.

Receipt photos are resized and re-encoded before storage. Location and camera
metadata (EXIF/GPS) are removed in the process.

## What FinPilot sends

**Your financial data never leaves the device.** The app does not sync, does not
use analytics, and does not contact any server unless you choose to sign in
with Google or Facebook, or create an email account. There are no third-party
scripts, fonts or trackers in the web app. The Android ads build separately
loads ads from Google (see *Ads* below); that request contains no financial
data.

## Optional Google, Facebook or email account

Sign-in is optional. You can continue with Google or Facebook (OAuth in your
device browser), or sign in with an email address and password. Authentication
is handled by a Supabase project operated for FinPilot (you may also point the
app at your own project).

- **Google sign-in:** Google receives the OAuth request and, after consent,
  shares your basic Google profile (name, email address, profile picture URL)
  with Supabase to create or access your account. Google's own privacy policy
  applies to Google's processing.
- **Facebook sign-in:** Meta/Facebook receives the OAuth request and, after
  consent, shares your basic Facebook profile (name, email address, profile
  picture URL) with Supabase to create or access your account. Meta's own
  privacy policy applies to Meta's processing.
- **Email sign-in:** the auth server receives your email address, your password
  at sign-up/sign-in (stored by Supabase as a hash), a new password if you use
  "Change password", and normal request metadata such as IP address and time.
- In all cases the auth server also receives normal request metadata (IP
  address, time). It **never** receives your transactions, balances, budgets,
  notes or photos. The session refresh token is stored inside your encrypted
  vault, and backups exclude it. Signing out removes it from the device.

The operator of the auth server can see the email addresses (and basic
Google/Facebook profile) of accounts created against it. Sign-in is optional:
you can use the app without any account, or turn it off in **Account → Server
settings**, and the app then makes no sign-in requests. You can delete your
account by contacting the support address below.

## Backups and exports

Backups are created only when you ask for one. An encrypted backup is sealed
with a password you choose (AES-256-GCM, minimum 8 characters). If you export a
plain CSV, you are warned first that anyone with the file can read it. Both
files are handed to Android's save dialog, and you decide where they go.

## Ads (Play build only)

The Play build shows ads through Google AdMob. Before any ad request the app
shows Google's UMP consent form where the law requires it, and ads are requested
only when consent allows it. Ads default to **non-personalized** (`npa=1`), so
your behaviour is not used to build an advertising profile.

What Google may receive for advertising: device/advertising identifiers, ad
impressions and clicks, and coarse technical data (app version, device type).
What is **never** sent: transactions, notes, balances, budgets, goals, receipts,
photos or your vault. FinPilot adds no custom targeting.

You can learn more about Google's advertising data in Google's Privacy Policy.
If you use a private build of FinPilot (no ads **and no account**), the app
declares no network permission and no data leaves the device at all.

## Data sharing and retention

- **We do not sell data.** There is no analytics or crash-reporting SDK.
- Google (AdMob/UMP) processes ad data under its own policy; consent choices are
  stored by the UMP SDK on the device.
- Google (Google Identity/OAuth) processes the Google sign-in request under its
  own policy when you choose to continue with Google.
- Meta (Facebook Login) processes the Facebook sign-in request under its own
  policy when you choose to continue with Facebook.
- Supabase processes Google/Facebook profile / email data for account
  authentication, retaining the account until it is deleted.
- Financial data has no server-side copy, so there is no retention period — it
  lives on your device until you erase it.

## Your choices and rights

- Turn account sign-in off at any time in **Account → Server settings**; the app
  then makes no sign-in requests.
- Change ad consent via the consent form (where applicable) or by clearing app
  data.
- Erase all local data with **Privacy → Erase everything**, or uninstall the app.
- Request deletion of your Google/Facebook/email account by contacting support;
  the account record is removed from the auth project.
## Data deletion

You can erase everything at any time from **Privacy → Erase everything**. That
removes the vault, the PIN and all records from the device. Uninstalling the app
also removes the app's local data, unless you exported a backup.

Because your data never reaches us, we cannot recover it for you. If you forget
your PIN, the encrypted data is unrecoverable by design.

## Children

FinPilot is not directed to children under 13. The ads build does not request
personalized advertising.

## Security limits (honest version)

A PIN is not a bank vault. If someone obtains your vault file and a GPU, a
4-digit PIN falls quickly and a 6-digit PIN in minutes to hours. That is why the
app offers 6-digit PINs, uses 210,000 PBKDF2 rounds, and requires long backup
passwords. A rooted phone, spyware with screen access, or a screen recorder is
outside what any local app can protect against.

## Contact

Replace this line with your support email before publishing.
