# App Redesign Wave 5 (Marketing, Sales, Execution, Product) Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Move the last 7 framework pages onto the Wave 0 frame and design, then retire the old colour names and dead components. After this wave, every page is in the new design.

| Area | Pages (tool, route) |
|---|---|
| Execution | ICE Scoring (`ice_scoring`, `/ice-scoring/:id`), MoSCoW (`moscow_prioritization`, `/moscow-prioritization/:id`) |
| Sales | Sales Pipeline (`sales_pipeline`, `/sales-pipeline/:id`), Lead Management (`lead_management`, `/lead-management/:id`) |
| Marketing | Content Calendar (`content_calendar`, `/content-calendar/:id`), Social Media Strategy (`social_media_strategy`, `/social-media-strategy/:id`) |
| Product | Product Analytics (`product_analytics`, `/product-analytics/:id`) |

**Architecture:** Same as Waves 1–4.
- Each page drops its own load, save and header code for `useFrameworkDoc` + `<FrameworkFrame>`.
- Its analysis moves into a pure `pages/<camel>/model.js` (`defaultData`, `withDefaults`, `analyze…`), pinned by tests, with the same formula and made safe for odd values (`num`, `numOrNull`).
- Every "Deterministic heuristic" comment label and old token on these pages goes.
- Task 6 then removes what only these pages kept alive: the old colour names in `index.css`, the unused `AIAssistPanel`, and the last old-token uses in `ProtectedRoute`, `PositionBoard` and `FrameworkGuide`.

**Tech Stack:** React 19, React Router 7, Tailwind 4 tokens, Vitest + React Testing Library.
- Page kit (`client/src/test/pageKit.jsx`): `standardPageTests`, `renderFrameworkPage`, `lastSavedData`, `expectOriginalFieldsKept`, `expectNoSaveOnOpen`, `frameReady`, `applyCoach`.
- Dev gallery, registered per page with `scratchpad/reg.py <tool> <Component>` (fixture import + gallery entry).
- Blocks: `AnswerCard`, `Stat`, `ItemList` (with `itemLabel` for position names), `NumberField` (`allowBlank`, `keepString`), `EmptyHint`, `ProgressField`, `LineField`, `StringList`, `CheckItems`, `Bar`.
- Helpers: `lib/num.js` (`num`, `numOrNull`), `lib/format.js` (`money`, `pct`), `lib/text.js` (`has`, `notes`, `appendText`, `joinFilled`), `components/ui.js`.

**Spec:** `docs/superpowers/specs/2026-12-17-app-redesign-design.md`: the "Each framework's contents" principles, Waves table row 5, and "Until a page is migrated it keeps working on the old layout with the new colours (via the mapped token names)". Earlier plans and their rulings: `docs/superpowers/plans/2026-12-18-app-redesign-wave-4.md` (the closest model for this one).

## Decisions this plan makes (the owner sees these before execution)

1. **Lists become editable.**
   - Product Analytics shows only sample numbers that can't be changed. It becomes a page where the person enters their own: north star, daily active %, retention cohorts and feature adoption.
   - Content Calendar objectives, and the name, company and next step of a lead, become editable. Deals, MoSCoW items and ICE initiatives keep being editable.
   - The stored shape doesn't change: new rows look like the old ones.
2. **No made-up numbers.** Social Media's "projected reach" and "engagement rate" come from an invented formula, not from the person's data. They go. In their place: the plan in plain numbers ("About 12 posts a month, 5 of them video") and the readiness answer. `postingFrequency` and `videoRatio` stay as inputs.
3. **Moving items uses a labelled select.** Unlabelled arrow buttons that move deals between stages, or MoSCoW items between columns, become a "Stage, <name>" / "Priority, <name>" select. Lead and content status buttons that cycle on click become selects too, so you can see every choice.
4. **Scores stay in range.** ICE impact, confidence and ease are clamped to 1–10 when typed, as JTBD's are since Wave 4.

## Global Constraints

