# Cookie and browser storage inventory

| Item | When used | Purpose and lifetime |
| --- | --- | --- |
| `dental_refresh` | Account-enabled HTTP loopback | Host-only refresh credential, `HttpOnly`, `SameSite=Strict`, path `/api/auth`. Server uses explicit expiry. Default refresh lifetime is 604800 seconds, configurable within the existing bounds. |
| `__Secure-dental_refresh` | Account-enabled configuration with a trusted HTTPS session origin | Same credential and restrictions plus `Secure`. The current public showcase blocks session issuance. |
| `localStorage.locale` | After a user explicitly selects German or English in navigation or account settings | Stores only `de` or `en` for subsequent visits. No application-set expiry. German is the default when no value is present. |
| Retired keys | Existing browser on upgrade | `cookieConsent`, `cookiePreferences`, `persist:ui-v2`, `persist:root` and `token` are removed without reading their values. |

The app writes no session-storage keys. Access tokens and private session data stay in memory. BroadcastChannel and Web Locks coordinate tabs without additional persistent entries. A new guest visit needs no application cookie or persistent entry. The refresh cookie is independent of the language preference. Logout clears the presented session cookie, and rotation and revocation keep their existing protections.

Source and loopback browser verification found no optional analytics, marketing pixels, external fonts or third-party embedded media. The prior consent dialog persisted settings with no integration behind them. It has been removed. Before adding any optional service, review terminal storage and data processing and implement accessible prior choices and withdrawal where required. Edge-generated cookies, if any, need verification on the eventual public deployment. [TDDDG § 25](https://www.gesetze-im-internet.de/ttdsg/__25.html) · [GDPR](https://eur-lex.europa.eu/eli/reg/2016/679/oj/eng/)
