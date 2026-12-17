# app.principlepitch.com redesign: design

Date: 2026-12-17. Status: approved direction (mockups); this document awaits approval.
Mockups: `.superpowers/brainstorm/27645-1797497397/content/app-redesign-v3.html` (Home, Library, Issue Tree, Burn Rate, Lean Canvas). Approved by the owner as the direction.

## Intent

The app should look and feel like principlepitch.com (the marketing site rebuilt this month) and be easier to use: people should recognise where things are, understand what each framework asks of them, and always know what to do next. Today the app uses an older navy/teal Material palette, a top nav, and 74 framework pages that each build their own header, save logic and help. Only 8 of 74 have the guide/AI coach, while the marketing site promises "an AI coach in every framework".

## Goals

- One visual language with the marketing site: same tokens, type and component feel.
- A familiar app shell (left sidebar) and a Home that starts from the user's problem.
- One shared frame around every framework, so header, steps, save status, guide/coach, export and present are always in the same place.
- Every one of the 74 framework pages gets its own considered design for its contents (the owner chose "design each page", not a shape template).
- Guide on every framework for everyone; AI coach on every framework for Pro/Team.
- Works on phones (375 px) and meets WCAG 2.1 AA.

## Non-goals

- No change to accounts (Firebase), billing logic, plans or pricing.
- No new frameworks, no removal of frameworks.
- No change to the server's data model or saved document formats (see constraints).
- No real-time collaboration, sharing links or comments.

## Anti-goals (would be a failure even if it works)

- Existing users open an old document and their work is missing, reset or reshaped.
- Free users see AI features that then fail, or are nagged on every screen.
- The 74 pages drift into 74 different layouts for the shared parts (title, save, steps, coach position).
- The app loads third-party resources the privacy policy doesn't list, or gets slower.

## Constraints

- **Saved data stays compatible.** Each page keeps the exact shape it stores today in `tool_documents.data` (and `sessions`/`analyses` for the SWOT workshop). A page may add new optional fields; it may not rename, drop or restructure existing ones. *Decision:* pages may fill missing defaults in memory on load (as Pyramid does today), but opening a document without editing it sends **no save at all**; the first real edit may save the defaults with the change (current behaviour). Every original field and value survives that save unchanged.
- **Routes stay the same** (`/issue-tree/:id`, `/burn-rate/:id`, …) so bookmarks and recent-work links keep working.
- **AI is Pro/Team only.** The server answers 402 `AI_PAID_ONLY` for Free; the UI must never offer an AI action to Free users except as an upgrade note.
- **Deploys:** pushing `main` of startupxl/pp deploys to Hostinger (the root `postinstall` builds the client). Each wave is pushed only when all tests pass.
- **Privacy:** no new third-party requests. Fonts and icons are self-hosted (see decisions).
- **Stack stays:** React 19, React Router 7, Tailwind 4, Vite 8, Express. No new UI framework.
- Server tests (`npm test`) keep passing.

## Approaches considered

1. **Shape templates:** ~7 shared layouts (tree, 2×2, canvas, table, model, writing, timeline), every page moved onto one. Fastest and most consistent; less tailored.
2. **Design each page (chosen by the owner):** a shared base (theme, shell, frame) and a bespoke design for each page's contents. Most tailored; slowest; consistency of shared parts must come from the frame.
3. **Data-driven engine:** describe frameworks as data, render with generic engines. Least code but a full rewrite, loses special interactions, needs data conversion.

Owner chose 2, with review level "mockups for Wave 0 plus 3 samples, then screenshots after each wave".

## Design decisions

### Tokens and type (match `marketing-site/assets/css/site.css`)

