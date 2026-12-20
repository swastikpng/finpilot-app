# Play Console — Data safety answers (draft)

Use these answers for the **ads + optional Google/Facebook/email login** build
(`versionName 1.4.1`, `targetSdk 36`). They describe what the app actually does;
re-check them if you change the ad or auth configuration.

## Data collected / shared

| Data type | Collected | Shared | Purpose | Optional? |
|-----------|-----------|--------|---------|-----------|
| Email address | Yes (Google/Facebook sign-in or email account) | No (processor: Supabase) | Account management / authentication | Yes — login is optional |
| Name, profile picture (Google/Facebook sign-in) | Yes (only if the user signs in with that provider) | No (processor: Supabase) | Account management / authentication | Yes — login is optional |
| Passwords | Yes, at email sign-in/sign-up | No | Authentication; Supabase stores a hash | Yes |
| Device or other IDs (advertising ID) | Yes, by the AdMob SDK | Yes, with Google | Advertising / measurement | Ads build only; non-personalized by default |
| App interactions (ad impressions/clicks) | Yes, by the AdMob SDK | Yes, with Google | Advertising / measurement | Ads build only |
| Financial info (transactions, balances, budgets) | **No** — stored only on device, encrypted | No | — | — |
| Photos (receipts) | **No** — stored only on device | No | — | — |
| Location | **No** | No | — | — |
| Contacts, calendar, SMS, call logs | **No** | No | — | — |

## Security practices

- Data is encrypted in transit (HTTPS only; cleartext blocked by the network
  security config).
- Financial data is encrypted at rest with AES-256-GCM; the key is derived from
  the user's PIN and is never stored.
- Users can delete all local data in-app (*Privacy → Erase everything*), and can
  request account deletion by contacting support.
- No data is collected for analytics or crash reporting.

## Permissions

- `INTERNET` — AdMob and the optional Google/Facebook/email login.
- `ACCESS_NETWORK_STATE` — lets the Ads SDK skip requests while offline.
- `AD_ID` — merged by the Google Mobile Ads SDK; used for advertising.

## Ads declaration

- Contains ads: **Yes** (banner, non-personalized default).
- Families policy: not directed to children.
- Consent: Google UMP consent form is shown where required; ads are requested
  only when consent allows it.

## Privacy policy

Host the contents of `PRIVACY.md` at a public URL and enter that URL in Play
Console. The policy must be reachable without login.
