# Wave 6 (Offer Fit, Market Gap, credit lines) Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Add two framework pages of our own, Offer Fit and Market Gap, and credit lines for Lean Canvas and Market Gap.

**Architecture:** Each page is `pages/<Page>.jsx` (view, `useFrameworkDoc` + `<FrameworkFrame>`) over a pure `pages/<camel>/model.js` (all counting and rules). Credits live in one table, `catalog/credits.js`, and `FrameworkFrame` renders them, so pages don't know about them. No server code, endpoint, package or database change beyond two rows in `server/seed.js`.

**Tech Stack:** React 19, React Router 7, Tailwind 4 tokens, Vitest + React Testing Library, hand-drawn SVG (as in `pages/burnRate/CashChart.jsx`).

**Spec:** `docs/superpowers/specs/2026-12-21-wave-6-new-frameworks-design.md`. Closest page to copy from: `pages/IceScoring.jsx` with `iceScoring/model.js` and their tests.

## Global Constraints

- **Names a person can read, and search keywords, never contain:** Value Proposition Canvas, Blue Ocean, Four Actions, ERRC, Strategy Canvas. No four-box grid, no circle-and-square layout.
- **Not entered is not zero.** Read scores with `numOrNull`. A blank score is "not scored" and is left out of every count.
- **Opening never saves.** `withDefaults = (stored) => ({ ...defaultData(), ...(stored || {}) })`; `defaultData()` holds empty lists only, no sample rows.
- **Lists are edited and removed by position**, reading from `d` inside `update((d) => …)`. A list field that isn't an array counts as empty.
- **Coach contract:** `coachText` / `coachNumber`; `applySuggestion` returns `false` without calling `update` when a value can't be read, a name isn't on the list, or a move isn't possible. Names match trimmed and case-insensitive. Text is appended, never overwritten.
- **Selects use `SelectField`**, which shows an unknown stored value as it is.
- **Tokens only**, no hex, `rgba()` or named Tailwind colours. Status never by colour alone. Small green text is `success-ink`.
- **Copy:** plain, sentence case, no em dashes ("—" only as the empty-value placeholder). Nothing rule-based is called AI.
- **Layout:** no sideways page scroll at 375 px; every control named by position ("Matters, need 2").
- **Shipping:** all work on branch `wave-6-new-frameworks`. No merge or push without the owner's go-ahead.

## Review Focus

1. **A half-filled document:** needs with no rating, factors with only some rivals scored. Expected: counted as "not rated" / "not scored", never as 0, no `NaN` or "0 of 0".
2. **Removing a rival from the middle.** Expected: the other rivals keep their own scores on every factor.
3. **Changing today's score after picking a move.** Expected: the move shown always agrees with the two scores.
4. **Odd stored values:** `matters: "9"`, `you: "25k"`, `rivals: null`, `extras: "one note"`, unknown `proof`. Expected: no crash, shown as stored, not counted.
5. **Long factor names and eight or more factors on a phone.** Expected: the chart stays readable because it's numbered to match the list.

---

### Task 1: Credit lines

**Files:**
- Create: `client/src/catalog/credits.js`, `client/src/components/frame/FrameworkCredit.jsx`
- Modify: `client/src/components/frame/FrameworkFrame.jsx` (inside `PresentMode`, after `{children}`)
- Test: `client/src/components/frame/FrameworkFrame.test.jsx`

**Interfaces:**
- Produces: `CREDITS: { [tool]: { text: string, links: [{ label, href }] } }`; `<FrameworkCredit tool />`, which renders nothing when the tool has no entry.

- [ ] **Step 1: Confirm the licence wording.** Read Ash Maurya's own Lean Canvas page (leanstack.com or leanfoundry.com). If it names a different licence or version from BY-SA 3.0, use what it says and record the ruling.
- [ ] **Step 2: Write the failing tests**

```jsx
test("a framework based on someone's work credits them under the work area", () => {
  renderFrame({ tool: "lean_canvas" });
  const credit = screen.getByText(/Lean Canvas by Ash Maurya/);
  expect(credit.closest("[data-work-area]")).toBeTruthy(); // so it prints
  expect(within(credit).getByRole("link", { name: "Strategyzer.com" })).toHaveAttribute("href", "https://www.strategyzer.com");
  expect(within(credit).getByRole("link", { name: "CC BY-SA 3.0" })).toHaveAttribute("href", "https://creativecommons.org/licenses/by-sa/3.0/");
});
test("the credit stays on screen when presenting", async () => { /* open Present, expect the text inside the dialog */ });
test("other frameworks show no credit", () => { renderFrame({ tool: "issue_tree" }); expect(document.querySelector("[data-credit]")).toBeNull(); });
```