- **Stored data stays compatible.**
  - Every field a page saves today keeps its name, type and meaning; new fields are optional.
  - Opening a document never saves.
  - Fields a page no longer shows stay in the data untouched (Social `projectedReach` is never stored, but any stored key the page drops must survive edits).
- **Defaults fill data in memory only**, through `useFrameworkDoc`'s `defaults`: `withDefaults = (stored) => ({ ...defaultData(), ...(stored || {}) })`, the same merge as today.
- **Computed output keeps its formula and thresholds.** Only how it's shown changes.
  - Values that aren't finite numbers count as 0 (`num`), except where a page says "blank means not set".
  - Labels become sentence case ("Must have", "Building momentum", "Closed"); stored values keep their spelling (`must`, `closed`, `Hot`).
- **Nothing rule-based is called "AI".** No "AI", "Insight", sparkle icons or "auto-generated" on rule-based text. The Free plan has no AI buttons; Coach and "Turn into a pitch" come only from the frame (Pro/Team). Defaults that name sample features "AI …" are reworded.
- **Coach actions follow the Wave 1 contract.**
  - `coachActions=[{type,label,payload}]`, where `payload` is a string naming the exact keys the page reads.
  - `onApplySuggestion(s)` returns `true` when applied and `false` otherwise, without calling `update` on false.
  - Text is appended, never overwriting. Enum values are checked against an explicit list or `Object.hasOwn`. Names are matched trimmed and case-insensitive.
- **Lists are edited and removed by position, never by `id`**, so old items without ids are safe.
  - Edits use `update((d) => …)` and read the list from `d`, never from the render.
  - Remove buttons and field names are by position where text can repeat ("Remove deal 2", "Value, deal 2"), or by `ItemList` `itemLabel`.
- **Selects show what's stored.** A stored value outside the options is shown as an extra option; a blank shows "Choose". Opening doesn't save either.
- **Tokens only** (`ink*`, `line*`, `bg*`, `accent*`, `success*`, `flag*`, `warn*`, `glow-*`).
  - Small green text uses `success-ink`. Status is never shown by colour alone: every badge has text.
  - No old token names, no hex or `rgba()` colours in class names or inline styles, no `amber-*`/`green-*`/`red-*`/`blue-*`/`orange-*`/`emerald-*`/`purple-*` utilities.
- **Layout and accessibility:**
  - No sideways page scroll at 375 px. Boards (Sales Pipeline, MoSCoW) are columns on desktop and stack on phones. Wide grids (cohort retention) scroll inside a `relative overflow-x-auto` wrapper.
  - Every control is reachable and named. No hover-only buttons. No component is defined inside another component's render.
- **Money** uses `money()` (`$` and en-US grouping, "-$1,200").
- **Copy:** plain, sentence case, no em dashes in new copy ("—" only as the empty-value placeholder). Labels stored in the data are shown as stored.
- **Shipping:** Wave 5 ships only when `npm test` (server + client) and `npm run build --prefix client` pass. Pushing `main` deploys: no push until Task 7, and then only with the owner's go-ahead.

## Review Focus

1. **Numbers that aren't numbers.** Expected: no `NaN`, `Infinity` or crash.
   - Cases: ICE `impact: ""`; a deal with `value: "25k"` or `winProb` missing; MoSCoW `hours: ""`; Product Analytics `northStar.target: 0` or `"4000"`, a cohort with no `retention`, `dailyActive` missing; Social `postingFrequency: ""`.
   - Test: each page's sparse fixture and odd-values test; the models' "odd values" tests.
2. **Values outside the known set.** Expected: shown as stored, counted nowhere they don't belong, not saved on open.
   - Cases: a deal with `stage: "won"`, a MoSCoW item with `column: "later"`, a lead with `status: "Lukewarm"` or `source: "Podcast"`, a content item with `channel: "podcast"` or `status: "review"`, Social `communityReplies: "medium"`.
   - Tests: Sales "a deal in an unknown stage is listed under Other stage and its select shows it"; MoSCoW "an item with an unknown priority stays visible".
