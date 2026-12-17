# App redesign, Wave 0: Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Put app.principlepitch.com on the marketing site's design system with a new shell, Home, Library, My work, a shared framework frame (guide, coach, export, present), and redesigned Issue Tree, Burn Rate and Lean Canvas, without breaking any saved work.

**Architecture:** Tailwind 4 `@theme` tokens replaced with the marketing tokens (old token names kept as aliases so unmigrated pages still render). `Layout` becomes the new shell, so all 79 pages get the sidebar at once. A `useFrameworkDoc` hook plus `<FrameworkFrame>` replace the per-page load/title/autosave/header code; migrated pages render inside the frame. Two small server changes: list all documents, and a document-aware coach that returns suggestions.

**Tech Stack:** React 19, React Router 7, Tailwind 4, Vite 8, Express, Node test runner (server), Vitest + React Testing Library + jsdom (client, new).

**Spec:** `docs/superpowers/specs/2026-12-17-app-redesign-design.md`. Mockups: `.superpowers/brainstorm/27645-1797497397/content/app-redesign-v3.html` (open it while building Tasks 7–15; layout, copy and sample content there are the reference).

## Global Constraints

- Saved data: a page may add new optional fields to `data`; it may never rename, drop or restructure existing ones. Opening a document without editing sends **no** update request. After the first edit, every original field and value is still present and unchanged.
- Routes unchanged (`/issue-tree/:id`, `/burn-rate/:id`, `/lean-canvas/:id`, `/workshop/:id`, `/dashboard/:id`, …). New route: `/work`.
- AI only for Pro/Team: never render an AI action button for Free; Free sees the Guide tab and an upgrade note. A 402 from the server shows the existing `AIUpgradeNote`.
- Coach calls happen only on a user action ("Check my work", sending a question, "Turn into a pitch").
- No third-party network requests from the client except Firebase and the app's own API: fonts and icons are bundled. No `fonts.googleapis.com` anywhere.
- Tokens (exact): bg `#ffffff`, bg-soft `#f9fafb`, line `#eaecf0`, line-2 `#d0d5dd`, ink `#101828`, ink-2 `#475467`, ink-3 `#667085`, accent `#444ce7`, accent-hover `#3538cd`, accent-tint `#eef2ff`, success `#12b76a`, success-tint `#ecfdf3`, flag `#c8361c`, warn `#b54708`, warn-tint `#fffaeb`, glow-1 `#c7d7fe`, glow-2 `#fde4cf`, glow-3 `#d1fadf`; radii 10/16/22 px and pill; shadow `0 1px 2px rgba(16,24,40,.04), 0 12px 32px -14px rgba(16,24,40,.16)`. Inter for all text, IBM Plex Mono for numbers/money/counts/save status, Material Symbols Outlined icons.
- Copy: sentence case, plain verbs, no all-caps labels, buttons say what happens ("Download PDF", "Check my work").
- Accessibility: WCAG 2.1 AA contrast, visible focus ring (2px accent outline, 2px offset), every icon-only button has an `aria-label`, reduced motion respected.
- Layout works at 375 px wide (no sideways page scroll except inside a canvas).
- `npm test` (root: server + client) and `npm run build --prefix client` pass before every commit that touches code.
- Do not push until Task 17.

## Review Focus

1. **Old documents with missing or odd fields** (e.g. Lean Canvas saved with only 3 boxes, Burn Rate with `fixedCosts` items missing `amount`, Issue Tree nodes without `x/y`): pages must render with defaults and not crash. Tests: Tasks 13–15 render a "sparse" fixture as well as a full one.
2. **Fast edits then navigating away** within the 500 ms debounce: the pending save must flush on unmount, not be lost. Test: Task 5 `flushes pending save on unmount`.
3. **Save fails** (offline, 500): status shows "Not saved" with Retry, the user's edits stay on screen, Retry resends the latest data. Test: Task 5 `error then retry`.
4. **Free user on a framework page**: no AI buttons anywhere (coach tab, pitch, Check my work); upgrade note present. Test: Task 11 `free plan shows guide and upgrade note only`.
5. **Coach returns text that isn't valid suggestion JSON**: the reply still shows as plain text with no suggestions; nothing throws. Test: Task 4 `parseCoachReply falls back to plain text`.

