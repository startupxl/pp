# Ship-ready baseline: Principle Pitch app, 2026-12-21

**Scope:** Wave 5 of the redesign only (ICE Scoring, MoSCoW, Sales Pipeline, Lead Management, Content Calendar, Social Media Strategy, Product Analytics, and the old colour names) and Wave 6 (Offer Fit, Market Gap, credit lines), plus the fixes that closed every gap those waves listed (branch `fix-open-gaps`). The rest of the app has not been audited against this register yet. Rows marked "Not audited" need a whole-app pass.

## Privacy (P1–P10)

| # | Item | Status | Evidence | Note |
|---|---|---|---|---|
| P1 | Data inventory | Not audited | – | This wave adds no new kind of data. Lead Management already stored lead names and companies people type in |
| P5 | Minimisation | Done | `pages/*/model.js` | No new personal field collected |
| P10 | Third parties | Done | `client/package.json` unchanged | No new SDK, script or provider |
| P2–P4, P6–P9 | Consent, policy, encryption, passwords, retention, deletion | Not audited | – | Not touched by this wave |

## States

| Screen / action | Empty | Loading | Error | Success | Disabled | Offline | Skeleton |
|---|---|---|---|---|---|---|---|
| The 7 pages: opening | Done: a just-created document rendered at 1440, 1280 and 375 (`/dev/gallery/<tool>/new`), and `newDocuments.test.jsx` checks each says what to add | Done: "Opening your …" | Done: "This document didn't load" with Try again, on every framework page; a 404 keeps its own message (`FramePlaceholder.test.jsx`, `loadError.test.jsx`, `/dev/gallery/<tool>/error` at 1280 and 375) | N/A | N/A | Done: offline notice (`Notices.test.jsx`, rendered at 375) and Try again | Done: grey shapes after 300 ms, rendered at 1280 and 375 |
| The 7 pages: saving | N/A | Done: "Saving" in the top bar | Done: Retry keeps the edits (`useFrameworkDoc.test.jsx`, `FrameworkFrame.test.jsx`) | Done: "Saved" | N/A | Done: offline notice; failed changes are sent again when the connection is back | N/A |
| Offer Fit and Market Gap: opening and saving | Done: new and sparse documents rendered at 1440, 1280 and 375; each says what to add first | Done: shared "Opening your …" | Done: shared message with Try again, rendered at three widths | Done: "Saved" | N/A: moves that make no sense are left out, not disabled | Done: same as above | Done: same as above |
| Any page: downloading its code | N/A | Done: "Loading…" | Done: "This page didn't open" with Reload (`PageBoundary.test.jsx`; seen in tests only) | N/A | N/A | Done: the other pages download in the background after 4 s | N/A |
| Signing in and up | N/A | Done | Done: plain words for each known problem, never Firebase's own text (`authError.test.js`) | Done: opens the app | N/A | Done: says the service can't be reached | N/A |

## Craft (C1–C12)

| # | Area | Status | Evidence | Note |
|---|---|---|---|---|
| C2 | Undo over confirm | Done | `Notices.test.jsx`, `removeLabels.test.jsx`; seen on Burn Rate | Undo shows for 20 seconds after removing something on a framework page |
| C3 | Forms and input | Done | page tests for blanks, odd stored values, limits | Unknown stages, priorities, sources, statuses and dates are shown as stored and never dropped. Text stored in a number field shows as "Saved as: 25k" in the box. A coach number the app can't read is refused, not saved as 0 (`coachNumbers.test.jsx`) |
| C4 | Accessibility | Done | Lighthouse accessibility 100: Home, Library, Sales Pipeline, Lead Management, Content Calendar (desktop), ICE Scoring, MoSCoW, Social Media Strategy, Product Analytics, Offer Fit (phone), Market Gap (desktop); every control has a unique name, and on the Wave 6 pages it starts with the visible label | No screen reader run by a person |
| C5 | Performance | Done for sign-in, measured locally | Largest text at 0.6 s with no layout shift, desktop with no slowdown applied; icon font 4 MB → 20 KB; first script about 1,050 KB → 456 KB (142 KB compressed) | Not measured on a mid-range phone or signed in. Every page is its own file |
| C6 | Resilience | Done | `useFrameworkDoc.test.jsx` | Waiting edits are sent when the page closes; failed ones kept for Retry |
| C7 | Security basics | Done for what's listed under Security below | `npm audit` 0 for client and server | Whole-app security register still to do |
| C9 | Words | Done | Guide and Library text corrected where it promised features the pages don't have | – |
| C10 | Screen sizes | Done | 42 views in Wave 5 and 33 in Wave 6 at 1440, 1280 and 375: no sideways scroll or cut-off text | Light theme only, by design |
| C11 | Data safety | Done | "opening saves nothing" and "keeps every other field" tests on each page | No migration; stored data keeps its shape |
| C1, C8, C12 | First run, permissions, help | Not audited | – | Not touched by this wave |

