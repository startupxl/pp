# Security register: Principle Pitch app, 2026-12-22

Covers app.principlepitch.com (this repo). The marketing site's admin is covered at the end. "Done" describes branch `fix-open-gaps`; the live site gets it when that branch is deployed.

## Threat model

- **T1, worth stealing or breaking:** people's workspaces (business plans, lead names), accounts, paid plans, the OpenAI and PayPal keys and what they can spend, the domain's reputation.
- **T2, who would try:** bots, people reusing leaked passwords, curious signed-in users, people after free AI use.
- **T3, ways in:** the API (list below), the PayPal webhook, sign-up and sign-in (Firebase), the deploy from GitHub, the provider dashboards, the marketing site's `/admin/`.
- **T4, worst single failure:** "User B reads user A's workspaces." Stopped by AC1 and AC2: every query filters by the user id in the verified token. Tested with two accounts on MySQL and on the local JSON store.

## Endpoints (AP1)

| Route | Who | Limit a minute, per account |
|---|---|---|
| `GET /api/frameworks`, `/:id`, `/api/goals`, `/api/health`, `/api/billing/config` | Anyone; no personal data | None (S1) |
| `/api/sessions`, `/api/sessions/:id`, `/:id/generate`, `/api/documents`, `/:id` | Signed in, own rows only | 300; new items 30 |
| `/api/ai/usage`, `/draft`, `/coach`, `/narrative`, `/recommend` | Signed in; the last four need Pro or Team | 20, plus the monthly allowance |
| `/api/billing/status`, `/subscribe`, `/confirm`, `/cancel` | Signed in, own subscription | 10 |
| `POST /api/billing/webhook` | PayPal, signature checked with PayPal | – |
| `POST /api/account/consent`, `GET /api/account/export`, `DELETE /api/account` | Signed in; deletion needs a sign-in from the last 10 minutes | Export 5 |

## Controls