| Token | Value |
|---|---|
| bg / bg-soft | `#ffffff` / `#f9fafb` |
| line / line-2 | `#eaecf0` / `#d0d5dd` |
| ink / ink-2 / ink-3 | `#101828` / `#475467` / `#667085` |
| accent / hover / tint | `#444ce7` / `#3538cd` / `#eef2ff` |
| success / flag | `#12b76a` / `#c8361c` (plus warn `#b54708`, tints as in the mockup) |
| glows | `#c7d7fe`, `#fde4cf`, `#d1fadf` |
| radii | 10 / 16 / 22 px, pill 999 |
| shadow | `0 1px 2px rgba(16,24,40,.04), 0 12px 32px -14px rgba(16,24,40,.16)` |

Inter (variable, 400–800) for everything; IBM Plex Mono 400/500 for numbers, money, counts and save status, in sentence case. Icons stay Material Symbols Outlined.

Implementation: replace the Tailwind `@theme` palette in `client/src/index.css` with these tokens. Keep the existing semantic names working during the migration (map `primary`→ink, `secondary`→accent, `surface*`→bg/bg-soft, `outline*`→line) so untouched pages don't break mid-wave; remove the old names once every page is migrated. Self-host Inter, Plex Mono and Material Symbols (npm font packages bundled by Vite) and drop the Google Fonts `@import`s. *(Builder's call: which packages.)*

### App shell

- Left sidebar, 232 px: brand, Home, Library, My work; "Recent" (last 5 documents); footer with plan card (Free: "AI coach comes with Pro. See plans"; Pro/Team: plan name) and Account. Collapses to a 64 px icon rail on framework pages and when the user collapses it (remembered in localStorage).
- Phones: sidebar becomes a bottom bar (Home, Library, My work, Account).
- Billing and Account are reached from the sidebar footer.

### Home (`/`)

As mocked: "What are you working on?" box with example chips → suggested frameworks (best fit highlighted). Free users get suggestions from local keyword/goal matching (no AI); Pro/Team get the existing `/api/ai/recommend` result, falling back to keyword matching on error. Then "Pick up where you left off" (3 most recent documents with progress and next step), then "Browse by goal" (the 7 goals below; the mockup showed 6 for space).

**Goals** replace consulting categories in navigation (categories remain the data): Find the root of a problem; Make a case people say yes to; Plan the money; Decide where to compete; Decide what comes first; Lead and grow a team; Customers and market. Each of the 74 frameworks is mapped to one primary goal in a client-side table, which replaces Home's use of `/api/goals` (the endpoint stays, unused by the new UI). *(Builder's call: exact mapping, reviewed in the Wave 0 screenshots.)*

### Library (`/library`)

As mocked: search by name or problem, goal filter chips with counts, sort, cards with a per-framework glyph (small SVG of what you fill in), a "Use it when…" line, time and level, "Coach on Pro" marker for Free users. Hover/focus reveals Start and Preview. Preview opens a panel with the guide summary and a static picture of the framework, without creating a document.

### My work (new, `/work`)

All the user's documents and SWOT sessions in one list: search, filter by framework/goal, sort by last edited, rename, delete (with confirm). Needs `GET /api/documents` without `type` to list all of the user's documents (server change: make `type` optional in `listDocuments` for both stores, with a test).

### The shared frame (every framework page)

- **Top bar:** back link + breadcrumb (Library / Framework name), click-to-rename title, save status in mono ("Saving…", "Saved", "Not saved: retrying" with a Retry button), Export, Present.
- **Steps bar:** the framework's real steps, defined per page; current step underlined; done steps ticked. Steps are navigation and progress, not gates: users can jump between them. A page with no natural sequence shows no steps bar.
- **Right panel (320 px, collapsible; bottom sheet on phones):**
  - **Guide tab, everyone:** what it is, when to use it, how to use it (existing `frameworkGuides.js`), plus new "What good looks like" copy for all 74 and the missing entries (`okr`, `star_framework`). New copy lives in a separate client file so the AI prompts built from `frameworkGuides.js` (server/frameworkGuideText.js) don't change. The owner reviews it in each wave's screenshots.
  - **Coach tab, Pro/Team:** runs only when the user asks ("Check my work" or a typed question), never on its own, because each call uses an AI action. Server change: `POST /api/ai/coach` also accepts the document's `data` and returns `{ reply, suggestions: [{ id, title, body, action? }] }`; existing chat callers keep working. Each page declares which suggestion actions it can apply (e.g. "add item to list X"); suggestions without an action show Dismiss only. Quota and 402 handling as today.
  - **Turn into a pitch, Pro/Team:** the existing Narrative feature (`/api/ai/narrative`, today on 7 pages + SWOT) moves into the frame and is available on every framework, in the Coach tab and the Export menu.
  - **Free:** the same spot shows the Guide tab and a short upgrade note; no AI buttons.