---

### Task 1: Client test harness

**Files:**
- Modify: `client/package.json` (devDeps `vitest`, `@testing-library/react`, `@testing-library/user-event`, `@testing-library/jest-dom`, `jsdom`; script `"test": "vitest run"`)
- Create: `client/vitest.config.js` (jsdom environment, `setupFiles: ["./src/test/setup.js"]`, include `src/**/*.test.{js,jsx}`)
- Create: `client/src/test/setup.js` (imports `@testing-library/jest-dom/vitest`; stubs `window.matchMedia`, `ResizeObserver`, `window.print`)
- Create: `client/src/test/harness.test.jsx`
- Modify: root `package.json` script `"test": "node --test server/test/*.test.js && npm test --prefix client"`

- [ ] **Step 1:** Write `harness.test.jsx`: renders `<p>ok</p>` and asserts `screen.getByText("ok")` is in the document.
- [ ] **Step 2:** Run `npm test --prefix client`. Expected: FAIL (vitest not installed / no script).
- [ ] **Step 3:** Install the devDeps, add config, setup and scripts.
- [ ] **Step 4:** Run `npm test` at the root. Expected: 14 server tests pass, then 1 client test passes.
- [ ] **Step 5:** Commit `test(client): vitest + testing library harness; root npm test runs both`.

### Task 2: Design tokens and self-hosted fonts

**Files:**
- Modify: `client/src/index.css` (new `@theme`, remove both Google Fonts `@import`s, base styles: body font, focus ring, `.mono` utility via `--font-mono`)
- Modify: `client/package.json` (deps `@fontsource-variable/inter`, `@fontsource/ibm-plex-mono`, `material-symbols`)
- Modify: `client/src/main.jsx` (import `@fontsource-variable/inter`, `@fontsource/ibm-plex-mono/400.css`, `@fontsource/ibm-plex-mono/500.css`, `material-symbols/outlined.css`)
- Test: `client/src/test/tokens.test.js`

**Interfaces:**
- Produces Tailwind color names: `bg`, `bg-soft`, `line`, `line-2`, `ink`, `ink-2`, `ink-3`, `accent`, `accent-hover`, `accent-tint`, `success`, `success-tint`, `flag`, `warn`, `warn-tint`, `glow-1`, `glow-2`, `glow-3`; `--font-sans` Inter Variable; `--font-mono` IBM Plex Mono; `--radius-sm` 10px, `--radius-md` 16px, `--radius-lg` 22px; `--shadow-card` (the token shadow).
- Legacy aliases kept (used by unmigrated pages): `primary`→ink, `on-primary`→#fff, `secondary`→accent, `secondary-container`→accent-tint, `on-secondary-container`→accent, `surface`/`background`/`surface-bright`→bg-soft, `surface-container-lowest`→bg, `surface-container-low`/`surface-container`→bg-soft, `surface-container-high`/`-highest`/`surface-variant`→accent-tint, `on-surface`/`on-background`→ink, `on-surface-variant`→ink-2, `outline`→ink-3, `outline-variant`→line-2, `error`→flag, `error-container`→#fef3f2, `on-error-container`→flag, `tertiary*`→ink/ink-2.

- [ ] **Step 1:** Write `tokens.test.js` reading `src/index.css` as text (`fs`), asserting: contains `--color-accent: #444ce7`, `--color-ink: #101828`, `--color-bg-soft: #f9fafb`; does not contain `fonts.googleapis.com`; contains `--color-primary:` and `--color-on-surface-variant:` (aliases). And reading `src/main.jsx`: contains `@fontsource-variable/inter` and `material-symbols/outlined.css`.
- [ ] **Step 2:** Run `npm test --prefix client`. Expected: FAIL on the accent assertion.
- [ ] **Step 3:** Implement the tokens, aliases, imports. `Icon.jsx` keeps the `material-symbols-outlined` class (the package provides it).
- [ ] **Step 4:** Run tests and `npm run build --prefix client`. Expected: PASS; build has no request to Google in `dist/index.html` or CSS (`grep -r googleapis client/dist` prints nothing).
- [ ] **Step 5:** Commit `feat(app): marketing design tokens, self-hosted fonts and icons`.