| # | Control | Status | Severity if Gap | Evidence | Note |
|---|---|---|---|---|---|
| AC1 | Authorise every request | Done | – | `accounts.test.js`, run on JSON and MariaDB | – |
| AC2 | User isolation | Done | – | Same tests: read, edit, delete and generate on another account's items all refused | Firestore answers 403; no storage bucket or realtime database |
| AC3 | Vetted sign-in | Done | – | Firebase email and Google | 8-character minimum is in the form only; also set it in Firebase. No check for leaked passwords |
| AC4 | Brute force | Done | – | Firebase limits attempts; email enumeration protection is on | – |
| AC5 | Sessions | Gap | Low | Firebase tokens, 1 hour, refreshed | No "sign out everywhere". A token works for up to an hour after sign-out or deletion |
| AC6 | Reset and verification | Gap | Low | Firebase reset links | Email addresses aren't verified |
| AC7 | Admin and staff | N/A | – | The app has no admin area | Marketing admin: below |
| AC8 | Two-factor for users | Gap | Medium | Only through a Google account | F6 |
| AC9 | Re-authentication | Done | – | `deletion.test.js`; the server checks it, not only the page | – |
| IN1 | SQL injection | Done | – | Parameters everywhere; the one built query uses a fixed table list (`mysqlStore.js`) | `stringifyObjects` also on |
| IN2 | XSS | Done | – | No raw HTML anywhere in `client/src`; strict script CSP | – |
| IN3 | CSRF | N/A | – | The token goes in a header, not a cookie | – |
| IN4 | Validate input | Done | – | `validate.js`, `accounts.test.js`; 1 MB body limit | – |
| IN5 | Mass assignment | Done | – | `pick()` allow-list; a changed owner, id or date in the body is ignored | – |
| IN6, IN7 | Uploads, fetching user URLs | N/A | – | Neither exists | – |
| IN8, IN9 | Paths, commands, redirects | Done | – | None take user input; PayPal return address is fixed | – |
| IN10 | Errors | Done | – | `limits.test.js`, `accounts.test.js`; details only in the log | – |
| DS1, DS2 | Secrets | Done | – | gitleaks on all 140 commits: only the Firebase web key, public by design. GitHub secret scanning and push protection on | This repo is public |
| DS3 | Client keys | Gap | Medium | Firebase web key and authorised domains | F2 |
| DS4 | Transport | Done | – | HTTPS, HSTS header in `webHeaders.js` | – |
| DS5 | Least data in logs | Done | – | No email, id or workspace text logged on purpose; deletion logs counts only | – |
| DS6 | Backups | Not confirmed | High if missing | – | F3 |
| PC1 | Headers | Done | – | `web.test.js` | Inline styles allowed (S3). securityheaders.com not run: needs the deploy |
| PC2 | Cookies | N/A | – | The app sets none | – |
| PC3 | CORS | Done | – | `web.test.js`: no other origin allowed | Live still answers `*` until the deploy |
| PC4 | Nothing exposed | Done | – | `/.git/HEAD`, `/.env`, `/phpinfo.php` answer 403 live; other unknown files are 404 after the deploy | `/api/health` names the store type (Low) |
| PC5 | Defaults | Done | – | No default accounts | – |
| PC6 | Server and database | Done | – | Database on the host itself; Node 20 | [CONFIRM: "Remote MySQL" is off in Hostinger]. Node 20 no longer gets security updates: F7 |
| PC7 | Edge protection | Gap | Medium | Hostinger's CDN only | S1 |
| PC8 | Email and domain | Gap | Medium | SPF and DKIM set; DMARC is `p=none`; no CAA | F5 |
| AP2–AP4 | Auth, limits, fields returned | Done | – | Tests above | Public routes have no limit (S1) |
| AP5 | Webhooks | Done | – | `webhook.test.js`; unsigned calls refused before PayPal is asked. Checkout stays closed until PayPal confirms the webhook and both plans (`paypalSetup.test.js`) | Not yet tried against PayPal itself, sandbox or live |
| AP6 | Calls out | Done | – | OpenAI 60 s timeout; replies treated as untrusted (`coach.js`) | – |
| AP7 | Third-party scripts | Done | – | Only Google's sign-in helper, named in the CSP | – |
| MB1–MB9 | Mobile | N/A | – | No mobile app | – |
| SC1 | Lockfiles | Done | – | Both committed | The build runs `npm install`, not `npm ci` (Low) |
| SC2 | Known vulnerabilities | Done | – | Scan results below | Dependabot is off: F7 |
| SC3 | Few packages | Done | – | 13 packages in the browser build | – |
| SC4 | Pipeline | Gap | Medium | Every push to `main` goes live; no automatic tests, `main` not protected | F4 |
| SC5 | Provider accounts | Not confirmed | High if missing | – | F1 |
| SC6 | Static analysis | Gap | Medium | Semgrep wasn't available on this machine; read by hand instead | F8 |
| AB1, AB2 | Prices and access | Done | – | The plan comes from PayPal, never the browser (`webhook.test.js`) | Live gets this with the deploy |
| AB3 | Bots | Gap | Medium | Firebase limits only, no challenge on sign-up | With S1 |
| AB4 | Costly actions | Done | – | Monthly allowance and per-minute limit | Provider spending cap: F9 |
| AB5 | Race conditions | Gap | Low | S2 | – |
| AB6 | User content | N/A | – | Nothing is shared or public | – |
| AI1–AI3 | Injection, output, tools | Done | – | The coach has no tools; suggestions are checked against an allow-list and applied only on a click | – |
| AI4 | Keys and spend | Not confirmed | Medium | Key on the server only | F9 |
| AI5 | Data to the model | Done | – | Only the open workspace and the question; no email or id | – |
| AI6 | System prompt | Done | – | Holds nothing sensitive | – |
| OP1, OP2 | Logs and alerts | Gap | Medium | Errors and deletions logged; Firebase holds sign-ins. Nobody is alerted | F10 |
| OP3 | Runbook | Done | – | `docs/security/incident-runbook.md` | Never rehearsed |
| OP4 | Kill switches | Done | – | In the runbook | – |
| OP5 | Reporting | Done | – | `/.well-known/security.txt` on principlepitch.com | Live once the new marketing zip is uploaded |
| OP6 | Patch rhythm | Gap | Low | – | F7 |