3. **Items that vanish.** The old boards only showed items whose stage/column matched a known one, so anything else disappeared from view but stayed in the data. Expected: every stored item is visible and editable.
   - Test: the two tests in item 2, plus Content "an item with an unknown channel is still listed".
4. **Moving an item between columns.** Expected: only that item's `stage`/`column` changes, and its position in the stored array stays the same (so position-based edits stay right).
   - Test: Sales "moving deal 2 to Proposal saves only deals.1.stage"; MoSCoW "moving an item to Should have saves only tasks.N.column".
5. **Ragged nested arrays.** Expected: cohort cells line up with their week; editing one cell changes only that cell, and padding fills earlier blanks with nothing that changes the averages.
   - Cases: cohorts with retention arrays of length 6, 5 and 4; adding a week column; editing week 3 of a cohort that has only 2 values.
   - Test: Product Analytics "editing week 3 of a short cohort pads with blanks and saves only that cohort".

---

### Task 1: Shared pieces and "what good looks like" for Wave 5

**Files:**
- Modify: `client/src/lib/num.js`, `client/src/components/blocks/ItemList.jsx`, `client/src/catalog/goodLooksLike.js`
- Test: `client/src/lib/num.test.js`, `client/src/components/blocks/blocks.test.jsx`, `client/src/catalog/catalog.test.js`

**Interfaces (Produces):**
- `clamp(v, lo, hi) → number`: `Math.min(hi, Math.max(lo, Math.round(num(v))))`. `clamp(15, 1, 10)` is 10, `clamp("", 1, 10)` is 1, `clamp("7", 1, 10)` is 7.
- `ItemList` gains an optional `blank` prop: an object merged over the computed blank row when "Add" is pressed (`{ ...blankFor(fields), ...blank }`). Without it nothing changes.
- `GOOD_LOOKS_LIKE[tool]` for the 7 Wave 5 tools: 3–5 points each, each under 140 characters, sentence case, no em dashes, no "AI".

- [ ] **Step 1: Write the failing tests.** `num.test.js`: "clamp rounds and keeps a value in range" with the three cases above. `blocks.test.jsx`: "ItemList blank prop sets the new row's values" (a select field with options Hot/Warm/Cold and `blank={{ status: "Warm" }}`; pressing Add calls onChange with a last item whose status is "Warm"). `catalog.test.js`: `const WAVE5 = "ice_scoring moscow_prioritization sales_pipeline lead_management content_calendar social_media_strategy product_analytics".split(" ");` and "every Wave 5 framework has 3–5 'what good looks like' points", the same shape as the Wave 4 test.
- [ ] **Step 2: Run** `cd client && npx vitest run src/lib/num.test.js src/components/blocks/blocks.test.jsx src/catalog/catalog.test.js`. Expected: the three new tests FAIL.
- [ ] **Step 3: Implement** `clamp` in `lib/num.js`, the `blank` prop in `ItemList.jsx`, and the 7 entries in `goodLooksLike.js`. Write the points from the method itself, for example ICE: "Each score uses the same 1–10 scale across every idea." Sales: "Every deal has a next step and a realistic chance of closing."
- [ ] **Step 4: Run** the same command. Expected: PASS.
- [ ] **Step 5: Commit** `feat(app): shared pieces and guidance for Wave 5`.

---

### Task 2: ICE Scoring and MoSCoW