- **Export:** "Download PDF" via a print stylesheet that prints the work area cleanly; pages that already export something keep that as an extra option.
- **Present:** full-screen, read-only view of the work area without chrome; Esc exits.
- **Plumbing:** one `useFrameworkDoc(id)` hook does load, title, debounced autosave (current behaviour), save state and errors; one `<FrameworkFrame>` renders the chrome. Every page uses both, so the 74 pages stop duplicating it. The hook has two sources, tool documents and SWOT sessions, so the SWOT workshop (`/workshop/:id`, `/dashboard/:id`, stages, analysis) also gets the frame, rename and autosave, and appears in My work with rename and delete.

### Each framework's contents

Each page gets its own design, written as a short design note (what the user is trying to get, the layout, the one improvement that matters most, the steps) before it's built. The three samples are fixed by the mockups:

- **Issue Tree:** key question at left, branches grow right; mark items "Test it"/"Ruled out" (new optional field); keyboard: Tab adds a child, Enter a sibling; coach checks MECE gaps/overlaps.
- **Burn Rate:** answer-first header (runway months + run-out month), inputs left updating a live 18-month chart, new "What moves your runway most" ranking levers by months gained (computed client-side from the model).
- **Lean Canvas:** standard 9-box layout, recommended fill-order numbers, status per box (empty/draft/strong, derived from content length), completeness meter, pinned riskiest assumption (new optional field), edit in place.

Principles for the other 71: answer or output first where the framework produces one; the classic recognised layout where one exists (2×2 grids, canvases, funnels); inputs and their effects visible together; empty states that tell you what to write, with an example; plain-language labels.

### Auth and account screens

Sign in, Sign up (keeps terms/privacy consent), Billing and Account restyled to the new tokens and layout; behaviour unchanged.

## Waves (each deployed after tests pass, owner reviews screenshots)

| Wave | Contents |
|---|---|
| 0 | Tokens + self-hosted fonts, shell, Home, Library, My work (+ server list-all), shared frame + hook, Sign in/up, Billing, Account, test harness, the 3 sample pages |
| 1 | Strategy (25, minus samples) |
| 2 | Leadership (14) |
| 3 | Problem Solving, Narrative, Communication (14) |
| 4 | Finance, Research, Operations, People (14) |
| 5 | Marketing, Sales, Execution, Product (7) |

Until a page is migrated it keeps working on the old layout with the new colours (via the mapped token names).

## Testing and verification

- Add Vitest + React Testing Library to the client.
- Unit tests for `useFrameworkDoc` (load, debounce, save state, error/retry) and `FrameworkFrame` (rename, steps, coach gating Free vs Pro).
- **Per page:** a fixture of a realistic saved document; a test that renders the page with it, a test that opening it without edits sends no save; and a test that one small edit saves data in which every original field and value is unchanged (protects saved work).
- A dev-only gallery route (not in production builds) that renders any page with its fixture and a mocked API, used for screenshots without signing in.
- Each wave: `npm test` (server + client), client build, screenshots at 1440 and 375 px of each changed page, Lighthouse accessibility ≥ 95 on Home, Library and one framework page.

## Left to the builder

Font/icon packages; component file structure; the goal mapping table (reviewed at Wave 0); each page's design note and steps (within the principles above); how "status" and completeness are derived per page; print stylesheet details.