- [ ] **Step 3:** Run `npx vitest run src/components/frame` in `client`. Expected: the first two fail (no such text).
- [ ] **Step 4: Implement.** `<p data-credit>` in `text-xs text-ink-3`, padding matching the pages (`px-4 pb-4 md:px-5`); links open in a new tab with `rel="noreferrer"`. Exact copy:
  - `lean_canvas`: "Lean Canvas by Ash Maurya, adapted from the Business Model Canvas by Strategyzer.com. Licensed under CC BY-SA 3.0."
  - `market_gap`: "Inspired by W. Chan Kim and Renée Mauborgne's work on value curves. Principle Pitch isn't affiliated with or endorsed by them."
- [ ] **Step 5:** Run again. Expected: PASS. Commit `feat(app): credit the people behind Lean Canvas and Market Gap`.

---

### Task 2: Offer Fit

**Files:**
- Create: `client/src/pages/OfferFit.jsx`, `client/src/pages/offerFit/model.js`, `client/src/fixtures/offer_fit.js`
- Modify: `server/seed.js` (id 75), `client/src/startTool.js`, `client/src/App.jsx`, `client/src/frameworkGuides.js`, `client/src/catalog/{frameworkMeta,goodLooksLike}.js`, `client/src/fixtures/index.js`, `client/src/dev/Gallery.jsx`, `client/src/pages/Billing.jsx` (75)
- Test: `client/src/pages/offerFit/model.test.js`, `client/src/pages/OfferFit.test.jsx`; modify `newDocuments.test.jsx`, `catalog/catalog.test.js`, `Library.test.jsx`

**Interfaces:**
- Produces: `defaultData()`, `withDefaults(stored)`, `PROOF_OPTIONS`, `analyzeOfferFit(data) → { needs, rated, top, usesTop, answered, total, gap, answers, proven, extras }`. `gap` is `{ need, index, matters }` or `null`; `needs` leaves out rows with a blank `need`.

**Catalogue values**

| Where | Value |
|---|---|
| seed | id 75, "Offer Fit", Research, Beginner, "10 min read", tag "Customer Needs", tool `offer_fit`, "Check what you offer against what customers need, find the biggest need you don't answer yet, and see how much of it you can prove." |
| meta | `["customers", "table", "offer fit needs value proposition message product problems why customers buy proof"]` |
| route | `offer-fit`, `buildData: () => ({ customer: "", needs: [], extras: [] })` |
| proof options | `none` "No proof yet", `said` "They told us", `tried` "They tried it", `paid` "They paid for it" |

- [ ] **Step 1: Write the failing model tests**

```js
// JSON.stringify turns NaN into null, so look for it directly. Export it from test/pageKit.jsx; Task 3 uses it too.
const hasNaN = (v) => (typeof v === "number" ? Number.isNaN(v) : Boolean(v) && typeof v === "object" && Object.values(v).some(hasNaN));
const N = (need, matters, answer = "", proof = "none") => ({ need, matters, answer, proof });

test("counts answers among the needs rated 4 or 5", () => {
  const a = analyzeOfferFit({ needs: [N("A", 5, "yes"), N("B", 4), N("C", 5, "yes", "paid"), N("D", 2, "yes")] });
  expect(a).toMatchObject({ usesTop: true, answered: 2, total: 3, answers: 3, proven: 1 });
  expect(a.gap).toMatchObject({ need: "B", index: 1 });
});
test("with nothing rated 4 or 5 it counts every need", () =>
  expect(analyzeOfferFit({ needs: [N("A", 3, "yes"), N("B", "")] })).toMatchObject({ usesTop: false, answered: 1, total: 2, rated: 1 }));
test("the biggest gap is the highest rated, first in the list on a tie", () =>
  expect(analyzeOfferFit({ needs: [N("A", 3), N("B", 5), N("C", 5)] }).gap.need).toBe("B"));
test("being told isn't proof, and proof without an answer doesn't count", () =>
  expect(analyzeOfferFit({ needs: [N("A", 5, "yes", "said"), N("B", 5, "", "paid"), N("C", 5, "yes", "tried")] })).toMatchObject({ answers: 2, proven: 1 }));
test("odd stored values don't break it", () => {
  for (const d of [undefined, {}, { needs: null }, { needs: "x" }, { needs: [null, N("A", "9", 5, "maybe"), N("  ", 5)] }, { extras: "one note" }])
    expect(hasNaN(analyzeOfferFit(d))).toBe(false);
  expect(analyzeOfferFit({ needs: [N("A", "9")] }).needs[0].matters).toBe(5);
  expect(analyzeOfferFit({ extras: "one note" }).extras).toEqual(["one note"]);
});
test("the defaults hold no sample rows", () => expect(defaultData()).toEqual({ customer: "", needs: [], extras: [] }));
```