**ICE Scoring** (`ice_scoring`, `{ initiatives: [{ id, name, detail, impact, confidence, ease }] }`)
- **Model** `pages/iceScoring/model.js`: `defaultData()` (the old four initiatives), `withDefaults`, `analyzeIce(data) → { scored, sorted, avgScore, maxScore }`, unchanged formula `score = num(impact) * num(confidence) * num(ease)`, `sorted` descending and stable, `maxScore = sorted[0]?.score || 1`.
- **Layout:**
  - AnswerCard "Do this first": the top initiative's name; sub "ICE score X of 1,000. Average Y." (Y to one decimal). With no initiatives: "Add an idea to score it."
  - Rows (stored order): `LineField` "Initiative N", `LineField` "Detail, initiative N", `NumberField`s "Impact, initiative N", "Confidence, initiative N", "Ease, initiative N" (1–10, clamped on change), the score, and "Remove initiative N". An add form: "New initiative" + button "Add initiative" (scores start at 5, as before).
  - "Ranked": a list of names with a `Bar` each (`score / maxScore`) and the score as text.
- **Coach:** `add_initiative` "Add this idea", payload `{"name", "impact", "confidence", "ease"}`; each score clamped 1–10; blank name returns false.
- **Tests:**
  - Model: defaults give sorted names `["New Landing Page Hero", "Refactor API Infrastructure", "LinkedIn Content Automation", "Enterprise Security Audit"]`, scores `[504, 360, 324, 200]`, avgScore 347.
  - Model: `impact: ""` gives score 0 and no NaN; an empty list gives avgScore 0 and maxScore 1.
  - Page: editing initiative 2's ease saves only `initiatives.1.ease`, as a Number (standard edit test).
  - Page: typing impact 15 saves 10.
  - Page: answer shows "New Landing Page Hero" and "ICE score 504 of 1,000. Average 347.0."

**MoSCoW** (`moscow_prioritization`, `{ tasks: [{ id, column: must|should|could|wont, category, title, hours }] }`)
- **Model** `pages/moscow/model.js`: `COLUMNS = [{key:"must",label:"Must have"},{key:"should",label:"Should have"},{key:"could",label:"Could have"},{key:"wont",label:"Won't have"}]`, `defaultData()`, `withDefaults`, `analyzeMoscow(data) → { byColumn, other, totalHours, mustPct, pressure }`.
  - Same totals and thresholds: `mustPct ≥ 60` → `pressure: "overloaded"`, `mustPct ≤ 20 && totalHours > 0` → `"light"`, else `"balanced"`.
  - `other`: items whose `column` isn't a known key, with their positions; their hours count in `totalHours` as before.
  - `PRESSURE_TEXT`: overloaded "Must haves take X% of the hours. Move some down or cut scope."; light "Must haves take only X% of the hours, so there's room for should and could items."; balanced "Must haves take X% of the hours. The scope looks balanced."
- **Layout:**
  - AnswerCard "Must-have share": `pct(mustPct)`; sub = the pressure text. Stat "Total hours".
  - Four columns (desktop) that stack on phones, each with its hours total and items. Then "Other priority" for unknown columns, only when there are some.
  - Each item: `LineField` "Item N" (N = stored position + 1), `LineField` "Category, item N", `NumberField` "Hours, item N", select "Priority, item N" (the four labels plus the stored value when unknown), "Remove item N".
  - Per-column add form: "New must have" / "New should have"… with hours, button "Add to Must have" etc. Blank category saves "General", as before.
- **Coach:** `add_task` "Add this item", payload `{"title", "column": "must|should|could|wont", "category", "hours"}`; unknown column returns false.
- **Tests:**
  - Model: defaults give totalHours 255, mustPct ≈ 64.7, pressure "overloaded".
  - Model: `hours: ""` counts 0; an item with `column: "later"` is in `other` and its hours count.
  - Page: moving item 3 to Should have via "Priority, item 3" saves only `tasks.2.column` = "should" (standard edit test).
  - Page: "an item with an unknown priority stays visible" (`column: "later"`): its "Priority, item N" select shows "later".