## Fixed in this check

| Finding | Severity | Test |
|---|---|---|
| Deleting an account was guarded by a recent sign-in in the page only, so a stolen token could delete everything | Medium | `deletion.test.js` |
| Requests could set fields they shouldn't (owner, id, dates). On MySQL these were ignored; in the local JSON store work could be moved to another account | Medium | `accounts.test.js` |
| Deletion skipped a suspended PayPal subscription, and got stuck when PayPal had already ended it | Medium | `deletion.test.js` |
| No way to get a copy of your data in the app | Medium | `accounts.test.js`, `auth.test.jsx` |
| A failed terms record at sign-up was lost | Medium | `AuthContext.test.jsx` |
| Over-long titles and odd query strings gave a server error | Low | `accounts.test.js` |

The two High payment findings fixed earlier on this branch are in `docs/quality/baseline.md`. They can't be used on the live site while PayPal isn't configured there, so **deploy this branch before setting the PayPal secret**.

## Scan results

| Tool | Date | Critical | High | Medium | Note |
|---|---|---|---|---|---|
| gitleaks, full history | 2026-12-22 | 0 | 0 | 0 | One known public key |
| osv-scanner (410 packages) | 2026-12-22 | 0 | 0 | 0 | – |
| `npm audit`, root and client | 2026-12-22 | 0 | 0 | 0 | – |
| Semgrep, OWASP ZAP, securityheaders.com, SSL Labs | Not run | – | – | – | F8 |

## Open findings

No known Critical or High finding is open in the code. F1 and F3 can only be checked by the owner, and each would be High if it's missing.

| ID | Finding | Severity | Who |
|---|---|---|---|
| F1 | [CONFIRM] Two-factor is on for GitHub, Hostinger, Google/Firebase, OpenAI, PayPal and the domain registrar | High if off | Owner |
| F3 | [CONFIRM] Hostinger backs up the app's database, and a restore has been tried once | High if not | Owner |
| F2 | Two old addresses can still use our sign-in: `principlepitch.lovable.app`, `preview--principlepitch.lovable.app`. Remove them in Firebase → Authentication → Settings → Authorised domains | Medium | Owner |
| S1 | No limits for people who aren't signed in | Medium | Cloudflare in front |
| F4 | Pushes to `main` go live untested. Run the tests on GitHub and protect `main` | Medium | Next change |
| F5 | DMARC only watches. After a few weeks of clean reports, move to `p=quarantine`; add a CAA record | Medium | Owner |
| F6 | No two-factor for email sign-ins | Medium | Later |
| F8 | Run Semgrep, ZAP's baseline scan, securityheaders.com and SSL Labs after the deploy | Medium | Next change |
| F9 | [CONFIRM] A monthly spending limit and alert are set at OpenAI | Medium | Owner |
| F10 | No alerts for outages or errors. A free uptime monitor on `/api/health` covers the first | Medium | Owner |
| F7 | Turn on Dependabot alerts; move from Node 20 to a supported version | Medium | Owner, then a change |
| S2 | Parallel AI requests can pass the monthly allowance by a few | Low | Later |
| F11 | A PayPal event arriving after deletion could recreate an empty subscription row, and an unfinished checkout isn't cancelled on deletion | Low | Later |

## Marketing site admin (principlepitch.com, separate repo)

Checked on a fresh install and on an update over the previous version. Passwords hashed, forms protected against CSRF, sign-in locks after 5 failures in 15 minutes, private files blocked. Now also: two-factor is required, a password change signs other devices out, a wrong email takes as long as a wrong password, and a missing `.htaccess` is put back. Left open: the installer shows the database's own error text (Low); the lock is per address, not per account (Low).