- [ ] **Step 2:** Run it. Expected: FAIL, module not found. Implement the model, run again: PASS.
- [ ] **Step 3: Write the failing page tests.** `standardPageTests` (edit: "Need 2" text, path `needs.1.need`), plus:

| Test | Expects |
|---|---|
| full fixture | answer card "3 of 5" under "Needs that matter most, answered"; "Biggest need you don't answer" names it; "2 of 4 answers have proof" |
| extras | "2 parts of your offer that nobody asked for" |
| nothing rated 4 or 5 | label "Needs answered" |
| rate need 1 as 5 | saves `matters: 5` |
| proof select, need 1 | saves `proof: "paid"`; a stored "survey" shows as "survey" and doesn't count |
| remove need 2 of 3 | saves needs 1 and 3 unchanged |
| add form | saves `{ need, matters: "", today: "", answer: "", proof: "none" }` plus an id |
| coach `add_need` `{need, matters, today}` | added; `matters: "high"` or a blank need is refused with no save |
| coach `add_answer` `{need, answer}` | appended to the matching need, whatever its case; an unknown need is refused; `proof` in the payload is ignored |

  Also add to `newDocuments.test.jsx`: `["offer_fit", OfferFit, "Add the first thing your customer needs."]`. In `catalog.test.js`: a WAVE6 "what good looks like" block, and "the billing page states the real number of frameworks" (reads `Billing.jsx` source, expects `all ${frameworks.length} frameworks`). `Library.test.jsx` uses `frameworks.length` in place of 74.
- [ ] **Step 4:** Run them. Expected: FAIL. Then build the page, top to bottom:
  1. Answer card; two `Stat`s (biggest gap, proof).
  2. "Who this is for": one `LineField`.
  3. "What they need": one bordered row per need with `LineField` need, `RatingField` "Matters, need n", `LineField` today ("What they do today"), `LineField` answer ("What your offer does about it"), `SelectField` proof, `RemoveButton`; a text badge "Answered" or "Not answered". Add form below.
  4. "Parts of your offer that answer nothing above": `StringList` with the hint "Each one costs time and money. Find the need it serves, or think about dropping it."
- [ ] **Step 5: Write the catalogue entries, guide and 4 "good looks like" points** in our own words, and the fixture: bookkeeping for café owners, 6 needs (5 rated 4 or 5, 3 of those answered; the sixth is answered too; 2 answers with proof), 2 extras; `sparse = {}`. Register in the gallery.
- [ ] **Step 6:** Run `npx vitest run src/pages/offerFit src/pages/OfferFit.test.jsx src/pages/newDocuments.test.jsx src/pages/loadError.test.jsx src/catalog src/pages/Library.test.jsx`. Expected: PASS. Commit `feat(app): Offer Fit`.

---

### Task 3: Market Gap model

**Files:** Create `client/src/pages/marketGap/model.js`; test `client/src/pages/marketGap/model.test.js`