- [ ] **Step 1:** Write the two model tests files; run `cd client && npx vitest run src/pages/iceScoring src/pages/moscow`. Expected: FAIL (no module).
- [ ] **Step 2:** Implement both models; run again. Expected: PASS.
- [ ] **Step 3:** Fixtures `fixtures/ice_scoring.js` and `fixtures/moscow_prioritization.js` (`title`, realistic `full`, `sparse = {}`), register both with `reg.py`, write both page test files. Run them. Expected: FAIL.
- [ ] **Step 4:** Rewrite `pages/IceScoring.jsx` and `pages/MoscowPrioritization.jsx`. Run. Expected: PASS.
- [ ] **Step 5:** Gallery sweep of both tools × full/sparse × 1440/375 (no sideways scroll, no NaN/Infinity/undefined/[object Object], frame renders), screenshot one at 375.
- [ ] **Step 6: Commit** `feat(app): ICE Scoring and MoSCoW in the new design`.

---

### Task 3: Sales Pipeline and Lead Management

**Sales Pipeline** (`sales_pipeline`, `{ deals: [{ id, name, stage, value, winProb }] }`)
- **Model** `pages/salesPipeline/model.js`: `STAGES = [{id:"discovery",label:"Discovery"},{id:"qualified",label:"Qualified"},{id:"proposal",label:"Proposal"},{id:"negotiation",label:"Negotiation"},{id:"closed",label:"Closed"}]`, `defaultData()`, `withDefaults`, `analyzePipeline(data) → { byStage, other, weightedForecast, totalPipeline, closedWon }`, unchanged formulas with `num`. `other` = deals in an unknown stage (with positions); they count in `weightedForecast` and `totalPipeline` (not closed) as before.
- **Layout:**
  - AnswerCard "Weighted forecast": `money(weightedForecast)`; sub "Open pipeline $X. Closed $Y."
  - Stage columns (desktop) / stacked (phone), each with its count and `money` total, then "Other stage" when needed.
  - Each deal card: `LineField` "Deal N", `NumberField` "Value, deal N" (prefix `$`), `NumberField` "Chance to close, deal N" (suffix `%`, clamped 0–100), select "Stage, deal N" (+ stored unknown), "Remove deal N".
  - Add form: "New deal", "New deal, value", button "Add deal"; new deals start in Discovery at 20%, as before.
- **Coach:** `add_deal` "Add this deal", payload `{"name", "value", "stage": "discovery|qualified|proposal|negotiation|closed", "winProb"}`; unknown stage returns false; winProb clamped 0–100.
- **Tests:**
  - Model: defaults give weightedForecast 423900, totalPipeline 454500, closedWon 85000.
  - Model: `value: "25k"` counts 0; a deal with `stage: "won"` is in `other` and in totalPipeline.
  - Page: "moving deal 2 to Proposal saves only deals.1.stage" (standard edit test).
  - Page: "a deal in an unknown stage is listed under Other stage and its select shows it".

**Lead Management** (`lead_management`, `{ leads: [{ id, name, company, status: Hot|Warm|Cold, source, nextAction }] }`)
- **Model** `pages/leads/model.js`: `SOURCES = ["LinkedIn","Referral","Organic","Other"]`, `STATUSES = ["Hot","Warm","Cold"]`, `defaultData()`, `withDefaults`, `analyzeLeads(data) → { bySource, maxCount, hotCount, topSource, total }` unchanged (ties keep the first source).
- **Layout:**
  - AnswerCard "Hot leads": `hotCount`; sub "N leads in total. Most come from <topSource>." (or "Add your first lead." when none).
  - "Where leads come from": one `Bar` per source with its count.
  - `ItemList` "Leads", `itemLabel="lead"`: Name, Company, Status (select, labels as stored), Source (select), Next step (`nextAction`). The ItemList select already shows unknown stored values.
  - New leads: ItemList `addLabel="Add lead"` with `blank={{ status: "Warm" }}`, so a new lead is `{ id, name: "", company: "", status: "Warm", source: "LinkedIn", nextAction: "" }`, as before.
