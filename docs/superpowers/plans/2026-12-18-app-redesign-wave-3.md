# App Redesign Wave 3 (Problem Solving, Narrative, Communication) Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Move the 12 remaining Problem Solving, Narrative and Communication pages onto the Wave 0 frame and design. Each page gets an answer-first layout and tests that protect saved work.

The catalogue lists 14 entries. Issue Tree was rebuilt in Wave 0, and `star_framework` appears twice (STAR Method, STAR Framework Workspace) but is one page.

**Architecture:** Same as Waves 1 and 2.
- Each page drops its own load, save and header code for `useFrameworkDoc` + `<FrameworkFrame>`.
- Its existing analysis moves unchanged into a pure `pages/<camel>/model.js`, pinned by tests.
- Task 1 adds what these pages repeat:
  - a lettered writing field and a story preview (STAR, PREP, SCQA, Hero's Journey);
  - a pass/fail check list (Pyramid, MECE, Logic Tree);
  - a `step`/`suffix` option on `ProgressField` (Communication Audit scores);
  - a shared `addBranch` for the three tree pages.
- Page AI panels and "AI …"/"Insight Engine"/"Diagnostic" labels on rule-based text are removed. The frame's Coach and "Turn into a pitch" replace them.

**Tech Stack:** React 19, React Router 7, Tailwind 4 tokens, Vitest + React Testing Library.
- The page kit (`client/src/test/pageKit.jsx`): `standardPageTests`, `renderFrameworkPage`, `lastSavedData`, `expectOriginalFieldsKept`, `frameReady`.
- The dev gallery, and `scratchpad/reg.py <tool> <Component>` for fixture and gallery registration.

**Spec:** `docs/superpowers/specs/2026-12-17-app-redesign-design.md`: the "Each framework's contents" principles and Waves table row 3. Earlier plans and rulings: `docs/superpowers/plans/2026-12-17-app-redesign-wave-1.md` and `…-wave-2.md`.

## Global Constraints

- **Stored data stays compatible.**
  - Every field a page saves today keeps its name, type and meaning, and new fields are optional.
  - Opening a document never saves.
  - Fields a page no longer shows stay in the data untouched, e.g. Logic Tree `lastScanAt`.
- **Defaults fill data in memory only**, through `useFrameworkDoc`'s `defaults`. That covers:
  - the sample situations in Cynefin and the sample problem in 5 Whys (both only when the field is missing);
  - the nine stages in Hero's Journey;
  - the three arguments in Pyramid;
  - the empty strings in STAR, PREP, SCQA and BLUF;
  - the checklist and padding in Tell → Show → Tell;
  - a root node in MECE and Logic Tree.
- **Computed output keeps its formula and thresholds.**
  - Only how it's shown changes. Labels become sentence case ("Needs review", "Mutually exclusive"); stored values keep their spelling.
  - Exception (Review Focus 1): values that aren't numbers are skipped or treated as empty, so nothing shows `NaN`.
- **Nothing rule-based is called "AI".** No "AI", "Insight Engine", "Diagnostic Scan" or sparkle icons on rule-based text.
  - The Free plan has no AI buttons. Coach and "Turn into a pitch" come only from the frame (Pro/Team).
  - Fake or dead controls go: Pyramid's "Save Draft" and "Export Slides" have no handler, and Logic Tree's "Run Diagnostic Scan" is a timer. Analysis is always live.
- **Coach actions follow the Wave 1 contract.**
  - `coachActions=[{type,label,payload}]`, where `payload` is a string naming the exact keys the page reads.
  - `onApplySuggestion(s)` returns `true` when applied and `false` otherwise.
  - Text is appended to the user's text with a blank line between, never overwriting it. BLUF's "Put this first" prepends instead.
- **Lists are edited and removed by position, never by `id`**, so old items without ids are safe.
  - A control whose change moves its row (the Cynefin domain) refocuses the same control in its new place with `useFocusLater`.
- **Tokens only** (`ink*`, `line*`, `bg*`, `accent*`, `success*`, `flag*`, `warn*`, `glow-*`).
  - Small green text uses `success-ink`.
  - No old token names, no hex colours. The SVG rings with `#006970`/`#dce9ff` go.
- **Layout and accessibility:**
  - No sideways page scroll at 375 px.
  - Every control is reachable and named. Checklist rows are real checkboxes, not clickable `li`s.
  - No hover-only buttons; remove buttons are always visible and named "Remove X".
  - No component is defined inside another component's render.
- **Copy:** plain, sentence case, no em dashes in new copy. Stage, beat and checklist labels stored in the data are shown as stored.
- **Shipping:** Wave 3 ships only when `npm test` (server + client) and `npm run build --prefix client` pass. Pushing `main` deploys: no push until Task 8, and then only with the owner's go-ahead.

## Review Focus

1. **Values that aren't numbers or strings.** Expected: nothing shows `NaN`, `undefined` or crashes.
   - Cases: Communication Audit `scores` with `""`, `undefined` or `"70"`; a Pyramid argument with no `evidence` array; a Hero stage, 5 Whys `why` or STAR beat with `text` missing; Tell → Show → Tell with `agendaPoints` missing or holding one item; a tree node with no `text`.
   - Test: each page's sparse fixture plus the "broken" fixture listed in its task; `standardPageTests` asserts no NaN/Infinity/undefined.
2. **Padding must not discard data.** Expected: the padding is in memory only and the stored item is kept.
   - Case: the old Tell → Show → Tell replaced `agendaPoints: ["Pricing"]` with two blanks on load.
   - Test: Tell → Show → Tell "keeps a single stored agenda point and adds one blank".
3. **Values outside the page's known set.** Expected: the item stays visible and editable, and the page doesn't crash.
   - Cases: a Cynefin situation whose `domain` is unknown (e.g. `"disorder"`); a Logic Tree `mode` that isn't symptom/decision; a Hero's Journey document with fewer than nine stages.
   - Tests: Cynefin "an unknown domain shows under Not sorted yet"; Logic Tree "an unknown mode shows Symptom-driven and doesn't save"; Hero "groups eight stored stages into acts without crashing".
4. **Coach text into an existing field.** Expected: the user's text stays and the new text follows a blank line (BLUF: precedes).
   - Test: each page's coach test, e.g. STAR "adding to Action keeps what's there".
5. **Duplicate or empty items in lists.** Expected: removing a duplicate removes exactly that position, and blank lines don't count as overlaps.
   - Cases: two identical Pyramid evidence lines; two Communication Audit terms with the same text; empty sibling nodes in MECE.
   - Tests: Pyramid "removes the second of two identical evidence lines"; MECE model "empty siblings aren't an overlap".
   - Ruling for MECE: `runAudit` already counts `""` twice as an overlap. Keep the formula, but the page names the branch "an empty branch" so the person knows what to fix.

---

### Task 1: Shared pieces and "what good looks like" for Wave 3

**Files:**
- Create: `client/src/components/blocks/BeatField.jsx`, `StoryPreview.jsx`, `CheckList.jsx`, `client/src/components/tree/treeOps.js`
- Modify: `client/src/components/blocks/ProgressField.jsx`, `client/src/components/blocks/index.js`, `client/src/pages/IssueTree.jsx` (use `addBranch`), `client/src/catalog/goodLooksLike.js`
- Test: `client/src/components/blocks/blocks.test.jsx`, `client/src/components/tree/treeOps.test.js`, `client/src/catalog/catalog.test.js`

**Interfaces (Produces):**
- `BeatField({ letter, label, hint, value, onChange, rows = 3, placeholder })`
  - A card with the letter badge, the label as a `<label>` for a `<textarea>` (accessible name = `label`), and the hint below.
  - `onChange` gets the string.
- `StoryPreview({ label, text, empty, copyLabel = "Copy" })`
  - `section aria-label={label}` showing `text`, or `empty` in `text-ink-3` when `text` is blank.
  - The copy button writes `text` with `navigator.clipboard?.writeText` and shows "Copied" for 1.5 s. It is hidden when `text` is blank.
- `CheckList({ label, items: [{ label, pass, failText, hint }] })`
  - A `<ul aria-label={label}>`. Each row shows its label, an optional hint, and "Passed" (`success-ink`) or `failText || "Not yet"` (`warn`).
  - Icon plus text: never colour alone.
- `ProgressField({ …, step = 5, suffix = "%" })`: the new props pass through. Existing callers are unchanged.
- `addBranch(nodes, { text, parentText }, id) → nodes | null` in `components/tree/treeOps.js`
  - Moved verbatim from IssueTree's `applySuggestion`.
  - Returns `null` when `text` is blank or there is no root.
  - The parent is matched case-insensitively on trimmed text, falling back to the root.
  - The new node goes at parent x + 260 and y + siblings × 110.

- [ ] **Step 1: Write the failing tests.**
  - `BeatField` "names the textarea by its label": `getByLabelText("Situation")` exists; typing reports the string.
  - `StoryPreview` "copies the text":
    - with `text="A. B."`, clicking "Copy" calls `writeText("A. B.")` and shows "Copied";
    - with `text=""`, the empty copy shows and there is no Copy button.
  - `CheckList` "shows pass and fail in words": items `[{label:"Mutually exclusive", pass:true}, {label:"Collectively exhaustive", pass:false, failText:"1 gap"}]` show "Passed" and "1 gap".
  - `ProgressField` "takes a step and suffix": `step={1} suffix=""` with value 73 shows "73" and the range has `step="1"`.
  - `treeOps`:
    - "adds under the named parent": root + child "Price". `addBranch(nodes, {text:"Too high", parentText:"price"}, "x")` appends `{id:"x", text:"Too high", parentId:<Price id>}`, x = Price.x + 260.
    - "falls back to the root".
    - "blank text gives null".
  - Catalog "every Wave 3 framework has 3–5 'what good looks like' points", over `hero_journey cynefin_framework five_whys star_framework pyramid mece scqa logic_tree communication_audit prep_framework bluf_workshop tell_show_tell`. Each point is under 140 characters.
- [ ] **Step 2: Run** `npx vitest run src/components src/catalog` in `client/`. Expected: FAIL (modules and copy missing).
- [ ] **Step 3: Implement** the blocks and `addBranch`, and switch IssueTree's `applySuggestion` to `addBranch`. Then write the copy:
  - concrete checks in the user's terms, only about fields the page has;
  - example for 5 Whys: "The root cause is something your team can change, not \"the market\" or \"bad luck\"."
- [ ] **Step 4: Run** the same, then `npx vitest run src/pages/IssueTree`. Expected: PASS (IssueTree's existing tests are unchanged).
- [ ] **Step 5: Commit** `feat(app): beat field, story preview, check list, shared addBranch; what good looks like for wave 3`.

---

## Page tasks (2–7)

Every page task follows the same five steps; only the content below differs.

- [ ] **Step 1: Fixture + failing tests.**
  - Add `client/src/fixtures/<tool>.js` exporting `title`, `full` and `sparse` (`{}` unless stated). `full` is a realistic, specific saved document using every field the page stores today.
  - Register it with `reg.py`.
  - Write `client/src/pages/<Page>.test.jsx` with `standardPageTests(...)` plus the listed tests.
  - Write `pages/<camel>/model.test.js` pinning the listed values.
- [ ] **Step 2: Run** the page's tests. Expected: FAIL (the old page has no frame, names or model).
- [ ] **Step 3: Rebuild the page** on `useFrameworkDoc({ id, defaults })` + `<FrameworkFrame tool=… coachActions onApplySuggestion steps? exportOptions?>`.
  - Use the layout below.
  - Move the existing analysis into `model.js` unchanged, made safe for missing strings and arrays (`String(x ?? "")`, `arr()`).
  - Remove the page's header, save code, `FrameworkGuide` and any `AIAssistPanel`.
  - Steps use the Wave 2 pattern: `current = picked || firstNotDone || first`, and `onStepChange` scrolls the section into view.
- [ ] **Step 4: Run** the page's tests and `npm test` at the root. Expected: PASS. Then check `/dev/gallery/<tool>/full` and `/sparse` at 1440 and 375 px: no sideways scroll, nothing clipped.
- [ ] **Step 5: Commit** `feat(app): <framework> in the new design`.

### Task 2: STAR and PREP

**STAR** (`star_framework`, `{ situation, task, action, result }`)
- **Layout:**
  - AnswerCard "Impact score": value `impactScore`, unit "/ 100", sub the grade and the `summary`. Shows "—" and the empty summary when `hasContent` is false.
  - Two Stats: "Numbers in the result" (`quantified.length`) and "Strong verbs" (`verbsUsed.length`), shown only with content.
  - Four `BeatField`s (S, T, A, R) in a 2×2 grid on desktop, one column on phones. Labels: "Situation", "Task", "Action", "Result", with the old placeholders as hints.
  - `StoryPreview` "Your story": the four beats joined with spaces. Empty copy: "Your story builds here as you write each part."
- **Steps:** Situation / Task / Action / Result. Each is done when its beat is non-blank.
- **Model:** `analyzeStar`, `STEPS`, `STRONG_VERBS` unchanged; `storyText(data)`.
- **Tests:**
  - Model: `{situation:"a", task:"b", action:"I led the migration", result:"Cut costs 40%"}` gives impactScore 67, grade "B", 1 number, 1 verb.
  - Model: `{}` gives `hasContent` false and impactScore 0.
  - Page: editing Action saves only `action`.
  - Page: "adding to Action keeps what's there". Coach `add_to_beat` with `{beat:"action", text:"Then I trained the team."}` on action "I led it." saves `"I led it.\n\nThen I trained the team."`.
  - Page: an unknown beat returns false.
- **Coach:** `add_to_beat` "Add to this part", payload `{"beat": one of ["situation","task","action","result"], "text"}`.

**PREP** (`prep_framework`, `{ point, reason, example, reinforcePoint }`)
- **Layout:**
  - AnswerCard "Credibility": value `credibility`, unit "%", sub the `summary`. Shows "—" with no content.
  - Four `BeatField`s P, R, E, P. Labels: "Your point", "The reason", "An example", "Your point again". Hints from the old `hint`s.
  - `StoryPreview` "Short version": the four joined. Replaces "TL;DR Generator"; the inline Copy replaces "Copy Summary".
- **Steps:** Point / Reason / Example / Point again.
- **Model:** `analyzePrep`, `STEPS` unchanged.
- **Tests:**
  - Model: all four filled with reason "3 clinics asked" and example "churn fell 40%" gives credibility 80.
  - Model: `{}` gives `hasContent` false.
  - Page: editing "An example" saves only `example`.
  - Page: the coach appends to `reinforcePoint`.
- **Coach:** `add_to_beat` payload `{"beat": one of ["point","reason","example","reinforcePoint"], "text"}`.

### Task 3: SCQA and Hero's Journey

**SCQA** (`scqa`, `{ situation, complication, question, answer }`)
- **Layout:**
  - AnswerCard "Your story": the four parts joined (`storyText`), sub "N of 4 parts written". Empty copy: "Write the situation first. The story builds as you go."
  - Four `BeatField`s S, C, Q, A, stacked, with the old prompts as hints. The old "active step dims the rest" effect goes; the steps bar shows progress.
  - Export options: "Copy story" (clipboard) and "Email as a pitch" (`mailto:?subject=<title or "SCQA pitch">&body=<story>`, both URI-encoded).
- **Steps:** Situation / Complication / Question / Answer.
- **Model:** `STEPS`, `storyText(data)`, `partsWritten(data)`.
- **Tests:**
  - Model: `storyText({situation:"A.", complication:"", question:"C?", answer:"D."})` is `"A. C? D."`; `partsWritten` is 3.
  - Page: editing Complication saves only `complication`.
  - Page: the email export option builds `mailto:?subject=Board%20pitch&body=…` for title "Board pitch". Stub `window.location` the way Wave 1 tests did.
- **Coach:** `add_to_part` "Add to this part", payload `{"part": one of ["situation","complication","question","answer"], "text"}`.

**Hero's Journey** (`hero_journey`, `{ stages: [{ id, label, prompt, text }] }`)
- **Layout:**
  - AnswerCard "Story arc": "N of M stages". Sub: "Next: <label>", or "Every stage is written." when there is no gap.
  - Stages grouped into three acts **by position**: "Act 1: Setting out" (stages 1–3), "Act 2: The trials" (4–7), "Act 3: The return" (8+).
    - Each stage is a numbered card with the stored `label` as the field label and the stored `prompt` as its hint.
    - Ruling: acts are by position, not id, so documents with renamed or fewer stages still group.
  - `StoryPreview` "Your story": the filled stages joined with blank lines.
- **Steps:** the three acts. Each is done when all its stages are filled; an act with no stages counts as done.
- **Model:**
  - `analyzeJourney` unchanged, made safe for missing `text`.
  - `ACTS`, `actsFor(stages) → [{ key, label, stages: [{ stage, index }] }]`.
  - Defaults: the nine stages when `stages` is missing or empty.
- **Tests:**
  - Model: 3 of 9 filled gives pct 33 and nextGap the first empty.
  - Model: a stage without `text` is empty, not a crash.
  - Model: `actsFor` of 8 stages gives acts of 3, 4 and 1.
  - Page: editing stage 5 saves only `stages.4.text`.
  - Page: the coach appends to the stage whose label matches case-insensitively, and an unknown stage returns false.
- **Coach:** `add_to_stage` "Add to this stage", payload `{"stage": "exact stage label", "text"}`.

### Task 4: 5 Whys and Cynefin

**5 Whys** (`five_whys`, `{ problem, whys: [{ id, text }], rootCause }`)
- **Layout:**
  - AnswerCard "Root cause". It shows `rootCause` when written, otherwise "Deepest answer so far: <last filled why>", otherwise "Start with the problem." Sub: "N of 5 whys answered", or the "traced to a root cause" line when complete.
  - Problem textarea, "The problem".
  - The chain: each why is a field labelled "Why N", with a hint quoting the line above: "Why did \"<previous text or the problem>\" happen?". The chain reads top to bottom.
  - "Ask another why" appends `{ id: "w<time>", text: "" }`. This is new; the shape is unchanged.
  - Textarea "Root cause and fix".
- **Steps:**
  - "The problem": done when `problem` is filled.
  - "Ask why": done when `analysis.complete`.
  - "Root cause and fix": done when `rootCause` is filled.
- **Model:**
  - `analyzeFiveWhys` unchanged, made safe for missing `text`.
  - `deepestAnswer(data)`.
  - Defaults: the old sample only when `problem` and `whys` are both missing. Otherwise only `whys` is padded to 5 entries, in memory.
- **Tests:**
  - Model: 3 filled gives depth 3, not complete; `rootCause` set gives complete.
  - Page: the hint of why 2 quotes why 1's text.
  - Page: editing why 3 saves only `whys.2.text`.
  - Page: "Ask another why" appends a sixth item and keeps the other five.
  - Page: coach `add_why` fills the first empty why, or appends when none is empty.
- **Coach:**
  - `add_why` "Add as the next why", payload `{"text"}`.
  - `add_to_root_cause` "Add to root cause and fix", payload `{"text"}`, appended.

**Cynefin** (`cynefin_framework`, `{ situations: [{ id, text, domain }] }`)
- **Layout:**
  - AnswerCard "Your default mode": the dominant domain's label and its response, with sub "N situations: x clear, y complicated, …". With no situations: "Add a situation to see which mode fits."
  - The recognised Cynefin layout as a 2×2: Complex (top left), Complicated (top right), Chaotic (bottom left), Clear (bottom right). Each quadrant has its description, response and situations.
    - Each situation has an input named "Situation N", a `<select>` named "Domain, <text>" and "Remove <text>".
    - Changing the domain moves the row, then `focusLater` refocuses its select.
  - "Not sorted yet" below the grid lists situations whose `domain` isn't one of the four. They keep their value until changed.
  - Add form: text plus a domain select, default "complicated" as today. Blank text adds nothing.
  - Responses as plain text: "Sense, categorise, respond" (Clear), "Sense, analyse, respond" (Complicated), "Probe, sense, respond" (Complex), "Act, sense, respond" (Chaotic). Colours come from tokens: Clear `success`, Complicated `accent`, Complex `warn`, Chaotic `flag`.
- **Steps:** none.
- **Model:**
  - `DOMAINS` (labels, descriptions, responses).
  - `analyzeCynefin` unchanged.
  - `groupByDomain(situations) → { clear: [{ s, index }], …, other: [...] }`.
  - Defaults: the old four samples only when `situations` is missing.
- **Tests:**
  - Model: `analyzeCynefin({situations:[]})` gives dominant null.
  - Model: a tie keeps the first domain in DOMAINS order.
  - Page: changing situation 2's domain to chaotic saves only `situations.1.domain`, and the row appears under Chaotic.
  - Page: "an unknown domain shows under Not sorted yet".
  - Page: removing the second of two identical situations keeps the first.
- **Coach:** `add_situation` "Add this situation", payload `{"text", "domain": one of ["clear","complicated","complex","chaotic"]}`. An unknown domain returns false.

### Task 5: Pyramid and BLUF

**Pyramid** (`pyramid`, `{ answer, arguments: [{ id, label, text, evidence: [{ id, text }] }] }`)
- **Layout:** the classic pyramid.
  - AnswerCard "Readiness": `computeReadiness` %, with the readiness bar.
  - "Your recommendation": the `answer` textarea, centred, full width.
  - Arguments as three columns on desktop (one column on phones), each holding:
    - an editable heading named "Argument N heading" (stored `label`);
    - its text, "Argument N";
    - its evidence lines, "Evidence N.M" with "Remove evidence N.M", plus "Add evidence to argument N".
  - `CheckList` "Logic check":
    - "Mutually exclusive";
    - "Collectively exhaustive", failing as "N gaps";
    - "Every argument has evidence" (was "Hierarchical grouping": same rule, plain name).
  - "Save Draft" and "Export Slides" are removed (no handlers).
- **Steps:**
  - "Recommendation": done when `answer` is filled.
  - "Arguments": done when every argument has text.
  - "Evidence": done when every argument with text has evidence.
- **Model:**
  - `computeAudit` and `computeReadiness` unchanged, made safe for a missing `evidence` array.
  - Defaults: the three arguments when `arguments` is missing.
- **Tests:**
  - Model: answer only gives 25.
  - Model: answer + 3 argument texts with no evidence gives 63.
  - Model: all evidence gives 100.
  - Model: an argument without `evidence` doesn't throw.
  - Page: editing evidence 2 of argument 3 saves only `arguments.2.evidence.1.text`.
  - Page: "removes the second of two identical evidence lines".
- **Coach:** `add_evidence` "Add as evidence", payload `{"argument": "exact argument heading", "text"}`. An unknown heading returns false.

**BLUF** (`bluf_workshop`, `{ draftText, subjectLine }`)
- **Layout:**
  - AnswerCard "Bottom line": the extracted `bluf` line, with sub "Impact <impact>%".
    - Shown when there's content; otherwise "Paste your draft. The bottom line shows here."
    - A "Copy" button for the `bluf` line.
  - Stats: "Wordiness" (`verbosity`), "Clear ask" (`actionability`), "Words" (`wordCount`).
  - Textarea "Your draft" (14 rows).
  - Input "Subject line (optional)".
  - "Suggested subject" showing `subject`.
  - "Before and after" comparison, kept: the original, then `bluf` + blank line + original.
- **Steps:** none.
- **Model:** `analyzeBluf`, `ASK_WORDS`, `HEDGE_WORDS` unchanged. Ruling: the "ACTION REQUIRED"/"FYI" subject prefix stays as is; it's email output, not a UI label.
- **Tests:**
  - Model: `"Hope you're well. Please approve the Q3 budget by Friday."` gives:
    - bluf `"BLUF: Please approve the Q3 budget by Friday."`;
    - subject `"ACTION REQUIRED: Please approve the Q3 budget by Friday"`;
    - actionability "High", verbosity "Tight", impact 74.
  - Model: a `subjectLine` overrides the subject.
  - Model: `""` gives `hasContent` false.
  - Page: editing the subject saves only `subjectLine`.
  - Page: coach "Put this first" prepends `"<text>\n\n"` to `draftText`.
- **Coach:** `add_opening` "Put this first", payload `{"text"}`, prepended.
  - Ruling: putting the bottom line first is the framework's point, and the user's text is kept.

### Task 6: MECE and Logic Tree

Both follow IssueTree's pattern: TreeCanvas fills the work area, a hint line on top, and the coach uses `addBranch`. Defaults add a root in memory when `nodes` is empty or missing. MECE's root says "What is the core problem we're decomposing?" and Logic Tree's "What is the primary obstacle to user conversion?".

**MECE** (`mece`, `{ nodes: [{ id, text, parentId, x, y }] }`)
- **Layout:**
  - AnswerCard "MECE check" above the canvas. It reads "No overlaps or gaps", or "N things to fix" with a list:
    - "Overlap under \"<parent text>\"" (an empty branch is named "an empty branch");
    - "Only one branch under \"<parent text>\"".
  - The old header chips and the "Visual Audit" box go.
  - Export option "Copy as outline", from the old "Export Logic".
  - "Run Audit" goes (the check is live).
- **Steps:**
  - "Define the problem": done when the root isn't the starter text or "New node".
  - "Break it down": the root has ≥ 2 children.
  - "Check overlaps and gaps": the audit is clean.
- **Model:**
  - `runAudit` unchanged, without `checkedAt`.
  - `auditDetails(nodes) → { overlaps: [parentId], gaps: [parentId] }`, same rules, per parent.
  - `toOutline(nodes)`, moved from `exportLogic`.
- **Tests:**
  - Model: siblings "Price" and "price " give an overlap under their parent.
  - Model: a parent with one child gives a gap.
  - Model: empty siblings count as an overlap, as today, and the page names "an empty branch".
  - Model: `toOutline` of root → A → A1 gives `"- Root\n  - A\n    - A1\n"`.
  - Page: shows "Only one branch under \"Revenue\"".
  - Page: coach `add_branch` adds under the named parent.
- **Coach:** `add_branch`, same type, label and payload as IssueTree.

**Logic Tree** (`logic_tree`, `{ mode: "symptom"|"decision", nodes, lastScanAt? }`)
- **Layout:**
  - A radiogroup "Tree type": "Symptom-driven" / "Decision-driven". It saves only `mode`.
  - AnswerCard "Tree health": the `integrityLevel` label (sentence case: "Needs review", "Optimal", "Developing", "Early"), with sub "Path coverage N%" and the coverage bar.
  - `CheckList` "Tree checks". Same rules as `checklist`, plain names:
    - "Branches don't repeat";
    - "Every branch splits in two or more";
    - "Every end point has detail (20+ characters)".
  - "Duplicate branches": N or "None".
  - Export option "Download as Mermaid" (`toMermaid` + `downloadText`, unchanged).
  - "Run Diagnostic Scan" and "Last scanned" go; `lastScanAt` stays in the data untouched.
- **Steps:**
  - "Ask the root question": the root isn't the starter text or "New node".
  - "Branch it out": `exhaustive`.
  - "Add detail to the ends": `evidence`.
- **Model:** `computeIntegrity`, `integrityLevel`, `toMermaid` unchanged, made safe for a missing `text`.
- **Tests:**
  - Model: two siblings "Pricing" give fallacyCount 1 and level "Needs review".
  - Model: coverage counts "New node" leaves as unfilled.
  - Model: `toMermaid` of root + child gives `"graph TD\n  nroot[\"Q\"]\n  nc1[\"A\"]\n  nroot --> nc1"`.
  - Page: choosing Decision-driven saves only `mode` and keeps `nodes` and `lastScanAt`.
  - Page: "an unknown mode shows Symptom-driven and doesn't save".
- **Coach:** `add_branch`, as IssueTree.

### Task 7: Communication Audit and Tell → Show → Tell

**Communication Audit** (`communication_audit`, `{ scores: { clarity, tone, conciseness }, redundantTerms: [{ id, term, count }], rewrites: [{ id, original, rewrite, applied }] }`)
- **Layout:**
  - AnswerCard "Overall": `avg` / 100. Sub: the `summary`, beginning "Weakest: <label>".
  - Three `ProgressField step={1} suffix=""` named "Clarity score", "Tone consistency score" and "Conciseness score", with the hints beneath. They report Numbers.
  - "Repeated phrases" (was "Redundancy Tracker"):
    - bars as today, each with "Remove <term>";
    - add form: phrase, plus `NumberField` "Times used" (min 1).
  - "Rewrites" (was "Actionable Rewrites"):
    - before → after pairs, each with a checkbox "Applied, <original>" and "Remove rewrite N";
    - add form with "Original" and "Rewrite" (both required, as today).
  - "Insight Engine" and the SVG rings go.
- **Steps:** none.
- **Model:** `SCORE_META` and `analyzeAudit` unchanged, except that values that aren't finite numbers are skipped (Review Focus 1). `"70"` counts as 70.
- **Tests:**
  - Model: scores 80/75/60 give avg 72 and weakest "Conciseness".
  - Model: the top term goes into the summary.
  - Model: `{clarity:"", tone: undefined, conciseness: 60}` gives avg 60 and no NaN. `""` counts as 0 today: Ruling, treat `""` as not set (skipped), since it is an empty input, not a score.
  - Page: toggling rewrite 2 saves only `rewrites.1.applied`.
  - Page: moving the clarity slider saves a Number.
  - Page: removing the second of two same-text terms keeps the first.
- **Coach:**
  - `add_term` "Track this phrase", payload `{"term", "count"}`; count defaults to 1.
  - `add_rewrite` "Add this rewrite", payload `{"original", "rewrite"}`.

**Tell → Show → Tell** (`tell_show_tell`, `{ hook, agendaPoints: [str], evidenceNotes, checklist: [{ label, hint, done }], takeaways: [str], cta }`)
- **Layout:** three sections, matching the phases.
  - AnswerCard "Readiness": `readiness`%. Sub: "Ready to deliver.", or "Still missing: …".
  - "Tell them what's coming": hook textarea, plus agenda inputs "Agenda point N".
  - "Show them": evidence textarea "Evidence and visuals", plus the checklist as real checkboxes named by their stored `label`, with `hint` shown.
  - "Tell them again": takeaways "Takeaway N" and "Call to action".
  - The old phase-cards strip goes; the steps bar replaces it.
- **Steps:**
  - "Tell": done when the hook and 2 agenda points are filled.
  - "Show": done when evidence is filled and every checklist item is done.
  - "Tell again": done when 3 takeaways and the CTA are filled.
- **Model:**
  - `analyzeTST` unchanged, made safe for missing strings and arrays.
  - `withDefaults(data)` pads `agendaPoints` to 2 and `takeaways` to 3, keeping stored items. It uses the default checklist when the stored one is missing or empty, and adds `""` for missing strings.
  - Ruling: pad instead of replace (Review Focus 2).
- **Tests:**
  - Model: the full fixture gives readiness 97 (the formula tops out at 97) and "Ready to deliver".
  - Model: `withDefaults({})` gives readiness 0 and 6 missing items.
  - Model: "keeps a single stored agenda point and adds one blank": `["Pricing"]` → `["Pricing",""]`.
  - Page: opening `{ agendaPoints: ["Pricing"] }` doesn't save.
  - Page: toggling checklist item 2 saves only `checklist.1.done`.
  - Page: coach `add_takeaway` fills the first empty takeaway.
- **Coach:**
  - `add_takeaway` "Add as a takeaway", payload `{"text"}`; fills the first empty takeaway or appends.
  - `add_evidence` "Add to evidence", payload `{"text"}`, appended to `evidenceNotes`.

### Task 8: Verify and ship Wave 3

- [ ] **Step 1:** `npm test` at the root and `npm run build --prefix client`. Expected: all pass, and `grep -c "dev/gallery"` in `client/dist/assets/*.js` gives 0.
- [ ] **Step 2:** Grep the 12 migrated pages and the new blocks for old tokens, hex colours, `Layout`, `AIAssistPanel`, "AI ", "Insight Engine" and em dashes in new copy. Expected: none.
- [ ] **Step 3:** Gallery sweep: 12 pages × full/sparse × 375/1440. Each view must have no sideways scroll; no NaN, Infinity or undefined; and the frame must render.
- [ ] **Step 4:** Screenshots of each page (full data) at 1440 and 375 into `Claude outputs/app-redesign-wave-3/`. Lighthouse accessibility ≥ 95 on Cynefin (desktop) and Tell → Show → Tell (mobile).
- [ ] **Step 5:** Final whole-branch review on a fresh reviewer, then one fix pass (TDD) for Critical/Important. Ledger the minors.
- [ ] **Step 6:** Send the owner the screenshots and the Wave 3 "What good looks like" copy. Merge or push `main` only on the owner's go-ahead, then check `/api/health` and the live bundle.
