# App Redesign Wave 1 (Strategy) Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Move the 23 remaining Strategy frameworks (22 tool pages plus the SWOT workshop) onto the Wave 0 frame and design, each with an answer-first layout, its real steps, and tests that protect saved work.

**Architecture:** Each page drops its own load/save/header code for `useFrameworkDoc` + `<FrameworkFrame>`. Each page's existing analysis (verdicts, scores, ratios) moves unchanged into a pure `pages/<tool>/model.js` that tests pin. A small set of shared building blocks (Task 1) covers the patterns these pages repeat: an answer card, editable lists, a 2×2/3×3 plot, number inputs and empty-state hints. Page AI panels (`AIAssistPanel`) are removed: the frame's Coach tab and "Turn into a pitch" replace them.

**Tech Stack:** React 19, React Router 7, Tailwind 4 tokens from Wave 0, Vitest + React Testing Library, the Wave 0 page kit (`client/src/test/pageKit.jsx`) and dev gallery.

**Spec:** `docs/superpowers/specs/2026-12-17-app-redesign-design.md` (section "Each framework's contents", principles for the other 71; Waves table row 1). Wave 0 plan and its rulings: `docs/superpowers/plans/2026-12-17-app-redesign-wave-0.md`.

## Global Constraints

- Stored data stays compatible: every field a page saves today keeps its name, type and meaning. New fields are optional. Opening a document never saves.
- Defaults (including any sample rows a page shows today when a document is empty) fill data in memory only, through `useFrameworkDoc`'s `defaults`.
- Each page's existing computed output (verdicts, scores, tiers, ratios, quadrants) keeps its formula and thresholds; only its presentation changes.
- Free plan: no AI buttons anywhere; Coach and "Turn into a pitch" come only from the frame (Pro/Team).
- Plain-language, sentence-case labels; empty states say what to write, with an example; answer or output first where the framework produces one; the classic layout where one exists.
- Tokens only (`ink`, `ink-2`, `ink-3`, `line`, `line-2`, `bg`, `bg-soft`, `accent`, `accent-tint`, `success`, `success-ink`, `flag`, `warn`, `glow-*`); small green text uses `success-ink`. No old token names in migrated pages.
- No sideways page scroll at 375 px; every control reachable and named for keyboard and screen readers; anything placed by dragging can also be set without a mouse.
- Each wave ships only when `npm test` (server + client) and `npm run build --prefix client` pass. Pushing `main` deploys: do not push until Task 15, and only with the owner's go-ahead.

## Review Focus