- **Coach:** `add_lead` "Add this lead", payload `{"name", "company", "source", "nextAction"}`; status starts "Warm"; a source outside `SOURCES` is kept as given (free text is allowed, it just doesn't count in the four bars).
- **Tests:**
  - Model: defaults give hotCount 1, total 3, topSource "LinkedIn".
  - Page: editing lead 2's next step saves only `leads.1.nextAction` (standard edit test).
  - Page: a lead with `status: "Lukewarm"` shows "Lukewarm" in "Status, lead 1" and opening doesn't save.
  - Page: "Add lead" appends a lead with status "Warm" and source "LinkedIn".

- [ ] **Steps 1–6:** as Task 2 (model tests fail → models → fixtures `sales_pipeline.js`, `lead_management.js` + `reg.py` + failing page tests → pages → sweep + screenshot), commit `feat(app): Sales Pipeline and Lead Management in the new design`.

---

### Task 4: Content Calendar and Social Media Strategy

**Content Calendar** (`content_calendar`, `{ objectives: [{ id, title, description }], items: [{ id, title, channel, date, status }] }`)
- **Model** `pages/contentCalendar/model.js`: `CHANNELS = [{id:"blog",label:"Blog"},{id:"social",label:"Social"},{id:"email",label:"Email"},{id:"video",label:"Video"}]`, `STATUSES = [{id:"draft",label:"Draft"},{id:"scheduled",label:"Scheduled"},{id:"published",label:"Published"}]`, `defaultData()`, `withDefaults`, `analyzeCalendar(data) → { byChannel, published, scheduled, draft, completion, busiestChannel, total }` unchanged.
- **Layout:**
  - AnswerCard "Published": `pct(completion)`; sub "N of M pieces published. S scheduled, D in draft."
  - "Channel mix": a `Bar` per channel with its count; the busiest named ("Most pieces: Blog.").
  - `ItemList` "Objectives", `itemLabel="objective"` (Title, What it means).
  - `ItemList` "Pieces", `itemLabel="piece"`: Title, Channel (select), Date (`type="date"` text input), Status (select). Items keep their stored order. Unknown channel/status show as stored.
- **Coach:** `add_item` "Add to the calendar", payload `{"title", "channel": "blog|social|email|video", "date"}`; unknown channel returns false; status "draft".
- **Tests:**
  - Model: defaults give published 1, scheduled 2, draft 1, completion 25, busiestChannel "blog".
  - Page: changing piece 2's status to Published saves only `items.1.status` = "published" (standard edit test).
  - Page: "an item with an unknown channel is still listed" (`channel: "podcast"`), its select showing "podcast".
  - Page: editing objective 1's title keeps every other field.

**Social Media Strategy** (`social_media_strategy`, `{ channels: [{ id, name, purpose, audience, mapped }], voiceBalance, pillars: [{ id, name, description }], postingFrequency, videoRatio, communityReplies: "low"|"high" }`)
- **Model** `pages/socialMedia/model.js`: `defaultData()` (sample pillar "Deep work techniques and tools that help." replaces "…AI as a co-pilot."), `withDefaults`, `analyzeSocial(data) → { mappedCount, mappedPct, pillarCount, readiness, postsPerMonth, videosPerMonth }`.
  - Readiness unchanged: `mappedPct ≥ 80 && pillarCount ≥ 3` → "launch", `mappedPct ≥ 50` → "building", else "early". `READINESS_TEXT`: launch "Launch ready", building "Building momentum", early "Early stage".
  - `postsPerMonth = Math.round(num(postingFrequency) * 4)`, `videosPerMonth = Math.round(postsPerMonth * num(videoRatio) / 100)`. No reach or engagement numbers.
- **Layout:**
  - AnswerCard "Readiness": the readiness text; sub "N of M channels have a clear audience. P content pillars."
  - "Channels": rows with `LineField` "Channel N", "Purpose, channel N", "Audience, channel N", a checkbox "Audience mapped, channel N", remove; add form "New channel" / "Add channel".
  - "Voice": `ProgressField` "Voice, from polished to personal" (0–100) with the old two tone lines reworded without em dashes ("Personal, story-driven tone. Good for founder-led brands." / "Polished, professional tone. Good for building enterprise trust.").
  - "Content pillars": `ItemList` `itemLabel="pillar"` (Name, What it covers).
  - "Rhythm": `NumberField` "Posts a week", `NumberField` "Video share" (`%`), radiogroup "Community replies" (Low / High; an unknown stored value checks none and doesn't save), and the line "About X posts a month, Y of them video."
- **Coach:** `add_pillar` "Add this pillar", payload `{"name", "description"}`.
- **Tests:**
  - Model: defaults give mappedCount 2, readiness "building", postsPerMonth 12, videosPerMonth 5.
  - Model: `postingFrequency: ""` gives 0 posts and no NaN.
  - Page: ticking channel 3's "Audience mapped" saves only `channels.2.mapped` (standard edit test).
  - Page: `communityReplies: "medium"` checks neither radio and doesn't save.
  - Page: no text matching `/reach|engagement/i` in the main area.

- [ ] **Steps 1–6:** as Task 2, commit `feat(app): Content Calendar and Social Media Strategy in the new design`.

---

### Task 5: Product Analytics

**Product Analytics** (`product_analytics`, `{ northStar: { label, current, target }, dailyActive: [{ day, pct }], cohorts: [{ id, label, size, retention: number[] }], features: [{ id, name, adoption }] }`)
- **Model** `pages/productAnalytics/model.js`: `defaultData()` (feature names reworded: "Strategy generator", "Execution roadmap", "Team portal", "Custom workspaces"), `withDefaults`, `analyzeAnalytics(data) → { northStarPct, avgDau, avgWk1Retention, topFeature, laggingFeature, weekCount }`, unchanged formulas with `num` and list guards:
  - `northStarPct = num(target) > 0 ? Math.min(100, num(current) / num(target) * 100) : 0`.
  - `avgWk1Retention` averages `retention[1]` over cohorts where `numOrNull(retention[1]) !== null`.
  - `weekCount` = the longest retention array (0 when none).
  - `cellShade(pct) → "bg-accent/10" | "bg-accent/25" | "bg-accent/50" | "bg-accent/75"` for <25, <50, <75, ≥75 (replaces the old `rgba()` inline colours); text is `text-ink` below 50 and `text-bg` from 50.
- **Layout:**
  - AnswerCard "North star": `<current> of <target>` with `northStarPct` as a `Bar`; sub = the label ("Meaningful connections established").
  - Stats "Average daily active" (`pct(avgDau)`), "Week 1 retention" (`pct(avgWk1Retention)`), "Most used feature" (name and %), "Least used feature".
  - "North star": `LineField` "North star metric", `NumberField`s "Current", "Target".
  - "Daily active": seven rows `day` + `NumberField` "Daily active, <day>" (`%`, clamped 0–100), shown as bars.
  - "Retention by cohort": table inside `overflow-x-auto`: row header `LineField` "Cohort N", `NumberField` "Size, cohort N", one `NumberField` "Cohort N, week W" (`allowBlank`, `%`) per week up to `weekCount`, cell shaded by `cellShade`; "Remove cohort N"; buttons "Add cohort" (label "", size 0, retention `[100]`) and "Add week" (only widens the table; arrays grow when a cell is typed). A blank cell is saved as `""` and skipped by the averages.
  - "Feature adoption": `ItemList` `itemLabel="feature"` (Name, Adoption `%`).
- **Coach:** `add_feature` "Track this feature", payload `{"name", "adoption"}`; adoption clamped 0–100.
- **Tests:**
  - Model: defaults give northStarPct ≈ 71.05, avgDau ≈ 44.14, avgWk1Retention ≈ 42.33, topFeature "Strategy generator", laggingFeature "Custom workspaces", weekCount 6.
  - Model: `target: 0` gives 0; `target: "4000"` works; a cohort with no `retention` and missing `dailyActive` don't throw.
  - Page: editing Tuesday's daily active saves only `dailyActive.1.pct` (standard edit test).
  - Page: "editing week 3 of a short cohort pads with blanks and saves only that cohort": cohort `retention: [100, 40]`, set "Cohort 1, week 3" (index 3; weeks are numbered from 0, so week 1 is `retention[1]`) to 30 → saves `[100, 40, "", 30]`, other cohorts unchanged, averages unchanged except where the new value counts.
  - Page: no `style` attribute containing `rgba` in the main area.

- [ ] **Steps 1–6:** as Task 2, commit `feat(app): Product Analytics in the new design`.

---

### Task 6: Retire the old colour names and dead components

**Files:**
- Delete: `client/src/components/AIAssistPanel.jsx` (no importers since Wave 4).
- Modify: `client/src/components/ProtectedRoute.jsx`, `PositionBoard.jsx`, `FrameworkGuide.jsx` (old tokens → `ink-2`, `ink-3`, `line`, `bg-soft`, `accent`, `flag`), `client/src/index.css` (delete the "Old names" block, lines starting `/* Old names` through `--color-on-background`).
- Test: `client/src/test/tokens.test.js` (new).

- [ ] **Step 1: Write the failing test** `tokens.test.js`: read every `.js`/`.jsx` file under `client/src` except tests (`import.meta.glob("../**/*.{js,jsx}", { query: "?raw", import: "default", eager: true })`, skipping `*.test.*` and this file) and assert none matches `/\b(?:bg|text|border|ring|divide|fill|stroke|from|to|via)-(?:on-surface|surface(?:-[a-z]+)*|on-primary|primary(?:-[a-z]+)*|secondary(?:-[a-z]+)*|on-secondary|tertiary|on-tertiary|outline(?:-variant)?|error(?:-container)?|on-error(?:-container)?|inverse-[a-z-]+|background|on-background)\b/`. Also assert no file imports `AIAssistPanel`. Name: "no page or component uses the old colour names".
- [ ] **Step 2: Run** `cd client && npx vitest run src/test/tokens.test.js`. Expected: FAIL listing ProtectedRoute, PositionBoard, FrameworkGuide (and AIAssistPanel.jsx).
- [ ] **Step 3:** Recolour the three components, delete `AIAssistPanel.jsx`, delete the old-names block from `index.css`.
- [ ] **Step 4: Run** the token test, then `npm test` at the root and `npm run build --prefix client`. Expected: all PASS; the build has no unknown-utility warnings.
- [ ] **Step 5:** Screenshot Home, Library and one Wave 1 page at 1440 to confirm nothing lost its colour.
- [ ] **Step 6: Commit** `chore(app): retire the old colour names and the unused assist panel`.

---

### Task 7: Verify and ship Wave 5

- [ ] **Step 1:** `npm test` at the root and `npm run build --prefix client`. Expected: all pass, and `grep -c "dev/gallery"` over `client/dist/assets/*.js` sums to 0.
- [ ] **Step 2:** Grep the 7 pages, their models and the Task 6 files for hex/`rgba`, colour utilities, `components/Layout` inside framework pages, `AIAssistPanel`, "AI ", "Insight", "Deterministic", "auto-generated" and em dashes in new copy. Expected: none, apart from the "—" placeholder.
- [ ] **Step 3:** Gallery sweep: all 7 pages × full/sparse × 375/1440, plus a check for repeated "Remove …" names. Expected: clean.
- [ ] **Step 4:** Screenshots of each page (full data) at 1440 and 375 into `Claude outputs/app-redesign-wave-5/`. Lighthouse accessibility ≥ 95 on Home (desktop), Library (desktop) and Product Analytics (mobile), per the spec's per-wave check.
- [ ] **Step 5:** Final whole-branch review on a fresh reviewer (most capable model) with this plan's Review Focus, then one TDD fix pass for Critical/Important. Ledger the minors.
- [ ] **Step 6:** Send the owner the screenshots. Merge and push `main` only on the owner's go-ahead, then check `/api/health` and that the live bundle matches the local build.
