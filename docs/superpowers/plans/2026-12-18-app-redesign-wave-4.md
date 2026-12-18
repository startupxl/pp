# App Redesign Wave 4 (Finance, Research, Operations, People) Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Move the 14 Finance, Research, Operations and People pages onto the Wave 0 frame and design. Each page gets an answer-first layout, lists you can actually edit, and tests that protect saved work.

| Area | Pages (tool) |
|---|---|
| Finance | Cash Flow Projection (`cash_flow_projection`), P&L Forecast (`pl_forecasting`), Equity (`equity_management`), Investor Relations (`investor_relations`) |
| Research | Empathy Map (`empathy_map`), Jobs to Be Done (`jtbd_workshop`), Customer Journey (`customer_journey`), User Persona (`user_persona`) |
| Operations | Customer Health (`customer_health_scorecard`), Team Capacity (`team_capacity_heatmap`), Compliance (`compliance_hub`) |
| People | Onboarding Roadmap (`onboarding_roadmap`), Hiring Scorecard (`hiring_scorecard`), Recruitment Funnel (`recruitment_funnel`) |

**Architecture:** Same as Waves 1–3.
- Each page drops its own load, save and header code for `useFrameworkDoc` + `<FrameworkFrame>`.
- Its existing analysis moves into a pure `pages/<camel>/model.js`, pinned by tests, with the same formula and made safe for odd values.
- Task 1 adds what these pages repeat:
  - safe number helpers and money/percent formatting;
  - a list of plain strings (Empathy Map, JTBD, Journey, Persona);
  - a checklist you can add to, rename and remove from (Compliance, Onboarding, Investor Relations);
  - a plain progress bar.
- The Investor Relations `AIAssistPanel` and every "Deterministic heuristic" label on screen go. The frame's Coach and "Turn into a pitch" replace them.

**Tech Stack:** React 19, React Router 7, Tailwind 4 tokens, Vitest + React Testing Library.
- The page kit (`client/src/test/pageKit.jsx`): `standardPageTests`, `renderFrameworkPage`, `lastSavedData`, `expectOriginalFieldsKept`, `expectNoSaveOnOpen`, `frameReady`, `applyCoach`.
- The dev gallery, and `scratchpad/reg.py <tool> <Component>` for fixture and gallery registration.
- Blocks from earlier waves: `AnswerCard`, `Stat`, `ItemList`, `NumberField`, `EmptyHint`, `ProgressField`, `RatingField`, `ChoiceCell`, `CheckList`, `LineField`; helpers `lib/text.js` (`has`, `appendText`, `joinFilled`).

**Spec:** `docs/superpowers/specs/2026-12-17-app-redesign-design.md`: the "Each framework's contents" principles and Waves table row 4. Earlier plans and their rulings: `docs/superpowers/plans/2026-12-17-app-redesign-wave-{1,2}.md`, `docs/superpowers/plans/2026-12-18-app-redesign-wave-3.md`.

## Decisions this plan makes (the owner sees these before execution)

1. **Lists become editable.** Five of these pages show lists you can't change: Customer Health (accounts, renewals, expansions), Team Capacity (departments, weeks), Compliance (frameworks, controls, documents, deadlines), Onboarding (phases, tasks, contacts) and Recruitment (stages, sources). Investor Relations, P&L and Hiring have rows you can add but not edit. Every list these pages show gets add, edit and remove. The stored shape doesn't change: new rows look like the old ones.
2. **No claims the app can't back up.**
   - Investor Relations' "Secure Document Vault" and Compliance's "Document Vault" store names only, so they become "Documents" with the note "Names only. Files aren't stored here."
   - Investor Relations' "Recent Stakeholder Activity" (sample people "accessing the vault") becomes an "Investor log" the person writes themselves. New documents start with an empty log.
   - Update-section notes that say "Auto-generated" or "(synced)" are reworded for new documents. Stored text is shown as stored.
3. **Relative months.** P&L shows "Month 1 … Month 12" instead of JAN–DEC, because the forecast starts from today's numbers and not from January.

## Global Constraints

- **Stored data stays compatible.**
  - Every field a page saves today keeps its name, type and meaning; new fields are optional.
  - Opening a document never saves.
  - Fields a page no longer shows stay in the data untouched, e.g. Customer Health `accounts[].tier` if not shown, Investor Relations `activity[].status`.
- **Defaults fill data in memory only**, through `useFrameworkDoc`'s `defaults`. Each page's old `defaultData()` is merged the same way as today (`{ ...defaultData(), ...stored }`), plus Customer Journey's "stages missing or empty" rule. Exceptions are listed per page.
- **Computed output keeps its formula and thresholds.** Only how it's shown changes.
  - Values that aren't finite numbers count as 0 (`num`), except where a page says "blank means not set" (a score nobody entered). Those are skipped, like Wave 3's Communication Audit.
  - Labels become sentence case ("At risk", "Strong hire", "Next 7 days"); stored values keep their spelling.
  - An infinite runway shows "No run-out", never "Infinity".