## Security: fixed in `fix-open-gaps`

| Finding | Severity | Fix | Test |
|---|---|---|---|
| Someone could start Pro, start Team without paying, pay for Pro and get Team | High | The plan comes from PayPal's plan id, on both the return page and the webhook | `webhook.test.js` |
| An abandoned checkout's cancel or expiry event could end the subscription being paid for | High | Only events about the subscription we hold, or one that starts, count | `webhook.test.js` |
| No security headers | Medium | CSP, HSTS, nosniff, frame, referrer and permissions policies (`webHeaders.js`). Sign-in page loads with no CSP errors and the Google window opens | `web.test.js`, real browser |
| Any website could call the API (`cors()` open) | Medium | Removed; the app and API share one address | `web.test.js` |
| No request limits | Medium | Per account: 300 a minute, AI 20, billing 10 | `limits.test.js` |
| AI provider errors were shown to users; AI inputs had no length limit | Medium | Plain message, details in the server log; caps on every field | Coach length cap only (`limits.test.js`); the rest by reading the code |
| Unknown files and API paths answered with the app's page | Low | Real 404s | `web.test.js` |

## Open gaps

| ID | Gap | Severity | Suggested fix |
|---|---|---|---|
| S1 | Limits are per account, so floods from people who aren't signed in aren't stopped by the app | Medium | Cloudflare or the host's own limits in front |
| S2 | Several AI requests sent at the same moment can pass the monthly allowance by a few | Low | Reserve the action before calling the provider |
| S3 | The CSP allows inline styles, which the charts need. Scripts are strict | Low | Leave |
| Q1 | Whole-app privacy, legal and security registers aren't written yet | – | Own task |
| Q2 | Signed-in pages were checked with sample data, not with a real account on the live site | – | The owner signs in and looks around |

## Closed gaps

| ID | Gap | Fixed by |
|---|---|---|
| G1 | A network failure said the document "may have been deleted" | Own message and Try again unless the server answered 404: `FramePlaceholder.jsx`, `reload` in `useFrameworkDoc.js`, all 73 framework pages |
| G6 | Text stored in a number field showed as an empty box | "Saved as: 25k" in `NumberField.jsx` |
| G7 | A coach number the app can't read ("$25,000", "60%") was saved as 0 or a made-up default. First listed as seven pages; it was sixteen | `coachNumber` / `coachText` on all sixteen; Equity also refuses a share class it doesn't know |
| G2 | Loading showed a line of text | Grey shapes of the page, after 300 ms: `FramePlaceholder.jsx` |
| G3 | No notice when the browser goes offline | `Notices.jsx`, `useOnline.js`; failed changes are sent again on return |
| G4 | No Undo after removing a row | `lib/undo.js`, `Notices.jsx` |
| G5 | `/robots.txt` returned the app's page, and signed-in pages had no `noindex` | Real `robots.txt` and `X-Robots-Tag`. `/llms.txt` is a 404 on purpose: it belongs on the marketing site |
| G8 | Numbers stored as text showed "NaN". First listed as seven pages; it was ten | `lib/num.js` in each; `textNumbers.test.jsx` checks every framework page |
| L1 | The Lean Canvas credit named a licence we couldn't confirm | Credit now names both sources; reasons in `docs/compliance/ip-review.md` |
| Q3 | `/login`, which the website links to, and any mistyped address showed a blank page | `/login` opens sign in; other addresses say there's no such page: `App.test.jsx` |