1. **Pages whose empty state shows sample rows** (Risk Assessment, Stakeholder Mapping, Pricing & Packaging, Innovation Sandbox, Competitive Benchmarking, Unit Economics' defaults): opening an empty or old document must not save the samples, and an edit saves the user's data on top of exactly what the page showed. Test: each of these pages' tests opens `{}` and asserts no save.
2. **Numbers stored as strings or blanks** (SIR's `financialRiskPerHour: ""`, Market Sizing `tam: 0`, Unit Economics with `newCustomers: 0`, Balanced Scorecard `target: 0`, GTM funnel counts of 0): no `NaN`, `Infinity` or `$NaN` on screen, and a field stored as a string is saved back as a string. Test: each such page renders its sparse fixture and asserts no "NaN"/"Infinity" in `document.body.textContent`.
3. **List items without ids or with duplicate ids** in old documents: editing one item must change only that item. List editors address items by index, never by `id`. Test: `ItemList` test "edits by position when ids repeat".
4. **Positions set by dragging** (GE-McKinsey bubbles, Three Horizons initiatives, Stakeholder power/interest, Systems Thinking nodes): a keyboard or phone user can set them. Test: `PlotGrid` test "arrow keys move the focused item and report the new position".
5. **The SWOT workshop's generated analysis** (session `analysis`, not part of saved data): autosave never sends `analysis`, `stage` or `committed`, and generating then committing still works. Test: SWOT task "editing the context saves only contextText".

---

### Task 1: Shared building blocks for Strategy pages

**Files:**
- Create: `client/src/components/blocks/AnswerCard.jsx`, `Stat.jsx`, `ItemList.jsx`, `PlotGrid.jsx`, `NumberField.jsx`, `EmptyHint.jsx`, `index.js`
- Modify: `client/src/pages/BurnRate.jsx` (use `NumberField`, `AnswerCard`, `Stat` from blocks; behaviour unchanged)
- Modify: `client/src/test/pageKit.jsx` (add `standardPageTests`)
- Test: `client/src/components/blocks/blocks.test.jsx`

**Interfaces (Produces):**
- `AnswerCard({ label, value, unit?, sub?, tone?: "ink"|"plain", children? })`: the dark answer card from Burn Rate; `section` with `aria-label={label}`.
- `Stat({ label, value, sub? })`: the white figure card; `section aria-label={label}`.
- `ItemList({ label, items, onChange, fields, addLabel, empty, renderItem? })`: `fields: [{ key, label, type: "text"|"textarea"|"number"|"toggle"|"select", options? }]`. Edits, removes and appends **by index**; new items get `id: \`${prefix}${Date.now()}\`` only when the list's existing items have ids. `empty` is the EmptyHint text. A `ul aria-label={label}`.
- `PlotGrid({ label, items, x, y, onMove, xLabel, yLabel, cells?: 2|3, cellLabels?, size? })`: plots items (0–100 on each axis) as focusable buttons; mouse drag and arrow keys (±5, Shift ±20) call `onMove(index, {x, y})`; renders cell labels in the background.
- `NumberField` (moved from BurnRate, same behaviour) plus `keepString` prop: when the stored value is a string, `onChange` receives a string.
- `EmptyHint({ children, example })`: "Write … For example: …" line in `ink-3`.
- `standardPageTests({ Page, route, type, full, sparse, edit })`: registers the three spec tests for a page (renders full and `{}`/sparse without crashing and without "NaN"/"Infinity"; opening saves nothing; `edit(screen)` performs one small edit and the save keeps every original field via `expectOriginalFieldsKept(full, saved, edit.paths)`).

- [ ] **Step 1: Write the failing tests** in `blocks.test.jsx`:
  - `ItemList` "edits by position when ids repeat": items `[{id:"a",text:"one"},{id:"a",text:"two"}]`, change the second textbox to "TWO" → `onChange` receives `[{id:"a",text:"one"},{id:"a",text:"TWO"}]`.
  - `ItemList` "adding to a list without ids adds no id": items `[{text:"x"}]` → appended item has no `id` key.
  - `PlotGrid` "arrow keys move the focused item and report the new position": item `{x:50,y:50}`, ArrowRight → `onMove(0,{x:55,y:50})`; Shift+ArrowUp → `onMove(0,{x:50,y:70})`; clamps at 0 and 100.
  - `NumberField` "keeps a stored string a string": value `""`, keepString, type 120 → `onChange("120")`.
  - `AnswerCard` renders `section` named by `label` with value and sub.
- [ ] **Step 2: Run** `npx vitest run src/components/blocks` in `client/`. Expected: FAIL, modules missing.
- [ ] **Step 3: Implement** the blocks; move BurnRate's `NumberField`/`Stat`/answer card into them; add `standardPageTests` to the kit.
- [ ] **Step 4: Run** the blocks tests and `src/pages/BurnRate.test.jsx`. Expected: PASS (Burn Rate unchanged).
- [ ] **Step 5: Commit** `feat(app): shared blocks for framework pages`.

### Task 2: "What good looks like" for the Strategy frameworks

**Files:** Modify `client/src/catalog/goodLooksLike.js`; Test `client/src/catalog/catalog.test.js`.

- [ ] **Step 1:** Test "every Strategy framework has 3–5 'what good looks like' points": for each tool in the Strategy list (`swot first_principles porter_five_forces systems_thinking hypothesis ge_mckinsey three_horizons porter strategic_cascade core_competency vrio unit_economics competitive_benchmarking market_sizing decision_sir initiative_workshop gtm_strategy risk_assessment stakeholder_mapping balanced_scorecard mckinsey_7s pricing_packaging innovation_sandbox lean_canvas burn_rate`), `GOOD_LOOKS_LIKE[tool]` is an array of 3–5 strings, each under 140 characters.
- [ ] **Step 2:** Run. Expected: FAIL for the 23 new tools.
- [ ] **Step 3:** Write the copy: concrete, checkable statements in the user's terms (e.g. VRIO: "Each resource is something you could name to an investor, not a value like 'quality'"). The owner reviews it in the wave screenshots.
- [ ] **Step 4:** Run. Expected: PASS. **Step 5:** Commit `feat(app): what good looks like for strategy frameworks`.

---

## Page tasks (3–14)

Every page task follows the same five steps; only the content below differs.

- [ ] **Step 1: Fixture + failing tests.** Add `client/src/fixtures/<tool>.js` exporting `full` (a realistic, specific saved document using every field the page stores today, including fields only the page writes) and `sparse` (`{}` unless stated). Register it in `fixtures/index.js` and the gallery. Write `client/src/pages/<Page>.test.jsx` with `standardPageTests(...)` plus the page-specific tests listed. If the page computes something, write `pages/<tool>/model.test.js` pinning the listed values.
- [ ] **Step 2: Run** the page's tests. Expected: FAIL (old page has no frame/names/model).
- [ ] **Step 3: Rebuild the page** on `useFrameworkDoc({ id, defaults })` + `<FrameworkFrame tool=…>` with the layout, steps and coach actions below; move the existing analysis into `model.js` unchanged; remove the page's header, save code and any `AIAssistPanel`.
- [ ] **Step 4: Run** the page's tests and `npm test` at the root. Expected: PASS. Check `/dev/gallery/<tool>/full` and `/sparse` at 1440 and 375 px: no sideways scroll, nothing clipped.
- [ ] **Step 5: Commit** `feat(app): <framework> in the new design`.

Coach actions use the Wave 0 contract: `coachActions=[{type,label}]`, `onApplySuggestion(s)` ignores unknown keys and never overwrites user text (append instead). A page with no listed action shows Dismiss only.

### Task 3: VRIO and Core Competency

**VRIO** (`Vrio.jsx`, data `{ resources: [{ id, name, description, valuable, rare, inimitable, organized }] }`)
- Layout: answer row first (AnswerCard "Sustained advantages: N of M"; Stats for parity/temporary/unused). Then the classic VRIO table: one row per resource, four toggle columns (Valuable? Rare? Hard to copy? Organised to use it?), verdict column. Add-resource row at the bottom.
- Steps: none (single table).
- Model `verdictFor(r)` = the page's existing chain: not valuable → "Competitive disadvantage"; not rare → "Competitive parity"; not inimitable → "Temporary advantage"; not organized → "Unused potential"; else "Sustained advantage" (sentence case).
- Tests: model returns each of the five verdicts; toggling "Rare" on one resource saves only that resource's `rare` (paths `resources.N.rare`).
- Coach action: `add_resource` "Add this resource" (appends `{name, description}` with all four flags false).

**Core Competency** (`CoreCompetency.jsx`, `{ competencies: [{ id, name, description, valuable, unique, extendable }], notes, tags }`)
- Layout: AnswerCard "Core competencies: N" with the names; competencies grouped by the existing `tierFor` (3 of 3 → "Core competency", 2 → "Strong asset", else the page's third label), each card with three toggles (Customers value it, Hard to copy, Opens new markets). Notes and tags kept below.
- Tests: `tierFor` pinned for 3/2/1/0 flags; editing `notes` keeps `tags` and `competencies`.
- Coach action: `add_competency` "Add this".

### Task 4: Stakeholder Mapping and Risk Assessment

**Stakeholder Mapping** (`{ stakeholders: [{ id, name, role, power 0–100, interest 0–100 }] }`, page's sample rows stay as in-memory defaults)
- Layout: classic power/interest 2×2 via `PlotGrid` (cells "Manage closely", "Keep satisfied", "Keep informed", "Monitor"); beside it, the list grouped by quadrant with what to do for each ("Meet them every two weeks", etc.). Add stakeholder form. Each item's power and interest also editable as numbers.
- Model `quadrantFor(power, interest)` = existing thresholds at 50.
- Tests: quadrantFor(85,30)="satisfy", (65,80)="manage", (25,20)="monitor", (30,70)="inform"; opening `{}` shows the samples and saves nothing; moving an item with arrow keys saves only its `power`/`interest`.

**Risk Assessment** (`{ risks: [{ id, description, detail, likelihood 1–5, impact 1–5, mitigation 0–100, owner, category }] }`)
- Layout: AnswerCard "Top risk" (highest likelihood × impact, from the existing `analyzeRisk`/`severityFor`); a 5×5 likelihood/impact heat map with risks placed in cells (cells focusable, list the risks in them); the register table below, sorted by score.
- Tests: existing `severityFor` thresholds pinned; the risk with the highest L×I is named in the answer card; editing one risk's owner saves only that field.
- Coach action: `add_risk` "Add to the register".

### Task 5: GE-McKinsey and Three Horizons

**GE-McKinsey** (`{ bubbles: [{ id, name, revenue, x, y }] }`; x = competitive strength, left = strong; y = industry attractiveness, top = high, as the page defines today)
- Layout: 3×3 `PlotGrid` with bubble size by revenue; answer row: revenue share in "Invest / grow", "Selective", "Harvest / divest" (existing bucketing); table of units with name, revenue, strength, attractiveness (numbers) and recommendation.
- Tests: existing bucket function pinned for one bubble per bucket; revenue-share percentages for the fixture; arrow-key move saves only that bubble's `x`/`y`.

**Three Horizons** (`{ initiatives: [{ … existing fields, x }] }` with horizon derived from x at 33.34/66.67)
- Layout: answer row "Your mix: H1 x% · H2 y% · H3 z%" against the 70/20/10 targets as three bars, with a one-line read ("Too little in H3 for the long run"); three columns (Current core, Growth ventures, Future options) with cards; moving a card to another column sets its `x` to the column's centre (keyboard: "Move to…" select).
- Tests: mix computed for the fixture; an empty list shows the empty hint and no NaN; moving a card saves only its `x`.

### Task 6: Porter's Five Forces and Generic Strategies

**Five Forces** (`{ forces: [{ id, label, intensity 0–100, note }] }`)
- Layout: answer card "Industry attractiveness: Attractive / Moderate / Tough" from average intensity (≤40 / ≤65 / above), naming the strongest force; classic diagram: rivalry in the centre, the four forces around it, each with a slider (0–100, labelled Low/Medium/High) and a note. Remove `AIAssistPanel`.
- Tests: verdict for averages 30/50/80; changing one slider saves only that force's `intensity`.

**Generic Strategies** (`Porter.jsx`, `{ quadrants: { costLeadership, differentiation, focusedCost, focusedDifferentiation }, competitors: [{ id, name, strategy }] }`)
- Layout: the classic 2×2 (broad/narrow × cost/differentiation) with a text box per quadrant; answer card from the existing word-count lean ("Your thinking leans to differentiation"), with the page's "stuck in the middle" warning when it applies; competitors placed in their quadrant as chips; add-competitor form.
- Tests: existing lean computation pinned (cost-heavy, differentiation-heavy, balanced); editing one quadrant keeps the others and competitors.

### Task 7: Unit Economics and Market Sizing

**Unit Economics** (`{ aov, churnPct, monthlySpend, newCustomers }`)
- Layout like Burn Rate: AnswerCard "LTV to CAC: 4.2 to 1" with the existing verdict copy; Stats LTV, CAC, payback months; inputs left (NumberFields: Average order value a month, Monthly churn %, Marketing spend a month, New customers a month); right: payback bar.
- Model: existing `computeEconomics` unchanged: `churn = churnPct / 100`, `customers = Number(newCustomers) || 1`, `ltv = churn > 0 ? aov / churn : aov * 100`, `cac = spend / customers`, `ratio = cac > 0 ? ltv / cac : 0`, status thresholds 5/3/2.
- Tests: aov 100, churnPct 5, spend 10000, customers 50 → LTV 2000, CAC 200, ratio 10; `newCustomers: 0` keeps the formula (counts as 1) and shows the hint "Add new customers a month for a real CAC", with no Infinity/NaN.

**Market Sizing** (`{ tam, sam, som, notes }`)
- Layout: nested circles (TAM ⊃ SAM ⊃ SOM) with values in mono; AnswerCard "You can realistically reach $SOM a year"; inputs with a one-line definition each and an example; notes below. Warning when SOM > SAM or SAM > TAM: "Serviceable market can't be bigger than the total market."
- Tests: the warning appears for sam > tam; zeros show the empty hint, no NaN.

### Task 8: Competitive Benchmarking and Pricing & Packaging

**Competitive Benchmarking** (`{ us, competitors, axes, scores, features }`, `scores[axisId][who]` as the page stores today)
- Layout: answer row "You lead on N of 6 areas" and "Biggest gap: Support"; score table (rows = axes, columns = us + competitors, 1–5 inputs) with the lead highlighted per row; feature comparison below as stored.
- Tests: lead count and biggest gap for the fixture; editing one score saves only that cell.

**Pricing & Packaging** (`{ tiers: [{ id, name, price, users }], competitors, featureList, ourFeatures }`)
- Layout: AnswerCard "Monthly revenue $X" (Σ price × users) with share per tier as a bar; tier cards (name, price, customers); competitor price table and feature matrix as stored.
- Tests: MRR for the fixture; zero users shows $0 not NaN; editing one tier's price saves only that field.

### Task 9: Strategic Cascade and Initiative Workshop

**Strategic Cascade** (Playing to Win; `{ steps: { aspiration, whereToPlay, howToWin, capabilities, managementSystems } }`, values as the page stores them)
- Layout: the five cascading choices top to bottom, each with its question, an example and a text box; answer card on top: a read-only strategy statement assembled from the five answers once at least the first three are filled ("We aim to … by playing in … and winning through …").
- Steps: the five choices (done = non-empty).
- Tests: statement appears only with the first three filled; editing one choice keeps the others.
- Coach action: `set_choice` "Use this" (append to that choice).

**Initiative Workshop** (`{ what, why, how }`)
- Layout: three steps (What / Why / How) with the page's prompts; answer card with a one-sentence initiative summary once all three are filled.
- Tests: summary appears only when all three filled; editing `why` keeps `what` and `how`.

### Task 10: Hypothesis and First Principles

**Hypothesis** (`{ hypothesis, stage, assumptions: [{ id, text, validated }], testDesign: {…}, successCriteria: {…}, evidence: [{ id, name, … }] }`)
- Layout: answer card showing the hypothesis statement and its stage ("In validation", "Validated", "Invalidated" from `stage`); steps: State it, Assumptions, Design the test, Evidence, Decide. Evidence list shows each item's existing fields.
- Tests: changing stage saves only `stage`; an assumption's "validated" toggle saves only that item.
- Coach action: `add_assumption` "Add this assumption".

**First Principles** (`{ assumptions: [{ id, text }], truths: [{ id, title, description, derivedFrom }], solution: {…} }`)
- Layout: three columns on desktop, stacked on phones, which are also the steps: Assumptions we're making → Fundamental truths → What we'd build from scratch. The solution panel is the answer card once filled. `derivedFrom` shown as "From: <assumption text>".
- Tests: adding an assumption appends `{id, text}`; editing a truth's description keeps `derivedFrom`.
- Coach actions: `add_assumption`, `add_truth`.

### Task 11: GTM Strategy and Balanced Scorecard

**GTM Strategy** (`{ funnelStages: [{ id, label, count }], checklist: [{ id, label, status, progress }], icps: [...] }`)
- Layout: funnel first: stages as narrowing bars with counts and stage-to-stage conversion %; answer line "Biggest drop: MQL → SQL (18%)"; ICPs and launch checklist below.
- Tests: conversions and biggest drop for the fixture; zero counts show "—" not NaN; editing one count saves only it.

**Balanced Scorecard** (`{ perspectives: [{ id, name, icon, kpis: [{ id, label, current, target, unit }] }] }`)
- Layout: the four perspectives as a 2×2; each KPI with current vs target bar; answer row "On target: N of M KPIs" per perspective.
- Tests: on-target count for the fixture; `target: 0` shows no NaN; editing one KPI's current saves only it.

### Task 12: McKinsey 7S and Decision (SIR)

**McKinsey 7S** (`Mckinsey7s.jsx`, `{ elements: [{ key, assessment, complete }] }`)
- Layout: the classic 7S diagram (shared values centre, six around) as selectable nodes coloured by status; selected element's assessment editor beside it; completeness meter "5 of 7 assessed"; hard (strategy, structure, systems) and soft groups labelled.
- Tests: meter count; marking one complete saves only that element.

**Decision (SIR)** (`SirWorkshop.jsx`; fields `situation, situationPoints[3], financialRiskPerHour, churnRisk, opexWasteMonthly, impactNarrative, recommendation, steps[{label, phase}], timeToValueMonths`, stored as strings where the page stores strings)
- Layout: steps Situation / Impact / Recommendation; answer card = the recommendation with time to value; impact figures in mono.
- Tests: typing in "Financial risk per hour" saves a string (`"120"`), not a number; editing the recommendation keeps all other fields.

### Task 13: Systems Thinking and Innovation Sandbox

**Systems Thinking** (`{ nodes: [{ id, kind, label, x, y }], edges: [...], leveragePoints: [...] }`)
- Layout: the canvas restyled to tokens inside the frame (stocks as rounded boxes, flows as pills, edges with arrowheads, existing editing behaviour); leverage points as a side list and the answer area ("Leverage points: N"). Nodes focusable; arrow keys move a selected node.
- Steps: Map the parts, Connect them, Find leverage points.
- Tests: arrow key moves a node and saves only its x/y; adding a leverage point keeps nodes and edges.

**Innovation Sandbox** (`{ hypotheses: [...], promoted: [...], graveyard: [...], researchSnippets: [...] }`)
- Layout: a board with three columns, Testing / Promoted / Graveyard, cards showing score and note; promote and kill actions as today; research snippets below. Remove `AIAssistPanel`.
- Tests: promoting a hypothesis moves it as the page does today and keeps every other list; opening `{}` saves nothing.

### Task 14: SWOT workshop on the frame

**Files:** Modify `Workshop.jsx`, `Dashboard.jsx`; Test `client/src/pages/Swot.test.jsx`; fixture `fixtures/swot.js` (a session with `contextText`, `stage`, `committed`, `analysis` with four quadrants).

- Both routes use `useFrameworkDoc({ source: "session", id })` and `<FrameworkFrame tool="swot">`. Steps: Context, Analysis, Strategy (the existing `STEPS`, current = `session.stage`).
- Workshop: context textarea autosaves `contextText`; "Generate the analysis" calls `api.generateAnalysis` (deterministic engine, not AI) and shows the four quadrants as the classic 2×2; "Commit" calls `api.commitSession` and goes to `/dashboard/:id` as today. The analysis is kept in page state from the response and from `doc.analysis` on load.
- Dashboard: answer-first read view: the 2×2 SWOT and the strategies, with "Edit the context" back to the workshop.
- Tests: editing the context saves only `contextText` (no `analysis`, `stage`, `committed`, `id`); Generate calls `generateAnalysis(id, contextText)` and shows four quadrants; Commit navigates to `/dashboard/1`; opening either route saves nothing.
- Commit `feat(app): SWOT workshop on the shared frame`.

### Task 15: Verify and ship Wave 1

- [ ] **Step 1:** `npm test` and `npm run build --prefix client`. Expected: all pass; `grep -c "dev/gallery" client/dist/assets/*.js` is 0.
- [ ] **Step 2:** For each of the 23 pages, gallery `full` and `sparse` at 1440 and 375 px: screenshot into `Claude outputs/app-redesign-wave-1/`; measure `documentElement.scrollWidth` ≤ 375; no "NaN"/"Infinity".
- [ ] **Step 3:** Lighthouse accessibility ≥ 95 on Home, Library and three Strategy pages (VRIO, Stakeholder Mapping, Unit Economics).
- [ ] **Step 4:** `grep -nE "(text|bg|border)-(primary|secondary|surface|outline|on-)" ` on the 24 migrated files returns nothing.
- [ ] **Step 5:** Final whole-branch review (fresh reviewer, most capable model, this Review Focus), then one fix pass with a failing test per fix.
- [ ] **Step 6:** Send the owner the screenshots and the "What good looks like" copy for review; push `main` only on their go-ahead; then check `/api/health` and that the live bundle hash matches the local build.