**Interfaces (Task 4 uses these):**
- `defaultData() → { rivals: [], factors: [] }`, `withDefaults(stored)`
- `MOVES = { drop: "Drop", cut: "Cut back", keep: "Keep", raise: "Raise", add: "Add" }`
- `score(v) → 0–10 whole number | null`
- `moveFor(you, plan) → key | null` (null when `you` isn't scored; blank plan → `keep`)
- `movesFor(you) → key[]`; `planFor(move, you) → number | ""`
- `removeRival(data, index) → data`
- `analyzeMarketGap(data) → { factors, rivals, scored, unscored, apartToday, apartPlan, more, less, warning }`. Each factor is `{ name, index, you, plan, rivals: (number|null)[], move, apartToday, apartPlan }`; `scored` counts factors with your score and at least one rival's; `more`/`less` are factor names; `warning` is `"only-adding" | "only-cutting" | null`.

- [ ] **Step 1: Write the failing tests**

```js
test.each([[5, 0, "drop"], [6, 3, "cut"], [5, "", "keep"], [5, 5, "keep"], [5, 8, "raise"], [0, 7, "add"], [0, 0, "keep"], ["", 5, null]])(
  "today %s, plan %s is %s", (you, plan, move) => expect(moveFor(you, plan)).toBe(move));
test.each([[0, ["keep", "add"]], [1, ["drop", "keep", "raise"]], [5, ["drop", "cut", "keep", "raise"]], [10, ["drop", "cut", "keep"]], ["", []]])(
  "moves possible from %s", (you, moves) => expect(movesFor(you)).toEqual(moves));
test("every move offered gives a plan that reads back as that move", () => {
  for (let you = 0; you <= 10; you++) for (const m of movesFor(you)) expect(moveFor(you, planFor(m, you)), `${m} from ${you}`).toBe(m);
});
test("stands apart needs 3 points from every scored rival", () => {
  const a = analyzeMarketGap({ rivals: ["A", "B"], factors: [
    { name: "Price", you: 5, plan: 8, rivals: [5, 5] }, { name: "Speed", you: 5, plan: 7, rivals: [5, 5] },
    { name: "Range", you: 6, plan: 0, rivals: [6, ""] }, { name: "Hours", you: 9, plan: "", rivals: [6, 7] } ] });
  expect(a).toMatchObject({ scored: 4, apartToday: 0, apartPlan: 2, more: ["Price", "Speed"], less: ["Range"], warning: null });
});
test("a factor without your score or any rival's isn't counted", () =>
  expect(analyzeMarketGap({ rivals: ["A"], factors: [{ name: "X", you: "", rivals: [3] }, { name: "Y", you: 9, rivals: [""] }] })).toMatchObject({ scored: 0, unscored: 2, apartPlan: 0 }));
test("warns when nothing pays for the additions, and when nothing is added", () => {
  const f = (you, plan) => ({ name: "n", you, plan, rivals: [5] });
  expect(analyzeMarketGap({ rivals: ["A"], factors: [f(5, 9)] }).warning).toBe("only-adding");
  expect(analyzeMarketGap({ rivals: ["A"], factors: [f(5, 0)] }).warning).toBe("only-cutting");
  expect(analyzeMarketGap({ rivals: ["A"], factors: [f(5, "")] }).warning).toBeNull();
});
test("removing a rival takes its scores from every factor and leaves the rest", () =>
  expect(removeRival({ note: "kept", rivals: ["A", "B", "C"], factors: [{ name: "X", rivals: [1, 2, 3] }, { name: "Y" }] }, 1))
    .toEqual({ note: "kept", rivals: ["A", "C"], factors: [{ name: "X", rivals: [1, 3] }, { name: "Y", rivals: [] }] }));
test("odd stored values don't break it", () => {
  for (const d of [undefined, {}, { rivals: null, factors: "x" }, { rivals: ["A"], factors: [null, { name: 5, you: "25k", plan: 99, rivals: null }] }])
    expect(hasNaN(analyzeMarketGap(d))).toBe(false);
});
```

- [ ] **Step 2:** Run. Expected: FAIL, module not found. Implement (Cut back = `Math.round(you / 2)`, Raise = `min(10, you + 3)`, Add = 7), run again: PASS. Commit `feat(app): Market Gap model`.

---

### Task 4: Market Gap page and chart

**Files:**
- Create: `client/src/pages/MarketGap.jsx`, `client/src/pages/marketGap/ProfileChart.jsx`, `client/src/fixtures/market_gap.js`
- Modify: the same catalogue files as Task 2; seed id 76; Billing to 76
- Test: `client/src/pages/MarketGap.test.jsx`, `client/src/pages/marketGap/ProfileChart.test.jsx`; add to `newDocuments.test.jsx` (`"Add the first thing buyers choose on."`) and WAVE6 in `catalog.test.js`

**Interfaces:** Consumes everything in Task 3 and `CREDITS.market_gap` from Task 1. Produces `<ProfileChart factors rivals />`, taking the analyzed factors.

**Catalogue values:** id 76, "Market Gap", Strategy, Intermediate, "12 min read", tag "Positioning", tool `market_gap`, "Compare yourself with rivals on what buyers choose on, then plan what to drop, cut back, raise or add so you stand apart." Meta `["compete", "chart", "market gap different differentiate stand apart rivals crowded positioning uncontested compete alternatives"]`. Route `market-gap`.

- [ ] **Step 1:** Load the `dataviz` skill for the chart.
- [ ] **Step 2: Write the failing chart tests:** one path each for today, plan and every rival; every line has its own dash or marker and a legend entry with text; the x-axis shows 1 to n; a missing score breaks the line and draws no point at 0; `aria-label` says how many factors stand apart today and in the plan; no `NaN` in any `d`.
- [ ] **Step 3: Write the failing page tests.** `standardPageTests` (edit: "Factor 2" name), plus:

| Test | Expects |
|---|---|
| full fixture | "4 of 8" under "Factors where your plan stands apart", "Today it's 1." |
| pick "Drop" on factor 1 | saves `plan: 0`; the planned score shows 0 |
| pick "Keep" | saves `plan: ""` |
| change today's score so it equals the plan | the move shows "Keep" |
| no score for you yet | "Score yourself to pick a move." in place of the select |
| typing 14 in a score | saves 10; clearing a rival's score saves `""` |
| remove rival 2 of 3 | saves every factor's scores for rivals 1 and 3 |
| three rivals | no add form; "You can compare up to three rivals." |
| only raising | "You're adding without cutting. Drop or cut back something buyers won't miss, to pay for it." |
| only cutting | "You're only cutting. Give buyers a new reason to choose you." |
| fewer than two scored factors | no chart; "Score two or more factors to see the chart." |
| coach `add_factor` `{name, you}` | added; `you: "strong"` or a name already on the list is refused |
| coach `suggest_move` `{factor, move}` | sets the plan; an unknown factor, an unknown move or "add" on a factor you already score is refused |
| credit | the Market Gap credit is on the page |

- [ ] **Step 4:** Run. Expected: FAIL. Then build the page, top to bottom: answer card with the warning as text; `Stat`s "Doing more of" and "Doing less of" (names, or "Nothing yet"); chart card; "Who you're compared with" (rivals, up to three); "What buyers choose on" (numbered rows: name, scores, move select, planned score, remove; two columns on phones) with the line "0 means it isn't offered. 10 is the best a buyer could get."; add form.
- [ ] **Step 5: Fixture:** meal kits for night-shift nurses, 3 rivals (supermarket ready meals, big meal-kit brand, delivery apps), 8 factors, plan apart on 4, today on 1. Register in the gallery.
- [ ] **Step 6:** Run the Task 2 command with the Market Gap files. Expected: PASS. Commit `feat(app): Market Gap`.

---

### Task 5: Whole-wave checks and review

- [ ] **Step 1: Banned names.** `grep -rniE "blue ocean|value proposition canvas|four actions|strategy canvas|\berrc\b" client/src server --include=*.js --include=*.jsx --exclude-dir=node_modules`. Expected: no output.
- [ ] **Step 2: Suites, at the same time:** server tests, client tests in two shards (`vitest run --shard=1/2`, `2/2`), and the build. Expected: all pass; `grep -rl "dev/gallery" client/dist` finds nothing; `npm audit` 0 in both packages.
- [ ] **Step 3: Look at both pages** at 1440, 1280 and 375 in `full`, `sparse`, `new`, `text` and `error`, plus Lean Canvas `full`, and Present on both. Expected: no sideways scroll, cut-off text or `NaN`; the chart reads at 375. Lighthouse accessibility 100 on both.
- [ ] **Step 4: Search.** "why do customers buy", "stand out from competitors" and "crowded market" bring up the new pages on Home and Library, and the existing `suggest.test.js` still passes.
- [ ] **Step 5: Register.** Update `docs/quality/baseline.md`: a states row for each page, C3, C4, C10, and P1 (no new kind of personal data).
- [ ] **Step 6: Fresh reviewer** over the whole branch with this plan's Review Focus. Fix Critical and Important findings test-first in one pass, then re-run Step 2.
- [ ] **Step 7: Report to the owner** with screenshots and the ship-ready result, remind them about the lawyer check, and ask before merging or pushing.
