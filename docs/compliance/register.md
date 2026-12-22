# Compliance register: Principle Pitch app, 2026-12-22

A working record, not legal advice. Public policies live on principlepitch.com, dated 22 December 2026 to match `TERMS_VERSION`. "Done" describes branch `fix-open-gaps` and the marketing release of the same date, once both are live.

## What we hold (from the code)

| Data | Where | Why | Legal basis | Who receives it | Kept |
|---|---|---|---|---|---|
| Name, email, photo link, password (hashed by Google) | Firebase Authentication | Sign-in | Contract | Google | Until the account is deleted |
| Workspaces: titles and whatever people type, which can include other people's names | MySQL `sessions`, `analyses`, `tool_documents` | The service | Contract | Hostinger; OpenAI when an AI feature is used | Until deleted |
| Plan, PayPal subscription id, paid-until date | MySQL `subscriptions` | Billing | Contract | Hostinger, PayPal | Until the account is deleted; PayPal keeps its own records |
| AI use: feature, tool, size, date. No text | MySQL `ai_usage`, `ai_usage_log` | Monthly allowance | Contract | Hostinger | Until the account is deleted |
| Terms version accepted, when, how | MySQL `consents` | Proof of agreement | Legal obligation | Hostinger | Until the account is deleted |
| IP address in server logs | Hostinger | Security | Legitimate interests | Hostinger | [CONFIRM: Hostinger's log period] |
| Side panel state, unsent terms record | The person's own browser | Convenience | Needed for the service | Nobody | Until cleared |

No card numbers, analytics, advertising or marketing email.

## The 15 items

| # | Item | Status | Public text | Evidence | Open question |
|---|---|---|---|---|---|
| 1 | Privacy policy | Done | /privacy | Matches the table above | – |
| 2 | Terms | Done | /terms | Shown at sign-up; version, time and method stored, and resent if saving fails (`compliance.test.js`, `AuthContext.test.jsx`) | – |
| 3 | GDPR | Gap | /privacy, Your rights | Copy of data and deletion in the app; correction by email | No log of requests. [CONFIRM: whether an EU or UK representative is needed] |
| 4 | Cookie consent | Done | /cookies | The app uses only what it needs, all named; analytics on the website wait for Accept | – |
| 5 | Legal basis | Done | /privacy table | – | – |
| 6 | Marketing consent | N/A | /privacy | No marketing email exists | Add an unticked opt-in before the first one |
| 7 | Data deletion | Done | /privacy, Delete your account | `deletion.test.js` on MySQL: every table, PayPal cancelled first, then Firebase | Backups clear as Hostinger replaces them |
| 8 | Retention | Gap | /privacy, How long we keep data | Data goes when the account does | [CONFIRM: whether unused accounts should be deleted, and after how long]. [CONFIRM: Hostinger's log and backup periods] |
| 9 | Processor agreements | Gap | /privacy | – | [CONFIRM: accept and file the data processing terms of Hostinger, Google, OpenAI; file PayPal's] |
| 10 | Third parties | Done | /privacy, Who receives your data | Google, OpenAI, PayPal, Hostinger: the same four in the code and the CSP | [CONFIRM: Hostinger server country] |
| 11 | Security | Gap | /privacy, Security | `docs/security/register.md` | F1 and F3 there |
| 12 | Breach procedure | Gap | /privacy | `docs/security/incident-runbook.md` | [CONFIRM: backup person] |
| 13 | Intellectual property | Gap | /terms | `ip-review.md` for framework names and credits | No trademark search on "Principle Pitch" on file |
| 14 | Open-source licences | Done | /credits, `/licenses.md` in the app | 13 packages; MIT, ISC, Apache-2.0, BSD, OFL, 0BSD. No GPL or AGPL | – |
| 15 | Payments | Done, not switched on | /refunds, /shipping, /terms | Renewal, tax and cancelling shown on the billing page; cancel in the app; `webhook.test.js` | PayPal isn't configured on the live app, so nobody can pay yet |