### Task 3: Server lists all of a user's documents

**Files:**
- Modify: `server/jsonStore.js`, `server/mysqlStore.js` (`listDocuments(type, userId)`: when `type` is falsy, return all the user's documents, newest first)
- Modify: `server/index.js` (`GET /api/documents`: `type` optional)
- Modify: `client/src/api.js` (`listDocuments(type)`: omit `?type=` when no type)
- Test: `server/test/documents.test.js`

- [ ] **Step 1:** Test `listDocuments without a type returns all of the user's documents, newest first, and nobody else's`: create 2 docs of different types for `u1` and 1 for `u2` via the JSON store; assert `listDocuments(null, "u1")` has length 2, both `userId === "u1"`, sorted by `updatedAt` desc. Plus `listDocuments("okr","u1")` still filters.
- [ ] **Step 2:** `node --test server/test/documents.test.js`. Expected: FAIL (returns 0).
- [ ] **Step 3:** Implement in both stores (MySQL: `WHERE user_id = ? [AND type = ?] ORDER BY updated_at DESC`).
- [ ] **Step 4:** `npm test`. Expected: all pass.
- [ ] **Step 5:** Commit `feat(api): list all documents when no type is given`.

### Task 4: Document-aware coach with suggestions

**Files:**
- Create: `server/coach.js`
- Modify: `server/ai.js` (`/coach` route)
- Modify: `client/src/api.js` (`aiCoach` passes through `data`, `title`, `mode`)
- Test: `server/test/coach.test.js`

**Interfaces:**
- Produces `buildCoachMessages({ framework, guide, title, data, message, history, mode }) -> Array<{role, content}>`. `mode` is `"chat"` (default, today's behaviour) or `"check"` (review the document). When `data` is given, the system prompt includes it as JSON, truncated to 12,000 characters. In `"check"` mode, it instructs the model to answer as JSON `{"reply": string, "suggestions": [{"id": string, "title": string, "body": string, "action"?: {"type": string, "payload": object}}]}` with at most 4 suggestions, and lists the allowed action types passed in `allowedActions`.
- Produces `parseCoachReply(text) -> { reply: string, suggestions: Suggestion[] }`: parses JSON (also inside a ```json fence); drops suggestions missing `title` or `body`; on any failure returns `{ reply: text, suggestions: [] }`.
- Route response: `{ text, reply, suggestions }` (`text` kept for existing callers; equals `reply`).
- Request body adds optional `data`, `title`, `mode`, `allowedActions: string[]`. `message` becomes optional when `mode === "check"`.

- [ ] **Step 1:** Tests: `parseCoachReply reads fenced JSON` (input with ```json … ``` → 2 suggestions); `parseCoachReply falls back to plain text` (input "Consider seasonality." → `{reply:"Consider seasonality.", suggestions:[]}`); `drops suggestions without title or body`; `buildCoachMessages in check mode includes the document JSON and the allowed action types`; `buildCoachMessages truncates data over 12000 chars`; `chat mode without data matches today's system prompt shape` (first message role system, last message the user's message).
- [ ] **Step 2:** `node --test server/test/coach.test.js`. Expected: FAIL (module missing).
- [ ] **Step 3:** Implement `server/coach.js`; route uses it; `maxTokens` 700 in check mode.
- [ ] **Step 4:** `npm test`. Expected: all pass.
- [ ] **Step 5:** Commit `feat(ai): coach reads the document and can return suggestions`.

### Task 5: `useFrameworkDoc` and `usePlan`

**Files:**
- Create: `client/src/hooks/useFrameworkDoc.js`, `client/src/hooks/usePlan.js`
- Test: `client/src/hooks/useFrameworkDoc.test.jsx`, `client/src/hooks/usePlan.test.jsx`

**Interfaces:**
- `useFrameworkDoc({ source = "document", id, defaults }) -> { loading, notFound, doc, data, title, saveState, update, rename, retry }`
  - `source`: `"document"` (api.getDocument/updateDocument) or `"session"` (api.getSession/updateSession; `data` is the session object minus id/title, `title` its title).
  - `defaults`: optional `(storedData) => data` merged in memory only.
  - `update(next)`: `next` is a new data object or `(prev) => newData`; sets state immediately; schedules a save of `{ data }` 500 ms after the last call, always sending the latest data.
  - `rename(title)`: saves `{ title }` immediately (no debounce) if changed.
  - `saveState`: `"saved" | "saving" | "error"`. On error keeps local data; `retry()` resends the latest pending patch.
  - Pending save flushes on unmount.
  - Never calls update on load.
- `usePlan() -> { loading, plan: "free"|"pro"|"team", aiIncluded: boolean }` from `api.getBillingStatus()`, cached for the session in a module variable; on error returns `{ plan: "free", aiIncluded: false }`.

- [ ] **Step 1:** Tests with `vi.useFakeTimers()` and a mocked `api`: `loads without saving`; `debounces edits and sends the latest data once` (3 updates within 500 ms → 1 call with the third data); `functional update uses current data`; `rename saves title immediately`; `error then retry` (first call rejects → saveState "error", data kept; retry → called again with same data → "saved"); `flushes pending save on unmount`; `defaults fill missing fields in memory only` (no call on load, data has the default); `session source uses getSession/updateSession`. `usePlan`: Pro status → `aiIncluded true`; rejected → free.
- [ ] **Step 2:** `npm test --prefix client`. Expected: FAIL (modules missing).
- [ ] **Step 3:** Implement.
- [ ] **Step 4:** Run tests. Expected: PASS.
- [ ] **Step 5:** Commit `feat(app): useFrameworkDoc (load, debounced autosave, retry) and usePlan`.

### Task 6: Framework catalogue metadata

**Files:**
- Create: `client/src/catalog/goals.js`, `client/src/catalog/frameworkMeta.js`, `client/src/catalog/Glyph.jsx`, `client/src/catalog/goodLooksLike.js`
- Test: `client/src/catalog/catalog.test.js`

**Interfaces:**
- `GOALS: Array<{ key, label, icon, blurb }>` with keys and labels exactly: `root-cause` "Find the root of a problem", `make-a-case` "Make a case people say yes to", `money` "Plan the money", `compete` "Decide where to compete", `prioritise` "Decide what comes first", `team` "Lead and grow a team", `customers` "Customers and market".
- `FRAMEWORK_META: Record<toolKey, { goal: goalKey, glyph: GlyphKind, minutes: number, level: "Beginner"|"Intermediate"|"Advanced", keywords: string[] }>` covering every `tool` in `server/seed.js`.
- `GlyphKind`: `"tree" | "matrix" | "canvas" | "chart" | "list" | "table" | "timeline" | "cycle" | "funnel" | "pyramid" | "radar"`. `<Glyph kind size=30 />` renders the mockup-style SVG (stroke accent, glow-1 fill accent).
- `GOOD_LOOKS_LIKE: Record<toolKey, string[]>`: Wave 0 fills `issue_tree`, `burn_rate`, `lean_canvas` (3–4 bullets each, plain language); other keys absent (section hidden).
- `useWhen(tool)`: returns `frameworkGuides[tool]?.whenToUse` or the framework description.

- [ ] **Step 1:** Test: imports `frameworks` from `../../../server/seed.js`; asserts every `tool` has a `FRAMEWORK_META` entry whose `goal` is one of the 7 keys and whose `glyph` is a valid kind; every goal has at least 3 frameworks; `GOOD_LOOKS_LIKE` has the 3 sample keys.
- [ ] **Step 2:** Run. Expected: FAIL.
- [ ] **Step 3:** Write the tables (goal by what the user wants to get done; glyph by what they fill in; minutes/level from `read_time`/`complexity` in the seed).
- [ ] **Step 4:** Run. Expected: PASS.
- [ ] **Step 5:** Commit `feat(app): goals, framework metadata and glyphs`.

### Task 7: App shell

**Files:**
- Create: `client/src/components/shell/AppShell.jsx`, `Sidebar.jsx`, `BottomBar.jsx`, `PlanCard.jsx`
- Modify: `client/src/components/Layout.jsx` (renders `<AppShell collapsed={collapsed}>{children}</AppShell>`; prop `collapsed` default from localStorage `pp.sidebar`)
- Test: `client/src/components/shell/AppShell.test.jsx`

**Interfaces:**
- `<AppShell collapsed?: boolean>`: sidebar 232 px / 64 px rail; nav Home `/`, Library `/library`, My work `/work`; "Recent" = 5 newest of `api.listDocuments()` + `api.getSessions()` (title + framework name, link to its route via `routeFor(item)` from Task 10); `PlanCard` from `usePlan` (Free: "AI coach comes with Pro." + "See plans" → `/billing`; paid: plan name); Account link `/account`; collapse toggle button `aria-label="Collapse sidebar"`/"Expand sidebar", stored in localStorage. Below 768 px: sidebar hidden, `BottomBar` with Home, Library, My work, Account.

- [ ] **Step 1:** Tests (MemoryRouter at `/library`, mocked api/usePlan): Library link has `aria-current="page"`; Free plan shows "See plans" linking to `/billing`; Pro shows "Pro plan" and no "See plans"; clicking collapse stores `pp.sidebar = "collapsed"`; recent list shows newest item first.
- [ ] **Step 2:** Run. Expected: FAIL.
- [ ] **Step 3:** Implement per the mockup (screen 1).
- [ ] **Step 4:** Run tests + build. Expected: PASS.
- [ ] **Step 5:** Commit `feat(app): sidebar shell with recent work, plan card and phone bottom bar`.

### Task 8: Home

**Files:**
- Create: `client/src/catalog/suggest.js`
- Modify: `client/src/pages/Home.jsx` (rewrite)
- Test: `client/src/catalog/suggest.test.js`, `client/src/pages/Home.test.jsx`

**Interfaces:**
- `suggestFrameworks(text: string, frameworks: Framework[], limit = 3) -> Framework[]`: scores by keyword hits in `FRAMEWORK_META[tool].keywords`, name, description and `useWhen`; ties broken by featured then name; empty text → `[]`.

- [ ] **Step 1:** Tests: `"our sign-ups dropped"` puts `issue_tree` or `five_whys` first; `"how long will our cash last"` puts `burn_rate` first; `"decide whether to raise prices"` includes `pricing_packaging`; empty → `[]`. Home: Free user submits text → shows 3 suggestions, `api.aiRecommend` not called; Pro → `aiRecommend` called, its result shown; Pro with aiRecommend rejecting → falls back to keyword suggestions; "Pick up where you left off" shows 3 newest docs; 7 goal tiles link to `/library?goal=<key>`; clicking a suggestion's Start calls `startFrameworkSession`.
- [ ] **Step 2:** Run. Expected: FAIL.
- [ ] **Step 3:** Implement per mockup screen 1 (example chips fill the box; best fit card highlighted).
- [ ] **Step 4:** Run. Expected: PASS.
- [ ] **Step 5:** Commit `feat(app): home starts from the user's problem`.

### Task 9: Library

**Files:**
- Modify: `client/src/pages/Library.jsx` (rewrite)
- Create: `client/src/components/FrameworkPreview.jsx`
- Test: `client/src/pages/Library.test.jsx`

- [ ] **Step 1:** Tests: shows all frameworks with count "74 frameworks"; typing "runway" narrows to Burn Rate first; goal chip "Plan the money" shows only that goal and its count; `?goal=money` preselects it; Free shows "Coach on Pro" on cards, Pro doesn't; Preview opens a dialog (`role="dialog"`) with what it is / when to use it and a Start button, without calling `createDocument`; Start calls `startFrameworkSession`.
- [ ] **Step 2:** Run. Expected: FAIL.
- [ ] **Step 3:** Implement per mockup screen 2 (sort: most used = featured first, then A–Z; also A–Z and shortest first).
- [ ] **Step 4:** Run. Expected: PASS.
- [ ] **Step 5:** Commit `feat(app): library by goal with glyphs, preview and search`.

### Task 10: My work

**Files:**
- Create: `client/src/pages/MyWork.jsx`, `client/src/catalog/routes.js`
- Modify: `client/src/App.jsx` (route `/work`), `client/src/startTool.js` (export `TOOL_ROUTES: Record<tool, route>` derived from `TOOL_CONFIG`)
- Test: `client/src/pages/MyWork.test.jsx`

**Interfaces:**
- `routeFor(item) -> string`: documents → `/${TOOL_ROUTES[item.type]}/${item.id}`; sessions → `/workshop/${item.id}` (or `/dashboard/${item.id}` when `item.committed`).

- [ ] **Step 1:** Tests: lists documents and sessions together, newest first; search filters by title; framework filter; Rename (inline input, Enter saves via `updateDocument`/`updateSession`); Delete asks for confirmation in a dialog naming the title, then calls `deleteDocument`/`deleteSession` and removes the row; empty state text "Nothing here yet. Start from Home or the Library." with a link.
- [ ] **Step 2:** Run. Expected: FAIL.
- [ ] **Step 3:** Implement.
- [ ] **Step 4:** Run. Expected: PASS.
- [ ] **Step 5:** Commit `feat(app): my work page`.

### Task 11: The shared frame

**Files:**
- Create: `client/src/components/frame/FrameworkFrame.jsx`, `TopBar.jsx`, `StepsBar.jsx`, `CoachPanel.jsx`, `ExportMenu.jsx`, `PresentMode.jsx`, `frame-print.css`
- Test: `client/src/components/frame/FrameworkFrame.test.jsx`

**Interfaces:**
- `<FrameworkFrame tool title saveState onRename onRetry steps? currentStep? onStepChange? coachActions? onApplySuggestion? data exportOptions? answer?>{workArea}</FrameworkFrame>`
  - `steps: Array<{ key, label, done?: boolean }>`; omitted → no steps bar.
  - `coachActions: Array<{ type, label }>` the page can apply; `onApplySuggestion(suggestion)`.
  - `exportOptions: Array<{ label, onSelect }>` added under "Download PDF".
  - Renders inside `<Layout collapsed>`.
- TopBar: back link to `/library`, breadcrumb "Library / {framework name}", title button → inline input (Enter/blur saves via `onRename`, Esc cancels), save status (mono): "Saving…", "Saved", "Not saved" + Retry button.
- CoachPanel: tabs Guide / Coach. Guide: what it is, when to use, how to use (`frameworkGuides`), "What good looks like" (`GOOD_LOOKS_LIKE`, hidden if absent). Coach (Pro/Team): "Check my work" (calls `api.aiCoach({ tool, mode:"check", data, title, allowedActions })`), suggestion cards with Apply (only if `action.type` is in `coachActions`) and Dismiss, a question box (chat mode with `data`), "Turn into a pitch" (`api.aiNarrative`, result with Copy). 402 → `AIUpgradeNote`. Free: Coach tab shows the upgrade note; no AI buttons. Collapsible (`aria-label="Hide guide and coach"`); bottom sheet under 768 px.
- ExportMenu: "Download PDF" → `window.print()` with `frame-print.css` hiding chrome; extra options; Pro: "Turn into a pitch".
- PresentMode: fixed full-screen overlay showing the work area read-only (`inert` on inputs), title on top, Esc or "Exit" closes.

- [ ] **Step 1:** Tests: `rename saves on Enter and cancels on Escape`; `save status shows Retry when saveState is error and calls onRetry`; `steps bar marks current and done steps and calls onStepChange`; `free plan shows guide and upgrade note only` (no "Check my work", no "Turn into a pitch" anywhere); `pro check my work sends mode check with data and allowed actions`; `apply shows only for allowed action types and calls onApplySuggestion`; `402 shows the upgrade note`; `download PDF calls window.print`; `present mode opens and Escape closes it`; `guide shows what good looks like when present`.
- [ ] **Step 2:** Run. Expected: FAIL.
- [ ] **Step 3:** Implement per mockup screens 3–5 (top bar, steps bar, 320 px right panel).
- [ ] **Step 4:** Run tests + build. Expected: PASS.
- [ ] **Step 5:** Commit `feat(app): shared framework frame with guide, coach, export and present`.

### Task 12: Page test kit and dev gallery

**Files:**
- Create: `client/src/test/pageKit.jsx`, `client/src/fixtures/index.js` (+ one file per page: `issue_tree.js`, `burn_rate.js`, `lean_canvas.js`, each exporting `full` and `sparse`)
- Create: `client/src/dev/Gallery.jsx`; Modify `client/src/App.jsx` (route `/dev/gallery/:tool/:variant` only when `import.meta.env.DEV`)
- Test: `client/src/test/pageKit.test.jsx`

**Interfaces:**
- `renderFrameworkPage(Page, { path, route, fixture, plan = "free" }) -> { api, user, ...rtl }`: mocks `api.getDocument` → `{ id: "1", title, type, data: fixture }`, `api.updateDocument` recording calls, `usePlan`; renders in a MemoryRouter at `path` with `route`.
- `expectNoSaveOnOpen(api)` and `expectOriginalFieldsKept(original, saved)` (deep check: every key path in `original` exists in `saved` with an equal value, except paths the test names as edited).
- Gallery renders the page with fixture and a mock api (no auth), so pages can be screenshotted locally.

- [ ] **Step 1:** Test `expectOriginalFieldsKept` passes when a field is added and fails when one is removed or changed.
- [ ] **Step 2:** Run. Expected: FAIL.
- [ ] **Step 3:** Implement; fixtures use the mockup's sample content; `sparse` = minimal old-style data (`{}` for Lean Canvas, `{ cashBalance: 1000 }` for Burn Rate, one root node without `x`/`y` for Issue Tree).
- [ ] **Step 4:** Run. Expected: PASS. `npm run build --prefix client` output contains no `Gallery` code (`grep -r "dev/gallery" client/dist` prints nothing).
- [ ] **Step 5:** Commit `test(app): page test kit, fixtures and dev-only gallery`.

### Task 13: Issue Tree redesign

**Files:**
- Modify: `client/src/pages/IssueTree.jsx`, `client/src/components/TreeCanvas.jsx` (restyle to tokens; keyboard: Tab adds child, Enter adds sibling, Delete removes a non-root selected node; node `status` tag)
- Modify: `client/src/catalog/goodLooksLike.js` (issue_tree copy, if not done in Task 6)
- Test: `client/src/pages/IssueTree.test.jsx`

**Interfaces:** consumes `useFrameworkDoc`, `FrameworkFrame`, page kit. Node gets optional `status: "test" | "ruled"`. Steps: Frame the question (root text not default), Break it down (≥2 branches), Check it's MECE, Pick what to test (≥1 node with status "test"). Coach actions: `{ type: "add_branch", label: "Add as a branch" }` (payload `{ parentText?, text }`; parent found by text, else root).

- [ ] **Step 1:** Tests: renders full and sparse fixtures; no save on open; editing a node's text saves and keeps all original fields; marking "Test it" sets `status: "test"` only on that node; Tab on a selected node adds a child; applying an `add_branch` suggestion adds a node under the root; steps reflect progress.
- [ ] **Step 2:** Run. Expected: FAIL.
- [ ] **Step 3:** Implement per mockup screen 3.
- [ ] **Step 4:** Run. Expected: PASS.
- [ ] **Step 5:** Commit `feat(app): issue tree redesign`.

### Task 14: Burn Rate redesign

**Files:**
- Create: `client/src/pages/burnRate/model.js`, `client/src/pages/burnRate/CashChart.jsx`
- Modify: `client/src/pages/BurnRate.jsx`
- Test: `client/src/pages/burnRate/model.test.js`, `client/src/pages/BurnRate.test.jsx`

**Interfaces:**
- `project(data, months = 18) -> { netBurn, costs, revenue, runwayMonths: number | Infinity, runOutMonthIndex: number | null, series: number[] }` with revenue growing by optional `data.revenueGrowthPct` (default 0) per month; variable costs as stored today (read their current shape from `BurnRate.jsx` and keep it).
- `levers(data) -> Array<{ label, gainMonths }>` sorted desc: revenue growth +2 points, remove the largest fixed cost, halve the largest variable cost, each fixed cost −10%; only levers with `gainMonths > 0`; runway `Infinity` handled (no levers, message "You're not burning cash").
- New optional field: `revenueGrowthPct`.

- [ ] **Step 1:** Model tests with hand-computed numbers: cash 590000, revenue 12400, costs 54000, growth 0 → runway 14.18 (to 2 dp) months; growth 4% gives a longer runway than 0%; revenue ≥ costs → `Infinity` and `runOutMonthIndex null`; levers sorted by gain. Page tests: full and sparse fixtures render; no save on open; changing revenue saves and keeps fields; answer card shows runway and run-out month.
- [ ] **Step 2:** Run. Expected: FAIL.
- [ ] **Step 3:** Implement per mockup screen 4 (chart: plain SVG, accent line, flag dot at run-out, dashed line for the top lever).
- [ ] **Step 4:** Run. Expected: PASS.
- [ ] **Step 5:** Commit `feat(app): burn rate redesign with runway levers`.

### Task 15: Lean Canvas redesign

**Files:**
- Modify: `client/src/pages/LeanCanvas.jsx`
- Test: `client/src/pages/LeanCanvas.test.jsx`

**Interfaces:** keeps the 9 existing keys (`problem`, `solution`, `keyMetrics`, `uniqueValueProp`, `unfairAdvantage`, `channels`, `customerSegments`, `costStructure`, `revenueStreams`) and any other fields the page stores today (`existingAlternatives`, `earlyAdopters`, `highLevelConcept`), in their current value types. Fill order: customerSegments 1, problem 2, uniqueValueProp 3, solution 4, channels 5, revenueStreams 6, costStructure 7, keyMetrics 8, unfairAdvantage 9. `boxStatus(text) -> "empty" | "draft" | "strong"` (empty: blank; draft: < 40 chars; strong: otherwise). New optional field `riskiestAssumption`. Steps: Customer and problem (1–2 filled), Your offer (3–5), The money (6–7), Find the riskiest part (`riskiestAssumption` set). Coach action `{ type: "set_box", label: "Use this" }` (payload `{ key, text }`, key must be one of the 9).

- [ ] **Step 1:** Tests: full and sparse render; no save on open; editing a box saves and keeps all original fields; meter reads "6 of 9 boxes filled" for the full fixture; status dots match `boxStatus`; `set_box` with an unknown key is ignored.
- [ ] **Step 2:** Run. Expected: FAIL.
- [ ] **Step 3:** Implement per mockup screen 5.
- [ ] **Step 4:** Run. Expected: PASS.
- [ ] **Step 5:** Commit `feat(app): lean canvas redesign`.

### Task 16: Sign in, Sign up, Billing, Account

**Files:**
- Modify: `client/src/pages/SignIn.jsx`, `SignUp.jsx`, `Billing.jsx`, `Account.jsx`
- Test: `client/src/pages/auth.test.jsx`

- [ ] **Step 1:** Tests: Sign up still shows the Terms and Privacy links and the 18+ line, and submit calls `signup`; Sign in error shows a plain message ("That email and password don't match. Try again or reset your password."); Billing shows the current plan from `getBillingStatus`; Account still offers "Delete account" behind a confirmation.
- [ ] **Step 2:** Run. Expected: FAIL on the new copy/structure.
- [ ] **Step 3:** Restyle to the tokens (auth: centered card on bg-soft with the marketing glow, brand mark); behaviour unchanged.
- [ ] **Step 4:** Run. Expected: PASS.
- [ ] **Step 5:** Commit `feat(app): sign in, sign up, billing and account in the new design`.

### Task 17: Verify and deploy Wave 0

- [ ] **Step 1:** `npm test` (root) and `npm run build --prefix client`. Expected: all pass.
- [ ] **Step 2:** Start the client dev server (add a `client` entry to `.claude/launch.json` if missing) and screenshot `/dev/gallery/<tool>/full` for the 3 pages plus Home, Library, My work at 1440 and 375 px. Check: no sideways page scroll at 375, focus ring visible on Tab, reduced motion.
- [ ] **Step 3:** Lighthouse accessibility on the gallery pages and Home: ≥ 95.
- [ ] **Step 4:** Spot-check 5 unmigrated pages (Okr, Raci, Porter, Scqa, Workshop) in the gallery-less dev app or by reading: they render with the alias tokens, nothing invisible (white on white).
- [ ] **Step 5:** Final whole-branch review (fresh reviewer), fix Critical/Important with tests.
- [ ] **Step 6:** Push `main`; after Hostinger deploys, check `/api/health` is ok and mysql, the app loads, and send the owner the screenshots.
