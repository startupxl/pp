# Ship-ready baseline: Principle Pitch app, 2026-12-21

**Scope:** Wave 5 of the redesign only (ICE Scoring, MoSCoW, Sales Pipeline, Lead Management, Content Calendar, Social Media Strategy, Product Analytics, and the old colour names). The rest of the app has not been audited against this register yet. Rows marked "Not audited" need a whole-app pass.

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
| The 7 pages: opening | Done: a just-created document rendered at 1440, 1280 and 375 (`/dev/gallery/<tool>/new`), and `newDocuments.test.jsx` checks each says what to add | Done: "Opening your …" | **Gap G1** | N/A | N/A | **Gap G1** | Gap G2 |
| The 7 pages: saving | N/A | Done: "Saving" in the top bar | Done: Retry keeps the edits (`useFrameworkDoc.test.jsx`, `FrameworkFrame.test.jsx`) | Done: "Saved" | N/A | Partly: a failed save shows Retry, no offline notice (G3) | N/A |

## Craft (C1–C12)

| # | Area | Status | Evidence | Note |
|---|---|---|---|---|
| C2 | Undo over confirm | Gap G4 | – | Removing a row is immediate, with no Undo. Same on every framework page |
| C3 | Forms and input | Done | page tests for blanks, odd stored values, limits | Unknown stages, priorities, sources, statuses and dates are shown as stored and never dropped. Exception: text stored in a number field is kept but shows as an empty box (G6) |
| C4 | Accessibility | Done | Lighthouse accessibility 100: Home, Library, Sales Pipeline, Lead Management, Content Calendar (desktop), ICE Scoring, MoSCoW, Social Media Strategy, Product Analytics (phone); every control has a unique name | No screen reader run by a person |
| C5 | Performance | Not audited | – | Build warns that one chunk is over 500 kB (was there before this wave) |
| C6 | Resilience | Done | `useFrameworkDoc.test.jsx` | Waiting edits are sent when the page closes; failed ones kept for Retry |
| C7 | Security basics | Done for this wave | no new endpoint; no `innerHTML`; `npm audit` 0 for client and server | Whole-app security register still to do |
| C9 | Words | Done | Guide and Library text corrected where it promised features the pages don't have | – |
| C10 | Screen sizes | Done | 42 views at 1440, 1280 and 375: no sideways scroll or cut-off text | Light theme only, by design |
| C11 | Data safety | Done | "opening saves nothing" and "keeps every other field" tests on each page | No migration; stored data keeps its shape |
| C1, C8, C12 | First run, permissions, help | Not audited | – | Not touched by this wave |

## Open gaps (older than this wave; most are on every framework page)

| ID | Gap | Suggested fix |
|---|---|---|
| G1 | A document that fails to load because of the network says it "may have been deleted, or it belongs to another account" | Show a connection message with Retry unless the server answered 404 (`FramePlaceholder.jsx`; `useFrameworkDoc` already returns `error`) |
| G2 | Loading shows a line of text, not a skeleton | Skeleton of the answer card and two panels |
| G3 | No notice when the browser goes offline | Banner from the `online` / `offline` events |
| G4 | No Undo after removing a row | Snackbar with Undo in `useFrameworkDoc` |
| G5 | `/robots.txt` and `/llms.txt` on the app return the app's HTML page, and signed-in pages have no `noindex` | Serve a real `robots.txt` that disallows app routes, and send `X-Robots-Tag: noindex` |
| G6 | Text stored where a number belongs ("25k") shows as an empty box, though the data is kept | Show "Saved as: 25k" under the box in `NumberField.jsx` |
| G7 | On seven older pages a coach number it can't read ("$25,000") is saved as 0: Cash Flow, Customer Health, Equity, Hiring Scorecard, P&L, Recruitment Funnel, Team Capacity | Use `coachNumber` from `lib/coach.js`, as the Wave 5 pages do |