- **Nothing rule-based is called "AI".** No "AI", "Insight", "Insight Engine", sparkle icons or "auto-generated" on rule-based text. The Free plan has no AI buttons. Coach and "Turn into a pitch" come only from the frame (Pro/Team).
- **Coach actions follow the Wave 1 contract.**
  - `coachActions=[{type,label,payload}]`, where `payload` is a string naming the exact keys the page reads.
  - `onApplySuggestion(s)` returns `true` when applied and `false` otherwise.
  - Text is appended, never overwriting. Enum values in payloads are checked with `Object.hasOwn` or an explicit list.
  - Names are matched trimmed and case-insensitive.
- **Lists are edited and removed by position, never by `id`**, so old items without ids are safe.
  - Edits use `update((d) => …)` and read the list from `d`, never from the render.
  - Remove buttons are named by position where text can repeat: "Remove Says 2", not "Remove <text>".
- **Tokens only** (`ink*`, `line*`, `bg*`, `accent*`, `success*`, `flag*`, `warn*`, `glow-*`).
  - Small green text uses `success-ink`. Status is never shown by colour alone: every badge has text.
  - No old token names, no hex colours, no `amber-*`/`green-*`/`red-*` utilities.
- **Layout and accessibility:**
  - No sideways page scroll at 375 px. Wide grids (Team Capacity, Customer Health accounts, Customer Journey) scroll inside a `relative overflow-x-auto` wrapper, or stack on phones.
  - Every control is reachable and named. Checklist rows are real checkboxes.
  - No hover-only buttons. No component is defined inside another component's render.
- **Money** uses `$` and en-US grouping, as Burn Rate does. A negative amount shows "-$1,200".
- **Copy:** plain, sentence case, no em dashes in new copy. Labels stored in the data are shown as stored.
- **Shipping:** Wave 4 ships only when `npm test` (server + client) and `npm run build --prefix client` pass. Pushing `main` deploys: no push until Task 9, and then only with the owner's go-ahead.

## Review Focus

1. **Numbers that aren't numbers.** Expected: no `NaN`, `Infinity` or crash.
   - Cases: Cash Flow `inflow: ""`; an Equity holder with `shares: "4,500,000"` or no `name`/`type`; Customer Health `arr` missing and `score: ""`; Hiring `rating` missing; Recruitment `count: ""` with the previous stage at 0; Investor Relations `runwayMonths: ""`.
   - Test: each page's sparse fixture and its "odd values" test; `standardPageTests` asserts no NaN/Infinity/undefined.
2. **Missing nested lists crashed the old pages.** Expected: the page renders and the item stays editable.
   - Cases: a Compliance framework with no `items`, an Onboarding phase with no `tasks`, a Team Capacity department with no `hours`, Investor Relations with no `updateSections`.
   - Test: each model's "missing list doesn't throw" test, plus the page's odd-values test.
3. **Values outside the known set.** Expected: shown, not crashing, not saved on open.
   - Cases: P&L `scenario: "wild"` (the old page crashed on `SCENARIOS[x].label`), Hiring `recommendation: "maybe"`, Compliance `urgency: "Someday"`, Equity `type: "SAFE"`, Expansion `type: "Partner"`.
   - Tests: P&L "an unknown scenario shows Moderate and doesn't save"; Compliance "an unknown urgency is shown as stored".
4. **Plain-string lists with duplicates.** Expected: editing or removing one changes exactly that position.
   - Cases: two identical Empathy "Says" notes, two identical JTBD functional jobs, two identical Persona pain points.
   - Test: `StringList` block tests plus Empathy "removing the second of two identical notes keeps the first".
5. **Edits that touch several lists at once.** Expected: every other field is kept.
   - Cases: adding or removing a Team Capacity week changes `weeks` and every department's `hours`; removing a Compliance framework; adding a funnel stage.
   - Test: Team Capacity "removing week 2 removes that hour from every department and keeps the rest".

---

### Task 1: Shared pieces and "what good looks like" for Wave 4

**Files:**
- Create: `client/src/lib/num.js`, `client/src/lib/format.js`, `client/src/components/blocks/StringList.jsx`, `CheckItems.jsx`, `Bar.jsx`
- Modify: `client/src/components/blocks/index.js`, `client/src/catalog/goodLooksLike.js`
- Test: `client/src/lib/num.test.js`, `client/src/lib/format.test.js`, `client/src/components/blocks/blocks.test.jsx`, `client/src/catalog/catalog.test.js`

**Interfaces (Produces):**
- `num(v) → number`: `Number(v)` when finite, else 0. `""`, `null`, `undefined`, `"abc"` and `"4,500,000"` give 0.
- `numOrNull(v) → number | null`: null for `""`, `null`, `undefined` and non-finite values; `"70"` gives 70.
- `money(n) → string`: `"$24,500"`, `"-$1,200"`; rounds to whole dollars; non-numbers show `"$0"`.
- `pct(n, digits = 0) → string`: `"52%"`, `pct(0.968, 1)` gives `"1.0%"`; non-finite gives `"—"`.
- `StringList({ label, items, onChange, placeholder, addLabel = "Add", empty })`
  - `ul aria-label={label}`. Each item is a `LineField` named `"<label> N"` with a remove button named `"Remove <label> N"`.
  - The add form has an input named `"New <label lowercased>"` and a submit button named `"Add to <label>"`. Blank text adds nothing; Enter adds.
  - `onChange(nextArray)`; items are edited by position. Non-string items are shown with `String(v ?? "")` and kept as stored until edited.
- `CheckItems({ label, items, onChange, nameKey = "label", hintKey, idPrefix = "c" })`
  - `ul aria-label={label}`. Each row is a real checkbox (accessible name = the item's text, or `"<label> N"` when blank), a `LineField` named `"<label> N"` to rename it, the hint below when `hintKey` is set, and "Remove <label> N".
  - Toggling sets `done` on that position only and keeps every other field of the item.
  - The add form ("New <label lowercased>", button "Add to <label>") appends `{ id: `${idPrefix}${Date.now()}`, [nameKey]: text, done: false }`.
- `Bar({ value, max = 100, tone = "accent", className })`: an `aria-hidden` track and fill, width clamped to 0–100% of `max`. Tones: `accent`, `success`, `warn`, `flag`, `glow` (for dark cards).

- [ ] **Step 1: Write the failing tests**
  - `num`/`numOrNull`: the values above.
  - `money(-1200)` is `"-$1,200"`; `money("x")` is `"$0"`; `pct(52.33)` is `"52%"`; `pct(Infinity)` is `"—"`.
  - StringList: renders "Says 1" and "Says 2" fields; removing "Says 2" of `["Loves it","Loves it"]` calls `onChange(["Loves it"])`; adding "Hates waiting" appends it; blank adds nothing; editing "Says 1" replaces position 0 only.
  - CheckItems: toggling item 2 of three calls `onChange` with only `[1].done` flipped and its `note` field kept; rename and remove work by position; adding gives `done: false`.
  - Bar: `value 150` gives width 100%; `value -5` gives 0%.
  - Catalog: `WAVE4` (the 14 tools) each have 3–5 "what good looks like" points under 140 characters.
- [ ] **Step 2: Run** `npx vitest run src/lib src/components/blocks src/catalog`. Expected: the new tests FAIL (missing modules and entries).
- [ ] **Step 3: Implement** the helpers and blocks, export them from `blocks/index.js`, and write the 14 `GOOD_LOOKS_LIKE` entries: concrete, plain, one sentence each.
- [ ] **Step 4: Run** the same command. Expected: PASS.
- [ ] **Step 5: Commit** `feat(app): Wave 4 shared blocks and what-good-looks-like copy`.

---

Each page task below follows the same steps:
1. Fixture `client/src/fixtures/<tool>.js` (a realistic `full` and `sparse = {}`), registered with `reg.py`.
2. Failing model tests and page tests (`standardPageTests` plus the listed tests). Run them and watch them FAIL.
3. Implement the model, then the page.
4. Run them and watch them PASS.
5. Check the gallery at 1440 and 375 for both fixtures: no sideways scroll, nothing cut off.
6. Commit as named.

### Task 2: Cash Flow Projection and P&L Forecast

**Cash Flow** (`cash_flow_projection`, `{ startingBalance, months: [{ id, label, inflow, outflow, forecast }], lowCashThreshold, paymentDelayDays, costIncreasePct }`)
- **Layout:**
  - AnswerCard "Cash outlook".
    - With a low month: value "Below your floor in <label>", sub "Balance <money> against a floor of <money>."
    - Otherwise: value `money(endingBalance)`, sub "Ending balance. Stays above your <money> floor every month."
  - Stats: "Average in", "Average out", "Ending balance".
  - Settings row: `NumberField` "Starting balance" ($) and "Low-cash floor" ($).
  - Months table (stacked cards on phones):
    - per row: `LineField` "Month N", `NumberField` "Money in, <label>" and "Money out, <label>", then net, balance, and a status badge with text: "Healthy", "Spending more than earning" (was Stable) or "Low cash" (was Alert);
    - a "Forecast" tag when `forecast` is true;
    - "Remove month N".
  - Add form: label, in, out. Blank label adds nothing. New rows have `forecast: true`, as today.
  - "What if" card: `NumberField` "Customers pay late by (days)" and "Costs go up by (%)".
    - Results: "Runway changes by X months" (signed, one decimal) and "Keep at least <money> in reserve".
    - Infinite runways show "No run-out".
- **Steps:** none.
- **Model:** `analyzeCashFlow` unchanged, using `num`; plus `STATUS_TEXT`.
- **Tests:**
  - Model: the default months give balances 27800, 26400, 13400, 17900 and statuses Healthy, Stable, Stable, Healthy.
  - Model: `lowCashThreshold: 15000` gives `lowCashRow.label` "Oct".
  - Model: `costIncreasePct: 10` makes Oct's outflow 24200.
  - Model: `{ months: [{ label: "Jan", inflow: "" }] }` gives no NaN.
  - Page: editing Oct's money out saves only `months.2.outflow`, as a Number.
  - Page: removing the second of two months both labelled "Sep" keeps the first.
  - Page: a document with no spending shows "No run-out", not "Infinity".
- **Coach:** `add_month` "Add this month", payload `{"label", "inflow", "outflow"}`. Numbers use `num`; a blank label returns false.

**P&L Forecast** (`pl_forecasting`, `{ revenueLines: [{ id, label, amount }], expenseLines: [...], scenario: "conservative"|"moderate"|"aggressive", targetMargin }`)
- **Layout:**
  - AnswerCard "Net margin": value `margin` to one decimal + "%". Sub: "Target <t>%: on target" / "close to target" / "below target" (from `health` High / Moderate / Low).
  - Stats: "Revenue, next 12 months" and "Profit before tax, next 12 months" (`ebitda`).
  - A 12-bar chart of monthly revenue with expenses overlaid, labelled "Month 1" to "Month 12". It is `role="img"` with an aria-label naming month 1 and month 12 revenue.
  - Radiogroup "Growth scenario": Conservative / Moderate / Aggressive, each with its hint reworded ("5% growth a month, profit first", "12% a month, balanced", "20% a month, growth first").
  - `ItemList` "Revenue" and `ItemList` "Costs": fields label and amount ($). Rows are now editable, not only removable.
  - `NumberField` "Target margin" (%).
- **Steps:** none.
- **Model:** `SCENARIOS`; `analyzePl` unchanged, using `num`, with an unknown scenario growing at the moderate rate as today. Plus `scenarioKey(data)`, which is the stored scenario when known, else "moderate", and is used for display only.
- **Tests:**
  - Model: revenue 42000, costs 22000, moderate gives annual revenue ≈1,013,592, EBITDA ≈667,442 and margin ≈65.85.
  - Model: conservative with 10000/9000 gives margin ≈24.16; with target 22 that is health "High".
  - Page: "an unknown scenario shows Moderate and doesn't save" (`scenario: "wild"`).
  - Page: choosing Aggressive saves only `scenario`.
  - Page: editing the first cost's amount saves only `expenseLines.0.amount`.
- **Coach:** `add_line` "Add this line", payload `{"kind": one of ["revenue","expense"], "label", "amount"}`. An unknown kind returns false.

Commit: `feat(app): Cash Flow and P&L Forecast in the new design`.

### Task 3: Equity and Investor Relations

**Equity** (`equity_management`, `{ shareholders: [{ id, name, type, shares }], esopPoolShares, newRoundShares, newRoundHolderName }`)
- **Layout:**
  - AnswerCard "Founders own": `pct(founderPct, 1)`. Sub: "Investors <x>%. Option pool <y>%. <total> shares." Below it: "Founders are common shareholders with "Founder" in their name."
  - A stacked ownership bar with a legend: one segment per holder plus the pool, each named in text with its %.
  - Cap table rows:
    - `LineField` "Shareholder N", a `<select>` "Share class, <name>" (Common, Preferred (A), Preferred (B), plus the stored value when it's another), `NumberField` "Shares, <name>", the ownership %, and "Remove shareholder N";
    - an add form.
  - `NumberField` "Option pool shares".
  - "Model a new round" card: "New investor" name and "New shares".
    - Results: "<name> would own X%", a before/after % column per holder, and "Existing holders lose X points on average".
- **Steps:** none.
- **Model:** `analyzeEquity` unchanged, using `num` and `String(h.name ?? "")` / `String(h.type ?? "")`.
- **Tests:**
  - Model: the defaults give 17,200,000 shares, founders ≈52.33%, investors ≈33.72% and the pool ≈13.95%.
  - Model: `newRoundShares: 2000000` gives the new investor ≈10.42% and Jane ≈23.44%.
  - Model: a holder with no name or type and `shares: "4,500,000"` doesn't throw and counts 0 shares.
  - Page: editing Aether Capital's shares saves only `shareholders.2.shares`.
  - Page: a stored type "SAFE" shows "SAFE" selected.
- **Coach:** `add_shareholder` "Add to the cap table", payload `{"name", "type": one of ["Common","Preferred (A)","Preferred (B)"], "shares"}`.

**Investor Relations** (`investor_relations`, `{ runwayMonths, capTable: [{ id, holder, pct }], updateSections: [{ id, name, note, done }], documents: [{ id, name, type }], activity: [{ id, name, org, action, date, status }] }`)
- **Layout:**
  - AnswerCard "Investor update": `updateProgress`% ready. Sub: "N of M sections done."
  - Stat "Runway": a `NumberField` "Runway (months)" with a text flag: "Critical: under 6 months", "Watch: under 12 months" or "Healthy". This is new: the old page showed it but you couldn't edit it.
  - Stat "Founder ownership" with "Dilution risk: high / moderate / low".
  - "Monthly update": `CheckItems` on `updateSections` (nameKey `name`, hintKey `note`).
  - "Ownership": rows with holder and % (`NumberField`), add/remove, and a total line "Adds up to X%". The total line is `warn` with an icon when it isn't 100.
  - "Documents": name, a type select (PDF, Doc, Slides, Sheet), add/remove, and the note "Names only. Files aren't stored here."
  - "Investor log": `ItemList` with fields name, org, action and date. `status` is kept but not shown.
- **Steps:** none.
- **Model:** `analyzeInvestorRelations` unchanged, using `num` and missing lists treated as `[]`.
  - Ruling: a blank `runwayMonths` gives `runwayFlag: null`, shown as "—", instead of "critical".
  - Defaults for new documents: `activity: []`; section notes "Highlights since the last update", "Active users, MRR, churn" and "Where you need investor help".
- **Tests:**
  - Model: the defaults give updateProgress 67 and dilutionRisk "moderate" (founders 52.4); founder 45 gives "high" and 65 gives "low".
  - Model: `{ updateSections: undefined }` gives progress 0 without throwing.
  - Page: ticking "The Ask" saves only `updateSections.2.done`.
  - Page: a stored `activity` keeps every field, including `status`, after editing an org.
  - Page: "Ownership" with 52.4/28.1/11.5 shows "Adds up to 92%" with the warning.
  - Page: no "AI" text and no AIAssistPanel.
- **Coach:** `add_update_section` "Add to the update", payload `{"name", "note"}`.

Commit: `feat(app): Equity and Investor Relations in the new design`.

### Task 4: Empathy Map and Jobs to Be Done

**Empathy Map** (`empathy_map`, `{ personaName, says: [str], does: [str], thinks: [str], feels: [str], pains: [str], gains: [str] }`)
- **Layout:**
  - AnswerCard "Empathy score": `empathyScore` / 100. Sub: the insight, reworded to sentence case with no em dash. The pain-dominant line becomes "More pains than gains (3 vs 1). Remove the biggest frustration before pitching anything new."
  - Input "Who is this about?" (`personaName`).
  - The classic 2×2, each quadrant a `StringList`: Says (top left), Thinks (top right), Does (bottom left), Feels (bottom right). Each has a one-line prompt and an example placeholder.
  - Below: `StringList` "Pains" and `StringList` "Gains", side by side (stacked on phones).
- **Steps:** "Who" (personaName filled), "Four quadrants" (all four have a note), "Pains and gains" (both have one). Choosing a step scrolls to it.
- **Model:** `analyzeEmpathy` unchanged, with non-array areas treated as `[]`.
- **Tests:**
  - Model: one note in each quadrant plus one pain and one gain give 88.
  - Model: pains 3 and gains 1 give the "More pains than gains" line.
  - Model: `says: "x"` (not an array) doesn't throw.
  - Page: removing the second of two identical "Says" notes keeps the first.
  - Page: editing "Feels 1" saves only `feels.0`.
- **Coach:** `add_note` "Add to the map", payload `{"area": one of ["says","thinks","does","feels","pains","gains"], "text"}`.

**Jobs to Be Done** (`jtbd_workshop`, `{ jobStories: [{ id, when, want, so }], functionalJobs: [str], emotionalJobs: [str], socialJobs: [str], opportunities: [{ id, name, importance 1–10, satisfaction 1–10 }] }`)
- **Layout:**
  - AnswerCard "Top opportunity": the top-ranked name, else "Score an opportunity to see where to focus." Sub: "Score X of 20. N underserved, where importance beats satisfaction by 3 or more."
  - "Job stories": each story is three `LineField`s, "When, story N", "I want to, story N" and "So I can, story N". The sentence reads beside it: "When …, I want to …, so I can …". Remove, and an add form.
  - "Jobs": three `StringList`s, Functional, Emotional and Social (stacked on phones).
  - "Opportunities": rows with name, `NumberField` "Importance, <name>" and "Satisfaction, <name>" (min 1, max 10), the score, and an "Underserved" badge with text. Stored order. Add/remove.
- **Steps:** "Job stories", "Jobs", "Opportunities", each done when it has an item.
- **Model:** `analyzeJtbd` unchanged, using `num`.
- **Tests:**
  - Model: importance 9 and satisfaction 4 give score 14, underserved; 7 and 6 give 8, not underserved; the top is the first.
  - Page: editing story 1's "So I can" saves only `jobStories.0.so`.
  - Page: removing the second of two identical functional jobs keeps the first.
- **Coach:** `add_job_story` "Add this job story", payload `{"when", "want", "so"}`; `add_opportunity` "Score this opportunity", payload `{"name", "importance", "satisfaction"}`, with both clamped to 1–10.

Commit: `feat(app): Empathy Map and Jobs to Be Done in the new design`.

### Task 5: Customer Journey and User Persona

**Customer Journey** (`customer_journey`, `{ stages: [{ id, name, subtitle, actions: [str], feelings, touchpoints: [str], friction 0–100 }] }`)
- **Layout:**
  - AnswerCard "Journey health": `journeyHealth` / 100. Sub: "Most friction: <stage> (<f>%)."
  - A friction strip: one bar per stage, labelled with the stage name and "Low / Medium / High friction" text (≥60 High, ≥35 Medium).
  - Stage columns, side by side on desktop inside `overflow-x-auto`, stacked on phones. Each column has:
    - the name (stored, shown as is) and a `LineField` "Subtitle, <name>";
    - `StringList` "Actions, <name>";
    - textarea "Thinking and feeling, <name>";
    - `StringList` "Touchpoints, <name>";
    - `ProgressField` "Friction, <name>" (step 5).
- **Steps:** none.
- **Model:** `analyzeJourney` unchanged, using `num`. Defaults: the five stages when `stages` is missing or empty, in memory only.
- **Tests:**
  - Model: friction 20/30/25/15/10 gives health 80 and riskiest Consideration.
  - Model: a stage with no `actions` and `friction: ""` doesn't throw.
  - Page: adding an action to Purchase saves only `stages.2.actions`.
  - Page: moving Onboarding friction to 60 saves a Number at `stages.3.friction`.
- **Coach:** `add_to_stage` "Add to this stage", payload `{"stage": "stage name", "kind": one of ["action","touchpoint"], "text"}`. An unknown stage or kind returns false.

**User Persona** (`user_persona`, `{ name, role, ageRange, location, keyConcern, motivations: [{ id, title, description }], dayInLife: [{ id, time, activity }], painPoints: [str], quote }`)
- **Layout:**
  - AnswerCard "Persona complete": `completeness`%. Sub: "Still missing: …" from a new `missingParts(data)` (name, role, key concern, quote, motivations, a day in the life, pain points), or "Ready to share."
  - Profile card (left on desktop): name, role, age range, location, key concern, and quote as inputs and textareas with plain labels.
  - `ItemList` "Motivations" (title, description) and `ItemList` "A day in the life" (time, activity).
  - `StringList` "Pain points".
  - "How to win them": for each pain point, the pain and its angle. Reworded without the em dash: "De-risk with proof: case studies, guarantees or a low-commitment trial."
- **Steps:** "Profile", "Motivations", "Day in the life", "Pain points", each done when it has content.
- **Model:** `analyzePersona` unchanged, with `String(p ?? "")` for pains; plus `missingParts`.
- **Tests:**
  - Model: name, role, key concern and quote filled, with 2 motivations, 3 day entries and 2 pains, give 83.
  - Model: a pain mentioning "budget" gets the value angle; a non-string pain doesn't throw.
  - Model: `missingParts({})` lists all seven.
  - Page: editing location saves only `location`.
  - Page: removing pain 2 of two identical ones keeps the first.
- **Coach:** `add_pain` "Add as a pain point", payload `{"text"}`; `add_motivation` "Add as a motivation", payload `{"title", "description"}`.

Commit: `feat(app): Customer Journey and User Persona in the new design`.

### Task 6: Customer Health and Team Capacity

**Customer Health** (`customer_health_scorecard`, `{ accounts: [{ id, name, tier, score 0–100, arr, tickets7d, nextStep }], renewals: [{ id, name, amount, date, status }], expansions: [{ id, name, amount, trigger, type }] }`)
- **Layout:**
  - AnswerCard "Revenue at risk": `money(criticalArr)`. Sub: "N critical accounts (health under 40). Average health X." With none: "No critical accounts."
  - Stats: "Average health", "Renewals coming up" (money), "Expansion pipeline" (money).
  - "Accounts": rows (cards on phones) with name, tier, `NumberField` "Health, <name>" (0–100) plus a badge ("Stable" ≥70, "At risk" ≥40, "Critical"), "ARR, <name>" ($), "Tickets this week, <name>" and "Next step, <name>". Add/remove. Every field is new to editing except health.
  - "Renewals": `ItemList` (name, amount $, date, status).
  - "Expansion": `ItemList` (name, amount $, trigger, type select Upsell / Cross-sell, plus the stored value when it's another).
- **Steps:** none.
- **Model:** `analyzeHealth`, `healthTier` (labels "Stable", "At risk", "Critical").
  - Ruling: a blank or missing score means "not scored". It is skipped from the average, isn't critical, and its badge reads "Not scored".
  - Other numbers use `num`.
- **Tests:**
  - Model: the defaults give average 61, criticalArr 45000, expansion 23000 and renewals 107500.
  - Model: `{ score: "", arr: 9000 }` plus `{ score: 80 }` gives average 80 and criticalArr 0.
  - Page: editing Echo Systems' health saves only `accounts.1.score`.
  - Page: editing a renewal's status keeps every other field.
- **Coach:** `add_account` "Add this account", payload `{"name", "score", "arr", "nextStep"}`.

**Team Capacity** (`team_capacity_heatmap`, `{ weeks: [str], departments: [{ id, name, capacityHours, hours: [number] }], openHeadcount, projectedGapRoles }`)
- **Layout:**
  - AnswerCard "Team utilisation": `globalUtilization`%. Sub: "Most stretched: <name> at X% of capacity" or "No team is over capacity."
  - Stats: `NumberField` "Open roles" (`openHeadcount`) and "Projected gap (roles)" (`projectedGapRoles`). Both are new to editing.
  - The heatmap inside `overflow-x-auto`:
    - rows are departments (`LineField` "Department N", `NumberField` "Capacity per week, <name>");
    - columns are weeks (`LineField` "Week N label");
    - cells are `NumberField` "<name>, <week> hours", tinted by tier with a text tier under the number: "Over" ≥120%, "Full" ≥100%, else nothing;
    - "Remove <name>" (by position), "Remove week N", "Add department", "Add week".
  - "Add week" appends `"Wk N"` and a 0 to every department's `hours`. "Remove week N" removes that index from `weeks` and every `hours`.
- **Steps:** none.
- **Model:** `analyzeCapacity` (in `pages/teamCapacity/model.js`) unchanged, using `num`, with missing `hours` treated as `[]`.
- **Tests:**
  - Model: the defaults give utilisation 109.78 / 126.67 / 92.0, global 109, and Engineering most stretched.
  - Model: a department with no `hours` and `capacityHours: 0` doesn't throw and gives 0.
  - Page: editing Marketing week 3 saves only `departments.2.hours.2`, as a Number.
  - Page: "removing week 2 removes that hour from every department and keeps the rest".
- **Coach:** `add_department` "Add this team", payload `{"name", "capacityHours"}`. Hours are padded with 0 to the number of weeks.

Commit: `feat(app): Customer Health and Team Capacity in the new design`.

### Task 7: Compliance and Onboarding Roadmap

**Compliance** (`compliance_hub`, `{ frameworks: [{ id, name, subtitle, items: [{ id, label, done }] }], documents: [{ id, name, owner, status }], deadlines: [{ id, label, urgency }] }`)
- **Layout:**
  - AnswerCard "Audit readiness": `readinessScore`%. Sub: "N of M controls done. K overdue." (singular/plural).
  - One card per framework:
    - `LineField` "Framework N" and "Framework N description", a `Bar` and "X of Y";
    - `CheckItems` "Controls, <name>";
    - "Remove framework N".
    - An add-framework form (name, description) adds `items: []`.
  - "Deadlines": rows with label and an urgency select ("Overdue", "Next 7 days", "Next month", "Later"; stored values "Overdue", "Next 7 Days", "Next Month", "Later", plus the stored value when it's another). Overdue rows have the `flag` icon and text. Add/remove.
  - "Documents": `ItemList` (name, owner, status select Verified / Pending, plus stored), with the note "Names only. Files aren't stored here."
- **Steps:** none.
- **Model:** `analyzeCompliance` unchanged, with missing `items` treated as `[]`.
- **Tests:**
  - Model: the defaults give readiness 50 and overdue 1.
  - Model: a framework without `items` doesn't throw.
  - Page: ticking "Vendor risk assessment" saves only `frameworks.0.items.2.done`.
  - Page: "an unknown urgency is shown as stored" (`urgency: "Someday"`).
  - Page: removing framework 1 keeps framework 2 and `documents` unchanged.
- **Coach:** `add_control` "Add to this checklist", payload `{"framework": "framework name", "label"}`. An unknown framework returns false.

**Onboarding Roadmap** (`onboarding_roadmap`, `{ employeeName, phases: [{ id, label, tasks: [{ id, label, done }] }], contacts: [{ id, name, role }] }`)
- **Layout:**
  - AnswerCard "Onboarding progress": `overallProgress`%. Sub: "Now: <current phase> (done of total)", or "All done." when everything is ticked.
  - Input "New hire".
  - Phases as a vertical timeline: each has a `LineField` "Phase N", a `Bar`, `CheckItems` "Tasks, <label>" and "Remove phase N". There is an add-phase form.
  - `ItemList` "People to know" (`contacts`: name, role).
- **Steps:** one per phase (label = phase label, done when all its tasks are done and it has one), choosing scrolls to it. No steps when there are no phases.
- **Model:** `analyzeOnboarding` unchanged, with missing `tasks` treated as `[]`.
- **Tests:**
  - Model: the defaults give overall 43 and current phase "Week 1: Settling In".
  - Model: a phase without `tasks` doesn't throw.
  - Page: ticking "Meet your Onboarding Buddy" saves only `phases.1.tasks.1.done`.
  - Page: adding a task to Month 1 keeps the other phases unchanged.
- **Coach:** `add_task` "Add to this phase", payload `{"phase": "phase label", "label"}`. An unknown phase returns false.

Commit: `feat(app): Compliance and Onboarding Roadmap in the new design`.

### Task 8: Hiring Scorecard and Recruitment Funnel

**Hiring Scorecard** (`hiring_scorecard`, `{ candidateName, roleName, criteria: [{ id, label, weight, rating 1–5 }], interviewers: [{ id, name, round, score 0–10, recommendation }], notes, recommendation: "strong_hire"|"hire"|"no_hire" }`)
- **Layout:**
  - AnswerCard "Weighted score": X.X / 10. Sub: "Interviewers average Y / 10." plus the consensus, reworded: "They disagree by more than 2 points: talk it through before deciding." or "They broadly agree."
  - Inputs "Candidate" and "Role".
  - "Criteria": rows with a `LineField` "Criterion N", a `NumberField` "Weight, <label>" (%), a `RatingField` "Rating, <label>" (1–5), and remove. A total line "Weights add up to X%" is `warn` when it isn't 100. Add form.
  - "Interviewers": `ItemList` (name, round, score 0–10, recommendation).
  - Textarea "Notes".
  - Radiogroup "Decision": Strong hire / Hire / No hire. An unknown stored value checks none and doesn't save.
- **Steps:** "Candidate" (both names), "Criteria" (every criterion rated), "Interviewers" (one or more), "Decision" (a known recommendation).
- **Model:** `analyzeHiring` unchanged, using `num`, with consensus copy as above.
- **Tests:**
  - Model: the defaults give 6.0 and a 2.8 spread (disagree).
  - Model: ratings 5/4/2 at 40/30/30 give 7.6.
  - Model: a criterion with no rating doesn't give NaN.
  - Page: rating "Cultural Fit" 4 saves only `criteria.1.rating`.
  - Page: choosing No hire saves only `recommendation` = "no_hire".
  - Page: `recommendation: "maybe"` checks nothing and doesn't save.
- **Coach:** `add_criterion` "Add this criterion", payload `{"label", "weight"}`.

**Recruitment Funnel** (`recruitment_funnel`, `{ stages: [{ id, label, count }], sources: [{ id, name, count }], timeToHireDays }`)
- **Layout:**
  - AnswerCard "Applicant to hire": `pct(overallConversion, 1)`. Sub: "Biggest drop: <prev> to <stage> (X% move on)."
  - The funnel as centred bars narrowing by count. Each stage has a `LineField` "Stage N", a `NumberField` "Count, <label>", "X% from <previous>" (or "—"), and "Remove stage N". Add form. Stage editing and the add form are new.
  - "Where candidates come from": `ItemList` (name, count) with each source's share % and the top source named.
  - `NumberField` "Days to hire".
- **Steps:** none.
- **Model:** `analyzeFunnel` unchanged, using `num` (the top source is compared by `num(count)`).
- **Tests:**
  - Model: the defaults give overall ≈0.968, bottleneck Screened at ≈11.94, and the top source LinkedIn at ≈45.7%.
  - Model: `count: ""` after a stage of 0 gives conversion null and no NaN.
  - Page: editing Interviewed's count saves only `stages.2.count`, as a Number.
  - Page: adding a stage keeps every other field.
- **Coach:** `add_source` "Add this source", payload `{"name", "count"}`.

Commit: `feat(app): Hiring Scorecard and Recruitment Funnel in the new design`.

### Task 9: Verify and ship Wave 4

- [ ] **Step 1:** `npm test` at the root and `npm run build --prefix client`. Expected: all pass, and `grep -c "dev/gallery"` in `client/dist/assets/*.js` gives 0.
- [ ] **Step 2:** Grep the 14 migrated pages, their models and the new blocks for: old tokens, hex colours, `amber-`/`green-`/`red-` utilities, `components/Layout`, `AIAssistPanel`, "AI ", "Insight", "Deterministic", "Vault", "auto-generated", and em dashes in new copy. Expected: none, apart from the "—" empty-value placeholder.
- [ ] **Step 3:** Gallery sweep: 14 pages × full/sparse × 375/1440. Each view has no sideways scroll; no NaN, Infinity, undefined or `[object Object]`; and the frame renders.
- [ ] **Step 4:** Screenshots of each page (full data) at 1440 and 375 into `Claude outputs/app-redesign-wave-4/`. Lighthouse accessibility ≥ 95 on Team Capacity (desktop) and Hiring Scorecard (mobile).
- [ ] **Step 5:** Final whole-branch review on a fresh reviewer (most capable model), then one fix pass (TDD) for Critical/Important. Ledger the minors.
- [ ] **Step 6:** Send the owner the screenshots and the Wave 4 "what good looks like" copy. Merge or push `main` only on the owner's go-ahead, then check `/api/health` and the live bundle.
